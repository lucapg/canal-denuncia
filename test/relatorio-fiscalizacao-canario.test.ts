// T1 — canário fim a fim do relatório à fiscalização (camada 4 do bloqueio
// estrutural — docs/relatorio-fiscalizacao-plano.md §3/§5).
//
// Semeia num SQLite descartável uma empresa (termo v9) com casos cujos campos
// sensíveis carregam SENTINELAS únicas (relato, local, testemunhas,
// evidências, identidade, mensagens, notas, nome de anexo, data do incidente,
// nomes/e-mails de avaliadores, nome do canal), inclusive um caso em
// stand-by (todos os avaliadores bloqueados pela triagem) e transições de
// status na trilha. Depois afirma que NENHUMA sentinela — nem o protocolo
// real — aparece no snapshot, no documento, no CSV nem no PDF (com os
// streams FlateDecode inflados), e que contagens/tempos batem.
//
// Rodar: node --import tsx --test test/relatorio-fiscalizacao-canario.test.ts

import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-relatorio-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
process.env.APP_ENCRYPTION_KEY = "0123456789abcdef".repeat(4);

type Prisma = typeof import("../src/lib/db").prisma;
type Mod = typeof import("../src/lib/relatorio-fiscalizacao");
type Cripto = typeof import("../src/lib/caso/crypto");
type Datas = typeof import("../src/lib/relatorio-fiscalizacao/datas");
type SnapshotMod = typeof import("../src/lib/relatorio-fiscalizacao/snapshot");
type Anon = typeof import("../src/lib/relatorio-fiscalizacao/anonimizacao");
let prisma: Prisma;
let mod: Mod;
let cripto: Cripto;
let datas: Datas;
let snapshotMod: SnapshotMod;
let anon: Anon;

// Sentinelas: cada uma única e improvável de surgir por acaso.
const S = {
  descricao: "SENTINELA-DESCRICAO-7f3a9",
  local: "SENTINELA-LOCAL-2b8c1",
  testemunhas: "SENTINELA-TESTEMUNHA-9d4e2",
  evidencias: "SENTINELA-EVIDENCIA-5a1f7",
  identidade: "SENTINELA-IDENTIDADE-3c6b8",
  msgDenunciante: "SENTINELA-MSG-DENUNCIANTE-8e2d4",
  msgEquipe: "SENTINELA-MSG-EQUIPE-1f9a6",
  nota: "SENTINELA-NOTA-INTERNA-4b7c3",
  anexo: "SENTINELA-ANEXO-6d2e9.pdf",
  incidente: "SENTINELA-DATA-INCIDENTE-0a5f1",
  adminNome: "Sentinela Avaliadora Primeira",
  adminEmail: "sentinela.primeira@example.test",
  admin2Nome: "Sentinela Avaliador Segundo",
  canalNome: "SENTINELA-NOME-CANAL-9c1a2",
  screeningInfo: "SENTINELA-SCREENING-INFO-7e3d5",
  restricaoDetail: "SENTINELA-DETAIL-RESTRICAO-2a4b6",
};
const SENTINELAS = Object.values(S);

const AGORA = new Date("2026-08-16T15:00:00.000Z");
const PERIODO = { inicioDia: "2026-01-01", fimDia: "2026-08-16" };

let empresaId: string;
let empresaSemTermoId: string;
let outraEmpresaId: string;
const protocolos: Record<string, string> = {};

