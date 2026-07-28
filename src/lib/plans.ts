// Planos e o que cada um habilita. O compliance-core (categorias, anonimato,
// protocolo, chat, auditoria, relatório) está em TODOS os planos — a empresa
// pequena precisa disso por lei. O plano vale por CNPJ: matriz e cada filial
// contratam o seu próprio canal (não existe multi-unidades).

// Preço ÚNICO (R$ 147/mês desde 28/07/2026; era R$ 59 desde 26/07/2026) por
// CNPJ, para empresas com até 2000 colaboradores (anual = 10 mensalidades por
// 12 meses de uso). Os
// planos antigos (ESSENCIAL/CRESCIMENTO/SOB_MEDIDA) permanecem como rótulos
// legados das empresas já gravadas no banco — todas passam a valer o preço
// único. Empresas com mais de 2000 colaboradores não entram pelo self-service:
// vão para o "fale conosco" (ver ENTERPRISE_HEADCOUNT).
export const PLANS = {
  UNICO: "UNICO",
  ESSENCIAL: "ESSENCIAL",
  CRESCIMENTO: "CRESCIMENTO",
  SOB_MEDIDA: "SOB_MEDIDA",
} as const;

export type Plan = (typeof PLANS)[keyof typeof PLANS];

// Preço único (R$/mês). Fonte única para a home, termo e métricas (MRR).
export const MONTHLY_PRICE = 147;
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

// Faixas de colaboradores do cadastro (/comecar). O value é o TETO da faixa —
// número representativo gravado em Company.headcount (Int), o que mantém a
// auditoria de porte abaixo (limiares 50/200) e o backoffice sem migração.
export const HEADCOUNT_RANGES = [
  { value: 19, label: "1 a 19" },
  { value: 49, label: "20 a 49" },
  { value: 99, label: "50 a 99" },
  { value: 200, label: "100 a 200" },
  // O value 250 é o mesmo do antigo rótulo "Mais de 200" — empresas já
  // gravadas continuam caindo nesta faixa sem migração.
  { value: 250, label: "201 a 2000" },
] as const;

// Acima de 2000 colaboradores não há self-service: a opção aparece no
// cadastro, mas leva ao "fale conosco" (proposta e onboarding dedicados).
// O value fica FORA de HEADCOUNT_RANGE_VALUES de propósito — o servidor
// rejeita cadastros com ele.
export const ENTERPRISE_HEADCOUNT = {
  value: 2500,
  label: "Mais de 2000",
} as const;

export const HEADCOUNT_RANGE_VALUES: number[] = HEADCOUNT_RANGES.map(
  (r) => r.value,
);

// Rótulo da faixa a partir do valor gravado (para exibição, ex.: backoffice).
export function headcountRangeLabel(n: number | null | undefined): string {
  if (n == null) return "—";
  if (n === ENTERPRISE_HEADCOUNT.value)
    return `${ENTERPRISE_HEADCOUNT.label} colaboradores`;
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

// Com o preço único, todo cadastro entra no mesmo plano. O headcount continua
// sendo coletado: alimenta a auditoria de porte acima e métricas.
export function planFromHeadcount(_n: number): Plan {
  return PLANS.UNICO;
}
