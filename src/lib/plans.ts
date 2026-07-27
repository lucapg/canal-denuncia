// Planos e o que cada um habilita. O compliance-core (categorias, anonimato,
// protocolo, chat, auditoria, relatório) está em TODOS os planos — a empresa
// pequena precisa disso por lei. O plano vale por CNPJ: matriz e cada filial
// contratam o seu próprio canal (não existe multi-unidades).

// Preço ÚNICO desde 26/07/2026: R$ 59/mês por CNPJ, qualquer porte (anual =
// 10 mensalidades por 12 meses de uso). Os planos antigos (ESSENCIAL/
// CRESCIMENTO/SOB_MEDIDA) permanecem como rótulos legados das empresas já
// gravadas no banco — todas passam a valer o preço único.
export const PLANS = {
  UNICO: "UNICO",
  ESSENCIAL: "ESSENCIAL",
  CRESCIMENTO: "CRESCIMENTO",
  SOB_MEDIDA: "SOB_MEDIDA",
} as const;

export type Plan = (typeof PLANS)[keyof typeof PLANS];

// Preço único (R$/mês). Fonte única para a home, termo e métricas (MRR).
export const MONTHLY_PRICE = 59;
export const ANNUAL_MONTHS_CHARGED = 10; // anual: paga 10, usa 12

const PLAN_LABELS: Record<string, string> = {
  UNICO: "Único",
  ESSENCIAL: "Essencial (legado)",
  CRESCIMENTO: "Crescimento (legado)",
  SOB_MEDIDA: "Sob medida (legado)",
};

export function planLabel(plan: string): string {
  return PLAN_LABELS[plan] ?? plan;
}

// Todos os planos (inclusive legados) valem o preço único.
export const PLAN_PRICES: Record<string, number> = {
  UNICO: MONTHLY_PRICE,
  ESSENCIAL: MONTHLY_PRICE,
  CRESCIMENTO: MONTHLY_PRICE,
  SOB_MEDIDA: MONTHLY_PRICE,
};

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

// Com o preço único, todo cadastro entra no mesmo plano. O headcount continua
// sendo coletado: alimenta a auditoria de porte acima e métricas.
export function planFromHeadcount(_n: number): Plan {
  return PLANS.UNICO;
}
