// Webhook do Asaas: é AQUI que a assinatura é ativada/renovada — o checkout
// (actions.ts da página de assinatura) só cria a cobrança; a vigência é
// gravada na confirmação do pagamento.
//
// Contrato com o Asaas: respondemos 200 rápido, inclusive em erros de negócio
// (empresa não encontrada, evento ignorado, pagamento que não bate com o que
// o Asaas diz) — senão a fila de reentrega trava e reenvia o mesmo evento
// para sempre. As exceções: autenticação (401/503), payload ilegível ou
// grande demais (400/413) e Asaas inalcançável na conferência (503 — aí
// QUEREMOS a reentrega, porque o pagamento é real e ainda não foi creditado).
//
// O payload NÃO é confiável: o Asaas autentica por token estático (sem
// assinatura), e o externalReference é o Company.id, que aparece em URLs.
// Por isso, antes de qualquer mutação, o pagamento é buscado no Asaas
// (GET /payments/{id}) e conferido: status, cliente, assinatura e valor da
// faixa/ciclo. O payload só diz "olhe o pagamento X"; a verdade vem da API.
//
// Idempotência: AsaasWebhookEvent (unique paymentId+ação) guarda TODO evento
// já aplicado — Company.asaasLastPaymentId continua sendo gravado (backoffice
// mostra), mas só lembrava o último e deixava a sequência A, B, A reprocessar.

import crypto from "crypto";
import { NextResponse } from "next/server";
import { Prisma, type Company } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  fimDaVigencia,
  ehCicloDeCobranca,
  precosVigentes,
  type CicloDeCobranca,
} from "@/lib/billing/assinatura";
import {
  getPayment,
  subscriptionCycle,
  type AsaasPayment,
} from "@/lib/billing/asaas";

// Teto do corpo: os eventos reais do Asaas têm poucos KB. Acima disso é lixo
// ou abuso — recusado ANTES do JSON.parse (Content-Length quando informado,
// e o tamanho do texto lido, porque o header pode faltar ou mentir).
const MAX_BODY_BYTES = 64 * 1024;

// Ações deduplicadas em AsaasWebhookEvent.event (ver comentário no schema).
const ACAO_PAGO = "PAYMENT_PAID";
const ACAO_ATRASO = "PAYMENT_OVERDUE";

// Comparação constante-time do token do webhook. O hash iguala os tamanhos
// antes do timingSafeEqual (que exige buffers do mesmo comprimento e vazaria
// o tamanho num compare direto).
function tokenConfere(recebido: string, esperado: string): boolean {
  const a = crypto.createHash("sha256").update(recebido).digest();
  const b = crypto.createHash("sha256").update(esperado).digest();
  return crypto.timingSafeEqual(a, b);
}

type WebhookBody = {
  event?: string;
  payment?: {
    id?: string;
    subscription?: string;
    externalReference?: string;
  };
};

type CompanyRow = Company;

// Violação de unique do Prisma (P2002): o evento já foi aplicado por outra
// entrega concorrente — a transação inteira foi desfeita, nada a corrigir.
function isUniqueViolation(e: unknown): boolean {
  return (
    e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002"
  );
}

// Confere o pagamento REAL (consultado no Asaas) contra o que temos da
// empresa. Devolve null quando tudo bate, ou o motivo (curto, sem dado
// pessoal — vai para o log) quando não. `expectedStatuses` depende do evento.
function motivoRecusa(
  company: CompanyRow,
  pago: AsaasPayment,
  expectedStatuses: readonly string[],
): string | null {
  if (!expectedStatuses.includes(pago.status)) {
    return `status ${pago.status} não é ${expectedStatuses.join("/")}`;
  }
  // O cliente é o vínculo forte: um pagamento legítimo de outra empresa com
  // externalReference trocado cai aqui. Sem asaasCustomerId gravado (empresa
  // que nunca passou pelo checkout) não há como conferir — recusa e o
  // backoffice registra a adesão manualmente, como sempre fez.
  if (!company.asaasCustomerId || pago.customer !== company.asaasCustomerId) {
    return "cliente não confere";
  }
  // Assinatura: se temos uma registrada, o pagamento tem de ser dela. Sem
  // registro (assinatura criada fora do checkout) aceitamos — o cliente já
  // bateu — e deixamos o aviso no log.
  if (
    company.asaasSubscriptionId &&
    pago.subscription !== company.asaasSubscriptionId
  ) {
    return "assinatura não confere";
  }
  return null;
}

