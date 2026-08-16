// T3 — guarda de runtime do relatório à fiscalização: assertSomenteMetadados
// aceita um snapshot válido e lança ErroConteudoNaoPermitido ao injetar
// texto livre em qualquer profundidade, chave desconhecida ou enum fora do
// vocabulário.
//
// Rodar: node --import tsx --test test/relatorio-fiscalizacao-guarda.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import {
  assertSomenteMetadados,
  ErroConteudoNaoPermitido,
} from "../src/lib/relatorio-fiscalizacao/guarda";
import type { Snapshot } from "../src/lib/relatorio-fiscalizacao/selecao";

function snapshotValido(): Snapshot {
  return {
    versao: 1,
    geradoEm: "2026-08-16T12:00:00.000Z",
    periodo: { inicio: "2026-01-01", fim: "2026-08-16" },
    empresa: {
      situacaoConta: "ACTIVE",
      termosVersao: "v9",
      termosAceitosEm: "2026-08-10T10:00:00.000Z",
      criadaEm: "2026-01-05T10:00:00.000Z",
      avaliadores: 2,
    },
    canais: [{ slug: "acme-matriz", criadoEm: "2026-01-05T10:00:00.000Z" }],
    casos: [
      {
        codigo: "A1B2-C3D4-EF",
        categoria: "ASSEDIO_MORAL",
        statusAtual: "CONCLUIDA",
        unidade: "acme-matriz",
        anonimo: true,
        aberturaDia: "2026-02-01",
        primeiraRespostaHoras: 5,
        encerramentoDia: "2026-02-20",
        encerramentoDias: 19,
        encerradoComo: "CONCLUIDA",
        abertoNoFimDoPeriodo: false,
        mensagensDenunciante: 2,
        mensagensEquipe: 3,
        anexos: 1,
        transicoesDeStatus: 3,
      },
    ],
    totais: {
      casos: 1,
      anonimos: 1,
      identificados: 0,
      porStatus: { RECEBIDA: 0, EM_ANALISE: 0, EM_INVESTIGACAO: 0, CONCLUIDA: 1, ARQUIVADA: 0 },
      porCategoria: {
        ASSEDIO_SEXUAL: 0,
        ASSEDIO_MORAL: 1,
        CORRUPCAO: 0,
        FRAUDE: 0,
        DISCRIMINACAO: 0,
        RISCOS_PSICOSSOCIAIS: 0,
        SEGURANCA_TRABALHO: 0,
        OUTROS: 0,
      },
      porUnidade: { "acme-matriz": 1 },
      abertosNoFimDoPeriodo: 0,
      encerradosNoPeriodo: 1,
      comResposta: 1,
      respondidosEm7Dias: 1,
      primeiraResposta: { n: 1, mediaHoras: 5, medianaHoras: 5 },
      encerramento: { n: 1, mediaDias: 19, medianaDias: 19 },
    },
  };
}

function lanca(mutar: (s: Snapshot) => void, caminhoEsperado?: string) {
  const s = snapshotValido();
  mutar(s);
  assert.throws(
    () => assertSomenteMetadados(s),
    (e: unknown) => {
      assert.ok(e instanceof ErroConteudoNaoPermitido, `esperava ErroConteudoNaoPermitido, veio ${String(e)}`);
      assert.equal(e.codigo, "CONTEUDO_NAO_PERMITIDO");
      if (caminhoEsperado) assert.equal(e.caminho, caminhoEsperado);
      return true;
    },
  );
}

test("aceita um snapshot válido e o devolve", () => {
  const s = snapshotValido();
  assert.equal(assertSomenteMetadados(s), s);
});

test("aceita snapshot sem casos (empresa sem denúncias no período)", () => {
  const s = snapshotValido();
  s.casos = [];
  s.totais.casos = 0;
  s.totais.porUnidade = {};
  assert.equal(assertSomenteMetadados(s), s);
});

test("texto livre em campo novo no topo é recusado (chave desconhecida)", () => {
  lanca((s) => {
    (s as unknown as Record<string, unknown>).observacao = "relato SENTINELA";
  }, "observacao");
});

test("texto livre dentro de um caso é recusado, mesmo em chave conhecida", () => {
  // Chave conhecida que só admite número: string ali é texto livre.
  lanca((s) => {
    (s.casos[0] as unknown as Record<string, unknown>).anexos = "dois arquivos";
  }, "casos[0].anexos");
  // Chave conhecida com vocabulário: valor fora dele.
  lanca((s) => {
    (s.casos[0] as unknown as Record<string, unknown>).codigo = "ABCD-1234-XX-nome do denunciante";
  }, "casos[0].codigo");
});

test("string em profundidade (dentro de totais.primeiraResposta) é recusada", () => {
  lanca((s) => {
    (s.totais.primeiraResposta as unknown as Record<string, unknown>).mediaHoras = "5 horas";
  }, "totais.primeiraResposta.mediaHoras");
});

test("enum fora de CATEGORY_VALUES/STATUS_VALUES é recusado", () => {
  lanca((s) => {
    (s.casos[0] as unknown as Record<string, unknown>).categoria = "ASSEDIO_MORAL_GRAVE";
  }, "casos[0].categoria");
  lanca((s) => {
    (s.casos[0] as unknown as Record<string, unknown>).statusAtual = "Concluída";
  }, "casos[0].statusAtual");
  lanca((s) => {
    (s.totais.porStatus as unknown as Record<string, unknown>).PENDENTE = 1;
  }, "totais.porStatus.PENDENTE");
  lanca((s) => {
    (s.totais.porCategoria as unknown as Record<string, unknown>)["Assédio moral"] = 1;
  });
});

test("slug/unidade fora do padrão e datas malformadas são recusados", () => {
  lanca((s) => {
    s.canais[0].slug = "Matriz Curitiba (RH)";
  }, "canais[0].slug");
  lanca((s) => {
    (s.totais.porUnidade as Record<string, number>)["Unidade Sul"] = 1;
  });
  lanca((s) => {
    s.casos[0].aberturaDia = "01/02/2026 às 14h";
  }, "casos[0].aberturaDia");
  lanca((s) => {
    s.geradoEm = "ontem";
  }, "geradoEm");
});

test("protocolo real no lugar do código anonimizado é recusado", () => {
  lanca((s) => {
    s.casos[0].codigo = "ABCD-EFGH-JKLM";
  }, "casos[0].codigo");
});

test("valores não serializáveis (função, Date, NaN, objeto de classe) são recusados", () => {
  lanca((s) => {
    (s as unknown as Record<string, unknown>).periodo = new Date();
  });
  lanca((s) => {
    (s.totais as unknown as Record<string, unknown>).casos = Number.NaN;
  }, "totais.casos");
  lanca((s) => {
    (s.casos[0] as unknown as Record<string, unknown>).anexos = () => 1;
  });
});

test("entrada que não é objeto é recusada", () => {
  for (const x of [null, "texto", 1, [], undefined]) {
    assert.throws(() => assertSomenteMetadados(x), ErroConteudoNaoPermitido);
  }
});
