// Registro de versões do Termo de Adesão (src/lib/termo/versoes.ts): número da
// versão, desatualização, mudança material pendente (com effectiveFrom) e
// espera de vigência.
//
// O registro tem UMA versão só (v1, 17/08/2026): quando o Termo foi
// consolidado como primeira versão, o produto não tinha contratante real e as
// versões de desenvolvimento deixaram de ser histórico contratual. As regras
// de aceite da cláusula 12 valem das PRÓXIMAS versões em diante, então os
// testes que as exercitam montam um registro fictício (o parâmetro
// `historico`, cujo padrão é o registro real).
//
// Rodar: node --import tsx --test test/terms.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import { regimeDaVersao } from "../src/lib/termo/aceite";
import {
  TERMS_HISTORY,
  CURRENT_TERMS_VERSION,
  termsVersionNumber,
  isTermsOutdated,
  pendingMaterialChange,
  materialChangeInForce,
  currentTerms,
  termsEffectiveFrom,
  termsAguardandoVigencia,
  todayBrasilia,
  fmtDataBr,
  type TermsVersion,
} from "../src/lib/termo/versoes";

// Registro fictício de uma revisão futura, para exercitar as regras da
// cláusula 12 com datas controladas (o registro real tem as datas de verdade,
// que envelhecem: um teste preso a "hoje" quebraria sozinho em setembro).
const V3_MATERIAL: TermsVersion = {
  version: "v3",
  date: "2026-10-01",
  material: true,
  effectiveFrom: "2026-10-31", // aviso prévio de 30 dias (cláusula 12.2)
  summary: "Reajuste e novo foro — hipotética, só para teste.",
};
const HISTORICO_COM_V3: readonly TermsVersion[] = [
  ...TERMS_HISTORY,
  V3_MATERIAL,
];

test("termsVersionNumber: 'v10' → 10, 'v9' → 9, nulo/vazio/fora do padrão → 0", () => {
  assert.equal(termsVersionNumber("v10"), 10);
  assert.equal(termsVersionNumber("v9"), 9);
  assert.equal(termsVersionNumber(" v7 "), 7);
  assert.equal(termsVersionNumber(null), 0);
  assert.equal(termsVersionNumber(undefined), 0);
  assert.equal(termsVersionNumber(""), 0);
  assert.equal(termsVersionNumber("10"), 0);
  assert.equal(termsVersionNumber("v10.1"), 0);
});

test("TERMS_HISTORY: v1 e v2; a vigente é a v2, material e com aviso prévio", () => {
  assert.equal(TERMS_HISTORY.length, 2);
  const [v1, v2] = TERMS_HISTORY;

  // v1: primeira versão, vigência = publicação (não havia aviso a cumprir).
  assert.equal(v1.version, "v1");
  assert.equal(v1.date, "2026-08-17");
  assert.equal(v1.material, false);
  assert.equal(v1.effectiveFrom, undefined);
  assert.equal(termsEffectiveFrom(v1), "2026-08-17");

  // v2: cláusula 4.4 (reivindicação de conta), a primeira a passar pelo rito.
  // Publicada em 18/08 e vigente em 17/09 — os 30 dias da cláusula 12.2.
  assert.equal(v2.version, "v2");
  assert.equal(v2.version, CURRENT_TERMS_VERSION);
  assert.equal(v2.date, "2026-09-17");
  assert.equal(v2.material, true);
  assert.equal(termsEffectiveFrom(v2), "2026-09-17");
  assert.ok(v2.summary.length > 10);

  for (const t of TERMS_HISTORY) {
    assert.match(t.date, /^\d{4}-\d{2}-\d{2}$/);
  }
  assert.equal(currentTerms().version, CURRENT_TERMS_VERSION);
});

test("isTermsOutdated: nula (ou fora do padrão) conta como desatualizada; a vigente, não", () => {
  assert.equal(isTermsOutdated(null), true);
  assert.equal(isTermsOutdated(undefined), true);
  assert.equal(isTermsOutdated(""), true);
  assert.equal(isTermsOutdated("nenhuma"), true);
  assert.equal(isTermsOutdated(CURRENT_TERMS_VERSION), false);
});

test("isTermsOutdated: publicada uma v2, quem ficou na v1 fica desatualizado", () => {
  // A comparação é numérica sobre CURRENT_TERMS_VERSION — é o que passa a
  // valer no dia em que o registro ganhar a v2.
  assert.equal(termsVersionNumber("v1") < termsVersionNumber("v2"), true);
  assert.equal(termsVersionNumber("v2") < termsVersionNumber("v10"), true);
});

test("pendingMaterialChange: no registro real, a v2 material pende para quem está atrás", () => {
  assert.equal(pendingMaterialChange(null)?.version, "v2");
  assert.equal(pendingMaterialChange("v1")?.version, "v2");
  // Quem já está na vigente não tem o que aceitar.
  assert.equal(pendingMaterialChange("v2"), null);
});

test("pendingMaterialChange: com uma v3 material, quem está atrás tem pendência", () => {
  assert.equal(pendingMaterialChange("v2", HISTORICO_COM_V3)?.version, "v3");
  assert.equal(pendingMaterialChange(null, HISTORICO_COM_V3)?.version, "v3");
  // Quem já aceitou a v3 não tem o que aceitar.
  assert.equal(pendingMaterialChange("v3", HISTORICO_COM_V3), null);
});

