// Planos e preços (src/lib/plans.ts) — fonte única de preço por faixa de
// colaboradores. Testes de caracterização: faixas, preço mensal, rótulos,
// piso da faixa, auditoria porte × headcount, enterprise.
//
// Rodar: node --import tsx --test test/plans.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import {
  PLANS,
  PRICE_TIERS,
  STARTING_MONTHLY_PRICE,
  ANNUAL_MONTHS_CHARGED,
  HEADCOUNT_RANGES,
  HEADCOUNT_RANGE_VALUES,
  ENTERPRISE_HEADCOUNT,
  monthlyPriceForHeadcount,
  planLabel,
  headcountRangeLabel,
  headcountRangeFloor,
  porteConflitaComHeadcount,
  planFromHeadcount,
} from "../src/lib/billing/plans";
import {
  precoAnualDaFaixa,
  faixaPorColaboradores,
} from "../src/lib/billing/assinatura";

test("PRICE_TIERS: quatro faixas crescentes (1-19, 20-99, 100-499, 500-1999) e preços 49/99/299/799", () => {
  assert.deepEqual(
    PRICE_TIERS.map((t) => [t.upTo, t.label, t.monthly]),
    [
      [19, "1 a 19", 49],
      [99, "20 a 99", 99],
      [499, "100 a 499", 299],
      [1999, "500 a 1999", 799],
    ],
  );
  assert.equal(STARTING_MONTHLY_PRICE, 49);
  for (let i = 1; i < PRICE_TIERS.length; i++) {
    assert.ok(PRICE_TIERS[i].upTo > PRICE_TIERS[i - 1].upTo);
    assert.ok(PRICE_TIERS[i].monthly > PRICE_TIERS[i - 1].monthly);
  }
});

test("HEADCOUNT_RANGES deriva de PRICE_TIERS (value = teto); enterprise (2500) fica FORA dos values válidos", () => {
  assert.deepEqual(
    HEADCOUNT_RANGES.map((r) => [r.value, r.label]),
    PRICE_TIERS.map((t) => [t.upTo, t.label]),
  );
  assert.deepEqual(HEADCOUNT_RANGE_VALUES, [19, 99, 499, 1999]);
  assert.deepEqual(ENTERPRISE_HEADCOUNT, {
    value: 2500,
    label: "2000 ou mais",
  });
  assert.ok(!HEADCOUNT_RANGE_VALUES.includes(ENTERPRISE_HEADCOUNT.value));
});

test("monthlyPriceForHeadcount: limites das faixas; nulo assume a menor; acima de 1999 cai na maior", () => {
  assert.equal(monthlyPriceForHeadcount(null), 49);
  assert.equal(monthlyPriceForHeadcount(undefined), 49);
  assert.equal(monthlyPriceForHeadcount(1), 49);
  assert.equal(monthlyPriceForHeadcount(19), 49);
  assert.equal(monthlyPriceForHeadcount(20), 99);
  assert.equal(monthlyPriceForHeadcount(99), 99);
  assert.equal(monthlyPriceForHeadcount(100), 299);
  assert.equal(monthlyPriceForHeadcount(499), 299);
  assert.equal(monthlyPriceForHeadcount(500), 799);
  assert.equal(monthlyPriceForHeadcount(1999), 799);
  // Values legados de subdivisões antigas caem na faixa certa.
  assert.equal(monthlyPriceForHeadcount(49), 99);
  assert.equal(monthlyPriceForHeadcount(200), 299);
  assert.equal(monthlyPriceForHeadcount(250), 299);
  // COMPORTAMENTO ATUAL: 2000+ (inclusive o sentinela enterprise 2500) cobra
  // a maior faixa no MRR — enquanto faixaPorColaboradores devolve "ENTERPRISE"
  // (sem checkout). São propósitos diferentes (métrica × checkout), mas vale
  // saber que divergem.
  assert.equal(monthlyPriceForHeadcount(2000), 799);
  assert.equal(monthlyPriceForHeadcount(2500), 799);
  assert.equal(faixaPorColaboradores(2000), "ENTERPRISE");
  assert.equal(faixaPorColaboradores(2500), "ENTERPRISE");
});

test("preço anual = 10 mensalidades (usa 12), em qualquer faixa", () => {
  assert.equal(ANNUAL_MONTHS_CHARGED, 10);
  assert.deepEqual(
    PRICE_TIERS.map((t) => precoAnualDaFaixa(t)),
    [490, 990, 2990, 7990],
  );
});

test("faixaPorColaboradores: nulo → menor faixa; limites; 2000+ → ENTERPRISE", () => {
  assert.equal(faixaPorColaboradores(null), PRICE_TIERS[0]);
  assert.equal(faixaPorColaboradores(undefined), PRICE_TIERS[0]);
  assert.equal(faixaPorColaboradores(19), PRICE_TIERS[0]);
  assert.equal(faixaPorColaboradores(20), PRICE_TIERS[1]);
  assert.equal(faixaPorColaboradores(499), PRICE_TIERS[2]);
  assert.equal(faixaPorColaboradores(1999), PRICE_TIERS[3]);
  assert.equal(faixaPorColaboradores(2000), "ENTERPRISE");
  assert.equal(faixaPorColaboradores(2500), "ENTERPRISE");
  assert.equal(faixaPorColaboradores(99999), "ENTERPRISE");
});

