// Estado comercial da conta (src/lib/billing.ts): trial vencido, assinatura
// vencida, bloqueio do painel com carência (CARENCIA_DIAS), dias até uma data,
// resumo curto da assinatura e fim da vigência (clamp no fim do mês). Datas
// fixas — nada depende do relógio.
//
// Rodar: node --import tsx --test test/billing.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import {
  CARENCIA_DIAS,
  TRIAL_DIAS_TOTAIS,
  CICLOS_DE_COBRANCA,
  ehCicloDeCobranca,
  rotuloDoCiclo,
  trialExpirado,
  assinaturaVencida,
  painelBloqueado,
  diasAte,
  resumoAssinatura,
  fimDaVigencia,
} from "../src/lib/billing/assinatura";

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date("2026-08-17T15:00:00.000Z");
const dias = (n: number) => new Date(NOW.getTime() + n * DAY);

function company(
  status: string,
  o: { trialEndsAt?: Date | null; subscriptionEndsAt?: Date | null } = {},
) {
  return {
    status,
    trialEndsAt: o.trialEndsAt ?? null,
    subscriptionEndsAt: o.subscriptionEndsAt ?? null,
  };
}

test("constantes: carência de 7 dias, trial de 30 dias, ciclos MENSAL/ANUAL", () => {
  assert.equal(CARENCIA_DIAS, 7);
  assert.equal(TRIAL_DIAS_TOTAIS, 30);
  assert.deepEqual([...CICLOS_DE_COBRANCA], ["MENSAL", "ANUAL"]);
  assert.equal(ehCicloDeCobranca("MENSAL"), true);
  assert.equal(ehCicloDeCobranca("ANUAL"), true);
  assert.equal(ehCicloDeCobranca("mensal"), false);
  assert.equal(ehCicloDeCobranca(""), false);
  assert.equal(rotuloDoCiclo("MENSAL"), "mensal");
  assert.equal(rotuloDoCiclo("ANUAL"), "anual");
  assert.equal(rotuloDoCiclo(null), "—");
  assert.equal(rotuloDoCiclo("X"), "—");
});

test("trialExpirado: só status TRIAL com trialEndsAt no passado (ou agora)", () => {
  assert.equal(
    trialExpirado(company("TRIAL", { trialEndsAt: dias(-1) }), NOW),
    true,
  );
  assert.equal(
    trialExpirado(company("TRIAL", { trialEndsAt: NOW }), NOW),
    true,
  );
  assert.equal(
    trialExpirado(company("TRIAL", { trialEndsAt: dias(1) }), NOW),
    false,
  );
  assert.equal(trialExpirado(company("TRIAL"), NOW), false);
  assert.equal(
    trialExpirado(company("ACTIVE", { trialEndsAt: dias(-30) }), NOW),
    false,
  );
});

test("assinaturaVencida: qualquer status pago com subscriptionEndsAt no passado; TRIAL nunca", () => {
  assert.equal(
    assinaturaVencida(company("ACTIVE", { subscriptionEndsAt: dias(-1) }), NOW),
    true,
  );
  assert.equal(
    assinaturaVencida(company("ACTIVE", { subscriptionEndsAt: NOW }), NOW),
    true,
  );
  assert.equal(
    assinaturaVencida(company("ACTIVE", { subscriptionEndsAt: dias(1) }), NOW),
    false,
  );
  assert.equal(assinaturaVencida(company("ACTIVE"), NOW), false);
  assert.equal(
    assinaturaVencida(
      company("PAST_DUE", { subscriptionEndsAt: dias(-1) }),
      NOW,
    ),
    true,
  );
  assert.equal(
    assinaturaVencida(
      company("CANCELED", { subscriptionEndsAt: dias(-1) }),
      NOW,
    ),
    true,
  );
  assert.equal(
    assinaturaVencida(company("TRIAL", { subscriptionEndsAt: dias(-1) }), NOW),
    false,
  );
});

