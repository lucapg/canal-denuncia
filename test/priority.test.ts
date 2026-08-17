// Prioridade e alerta de prazo (src/lib/priority.ts): rótulos/badges da
// prioridade e a régua do slaFlag (1ª resposta em 3 dias, conclusão em 30),
// só para casos abertos (OPEN_STATUSES de constants.ts).
//
// Rodar: node --import tsx --test test/priority.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import {
  PRIORITIES,
  FIRST_RESPONSE_DAYS,
  RESOLUTION_DAYS,
  priorityLabel,
  priorityBadgeClass,
  slaFlag,
} from "../src/lib/caso/priority";
import { OPEN_STATUSES, STATUS_VALUES } from "../src/lib/constants";

const DAY = 24 * 60 * 60 * 1000;
// slaFlag usa Date.now(): criamos o caso "há N dias" com uma folga de 1 s
// para o floor não oscilar com o tempo de execução do teste.
const haDias = (n: number) => new Date(Date.now() - n * DAY - 1000);

test("PRIORITIES e rótulos: ALTA/MEDIA/BAIXA; valor desconhecido volta como veio; nulo → null", () => {
  assert.deepEqual(
    PRIORITIES.map((p) => [p.value, p.label]),
    [
      ["ALTA", "Alta"],
      ["MEDIA", "Média"],
      ["BAIXA", "Baixa"],
    ],
  );
  assert.equal(priorityLabel("ALTA"), "Alta");
  assert.equal(priorityLabel("MEDIA"), "Média");
  assert.equal(priorityLabel("BAIXA"), "Baixa");
  assert.equal(priorityLabel("URGENTE"), "URGENTE");
  assert.equal(priorityLabel(null), null);
  assert.equal(priorityLabel(undefined), null);
  assert.equal(priorityLabel(""), null);
});

test("priorityBadgeClass: classe por prioridade; vazio para nulo/desconhecido", () => {
  assert.equal(priorityBadgeClass("ALTA"), "badge-prio-alta");
  assert.equal(priorityBadgeClass("MEDIA"), "badge-prio-media");
  assert.equal(priorityBadgeClass("BAIXA"), "badge-prio-baixa");
  assert.equal(priorityBadgeClass(null), "");
  assert.equal(priorityBadgeClass(undefined), "");
  assert.equal(priorityBadgeClass("X"), "");
});

test("OPEN_STATUSES: RECEBIDA, EM_ANALISE e EM_INVESTIGACAO; todos existem em STATUS_VALUES", () => {
  assert.deepEqual([...OPEN_STATUSES].sort(), [
    "EM_ANALISE",
    "EM_INVESTIGACAO",
    "RECEBIDA",
  ]);
  for (const s of OPEN_STATUSES)
    assert.ok(STATUS_VALUES.includes(s as never), s);
  assert.equal(OPEN_STATUSES.has("CONCLUIDA"), false);
  assert.equal(OPEN_STATUSES.has("ARQUIVADA"), false);
});

test("slaFlag: caso fechado (CONCLUIDA/ARQUIVADA) nunca alerta, por mais antigo que seja", () => {
  for (const status of ["CONCLUIDA", "ARQUIVADA"]) {
    assert.equal(
      slaFlag({ status, createdAt: haDias(90), hasAdminReply: false }),
      null,
    );
  }
});

test("slaFlag: RECEBIDA sem resposta — nada no dia 0, 'Aguardando 1ª resposta' de 1 a 2 dias, 'Sem resposta há N dias' a partir de 3", () => {
  assert.equal(FIRST_RESPONSE_DAYS, 3);
  assert.equal(
    slaFlag({ status: "RECEBIDA", createdAt: haDias(0), hasAdminReply: false }),
    null,
  );
  assert.deepEqual(
    slaFlag({ status: "RECEBIDA", createdAt: haDias(1), hasAdminReply: false }),
    {
      level: "warn",
      label: "Aguardando 1ª resposta",
    },
  );
  assert.deepEqual(
    slaFlag({ status: "RECEBIDA", createdAt: haDias(2), hasAdminReply: false }),
    {
      level: "warn",
      label: "Aguardando 1ª resposta",
    },
  );
  assert.deepEqual(
    slaFlag({ status: "RECEBIDA", createdAt: haDias(3), hasAdminReply: false }),
    {
      level: "danger",
      label: "Sem resposta há 3 dias",
    },
  );
  // Depois de 30 dias a falta de resposta continua sendo o alerta mostrado
  // (a checagem de 1ª resposta vem antes da de conclusão).
  assert.deepEqual(
    slaFlag({
      status: "RECEBIDA",
      createdAt: haDias(31),
      hasAdminReply: false,
    }),
    {
      level: "danger",
      label: "Sem resposta há 31 dias",
    },
  );
});

test("slaFlag: com resposta do comitê (ou status já movido) vale só o limite de conclusão de 30 dias", () => {
  assert.equal(RESOLUTION_DAYS, 30);
  // RECEBIDA com resposta: nada até 29 dias, alerta em 30.
  assert.equal(
    slaFlag({ status: "RECEBIDA", createdAt: haDias(5), hasAdminReply: true }),
    null,
  );
  assert.equal(
    slaFlag({ status: "RECEBIDA", createdAt: haDias(29), hasAdminReply: true }),
    null,
  );
  assert.deepEqual(
    slaFlag({ status: "RECEBIDA", createdAt: haDias(30), hasAdminReply: true }),
    {
      level: "danger",
      label: "Aberta há 30 dias — concluir",
    },
  );
  // Status movido (EM_ANALISE / EM_INVESTIGACAO) sem resposta: idem.
  for (const status of ["EM_ANALISE", "EM_INVESTIGACAO"]) {
    assert.equal(
      slaFlag({ status, createdAt: haDias(10), hasAdminReply: false }),
      null,
      status,
    );
    assert.deepEqual(
      slaFlag({ status, createdAt: haDias(45), hasAdminReply: false }),
      { level: "danger", label: "Aberta há 45 dias — concluir" },
      status,
    );
  }
});

test("slaFlag: aceita createdAt como Date e conta dias inteiros (floor)", () => {
  // 2,9 dias → 2 dias inteiros → ainda "Aguardando".
  const quaseTres = new Date(Date.now() - 2.9 * DAY);
  assert.deepEqual(
    slaFlag({ status: "RECEBIDA", createdAt: quaseTres, hasAdminReply: false }),
    {
      level: "warn",
      label: "Aguardando 1ª resposta",
    },
  );
});