async function semear() {
  const enc = cripto.encrypt;
  const empresa = await prisma.company.create({
    data: {
      name: "Empresa Canário Ltda",
      slug: "empresa-canario",
      cnpj: "12.345.678/0001-90",
      status: "ACTIVE",
      termsVersion: "v9",
      termsAcceptedAt: new Date("2026-08-12T10:00:00.000Z"),
      createdAt: new Date("2026-01-10T12:00:00.000Z"),
    },
  });
  empresaId = empresa.id;
  const canal1 = await prisma.channel.create({
    data: {
      companyId: empresa.id,
      slug: "empresa-canario",
      name: S.canalNome,
      createdAt: new Date("2026-01-10T12:00:00.000Z"),
    },
  });
  const canal2 = await prisma.channel.create({
    data: {
      companyId: empresa.id,
      slug: "empresa-canario-filial",
      name: "Filial " + S.canalNome,
      createdAt: new Date("2026-02-01T12:00:00.000Z"),
    },
  });
  const admin1 = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: S.adminEmail,
      name: S.adminNome,
      passwordHash: "x",
      sector: "Recursos Humanos",
    },
  });
  const admin2 = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: "segundo@example.test",
      name: S.admin2Nome,
      passwordHash: "x",
      sector: "Jurídico",
    },
  });

  async function caso(o: {
    chave: string;
    protocol: string;
    channelId: string;
    category: string;
    status: string;
    createdAt: string;
    anonimo?: boolean;
    blocked?: string[];
  }) {
    const r = await prisma.report.create({
      data: {
        companyId: empresa.id,
        channelId: o.channelId,
        protocol: o.protocol,
        accessPasswordHash: "hash",
        category: o.category,
        status: o.status,
        descriptionEnc: enc(`${S.descricao} ${o.chave}`),
        locationEnc: enc(S.local),
        witnessesEnc: enc(S.testemunhas),
        evidenceEnc: enc(S.evidencias),
        identityEnc: o.anonimo === false ? enc(S.identidade) : null,
        isAnonymous: o.anonimo !== false,
        incidentDate: S.incidente,
        reporterRelation: "colaborador",
        screeningBlockedIds: o.blocked ? JSON.stringify(o.blocked) : null,
        screeningInfoEnc: enc(S.screeningInfo),
        createdAt: new Date(o.createdAt),
      },
    });
    protocolos[o.chave] = o.protocol;
    await prisma.auditLog.create({
      data: {
        companyId: empresa.id,
        reportId: r.id,
        actorType: "REPORTER",
        actorLabel: "Denunciante",
        action: "REPORT_CREATED",
        detail: `Categoria: ${o.category}`,
        createdAt: new Date(o.createdAt),
      },
    });
    return r;
  }
  const msg = (
    reportId: string,
    sender: "REPORTER" | "ADMIN",
    em: string,
    authorId?: string,
  ) =>
    prisma.message.create({
      data: {
        reportId,
        sender,
        authorId: authorId ?? null,
        bodyEnc: enc(sender === "ADMIN" ? S.msgEquipe : S.msgDenunciante),
        createdAt: new Date(em),
      },
    });
  const transicao = (reportId: string, de: string, para: string, em: string) =>
    prisma.auditLog.create({
      data: {
        companyId: empresa.id,
        reportId,
        actorType: "ADMIN",
        actorId: admin1.id,
        actorLabel: S.adminNome,
        action: "STATUS_CHANGED",
        detail: `${de} → ${para}`,
        createdAt: new Date(em),
      },
    });

  // c1: concluída em 19 dias, 1ª resposta em 5 h, anexo e nota com sentinela.
  const c1 = await caso({
    chave: "c1",
    protocol: "AAAA-BBBB-CCCC",
    channelId: canal1.id,
    category: "ASSEDIO_MORAL",
    status: "CONCLUIDA",
    createdAt: "2026-03-02T13:00:00.000Z",
  });
  await msg(c1.id, "ADMIN", "2026-03-02T18:00:00.000Z", admin1.id);
  await msg(c1.id, "REPORTER", "2026-03-03T09:00:00.000Z");
  await msg(c1.id, "ADMIN", "2026-03-04T09:00:00.000Z", admin1.id);
  await transicao(c1.id, "Recebida", "Em análise", "2026-03-03T10:00:00.000Z");
  await transicao(c1.id, "Em análise", "Concluída", "2026-03-21T13:00:00.000Z");
  await prisma.internalNote.create({
    data: { reportId: c1.id, authorId: admin1.id, bodyEnc: enc(S.nota) },
  });
  await prisma.attachment.create({
    data: {
      reportId: c1.id,
      filename: S.anexo,
      mime: "application/pdf",
      size: 12345,
      createdAt: new Date("2026-03-02T13:00:00.000Z"),
      expiresAt: new Date("2027-03-02T13:00:00.000Z"),
    },
  });
  await prisma.auditLog.create({
    data: {
      companyId: empresa.id,
      reportId: c1.id,
      actorType: "ADMIN",
      actorId: admin1.id,
      actorLabel: S.adminNome,
      action: "RESTRICAO_MANUAL",
      detail: S.restricaoDetail,
      createdAt: new Date("2026-03-05T10:00:00.000Z"),
    },
  });

  // c2: identificado, sem resposta da equipe, em análise.
  const c2 = await caso({
    chave: "c2",
    protocol: "DDDD-EEEE-FFFF",
    channelId: canal1.id,
    category: "FRAUDE",
    status: "EM_ANALISE",
    createdAt: "2026-04-10T12:00:00.000Z",
    anonimo: false,
  });
  await transicao(c2.id, "Recebida", "Em análise", "2026-04-11T12:00:00.000Z");
  await msg(c2.id, "REPORTER", "2026-04-12T12:00:00.000Z");

  // c3: STAND-BY — todos os avaliadores bloqueados pela triagem. Tem de
  // entrar no relatório (100% dos casos).
  await caso({
    chave: "c3",
    protocol: "GGGG-HHHH-JJJJ",
    channelId: canal1.id,
    category: "DISCRIMINACAO",
    status: "RECEBIDA",
    createdAt: "2026-05-05T12:00:00.000Z",
    blocked: [admin1.id, admin2.id],
  });

  // c4: 1ª resposta só após 10 dias (fora dos 7), arquivada.
  const c4 = await caso({
    chave: "c4",
    protocol: "KKKK-LLLL-MMMM",
    channelId: canal1.id,
    category: "CORRUPCAO",
    status: "ARQUIVADA",
    createdAt: "2026-05-20T12:00:00.000Z",
  });
  await msg(c4.id, "ADMIN", "2026-05-30T12:00:00.000Z", admin2.id);
  await transicao(c4.id, "Recebida", "Arquivada", "2026-06-01T12:00:00.000Z");

  // c5: FORA do período (2025) — não pode aparecer.
  await caso({
    chave: "c5",
    protocol: "NNNN-PPPP-QQQQ",
    channelId: canal1.id,
    category: "OUTROS",
    status: "RECEBIDA",
    createdAt: "2025-12-15T12:00:00.000Z",
  });

  // c6: filial, respondida em 1 h, em investigação.
  const c6 = await caso({
    chave: "c6",
    protocol: "RRRR-SSSS-TTTT",
    channelId: canal2.id,
    category: "SEGURANCA_TRABALHO",
    status: "EM_INVESTIGACAO",
    createdAt: "2026-06-30T12:00:00.000Z",
  });
  await msg(c6.id, "ADMIN", "2026-06-30T13:00:00.000Z", admin1.id);
  await transicao(
    c6.id,
    "Recebida",
    "Em investigação",
    "2026-07-01T12:00:00.000Z",
  );

  // Outra empresa (v9) com um caso no mesmo período — isolamento por empresa.
  const outra = await prisma.company.create({
    data: {
      name: "Outra Empresa SA",
      slug: "outra-empresa",
      cnpj: "98.765.432/0001-10",
      termsVersion: "v9",
      termsAcceptedAt: AGORA,
    },
  });
  outraEmpresaId = outra.id;
  await prisma.channel.create({
    data: { companyId: outra.id, slug: "outra-empresa", name: "Principal" },
  });
  await prisma.report.create({
    data: {
      companyId: outra.id,
      protocol: "UUUU-VVVV-WWWW",
      accessPasswordHash: "hash",
      category: "OUTROS",
      status: "RECEBIDA",
      descriptionEnc: enc("outra empresa"),
      createdAt: new Date("2026-04-01T12:00:00.000Z"),
    },
  });

  // Empresa sem versão do Termo registrada: a emissão tem de ser recusada
  // (a cláusula 8 está no Termo desde a v1, mas ninguém aceitou nada aqui).
  const semTermo = await prisma.company.create({
    data: {
      name: "Empresa Antiga ME",
      slug: "empresa-antiga",
      cnpj: "11.111.111/0001-11",
      termsVersion: null,
      termsAcceptedAt: null,
    },
  });
  empresaSemTermoId = semTermo.id;
}

