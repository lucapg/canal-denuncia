// Card de destaque da página de assinatura (src/lib/billing/hero.ts): a
// máquina de estados que produz {label, num, unit, when, pct, barLabel,
// nivel, note} — 7 ramos (trial, trial encerrado, suspensa, vencida em
// carência, ativa com vigência, ativa sem adesão, pagamento pendente) mais o
// fallback (cancelada/outros) e o encaminhamento para o GESTOR. Datas fixas.
// Teste de caracterização escrito ANTES de mover a lógica de
// src/app/admin/assinatura/page.tsx — os textos são os da página.
//
// Rodar: node --import tsx --test test/billing-hero.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import { statusHero, type HeroCompany } from "../src/lib/billing/hero";
import { linkDePagamento } from "../src/lib/billing/contato";
import { PRICE_TIERS, headcountRangeLabel } from "../src/lib/billing/plans";

const DAY = 24 * 60 * 60 * 1000;
// Segunda 17/08/2026, 12h em Brasília.
const NOW = new Date("2026-08-17T15:00:00.000Z");
const dias = (n: number) => new Date(NOW.getTime() + n * DAY);

function company(o: Partial<HeroCompany> & { status: string }): HeroCompany {
  return {
    status: o.status,
    trialEndsAt: o.trialEndsAt ?? null,
    billingCycle: o.billingCycle ?? null,
    subscriptionStartedAt: o.subscriptionStartedAt ?? null,
    subscriptionEndsAt: o.subscriptionEndsAt ?? null,
  };
}

test("1. trial em andamento: dias restantes, barra do período de 30 dias, nível por urgência", () => {
  const h = statusHero(
    company({ status: "TRIAL", trialEndsAt: dias(10) }),
    NOW,
    { podeOperar: true },
  );
  assert.deepEqual(h, {
    label: "Teste grátis",
    num: "10",
    unit: "dias restantes",
    when: "até 27/08/2026",
    pct: ((30 - 10) / 30) * 100,
    barLabel: "Período de teste de 30 dias decorrido",
    nivel: "ok",
    note: "Contrate agora e não interrompa o acesso ao painel.",
  });
  assert.equal(
    statusHero(company({ status: "TRIAL", trialEndsAt: dias(7) }), NOW, {
      podeOperar: true,
    }).nivel,
    "atencao",
  );
  assert.equal(
    statusHero(company({ status: "TRIAL", trialEndsAt: dias(3) }), NOW, {
      podeOperar: true,
    }).nivel,
    "critico",
  );
  // "vence hoje à noite" = 1 dia (nunca 0 no trial em andamento); singular
  const ultimo = statusHero(
    company({ status: "TRIAL", trialEndsAt: dias(0.5) }),
    NOW,
    { podeOperar: true },
  );
  assert.equal(ultimo.num, "1");
  assert.equal(ultimo.unit, "dia restante");
  assert.equal(ultimo.pct, ((30 - 1) / 30) * 100);
});

test("2. trial encerrado: 0 dias, 'terminou em … (há N dias)', barra cheia, crítico", () => {
  assert.deepEqual(
    statusHero(company({ status: "TRIAL", trialEndsAt: dias(-2) }), NOW, {
      podeOperar: true,
    }),
    {
      label: "Teste grátis encerrado",
      num: "0",
      unit: "dias restantes",
      when: "terminou em 15/08/2026 (há 2 dias)",
      pct: 100,
      barLabel: "Período de teste decorrido",
      nivel: "critico",
    },
  );
  // venceu há menos de um dia: sem o "(há …)"; um dia: singular
  assert.equal(
    statusHero(company({ status: "TRIAL", trialEndsAt: dias(-0.5) }), NOW, {
      podeOperar: true,
    }).when,
    "terminou em 17/08/2026",
  );
  assert.equal(
    statusHero(company({ status: "TRIAL", trialEndsAt: dias(-1) }), NOW, {
      podeOperar: true,
    }).when,
    "terminou em 16/08/2026 (há 1 dia)",
  );
});

