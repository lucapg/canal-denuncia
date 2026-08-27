// DTO do caso em claro para o painel (src/lib/caso/detalhe.ts) num SQLite
// descartável: semeia um caso cifrado (relato, identidade, mensagens, notas,
// anexo, trilha) e afirma que a autorização segue a regra das actions
// (empresa da sessão + triagem de conflito), que o DTO sai descriptografado
// e que a leitura fica registrada (REPORT_VIEWED, deduplicado).
//
// Rodar: node --import tsx --test test/caso-detalhe.test.ts

import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-caso-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
process.env.APP_ENCRYPTION_KEY = "fedcba9876543210".repeat(4);

type Prisma = typeof import("../src/lib/db").prisma;
type Detalhe = typeof import("../src/lib/caso/detalhe");
type Acesso = typeof import("../src/lib/caso/acesso");
type Cripto = typeof import("../src/lib/caso/crypto");
let prisma: Prisma;
let detalhe: Detalhe;
let acesso: Acesso;
let cripto: Cripto;

const T = {
  descricao: "TEXTO-RELATO-EM-CLARO-51ac",
  local: "TEXTO-LOCAL-93be",
  testemunhas: "TEXTO-TESTEMUNHAS-27fd",
  evidencias: "TEXTO-EVIDENCIAS-4c1e",
  msgDenunciante: "TEXTO-MSG-DENUNCIANTE-8a02",
  msgEquipe: "TEXTO-MSG-EQUIPE-6e77",
  nota: "TEXTO-NOTA-INTERNA-1b39",
};

let empresaId: string;
// Conta nunca reivindicada: contaReivindicadaEm null desliga a regra da
// cláusula 4.4 e o que se exercita aqui é a triagem, como sempre foi.
type Avaliador = {
  id: string;
  name: string;
  companyId: string;
  criadoEm: Date;
  contaReivindicadaEm: Date | null;
  congeladoAte: Date | null;
};
let permitido: Avaliador;
let bloqueado: Avaliador;
let deOutraEmpresa: Avaliador;
let casoId: string;
let casoTextoLivreId: string;
// Empresa multiUnit (dois canais): a unidade aparece no DTO.
let avaliadorMulti: Avaliador;
let casoNaFilialId: string;
let casoLegadoMultiId: string;
let expiraEm: Date;