before(async () => {
  execFileSync(
    "npx",
    ["prisma", "db", "push", "--skip-generate", "--accept-data-loss"],
    {
      cwd: path.join(__dirname, ".."),
      env: { ...process.env, CHECKPOINT_DISABLE: "1" },
      stdio: "ignore",
    },
  );
  ({ prisma } = await import("../src/lib/db"));
  mod = await import("../src/lib/relatorio-fiscalizacao");
  cripto = await import("../src/lib/caso/crypto");
  datas = await import("../src/lib/relatorio-fiscalizacao/datas");
  snapshotMod = await import("../src/lib/relatorio-fiscalizacao/snapshot");
  anon = await import("../src/lib/relatorio-fiscalizacao/anonimizacao");
  await semear();
});

after(async () => {
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

function semSentinelas(texto: string, onde: string) {
  for (const s of SENTINELAS) {
    assert.ok(!texto.includes(s), `${onde} contém a sentinela "${s}"`);
  }
  for (const [chave, p] of Object.entries(protocolos)) {
    assert.ok(
      !texto.includes(p),
      `${onde} contém o protocolo real de ${chave} (${p})`,
    );
  }
}

// ---------------------------------------------------------------- snapshot

test("snapshot: 100% dos casos do período (inclusive stand-by), sem sentinelas nem protocolo real", async () => {
  const periodo = datas.periodoDeDias(PERIODO.inicioDia, PERIODO.fimDia, AGORA);
  const snap = await snapshotMod.montarSnapshot(empresaId, periodo, AGORA);
  const json = JSON.stringify(snap);
  semSentinelas(json, "snapshot");
  assert.ok(
    !json.includes("Empresa Canário"),
    "snapshot não leva o nome da empresa",
  );
  assert.ok(
    !json.includes("Recursos Humanos"),
    "snapshot não leva setor de avaliador",
  );

  // c1, c2, c3 (stand-by), c4, c6 — c5 está fora do período; a outra empresa não entra.
  assert.equal(snap.totais.casos, 5);
  assert.equal(snap.casos.length, 5);
  assert.deepEqual(
    snap.casos.map((c) => c.categoria),
    [
      "ASSEDIO_MORAL",
      "FRAUDE",
      "DISCRIMINACAO",
      "CORRUPCAO",
      "SEGURANCA_TRABALHO",
    ],
  );
  assert.equal(
    snap.totais.porCategoria.DISCRIMINACAO,
    1,
    "caso em stand-by conta",
  );
  assert.equal(
    snap.totais.porCategoria.OUTROS,
    0,
    "caso fora do período não conta",
  );
  assert.deepEqual(snap.totais.porStatus, {
    RECEBIDA: 1,
    EM_ANALISE: 1,
    EM_INVESTIGACAO: 1,
    CONCLUIDA: 1,
    ARQUIVADA: 1,
  });
  assert.deepEqual(snap.totais.porUnidade, {
    "empresa-canario": 4,
    "empresa-canario-filial": 1,
  });
  assert.equal(snap.totais.anonimos, 4);
  assert.equal(snap.totais.identificados, 1);
  assert.equal(snap.empresa.avaliadores, 2);
  assert.equal(snap.empresa.termosVersao, "v9");
  assert.equal(snap.empresa.situacaoConta, "ACTIVE");
  assert.deepEqual(
    snap.canais.map((c) => c.slug),
    ["empresa-canario", "empresa-canario-filial"],
  );
  assert.equal(snap.periodo.inicio, "2026-01-01");
  assert.equal(snap.periodo.fim, "2026-08-16");
});

test("snapshot: 1ª resposta, encerramento, contagens de mensagens/anexos e datas por dia", async () => {
  const periodo = datas.periodoDeDias(PERIODO.inicioDia, PERIODO.fimDia, AGORA);
  const snap = await snapshotMod.montarSnapshot(empresaId, periodo, AGORA);
  const [c1, c2, c3, c4, c6] = snap.casos;

  assert.equal(c1.aberturaDia, "2026-03-02");
  assert.equal(c1.primeiraRespostaHoras, 5);
  assert.equal(c1.encerradoComo, "CONCLUIDA");
  assert.equal(c1.encerramentoDia, "2026-03-21");
  assert.equal(c1.encerramentoDias, 19);
  assert.equal(c1.mensagensEquipe, 2);
  assert.equal(c1.mensagensDenunciante, 1);
  assert.equal(c1.anexos, 1);
  assert.equal(c1.transicoesDeStatus, 2);
  assert.equal(c1.abertoNoFimDoPeriodo, false);
  assert.match(c1.codigo, /^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{2}$/);
  // Nada de hora no snapshot por caso: só dias e inteiros.
  for (const [k, v] of Object.entries(c1)) {
    if (typeof v === "string")
      assert.ok(!/T\d{2}:\d{2}/.test(v), `${k} não deve ter hora`);
  }

  assert.equal(c2.anonimo, false);
  assert.equal(c2.primeiraRespostaHoras, null);
  assert.equal(c2.encerradoComo, null);
  assert.equal(c2.abertoNoFimDoPeriodo, true);
  assert.equal(c2.mensagensDenunciante, 1);

  assert.equal(c3.statusAtual, "RECEBIDA");
  assert.equal(c3.transicoesDeStatus, 0);

  assert.equal(c4.primeiraRespostaHoras, 240);
  assert.equal(c4.encerradoComo, "ARQUIVADA");
  assert.equal(c4.encerramentoDias, 12);

  assert.equal(c6.unidade, "empresa-canario-filial");
  assert.equal(c6.primeiraRespostaHoras, 1);
  assert.equal(c6.statusAtual, "EM_INVESTIGACAO");

  assert.equal(snap.totais.comResposta, 3);
  assert.equal(snap.totais.respondidosEm7Dias, 2);
  assert.equal(snap.totais.abertosNoFimDoPeriodo, 3);
  assert.equal(snap.totais.encerradosNoPeriodo, 2);
  assert.equal(snap.totais.primeiraResposta.n, 3);
  assert.equal(snap.totais.primeiraResposta.medianaHoras, 5);
  assert.equal(snap.totais.primeiraResposta.mediaHoras, 82);
  assert.equal(snap.totais.encerramento.n, 2);
  assert.equal(snap.totais.encerramento.mediaDias, 15.5);
});

test("snapshot: período recorta por dia; período só com o stand-by continua a incluí-lo", async () => {
  const p = datas.periodoDeDias("2026-05-05", "2026-05-05", AGORA);
  const snap = await snapshotMod.montarSnapshot(empresaId, p, AGORA);
  assert.equal(snap.totais.casos, 1);
  assert.equal(snap.casos[0].categoria, "DISCRIMINACAO");
  // c4 (20/05) encerrado em 01/06: num período até 25/05 ele estava aberto.
  const p2 = datas.periodoDeDias("2026-05-01", "2026-05-25", AGORA);
  const snap2 = await snapshotMod.montarSnapshot(empresaId, p2, AGORA);
  assert.equal(snap2.totais.casos, 2);
  const c4 = snap2.casos.find((c) => c.categoria === "CORRUPCAO")!;
  assert.equal(c4.abertoNoFimDoPeriodo, true);
  assert.equal(
    c4.encerradoComo,
    "ARQUIVADA",
    "encerramento posterior ao período ainda é informado",
  );
  assert.equal(snap2.totais.encerradosNoPeriodo, 0);
});

test("snapshot: período vazio é válido (zero casos) e período inválido lança PERIODO_INVALIDO", async () => {
  const p = datas.periodoDeDias("2026-07-15", "2026-07-20", AGORA);
  const snap = await snapshotMod.montarSnapshot(empresaId, p, AGORA);
  assert.equal(snap.totais.casos, 0);
  assert.equal(snap.totais.primeiraResposta.mediaHoras, null);
  for (const [i, f] of [
    ["2026-13-01", "2026-08-01"],
    ["2026-02-30", "2026-08-01"],
    ["2026-08-10", "2026-08-01"],
    ["2026-01-01", "2026-08-17"], // amanhã em relação a AGORA
    ["01/01/2026", "2026-08-01"],
  ]) {
    assert.throws(
      () => datas.periodoDeDias(i, f, AGORA),
      (e: unknown) =>
        e instanceof mod.ErroRelatorio && e.codigo === "PERIODO_INVALIDO",
      `${i}..${f}`,
    );
  }
});

test("protocolo anonimizado: estável, independente da empresa, irreversível por forma", () => {
  const a = anon.protocoloAnonimizado("AAAA-BBBB-CCCC");
  assert.equal(
    a,
    anon.protocoloAnonimizado("aaaa-bbbb-cccc "),
    "normaliza caixa/espaço",
  );
  assert.match(a, /^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{2}$/);
  assert.notEqual(a, anon.protocoloAnonimizado("AAAA-BBBB-CCCD"));
  assert.ok(!a.includes("AAAA"));
  // Chave diferente => código diferente (depende da APP_ENCRYPTION_KEY).
  const chave = process.env.APP_ENCRYPTION_KEY;
  process.env.APP_ENCRYPTION_KEY = "fedcba9876543210".repeat(4);
  try {
    assert.notEqual(a, anon.protocoloAnonimizado("AAAA-BBBB-CCCC"));
  } finally {
    process.env.APP_ENCRYPTION_KEY = chave;
  }
  assert.equal(a, anon.protocoloAnonimizado("AAAA-BBBB-CCCC"));
});

// ---------------------------------------------------------- documento / csv

type DocMod = typeof import("../src/lib/relatorio-fiscalizacao/documento");
type CsvMod = typeof import("../src/lib/relatorio-fiscalizacao/csv");
type CanMod = typeof import("../src/lib/relatorio-fiscalizacao/canonico");

async function documentoDeTeste() {
  const docMod: DocMod =
    await import("../src/lib/relatorio-fiscalizacao/documento");
  const canMod: CanMod =
    await import("../src/lib/relatorio-fiscalizacao/canonico");
  const periodo = datas.periodoDeDias(PERIODO.inicioDia, PERIODO.fimDia, AGORA);
  const snap = await snapshotMod.montarSnapshot(empresaId, periodo, AGORA);
  const conteudoHash = canMod.sha256Hex(canMod.jsonCanonico(snap));
  const doc = docMod.montarDocumento(snap, {
    empresaNome: "Empresa Canário Ltda",
    empresaCnpj: "12.345.678/0001-90",
    codigo: "FS-ABCDE-FGHJK-LMNPQ-RSTUV",
    conteudoHash,
    emitidoEm: AGORA,
    solicitanteTipo: "ORGAO_FISCALIZADOR",
    solicitante: "AFT — SRTb/PR, ofício nº 123/2026",
    destinatario: "Auditor-Fiscal do Trabalho (SRTb/PR)",
    urlBase: "https://farolseguro.test/",
  });
  return { doc, snap, conteudoHash, docMod };
}

test("documento: sem sentinelas/protocolo real; traz cabeçalho rotulado, textos fixos, código e hash", async () => {
  const { doc, snap, conteudoHash, docMod } = await documentoDeTeste();
  const json = JSON.stringify(doc);
  semSentinelas(json, "documento");
  assert.equal(doc.titulo, "Relatório de verificação do canal de denúncias");
  assert.ok(
    json.includes("Empresa Canário Ltda"),
    "nome da empresa só no cabeçalho rotulado",
  );
  assert.ok(json.includes("12.345.678/0001-90"));
  assert.ok(json.includes("AFT — SRTb/PR, ofício nº 123/2026"));
  assert.ok(json.includes(conteudoHash));
  assert.ok(json.includes("FS-ABCDE-FGHJK-LMNPQ-RSTUV"));
  assert.equal(
    doc.urlVerificacao,
    "https://farolseguro.test/verificar/FS-ABCDE-FGHJK-LMNPQ-RSTUV",
  );
  assert.ok(
    json.includes("https://farolseguro.test/c/empresa-canario"),
    "URL do canal",
  );
  assert.ok(
    doc.secoes[0].paragrafos.some((p) => p.includes(docMod.BASE_LEGAL)),
    "base legal fixa na seção 1",
  );
  assert.ok(json.includes("cláusula 8"));
  assert.ok(json.includes("art. 7º"));
  assert.ok(json.includes("art. 11"));
  assert.ok(json.includes("Digital Logic Desenvolvimento de Software Ltda"));
  assert.ok(json.includes("68.375.028/0001-47"));
  const titulos = doc.secoes.map((s) => s.titulo);
  assert.ok(titulos.some((t) => t.includes("NÃO contém")));
  assert.ok(titulos.some((t) => t.includes("anonimização")));
  assert.ok(titulos.some((t) => t.includes("autenticidade")));
  // Todos os códigos anonimizados aparecem; nada de horas nas datas por caso.
  for (const c of snap.casos)
    assert.ok(json.includes(c.codigo), `código ${c.codigo} no documento`);
  const tabelaCasos = doc.secoes.find((s) => s.titulo.includes("Casos"))!
    .tabelas![0];
  assert.equal(tabelaCasos.linhas.length, 5);
  assert.deepEqual(tabelaCasos.linhas[0].slice(0, 5), [
    snap.casos[0].codigo,
    "Assédio moral",
    "Concluída",
    "02/03/2026",
    "5 h",
  ]);
  assert.ok(
    !/\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/.test(JSON.stringify(tabelaCasos)),
    "tabela de casos sem hora",
  );
});

test("csv: BOM + ';' + CRLF, sem sentinelas, com código, hash e URL de verificação", async () => {
  const { doc, conteudoHash } = await documentoDeTeste();
  const csvMod: CsvMod = await import("../src/lib/relatorio-fiscalizacao/csv");
  const bytes = csvMod.renderCsv(doc);
  const texto = Buffer.from(bytes).toString("utf8");
  assert.ok(texto.startsWith("﻿"), "BOM UTF-8");
  assert.ok(texto.includes("\r\n"), "CRLF");
  assert.ok(
    texto.includes("Código de verificação;FS-ABCDE-FGHJK-LMNPQ-RSTUV\r\n"),
  );
  assert.ok(texto.includes(`SHA-256 do conteúdo;${conteudoHash}\r\n`));
  assert.ok(
    texto.includes(
      "Verificação;https://farolseguro.test/verificar/FS-ABCDE-FGHJK-LMNPQ-RSTUV",
    ),
  );
  semSentinelas(texto, "csv");
  // Campo com ";" ou aspas vai entre aspas duplas (dialeto do painel).
  assert.equal(csvMod.csvField("a;b"), '"a;b"');
  assert.equal(csvMod.csvField('diz "oi"'), '"diz ""oi"""');
  assert.equal(csvMod.csvField("simples"), "simples");
});

// ------------------------------------------------------------------- pdf

import zlib from "node:zlib";

// Extrai e infla todos os streams FlateDecode do PDF; devolve o texto
// "visível" ao parser (streams inflados + o restante do arquivo em latin1).
// O pdf-lib grava o texto dos operadores Tj como strings HEX (<4653...>) e
// os metadados não-ASCII em UTF-16BE hex: os dois são decodificados também,
// senão uma sentinela poderia se esconder na codificação.
function decodificarHex(texto: string): string {
  let saida = "";
  for (const m of texto.matchAll(/<([0-9A-Fa-f\s]{2,})>/g)) {
    const hex = m[1].replace(/\s+/g, "");
    if (hex.length % 2) continue;
    const b = Buffer.from(hex, "hex");
    if (b.length >= 2 && b[0] === 0xfe && b[1] === 0xff) {
      saida += b.subarray(2).swap16().toString("utf16le") + "\n";
    } else {
      saida += b.toString("latin1") + "\n";
    }
  }
  return saida;
}

function textoDoPdf(pdf: Uint8Array): {
  inflado: string;
  bruto: string;
  streams: number;
} {
  const buf = Buffer.from(pdf);
  const brutoLatin1 = buf.toString("latin1");
  const bruto = brutoLatin1 + "\n" + decodificarHex(brutoLatin1);
  let inflado = "";
  let streams = 0;
  // (?<!end): "endstream" também contém "stream".
  const re = /(?<!end)stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(brutoLatin1))) {
    const inicio = m.index + m[0].length;
    const fim = brutoLatin1.indexOf("endstream", inicio);
    if (fim < 0) break;
    const dadosFim =
      brutoLatin1[fim - 1] === "\n"
        ? brutoLatin1[fim - 2] === "\r"
          ? fim - 2
          : fim - 1
        : fim;
    const dados = buf.subarray(inicio, dadosFim);
    try {
      inflado += zlib.inflateSync(dados).toString("latin1") + "\n";
      streams += 1;
    } catch {
      // stream não comprimido (ex.: imagem/fonte): entra como está
      inflado += dados.toString("latin1") + "\n";
    }
    re.lastIndex = fim + "endstream".length;
  }
  inflado += "\n" + decodificarHex(inflado);
  return { inflado, bruto, streams };
}

