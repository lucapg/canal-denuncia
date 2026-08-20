// Restrição MANUAL de avaliador (src/lib/caso/restricao.ts) num SQLite
// descartável. O que estes testes protegem: a ordem e a incondicionalidade
// das escritas — o evento restricao-manual entra no histórico SEMPRE (mesmo
// quando o alvo já estava na lista), porque é ele que a guarda do refino por
// IA lê para nunca desfazer uma decisão humana; e a trilha de auditoria só
// ganha linha quando a restrição de fato inseriu (reafirmação não polui).
//
// Rodar: node --import tsx --test test/restricao.test.ts

import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-restricao-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
process.env.APP_ENCRYPTION_KEY = "0123456789abcdef".repeat(4);

type Prisma = typeof import("../src/lib/db").prisma;
type Restricao = typeof import("../src/lib/caso/restricao");
type Screening = typeof import("../src/lib/caso/screening");
type ScreeningInfo = typeof import("../src/lib/caso/screening-info");
type Cripto = typeof import("../src/lib/caso/crypto");
let prisma: Prisma;
let restricao: Restricao;
let screening: Screening;
let screeningInfo: ScreeningInfo;
let cripto: Cripto;
let seq = 0;

async function novaEmpresa(nome: string) {
  seq += 1;
  return prisma.company.create({
    data: {
      name: nome,
      slug: `empresa-restricao-${seq}-${Date.now()}`,
      status: "ACTIVE",
    },
  });
}

async function novoRelato(companyId: string, bloqueados: string[] = []) {
  seq += 1;
  return prisma.report.create({
    data: {
      companyId,
      protocol: `FS-RESTR-${seq}-${Date.now()}`,
      accessPasswordHash: "hash",
      category: "ASSEDIO_MORAL",
      descriptionEnc: cripto.encrypt(`relato ${seq} sem nomes`),
      screeningBlockedIds:
        bloqueados.length > 0 ? JSON.stringify(bloqueados) : null,
    },
  });
}

async function novoAdmin(companyId: string, name: string) {
  seq += 1;
  return prisma.admin.create({
    data: {
      companyId,
      email: `adm-${seq}-${Date.now()}@exemplo.test`,
      name,
      role: "USER",
      passwordHash: "hash",
    },
  });
}

async function bloqueadosDe(reportId: string): Promise<string[]> {
  const r = await prisma.report.findUniqueOrThrow({
    where: { id: reportId },
    select: { screeningBlockedIds: true },
  });
  return screening.parseBlockedIds(r.screeningBlockedIds);
}

async function eventosManuaisDe(reportId: string) {
  const r = await prisma.report.findUniqueOrThrow({
    where: { id: reportId },
    select: { screeningInfoEnc: true },
  });
  return screeningInfo
    .parseScreeningInfo(r.screeningInfoEnc)
    .filter((e) => e.tipo === "restricao-manual");
}

async function trilhaDe(reportId: string) {
  return prisma.auditLog.findMany({
    where: { reportId, action: "RESTRICAO_MANUAL" },
    orderBy: { createdAt: "asc" },
  });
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
  restricao = await import("../src/lib/caso/restricao");
  screening = await import("../src/lib/caso/screening");
  screeningInfo = await import("../src/lib/caso/screening-info");
  cripto = await import("../src/lib/caso/crypto");
});