test("3. suspensa: 'Suspensa', com o vencimento quando registrado", () => {
  assert.deepEqual(
    statusHero(
      company({ status: "SUSPENDED", subscriptionEndsAt: dias(-30) }),
      NOW,
      { podeOperar: true },
    ),
    {
      label: "Assinatura",
      num: "Suspensa",
      when: "venceu em 18/07/2026",
      nivel: "critico",
    },
  );
  assert.deepEqual(
    statusHero(company({ status: "SUSPENDED" }), NOW, { podeOperar: true }),
    {
      label: "Assinatura",
      num: "Suspensa",
      when: undefined,
      nivel: "critico",
    },
  );
});

test("4. vencida em carência: 'venceu há N dias', barra da carência de 7 dias, aviso do bloqueio", () => {
  const base = { status: "ACTIVE", billingCycle: "ANUAL" as const };
  assert.deepEqual(
    statusHero(company({ ...base, subscriptionEndsAt: dias(-3) }), NOW, {
      podeOperar: true,
    }),
    {
      label: "Assinatura anual vencida",
      num: "venceu há 3 dias",
      when: "em 14/08/2026",
      pct: (3 / 7) * 100,
      barLabel: "Carência de 7 dias decorrida",
      nivel: "critico",
      note: "O painel será bloqueado em 4 dias (carência de 7 dias após o vencimento). Renove abaixo para não interromper o acesso.",
    },
  );
  // venceu hoje (há menos de um dia)
  const hoje = statusHero(
    company({ ...base, subscriptionEndsAt: new Date(NOW.getTime() - 3600e3) }),
    NOW,
    { podeOperar: true },
  );
  assert.equal(hoje.num, "venceu hoje");
  assert.equal(hoje.pct, 0);
  assert.match(hoje.note ?? "", /^O painel será bloqueado em 7 dias/);
  // um dia: singular nos dois lugares
  const um = statusHero(
    company({ ...base, subscriptionEndsAt: dias(-6) }),
    NOW,
    { podeOperar: true },
  );
  assert.equal(um.num, "venceu há 6 dias");
  assert.match(um.note ?? "", /^O painel será bloqueado em 1 dia \(/);
  // carência esgotada: barra em 100 e nota de bloqueio (também no PAST_DUE)
  const fim = statusHero(
    company({
      status: "PAST_DUE",
      billingCycle: "MENSAL",
      subscriptionEndsAt: dias(-10),
    }),
    NOW,
    { podeOperar: true },
  );
  assert.equal(fim.label, "Assinatura mensal vencida");
  assert.equal(fim.num, "venceu há 10 dias");
  assert.equal(fim.pct, 100);
  assert.equal(
    fim.note,
    "A carência de 7 dias terminou e o painel está bloqueado — renove abaixo para voltar.",
  );
  assert.equal(
    statusHero(company({ ...base, subscriptionEndsAt: dias(-7) }), NOW, {
      podeOperar: true,
    }).note,
    "A carência de 7 dias terminou e o painel está bloqueado — renove abaixo para voltar.",
  );
});

test("5. ativa com vigência: dias restantes, barra do ciclo decorrido, nível por urgência", () => {
  assert.deepEqual(
    statusHero(
      company({
        status: "ACTIVE",
        billingCycle: "MENSAL",
        subscriptionStartedAt: dias(-20),
        subscriptionEndsAt: dias(10),
      }),
      NOW,
      { podeOperar: true },
    ),
    {
      label: "Assinatura mensal",
      num: "10",
      unit: "dias restantes",
      when: "válida até 27/08/2026",
      pct: (20 / 30) * 100,
      barLabel: "Ciclo de cobrança decorrido",
      nivel: "ok",
      note: undefined,
    },
  );
  const anual = statusHero(
    company({
      status: "ACTIVE",
      billingCycle: "ANUAL",
      subscriptionStartedAt: dias(-365 + 5),
      subscriptionEndsAt: dias(5),
    }),
    NOW,
    { podeOperar: true },
  );
  assert.equal(anual.label, "Assinatura anual");
  assert.equal(anual.num, "5");
  assert.equal(anual.nivel, "atencao");
  assert.equal(anual.pct, (360 / 365) * 100);
  assert.equal(
    statusHero(
      company({
        status: "ACTIVE",
        billingCycle: "ANUAL",
        subscriptionStartedAt: dias(-364),
        subscriptionEndsAt: dias(1),
      }),
      NOW,
      { podeOperar: true },
    ).unit,
    "dia restante",
  );
  // sem início registrado: aproxima pelo ciclo (1 mês / 12 meses antes do fim)
  const semInicio = statusHero(
    company({
      status: "ACTIVE",
      billingCycle: "MENSAL",
      subscriptionEndsAt: dias(10),
    }),
    NOW,
    { podeOperar: true },
  );
  const inicioAprox = new Date(dias(10));
  inicioAprox.setMonth(inicioAprox.getMonth() - 1);
  const total = dias(10).getTime() - inicioAprox.getTime();
  assert.equal(
    semInicio.pct,
    ((NOW.getTime() - inicioAprox.getTime()) / total) * 100,
  );
  // pagamento pendente com vigência ainda válida: mesmo card, com a nota
  assert.equal(
    statusHero(
      company({
        status: "PAST_DUE",
        billingCycle: "MENSAL",
        subscriptionStartedAt: dias(-20),
        subscriptionEndsAt: dias(10),
      }),
      NOW,
      { podeOperar: true },
    ).note,
    "Há um pagamento pendente — regularize para evitar a suspensão do painel.",
  );
});

test("6. ativa sem adesão registrada: 'Ativa', neutro, nota do comercial", () => {
  const esperado = {
    label: "Assinatura ativa",
    num: "Ativa",
    when: "renovação ainda não registrada",
    nivel: "neutro",
    note: "A validade e os dias restantes aparecem aqui assim que a adesão for registrada pelo nosso comercial. Já contratou e não vê a data? Fale com a gente que registramos na hora.",
  };
  assert.deepEqual(
    statusHero(company({ status: "ACTIVE" }), NOW, { podeOperar: true }),
    esperado,
  );
  // adesão só é adesão com ciclo E validade — falta um, cai aqui
  assert.deepEqual(
    statusHero(
      company({ status: "ACTIVE", subscriptionEndsAt: dias(10) }),
      NOW,
      { podeOperar: true },
    ),
    esperado,
  );
  assert.deepEqual(
    statusHero(company({ status: "ACTIVE", billingCycle: "MENSAL" }), NOW, {
      podeOperar: true,
    }),
    esperado,
  );
});

test("7. pagamento pendente sem adesão: atenção", () => {
  assert.deepEqual(
    statusHero(company({ status: "PAST_DUE" }), NOW, { podeOperar: true }),
    {
      label: "Assinatura",
      num: "Pagamento pendente",
      nivel: "atencao",
      note: "Regularize para evitar a suspensão do painel.",
    },
  );
});

test("fallback: cancelada (ou status desconhecido) — neutro, 'fale com a gente'", () => {
  assert.deepEqual(
    statusHero(company({ status: "CANCELED" }), NOW, { podeOperar: true }),
    {
      label: "Assinatura",
      num: "Cancelada",
      nivel: "neutro",
      note: "Fale com a gente para reativar o seu canal.",
    },
  );
  assert.equal(
    statusHero(company({ status: "OUTRO" }), NOW, { podeOperar: true }).num,
    "OUTRO",
  );
  // trial sem trialEndsAt não é "em trial" nem "encerrado": cai no fallback
  assert.equal(
    statusHero(company({ status: "TRIAL" }), NOW, { podeOperar: true }).num,
    "TRIAL",
  );
});

test("GESTOR (podeOperar=false): a nota vira o encaminhamento ao administrador; sem nota, nada muda", () => {
  const encaminhamento =
    "A contratação e a renovação são feitas pelo administrador da conta — fale com ele para regularizar.";
  assert.equal(
    statusHero(company({ status: "TRIAL", trialEndsAt: dias(10) }), NOW, {
      podeOperar: false,
    }).note,
    encaminhamento,
  );
  assert.equal(
    statusHero(company({ status: "PAST_DUE" }), NOW, { podeOperar: false })
      .note,
    encaminhamento,
  );
  // trial encerrado e suspensa não têm nota — continuam sem
  assert.equal(
    statusHero(company({ status: "TRIAL", trialEndsAt: dias(-2) }), NOW, {
      podeOperar: false,
    }).note,
    undefined,
  );
  assert.equal(
    statusHero(company({ status: "SUSPENDED" }), NOW, { podeOperar: false })
      .note,
    undefined,
  );
});

test("linkDePagamento: mailto comercial com faixa, ciclo, preço e dados da empresa", () => {
  const tier = PRICE_TIERS[1]; // 20 a 99 · R$ 99
  const pedido = {
    mensal: tier.monthly,
    anual: tier.monthly * 10,
    // O chamador real passa headcountRangeLabel(headcount), que já inclui a
    // palavra "colaboradores". A fixture antiga passava tier.label cru e por
    // isso o teste ficou verde sobre um assunto com "colaboradores" duplicado.
    faixaLabel: headcountRangeLabel(99),
    fundador: false,
    nomeDaEmpresa: "ACME Ltda",
    cnpj: "12.345.678/0001-90",
  };
  const href = linkDePagamento({ ...pedido, ciclo: "mensal" });
  assert.ok(href.startsWith("mailto:"));
  const url = new URL(href);
  assert.equal(
    url.searchParams.get("subject"),
    "Assinatura FarolSeguro — plano mensal — faixa 20 a 99 colaboradores",
  );
  assert.equal(
    url.searchParams.get("body"),
    [
      "Empresa: ACME Ltda",
      "CNPJ: 12.345.678/0001-90",
      "Faixa declarada: 20 a 99 colaboradores",
      "Oferta: mensal (R$ 99/mês)",
      "",
      "Quero contratar. Forma de pagamento preferida (faturamento com NFS-e, Pix ou cartão):",
    ].join("\n"),
  );
  // Regressão do sufixo duplicado: o rótulo já traz "colaboradores".
  assert.doesNotMatch(
    url.searchParams.get("subject") ?? "",
    /colaboradores colaboradores/,
  );
  const anual = new URL(
    linkDePagamento({ ...pedido, ciclo: "anual", cnpj: null }),
  );
  assert.match(anual.searchParams.get("body") ?? "", /CNPJ: —\n/);
  assert.match(
    anual.searchParams.get("body") ?? "",
    /Oferta: anual \(R\$ 990\/ano\)/,
  );
});

test("linkDePagamento: fundador pede o preço registrado, não o da faixa", () => {
  // A empresa é da faixa 20 a 99 (R$ 99) e tem condição de fundador a R$ 49:
  // o e-mail comercial precisa citar o que ela paga, senão o cliente pede uma
  // contratação e recebe outra.
  const url = new URL(
    linkDePagamento({
      ciclo: "mensal",
      mensal: 49,
      anual: 490,
      faixaLabel: headcountRangeLabel(99),
      fundador: true,
      nomeDaEmpresa: "ACME Ltda",
      cnpj: "12.345.678/0001-90",
    }),
  );
  assert.equal(
    url.searchParams.get("subject"),
    "Assinatura FarolSeguro — plano mensal — condição de fundador",
  );
  const corpo = url.searchParams.get("body") ?? "";
  assert.match(corpo, /Condição: fundador \(preço registrado em carta\)/);
  assert.match(corpo, /Oferta: mensal \(R\$ 49\/mês\)/);
  // A faixa continua no corpo: é o dado de cadastro, útil para o comercial.
  assert.match(corpo, /Faixa declarada: 20 a 99 colaboradores/);
});