test("pdf: %PDF, streams inflados sem sentinelas/protocolo real, código e hash em todas as páginas, metadados fixos", async () => {
  const { doc, conteudoHash } = await documentoDeTeste();
  const pdfMod = await import("../src/lib/relatorio-fiscalizacao/pdf");
  const bytes = await pdfMod.renderPdf(doc, { emitidoEm: AGORA });
  assert.equal(Buffer.from(bytes.subarray(0, 5)).toString("latin1"), "%PDF-");
  const { inflado, bruto, streams } = textoDoPdf(bytes);
  assert.ok(streams > 0, "há streams FlateDecode inflados");
  // Controle positivo: o texto desenhado é legível depois de inflar
  // (Helvetica/WinAnsi: ASCII entra literal nos operadores Tj).
  assert.ok(
    inflado.includes("FS-ABCDE-FGHJK-LMNPQ-RSTUV"),
    "código nos streams inflados",
  );
  assert.ok(
    inflado.includes(conteudoHash),
    "hash do conteúdo nos streams inflados",
  );
  assert.ok(
    inflado.includes("Empresa Can"),
    "nome da empresa (cabeçalho rotulado)",
  );
  const paginas = (bruto.match(/\/Type \/Page[^s]/g) ?? []).length;
  assert.ok(paginas >= 2, `mais de uma página (${paginas})`);
  for (let i = 1; i <= paginas; i++) {
    assert.ok(
      inflado.includes(`gina ${i} de ${paginas}`),
      `rodapé "página ${i} de ${paginas}"`,
    );
  }
  assert.equal(
    (inflado.match(new RegExp(conteudoHash, "g")) ?? []).length >= paginas,
    true,
    "hash em todas as páginas",
  );
  semSentinelas(inflado, "pdf (streams inflados)");
  semSentinelas(bruto, "pdf (bytes brutos)");
  // Metadados: datas fixadas em emitidoEm; producer/creator fixos.
  assert.ok(
    bruto.includes("/CreationDate (D:20260816150000Z)"),
    "CreationDate = emitidoEm",
  );
  assert.ok(
    bruto.includes("/ModDate (D:20260816150000Z)"),
    "ModDate = emitidoEm",
  );
  assert.ok(
    bruto.includes(pdfMod.PDF_PRODUCER.replace("—", "\\226")) ||
      bruto.includes("relatorio-fiscalizacao"),
    "producer fixo",
  );
  // Sem caractere fora da WinAnsi no que foi desenhado.
  assert.ok(!inflado.includes("→"));
  // Reprodutível: mesmos bytes para as mesmas entradas.
  const bytes2 = await pdfMod.renderPdf(doc, { emitidoEm: AGORA });
  assert.equal(
    Buffer.from(bytes2).equals(Buffer.from(bytes)),
    true,
    "bytes reprodutíveis",
  );
  fs.writeFileSync(path.join(dir, "amostra.pdf"), bytes);
  if (process.env.RELATORIO_AMOSTRA)
    fs.copyFileSync(
      path.join(dir, "amostra.pdf"),
      process.env.RELATORIO_AMOSTRA,
    );
});

