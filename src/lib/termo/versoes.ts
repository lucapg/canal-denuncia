// Registro ÚNICO das versões do Termo de Adesão (docs/termo-de-adesao.md e
// /termos). Toda regra que precise saber "qual é a versão vigente", "esta
// empresa está desatualizada" ou "há mudança material pendente" lê daqui —
// nunca de literais espalhados. Como publicar uma versão nova:
// docs/termos-versionamento.md.
//
// Módulo puro (sem Prisma, sem Next): importável de server components,
// actions, e-mails e testes.

export type TermsVersion = {
  version: string; // "v10"
  date: string; // AAAA-MM-DD — data de vigência (publicação) da versão
  // Mudança MATERIAL (cláusula 12.4: preço, obrigações essenciais, papéis
  // no tratamento de dados, limitação de responsabilidade, foro) exige aceite
  // expresso do ADMIN no painel; não material vale pelo uso continuado.
  material: boolean;
  summary: string; // 1 frase: o que mudou em relação à anterior
  // AAAA-MM-DD; a partir de quando a versão passa a ser exigida (materiais:
  // date + 30 dias, cláusula 12.2). Ausente → vale a própria `date`.
  effectiveFrom?: string;
};

// Ordem CRESCENTE. v1–v4 nunca chegaram à produção e não constam.
// v5–v9 são anteriores à cláusula 12 (aviso de 30 dias); ficam como material
// com vigência imediata — só documentação e trilha, sem efeito de aviso.
export const TERMS_HISTORY: readonly TermsVersion[] = [
  {
    version: "v5",
    date: "2026-07-29",
    material: true,
    effectiveFrom: "2026-07-29",
    summary:
      "Preços por faixa (299/799), trial de 30 dias, cláusula de veracidade da faixa declarada.",
  },
  {
    version: "v6",
    date: "2026-07-30",
    material: true,
    effectiveFrom: "2026-07-30",
    summary:
      "Representação autorizada e processo de reivindicação de conta (/reivindicar).",
  },
  {
    version: "v7",
    date: "2026-08-04",
    material: true,
    effectiveFrom: "2026-08-04",
    summary: "Razão social e CNPJ da Digital Logic; foro Curitiba/PR.",
  },
  {
    version: "v8",
    date: "2026-08-16",
    material: true,
    effectiveFrom: "2026-08-16",
    summary:
      "Inadimplência sem multa nem juros: carência de 7 dias e suspensão do painel.",
  },
  {
    version: "v9",
    date: "2026-08-16",
    material: true,
    effectiveFrom: "2026-08-16",
    summary:
      "Revisão jurídica completa: vigência por modalidade, incidentes em 48 h úteis, relatório estatístico à fiscalização, ressalvas Lei 14.457/NR-1.",
  },
  {
    version: "v10",
    date: "2026-08-17",
    // Amplia direitos da CONTRATANTE (cláusula 12.3): vale pelo uso continuado,
    // mas notifica-se e o painel oferece o aceite opcional.
    material: false,
    summary:
      "Cláusula de alterações do Termo: aviso com 30 dias, aceite expresso para mudanças materiais, direito de rescindir sem ônus; histórico público de versões.",
  },
];

export const CURRENT_TERMS_VERSION = "v10";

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

export function termsByVersion(v: string): TermsVersion | null {
  return TERMS_HISTORY.find((t) => t.version === v) ?? null;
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
export function pendingMaterialChange(
  companyVersion: string | null | undefined,
): TermsVersion | null {
  const n = termsVersionNumber(companyVersion);
  let found: TermsVersion | null = null;
  for (const t of TERMS_HISTORY) {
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
): TermsVersion | null {
  const pending = pendingMaterialChange(companyVersion);
  if (!pending) return null;
  return todayBrasilia(now) >= termsEffectiveFrom(pending) ? pending : null;
}

// Período de vigência de uma versão do histórico: de `date` até o dia
// anterior à versão seguinte (null para a vigente). Datas AAAA-MM-DD.
export function termsValidityRange(version: string): {
  start: string;
  end: string | null;
} | null {
  const idx = TERMS_HISTORY.findIndex((t) => t.version === version);
  if (idx < 0) return null;
  const start = TERMS_HISTORY[idx].date;
  const next = TERMS_HISTORY[idx + 1];
  if (!next) return { start, end: null };
  const d = new Date(`${next.date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return { start, end: d.toISOString().slice(0, 10) };
}

// "AAAA-MM-DD" → "DD/MM/AAAA" (sem passar por Date/fuso).
export function fmtDataBr(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
