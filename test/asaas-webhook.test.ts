// Webhook do Asaas SEM rede: o fetch é substituído por um mock que responde
// GET /payments/{id} e GET /subscriptions/{id}; o banco é um SQLite
// descartável criado com `prisma db push` no início.
//
// Rodar: node --import tsx --test test/asaas-webhook.test.ts

import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  faixaPorColaboradores,
  precoAnualDaFaixa,
} from "../src/lib/billing/assinatura";

const TOKEN = "token-de-teste";
const API_URL = "https://asaas.test/v3";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-webhook-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
process.env.ASAAS_WEBHOOK_TOKEN = TOKEN;
process.env.ASAAS_API_KEY = "chave-de-teste";
process.env.ASAAS_API_URL = API_URL;

type Prisma = typeof import("../src/lib/db").prisma;
type Post = typeof import("../src/app/api/asaas/webhook/route").POST;
let prisma: Prisma;
let POST: Post;

// O que o "Asaas" responde no mock — cada teste ajusta.
let payments: Record<string, unknown> = {};
let subscriptions: Record<string, unknown> = {};
let asaasForaDoAr = false;
let chamadasAsaas: string[] = [];

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const fetchOriginal = globalThis.fetch;
function instalarMock() {
  globalThis.fetch = async (input) => {
    const url = String(input);
    assert.ok(url.startsWith(API_URL), `URL inesperada: ${url}`);
    const rota = url.slice(API_URL.length);
    chamadasAsaas.push(rota);
    if (asaasForaDoAr) throw new TypeError("fetch failed");
    const m = /^\/(payments|subscriptions)\/([^/?]+)$/.exec(rota);
    if (!m) return jsonResponse(404, { errors: [{ description: "rota" }] });
    const tabela = m[1] === "payments" ? payments : subscriptions;
    const item = tabela[decodeURIComponent(m[2])];
    return item
      ? jsonResponse(200, item)
      : jsonResponse(404, { errors: [{ description: "não existe" }] });
  };
}

function webhook(body: unknown, headers: Record<string, string> = {}) {
  const texto = typeof body === "string" ? body : JSON.stringify(body);
  return POST(
    new Request("https://farolseguro.test/api/asaas/webhook", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "asaas-access-token": TOKEN,
        ...headers,
      },
      body: texto,
    }),
  );
}

let seq = 0;
async function novaEmpresa(dados: Record<string, unknown> = {}) {
  seq += 1;
  return prisma.company.create({
    data: {
      name: `Empresa ${seq}`,
      slug: `empresa-${seq}-${Date.now()}`,
      cnpj: `00.000.000/000${seq}-00`,
      status: "TRIAL",
      trialEndsAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      headcount: 99,
      asaasCustomerId: `cus_${seq}`,
      asaasSubscriptionId: `sub_${seq}`,
      ...dados,
    },
  });
}

before(async () => {
  execFileSync(
    "npx",
    ["prisma", "db", "push", "--skip-generate", "--accept-data-loss"],
    {
      cwd: path.join(__dirname, ".."),
      env: { ...process.env, CHECKPOINT_DISABLE: "1" },
      stdio: "ignore",
    },
  );
  ({ prisma } = await import("../src/lib/db"));
  ({ POST } = await import("../src/app/api/asaas/webhook/route"));
  instalarMock();
});

after(async () => {
  globalThis.fetch = fetchOriginal;
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

test.beforeEach(() => {
  payments = {};
  subscriptions = {};
  asaasForaDoAr = false;
  chamadasAsaas = [];
});

test("sem token configurado responde 503; token errado responde 401", async () => {
  const guardado = process.env.ASAAS_WEBHOOK_TOKEN;
  delete process.env.ASAAS_WEBHOOK_TOKEN;
  try {
    assert.equal((await webhook({ event: "PAYMENT_CONFIRMED" })).status, 503);
  } finally {
    process.env.ASAAS_WEBHOOK_TOKEN = guardado;
  }
  const r = await webhook(
    { event: "PAYMENT_CONFIRMED" },
    { "asaas-access-token": "outro" },
  );
  assert.equal(r.status, 401);
  assert.deepEqual(chamadasAsaas, []);
});

test("corpo acima de 64 KB é recusado com 413 antes de qualquer consulta", async () => {
  const empresa = await novaEmpresa();
  const enorme = JSON.stringify({
    event: "PAYMENT_CONFIRMED",
    payment: { id: "pay_x", externalReference: empresa.id },
    lixo: "x".repeat(70 * 1024),
  });
  const r = await webhook(enorme);
  assert.equal(r.status, 413);
  assert.deepEqual(chamadasAsaas, []);
  const depois = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
  });
  assert.equal(depois.status, "TRIAL");
});