test("pdf: textoWinAnsi troca setas e remove o que a Helvetica não codifica; acentos ficam", async () => {
  const pdfMod = await import("../src/lib/relatorio-fiscalizacao/pdf");
  assert.equal(
    pdfMod.textoWinAnsi("Recebida → Concluída"),
    "Recebida -> Concluída",
  );
  assert.equal(pdfMod.textoWinAnsi("ção ºª — “ok” • …€"), "ção ºª — “ok” • …€");
  assert.equal(pdfMod.textoWinAnsi("emoji 🙂 e cjk 漢"), "emoji ? e cjk ?");
});

test("pdf (controle negativo): uma sentinela injetada no documento É detectada pelo extrator do canário", async () => {
  const { doc } = await documentoDeTeste();
  const pdfMod = await import("../src/lib/relatorio-fiscalizacao/pdf");
  const injetado = structuredClone(doc);
  injetado.secoes[0].paragrafos.push(`texto com ${S.descricao} dentro`);
  injetado.secoes[0].tabelas = [{ colunas: ["x"], linhas: [[S.nota]] }];
  const bytes = await pdfMod.renderPdf(injetado, { emitidoEm: AGORA });
  const { inflado, bruto } = textoDoPdf(bytes);
  assert.ok(
    !bruto.includes(S.descricao),
    "sem inflar/decodificar, a sentinela não é visível (o extrator é necessário)",
  );
  assert.ok(
    inflado.includes(S.descricao),
    "extrator enxerga a sentinela em parágrafo",
  );
  assert.ok(inflado.includes(S.nota), "extrator enxerga a sentinela em tabela");
  assert.throws(() => semSentinelas(inflado, "pdf injetado"));
});