test("materialChangeInForce: respeita effectiveFrom (hoje ≥ vigência) no calendário de Brasília", () => {
  // Registro real: a v2 é material e só passa a ser exigida em 17/09/2026 —
  // durante o aviso prévio o painel mostra o banner, sem interstitial.
  assert.equal(
    materialChangeInForce("v1", new Date("2026-09-16T12:00:00Z")),
    null,
  );
  assert.equal(
    materialChangeInForce("v1", new Date("2026-09-17T12:00:00Z"))?.version,
    "v2",
  );
  assert.equal(
    materialChangeInForce("v2", new Date("2026-12-01T12:00:00Z")),
    null,
  );

  // Com a v3 material (fixture): só exige o aceite a partir do aviso prévio.
  const noAviso = new Date("2026-10-15T12:00:00Z");
  const naVigencia = new Date("2026-11-01T12:00:00Z");
  assert.equal(materialChangeInForce("v2", noAviso, HISTORICO_COM_V3), null);
  assert.equal(
    materialChangeInForce("v2", naVigencia, HISTORICO_COM_V3)?.version,
    "v3",
  );
  assert.equal(materialChangeInForce("v3", naVigencia, HISTORICO_COM_V3), null);

  // A virada é a de Brasília (UTC-3), não a de UTC: 31/10 03:00Z já é 31/10
  // no Brasil; 31/10 02:00Z ainda é 30/10.
  assert.equal(todayBrasilia(new Date("2026-10-31T02:00:00Z")), "2026-10-30");
  assert.equal(todayBrasilia(new Date("2026-10-31T03:00:00Z")), "2026-10-31");
  assert.equal(
    materialChangeInForce(
      "v2",
      new Date("2026-10-31T02:00:00Z"),
      HISTORICO_COM_V3,
    ),
    null,
  );
  assert.equal(
    materialChangeInForce(
      "v2",
      new Date("2026-10-31T03:00:00Z"),
      HISTORICO_COM_V3,
    )?.version,
    "v3",
  );
});

test("termsEffectiveFrom: effectiveFrom quando há, senão date", () => {
  assert.equal(
    termsEffectiveFrom({
      version: "vX",
      date: "2026-01-01",
      material: true,
      summary: "x",
    }),
    "2026-01-01",
  );
  assert.equal(termsEffectiveFrom(V3_MATERIAL), "2026-10-31");
});

test("termsAguardandoVigencia: versão publicada antes de valer ainda não vige (calendário de Brasília)", () => {
  // Véspera em Brasília (01/10 02:00Z ainda é 30/09) × dia da vigência.
  assert.equal(
    termsAguardandoVigencia(V3_MATERIAL, new Date("2026-10-01T02:00:00Z")),
    true,
  );
  assert.equal(
    termsAguardandoVigencia(V3_MATERIAL, new Date("2026-10-01T03:00:00Z")),
    false,
  );
  // A vigente (v2) aguarda vigência durante o aviso prévio e passa a valer em
  // 17/09/2026, pelo calendário de Brasília.
  assert.equal(
    termsAguardandoVigencia(currentTerms(), new Date("2026-09-17T02:00:00Z")),
    true,
  );
  assert.equal(
    termsAguardandoVigencia(currentTerms(), new Date("2026-09-17T03:00:00Z")),
    false,
  );
  // A v1 vigorou desde a publicação: nada a esperar.
  assert.equal(
    termsAguardandoVigencia(TERMS_HISTORY[0], new Date("2026-08-17T03:00:00Z")),
    false,
  );
});

test("fmtDataBr: AAAA-MM-DD → DD/MM/AAAA", () => {
  assert.equal(fmtDataBr("2026-08-17"), "17/08/2026");
  assert.equal(fmtDataBr(termsEffectiveFrom(currentTerms())), "17/09/2026");
});

// O que a tela do Termo DIZ à empresa em cada momento. Três regimes, não dois:
// o do meio (material dentro do aviso prévio) faltava, e /admin/termo afirmava
// que uma mudança material "não agrava obrigações" e valeria pelo uso
// continuado — o oposto do que ela faz a partir da vigência.
test("regimeDaVersao: material dentro do aviso prévio não é 'não material'", () => {
  const noAviso = new Date("2026-09-01T12:00:00Z");
  const naVigencia = new Date("2026-09-17T12:00:00Z");

  // Empresa atrás da v2, durante o aviso prévio: avisa, não bloqueia.
  const durante = regimeDaVersao("v1", noAviso);
  assert.equal(durante.tipo, "material-aguardando");
  assert.equal(durante.material?.version, "v2");

  // A partir da vigência: bloqueia até o aceite.
  const depois = regimeDaVersao("v1", naVigencia);
  assert.equal(depois.tipo, "material-em-vigor");
  assert.equal(depois.material?.version, "v2");

  // Quem já está na vigente não vê nada.
  assert.equal(regimeDaVersao("v2", naVigencia).tipo, "em-dia");
  // Sem aceite nenhum, o regime é o mesmo de quem está na v1.
  assert.equal(regimeDaVersao(null, noAviso).tipo, "material-aguardando");
});

test("regimeDaVersao: sem material pendente, o regime é o de uso continuado", () => {
  // Histórico simulado em que a versão atual NÃO fosse material: quem está
  // atrás continua desatualizado, mas pelo regime da 12.3 (uso continuado).
  const semMaterial: readonly TermsVersion[] = [
    { version: "v1", date: "2026-08-17", material: false, summary: "Inicial." },
    {
      version: "v2",
      date: "2026-09-17",
      material: false,
      summary: "Ajuste de redação, sem agravar obrigações.",
    },
  ];
  assert.equal(
    regimeDaVersao("v1", new Date("2026-10-02T12:00:00Z"), semMaterial).tipo,
    "nao-material",
  );
});
