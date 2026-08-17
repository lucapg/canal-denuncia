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
  // AAAA-MM-DD da PUBLICAÇÃO, quando ela antecede a vigência (`date`): é o
  // rito da cláusula 12.2 — a versão fica pública 30 dias antes de valer, e
  // até lá vige a anterior. Ausente → publicada e vigente no mesmo dia.
  publishedAt?: string;
  // Observação de registro sobre a própria versão (transição, ressalva de
  // vigência). Exibida em /termos/historico; não é o `summary`.
  nota?: string;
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
    // Ressalva de transição ditada pelo parecer jurídico de 17/08/2026 (§3.1):
    // a própria v10 entrou em vigor na publicação; o rito dos 30 dias vale das
    // revisões seguintes em diante (a v11 é a primeira a cumpri-lo).
    nota: "Versão instituidora do procedimento de alteração contratual (Cláusula 12), com vigência a partir da publicação e aplicação do rito prévio de 30 dias para as revisões subsequentes.",
  },
  {
    version: "v11",
    // PUBLICADA em 17/08/2026 e VIGENTE em 16/09/2026: primeira revisão a
    // cumprir o aviso prévio de 30 dias da cláusula 12.2. Até 15/09 vige a
    // v10 (/termos/historico/v10).
    date: "2026-09-16",
    publishedAt: "2026-08-17",
    // Não material (cláusula 12.3): amplia a proteção da CONTRATANTE — o rol
    // do 12.4 vira exemplificativo e o 8.2 passa a declarar a retenção do
    // registro de emissão. Vale pelo uso continuado; o aceite é opcional.
    material: false,
    summary:
      "Rol de alterações materiais passa a ser exemplificativo (cláusula 12.4) e a cláusula 8.2 declara a retenção por 5 anos do registro de cada emissão de relatório à fiscalização (DPA A8.6).",
  },
];

export const CURRENT_TERMS_VERSION = "v11";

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
  // A maior versão material JÁ VIGENTE acima da aceita — não a maior material
  // em absoluto. Com o rito dos 30 dias (cláusula 12.2) pode haver uma versão
  // material publicada e ainda não vigente; se olhássemos só para ela, o
  // aceite de uma material anterior, essa sim em vigor, deixaria de ser
  // exigido durante todo o aviso prévio (check de segurança 17/08, ressalva 1).
  const n = termsVersionNumber(companyVersion);
  const hoje = todayBrasilia(now);
  let found: TermsVersion | null = null;
  for (const t of TERMS_HISTORY) {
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

// Data de publicação de uma versão: `publishedAt` quando a publicação
// antecede a vigência (rito dos 30 dias), senão a própria `date`.
export function termsPublishedAt(t: TermsVersion): string {
  return t.publishedAt ?? t.date;
}

// A versão publicada ainda NÃO está em vigor (foi publicada antes da
// vigência e a data de vigência não chegou)? Enquanto for verdade, quem
// vigora é a versão anterior do registro.
export function termsAguardandoVigencia(
  t: TermsVersion,
  now: Date = new Date(),
): boolean {
  return todayBrasilia(now) < t.date;
}

// Versão do Termo EM VIGOR hoje: a última do registro cuja vigência já
// começou. Diferente de CURRENT_TERMS_VERSION durante os 30 dias de aviso
// prévio da cláusula 12.2 (a publicada ainda não vige).
export function termsInForce(now: Date = new Date()): TermsVersion {
  const hoje = todayBrasilia(now);
  let found = TERMS_HISTORY[0];
  for (const t of TERMS_HISTORY) if (t.date <= hoje) found = t;
  return found;
}

// Período de vigência de uma versão do histórico: de `date` até o dia
// anterior à versão seguinte (null para a última do registro). Datas
// AAAA-MM-DD. Numa versão publicada com vigência futura, `start` é a
// vigência — não a publicação (ver termsPublishedAt).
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
