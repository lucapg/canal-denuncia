// Aceite do Termo de Adesão no painel (src/lib/termo/aceite.ts) num SQLite
// descartável, no padrão do canário: registrarAceiteTermo atualiza
// Company.termsVersion/termsAcceptedAt e grava TERMO_ACEITO com ator e
// versão substituída; estadoTermoDaEmpresa reflete antes/depois. A empresa
// nasce sem aceite porque o registro tem uma versão só (v1) — não existe
// "versão anterior" para semear.
//
// Rodar: node --import tsx --test test/terms-accept.test.ts

import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-termo-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
process.env.APP_ENCRYPTION_KEY = "0123456789abcdef".repeat(4);

type Prisma = typeof import("../src/lib/db").prisma;
type Mod = typeof import("../src/lib/termo/aceite");
type Terms = typeof import("../src/lib/termo/versoes");
let prisma: Prisma;
let mod: Mod;
let terms: Terms;
let companyId: string;
let adminId: string;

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
  mod = await import("../src/lib/termo/aceite");
  terms = await import("../src/lib/termo/versoes");

  const company = await prisma.company.create({
    data: {
      name: "Empresa Termo Ltda",
      slug: "empresa-termo",
      status: "ACTIVE",
      // Sem aceite registrado: com o Termo consolidado na primeira versão
      // (v1), é o estado que caracteriza uma empresa desatualizada.
      termsVersion: null,
      termsAcceptedAt: null,
    },
  });
  companyId = company.id;
  const admin = await prisma.admin.create({
    data: {
      companyId,
      email: "adm@empresa-termo.test",
      name: "Ana Administradora",
      passwordHash: "x",
      role: "ADMIN",
    },
  });
  adminId = admin.id;
});

after(async () => {
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("estadoTermoDaEmpresa: empresa sem aceite está desatualizada; a v1 não é material, então não bloqueia", async () => {
  const e = await mod.estadoTermoDaEmpresa(
    companyId,
    new Date("2026-08-20T12:00:00Z"),
  );
  assert.equal(e.termsVersion, null);
  assert.equal(e.desatualizado, true);
  assert.equal(e.materialEmVigor, null);
  // Empresa inexistente: tolerância dos guards — nada pendente.
  const x = await mod.estadoTermoDaEmpresa("nao-existe");
  assert.equal(x.desatualizado, false);
  assert.equal(x.materialEmVigor, null);
});

test("registrarAceiteTermo: atualiza campos e grava TERMO_ACEITO com ator e versão substituída", async () => {
  const agora = new Date("2026-08-20T15:30:00.000Z");
  const r = await mod.registrarAceiteTermo(
    companyId,
    {
      id: adminId,
      name: "Ana Administradora",
      email: "adm@empresa-termo.test",
    },
    agora,
  );
  assert.equal(r.versaoAnterior, null);
  assert.equal(r.versaoNova, terms.CURRENT_TERMS_VERSION);

  const c = await prisma.company.findUniqueOrThrow({
    where: { id: companyId },
  });
  assert.equal(c.termsVersion, terms.CURRENT_TERMS_VERSION);
  assert.equal(c.termsAcceptedAt?.toISOString(), agora.toISOString());

  const logs = await prisma.auditLog.findMany({
    where: { companyId, action: "TERMO_ACEITO" },
  });
  assert.equal(logs.length, 1);
  const log = logs[0];
  assert.equal(log.actorType, "ADMIN");
  assert.equal(log.actorId, adminId);
  assert.equal(log.actorLabel, "Ana Administradora");
  assert.equal(
    log.detail,
    `Termo de Adesão ${terms.CURRENT_TERMS_VERSION} aceito no painel em ${agora.toISOString()} por Ana Administradora (adm@empresa-termo.test), substituindo nenhuma versão registrada.`,
  );

  const e = await mod.estadoTermoDaEmpresa(companyId);
  assert.equal(e.desatualizado, false);
  assert.equal(e.materialEmVigor, null);
});

test("registrarAceiteTermo: empresa inexistente lança e nada é gravado", async () => {
  await assert.rejects(
    mod.registrarAceiteTermo("nao-existe", {
      id: "a",
      name: "A",
      email: "a@a.test",
    }),
    /Empresa não encontrada/,
  );
  assert.equal(
    await prisma.auditLog.count({ where: { companyId: "nao-existe" } }),
    0,
  );
});
