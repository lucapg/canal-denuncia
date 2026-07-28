// Planos e o que cada um habilita. O compliance-core (categorias, anonimato,
// protocolo, chat, auditoria, relatório) está em TODOS os planos — a empresa
// pequena precisa disso por lei. O plano vale por CNPJ: matriz e cada filial
// contratam o seu próprio canal (não existe multi-unidades).

// Preço por FAIXA de colaboradores (desde 28/07/2026; antes era preço único de
// R$ 147/mês), cobrado por CNPJ. O anual mantém a mecânica de sempre: paga 10
// mensalidades e usa 12 meses, em qualquer faixa. Os planos antigos
// (ESSENCIAL/CRESCIMENTO/SOB_MEDIDA) permanecem como rótulos legados das
// empresas já gravadas no banco — o preço vem sempre da faixa de colaboradores.
// Empresas com 2000 ou mais colaboradores não entram pelo self-service:
// vão para o "fale conosco" (ver ENTERPRISE_HEADCOUNT).
export const PLANS = {
  UNICO: "UNICO",
  ESSENCIAL: "ESSENCIAL",
  CRESCIMENTO: "CRESCIMENTO",
  SOB_MEDIDA: "SOB_MEDIDA",
} as const;

export type Plan = (typeof PLANS)[keyof typeof PLANS];

// Faixas de preço por número de colaboradores (R$/mês). Fonte única para a
// home, termo e métricas (MRR). `upTo` é o teto de colaboradores da faixa.
export const PRICE_TIERS = [
  { upTo: 19, label: "1 a 19", monthly: 49 },
  { upTo: 99, label: "20 a 99", monthly: 99 },
  { upTo: 499, label: "100 a 499", monthly: 197 },
  { upTo: 1999, label: "500 a 1999", monthly: 499 },
] as const;

export type PriceTier = (typeof PRICE_TIERS)[number];

// Menor mensalidade — para o "a partir de R$ X/mês" da home, blog e CTAs.
export const STARTING_MONTHLY_PRICE = PRICE_TIERS[0].monthly;

export const ANNUAL_MONTHS_CHARGED = 10; // anual: paga 10, usa 12

// Preço mensal a partir do headcount gravado (teto da faixa do cadastro ou
// número livre dos cadastros antigos). Sem headcount, assume a menor faixa —
// conservador para MRR. Valores acima de 1999 (não deveriam existir no
// self-service) caem na maior faixa.
export function monthlyPriceForHeadcount(
  n: number | null | undefined,
): number {
  if (n == null) return STARTING_MONTHLY_PRICE;
  const tier = PRICE_TIERS.find((t) => n <= t.upTo);
  return tier ? tier.monthly : PRICE_TIERS[PRICE_TIERS.length - 1].monthly;
}

const PLAN_LABELS: Record<string, string> = {
  UNICO: "Único",
  ESSENCIAL: "Essencial (legado)",
  CRESCIMENTO: "Crescimento (legado)",
  SOB_MEDIDA: "Sob medida (legado)",
};

export function planLabel(plan: string): string {
  return PLAN_LABELS[plan] ?? plan;
}

// Faixas de colaboradores do cadastro (/comecar). O value é o TETO da faixa —
// número representativo gravado em Company.headcount (Int), o que mantém a
// auditoria de porte abaixo (limiares 50/200), o preço por faixa
// (monthlyPriceForHeadcount) e o backoffice sem migração. As subdivisões
// 20-49/50-99 e 100-200/201-499 têm o mesmo preço, mas preservam os limiares
// da auditoria de porte e os values já gravados no banco.
export const HEADCOUNT_RANGES = [
  { value: 19, label: "1 a 19" },
  { value: 49, label: "20 a 49" },
  { value: 99, label: "50 a 99" },
  { value: 200, label: "100 a 200" },
  { value: 499, label: "201 a 499" },
  { value: 1999, label: "500 a 1999" },
] as const;

// Value 250 era o antigo rótulo "201 a 2000" (removido do cadastro quando o
// preço passou a ter faixas). Empresas já gravadas com ele continuam exibindo
// o rótulo antigo e caem na faixa de preço de 100 a 499.
const LEGACY_HEADCOUNT_LABELS: Record<number, string> = {
  250: "201 a 2000 (faixa antiga)",
};

// A partir de 2000 colaboradores não há self-service: a opção aparece no
// cadastro, mas leva ao "fale conosco" (proposta e onboarding dedicados).
// O value fica FORA de HEADCOUNT_RANGE_VALUES de propósito — o servidor
// rejeita cadastros com ele.
export const ENTERPRISE_HEADCOUNT = {
  value: 2500,
  label: "2000 ou mais",
} as const;

export const HEADCOUNT_RANGE_VALUES: number[] = HEADCOUNT_RANGES.map(
  (r) => r.value,
);

// Rótulo da faixa a partir do valor gravado (para exibição, ex.: backoffice).
export function headcountRangeLabel(n: number | null | undefined): string {
  if (n == null) return "—";
  if (n === ENTERPRISE_HEADCOUNT.value)
    return `${ENTERPRISE_HEADCOUNT.label} colaboradores`;
  const legacy = LEGACY_HEADCOUNT_LABELS[n];
  if (legacy) return `${legacy} colaboradores`;
  const range = HEADCOUNT_RANGES.find((r) => r.value === n);
  // Valores fora das faixas são cadastros antigos com número livre.
  return range ? `${range.label} colaboradores` : String(n);
}

// Sinal de auditoria: porte oficial da Receita incompatível com o headcount
// declarado. MICRO EMPRESA fatura até R$ 360 mil/ano (não sustenta folha de
// 50+); EPP até R$ 4,8 mi (não sustenta 200+). Limiares generosos de propósito.
// Mesma regra do scripts/audita-porte.js (JS puro, mantido em separado).
export function porteConflitaComHeadcount(
  porte: string | null | undefined,
  headcount: number | null | undefined,
): boolean {
  if (!porte || !headcount) return false;
  if (porte === "MICRO EMPRESA" && headcount > 50) return true;
  if (porte === "EMPRESA DE PEQUENO PORTE" && headcount > 200) return true;
  return false;
}

// Todo cadastro entra no mesmo plano (tudo incluído) — o que varia com o
// headcount é o preço (monthlyPriceForHeadcount), não o plano. O headcount
// também alimenta a auditoria de porte acima e métricas.
export function planFromHeadcount(_n: number): Plan {
  return PLANS.UNICO;
}
