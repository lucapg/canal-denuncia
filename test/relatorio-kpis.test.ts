// KPIs do relatório de conformidade do painel (src/lib/painel-relatorio/):
// contagens por status/categoria/unidade, % anônimas, tempo médio de 1ª
// resposta e tempo médio até conclusão (parsing do `detail` de
// STATUS_CHANGED), rótulos e atores da trilha. Dados sintéticos, datas fixas
// — teste de caracterização escrito ANTES de mover a lógica de
// src/app/admin/relatorio/page.tsx: os números da página não mudam.
//
// Rodar: node --import tsx --test test/relatorio-kpis.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import {
  contarPorStatus,
  contarPorCategoria,
  contarPorUnidade,
  percentual,
  tempoMedioPrimeiraResposta,
  tempoMedioConclusao,
  resumoExecutivo,
  type DenunciaDoRelatorio,
  type EventoDaTrilha,
} from "../src/lib/painel-relatorio/kpis";
import {
  ACTION_LABELS,
  actionLabel,
  resolveActor,
  montarLinhasDaTrilha,
} from "../src/lib/painel-relatorio/trilha";

const T0 = new Date("2026-08-01T12:00:00.000Z");
const h = (n: number) => new Date(T0.getTime() + n * 3_600_000);

let seq = 0;
function denuncia(
  o: Partial<DenunciaDoRelatorio> & { protocol: string },
): DenunciaDoRelatorio {
  seq += 1;
  return {
    id: o.id ?? `r${seq}`,
    protocol: o.protocol,
    category: o.category ?? "OUTROS",
    status: o.status ?? "RECEBIDA",
    channelId: o.channelId === undefined ? "ch1" : o.channelId,
    isAnonymous: o.isAnonymous ?? true,
    createdAt: o.createdAt ?? T0,
    messages: o.messages ?? [],
  };
}

function statusChanged(
  protocol: string | null,
  detail: string | null,
  createdAt: Date,
  action = "STATUS_CHANGED",
): EventoDaTrilha {
  return {
    action,
    detail,
    createdAt,
    report: protocol ? { protocol } : null,
  };
}

const CANAIS = [
  { id: "ch1", name: "Principal" },
  { id: "ch2", name: "Filial" },
];

test("contarPorStatus: todos os status na ordem de STATUSES, com zeros", () => {
  const rs = [
    denuncia({ protocol: "A", status: "RECEBIDA" }),
    denuncia({ protocol: "B", status: "CONCLUIDA" }),
    denuncia({ protocol: "C", status: "CONCLUIDA" }),
  ];
  assert.deepEqual(contarPorStatus(rs), [
    { label: "Recebida", value: "RECEBIDA", count: 1 },
    { label: "Em análise", value: "EM_ANALISE", count: 0 },
    { label: "Em investigação", value: "EM_INVESTIGACAO", count: 0 },
    { label: "Concluída", value: "CONCLUIDA", count: 2 },
    { label: "Arquivada", value: "ARQUIVADA", count: 0 },
  ]);
  assert.deepEqual(
    contarPorStatus([]).map((s) => s.count),
    [0, 0, 0, 0, 0],
  );
});

test("contarPorCategoria: só categorias com denúncia, na ordem de CATEGORIES", () => {
  const rs = [
    denuncia({ protocol: "A", category: "FRAUDE" }),
    denuncia({ protocol: "B", category: "ASSEDIO_MORAL" }),
    denuncia({ protocol: "C", category: "FRAUDE" }),
  ];
  assert.deepEqual(contarPorCategoria(rs), [
    { label: "Assédio moral", value: "ASSEDIO_MORAL", count: 1 },
    { label: "Fraude", value: "FRAUDE", count: 2 },
  ]);
  assert.deepEqual(contarPorCategoria([]), []);
});

test("contarPorUnidade: por canal; sem channelId conta na unidade principal (a primeira)", () => {
  const rs = [
    denuncia({ protocol: "A", channelId: "ch1" }),
    denuncia({ protocol: "B", channelId: "ch2" }),
    denuncia({ protocol: "C", channelId: null }),
    denuncia({ protocol: "D", channelId: "ch-inexistente" }),
  ];
  assert.deepEqual(contarPorUnidade(rs, CANAIS), [
    { id: "ch1", label: "Principal", count: 2 },
    { id: "ch2", label: "Filial", count: 1 },
  ]);
  assert.deepEqual(contarPorUnidade(rs, []), []);
});

