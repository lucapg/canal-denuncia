// Webhook do Asaas: é AQUI que a assinatura é ativada/renovada — o checkout
// (actions.ts da página de assinatura) só cria a cobrança; a vigência é
// gravada na confirmação do pagamento.
//
// Contrato com o Asaas: respondemos 200 rápido, inclusive em erros de negócio
// (empresa não encontrada, evento ignorado) — senão a fila de reentrega trava
// e reenvia o mesmo evento para sempre. As exceções são autenticação
// (401/503) e payload ilegível (400). A idempotência fica em
// Company.asaasLastPaymentId: o mesmo pagamento pode chegar mais de uma vez
// (reentrega, e CONFIRMED + RECEIVED do mesmo payment) sem estender a
// vigência duas vezes.

import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fimDaVigencia, isSubscriptionCycle } from "@/lib/billing";
import { subscriptionCycle } from "@/lib/asaas";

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

  let body: WebhookBody;
  try {
    body = (await request.json()) as WebhookBody;
  } catch {
    return NextResponse.json({ error: "payload_ilegivel" }, { status: 400 });
  }

  const event = body.event ?? "";
  const payment = body.payment;

  // Só pagamentos de assinatura interessam; todo o resto (refunds,
  // cancelamentos, eventos de cobrança avulsa) fica manual no backoffice.
  const relevante =
    event === "PAYMENT_CONFIRMED" ||
    event === "PAYMENT_RECEIVED" ||
    event === "PAYMENT_OVERDUE";
  if (!relevante || !payment?.id) {
    return NextResponse.json({ received: true });
  }

  // Localiza a empresa: preferimos o externalReference (gravado por nós na
  // criação da assinatura = Company.id) e caímos para a assinatura salva —
  // cobre pagamento de assinatura antiga que ainda referencia a empresa.
  const company =
    (payment.externalReference
      ? await prisma.company.findUnique({
          where: { id: payment.externalReference },
        })
      : null) ??
    (payment.subscription
      ? await prisma.company.findFirst({
          where: { asaasSubscriptionId: payment.subscription },
        })
      : null);
  if (!company) {
    console.warn(
      `[asaas-webhook] empresa não encontrada para ${event} payment=${payment.id}`,
    );
    return NextResponse.json({ received: true });
  }

  if (event === "PAYMENT_OVERDUE") {
    // Atraso NUNCA rebaixa trial nem sobrescreve SUSPENDED/CANCELED manuais.
    // Também não mexe nas datas: a carência (GRACE_DAYS) já governa o
    // bloqueio a partir de subscriptionEndsAt.
    if (company.status === "ACTIVE" || company.status === "PAST_DUE") {
      await prisma.company.update({
        where: { id: company.id },
        data: { status: "PAST_DUE" },
      });
    }
    return NextResponse.json({ received: true });
  }

  // PAYMENT_CONFIRMED / PAYMENT_RECEIVED — pagamento efetivado.
  // Dedupe: já processamos este pagamento (reentrega ou o par de eventos).
  if (company.asaasLastPaymentId === payment.id) {
    return NextResponse.json({ received: true });
  }

  // Ciclo: a fonte da verdade é a assinatura no Asaas (cobre troca de ciclo
  // paga antes de o webhook chegar). Se a consulta falhar, cai para o que já
  // está gravado e, por fim, para a intenção do cadastro.
  const asaasCycle = payment.subscription
    ? await subscriptionCycle(payment.subscription)
    : null;
  const ciclo =
    asaasCycle === "YEARLY"
      ? "ANUAL"
      : asaasCycle === "MONTHLY"
        ? "MENSAL"
        : company.billingCycle && isSubscriptionCycle(company.billingCycle)
          ? company.billingCycle
          : company.intendedBillingCycle &&
              isSubscriptionCycle(company.intendedBillingCycle)
            ? company.intendedBillingCycle
            : "MENSAL";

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

  await prisma.company.update({
    where: { id: company.id },
    data: {
      status: "ACTIVE",
      billingCycle: ciclo,
      subscriptionStartedAt: base,
      subscriptionEndsAt: fimDaVigencia(base, ciclo),
      asaasLastPaymentId: payment.id,
    },
  });

  return NextResponse.json({ received: true });
}
