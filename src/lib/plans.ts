// Planos e o que cada um habilita. O compliance-core (categorias, anonimato,
// protocolo, chat, auditoria, relatório) está em TODOS os planos — a empresa
// pequena precisa disso por lei. Os planos maiores agregam escala e serviço.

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

// Múltiplas unidades (vários canais) são um recurso de escala: disponível a
// partir do plano Crescimento.
export function planAllowsMultiChannel(plan: string): boolean {
  return plan === PLANS.CRESCIMENTO || plan === PLANS.SOB_MEDIDA;
}

// Deriva o plano pelo número de colaboradores (mesma faixa dos cards da home):
// até 50 -> Essencial, até 200 -> Crescimento, acima -> Sob medida.
export function planFromHeadcount(n: number): Plan {
  if (n <= 50) return PLANS.ESSENCIAL;
  if (n <= 200) return PLANS.CRESCIMENTO;
  return PLANS.SOB_MEDIDA;
}
