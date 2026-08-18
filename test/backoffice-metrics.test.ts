// Métricas do backoffice (src/lib/backoffice/metrics.ts): MRR ativo/potencial
// e por faixa, funil do double opt-in, trials em andamento/expirando,
// renovações próximas (regra subscriptionEndsAt ?? proximoAniversario(
// subscriptionStartedAt ?? termsAcceptedAt ?? createdAt)), divergências de
// porte, buckets semanais e as funções que já existiam (churn, acumulado por
// mês, dias restantes, histogramas). Datas fixas — nada depende do relógio.
// Teste de caracterização escrito ANTES de mover a lógica de
// src/app/backoffice/page.tsx.
//
// Rodar: node --import tsx --test test/backoffice-metrics.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import {
  DAY_MS,
  SEMANAS_GRAFICO,
  RENOVACAO_DIAS,
  weekStart,
  weeklyBuckets,
  mrr,
  mrrPorFaixa,
  contarPorPlano,
  funilOptIn,
  trialsExpirandoEm,
  trialsDetalhe,
  renovacoesProximas,
  divergentesDePorte,
  churn,
  acumuladoPorMes,
  diasRestantes,
  proximoAniversario,
  histogramaPorHora,
  histogramaPorDiaSemana,
} from "../src/lib/backoffice/metrics";

// Segunda-feira 17/08/2026, 15h (hora local — weekStart/acumulado usam os
// getters locais, como a página).
const NOW = new Date(2026, 7, 17, 15, 0, 0);
const dias = (n: number) => new Date(NOW.getTime() + n * DAY_MS);

function empresa(o: {
  status?: string;
  headcount?: number | null;
  plan?: string;
  trialEndsAt?: Date | null;
  termsAcceptedAt?: Date | null;
  subscriptionStartedAt?: Date | null;
  subscriptionEndsAt?: Date | null;
  createdAt?: Date;
  cnpjPorte?: string | null;
  name?: string;
  founderMonthlyPrice?: number | null;
  founderPriceUntil?: Date | null;
}) {
  return {
    id: o.name ?? "x",
    name: o.name ?? "Empresa",
    status: o.status ?? "ACTIVE",
    headcount: o.headcount === undefined ? 99 : o.headcount,
    founderMonthlyPrice: o.founderMonthlyPrice ?? null,
    founderPriceUntil: o.founderPriceUntil ?? null,
    plan: o.plan ?? "UNICO",
    trialEndsAt: o.trialEndsAt ?? null,
    termsAcceptedAt: o.termsAcceptedAt ?? null,
    subscriptionStartedAt: o.subscriptionStartedAt ?? null,
    subscriptionEndsAt: o.subscriptionEndsAt ?? null,
    createdAt: o.createdAt ?? dias(-400),
    cnpjPorte: o.cnpjPorte ?? null,
  };
}

test("constantes: 12 semanas no gráfico, janela de renovação de 45 dias", () => {
  assert.equal(SEMANAS_GRAFICO, 12);
  assert.equal(RENOVACAO_DIAS, 45);
  assert.equal(DAY_MS, 86_400_000);
});

test("weekStart: segunda-feira 00:00 local da semana", () => {
  const seg = weekStart(NOW);
  assert.deepEqual(
    [seg.getFullYear(), seg.getMonth(), seg.getDate(), seg.getHours()],
    [2026, 7, 17, 0],
  );
  // domingo 23/08 ainda é a semana de 17/08; sábado 15/08 é a de 10/08
  assert.equal(weekStart(new Date(2026, 7, 23, 23, 59)).getDate(), 17);
  assert.equal(weekStart(new Date(2026, 7, 15)).getDate(), 10);
});