after(async () => {
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("alvo fora da lista: insere, grava evento manual com motivo e trilha cresce 1", async () => {
  const empresa = await novaEmpresa("Primeira Restrição Ltda");
  const chefe = await novoAdmin(empresa.id, "Clara Souza");
  const alvo = await novoAdmin(empresa.id, "Davi Prado");
  const r = await novoRelato(empresa.id);

  const res = await restricao.restringirAvaliador({
    reportId: r.id,
    companyId: empresa.id,
    alvo: { id: alvo.id, name: alvo.name },
    por: { id: chefe.id, name: chefe.name },
    motivo: "citado pela testemunha na conversa de ontem",
  });

  assert.equal(res.inseriu, true);
  assert.deepEqual(await bloqueadosDe(r.id), [alvo.id]);

  const eventos = await eventosManuaisDe(r.id);
  assert.equal(eventos.length, 1);
  const ev = eventos[0];
  assert.ok(ev && ev.tipo === "restricao-manual");
  assert.equal(ev.adminId, alvo.id);
  assert.equal(ev.porAdminId, chefe.id);
  assert.equal(ev.motivo, "citado pela testemunha na conversa de ontem");

  const trilha = await trilhaDe(r.id);
  assert.equal(trilha.length, 1);
  assert.ok(trilha[0]?.detail?.includes("Davi Prado"));
  assert.equal(trilha[0]?.actorId, chefe.id);
});

test("alvo JÁ na lista: não insere, mas o evento manual é gravado mesmo assim — e a trilha NÃO cresce", async () => {
  const empresa = await novaEmpresa("Reafirmação Ltda");
  const chefe = await novoAdmin(empresa.id, "Clara Souza");
  const alvo = await novoAdmin(empresa.id, "Davi Prado");
  // O alvo entrou na lista por OUTRO dono (ex.: triagem por termos) — sem
  // nenhum evento manual no histórico.
  const r = await novoRelato(empresa.id, [alvo.id]);

  const res = await restricao.restringirAvaliador({
    reportId: r.id,
    companyId: empresa.id,
    alvo: { id: alvo.id, name: alvo.name },
    por: { id: chefe.id, name: chefe.name },
    motivo: "reafirmo: envolvimento direto no caso",
  });

  // A lista não mudou e a trilha não ganhou linha…
  assert.equal(res.inseriu, false);
  assert.deepEqual(await bloqueadosDe(r.id), [alvo.id]);
  assert.equal((await trilhaDe(r.id)).length, 0);

  // …mas a ORIGEM MANUAL agora existe no histórico: sem este evento, o
  // refino por IA trataria o bloqueio como sendo só da triagem e poderia
  // liberá-lo. É a mutação "evento condicionado ao inseriu" que este assert
  // mata.
  const eventos = await eventosManuaisDe(r.id);
  assert.equal(eventos.length, 1);
  assert.equal(eventos[0]?.adminId, alvo.id);
});

test("restrições repetidas acumulam eventos (reafirmações registradas), trilha continua em 1", async () => {
  const empresa = await novaEmpresa("Acúmulo Ltda");
  const chefe = await novoAdmin(empresa.id, "Clara Souza");
  const alvo = await novoAdmin(empresa.id, "Davi Prado");
  const r = await novoRelato(empresa.id);

  const primeira = await restricao.restringirAvaliador({
    reportId: r.id,
    companyId: empresa.id,
    alvo: { id: alvo.id, name: alvo.name },
    por: { id: chefe.id, name: chefe.name },
    motivo: "primeiro registro",
  });
  const segunda = await restricao.restringirAvaliador({
    reportId: r.id,
    companyId: empresa.id,
    alvo: { id: alvo.id, name: alvo.name },
    por: { id: chefe.id, name: chefe.name },
    motivo: "segundo registro, mais contexto",
  });

  assert.equal(primeira.inseriu, true);
  assert.equal(segunda.inseriu, false);
  assert.deepEqual(await bloqueadosDe(r.id), [alvo.id]);
  assert.equal((await eventosManuaisDe(r.id)).length, 2);
  assert.equal((await trilhaDe(r.id)).length, 1);
});

test("stand-by: a restrição que fecha o quadro devolve standby=true e a trilha avisa", async () => {
  const empresa = await novaEmpresa("Standby Ltda");
  const a = await novoAdmin(empresa.id, "Alice Prado");
  const b = await novoAdmin(empresa.id, "Bruno Sales");
  // Alice já impedida por outro dono; restringir Bruno esgota os avaliadores.
  const r = await novoRelato(empresa.id, [a.id]);

  const res = await restricao.restringirAvaliador({
    reportId: r.id,
    companyId: empresa.id,
    alvo: { id: b.id, name: b.name },
    por: { id: a.id, name: a.name },
    motivo: "também participou do ocorrido",
  });

  assert.equal(res.inseriu, true);
  assert.equal(res.standby, true);
  const trilha = await trilhaDe(r.id);
  assert.equal(trilha.length, 1);
  assert.ok(trilha[0]?.detail?.includes("stand-by"));
});