async function semear() {
  const enc = cripto.encrypt;
  const empresa = await prisma.company.create({
    data: { name: "Empresa Caso Ltda", slug: "empresa-caso", status: "ACTIVE" },
  });
  empresaId = empresa.id;
  const outra = await prisma.company.create({
    data: { name: "Outra Ltda", slug: "outra-caso", status: "ACTIVE" },
  });
  const a1 = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: "ana@example.test",
      name: "Ana Permitida",
      passwordHash: "x",
      sector: "Compliance",
    },
  });
  const a2 = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: "bruno@example.test",
      name: "Bruno Citado",
      passwordHash: "x",
      sector: "Financeiro",
    },
  });
  const a3 = await prisma.admin.create({
    data: {
      companyId: outra.id,
      email: "carla@example.test",
      name: "Carla Alheia",
      passwordHash: "x",
    },
  });
  const semReivindicacao = {
    criadoEm: new Date(),
    contaReivindicadaEm: null,
    congeladoAte: null,
  };
  permitido = {
    id: a1.id,
    name: a1.name,
    companyId: a1.companyId,
    ...semReivindicacao,
  };
  bloqueado = {
    id: a2.id,
    name: a2.name,
    companyId: a2.companyId,
    ...semReivindicacao,
  };
  deOutraEmpresa = {
    id: a3.id,
    name: a3.name,
    companyId: a3.companyId,
    ...semReivindicacao,
  };

  const caso = await prisma.report.create({
    data: {
      companyId: empresa.id,
      protocol: "CASO-0001",
      accessPasswordHash: "hash",
      category: "ASSEDIO",
      status: "EM_ANALISE",
      priority: "ALTA",
      isAnonymous: false,
      incidentDate: "10/08/2026",
      reporterRelation: "COLABORADOR",
      screeningBlockedIds: JSON.stringify([a2.id]),
      screeningInfoEnc: enc(JSON.stringify([{ tipo: "bloqueio" }])),
      descriptionEnc: enc(T.descricao),
      locationEnc: enc(T.local),
      witnessesEnc: enc(T.testemunhas),
      evidenceEnc: enc(T.evidencias),
      identityEnc: enc(
        JSON.stringify({
          nome: "Denunciante Identificado",
          email: "d@example.test",
          telefone: "(41) 99999-0000",
        }),
      ),
    },
  });
  casoId = caso.id;
  await prisma.message.create({
    data: {
      reportId: caso.id,
      sender: "REPORTER",
      bodyEnc: enc(T.msgDenunciante),
      createdAt: new Date("2026-08-11T10:00:00.000Z"),
    },
  });
  await prisma.message.create({
    data: {
      reportId: caso.id,
      sender: "ADMIN",
      authorId: a1.id,
      bodyEnc: enc(T.msgEquipe),
      createdAt: new Date("2026-08-11T11:00:00.000Z"),
    },
  });
  await prisma.message.create({
    data: {
      reportId: caso.id,
      sender: "ADMIN",
      authorId: "admin-excluido",
      bodyEnc: enc("resposta de quem já saiu"),
      createdAt: new Date("2026-08-11T12:00:00.000Z"),
    },
  });
  await prisma.internalNote.create({
    data: { reportId: caso.id, authorId: a1.id, bodyEnc: enc(T.nota) },
  });
  expiraEm = new Date("2027-08-10T12:00:00.000Z");
  await prisma.attachment.create({
    data: {
      reportId: caso.id,
      filename: "comprovante.pdf",
      mime: "application/pdf",
      size: 2048,
      expiresAt: expiraEm,
    },
  });
  await prisma.auditLog.create({
    data: {
      companyId: empresa.id,
      reportId: caso.id,
      actorType: "REPORTER",
      actorLabel: "Denunciante",
      action: "REPORT_CREATED",
      createdAt: new Date("2026-08-10T09:00:00.000Z"),
    },
  });
  await prisma.auditLog.create({
    data: {
      companyId: empresa.id,
      reportId: caso.id,
      actorType: "SYSTEM",
      action: "TRIAGEM_CONFLITO",
      detail: "1 avaliador impedido",
      createdAt: new Date("2026-08-10T09:00:01.000Z"),
    },
  });

  // Registro antigo: identidade em texto livre (não JSON) e caso anônimo
  // sem identidade — o DTO cobre os dois formatos.
  const antigo = await prisma.report.create({
    data: {
      companyId: empresa.id,
      protocol: "CASO-0002",
      accessPasswordHash: "hash",
      category: "FRAUDE",
      isAnonymous: false,
      descriptionEnc: enc("relato antigo"),
      identityEnc: enc("Fulano de Tal, ramal 123"),
    },
  });
  casoTextoLivreId = antigo.id;

  // Empresa com DOIS canais (multiUnit): o DTO expõe a unidade — nome do
  // canal quando o caso está vinculado a um, "Principal" no caso legado sem
  // channelId (mesma convenção da lista de denúncias). Na "Empresa Caso"
  // acima, sem segundo canal, `unidade` sai null e a página não muda.
  const multi = await prisma.company.create({
    data: { name: "Multi Ltda", slug: "multi-caso", status: "ACTIVE" },
  });
  const a4 = await prisma.admin.create({
    data: {
      companyId: multi.id,
      email: "dora@example.test",
      name: "Dora Multiunidade",
      passwordHash: "x",
    },
  });
  avaliadorMulti = {
    id: a4.id,
    name: a4.name,
    companyId: a4.companyId,
    ...semReivindicacao,
  };
  await prisma.channel.create({
    data: { companyId: multi.id, slug: "multi-matriz", name: "Matriz" },
  });
  const filial = await prisma.channel.create({
    data: {
      companyId: multi.id,
      slug: "multi-filial-campinas",
      name: "Filial Campinas",
    },
  });
  const naFilial = await prisma.report.create({
    data: {
      companyId: multi.id,
      channelId: filial.id,
      protocol: "CASO-0003",
      accessPasswordHash: "hash",
      category: "OUTROS",
      descriptionEnc: enc("relato registrado na filial"),
    },
  });
  casoNaFilialId = naFilial.id;
  const legadoMulti = await prisma.report.create({
    data: {
      companyId: multi.id,
      protocol: "CASO-0004",
      accessPasswordHash: "hash",
      category: "OUTROS",
      descriptionEnc: enc("relato legado sem canal"),
    },
  });
  casoLegadoMultiId = legadoMulti.id;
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
  detalhe = await import("../src/lib/caso/detalhe");
  acesso = await import("../src/lib/caso/acesso");
  cripto = await import("../src/lib/caso/crypto");
  await semear();
});

