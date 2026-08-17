// Registro de versões do Termo de Adesão (src/lib/termo/versoes.ts): número da
// versão, desatualização, mudança material pendente (com effectiveFrom),
// versão vigente e faixa de vigência do histórico.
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
  termsValidityRange,
  todayBrasilia,
  fmtDataBr,
} from "../src/lib/termo/versoes";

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

test("TERMS_HISTORY: ordem crescente, datas AAAA-MM-DD, vigente é a última", () => {
  const nums = TERMS_HISTORY.map((t) => termsVersionNumber(t.version));
  for (let i = 1; i < nums.length; i++) assert.ok(nums[i] > nums[i - 1]);
  for (const t of TERMS_HISTORY) {
    assert.match(t.date, /^\d{4}-\d{2}-\d{2}$/);
    if (t.effectiveFrom) assert.match(t.effectiveFrom, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(t.summary.length > 10);
  }
  assert.equal(
    TERMS_HISTORY[TERMS_HISTORY.length - 1].version,
    CURRENT_TERMS_VERSION,
  );
  assert.equal(currentTerms().version, CURRENT_TERMS_VERSION);
  assert.equal(currentTerms().version, "v10");
  assert.equal(currentTerms().material, false);
});

test("isTermsOutdated: anterior à vigente ou nula → true; vigente → false", () => {
  assert.equal(isTermsOutdated("v9"), true);
  assert.equal(isTermsOutdated("v5"), true);
  assert.equal(isTermsOutdated(null), true);
  assert.equal(isTermsOutdated(CURRENT_TERMS_VERSION), false);
  assert.equal(isTermsOutdated("v99"), false);
});

test("pendingMaterialChange: maior versão material acima da aceita, ou null", () => {
  // v10 não é material: quem está em v9 não tem mudança material pendente.
  assert.equal(pendingMaterialChange("v9"), null);
  assert.equal(pendingMaterialChange("v10"), null);
  // v8 → v9 (material). v5 → v9 (a MAIOR material, não a próxima).
  assert.equal(pendingMaterialChange("v8")?.version, "v9");
  assert.equal(pendingMaterialChange("v5")?.version, "v9");
  // Nunca aceitou → a maior material de todas.
  assert.equal(pendingMaterialChange(null)?.version, "v9");
});

test("materialChangeInForce: respeita effectiveFrom (hoje ≥ vigência) no calendário de Brasília", () => {
  // v9 tem effectiveFrom = 2026-08-16.
  const antes = new Date("2026-08-15T12:00:00Z");
  const depois = new Date("2026-08-20T12:00:00Z");
  assert.equal(materialChangeInForce("v8", antes), null);
  assert.equal(materialChangeInForce("v8", depois)?.version, "v9");
  // Sem pendência material, nunca há interstitial.
  assert.equal(materialChangeInForce("v9", depois), null);
  // Meia-noite UTC de 16/08 ainda é 15/08 em Brasília (UTC-3).
  assert.equal(todayBrasilia(new Date("2026-08-16T02:00:00Z")), "2026-08-15");
  assert.equal(todayBrasilia(new Date("2026-08-16T03:00:00Z")), "2026-08-16");
  assert.equal(
    materialChangeInForce("v8", new Date("2026-08-16T02:00:00Z")),
    null,
  );
  assert.equal(
    materialChangeInForce("v8", new Date("2026-08-16T03:00:00Z"))?.version,
    "v9",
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
  assert.equal(
    termsEffectiveFrom({
      version: "vX",
      date: "2026-01-01",
      material: true,
      summary: "x",
      effectiveFrom: "2026-01-31",
    }),
    "2026-01-31",
  );
});

test("termsValidityRange: fim = dia anterior à próxima; vigente sem fim; desconhecida null", () => {
  assert.deepEqual(termsValidityRange("v5"), {
    start: "2026-07-29",
    end: "2026-07-29",
  });
  assert.deepEqual(termsValidityRange("v7"), {
    start: "2026-08-04",
    end: "2026-08-15",
  });
  // v8 e v9 no mesmo dia: fim < início (a página trata como "substituída no mesmo dia").
  assert.deepEqual(termsValidityRange("v8"), {
    start: "2026-08-16",
    end: "2026-08-15",
  });
  assert.deepEqual(termsValidityRange("v9"), {
    start: "2026-08-16",
    end: "2026-08-16",
  });
  assert.deepEqual(termsValidityRange("v10"), {
    start: "2026-08-17",
    end: null,
  });
  assert.equal(termsValidityRange("v99"), null);
  assert.equal(fmtDataBr("2026-08-17"), "17/08/2026");
});
