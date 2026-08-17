// Cliente fino da API do Asaas (gateway de pagamentos) para o checkout
// self-service de assinaturas.
//
// PRIVACIDADE: só dados COMERCIAIS da CONTRATANTE trafegam para o Asaas —
// razão social, CNPJ e e-mail de cobrança. NADA relacionado a denúncias
// (relatos, protocolos, denunciantes) chega perto deste arquivo; a promessa
// de que dado sensível não vai a serviço externo continua valendo.
//
// Sem ASAAS_API_KEY a integração fica DESLIGADA (asaasConfigured() === false)
// e a página de assinatura mantém o caminho por e-mail comercial.

const DEFAULT_API_URL = "https://api.asaas.com/v3";
const TIMEOUT_MS = 15_000;

export function asaasConfigured(): boolean {
  return Boolean(process.env.ASAAS_API_KEY);
}

function apiUrl(): string {
  return process.env.ASAAS_API_URL || DEFAULT_API_URL;
}

// Chamada genérica à API. Lança Error com mensagem legível em falha (status
// HTTP ou timeout) — NUNCA inclui a API key na mensagem nem em logs.
async function asaasFetch(
  method: "GET" | "POST" | "DELETE",
  path: string,
  body?: unknown,
  idempotencyKey?: string,
): Promise<{ status: number; json: unknown }> {
  const key = process.env.ASAAS_API_KEY;
  if (!key) throw new Error("Asaas não configurado (ASAAS_API_KEY ausente).");

  let res: Response;
  try {
    res = await fetch(`${apiUrl()}${path}`, {
      method,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
      headers: {
        access_token: key,
        "Content-Type": "application/json",
        ...(idempotencyKey ? { "idempotency-key": idempotencyKey } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (e) {
    const causa =
      e instanceof Error && e.name === "TimeoutError"
        ? "timeout"
        : "falha de rede";
    throw new Error(`Asaas indisponível (${causa}) em ${method} ${path}.`);
  }

  // DELETE de recurso já removido devolve 404 — quem chama decide se tolera,
  // então o status vai junto em vez de virar exceção cega.
  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    // Corpo vazio/não-JSON: segue com null — o status basta para decidir.
  }
  return { status: res.status, json };
}

function errorDescription(json: unknown): string {
  const errors = (json as { errors?: { description?: string }[] })?.errors;
  return errors?.[0]?.description ?? "erro não detalhado";
}

export type AsaasCycle = "MONTHLY" | "YEARLY";

// Garante o cliente no Asaas para o CNPJ: procura um existente (contas criadas
// em checkouts anteriores ou manualmente no painel) e só cria se não houver.
// Devolve o id do cliente.
export async function ensureCustomer(input: {
  companyId: string;
  name: string;
  cnpj: string;
  email: string;
}): Promise<string> {
  // O Asaas indexa por dígitos; o banco guarda o CNPJ formatado.
  const digits = input.cnpj.replace(/\D+/g, "");

  const found = await asaasFetch(
    "GET",
    `/customers?cpfCnpj=${encodeURIComponent(digits)}`,
  );
  if (found.status === 200) {
    const data = (found.json as { data?: { id?: string }[] })?.data;
    const id = data?.[0]?.id;
    if (id) return id;
  }

  const created = await asaasFetch("POST", "/customers", {
    name: input.name,
    cpfCnpj: digits,
    email: input.email,
    // Amarra o cliente à empresa daqui — aparece no painel Asaas e volta nos
    // webhooks, permitindo conferência manual.
    externalReference: input.companyId,
  });
  if (created.status !== 200) {
    throw new Error(
      `Asaas recusou a criação do cliente: ${errorDescription(created.json)}`,
    );
  }
  const id = (created.json as { id?: string })?.id;
  if (!id) throw new Error("Asaas criou o cliente mas não devolveu o id.");
  return id;
}

// Data de vencimento da primeira cobrança: hoje + 2 dias no fuso de São Paulo
// (folga para boleto compensar sem vencer no ato; Pix/cartão pagam na hora).
// en-CA porque o locale formata como YYYY-MM-DD, o formato que o Asaas espera.
function firstDueDate(): string {
  const d = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
  }).format(d);
}

// Cria a assinatura recorrente. billingType UNDEFINED deixa o CLIENTE escolher
// Pix, boleto ou cartão na fatura do Asaas — casa com a Cláusula 5 do Termo.
export async function createSubscription(input: {
  customerId: string;
  companyId: string;
  value: number;
  cycle: AsaasCycle;
  description: string;
  idempotencyKey?: string;
}): Promise<string> {
  const res = await asaasFetch(
    "POST",
    "/subscriptions",
    {
      customer: input.customerId,
      billingType: "UNDEFINED",
      value: input.value,
      cycle: input.cycle,
      nextDueDate: firstDueDate(),
      description: input.description,
      externalReference: input.companyId,
    },
    input.idempotencyKey,
  );
  if (res.status !== 200) {
    throw new Error(
      `Asaas recusou a assinatura: ${errorDescription(res.json)}`,
    );
  }
  const id = (res.json as { id?: string })?.id;
  if (!id) throw new Error("Asaas criou a assinatura mas não devolveu o id.");
  return id;
}

// Remove uma assinatura no Asaas — usada antes de criar outra (renovação ou
// troca de ciclo) para não deixar duas cobranças recorrentes ativas. 404 é
// sucesso: a assinatura já não existia (removida no painel, por exemplo).
export async function deleteSubscription(
  subscriptionId: string,
): Promise<void> {
  const res = await asaasFetch(
    "DELETE",
    `/subscriptions/${encodeURIComponent(subscriptionId)}`,
  );
  if (res.status !== 200 && res.status !== 404) {
    throw new Error(
      `Asaas recusou a remoção da assinatura: ${errorDescription(res.json)}`,
    );
  }
}

// Cobranças antigas não são removidas automaticamente ao excluir uma
// assinatura. Cancelamos somente PENDING/OVERDUE; estados pagos nunca recebem
// DELETE. A API não oferece uma operação de "cancelar todas" com essa garantia,
// por isso listamos e examinamos cada pagamento antes de cancelar.
export async function cancelOutstandingPayments(
  subscriptionId: string,
): Promise<void> {
  let offset = 0;
  while (true) {
    const res = await asaasFetch(
      "GET",
      `/payments?subscription=${encodeURIComponent(subscriptionId)}&limit=100&offset=${offset}`,
    );
    if (res.status !== 200) {
      throw new Error(
        `Asaas não permitiu listar pagamentos antigos: ${errorDescription(res.json)}`,
      );
    }
    const page = res.json as {
      data?: { id?: string; status?: string }[];
      hasMore?: boolean;
    };
    for (const payment of page.data ?? []) {
      if (
        payment.id &&
        (payment.status === "PENDING" || payment.status === "OVERDUE")
      ) {
        const canceled = await asaasFetch(
          "DELETE",
          `/payments/${encodeURIComponent(payment.id)}`,
        );
        if (![200, 204, 404].includes(canceled.status)) {
          throw new Error(
            `Asaas recusou o cancelamento da cobrança antiga: ${errorDescription(canceled.json)}`,
          );
        }
      }
    }
    if (!page.hasMore || (page.data ?? []).length === 0) return;
    offset += page.data?.length ?? 0;
  }
}

// Ciclo de uma assinatura no Asaas ("MONTHLY"/"YEARLY") — o webhook usa para
// gravar o billingCycle certo sem confiar em estado local. null em falha:
// quem chama tem fallback.
export async function subscriptionCycle(
  subscriptionId: string,
): Promise<AsaasCycle | null> {
  try {
    const res = await asaasFetch(
      "GET",
      `/subscriptions/${encodeURIComponent(subscriptionId)}`,
    );
    if (res.status !== 200) return null;
    const cycle = (res.json as { cycle?: string })?.cycle;
    return cycle === "MONTHLY" || cycle === "YEARLY" ? cycle : null;
  } catch {
    return null;
  }
}

// URL da fatura da primeira cobrança da assinatura (o Asaas gera o pagamento
// junto com a assinatura). null quando a cobrança ainda não materializou —
// nesse caso ela chega por e-mail ao cliente e a página avisa.
export async function firstPaymentUrl(
  subscriptionId: string,
): Promise<string | null> {
  const res = await asaasFetch(
    "GET",
    `/payments?subscription=${encodeURIComponent(subscriptionId)}&limit=1`,
  );
  if (res.status !== 200) return null;
  const data = (res.json as { data?: { invoiceUrl?: string }[] })?.data;
  return data?.[0]?.invoiceUrl ?? null;
}

// Pagamento como o Asaas o conhece — é o que o webhook confere ANTES de
// mutar qualquer coisa: o payload do webhook é só um aviso (autenticado por
// token estático, sem assinatura), a verdade é esta consulta. Campos
// normalizados para string/number ou null; nada pessoal (o Asaas devolve só
// ids e valores aqui, e é isso que repassamos).
export type AsaasPayment = {
  id: string;
  status: string;
  customer: string | null;
  subscription: string | null;
  externalReference: string | null;
  value: number | null;
};

// GET /payments/{id}. null quando o Asaas responde que o pagamento não existe
// (ou qualquer status != 200); LANÇA em falha de rede/timeout — quem chama
// distingue "não existe" (ignorar) de "não consegui perguntar" (tentar depois).
export async function getPayment(
  paymentId: string,
): Promise<AsaasPayment | null> {
  const res = await asaasFetch(
    "GET",
    `/payments/${encodeURIComponent(paymentId)}`,
  );
  if (res.status !== 200) return null;
  const p = res.json as {
    id?: unknown;
    status?: unknown;
    customer?: unknown;
    subscription?: unknown;
    externalReference?: unknown;
    value?: unknown;
  } | null;
  if (!p || typeof p.id !== "string" || typeof p.status !== "string") {
    return null;
  }
  const str = (v: unknown) => (typeof v === "string" && v ? v : null);
  return {
    id: p.id,
    status: p.status,
    customer: str(p.customer),
    subscription: str(p.subscription),
    externalReference: str(p.externalReference),
    value:
      typeof p.value === "number" && Number.isFinite(p.value) ? p.value : null,
  };
}