test("payload que aponta para pagamento inexistente no Asaas não muta nada", async () => {
  const empresa = await novaEmpresa();
  const r = await webhook({
    event: "PAYMENT_CONFIRMED",
    payment: { id: "pay_inventado", externalReference: empresa.id },
  });
  assert.equal(r.status, 200);
  const depois = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
  });
  assert.equal(depois.status, "TRIAL");
  assert.equal(depois.asaasLastPaymentId, null);
  assert.equal(await prisma.asaasWebhookEvent.count(), 0);
});

test("pagamento de OUTRO cliente com externalReference trocado é recusado", async () => {
  const vitima = await novaEmpresa();
  const tier = faixaPorColaboradores(vitima.headcount);
  assert.notEqual(tier, "ENTERPRISE");
  payments.pay_alheio = {
    id: "pay_alheio",
    status: "CONFIRMED",
    customer: "cus_de_outra_empresa",
    subscription: vitima.asaasSubscriptionId,
    value: tier === "ENTERPRISE" ? 0 : tier.monthly,
  };
  const r = await webhook({
    event: "PAYMENT_CONFIRMED",
    payment: { id: "pay_alheio", externalReference: vitima.id },
  });
  assert.equal(r.status, 200);
  const depois = await prisma.company.findUniqueOrThrow({
    where: { id: vitima.id },
  });
  assert.equal(depois.status, "TRIAL");
  assert.equal(depois.subscriptionEndsAt, null);
});

test("valor abaixo do preço da faixa/ciclo é recusado", async () => {
  const empresa = await novaEmpresa();
  const tier = faixaPorColaboradores(empresa.headcount);
  if (tier === "ENTERPRISE")
    throw new Error("headcount de teste virou enterprise");
  subscriptions[empresa.asaasSubscriptionId!] = { cycle: "YEARLY" };
  payments.pay_barato = {
    id: "pay_barato",
    status: "RECEIVED",
    customer: empresa.asaasCustomerId,
    subscription: empresa.asaasSubscriptionId,
    // paga o mensal numa assinatura anual: não basta
    value: tier.monthly,
  };
  const r = await webhook({
    event: "PAYMENT_RECEIVED",
    payment: {
      id: "pay_barato",
      externalReference: empresa.id,
      subscription: empresa.asaasSubscriptionId,
    },
  });
  assert.equal(r.status, 200);
  const depois = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
  });
  assert.equal(depois.status, "TRIAL");
  assert.equal(depois.asaasLastPaymentId, null);
});

test("fundador: paga o preço da carta (menor que a faixa) e a conta ativa", async () => {
  // O fundador tem headcount 99 (faixa R$ 99) e condição de R$ 49. Conferir
  // contra a FAIXA recusaria o pagamento e deixaria a conta sem ativar depois
  // de o cliente já ter pago — foi assim até 18/08/2026.
  const empresa = await novaEmpresa({ founderMonthlyPrice: 49 });
  subscriptions[empresa.asaasSubscriptionId!] = { cycle: "MONTHLY" };
  payments.pay_fundador = {
    id: "pay_fundador",
    status: "RECEIVED",
    customer: empresa.asaasCustomerId,
    subscription: empresa.asaasSubscriptionId,
    value: 49,
  };
  const r = await webhook({
    event: "PAYMENT_RECEIVED",
    payment: {
      id: "pay_fundador",
      externalReference: empresa.id,
      subscription: empresa.asaasSubscriptionId,
    },
  });
  assert.equal(r.status, 200);
  const depois = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
  });
  assert.equal(depois.status, "ACTIVE");
  assert.equal(depois.asaasLastPaymentId, "pay_fundador");
});

test("fundador: pagamento abaixo do preço da CARTA continua recusado", async () => {
  const empresa = await novaEmpresa({ founderMonthlyPrice: 49 });
  subscriptions[empresa.asaasSubscriptionId!] = { cycle: "MONTHLY" };
  payments.pay_menos = {
    id: "pay_menos",
    status: "RECEIVED",
    customer: empresa.asaasCustomerId,
    subscription: empresa.asaasSubscriptionId,
    value: 20,
  };
  const r = await webhook({
    event: "PAYMENT_RECEIVED",
    payment: {
      id: "pay_menos",
      externalReference: empresa.id,
      subscription: empresa.asaasSubscriptionId,
    },
  });
  assert.equal(r.status, 200);
  const depois = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
  });
  assert.equal(depois.status, "TRIAL");
  assert.equal(depois.asaasLastPaymentId, null);
});