test("weeklyBuckets: 12 semanas até a atual (rótulo dd/mm), datas antigas fora, futuras na semana certa", () => {
  const b = weeklyBuckets(
    [
      NOW, // semana atual (17/08)
      new Date(2026, 7, 16), // domingo → semana de 10/08
      new Date(2026, 7, 10),
      new Date(2026, 5, 1), // 01/06 = primeira semana da janela
      new Date(2026, 4, 31), // 31/05 → semana de 25/05, fora da janela
      new Date(2025, 0, 1),
    ],
    NOW,
  );
  assert.equal(b.length, 12);
  assert.equal(b[0].label, "01/06");
  assert.equal(b[11].label, "17/08");
  assert.deepEqual(
    b.map((x) => x.value),
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1],
  );
  assert.deepEqual(
    weeklyBuckets([], NOW).map((x) => x.value),
    Array(12).fill(0),
  );
});

test("mrr: soma da mensalidade da FAIXA de cada empresa (headcount nulo = menor faixa)", () => {
  assert.equal(mrr([]), 0);
  assert.equal(
    mrr([
      empresa({ headcount: 19 }), // 49
      empresa({ headcount: 99 }), // 99
      empresa({ headcount: 499 }), // 299
      empresa({ headcount: 1999 }), // 799
      empresa({ headcount: null }), // 49
      empresa({ headcount: 5000 }), // maior faixa: 799
    ]),
    49 + 99 + 299 + 799 + 49 + 799,
  );
});

test("mrr: condição de fundador entra pelo preço que a empresa paga, não pela faixa", () => {
  // Fundadora de 20 a 99 (tabela R$ 99) com carta de R$ 49: somar 99 infla o
  // MRR e esconde o custo do Programa Fundador.
  assert.equal(mrr([empresa({ headcount: 99, founderMonthlyPrice: 49 })]), 49);
  // Crescer de porte não tira a condição — a carta promete isso.
  assert.equal(mrr([empresa({ headcount: 499, founderMonthlyPrice: 49 })]), 49);
  // Fim da proteção contra reajuste não muda o preço: o reajuste é ato manual.
  assert.equal(
    mrr([
      empresa({
        headcount: 99,
        founderMonthlyPrice: 49,
        founderPriceUntil: new Date("2020-01-01T12:00:00Z"),
      }),
    ]),
    49,
  );
});

test("mrrPorFaixa: fundadora soma na faixa do porte, com o preço que paga", () => {
  const linhas = mrrPorFaixa([
    empresa({ headcount: 99 }), // paga 99
    empresa({ headcount: 99, founderMonthlyPrice: 49 }), // paga 49
  ]);
  const faixa20a99 = linhas[1];
  assert.match(faixa20a99.label, /20 a 99 \(2\)/);
  assert.equal(faixa20a99.value, 99 + 49);
});

test("mrrPorFaixa: uma linha por faixa de preço com a contagem no rótulo", () => {
  const ativas = [
    empresa({ headcount: 99 }),
    empresa({ headcount: 35 }),
    empresa({ headcount: 1999 }),
  ];
  assert.deepEqual(mrrPorFaixa(ativas), [
    { label: "1 a 19 (0)", value: 0 },
    { label: "20 a 99 (2)", value: 198 },
    { label: "100 a 499 (0)", value: 0 },
    { label: "500 a 1999 (1)", value: 799 },
  ]);
});

test("contarPorPlano: só planos com empresa, na ordem UNICO/ESSENCIAL/CRESCIMENTO/SOB_MEDIDA", () => {
  assert.deepEqual(
    contarPorPlano([
      empresa({ plan: "ESSENCIAL" }),
      empresa({ plan: "UNICO" }),
      empresa({ plan: "UNICO" }),
    ]),
    [
      { label: "Único", value: 2 },
      { label: "Essencial (legado)", value: 1 },
    ],
  );
  assert.deepEqual(contarPorPlano([]), []);
});

test("funilOptIn: iniciados x confirmados desde a data; sem iniciados, taxa null", () => {
  const desde = dias(-30);
  const f = funilOptIn(
    [
      { createdAt: dias(-1), consumedAt: dias(-1) },
      { createdAt: dias(-2), consumedAt: null },
      { createdAt: dias(-29), consumedAt: dias(-28) },
      { createdAt: dias(-31), consumedAt: dias(-30) }, // fora da janela
    ],
    desde,
  );
  assert.deepEqual(f, { iniciados: 3, confirmados: 2, taxaPct: 67 });
  assert.deepEqual(funilOptIn([], desde), {
    iniciados: 0,
    confirmados: 0,
    taxaPct: null,
  });
  // exatamente na borda: createdAt >= desde entra
  assert.equal(
    funilOptIn([{ createdAt: desde, consumedAt: null }], desde).iniciados,
    1,
  );
});

