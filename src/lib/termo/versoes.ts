// Registro ÚNICO das versões do Termo de Adesão (docs/termo-de-adesao.md e
// /termos). Toda regra que precise saber "qual é a versão vigente", "esta
// empresa está desatualizada" ou "há mudança material pendente" lê daqui —
// nunca de literais espalhados. Como publicar uma versão nova:
// docs/termos-versionamento.md.
//
// Módulo puro (sem Prisma, sem Next): importável de server components,
// actions, e-mails e testes.

export type TermsVersion = {
  version: string; // "v1"
  // AAAA-MM-DD — data em que a versão VALE. Numa mudança material ela é a
  // publicação + 30 dias (cl. 12.2); é este campo que termsAguardandoVigencia()
  // compara para dizer "vigente a partir de" durante o aviso prévio.
  date: string;
  // Mudança MATERIAL (cláusula 12.4: preço, obrigações essenciais, papéis
  // no tratamento de dados, limitação de responsabilidade, foro) exige aceite
  // expresso do ADMIN no painel; não material vale pelo uso continuado.
  material: boolean;
  summary: string; // 1 frase: o que mudou em relação à anterior
  // AAAA-MM-DD; a partir de quando a versão passa a ser EXIGIDA, quando isso
  // for diferente de `date`. Ausente → vale a própria `date`, que é o caso
  // normal: numa material, `date` já é a publicação + 30 dias.
  effectiveFrom?: string;
};

// Ordem CRESCENTE. A v1 é a primeira versão: em 18/08/2026 o produto ainda não
// tinha contratante real (todas as empresas cadastradas eram de teste), então
// as versões que circularam durante o desenvolvimento não vincularam ninguém e
// não são histórico contratual. A v2 é a primeira a passar pelo rito da
// cláusula 12 — publicada em 18/08 com vigência em 17/09, os 30 dias da 12.2.
export const TERMS_HISTORY: readonly TermsVersion[] = [
  {
    version: "v1",
    date: "2026-08-17",
    material: false,
    summary: "Versão inicial do Termo de Adesão.",
  },
  {
    // Publicada em 18/08/2026 e vigente em 17/09/2026: `date` é a data em que
    // a versão passa a VALER, e os 30 dias entre publicar e valer são o aviso
    // prévio da cláusula 12.2. Enquanto a vigência não chega,
    // termsAguardandoVigencia() troca "vigente desde" por "vigente a partir de"
    // e materialChangeInForce() não exige o aceite — só o banner aparece.
    version: "v2",
    date: "2026-09-17",
    material: true,
    summary:
      "Cláusula 4.4: procedimento de reivindicação de conta — documentos exigidos, 5 dias úteis para o cadastro originário se manifestar e congelamento dos relatos preexistentes na transferência de titularidade.",
  },
  {
    // Parecer 6 (27/08/2026): contrato único pela matriz. Publicada em
    // 27/08/2026 e vigente em 26/09/2026 — 30 dias da cláusula 12.2, porque
    // mudança na regra de preço é material pela 12.4. Para a base antiga a
    // migração é por opção expressa (parecer 6): cadastrar a primeira filial
    // exige o aceite desta versão (gate em src/lib/empresa/unidades.ts),
    // mesmo antes da vigência.
    version: "v3",
    date: "2026-09-26",
    material: true,
    summary:
      "Cláusulas 3.1, 3.2 e 4.2: contrato único pelo CNPJ da matriz — filiais da mesma raiz de CNPJ cadastradas no painel sem custo por unidade, preço pela soma de colaboradores de todas as unidades e reenquadramento por divergência do quadro consolidado.",
  },
];

export const CURRENT_TERMS_VERSION = "v3";

// "v10" → 10; "v9" → 9; nulo, vazio ou fora do padrão → 0 (nunca aceitou /
// versão desconhecida conta como a mais antiga possível).
export function termsVersionNumber(v: string | null | undefined): number {
  const m = /^v(\d{1,3})$/.exec(v?.trim() ?? "");
  return m ? Number(m[1]) : 0;
}

export function currentTerms(): TermsVersion {
  const cur = TERMS_HISTORY.find((t) => t.version === CURRENT_TERMS_VERSION);
  if (!cur) {
    throw new Error(
      `CURRENT_TERMS_VERSION (${CURRENT_TERMS_VERSION}) não consta em TERMS_HISTORY.`,
    );
  }
  return cur;
}

// Empresa aceitou versão anterior à vigente (ou nenhuma).
export function isTermsOutdated(
  companyVersion: string | null | undefined,
): boolean {
  return (
    termsVersionNumber(companyVersion) <
    termsVersionNumber(CURRENT_TERMS_VERSION)
  );
}

// Maior versão MATERIAL posterior à aceita pela empresa — a que exige aceite
// expresso no painel (cláusula 12.4). null quando não há.
//
// `historico` existe para o teste: com uma versão só no registro, a regra do
// aceite material fica sem nada que a exercite até o dia em que uma v2 for
// publicada. O padrão é o registro real e nenhum chamador passa o parâmetro.
export function pendingMaterialChange(
  companyVersion: string | null | undefined,
  historico: readonly TermsVersion[] = TERMS_HISTORY,
): TermsVersion | null {
  const n = termsVersionNumber(companyVersion);
  let found: TermsVersion | null = null;
  for (const t of historico) {
    if (t.material && termsVersionNumber(t.version) > n) found = t;
  }
  return found;
}

// Data a partir da qual a versão passa a ser exigida (effectiveFrom ou date).
export function termsEffectiveFrom(t: TermsVersion): string {
  return t.effectiveFrom ?? t.date;
}

// "AAAA-MM-DD" de hoje no fuso de Brasília — as datas do registro são datas
// civis brasileiras, e a comparação com "hoje" tem de ser no mesmo calendário
// (o servidor roda em UTC).
export function todayBrasilia(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

// A mudança material pendente já está em vigor (hoje ≥ effectiveFrom)? É a
// condição do interstitial de aceite no painel.
export function materialChangeInForce(
  companyVersion: string | null | undefined,
  now: Date = new Date(),
  historico: readonly TermsVersion[] = TERMS_HISTORY,
): TermsVersion | null {
  // A maior versão material JÁ VIGENTE acima da aceita — não a maior material
  // em absoluto. A cláusula 12.2 continua obrigando ao aviso prévio de 30
  // dias, então pode haver uma versão material publicada e ainda não vigente;
  // se olhássemos só para ela, o aceite de uma material anterior, essa sim em
  // vigor, deixaria de ser exigido durante todo o aviso prévio (check de
  // segurança 17/08, ressalva 1).
  const n = termsVersionNumber(companyVersion);
  const hoje = todayBrasilia(now);
  let found: TermsVersion | null = null;
  for (const t of historico) {
    if (
      t.material &&
      termsVersionNumber(t.version) > n &&
      hoje >= termsEffectiveFrom(t)
    ) {
      found = t;
    }
  }
  return found;
}

// A versão publicada ainda NÃO está em vigor (a data de vigência não chegou)?
// Acontece quando uma versão nova é publicada antes de valer — o aviso prévio
// de 30 dias da cláusula 12.2 —, e é o que decide entre "vigente desde" e
// "vigente a partir de" nos textos do painel.
export function termsAguardandoVigencia(
  t: TermsVersion,
  now: Date = new Date(),
): boolean {
  return todayBrasilia(now) < t.date;
}

// "AAAA-MM-DD" → "DD/MM/AAAA" (sem passar por Date/fuso).
export function fmtDataBr(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