test("painelBloqueado: trial vencido, SUSPENDED, ou vencimento além da carência de 7 dias", () => {
  assert.equal(
    painelBloqueado(company("TRIAL", { trialEndsAt: dias(-1) }), NOW),
    true,
  );
  assert.equal(
    painelBloqueado(company("TRIAL", { trialEndsAt: dias(1) }), NOW),
    false,
  );
  assert.equal(painelBloqueado(company("SUSPENDED"), NOW), true);
  assert.equal(
    painelBloqueado(
      company("SUSPENDED", { subscriptionEndsAt: dias(30) }),
      NOW,
    ),
    true,
  );
  // Carência: exatamente 7 dias ainda passa; 7 dias + 1 ms bloqueia.
  assert.equal(
    painelBloqueado(company("ACTIVE", { subscriptionEndsAt: dias(-7) }), NOW),
    false,
  );
  assert.equal(
    painelBloqueado(
      company("ACTIVE", {
        subscriptionEndsAt: new Date(NOW.getTime() - CARENCIA_DIAS * DAY - 1),
      }),
      NOW,
    ),
    true,
  );
  assert.equal(
    painelBloqueado(company("ACTIVE", { subscriptionEndsAt: dias(-8) }), NOW),
    true,
  );
  assert.equal(
    painelBloqueado(company("ACTIVE", { subscriptionEndsAt: dias(-1) }), NOW),
    false,
  );
  // Sem vigência registrada: PAST_DUE e CANCELED mantêm acesso (só SUSPENDED bloqueia).
  assert.equal(painelBloqueado(company("PAST_DUE"), NOW), false);
  assert.equal(painelBloqueado(company("CANCELED"), NOW), false);
  assert.equal(painelBloqueado(company("ACTIVE"), NOW), false);
  // Com vigência vencida além da carência bloqueia em qualquer status pago.
  assert.equal(
    painelBloqueado(company("PAST_DUE", { subscriptionEndsAt: dias(-8) }), NOW),
    true,
  );
  assert.equal(
    painelBloqueado(company("CANCELED", { subscriptionEndsAt: dias(-8) }), NOW),
    true,
  );
});

test("diasAte: arredonda para cima; zero ou negativo = já passou", () => {
  assert.equal(diasAte(new Date(NOW.getTime() + 1), NOW), 1);
  assert.equal(diasAte(dias(1), NOW), 1);
  assert.equal(diasAte(new Date(NOW.getTime() + DAY + 1), NOW), 2);
  assert.equal(diasAte(dias(30), NOW), 30);
  assert.equal(diasAte(NOW, NOW), 0);
  // Math.ceil de fração negativa dá -0 (=== 0, mas strict deepEqual distingue).
  assert.ok(Object.is(diasAte(new Date(NOW.getTime() - 1), NOW), -0));
  assert.equal(diasAte(new Date(NOW.getTime() - 1), NOW) <= 0, true);
  assert.equal(diasAte(dias(-1), NOW), -1);
  assert.equal(diasAte(dias(-3), NOW), -3);
});

test("resumoAssinatura: trial (com/sem prazo, singular/plural, vencido) e conta suspensa", () => {
  const base = { billingCycle: null, subscriptionEndsAt: null };
  assert.equal(
    resumoAssinatura({ status: "TRIAL", trialEndsAt: null, ...base }, NOW),
    "Trial",
  );
  assert.equal(
    resumoAssinatura({ status: "TRIAL", trialEndsAt: dias(12), ...base }, NOW),
    "Trial — 12 dias restantes",
  );
  assert.equal(
    resumoAssinatura({ status: "TRIAL", trialEndsAt: dias(1), ...base }, NOW),
    "Trial — 1 dia restante",
  );
  assert.equal(
    resumoAssinatura({ status: "TRIAL", trialEndsAt: NOW, ...base }, NOW),
    "Trial vencido",
  );
  assert.equal(
    resumoAssinatura({ status: "SUSPENDED", trialEndsAt: null, ...base }, NOW),
    "Conta suspensa",
  );
  // SUSPENDED vence sobre a vigência registrada.
  assert.equal(
    resumoAssinatura(
      {
        status: "SUSPENDED",
        trialEndsAt: null,
        billingCycle: "ANUAL",
        subscriptionEndsAt: dias(100),
      },
      NOW,
    ),
    "Conta suspensa",
  );
});