test("trialsExpirandoEm: vence depois de agora e até N dias à frente", () => {
  const trials = [
    empresa({ status: "TRIAL", trialEndsAt: dias(1), name: "a" }),
    empresa({ status: "TRIAL", trialEndsAt: dias(7), name: "b" }), // borda: entra
    empresa({ status: "TRIAL", trialEndsAt: dias(8), name: "c" }),
    empresa({ status: "TRIAL", trialEndsAt: dias(-1), name: "d" }), // já venceu
    empresa({ status: "TRIAL", trialEndsAt: null, name: "e" }),
  ];
  assert.deepEqual(
    trialsExpirandoEm(trials, NOW, 7).map((c) => c.name),
    ["a", "b"],
  );
});

test("trialsDetalhe: só com trialEndsAt, dias restantes (teto), ordenado do mais urgente", () => {
  const out = trialsDetalhe(
    [
      empresa({ status: "TRIAL", trialEndsAt: dias(10), name: "dez" }),
      empresa({ status: "TRIAL", trialEndsAt: null, name: "sem" }),
      empresa({ status: "TRIAL", trialEndsAt: dias(-2), name: "vencido" }),
      empresa({ status: "TRIAL", trialEndsAt: dias(0.5), name: "hoje" }),
    ],
    NOW,
  );
  assert.deepEqual(
    out.map((c) => [c.name, c.dias]),
    [
      ["vencido", -2],
      ["hoje", 1],
      ["dez", 10],
    ],
  );
  assert.equal(out[2].fim.getTime(), dias(10).getTime());
});

test("renovacoesProximas: subscriptionEndsAt vale como validade real; sem ela, aniversário do início/aceite/cadastro (estimado)", () => {
  const ativas = [
    // validade registrada em 20 dias → entra, não estimado
    empresa({
      name: "real",
      subscriptionStartedAt: dias(-345),
      subscriptionEndsAt: dias(20),
      termsAcceptedAt: dias(-2), // ignorado: há vigência registrada
    }),
    // vencida dentro da carência (dias negativos) → entra
    empresa({ name: "vencida", subscriptionEndsAt: dias(-3) }),
    // validade registrada em 60 dias → fora da janela de 45
    empresa({ name: "longe", subscriptionEndsAt: dias(60) }),
    // sem registro: aniversário do aceite do termo (há 1 ano - 10 dias) → 10 dias
    empresa({
      name: "termo",
      termsAcceptedAt: new Date(2025, 7, 27, 12),
      createdAt: new Date(2025, 0, 1),
    }),
    // sem registro nem aceite: aniversário do cadastro em 30 dias
    empresa({ name: "cadastro", createdAt: new Date(2024, 8, 16, 12) }),
    // sem registro: aniversário do cadastro só daqui a 200 dias → fora
    empresa({ name: "cadastro-longe", createdAt: new Date(2025, 2, 5, 12) }),
    // subscriptionStartedAt manda sobre termsAcceptedAt na base
    empresa({
      name: "inicio",
      subscriptionStartedAt: new Date(2025, 8, 1, 12),
      termsAcceptedAt: new Date(2025, 0, 1),
    }),
  ];
  const out = renovacoesProximas(ativas, NOW);
  assert.deepEqual(
    out.map((c) => [c.name, c.dias, c.estimado]),
    [
      ["vencida", -3, false],
      ["termo", 10, true],
      ["inicio", 15, true],
      ["real", 20, false],
      ["cadastro", 30, true],
    ],
  );
  const real = out.find((c) => c.name === "real")!;
  assert.equal(real.base.getTime(), dias(-345).getTime());
  assert.equal(real.renovaEm.getTime(), dias(20).getTime());
  const termo = out.find((c) => c.name === "termo")!;
  assert.deepEqual(
    [
      termo.renovaEm.getFullYear(),
      termo.renovaEm.getMonth(),
      termo.renovaEm.getDate(),
    ],
    [2026, 7, 27],
  );
  const inicio = out.find((c) => c.name === "inicio")!;
  assert.equal(inicio.base.getTime(), new Date(2025, 8, 1, 12).getTime());
  // janela configurável
  assert.deepEqual(
    renovacoesProximas(ativas, NOW, 12).map((c) => c.name),
    ["vencida", "termo"],
  );
});