// --------------------------------------------------------------- emissão

test("emissão: grava registro + auditoria na mesma transação; hashes batem; artefatos sem sentinelas", async () => {
  const antes = await prisma.auditLog.count({
    where: { action: "RELATORIO_FISCALIZACAO_EMITIDO" },
  });
  const r = await mod.emitirRelatorio({
    companyId: empresaId,
    periodo: PERIODO,
    solicitanteTipo: "ORGAO_FISCALIZADOR",
    solicitante: "AFT — SRTb/PR, ofício nº 123/2026",
    destinatario: "Auditor-Fiscal do Trabalho (SRTb/PR)",
    urlBase: "https://farolseguro.test",
    agora: AGORA,
  });
  assert.match(
    r.codigo,
    /^FS-[A-Z2-9]{5}-[A-Z2-9]{5}-[A-Z2-9]{5}-[A-Z2-9]{5}$/,
  );
  assert.equal(r.totalCasos, 5);
  assert.equal(
    r.urlVerificacao,
    `https://farolseguro.test/verificar/${r.codigo}`,
  );
  assert.equal(r.emitidoEm.getTime(), AGORA.getTime());

  const linha = await prisma.relatorioFiscalizacao.findUniqueOrThrow({
    where: { id: r.id },
  });
  assert.equal(linha.companyId, empresaId);
  assert.equal(linha.codigo, r.codigo);
  assert.equal(linha.autorizacao, "TERMO_CLAUSULA_8");
  assert.equal(linha.termosVersao, "v9");
  assert.equal(linha.solicitanteTipo, "ORGAO_FISCALIZADOR");
  assert.equal(linha.totalCasos, 5);
  assert.ok(
    linha.baseLegal.includes("cláusula 8") &&
      linha.baseLegal.includes("art. 7º"),
  );
  assert.equal(datas.diaISO(linha.periodoInicio), "2026-01-01");
  assert.equal(datas.diaISO(linha.periodoFim), "2026-08-16");
  assert.equal(linha.revogadoEm, null);

  // Hashes: conteudoHash = sha256(conteudoJson); pdfHash/csvHash = sha256 dos bytes gravados.
  const canMod: CanMod =
    await import("../src/lib/relatorio-fiscalizacao/canonico");
  assert.equal(linha.conteudoHash, canMod.sha256Hex(linha.conteudoJson));
  assert.equal(linha.conteudoHash, r.conteudoHash);
  assert.equal(linha.pdfHash, canMod.sha256Hex(new Uint8Array(linha.pdf)));
  assert.equal(linha.csvHash, canMod.sha256Hex(new Uint8Array(linha.csv)));
  assert.equal(linha.pdfHash, r.pdfHash);
  assert.equal(linha.csvHash, r.csvHash);
  // conteudoJson é canônico (chaves ordenadas) e o snapshot dentro dele passa na guarda.
  const snap = JSON.parse(linha.conteudoJson);
  assert.equal(canMod.jsonCanonico(snap), linha.conteudoJson);
  const guarda = await import("../src/lib/relatorio-fiscalizacao/guarda");
  guarda.assertSomenteMetadados(snap);
  assert.equal(snap.totais.casos, 5);

  // Artefatos gravados: sem sentinelas, com código e hash.
  semSentinelas(linha.conteudoJson, "conteudoJson gravado");
  const csvTexto = Buffer.from(linha.csv).toString("utf8");
  semSentinelas(csvTexto, "csv gravado");
  assert.ok(csvTexto.includes(r.codigo) && csvTexto.includes(r.conteudoHash));
  const pdfBytes = new Uint8Array(linha.pdf);
  assert.equal(
    Buffer.from(pdfBytes.subarray(0, 5)).toString("latin1"),
    "%PDF-",
  );
  const { inflado, bruto } = textoDoPdf(pdfBytes);
  semSentinelas(inflado, "pdf gravado (inflado)");
  semSentinelas(bruto, "pdf gravado (bruto)");
  assert.ok(inflado.includes(r.codigo) && inflado.includes(r.conteudoHash));

  // Auditoria na trilha da empresa, ator SYSTEM "Backoffice — Digital Logic".
  const eventos = await prisma.auditLog.findMany({
    where: { action: "RELATORIO_FISCALIZACAO_EMITIDO" },
    orderBy: { createdAt: "asc" },
  });
  assert.equal(eventos.length, antes + 1);
  const ev = eventos[eventos.length - 1];
  assert.equal(ev.companyId, empresaId);
  assert.equal(ev.actorType, "SYSTEM");
  assert.equal(ev.actorLabel, "Backoffice — Digital Logic");
  assert.equal(ev.reportId, null);
  assert.ok(ev.detail?.includes(r.codigo));
  semSentinelas(ev.detail ?? "", "detail da auditoria");
});