test("fundador enterprise: preço registrado dispensa a proposta dedicada", async () => {
  // Sem condição de fundador, 5000 colaboradores é recusado aqui (adesão vai
  // pelo backoffice). Com preço registrado, o valor é conhecido e ativa.
  const empresa = await novaEmpresa({
    headcount: 5000,
    founderMonthlyPrice: 49,
  });
  subscriptions[empresa.asaasSubscriptionId!] = { cycle: "MONTHLY" };
  payments.pay_ent = {
    id: "pay_ent",
    status: "RECEIVED",
    customer: empresa.asaasCustomerId,
    subscription: empresa.asaasSubscriptionId,
    value: 49,
  };
  const r = await webhook({
    event: "PAYMENT_RECEIVED",
    payment: {
      id: "pay_ent",
      externalReference: empresa.id,
      subscription: empresa.asaasSubscriptionId,
    },
  });
  assert.equal(r.status, 200);
  const depois = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
  });
  assert.equal(depois.status, "ACTIVE");
});

test("Asaas fora do ar na conferência: 503 para reentrega, sem mutar", async () => {
  const empresa = await novaEmpresa();
  asaasForaDoAr = true;
  const r = await webhook({
    event: "PAYMENT_CONFIRMED",
    payment: { id: "pay_qualquer", externalReference: empresa.id },
  });
  assert.equal(r.status, 503);
  const depois = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
  });
  assert.equal(depois.status, "TRIAL");
});

test("pagamento válido durante o trial ativa a partir do fim do trial e não credita duas vezes (A, B, A)", async () => {
  const empresa = await novaEmpresa();
  const tier = faixaPorColaboradores(empresa.headcount);
  if (tier === "ENTERPRISE")
    throw new Error("headcount de teste virou enterprise");
  subscriptions[empresa.asaasSubscriptionId!] = { cycle: "MONTHLY" };
  const pagamento = (id: string) => ({
    id,
    status: "CONFIRMED",
    customer: empresa.asaasCustomerId,
    subscription: empresa.asaasSubscriptionId,
    value: tier.monthly,
  });
  payments.pay_A = pagamento("pay_A");
  payments.pay_B = pagamento("pay_B");
  const evento = (event: string, id: string) =>
    webhook({
      event,
      payment: {
        id,
        externalReference: empresa.id,
        subscription: empresa.asaasSubscriptionId,
      },
    });

  assert.equal((await evento("PAYMENT_CONFIRMED", "pay_A")).status, 200);
  const aposA = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
  });
  assert.equal(aposA.status, "ACTIVE");
  assert.equal(aposA.billingCycle, "MENSAL");
  assert.equal(aposA.asaasLastPaymentId, "pay_A");
  // Converter no trial não come os dias grátis: começa onde o trial acabaria.
  assert.equal(
    aposA.subscriptionStartedAt?.getTime(),
    empresa.trialEndsAt?.getTime(),
  );
  const fimAposA = aposA.subscriptionEndsAt!.getTime();

  // Par CONFIRMED + RECEIVED do mesmo pagamento: nada muda.
  assert.equal((await evento("PAYMENT_RECEIVED", "pay_A")).status, 200);
  const aposA2 = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
  });
  assert.equal(aposA2.subscriptionEndsAt!.getTime(), fimAposA);

  // Pagamento B (renovação antecipada) estende a partir do fim atual.
  assert.equal((await evento("PAYMENT_CONFIRMED", "pay_B")).status, 200);
  const aposB = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
  });
  assert.equal(aposB.asaasLastPaymentId, "pay_B");
  assert.equal(aposB.subscriptionStartedAt!.getTime(), fimAposA);
  assert.ok(aposB.subscriptionEndsAt!.getTime() > fimAposA);
  const fimAposB = aposB.subscriptionEndsAt!.getTime();

  // Reentrega de A depois de B: já aplicado, não credita de novo.
  assert.equal((await evento("PAYMENT_CONFIRMED", "pay_A")).status, 200);
  const aposABA = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
  });
  assert.equal(aposABA.subscriptionEndsAt!.getTime(), fimAposB);
  assert.equal(aposABA.asaasLastPaymentId, "pay_B");

  const eventos = await prisma.asaasWebhookEvent.findMany({
    where: { companyId: empresa.id },
    orderBy: { createdAt: "asc" },
  });
  assert.deepEqual(
    eventos.map((e) => [e.paymentId, e.event]),
    [
      ["pay_A", "PAYMENT_PAID"],
      ["pay_B", "PAYMENT_PAID"],
    ],
  );
});

