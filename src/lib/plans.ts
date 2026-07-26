// Planos e o que cada um habilita. O compliance-core (categorias, anonimato,
// protocolo, chat, auditoria, relatório) está em TODOS os planos — a empresa
// pequena precisa disso por lei. O plano vale por CNPJ: matriz e cada filial
// contratam o seu próprio canal (não existe multi-unidades).

export const PLANS = {
  ESSENCIAL: "ESSENCIAL",
  CRESCIMENTO: "CRESCIMENTO",
  SOB_MEDIDA: "SOB_MEDIDA",
} as const;

export type Plan = (typeof PLANS)[keyof typeof PLANS];

const PLAN_LABELS: Record<string, string> = {
  ESSENCIAL: "Essencial",
  CRESCIMENTO: "Crescimento",
  SOB_MEDIDA: "Sob medida",
};

export function planLabel(plan: string): string {
  return PLAN_LABELS[plan] ?? plan;
}

// Preço mensal por plano (R$). Fonte única para métricas internas (MRR);
// os cards da home têm os mesmos valores em src/app/page.tsx (PLANOS).
export const PLAN_PRICES: Record<string, number> = {
  ESSENCIAL: 59,
  CRESCIMENTO: 129,
  SOB_MEDIDA: 299,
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

// Deriva o plano pelo número de colaboradores (mesma faixa dos cards da home):
// até 50 -> Essencial, até 200 -> Crescimento, acima -> Sob medida.
export function planFromHeadcount(n: number): Plan {
  if (n <= 50) return PLANS.ESSENCIAL;
  if (n <= 200) return PLANS.CRESCIMENTO;
  return PLANS.SOB_MEDIDA;
}
