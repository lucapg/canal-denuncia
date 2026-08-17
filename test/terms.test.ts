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
  termsPublishedAt,
  termsAguardandoVigencia,
  termsInForce,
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
  assert.equal(currentTerms().material, false);
  // publishedAt, quando existe, é ANTERIOR à vigência (rito da cláusula 12.2).
  for (const t of TERMS_HISTORY) {
    if (t.publishedAt) {
      assert.match(t.publishedAt, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(t.publishedAt < t.date);
    }
  }
});

test("v10 traz a nota de transição do parecer de 17/08/2026 (rito dos 30 dias vale das revisões seguintes)", () => {
  const v10 = TERMS_HISTORY.find((t) => t.version === "v10");
  assert.ok(v10);
  assert.equal(
    v10.nota,
    "Versão instituidora do procedimento de alteração contratual (Cláusula 12), com vigência a partir da publicação e aplicação do rito prévio de 30 dias para as revisões subsequentes.",
  );
  // A instituidora vigorou na própria publicação: sem publishedAt.
  assert.equal(v10.publishedAt, undefined);
  assert.equal(termsPublishedAt(v10), v10.date);
});

test("rito dos 30 dias (cl. 12.2): a versão publicada só entra em vigor 30 dias depois; até lá vige a anterior", () => {
  const cur = currentTerms();
  const anterior = TERMS_HISTORY[TERMS_HISTORY.length - 2];
  // Publicação anterior à vigência, com pelo menos 30 dias de intervalo.
  const publicada = new Date(`${termsPublishedAt(cur)}T12:00:00Z`);
  const vigencia = new Date(`${cur.date}T12:00:00Z`);
  const dias = (vigencia.getTime() - publicada.getTime()) / 86_400_000;
  assert.ok(dias >= 30, `aviso prévio de ${dias} dias (mínimo 30)`);

  const vespera = new Date(`${cur.date}T02:00:00Z`); // ainda o dia anterior em Brasília
  const naVigencia = new Date(`${cur.date}T03:00:00Z`);
  assert.equal(termsAguardandoVigencia(cur, vespera), true);
  assert.equal(termsInForce(vespera).version, anterior.version);
  assert.equal(termsAguardandoVigencia(cur, naVigencia), false);
  assert.equal(termsInForce(naVigencia).version, cur.version);
  // Antes da publicação da instituidora, quem vigorava era a v9.
  assert.equal(termsInForce(new Date("2026-08-16T12:00:00Z")).version, "v9");
});

test("isTermsOutdated: anterior à publicada ou nula → true; publicada → false", () => {
  assert.equal(isTermsOutdated("v10"), true);
  assert.equal(isTermsOutdated("v9"), true);
  assert.equal(isTermsOutdated("v5"), true);
  assert.equal(isTermsOutdated(null), true);
  assert.equal(isTermsOutdated(CURRENT_TERMS_VERSION), false);
  assert.equal(isTermsOutdated("v99"), false);
});

test("pendingMaterialChange: maior versão material acima da aceita, ou null", () => {
  // v10 e v11 não são materiais: quem está em v9 não tem pendência material.
  assert.equal(pendingMaterialChange("v9"), null);
  assert.equal(pendingMaterialChange("v10"), null);
  assert.equal(pendingMaterialChange("v11"), null);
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
  // A v10 NÃO foi substituída em 17/08: vigora até a véspera da vigência da
  // v11 (publicada em 17/08, vigente em 16/09).
  assert.deepEqual(termsValidityRange("v10"), {
    start: "2026-08-17",
    end: "2026-09-15",
  });
  assert.deepEqual(termsValidityRange("v11"), {
    start: "2026-09-16",
    end: null,
  });
  const v11 = TERMS_HISTORY.find((t) => t.version === "v11");
  assert.ok(v11);
  assert.equal(termsPublishedAt(v11), "2026-08-17");
  assert.equal(termsValidityRange("v99"), null);
  assert.equal(fmtDataBr("2026-08-17"), "17/08/2026");
});
