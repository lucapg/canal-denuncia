// Registro de versões do Termo de Adesão (src/lib/termo/versoes.ts): número da
// versão, desatualização, mudança material pendente (com effectiveFrom) e
// espera de vigência.
//
// O registro tem UMA versão só (v1, 18/08/2026): quando o Termo foi
// consolidado como primeira versão, o produto não tinha contratante real e as
// versões de desenvolvimento deixaram de ser histórico contratual. As regras
// de aceite da cláusula 12 valem das PRÓXIMAS versões em diante, então os
// testes que as exercitam montam um registro fictício (o parâmetro
// `historico`, cujo padrão é o registro real).
//
// Rodar: node --import tsx --test test/terms.test.ts

import test from "node:test";
import assert from "node:assert/strict";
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
// cláusula 12 que hoje não têm com que rodar no registro real.
const V2_MATERIAL: TermsVersion = {
  version: "v2",
  date: "2026-10-01",
  material: true,
  effectiveFrom: "2026-10-31", // aviso prévio de 30 dias (cláusula 12.2)
  summary: "Reajuste e novo foro — hipotética, só para teste.",
};
const HISTORICO_COM_V2: readonly TermsVersion[] = [
  ...TERMS_HISTORY,
  V2_MATERIAL,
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

test("TERMS_HISTORY: uma única versão (v1), que é a vigente", () => {
  assert.equal(TERMS_HISTORY.length, 1);
  const [v1] = TERMS_HISTORY;
  assert.equal(v1.version, "v1");
  assert.equal(v1.version, CURRENT_TERMS_VERSION);
  assert.equal(v1.date, "2026-08-18");
  assert.match(v1.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(v1.summary.length > 10);
  // Vigência = publicação: a primeira versão não tem aviso prévio a cumprir.
  assert.equal(v1.effectiveFrom, undefined);
  assert.equal(termsEffectiveFrom(v1), "2026-08-18");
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

test("pendingMaterialChange: sem versão material no registro, nunca há pendência", () => {
  assert.equal(pendingMaterialChange(null), null);
  assert.equal(pendingMaterialChange("v1"), null);
});

test("pendingMaterialChange: com uma v2 material, quem está na v1 (ou em nenhuma) tem pendência", () => {
  assert.equal(pendingMaterialChange("v1", HISTORICO_COM_V2)?.version, "v2");
  assert.equal(pendingMaterialChange(null, HISTORICO_COM_V2)?.version, "v2");
  // Quem já aceitou a v2 não tem o que aceitar.
  assert.equal(pendingMaterialChange("v2", HISTORICO_COM_V2), null);
});

test("materialChangeInForce: respeita effectiveFrom (hoje ≥ vigência) no calendário de Brasília", () => {
  // Registro real: nada material, nunca há interstitial.
  assert.equal(
    materialChangeInForce(null, new Date("2026-12-01T12:00:00Z")),
    null,
  );

  // Com a v2 material: só exige o aceite a partir do fim do aviso prévio.
  const noAviso = new Date("2026-10-15T12:00:00Z");
  const naVigencia = new Date("2026-11-01T12:00:00Z");
  assert.equal(materialChangeInForce("v1", noAviso, HISTORICO_COM_V2), null);
  assert.equal(
    materialChangeInForce("v1", naVigencia, HISTORICO_COM_V2)?.version,
    "v2",
  );
  assert.equal(materialChangeInForce("v2", naVigencia, HISTORICO_COM_V2), null);

  // A virada é a de Brasília (UTC-3), não a de UTC: 31/10 03:00Z já é 31/10
  // no Brasil; 31/10 02:00Z ainda é 30/10.
  assert.equal(todayBrasilia(new Date("2026-10-31T02:00:00Z")), "2026-10-30");
  assert.equal(todayBrasilia(new Date("2026-10-31T03:00:00Z")), "2026-10-31");
  assert.equal(
    materialChangeInForce(
      "v1",
      new Date("2026-10-31T02:00:00Z"),
      HISTORICO_COM_V2,
    ),
    null,
  );
  assert.equal(
    materialChangeInForce(
      "v1",
      new Date("2026-10-31T03:00:00Z"),
      HISTORICO_COM_V2,
    )?.version,
    "v2",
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
  assert.equal(termsEffectiveFrom(V2_MATERIAL), "2026-10-31");
});

test("termsAguardandoVigencia: versão publicada antes de valer ainda não vige (calendário de Brasília)", () => {
  // Véspera em Brasília (01/10 02:00Z ainda é 30/09) × dia da vigência.
  assert.equal(
    termsAguardandoVigencia(V2_MATERIAL, new Date("2026-10-01T02:00:00Z")),
    true,
  );
  assert.equal(
    termsAguardandoVigencia(V2_MATERIAL, new Date("2026-10-01T03:00:00Z")),
    false,
  );
  // A v1 vigora desde a publicação: nada a esperar.
  assert.equal(
    termsAguardandoVigencia(currentTerms(), new Date("2026-08-18T03:00:00Z")),
    false,
  );
});

test("fmtDataBr: AAAA-MM-DD → DD/MM/AAAA", () => {
  assert.equal(fmtDataBr("2026-08-18"), "18/08/2026");
  assert.equal(fmtDataBr(termsEffectiveFrom(currentTerms())), "18/08/2026");
});
