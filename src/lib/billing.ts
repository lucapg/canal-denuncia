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
};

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

// Painel bloqueado até regularizar: trial vencido ou conta suspensa.
// PAST_DUE mantém acesso (carência de cobrança em atraso) e CANCELED cai na
// suspensão só quando o backoffice marcar SUSPENDED — decisão manual.
export function painelBloqueado(
  company: BillingCompany,
  now: Date = new Date(),
): boolean {
  return trialExpirado(company, now) || company.status === "SUSPENDED";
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
// A faixa vem SEMPRE do headcount declarado no cadastro (tierForHeadcount) —
// a empresa não escolhe faixa menor no checkout.
// ============================================================================
export function checkoutUrl(
  _tier: PriceTier,
  _cycle: BillingCycle,
): string | null {
  return null;
}