// Ciclo da vigência: a fonte da verdade é a assinatura no Asaas (cobre troca
// de ciclo paga antes de o webhook chegar). Se a consulta falhar, cai para o
// que já está gravado e, por fim, para a intenção do cadastro.
async function resolverCiclo(
  company: CompanyRow,
  subscriptionId: string | null,
): Promise<CicloDeCobranca> {
  const asaasCycle = subscriptionId
    ? await subscriptionCycle(subscriptionId)
    : null;
  if (asaasCycle === "YEARLY") return "ANUAL";
  if (asaasCycle === "MONTHLY") return "MENSAL";
  if (company.billingCycle && ehCicloDeCobranca(company.billingCycle)) {
    return company.billingCycle;
  }
  if (
    company.intendedBillingCycle &&
    ehCicloDeCobranca(company.intendedBillingCycle)
  ) {
    return company.intendedBillingCycle;
  }
  return "MENSAL";
}

export async function POST(request: Request) {
  // Sem o token configurado o endpoint fica DESLIGADO (503): nunca processar
  // webhook sem autenticação — qualquer um poderia ativar uma assinatura.
  const esperado = process.env.ASAAS_WEBHOOK_TOKEN;
  if (!esperado) {
    return NextResponse.json({ error: "webhook_desligado" }, { status: 503 });
  }
  const recebido = request.headers.get("asaas-access-token") ?? "";
  if (!recebido || !tokenConfere(recebido, esperado)) {
    return NextResponse.json({ error: "nao_autorizado" }, { status: 401 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "payload_grande" }, { status: 413 });
  }

  let body: WebhookBody;
  try {
    const texto = await request.text();
    if (Buffer.byteLength(texto, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "payload_grande" }, { status: 413 });
    }
    body = JSON.parse(texto) as WebhookBody;
  } catch {
    return NextResponse.json({ error: "payload_ilegivel" }, { status: 400 });
  }

  const event = typeof body?.event === "string" ? body.event : "";
  const payment = body?.payment;
  const paymentId =
    typeof payment?.id === "string" && payment.id ? payment.id : null;

  // Só pagamentos de assinatura interessam; todo o resto (refunds,
  // cancelamentos, eventos de cobrança avulsa) fica manual no backoffice.
  const relevante =
    event === "PAYMENT_CONFIRMED" ||
    event === "PAYMENT_RECEIVED" ||
    event === "PAYMENT_OVERDUE";
  if (!relevante || !paymentId) {
    return NextResponse.json({ received: true });
  }

  // Localiza a empresa: preferimos o externalReference (gravado por nós na
  // criação da assinatura = Company.id) e caímos para a assinatura salva —
  // cobre pagamento de assinatura antiga que ainda referencia a empresa.
  // Ainda é o payload falando; a conferência com o Asaas vem a seguir.
  //
  // SEM `select` de propósito, contra a convenção do resto do repositório: o
  // valor esperado do pagamento sai de precosVigentes(company), que precisa de
  // founderMonthlyPrice. Um select "higienizador" aqui faria a condição de
  // fundador sumir do cálculo em silêncio, e o fundador voltaria a pagar sem
  // ativar a conta. Os testes de fundador em test/asaas-webhook.test.ts são o
  // que impede essa regressão.
  const company =
    (typeof payment?.externalReference === "string" && payment.externalReference
      ? await prisma.company.findUnique({
          where: { id: payment.externalReference },
        })
      : null) ??
    (typeof payment?.subscription === "string" && payment.subscription
      ? await prisma.company.findFirst({
          where: { asaasSubscriptionId: payment.subscription },
        })
      : null);
  if (!company) {
    console.warn(
      `[asaas-webhook] empresa não encontrada para ${event} payment=${paymentId}`,
    );
    return NextResponse.json({ received: true });
  }

  const acao = event === "PAYMENT_OVERDUE" ? ACAO_ATRASO : ACAO_PAGO;

  // Dedupe barato antes de bater no Asaas (o cadeado de verdade é o unique
  // na transação, mais abaixo). Cobre reentregas e o par CONFIRMED+RECEIVED.
  const jaAplicado =
    (acao === ACAO_PAGO && company.asaasLastPaymentId === paymentId) ||
    (await prisma.asaasWebhookEvent.findUnique({
      where: { paymentId_event: { paymentId, event: acao } },
      select: { id: true },
    })) != null;
  if (jaAplicado) {
    return NextResponse.json({ received: true });
  }

  // A VERDADE: o pagamento como o Asaas o conhece. Inalcançável → 503 para o
  // Asaas reentregar (o pagamento é real; ficar sem creditar seria pior).
  // Não existe (null) → alguém inventou o id: ignora com 200.
  let pago: AsaasPayment | null;
  try {
    pago = await getPayment(paymentId);
  } catch (e) {
    console.warn(
      `[asaas-webhook] Asaas indisponível ao conferir payment=${paymentId}: ${
        e instanceof Error ? e.message : "erro"
      }`,
    );
    return NextResponse.json({ error: "asaas_indisponivel" }, { status: 503 });
  }
  if (!pago) {
    console.warn(
      `[asaas-webhook] payment=${paymentId} não existe no Asaas (${event}, company=${company.id}) — ignorado`,
    );
    return NextResponse.json({ received: true });
  }

  const recusa = motivoRecusa(
    company,
    pago,
    acao === ACAO_ATRASO ? ["OVERDUE"] : ["CONFIRMED", "RECEIVED"],
  );
  if (recusa) {
    console.warn(
      `[asaas-webhook] ${event} payment=${paymentId} company=${company.id} recusado: ${recusa}`,
    );
    return NextResponse.json({ received: true });
  }
  if (!company.asaasSubscriptionId) {
    console.warn(
      `[asaas-webhook] ${event} payment=${paymentId} company=${company.id} sem assinatura registrada (subscription=${pago.subscription ?? "-"}) — aceito`,
    );
  }

  if (acao === ACAO_ATRASO) {
    // Atraso NUNCA rebaixa trial nem sobrescreve SUSPENDED/CANCELED manuais.
    // Também não mexe nas datas: a carência (CARENCIA_DIAS) já governa o
    // bloqueio a partir de subscriptionEndsAt.
    try {
      await prisma.$transaction([
        prisma.asaasWebhookEvent.create({
          data: { paymentId, event: acao, companyId: company.id },
        }),
        ...(company.status === "ACTIVE" || company.status === "PAST_DUE"
          ? [
              prisma.company.update({
                where: { id: company.id },
                data: { status: "PAST_DUE" },
              }),
            ]
          : []),
      ]);
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
    return NextResponse.json({ received: true });
  }

  // PAYMENT_CONFIRMED / PAYMENT_RECEIVED — pagamento efetivado.

  // Valor: pelo menos o preço VIGENTE da empresa no ciclo que o Asaas diz —
  // a condição de fundador, quando existe, substitui a faixa. Conferir contra a
  // faixa aqui recusaria o pagamento de um fundador (R$ 49 < R$ 99) e a conta
  // ficaria sem ativar DEPOIS de o cliente pagar. Enterprise sem condição de
  // fundador não tem preço self-service: a adesão é registrada no backoffice.
  const ciclo = await resolverCiclo(company, pago.subscription);
  const precos = precosVigentes(company);
  if (!precos) {
    console.warn(
      `[asaas-webhook] ${event} payment=${paymentId} company=${company.id} recusado: faixa enterprise sem preço self-service`,
    );
    return NextResponse.json({ received: true });
  }
  const valorEsperado = ciclo === "ANUAL" ? precos.anual : precos.mensal;
  if (pago.value == null || pago.value < valorEsperado) {
    console.warn(
      `[asaas-webhook] ${event} payment=${paymentId} company=${company.id} recusado: valor ${pago.value ?? "-"} < esperado ${valorEsperado} (${ciclo})`,
    );
    return NextResponse.json({ received: true });
  }
  // Pagou MAIS do que o registrado aqui: aceita (o dinheiro entrou), mas grita.
  // São duas fontes de verdade para o preço — este banco e a assinatura no
  // Asaas — e nada as reconcilia. A direção "a menor" já bloqueia acima; sem
  // esta linha, a direção "a maior" seria invisível, e ela é a pior das duas:
  // é o cliente pagando acima do que a carta-compromisso promete.
  if (pago.value > valorEsperado) {
    console.warn(
      `[asaas-webhook] ${event} payment=${paymentId} company=${company.id} DIVERGÊNCIA: cobrado ${pago.value} > registrado ${valorEsperado} (${ciclo}) — conferir a assinatura no Asaas`,
    );
  }

  // SUSPENDED e CANCELED são estados MANUAIS do backoffice: pagamento não
  // reativa. Registramos o pagamento (idempotência + asaasLastPaymentId) e
  // deixamos o status e a vigência como estão — o dono decide no backoffice.
  if (company.status === "SUSPENDED" || company.status === "CANCELED") {
    console.warn(
      `[asaas-webhook] ${event} payment=${paymentId} company=${company.id} status=${company.status}: pagamento registrado SEM reativar — decidir no backoffice`,
    );
    try {
      await prisma.$transaction([
        prisma.asaasWebhookEvent.create({
          data: { paymentId, event: acao, companyId: company.id },
        }),
        prisma.company.update({
          where: { id: company.id },
          data: { asaasLastPaymentId: paymentId },
        }),
      ]);
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
    return NextResponse.json({ received: true });
  }

  // Base da nova vigência: o cliente nunca perde dias que já tem —
  // - renovação antecipada estende A PARTIR DO FIM da vigência atual;
  // - conversão DURANTE o trial começa onde o trial terminaria (a landing
  //   promete 30 dias grátis antes de pagar; contratar cedo não pode comer
  //   os dias restantes, senão converter cedo vira punição);
  // - pagamento em atraso ou sem crédito vigente começa de agora.
  const agora = new Date();
  const candidatos = [agora.getTime()];
  if (company.subscriptionEndsAt && company.subscriptionEndsAt > agora) {
    candidatos.push(company.subscriptionEndsAt.getTime());
  }
  if (
    company.status === "TRIAL" &&
    company.trialEndsAt &&
    company.trialEndsAt > agora
  ) {
    candidatos.push(company.trialEndsAt.getTime());
  }
  const base = new Date(Math.max(...candidatos));

  // O create do evento na MESMA transação é o cadeado: reentrega concorrente
  // do mesmo pagamento (ou o par CONFIRMED+RECEIVED) viola o unique e desfaz
  // a extensão junto — a vigência nunca é creditada duas vezes.
  try {
    await prisma.$transaction([
      prisma.asaasWebhookEvent.create({
        data: { paymentId, event: acao, companyId: company.id },
      }),
      prisma.company.update({
        where: { id: company.id },
        data: {
          status: "ACTIVE",
          billingCycle: ciclo,
          subscriptionStartedAt: base,
          subscriptionEndsAt: fimDaVigencia(base, ciclo),
          asaasLastPaymentId: paymentId,
        },
      }),
    ]);
  } catch (e) {
    if (!isUniqueViolation(e)) throw e;
  }

  return NextResponse.json({ received: true });
}
