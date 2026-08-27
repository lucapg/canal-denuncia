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
  { upTo: 499, label: "100 a 499", monthly: 299 },
  { upTo: 1999, label: "500 a 1999", monthly: 799 },
] as const;

export type PriceTier = (typeof PRICE_TIERS)[number];

// Menor mensalidade — para o "a partir de R$ X/mês" da home, blog e CTAs.
export const STARTING_MONTHLY_PRICE = PRICE_TIERS[0].monthly;

export const ANNUAL_MONTHS_CHARGED = 10; // anual: paga 10, usa 12

// Preço mensal a partir do headcount gravado (teto da faixa do cadastro ou
// número livre dos cadastros antigos). Sem headcount, assume a menor faixa —
// conservador para MRR. Valores acima de 1999 (não deveriam existir no
// self-service) caem na maior faixa.
export function monthlyPriceForHeadcount(n: number | null | undefined): number {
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

// Faixas de colaboradores do cadastro (/comecar): DERIVADAS de PRICE_TIERS,
// para as opções do formulário serem sempre as mesmas faixas das ofertas dos
// planos (1-19, 20-99, 100-499, 500-1999) e nunca mais divergirem. O value é
// o TETO da faixa — número representativo gravado em Company.headcount (Int),
// o que mantém o preço por faixa (monthlyPriceForHeadcount) e o backoffice
// sem migração. Values legados de subdivisões antigas (49, 200, 250) seguem
// válidos no banco: caem na faixa de preço certa e têm rótulo próprio abaixo.
export const HEADCOUNT_RANGES: readonly { value: number; label: string }[] =
  PRICE_TIERS.map((t) => ({ value: t.upTo, label: t.label }));

// Values gravados por versões antigas do cadastro (subdivisões removidas
// quando as faixas foram unificadas com as de preço). Empresas já gravadas
// continuam exibindo o rótulo antigo e caem na faixa de preço correspondente
// ao teto (49 → 20 a 99; 200 → 100 a 499; 250 → 100 a 499).
const LEGACY_HEADCOUNT_LABELS: Record<number, string> = {
  49: "20 a 49 (faixa antiga)",
  200: "100 a 200 (faixa antiga)",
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

// Rótulo da faixa a partir do valor gravado (exibição: backoffice e página de
// assinatura). INVARIANTE: o rótulo acompanha SEMPRE a mesma faixa que
// monthlyPriceForHeadcount cobra — nunca devolve "—" nem um número solto,
// senão a página de assinatura mostra um preço sem a faixa correspondente
// (bug da empresa demo: headcount nulo caía em R$ 49 com rótulo "—").
// - nulo (cadastros muito antigos): menor faixa, a mesma assumida no preço;
// - values legados (49/200/250): rótulo antigo próprio (preço já cai certo);
// - número livre de cadastro antigo (ex.: 35): rótulo da faixa de preço em
//   que ele cai, com o número declarado entre parênteses.
export function headcountRangeLabel(n: number | null | undefined): string {
  if (n == null) return `${PRICE_TIERS[0].label} colaboradores`;
  // Acima do teto da maior faixa (1999) é enterprise — inclui o sentinela
  // 2500 do cadastro e números livres antigos de 2000 para cima.
  if (n > PRICE_TIERS[PRICE_TIERS.length - 1].upTo)
    return `${ENTERPRISE_HEADCOUNT.label} colaboradores`;
  const legacy = LEGACY_HEADCOUNT_LABELS[n];
  if (legacy) return `${legacy} colaboradores`;
  const range = HEADCOUNT_RANGES.find((r) => r.value === n);
  if (range) return `${range.label} colaboradores`;
  // Número livre: resolve para a faixa de preço correspondente.
  const tier =
    PRICE_TIERS.find((t) => n <= t.upTo) ?? PRICE_TIERS[PRICE_TIERS.length - 1];
  return `${tier.label} colaboradores (declarado: ${n})`;
}

// Piso (mínimo declarado) da faixa a partir do valor gravado (teto). Faixas
// atuais derivam de PRICE_TIERS; as legadas ficam no mapa; números livres de
// cadastros antigos são tratados como exatos. Usado pela auditoria de porte:
// como as faixas são largas (ex.: 20 a 99), comparar o TETO com os limiares
// geraria falso positivo — o piso é o único valor garantido pela declaração.
const LEGACY_RANGE_FLOORS: Record<number, number> = {
  49: 20, // "20 a 49"
  200: 100, // "100 a 200"
  250: 201, // "201 a 2000"
};

export function headcountRangeFloor(n: number): number {
  const idx = PRICE_TIERS.findIndex((t) => t.upTo === n);
  if (idx === 0) return 1;
  if (idx > 0) return PRICE_TIERS[idx - 1].upTo + 1;
  if (n === ENTERPRISE_HEADCOUNT.value) return 2000;
  return LEGACY_RANGE_FLOORS[n] ?? n;
}

// Sinal de auditoria: porte oficial da Receita incompatível com o headcount
// declarado. MICRO EMPRESA fatura até R$ 360 mil/ano (não sustenta folha de
// 50+); EPP até R$ 4,8 mi (não sustenta 200+). Limiares generosos de propósito
// e comparados com o PISO da faixa declarada, para não acusar em falso quem
// está no começo de uma faixa larga.
// Mesma regra do scripts/audita-porte.js (JS puro, mantido em separado).
// Desde o modelo matriz+filiais (26/08/2026), o headcount declarado SOMA
// todas as unidades, mas o porte consultado na Receita é o da matriz — o
// sinal fica mais ruidoso para grupos com muitas unidades pequenas; é sinal
// de triagem humana, nunca bloqueio (a mensagem em signup/sinais.ts avisa).
export function porteConflitaComHeadcount(
  porte: string | null | undefined,
  headcount: number | null | undefined,
): boolean {
  if (!porte || !headcount) return false;
  const piso = headcountRangeFloor(headcount);
  if (porte === "MICRO EMPRESA" && piso > 50) return true;
  if (porte === "EMPRESA DE PEQUENO PORTE" && piso > 200) return true;
  return false;
}

// Todo cadastro entra no mesmo plano (tudo incluído) — o que varia com o
// headcount é o preço (monthlyPriceForHeadcount), não o plano. O headcount
// também alimenta a auditoria de porte acima e métricas.
export function planFromHeadcount(_n: number): Plan {
  return PLANS.UNICO;
}