test("pagamento anual válido usa o preço anual da faixa e o ciclo do Asaas", async () => {
  const empresa = await novaEmpresa({ status: "PAST_DUE", trialEndsAt: null });
  const tier = faixaPorColaboradores(empresa.headcount);
  if (tier === "ENTERPRISE")
    throw new Error("headcount de teste virou enterprise");
  subscriptions[empresa.asaasSubscriptionId!] = { cycle: "YEARLY" };
  payments.pay_anual = {
    id: "pay_anual",
    status: "RECEIVED",
    customer: empresa.asaasCustomerId,
    subscription: empresa.asaasSubscriptionId,
    value: precoAnualDaFaixa(tier),
  };
  const r = await webhook({
    event: "PAYMENT_RECEIVED",
    payment: {
      id: "pay_anual",
      externalReference: empresa.id,
      subscription: empresa.asaasSubscriptionId,
    },
  });
  assert.equal(r.status, 200);
  const depois = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
  });
  assert.equal(depois.status, "ACTIVE");
  assert.equal(depois.billingCycle, "ANUAL");
});

test("SUSPENDED não reativa: registra o pagamento e mantém o status", async () => {
  const empresa = await novaEmpresa({ status: "SUSPENDED", trialEndsAt: null });
  const tier = faixaPorColaboradores(empresa.headcount);
  if (tier === "ENTERPRISE")
    throw new Error("headcount de teste virou enterprise");
  subscriptions[empresa.asaasSubscriptionId!] = { cycle: "MONTHLY" };
  payments.pay_susp = {
    id: "pay_susp",
    status: "CONFIRMED",
    customer: empresa.asaasCustomerId,
    subscription: empresa.asaasSubscriptionId,
    value: tier.monthly,
  };
  const r = await webhook({
    event: "PAYMENT_CONFIRMED",
    payment: {
      id: "pay_susp",
      externalReference: empresa.id,
      subscription: empresa.asaasSubscriptionId,
    },
  });
  assert.equal(r.status, 200);
  const depois = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
  });
  assert.equal(depois.status, "SUSPENDED");
  assert.equal(depois.subscriptionEndsAt, null);
  assert.equal(depois.asaasLastPaymentId, "pay_susp");
  assert.equal(
    await prisma.asaasWebhookEvent.count({
      where: { paymentId: "pay_susp", event: "PAYMENT_PAID" },
    }),
    1,
  );
});

test("PAYMENT_OVERDUE só rebaixa ACTIVE/PAST_DUE e exige o pagamento OVERDUE no Asaas", async () => {
  const ativa = await novaEmpresa({ status: "ACTIVE", trialEndsAt: null });
  // Payload diz OVERDUE mas o Asaas diz que está pago: ignora.
  payments.pay_pago = {
    id: "pay_pago",
    status: "RECEIVED",
    customer: ativa.asaasCustomerId,
    subscription: ativa.asaasSubscriptionId,
    value: 1,
  };
  await webhook({
    event: "PAYMENT_OVERDUE",
    payment: { id: "pay_pago", externalReference: ativa.id },
  });
  assert.equal(
    (await prisma.company.findUniqueOrThrow({ where: { id: ativa.id } }))
      .status,
    "ACTIVE",
  );

  payments.pay_atrasado = {
    ...(payments.pay_pago as object),
    id: "pay_atrasado",
    status: "OVERDUE",
  };
  await webhook({
    event: "PAYMENT_OVERDUE",
    payment: { id: "pay_atrasado", externalReference: ativa.id },
  });
  assert.equal(
    (await prisma.company.findUniqueOrThrow({ where: { id: ativa.id } }))
      .status,
    "PAST_DUE",
  );

  // Trial em atraso? Nunca rebaixa.
  const trial = await novaEmpresa();
  payments.pay_trial = {
    id: "pay_trial",
    status: "OVERDUE",
    customer: trial.asaasCustomerId,
    subscription: trial.asaasSubscriptionId,
    value: 1,
  };
  await webhook({
    event: "PAYMENT_OVERDUE",
    payment: { id: "pay_trial", externalReference: trial.id },
  });
  assert.equal(
    (await prisma.company.findUniqueOrThrow({ where: { id: trial.id } }))
      .status,
    "TRIAL",
  );
});
