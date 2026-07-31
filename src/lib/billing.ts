// Estado comercial da conta e checkout por faixa de colaboradores.
//
// Regra de ouro: cobrança só bloqueia o PAINEL da empresa. O canal público do
// denunciante (/c/[slug], envio e acompanhamento) NUNCA passa por estas
// funções — denunciante não pode ser punido por trial vencido da empresa.

import {
  PRICE_TIERS,
  ENTERPRISE_HEADCOUNT,
  ANNUAL_MONTHS_CHARGED,
  type PriceTier,
} from "./plans";

export type BillingCompany = {
  status: string;
  trialEndsAt: Date | null;
  // Fim da vigência paga registrada pelo backoffice (nulo = sem adesão
  // registrada; contas antigas ACTIVE sem registro nunca são bloqueadas
  // por vencimento — só manualmente via SUSPENDED).
  subscriptionEndsAt: Date | null;
};

// Ciclo de cobrança gravado em Company.billingCycle (SQLite não tem enum no
// Prisma — String validada aqui). Distinto de BillingCycle ("mensal"/"anual"),
// que é o rótulo das ofertas no checkout/mailto.
export const SUBSCRIPTION_CYCLES = ["MENSAL", "ANUAL"] as const;
export type SubscriptionCycle = (typeof SUBSCRIPTION_CYCLES)[number];

export function isSubscriptionCycle(v: string): v is SubscriptionCycle {
  return (SUBSCRIPTION_CYCLES as readonly string[]).includes(v);
}

export function cycleLabel(cycle: string | null | undefined): string {
  if (cycle === "MENSAL") return "mensal";
  if (cycle === "ANUAL") return "anual";
  return "—";
}

// Carência após o fim da vigência paga (subscriptionEndsAt) antes de bloquear
// o painel: 7 dias. Cobre o intervalo normal entre vencer e o pagamento da
// renovação ser confirmado manualmente (sem gateway, a ativação depende do
// backoffice) sem punir o cliente pontual. Depois disso, o painel bloqueia
// como no trial vencido — e o canal do denunciante segue NUNCA bloqueado.
export const GRACE_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

// Duração do trial gratuito (dias corridos). Fonte única: o cadastro
// (/comecar) grava trialEndsAt com ela e a página de assinatura desenha a
// barra de progresso do teste sobre o mesmo total.
export const TRIAL_TOTAL_DAYS = 30;

// Trial vencido: nasceu TRIAL e o prazo (trialEndsAt) já passou.
export function trialExpirado(
  company: BillingCompany,
  now: Date = new Date(),
): boolean {
  return (
    company.status === "TRIAL" &&
    company.trialEndsAt != null &&
    company.trialEndsAt.getTime() <= now.getTime()
  );
}

// Assinatura vencida: há vigência registrada e ela já terminou (independe da
// carência — usada para AVISAR na página de assinatura desde o dia seguinte).
export function assinaturaVencida(
  company: BillingCompany,
  now: Date = new Date(),
): boolean {
  return (
    company.status !== "TRIAL" &&
    company.subscriptionEndsAt != null &&
    company.subscriptionEndsAt.getTime() <= now.getTime()
  );
}

// Painel bloqueado até regularizar: trial vencido, conta suspensa ou
// assinatura vencida há mais de GRACE_DAYS. PAST_DUE sem vigência registrada
// mantém acesso (carência manual) e CANCELED sem vigência cai na suspensão só
// quando o backoffice marcar SUSPENDED; com vigência registrada, o vencimento
// + carência bloqueia em qualquer status pago.
export function painelBloqueado(
  company: BillingCompany,
  now: Date = new Date(),
): boolean {
  if (trialExpirado(company, now) || company.status === "SUSPENDED") {
    return true;
  }
  return (
    assinaturaVencida(company, now) &&
    now.getTime() - (company.subscriptionEndsAt as Date).getTime() >
      GRACE_DAYS * DAY_MS
  );
}

// Dias até uma data (arredonda para cima: "vence hoje à noite" = 1). Zero ou
// negativo = já passou. Mesma régua do diasRestantes do backoffice.
export function diasAte(fim: Date, now: Date = new Date()): number {
  return Math.ceil((fim.getTime() - now.getTime()) / DAY_MS);
}

export type AssinaturaResumoInput = {
  status: string;
  trialEndsAt: Date | null;
  billingCycle: string | null;
  subscriptionEndsAt: Date | null;
};

function plural(n: number): string {
  return n === 1 ? "" : "s";
}