test("headcountRangeLabel: sempre acompanha a faixa cobrada (nunca '—')", () => {
  assert.equal(headcountRangeLabel(null), "1 a 19 colaboradores");
  assert.equal(headcountRangeLabel(undefined), "1 a 19 colaboradores");
  assert.equal(headcountRangeLabel(19), "1 a 19 colaboradores");
  assert.equal(headcountRangeLabel(99), "20 a 99 colaboradores");
  assert.equal(headcountRangeLabel(499), "100 a 499 colaboradores");
  assert.equal(headcountRangeLabel(1999), "500 a 1999 colaboradores");
  // Enterprise: sentinela 2500 e números livres de 2000 para cima.
  assert.equal(headcountRangeLabel(2500), "2000 ou mais colaboradores");
  assert.equal(headcountRangeLabel(2000), "2000 ou mais colaboradores");
  // Legados com rótulo próprio.
  assert.equal(headcountRangeLabel(49), "20 a 49 (faixa antiga) colaboradores");
  assert.equal(
    headcountRangeLabel(200),
    "100 a 200 (faixa antiga) colaboradores",
  );
  assert.equal(
    headcountRangeLabel(250),
    "201 a 2000 (faixa antiga) colaboradores",
  );
  // Número livre: faixa de preço + declarado.
  assert.equal(
    headcountRangeLabel(35),
    "20 a 99 colaboradores (declarado: 35)",
  );
  assert.equal(headcountRangeLabel(1), "1 a 19 colaboradores (declarado: 1)");
  assert.equal(
    headcountRangeLabel(600),
    "500 a 1999 colaboradores (declarado: 600)",
  );
});

test("headcountRangeFloor: piso das faixas atuais, do enterprise e das legadas; número livre é exato", () => {
  assert.equal(headcountRangeFloor(19), 1);
  assert.equal(headcountRangeFloor(99), 20);
  assert.equal(headcountRangeFloor(499), 100);
  assert.equal(headcountRangeFloor(1999), 500);
  assert.equal(headcountRangeFloor(2500), 2000);
  assert.equal(headcountRangeFloor(49), 20);
  assert.equal(headcountRangeFloor(200), 100);
  assert.equal(headcountRangeFloor(250), 201);
  assert.equal(headcountRangeFloor(35), 35);
  assert.equal(headcountRangeFloor(2000), 2000);
});

test("porteConflitaComHeadcount: compara o PISO da faixa com os limiares (ME > 50, EPP > 200)", () => {
  // Sem porte ou sem headcount: nunca acusa.
  assert.equal(porteConflitaComHeadcount(null, 1999), false);
  assert.equal(porteConflitaComHeadcount("", 1999), false);
  assert.equal(porteConflitaComHeadcount("MICRO EMPRESA", null), false);
  assert.equal(porteConflitaComHeadcount("MICRO EMPRESA", 0), false);
  // MICRO EMPRESA: faixa 20-99 (piso 20) não acusa; 100-499 (piso 100) acusa.
  assert.equal(porteConflitaComHeadcount("MICRO EMPRESA", 19), false);
  assert.equal(porteConflitaComHeadcount("MICRO EMPRESA", 99), false);
  assert.equal(porteConflitaComHeadcount("MICRO EMPRESA", 499), true);
  assert.equal(porteConflitaComHeadcount("MICRO EMPRESA", 1999), true);
  // Número livre é exato: 50 não acusa, 51 acusa.
  assert.equal(porteConflitaComHeadcount("MICRO EMPRESA", 50), false);
  assert.equal(porteConflitaComHeadcount("MICRO EMPRESA", 51), true);
  // EPP: 100-499 (piso 100) não; 500-1999 (piso 500) sim; legado 250 (piso 201) sim.
  assert.equal(
    porteConflitaComHeadcount("EMPRESA DE PEQUENO PORTE", 499),
    false,
  );
  assert.equal(
    porteConflitaComHeadcount("EMPRESA DE PEQUENO PORTE", 500),
    true,
  );
  assert.equal(
    porteConflitaComHeadcount("EMPRESA DE PEQUENO PORTE", 1999),
    true,
  );
  assert.equal(
    porteConflitaComHeadcount("EMPRESA DE PEQUENO PORTE", 250),
    true,
  );
  assert.equal(
    porteConflitaComHeadcount("EMPRESA DE PEQUENO PORTE", 200),
    false,
  );
  assert.equal(
    porteConflitaComHeadcount("EMPRESA DE PEQUENO PORTE", 201),
    true,
  );
  // Outros portes (DEMAIS) nunca acusam.
  assert.equal(porteConflitaComHeadcount("DEMAIS", 2500), false);
});

test("planFromHeadcount: todo cadastro entra no plano ÚNICO; rótulos dos planos (legados marcados)", () => {
  assert.equal(planFromHeadcount(1), PLANS.UNICO);
  assert.equal(planFromHeadcount(1999), PLANS.UNICO);
  assert.equal(planLabel("UNICO"), "Único");
  assert.equal(planLabel("ESSENCIAL"), "Essencial (legado)");
  assert.equal(planLabel("CRESCIMENTO"), "Crescimento (legado)");
  assert.equal(planLabel("SOB_MEDIDA"), "Sob medida (legado)");
  assert.equal(planLabel("DESCONHECIDO"), "DESCONHECIDO");
});
