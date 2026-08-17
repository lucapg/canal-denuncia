import test from "node:test";
import assert from "node:assert/strict";
import {
  createSubscription,
  cancelOutstandingPayments,
} from "../src/lib/billing/asaas";
import { withCompanyCheckoutLock } from "../src/lib/billing/checkout-lock";

process.env.ASAAS_API_KEY = "test-key";
process.env.ASAAS_API_URL = "https://asaas.test/v3";

function response(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

test("criação de assinatura envia chave idempotente ao Asaas", async () => {
  const requests: RequestInit[] = [];
  const previous = globalThis.fetch;
  globalThis.fetch = async (_input, init) => {
    requests.push(init ?? {});
    return response(200, { id: "sub_test" });
  };
  try {
    await createSubscription({
      customerId: "cus_test",
      companyId: "company_test",
      value: 100,
      cycle: "MONTHLY",
      description: "teste",
      idempotencyKey: "checkout-test-key",
    });
  } finally {
    globalThis.fetch = previous;
  }
  assert.equal(requests.length, 1);
  const headers = new Headers(requests[0].headers);
  assert.equal(headers.get("idempotency-key"), "checkout-test-key");
});

test("ao trocar assinatura, só pagamentos pendentes ou vencidos são cancelados", async () => {
  const calls: { method?: string; path: string }[] = [];
  const previous = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    calls.push({
      method: init?.method,
      path: url.replace("https://asaas.test/v3", ""),
    });
    if (url.includes("/payments?")) {
      return response(200, {
        data: [
          { id: "pay_pending", status: "PENDING" },
          { id: "pay_overdue", status: "OVERDUE" },
          { id: "pay_received", status: "RECEIVED" },
        ],
      });
    }
    return response(200, { deleted: true });
  };
  try {
    await cancelOutstandingPayments("sub_old");
  } finally {
    globalThis.fetch = previous;
  }
  assert.deepEqual(
    calls.filter((call) => call.method === "DELETE").map((call) => call.path),
    ["/payments/pay_pending", "/payments/pay_overdue"],
  );
});

test("requisições concorrentes da mesma empresa compartilham um único trecho crítico", async () => {
  const events: string[] = [];
  let release!: () => void;
  const blocked = new Promise<void>((resolve) => {
    release = resolve;
  });
  const first = withCompanyCheckoutLock("company_1", async () => {
    events.push("first-start");
    await blocked;
    events.push("first-end");
  });
  const second = withCompanyCheckoutLock("company_1", async () => {
    events.push("second-start");
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(events, ["first-start"]);
  release();
  await Promise.all([first, second]);
  assert.deepEqual(events, ["first-start", "first-end", "second-start"]);
});
