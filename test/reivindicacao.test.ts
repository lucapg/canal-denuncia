// Reivindicação de conta (cláusula 4.4 do Termo) num SQLite descartável:
// congelamento dos relatos anteriores e transferência de titularidade.
//
// O que estes testes protegem: o novo representante NÃO pode enxergar o
// conteúdo dos relatos que já existiam — quem criou a conta pode ser
// denunciante ou denunciado (parecer de 18/08/2026). O bloqueio reusa
// Report.screeningBlockedIds, que é o mesmo campo pelo qual o painel filtra
// listagem, dashboard, detalhe e anexos.
//
// Rodar: node --import tsx --test test/reivindicacao.test.ts

import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-reivindicacao-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
process.env.APP_ENCRYPTION_KEY = "0123456789abcdef".repeat(4);

type Prisma = typeof import("../src/lib/db").prisma;
type Mod = typeof import("../src/lib/backoffice/reivindicacao");
type Screening = typeof import("../src/lib/caso/screening");
let prisma: Prisma;
let mod: Mod;
let screening: Screening;
let seq = 0;

async function novaEmpresa(nome: string) {
  seq += 1;
  return prisma.company.create({
    data: { name: nome, slug: `empresa-${seq}-${Date.now()}`, status: "ACTIVE" },
  });
}

async function novoRelato(companyId: string, bloqueados: string[] = []) {
  seq += 1;
  return prisma.report.create({
    data: {
      companyId,
      protocol: `FS-TEST-${seq}-${Date.now()}`,
      accessPasswordHash: "hash",
      category: "ASSEDIO_MORAL",
      descriptionEnc: "cifrado",
      screeningBlockedIds:
        bloqueados.length > 0 ? JSON.stringify(bloqueados) : null,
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
  mod = await import("../src/lib/backoffice/reivindicacao");
  screening = await import("../src/lib/caso/screening");
});

after(async () => {
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("congelarRelatosExistentes: bloqueia todos, preserva bloqueios anteriores e é idempotente", async () => {
  const empresa = await novaEmpresa("Congelar Ltda");
  const outra = await novaEmpresa("Alheia Ltda");
  const jaBloqueado = "adm_antigo";
  const r1 = await novoRelato(empresa.id);
  const r2 = await novoRelato(empresa.id, [jaBloqueado]);
  const alheio = await novoRelato(outra.id);

  const n = await mod.congelarRelatosExistentes(empresa.id, "adm_novo");
  assert.equal(n, 2);
  assert.deepEqual(await bloqueadosDe(r1.id), ["adm_novo"]);
  // Não apaga o que a triagem já tinha bloqueado.
  assert.deepEqual(await bloqueadosDe(r2.id), [jaBloqueado, "adm_novo"]);
  // Não encosta em outra empresa.
  assert.deepEqual(await bloqueadosDe(alheio.id), []);

  // Rodar de novo não duplica nem conta de novo.
  assert.equal(await mod.congelarRelatosExistentes(empresa.id, "adm_novo"), 0);
  assert.deepEqual(await bloqueadosDe(r1.id), ["adm_novo"]);
});

test("transferirTitularidade: o novo ADMIN não enxerga NENHUM relato anterior", async () => {
  const empresa = await novaEmpresa("Transferida Ltda");
  const antigo = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: "quem-criou@exemplo.test",
      name: "Quem Criou",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  const anteriores = [
    await novoRelato(empresa.id),
    await novoRelato(empresa.id),
    await novoRelato(empresa.id),
  ];

  const r = await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Representante Legal",
    email: "legal@exemplo.test",
    revogarAtuais: true,
  });

  assert.equal(r.relatosCongelados, 3);
  assert.deepEqual(r.acessosRevogados, ["quem-criou@exemplo.test"]);
  for (const rel of anteriores) {
    assert.ok(
      (await bloqueadosDe(rel.id)).includes(r.adminId),
      "todo relato anterior tem de ficar bloqueado para o novo titular",
    );
  }

  // O vínculo antigo saiu; o novo é ADMIN da empresa.
  assert.equal(
    await prisma.admin.findUnique({ where: { id: antigo.id } }),
    null,
  );
  const novo = await prisma.admin.findUniqueOrThrow({
    where: { id: r.adminId },
  });
  assert.equal(novo.role, "ADMIN");
  assert.equal(novo.companyId, empresa.id);
  assert.equal(novo.email, "legal@exemplo.test");

  // Relato que chega DEPOIS da transferência é da nova gestão: não é congelado.
  const novoRelatoPosTransferencia = await novoRelato(empresa.id);
  assert.deepEqual(await bloqueadosDe(novoRelatoPosTransferencia.id), []);
});

test("transferirTitularidade: sem revogar, os acessos atuais continuam", async () => {
  const empresa = await novaEmpresa("Convivência Ltda");
  await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: "atual@exemplo.test",
      name: "Atual",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  const rel = await novoRelato(empresa.id);

  const r = await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Novo Titular",
    email: "novo@exemplo.test",
    revogarAtuais: false,
  });

  assert.deepEqual(r.acessosRevogados, []);
  assert.equal(await prisma.admin.count({ where: { companyId: empresa.id } }), 2);
  // O congelamento vale de qualquer forma — é a parte inegociável.
  assert.ok((await bloqueadosDe(rel.id)).includes(r.adminId));
});

test("transferirTitularidade: sessões do acesso revogado somem junto", async () => {
  const empresa = await novaEmpresa("Sessões Ltda");
  const antigo = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: "com-sessao@exemplo.test",
      name: "Com Sessão",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  await prisma.session.create({
    data: {
      adminId: antigo.id,
      token: `tok-${Date.now()}`,
      expiresAt: new Date(Date.now() + 3600_000),
    },
  });
  assert.equal(await prisma.session.count({ where: { adminId: antigo.id } }), 1);

  await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Titular Novo",
    email: "titular@exemplo.test",
    revogarAtuais: true,
  });

  // onDelete: Cascade — quem perdeu o vínculo perde a sessão aberta.
  assert.equal(await prisma.session.count({ where: { adminId: antigo.id } }), 0);
});