test("resumoAssinatura: vigência registrada — válida até (data pt-BR), venceu hoje, vencida há N dias", () => {
  // Datas com componentes LOCAIS ao meio-dia: toLocaleDateString("pt-BR") usa
  // o fuso do processo, então evitamos instantes perto da meia-noite.
  const now = new Date(2026, 7, 17, 12, 0, 0);
  const fim = new Date(2027, 6, 9, 12, 0, 0);
  assert.equal(
    resumoAssinatura(
      {
        status: "ACTIVE",
        trialEndsAt: null,
        billingCycle: "ANUAL",
        subscriptionEndsAt: fim,
      },
      now,
    ),
    "Anual — válida até 09/07/2027",
  );
  assert.equal(
    resumoAssinatura(
      {
        status: "PAST_DUE",
        trialEndsAt: null,
        billingCycle: "MENSAL",
        subscriptionEndsAt: fim,
      },
      now,
    ),
    "Mensal — válida até 09/07/2027",
  );
  assert.equal(
    resumoAssinatura(
      {
        status: "ACTIVE",
        trialEndsAt: null,
        billingCycle: "MENSAL",
        subscriptionEndsAt: now,
      },
      now,
    ),
    "Mensal — venceu hoje",
  );
  assert.equal(
    resumoAssinatura(
      {
        status: "ACTIVE",
        trialEndsAt: null,
        billingCycle: "MENSAL",
        subscriptionEndsAt: new Date(now.getTime() - 3 * DAY),
      },
      now,
    ),
    "Mensal — vencida há 3 dias",
  );
  assert.equal(
    resumoAssinatura(
      {
        status: "ACTIVE",
        trialEndsAt: null,
        billingCycle: "ANUAL",
        subscriptionEndsAt: new Date(now.getTime() - 1 * DAY),
      },
      now,
    ),
    "Anual — vencida há 1 dia",
  );
  // COMPORTAMENTO ATUAL (possível bug): ciclo fora de MENSAL/ANUAL gravado no
  // banco vira rótulo "—" e o resumo sai "— — válida até …". Só acontece com
  // dado inválido (o backoffice valida com ehCicloDeCobranca).
  assert.equal(
    resumoAssinatura(
      {
        status: "ACTIVE",
        trialEndsAt: null,
        billingCycle: "X",
        subscriptionEndsAt: fim,
      },
      now,
    ),
    "— — válida até 09/07/2027",
  );
});

test("resumoAssinatura: sem vigência registrada — PAST_DUE, ACTIVE e status desconhecido", () => {
  const base = {
    trialEndsAt: null,
    billingCycle: null,
    subscriptionEndsAt: null,
  };
  assert.equal(
    resumoAssinatura({ status: "PAST_DUE", ...base }, NOW),
    "Pagamento pendente",
  );
  assert.equal(
    resumoAssinatura({ status: "ACTIVE", ...base }, NOW),
    "Ativa — renovação não registrada",
  );
  assert.equal(
    resumoAssinatura({ status: "CANCELED", ...base }, NOW),
    "CANCELED",
  );
  // Ciclo sem data (ou data sem ciclo) não conta como vigência registrada.
  assert.equal(
    resumoAssinatura({ status: "ACTIVE", ...base, billingCycle: "ANUAL" }, NOW),
    "Ativa — renovação não registrada",
  );
  assert.equal(
    resumoAssinatura(
      { status: "ACTIVE", ...base, subscriptionEndsAt: dias(10) },
      NOW,
    ),
    "Ativa — renovação não registrada",
  );
});

test("fimDaVigencia: +1 mês (MENSAL) ou +12 (ANUAL) no calendário, com clamp no fim do mês; hora preservada", () => {
  const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];
  // 31/01 + 1 mês → 28/02 (2026 não é bissexto) — nunca transborda para março.
  const m1 = fimDaVigencia(new Date(2026, 0, 31, 10, 30), "MENSAL");
  assert.deepEqual(ymd(m1), [2026, 2, 28]);
  assert.equal(m1.getHours(), 10);
  assert.equal(m1.getMinutes(), 30);
  // 31/01/2028 + 1 mês → 29/02/2028 (bissexto).
  assert.deepEqual(
    ymd(fimDaVigencia(new Date(2028, 0, 31), "MENSAL")),
    [2028, 2, 29],
  );
  // 31/03 + 1 mês → 30/04.
  assert.deepEqual(
    ymd(fimDaVigencia(new Date(2026, 2, 31), "MENSAL")),
    [2026, 4, 30],
  );
  // 15/03 + 1 mês → 15/04; 31/12 + 1 mês → 31/01 do ano seguinte.
  assert.deepEqual(
    ymd(fimDaVigencia(new Date(2026, 2, 15), "MENSAL")),
    [2026, 4, 15],
  );
  assert.deepEqual(
    ymd(fimDaVigencia(new Date(2026, 11, 31), "MENSAL")),
    [2027, 1, 31],
  );
  // ANUAL: mesmo dia no ano seguinte; 29/02/2028 + 12 → 28/02/2029.
  assert.deepEqual(
    ymd(fimDaVigencia(new Date(2026, 7, 17), "ANUAL")),
    [2027, 8, 17],
  );
  assert.deepEqual(
    ymd(fimDaVigencia(new Date(2028, 1, 29), "ANUAL")),
    [2029, 2, 28],
  );
  // Não muta a data de entrada.
  const inicio = new Date(2026, 0, 31);
  fimDaVigencia(inicio, "ANUAL");
  assert.deepEqual(ymd(inicio), [2026, 1, 31]);
});