test("emissão: código anonimizado é estável entre emissões (mesmo caso, mesmo código)", async () => {
  const [a, b] = await prisma.relatorioFiscalizacao
    .findMany({
      where: { companyId: empresaId },
      orderBy: { emitidoEm: "asc" },
      select: { conteudoJson: true },
      take: 2,
    })
    .then(async (ls) => {
      if (ls.length >= 2) return ls;
      await mod.emitirRelatorio({
        companyId: empresaId,
        periodo: PERIODO,
        solicitanteTipo: "EMPRESA",
        solicitante: "Empresa — DPO",
        destinatario: "Arquivo da empresa",
        urlBase: "https://farolseguro.test",
        agora: new Date(AGORA.getTime() + 60_000),
      });
      return prisma.relatorioFiscalizacao.findMany({
        where: { companyId: empresaId },
        orderBy: { emitidoEm: "asc" },
        select: { conteudoJson: true },
        take: 2,
      });
    });
  const codigosA = JSON.parse(a.conteudoJson).casos.map(
    (c: { codigo: string }) => c.codigo,
  );
  const codigosB = JSON.parse(b.conteudoJson).casos.map(
    (c: { codigo: string }) => c.codigo,
  );
  assert.deepEqual(codigosA, codigosB);
  assert.equal(new Set(codigosA).size, 5, "códigos distintos por caso");
});

test("emissão: empresa sem versão do Termo registrada é recusada com TERMO_SEM_CLAUSULA_8, sem gravar nada", async () => {
  const antes = await prisma.relatorioFiscalizacao.count();
  const auditAntes = await prisma.auditLog.count({
    where: { action: "RELATORIO_FISCALIZACAO_EMITIDO" },
  });
  await assert.rejects(
    mod.emitirRelatorio({
      companyId: empresaSemTermoId,
      periodo: PERIODO,
      solicitanteTipo: "ORGAO_FISCALIZADOR",
      solicitante: "AFT",
      destinatario: "AFT",
      urlBase: "https://farolseguro.test",
      agora: AGORA,
    }),
    (e: unknown) =>
      e instanceof mod.ErroRelatorio &&
      e.codigo === "TERMO_SEM_CLAUSULA_8" &&
      /nenhuma/.test(e.message),
  );
  assert.equal(await prisma.relatorioFiscalizacao.count(), antes);
  assert.equal(
    await prisma.auditLog.count({
      where: { action: "RELATORIO_FISCALIZACAO_EMITIDO" },
    }),
    auditAntes,
  );
  // Regra da versão: a cláusula 8 está no Termo desde a v1 — qualquer versão
  // registrada autoriza; nulo e lixo não.
  for (const [v, ok] of [
    ["v1", true],
    ["v2", true],
    ["v12", true],
    [null, false],
    ["", false],
    ["9", false],
    ["v1-beta", false],
  ] as const) {
    assert.equal(mod.termoAutorizaRelatorio(v), ok, String(v));
  }
});