test("percentual: arredondado; total zero devolve 0", () => {
  assert.equal(percentual(29, 34), 85);
  assert.equal(percentual(5, 34), 15);
  assert.equal(percentual(1, 3), 33);
  assert.equal(percentual(2, 3), 67);
  assert.equal(percentual(0, 0), 0);
  assert.equal(percentual(3, 0), 0);
});

test("tempoMedioPrimeiraResposta: média createdAt → 1ª mensagem ADMIN; ignora sem mensagem e negativas", () => {
  const rs = [
    denuncia({
      protocol: "A",
      createdAt: h(0),
      messages: [{ createdAt: h(2) }],
    }),
    denuncia({
      protocol: "B",
      createdAt: h(0),
      messages: [{ createdAt: h(4) }],
    }),
    denuncia({ protocol: "C", createdAt: h(0), messages: [] }),
    // resposta "antes" da criação (relógio) — descartada, não zera a média
    denuncia({
      protocol: "D",
      createdAt: h(5),
      messages: [{ createdAt: h(4) }],
    }),
  ];
  assert.equal(tempoMedioPrimeiraResposta(rs), 3 * 3_600_000);
});

test("tempoMedioPrimeiraResposta: sem nenhuma mensagem → null", () => {
  assert.equal(tempoMedioPrimeiraResposta([]), null);
  assert.equal(
    tempoMedioPrimeiraResposta([denuncia({ protocol: "A", messages: [] })]),
    null,
  );
});

test("tempoMedioConclusao: 1º STATUS_CHANGED cujo detail termina em 'Concluída', por protocolo", () => {
  const rs = [
    denuncia({ protocol: "A", createdAt: h(0) }),
    denuncia({ protocol: "B", createdAt: h(0) }),
    denuncia({ protocol: "C", createdAt: h(0) }),
  ];
  const audits = [
    statusChanged("A", "Recebida → Em análise", h(1)),
    statusChanged("A", "Em análise → Concluída", h(10)),
    // reabertura e nova conclusão: só a PRIMEIRA conta
    statusChanged("A", "Concluída → Em investigação", h(20)),
    statusChanged("A", "Em investigação → Concluída", h(50)),
    statusChanged("B", "Recebida → Concluída  ", h(30)), // trim
    // C nunca concluída (arquivada) — fora da média
    statusChanged("C", "Recebida → Arquivada", h(2)),
  ];
  assert.equal(tempoMedioConclusao(rs, audits), 20 * 3_600_000);
});

test("tempoMedioConclusao: rótulo não reconhecido, outra ação, sem protocolo ou sem detail não contam", () => {
  const rs = [denuncia({ protocol: "A", createdAt: h(0) })];
  assert.equal(
    tempoMedioConclusao(rs, [
      statusChanged("A", "Recebida → Finalizada", h(3)),
      statusChanged("A", "Recebida → CONCLUIDA", h(3)),
      statusChanged("A", "Concluída → Recebida", h(3)),
      statusChanged("A", "Recebida → Concluída", h(3), "NOTE_ADDED"),
      statusChanged(null, "Recebida → Concluída", h(3)),
      statusChanged("A", null, h(3)),
      // protocolo que não está entre as denúncias visíveis (triagem)
      statusChanged("ZZZ", "Recebida → Concluída", h(3)),
    ]),
    null,
  );
});

test("tempoMedioConclusao: conclusão anterior à criação é descartada; sem eventos → null", () => {
  const rs = [denuncia({ protocol: "A", createdAt: h(10) })];
  assert.equal(
    tempoMedioConclusao(rs, [statusChanged("A", "Recebida → Concluída", h(1))]),
    null,
  );
  assert.equal(tempoMedioConclusao(rs, []), null);
  assert.equal(tempoMedioConclusao([], []), null);
});