test("divergentesDePorte: micro empresa com piso > 50, EPP com piso > 200", () => {
  const cs = [
    empresa({ name: "ok", cnpjPorte: "MICRO EMPRESA", headcount: 99 }), // piso 20
    empresa({ name: "me", cnpjPorte: "MICRO EMPRESA", headcount: 499 }), // piso 100
    empresa({
      name: "epp",
      cnpjPorte: "EMPRESA DE PEQUENO PORTE",
      headcount: 1999,
    }),
    empresa({ name: "demais", cnpjPorte: "DEMAIS", headcount: 1999 }),
    empresa({ name: "sem", cnpjPorte: null, headcount: 1999 }),
  ];
  assert.deepEqual(
    divergentesDePorte(cs).map((c) => c.name),
    ["me", "epp"],
  );
});

test("churn: perdidas = canceladas/suspensas + trials vencidos; taxa sobre quem teve desfecho", () => {
  const r = churn(
    [
      empresa({ status: "ACTIVE" }),
      empresa({ status: "ACTIVE" }),
      empresa({ status: "CANCELED" }),
      empresa({ status: "SUSPENDED" }),
      empresa({ status: "TRIAL", trialEndsAt: dias(-1) }), // vencido → perdida
      empresa({ status: "TRIAL", trialEndsAt: dias(5) }), // em andamento → fora
      empresa({ status: "TRIAL", trialEndsAt: null }),
    ],
    NOW,
  );
  assert.deepEqual(r, { perdidas: 3, ativas: 2, base: 5, taxa: 0.6 });
  assert.equal(churn([], NOW).taxa, null);
});

test("acumuladoPorMes: total acumulado ao fim de cada mês, rótulo mmm/aa", () => {
  const out = acumuladoPorMes(
    [new Date(2026, 5, 10), new Date(2026, 6, 1), new Date(2026, 7, 17, 14)],
    3,
    NOW,
  );
  assert.deepEqual(out, [
    { label: "jun/26", value: 1 },
    { label: "jul/26", value: 2 },
    { label: "ago/26", value: 3 },
  ]);
});

test("diasRestantes / proximoAniversario", () => {
  assert.equal(diasRestantes(dias(2), NOW), 2);
  assert.equal(diasRestantes(dias(0.1), NOW), 1);
  assert.equal(diasRestantes(NOW, NOW), 0);
  assert.equal(diasRestantes(dias(-1.5), NOW), -1);
  const a = proximoAniversario(new Date(2024, 7, 20, 12), NOW);
  assert.deepEqual([a.getFullYear(), a.getMonth(), a.getDate()], [2026, 7, 20]);
  const b = proximoAniversario(new Date(2024, 7, 10, 12), NOW);
  assert.deepEqual([b.getFullYear(), b.getMonth(), b.getDate()], [2027, 7, 10]);
});

test("histogramas: hora e dia da semana em Brasília", () => {
  // 17/08/2026 02:30Z = 16/08 23:30 em Brasília (domingo)
  const d = new Date("2026-08-17T02:30:00.000Z");
  const h = histogramaPorHora([d, d]);
  assert.equal(h.length, 24);
  assert.equal(h[23].value, 2);
  assert.equal(h[2].value, 0);
  const s = histogramaPorDiaSemana([d]);
  assert.deepEqual(
    s.map((x) => x.value),
    [0, 0, 0, 0, 0, 0, 1],
  );
});