// Resumo CURTO do estado da assinatura, com o tempo restante quando existe —
// usado no hint do hub de Configurações (e onde mais couber uma linha).
// Ex.: "Trial — 12 dias restantes" · "Anual — válida até 09/07/2027" ·
// "Vencida há 3 dias" · "Ativa — renovação não registrada".
export function resumoAssinatura(
  c: AssinaturaResumoInput,
  now: Date = new Date(),
): string {
  if (c.status === "TRIAL") {
    if (!c.trialEndsAt) return "Trial";
    const dias = diasAte(c.trialEndsAt, now);
    return dias > 0
      ? `Trial — ${dias} dia${plural(dias)} restante${plural(dias)}`
      : "Trial vencido";
  }
  if (c.status === "SUSPENDED") return "Conta suspensa";
  if (c.billingCycle && c.subscriptionEndsAt) {
    const ciclo = cycleLabel(c.billingCycle);
    const cicloCap = ciclo.charAt(0).toUpperCase() + ciclo.slice(1);
    const dias = diasAte(c.subscriptionEndsAt, now);
    if (dias <= 0) {
      const ha = -dias;
      return ha === 0
        ? `${cicloCap} — venceu hoje`
        : `${cicloCap} — vencida há ${ha} dia${plural(ha)}`;
    }
    return `${cicloCap} — válida até ${c.subscriptionEndsAt.toLocaleDateString("pt-BR")}`;
  }
  if (c.status === "PAST_DUE") return "Pagamento pendente";
  if (c.status === "ACTIVE") return "Ativa — renovação não registrada";
  return c.status;
}

// Fim da vigência a partir do início e do ciclo: +1 mês (MENSAL) ou +12 meses
// (ANUAL), no calendário, com clamp no fim do mês (31/01 + 1 mês = 28/02 ou
// 29/02 — nunca transborda para março). Usada pelo backoffice ao registrar
// adesão/renovação.
export function fimDaVigencia(inicio: Date, cycle: SubscriptionCycle): Date {
  const months = cycle === "MENSAL" ? 1 : 12;
  const d = new Date(inicio);
  const dia = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const ultimoDia = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(dia, ultimoDia));
  return d;
}

// Faixa de preço da empresa a partir do headcount gravado (teto da faixa do
// cadastro ou número livre dos cadastros antigos). "ENTERPRISE" (2000+) não
// tem checkout self-service: vai para proposta dedicada. Sem headcount
// (cadastros muito antigos), assume a menor faixa — coerente com o MRR.
export function tierForHeadcount(
  n: number | null | undefined,
): PriceTier | "ENTERPRISE" {
  if (n == null) return PRICE_TIERS[0];
  if (n >= ENTERPRISE_HEADCOUNT.value) return "ENTERPRISE";
  return PRICE_TIERS.find((t) => n <= t.upTo) ?? "ENTERPRISE";
}

// Preço anual da faixa (paga ANNUAL_MONTHS_CHARGED mensalidades, usa 12).
export function annualPriceForTier(tier: PriceTier): number {
  return tier.monthly * ANNUAL_MONTHS_CHARGED;
}

export type BillingCycle = "mensal" | "anual";

// ============================================================================
// PONTO DE INTEGRAÇÃO DO GATEWAY DE PAGAMENTO (isolado de propósito).
//
// Quando um gateway for escolhido (Stripe, Mercado Pago, Asaas...), esta
// função passa a devolver a URL de checkout da faixa+ciclo — por exemplo, o
// Payment Link do preço correspondente. Enquanto devolver null, a página
// /admin/assinatura usa o CTA de contato (e-mail para faturamento/Pix/cartão,
// conforme a Cláusula 5 do Termo de Adesão) como caminho de pagamento.
//
// Regras para quando o gateway entrar:
// - A FAIXA vem SEMPRE do headcount declarado no cadastro (tierForHeadcount)
//   — a empresa não escolhe faixa menor no checkout;
// - O CICLO default do direcionamento pós-trial é o pretendido no cadastro
//   (Company.intendedBillingCycle — a oferta mensal/anual clicada na landing;
//   nulo em contas antigas => "mensal"). O cliente PODE trocar o ciclo no
//   checkout: intendedBillingCycle é intenção, não contrato — a adesão
//   efetivada é que grava billingCycle/subscription*.
// ============================================================================
export function checkoutUrl(
  _tier: PriceTier,
  _cycle: BillingCycle,
): string | null {
  return null;
}