test("resumoExecutivo: agrega total, anônimas/identificadas, %, médias e período", () => {
  const rs = [
    denuncia({
      protocol: "A",
      isAnonymous: true,
      createdAt: h(0),
      messages: [{ createdAt: h(1) }],
    }),
    denuncia({ protocol: "B", isAnonymous: false, createdAt: h(5) }),
    denuncia({ protocol: "C", isAnonymous: true, createdAt: h(9) }),
  ];
  const r = resumoExecutivo(rs, [
    statusChanged("B", "Recebida → Concluída", h(15)),
  ]);
  assert.equal(r.total, 3);
  assert.equal(r.anonimas, 2);
  assert.equal(r.identificadas, 1);
  assert.equal(r.pctAnonimas, 67);
  assert.equal(r.pctIdentificadas, 33);
  assert.equal(r.tempoMedioPrimeiraResposta, 3_600_000);
  assert.equal(r.tempoMedioConclusao, 10 * 3_600_000);
  assert.equal(r.inicioPeriodo?.getTime(), h(0).getTime());
  assert.equal(r.porStatus.length, 5);
  assert.deepEqual(r.porCategoria, [
    { label: "Outros", value: "OUTROS", count: 3 },
  ]);
});

test("resumoExecutivo: sem denúncias — zeros, médias null e sem período", () => {
  const r = resumoExecutivo([], []);
  assert.equal(r.total, 0);
  assert.equal(r.pctAnonimas, 0);
  assert.equal(r.pctIdentificadas, 0);
  assert.equal(r.tempoMedioPrimeiraResposta, null);
  assert.equal(r.tempoMedioConclusao, null);
  assert.equal(r.inicioPeriodo, null);
  assert.deepEqual(r.porCategoria, []);
});

test("trilha: rótulos das ações (código desconhecido volta como está)", () => {
  assert.equal(actionLabel("STATUS_CHANGED"), "Status alterado");
  assert.equal(actionLabel("REPORT_CREATED"), "Denúncia registrada");
  assert.equal(
    actionLabel("RELATORIO_FISCALIZACAO_EMITIDO"),
    "Relatório de verificação emitido pela plataforma",
  );
  assert.equal(actionLabel("UNIDADE_EDITADA"), "Unidade alterada");
  assert.equal(actionLabel("UNIDADE_EXCLUIDA"), "Unidade excluída");
  assert.equal(actionLabel("ACAO_NOVA"), "ACAO_NOVA");
  assert.equal(Object.keys(ACTION_LABELS).length, 29);
});

test("trilha: resolveActor usa o nome ATUAL do admin; senão actorLabel; senão actorType", () => {
  const nomes = new Map([["a1", "Ana"]]);
  assert.equal(
    resolveActor(
      { actorType: "ADMIN", actorId: "a1", actorLabel: "Nome antigo" },
      nomes,
    ),
    "Ana",
  );
  assert.equal(
    resolveActor(
      { actorType: "ADMIN", actorId: "a2", actorLabel: "Excluído" },
      nomes,
    ),
    "Excluído",
  );
  assert.equal(
    resolveActor(
      { actorType: "REPORTER", actorId: null, actorLabel: null },
      nomes,
    ),
    "REPORTER",
  );
  assert.equal(
    resolveActor(
      { actorType: "SYSTEM", actorId: null, actorLabel: "Sistema" },
      nomes,
    ),
    "Sistema",
  );
});

test("trilha: montarLinhasDaTrilha formata, resolve e inverte para o mais recente primeiro", () => {
  const nomes = new Map([["a1", "Ana"]]);
  const linhas = montarLinhasDaTrilha(
    [
      {
        id: "e1",
        actorType: "REPORTER",
        actorId: null,
        actorLabel: null,
        action: "REPORT_CREATED",
        detail: null,
        createdAt: new Date("2026-08-01T12:00:00.000Z"),
        report: { protocol: "P-1" },
      },
      {
        id: "e2",
        actorType: "ADMIN",
        actorId: "a1",
        actorLabel: "Ana Antiga",
        action: "STATUS_CHANGED",
        detail: "Recebida → Concluída",
        createdAt: new Date("2026-08-02T03:30:00.000Z"),
        report: null,
      },
    ],
    nomes,
  );
  assert.deepEqual(linhas, [
    {
      id: "e2",
      when: "02/08/2026, 00:30:00", // fuso de Brasília
      actor: "Ana",
      action: "STATUS_CHANGED",
      label: "Status alterado",
      protocol: null,
      detail: "Recebida → Concluída",
    },
    {
      id: "e1",
      when: "01/08/2026, 09:00:00",
      actor: "REPORTER",
      action: "REPORT_CREATED",
      label: "Denúncia registrada",
      protocol: "P-1",
      detail: "",
    },
  ]);
});