test("emissão: dados inválidos, empresa inexistente e período inválido são erros tipados", async () => {
  const base = {
    companyId: empresaId,
    periodo: PERIODO,
    solicitanteTipo: "ORGAO_FISCALIZADOR" as const,
    solicitante: "AFT",
    destinatario: "AFT",
    urlBase: "https://farolseguro.test",
    agora: AGORA,
  };
  const codigoDe = async (p: Promise<unknown>) => {
    try {
      await p;
      return null;
    } catch (e) {
      return e instanceof mod.ErroRelatorio ? e.codigo : `outro:${String(e)}`;
    }
  };
  assert.equal(
    await codigoDe(mod.emitirRelatorio({ ...base, solicitante: "  " })),
    "DADOS_INVALIDOS",
  );
  assert.equal(
    await codigoDe(mod.emitirRelatorio({ ...base, destinatario: "" })),
    "DADOS_INVALIDOS",
  );
  assert.equal(
    await codigoDe(
      mod.emitirRelatorio({ ...base, solicitante: "x".repeat(301) }),
    ),
    "DADOS_INVALIDOS",
  );
  assert.equal(
    await codigoDe(
      mod.emitirRelatorio({ ...base, solicitanteTipo: "OUTRO" as never }),
    ),
    "DADOS_INVALIDOS",
  );
  assert.equal(
    await codigoDe(
      mod.emitirRelatorio({
        ...base,
        periodo: { inicioDia: "2026-08-10", fimDia: "2026-08-01" },
      }),
    ),
    "PERIODO_INVALIDO",
  );
  assert.equal(
    await codigoDe(
      mod.emitirRelatorio({
        ...base,
        periodo: { inicioDia: "2026-01-01", fimDia: "2026-08-17" },
      }),
    ),
    "PERIODO_INVALIDO",
  );
  assert.equal(
    await codigoDe(mod.emitirRelatorio({ ...base, companyId: "nao-existe" })),
    "EMPRESA_NAO_ENCONTRADA",
  );
});

test("emissão: período sem casos emite com totalCasos = 0 (atesta a existência do canal)", async () => {
  const r = await mod.emitirRelatorio({
    companyId: empresaId,
    periodo: { inicioDia: "2026-07-15", fimDia: "2026-07-20" },
    solicitanteTipo: "EMPRESA",
    solicitante: "Empresa — RH",
    destinatario: "Arquivo",
    urlBase: "https://farolseguro.test",
    agora: AGORA,
  });
  assert.equal(r.totalCasos, 0);
  const arq = await mod.obterArquivo(r.id, "csv", { companyId: empresaId });
  assert.ok(
    arq &&
      Buffer.from(arq.bytes)
        .toString("utf8")
        .includes("Nenhum caso foi aberto no período coberto."),
  );
});

test("listar/obterArquivo/revogar: listagem sem bytes; bytes exatos por formato; revogação com motivo e auditoria", async () => {
  const lista = await mod.listarEmissoesDaEmpresa(empresaId);
  assert.ok(lista.length >= 2);
  for (const e of lista) {
    assert.ok(
      !("pdf" in e) && !("csv" in e) && !("conteudoJson" in e),
      "listagem sem bytes/snapshot",
    );
    assert.match(e.periodoInicioDia, /^\d{4}-\d{2}-\d{2}$/);
  }
  assert.deepEqual(
    await mod.listarEmissoesDaEmpresa(outraEmpresaId),
    [],
    "outra empresa não vê",
  );
  const alvo = lista.find((e) => e.totalCasos === 5)!;
  const linha = await prisma.relatorioFiscalizacao.findUniqueOrThrow({
    where: { id: alvo.id },
  });

  const pdf = await mod.obterArquivo(alvo.id, "pdf", { companyId: empresaId });
  assert.ok(pdf);
  assert.equal(pdf.nomeArquivo, `relatorio-verificacao-${alvo.codigo}.pdf`);
  assert.equal(pdf.contentType, "application/pdf");
  assert.equal(pdf.hash, linha.pdfHash);
  assert.ok(
    Buffer.from(pdf.bytes).equals(Buffer.from(linha.pdf)),
    "bytes exatos do PDF",
  );
  const csv = await mod.obterArquivo(alvo.id, "csv", { companyId: empresaId });
  assert.ok(
    csv &&
      csv.contentType.startsWith("text/csv") &&
      Buffer.from(csv.bytes).equals(Buffer.from(linha.csv)),
  );
  assert.equal(
    await mod.obterArquivo(alvo.id, "pdf", { companyId: outraEmpresaId }),
    null,
    "empresa errada => null",
  );
  assert.equal(
    await mod.obterArquivo(alvo.id, "xml" as never, { companyId: empresaId }),
    null,
  );
  assert.equal(
    await mod.obterArquivo("nao-existe", "pdf", { companyId: empresaId }),
    null,
  );
  assert.equal(
    await mod.obterArquivo(alvo.id, "pdf", { companyId: "" }),
    null,
    "sem companyId => null (anti-IDOR)",
  );

  // Revogação.
  await assert.rejects(
    mod.revogarRelatorio({ id: alvo.id, motivo: "  ", companyId: empresaId }),
    (e: unknown) =>
      e instanceof mod.ErroRelatorio && e.codigo === "MOTIVO_OBRIGATORIO",
  );
  await assert.rejects(
    mod.revogarRelatorio({
      id: alvo.id,
      motivo: "x",
      companyId: outraEmpresaId,
    }),
    (e: unknown) =>
      e instanceof mod.ErroRelatorio && e.codigo === "RELATORIO_NAO_ENCONTRADO",
  );
  const rev = await mod.revogarRelatorio({
    id: alvo.id,
    motivo: "Período informado errado",
    companyId: empresaId,
    agora: AGORA,
  });
  assert.equal(rev.codigo, alvo.codigo);
  const depois = await prisma.relatorioFiscalizacao.findUniqueOrThrow({
    where: { id: alvo.id },
  });
  assert.equal(depois.revogadoEm?.getTime(), AGORA.getTime());
  assert.equal(depois.revogadoMotivo, "Período informado errado");
  await assert.rejects(
    mod.revogarRelatorio({
      id: alvo.id,
      motivo: "de novo",
      companyId: empresaId,
    }),
    (e: unknown) =>
      e instanceof mod.ErroRelatorio && e.codigo === "JA_REVOGADO",
  );
  const ev = await prisma.auditLog.findFirst({
    where: { action: "RELATORIO_FISCALIZACAO_REVOGADO", companyId: empresaId },
  });
  assert.ok(
    ev && ev.actorType === "SYSTEM" && ev.detail?.includes(alvo.codigo),
  );
  const publica = await mod.buscarPorCodigoPublico(alvo.codigo);
  assert.equal(publica?.revogadoEm?.getTime(), AGORA.getTime());
  // O arquivo continua disponível (a página avisa "revogado").
  assert.ok(
    (await mod.obterArquivo(alvo.id, "pdf", { companyId: empresaId }))
      ?.revogadoEm,
  );
});
