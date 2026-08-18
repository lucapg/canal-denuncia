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
type Cripto = typeof import("../src/lib/caso/crypto");
type Detalhe = typeof import("../src/lib/caso/detalhe");
let prisma: Prisma;
let mod: Mod;
let screening: Screening;
let cripto: Cripto;
let detalhe: Detalhe;
let seq = 0;

// Abrir o caso pela MESMA função do painel (carregarCasoParaPainel → casoAcessivel
// → decrypt). É o que o teste anterior não fazia: ele conferia a forma do dado
// (a lista de ids bloqueados) e teria passado verde com um vazamento real de
// conteúdo — foi o próprio check de 18/08/2026 que apontou isso.
async function abrePeloPainel(
  reportId: string,
  adminId: string,
  companyId: string,
) {
  return detalhe.carregarCasoParaPainel(reportId, {
    id: adminId,
    name: "Quem Abre",
    companyId,
  });
}

async function novaEmpresa(nome: string) {
  seq += 1;
  return prisma.company.create({
    data: {
      name: nome,
      slug: `empresa-${seq}-${Date.now()}`,
      status: "ACTIVE",
    },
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
      descriptionEnc: cripto.encrypt(`SEGREDO-${seq}: relato anterior`),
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
  cripto = await import("../src/lib/caso/crypto");
  detalhe = await import("../src/lib/caso/detalhe");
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

test("transferirTitularidade: o novo ADMIN não LÊ nenhum relato anterior (pelo painel)", async () => {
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

  // A garantia de verdade: abrir cada caso pela função do painel devolve null.
  for (const rel of anteriores) {
    assert.equal(
      await abrePeloPainel(rel.id, r.adminId, empresa.id),
      null,
      "o novo titular não pode abrir relato anterior à transferência",
    );
    assert.ok((await bloqueadosDe(rel.id)).includes(r.adminId));
  }

  // E o controle negativo: um avaliador NÃO congelado lê o conteúdo, o que
  // prova que o null acima é o bloqueio agindo, não um caso quebrado.
  const outro = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `controle-${Date.now()}@exemplo.test`,
      name: "Controle",
      role: "GESTOR",
      passwordHash: "hash",
    },
  });
  const aberto = await abrePeloPainel(anteriores[0].id, outro.id, empresa.id);
  assert.ok(aberto, "avaliador sem bloqueio abre o caso");
  assert.match(aberto.relato.descricao, /SEGREDO-/);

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
  assert.equal(
    await prisma.admin.count({ where: { companyId: empresa.id } }),
    2,
  );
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
  assert.equal(
    await prisma.session.count({ where: { adminId: antigo.id } }),
    1,
  );

  await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Titular Novo",
    email: "titular@exemplo.test",
    revogarAtuais: true,
  });

  // onDelete: Cascade — quem perdeu o vínculo perde a sessão aberta.
  assert.equal(
    await prisma.session.count({ where: { adminId: antigo.id } }),
    0,
  );
});

test("o titular congelado não escapa criando outro usuário (o marco é a data)", async () => {
  // O furo da primeira versão: o congelamento era por Admin.id, o titular é
  // ADMIN e pode criar usuários em /admin/usuarios — e a re-triagem de lá só
  // bloqueia relato que CITE o novo usuário. Bastavam dois cliques.
  const empresa = await novaEmpresa("Bypass Ltda");
  const anterior = await novoRelato(empresa.id);

  const r = await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Titular",
    email: "titular-bypass@exemplo.test",
    revogarAtuais: true,
  });
  assert.equal(await abrePeloPainel(anterior.id, r.adminId, empresa.id), null);

  // Agora o titular cria um segundo usuário — é o que createUser faz, e ele
  // passou a chamar congelarRelatosAnterioresAoMarco.
  const laranja = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: "laranja@exemplo.test",
      name: "Segundo Usuário",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  const congelados = await mod.congelarRelatosAnterioresAoMarco(
    empresa.id,
    laranja.id,
  );

  assert.equal(congelados, 1);
  assert.equal(
    await abrePeloPainel(anterior.id, laranja.id, empresa.id),
    null,
    "usuário criado DEPOIS da reivindicação não pode ler relato anterior a ela",
  );

  // Excluir-se e recadastrar também não devolve acesso: o id muda, a data não.
  await prisma.admin.delete({ where: { id: r.adminId } });
  const recadastrado = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: "titular-bypass@exemplo.test",
      name: "Titular De Novo",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  await mod.congelarRelatosAnterioresAoMarco(empresa.id, recadastrado.id);
  assert.equal(
    await abrePeloPainel(anterior.id, recadastrado.id, empresa.id),
    null,
  );

  // O que chega DEPOIS da reivindicação é da nova gestão e continua visível.
  const novo = await novoRelato(empresa.id);
  assert.equal(
    await mod.congelarRelatosAnterioresAoMarco(empresa.id, laranja.id),
    0,
  );
  assert.ok(await abrePeloPainel(novo.id, laranja.id, empresa.id));
});

test("sem reivindicação registrada, congelarRelatosAnterioresAoMarco é no-op", async () => {
  const empresa = await novaEmpresa("Normal Ltda");
  const rel = await novoRelato(empresa.id);
  const admin = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `normal-${Date.now()}@exemplo.test`,
      name: "Avaliador Normal",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  assert.equal(
    await mod.congelarRelatosAnterioresAoMarco(empresa.id, admin.id),
    0,
  );
  assert.ok(await abrePeloPainel(rel.id, admin.id, empresa.id));
});