after(async () => {
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("casoAcessivel: mesma regra das actions (empresa + triagem)", () => {
  const r = {
    createdAt: new Date(),
    companyId: empresaId,
    screeningBlockedIds: `["${bloqueado.id}"]`,
  };
  assert.equal(acesso.casoAcessivel(r, permitido), r);
  assert.equal(acesso.casoAcessivel(r, bloqueado), null);
  assert.equal(acesso.casoAcessivel(r, deOutraEmpresa), null);
  assert.equal(acesso.casoAcessivel(null, permitido), null);
  // JSON inválido em screeningBlockedIds não bloqueia ninguém (parseBlockedIds).
  assert.ok(
    acesso.casoAcessivel(
      { createdAt: new Date(), companyId: empresaId, screeningBlockedIds: "{" },
      bloqueado,
    ),
  );
});

test("avaliador bloqueado pela triagem, outra empresa e id inexistente → null, sem registrar leitura", async () => {
  assert.equal(await detalhe.carregarCasoParaPainel(casoId, bloqueado), null);
  assert.equal(
    await detalhe.carregarCasoParaPainel(casoId, deOutraEmpresa),
    null,
  );
  assert.equal(
    await detalhe.carregarCasoParaPainel("nao-existe", permitido),
    null,
  );
  const vistos = await prisma.auditLog.count({
    where: { action: "REPORT_VIEWED" },
  });
  assert.equal(vistos, 0);
});

test("avaliador permitido → DTO em claro, com autores, anexos, trilha e avaliadores", async () => {
  const dto = await detalhe.carregarCasoParaPainel(casoId, permitido);
  assert.ok(dto);
  assert.equal(dto.id, casoId);
  assert.equal(dto.protocol, "CASO-0001");
  assert.equal(dto.category, "ASSEDIO");
  assert.equal(dto.status, "EM_ANALISE");
  assert.equal(dto.priority, "ALTA");
  assert.equal(dto.isAnonymous, false);
  assert.equal(dto.incidentDate, "10/08/2026");
  assert.equal(dto.reporterRelation, "COLABORADOR");
  // Empresa sem segundo canal (não multiUnit): a unidade não aparece.
  assert.equal(dto.unidade, null);
  assert.deepEqual(dto.relato, {
    descricao: T.descricao,
    local: T.local,
    testemunhas: T.testemunhas,
    evidencias: T.evidencias,
  });
  assert.deepEqual(dto.identidade, {
    formato: "contato",
    contato: {
      nome: "Denunciante Identificado",
      email: "d@example.test",
      telefone: "(41) 99999-0000",
    },
  });
  // Mensagens em ordem cronológica, autor resolvido (excluído → "Responsável").
  assert.deepEqual(
    dto.mensagens.map((m) => [m.sender, m.autor, m.texto]),
    [
      ["REPORTER", "Denunciante", T.msgDenunciante],
      ["ADMIN", "Ana Permitida", T.msgEquipe],
      ["ADMIN", "Responsável", "resposta de quem já saiu"],
    ],
  );
  assert.deepEqual(
    dto.notas.map((n) => [n.autor, n.texto]),
    [["Ana Permitida", T.nota]],
  );
  assert.deepEqual(
    dto.anexos.map((a) => ({ ...a, id: undefined })),
    [
      {
        id: undefined,
        filename: "comprovante.pdf",
        mime: "application/pdf",
        size: 2048,
        expiresAt: expiraEm,
      },
    ],
  );
  // Trilha mais recente primeiro; ator = actorLabel ou actorType.
  assert.deepEqual(
    dto.trilha.map((e) => [e.ator, e.action, e.detail]),
    [
      ["SYSTEM", "TRIAGEM_CONFLITO", "1 avaliador impedido"],
      ["Denunciante", "REPORT_CREATED", null],
    ],
  );
  // O citado (bloqueado) NÃO aparece entre os avaliadores com acesso.
  assert.deepEqual(
    dto.avaliadoresComAcesso.map((m) => m.name),
    ["Ana Permitida"],
  );
  // Nada cifrado vaza no DTO (nenhum campo *Enc, nenhum base64 do banco).
  const json = JSON.stringify(dto);
  assert.ok(!/Enc"/.test(json));
  const bruto = await prisma.report.findUniqueOrThrow({
    where: { id: casoId },
  });
  for (const enc of [
    bruto.descriptionEnc,
    bruto.identityEnc,
    bruto.screeningInfoEnc,
  ]) {
    assert.ok(enc && !json.includes(enc));
  }
});

test("leitura registrada na trilha (REPORT_VIEWED) e deduplicada em 60 min", async () => {
  await detalhe.carregarCasoParaPainel(casoId, permitido);
  await detalhe.carregarCasoParaPainel(casoId, permitido);
  const vistos = await prisma.auditLog.findMany({
    where: { action: "REPORT_VIEWED" },
  });
  assert.equal(vistos.length, 1);
  assert.equal(vistos[0].reportId, casoId);
  assert.equal(vistos[0].actorId, permitido.id);
  assert.equal(vistos[0].actorLabel, "Ana Permitida");
  assert.equal(vistos[0].companyId, empresaId);
  // A linha recém-gravada aparece na trilha do DTO na leitura seguinte.
  const dto = await detalhe.carregarCasoParaPainel(casoId, permitido);
  assert.ok(dto?.trilha.some((e) => e.action === "REPORT_VIEWED"));
});

test("identidade em texto livre (registro antigo) sai como {formato: 'texto'}", async () => {
  const dto = await detalhe.carregarCasoParaPainel(casoTextoLivreId, permitido);
  assert.ok(dto);
  assert.deepEqual(dto.identidade, {
    formato: "texto",
    texto: "Fulano de Tal, ramal 123",
  });
  assert.equal(dto.relato.local, null);
  assert.deepEqual(dto.mensagens, []);
  assert.deepEqual(dto.anexos, []);
  // Todos os avaliadores da empresa têm acesso (sem bloqueio neste caso).
  assert.deepEqual(
    dto.avaliadoresComAcesso.map((m) => m.name),
    ["Ana Permitida", "Bruno Citado"],
  );
});

test("unidade no DTO (empresa multiUnit): nome do canal; caso legado sem channelId → 'Principal'", async () => {
  const naFilial = await detalhe.carregarCasoParaPainel(
    casoNaFilialId,
    avaliadorMulti,
  );
  assert.equal(naFilial?.unidade, "Filial Campinas");
  const legado = await detalhe.carregarCasoParaPainel(
    casoLegadoMultiId,
    avaliadorMulti,
  );
  assert.equal(legado?.unidade, "Principal");
});
