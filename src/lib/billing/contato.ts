// CTA de pagamento por E-MAIL comercial, com os dados da contratação já
// preenchidos (faturamento com NFS-e, Pix ou cartão — Cláusula 5 do Termo de
// Adesão). É o caminho quando o checkout Asaas está desligado (sem
// ASAAS_API_KEY, conta sem CNPJ) e a alternativa citada nos avisos de erro.

import { BRAND } from "../brand";
import type { PriceTier } from "./plans";
import { annualPriceForTier, type BillingCycle } from "./assinatura";
import { fmtBRL } from "../formato";

export function paymentHref(
  tier: PriceTier,
  cycle: BillingCycle,
  companyName: string,
  cnpj: string | null,
): string {
  const price =
    cycle === "mensal"
      ? `${fmtBRL(tier.monthly)}/mês`
      : `${fmtBRL(annualPriceForTier(tier))}/ano`;
  const subject = `Assinatura ${BRAND.name} — plano ${cycle} — faixa ${tier.label} colaboradores`;
  const body = [
    `Empresa: ${companyName}`,
    `CNPJ: ${cnpj ?? "—"}`,
    `Faixa de colaboradores: ${tier.label}`,
    `Oferta: ${cycle} (${price})`,
    "",
    "Quero contratar. Forma de pagamento preferida (faturamento com NFS-e, Pix ou cartão):",
  ].join("\n");
  return `mailto:${BRAND.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
