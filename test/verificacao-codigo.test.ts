// T4 — código público de verificação e consulta pública (/verificar).
// gerarCodigo (comprimento, alfabeto, sem colisão em 1.000), normalizarCodigo
// (espaços, hífens, minúsculas, prefixo, 0/1), buscarPorCodigoPublico devolve
// só o DTO público (sem solicitante/destinatário/bytes) e null para
// inexistente/inválido; revogado sinalizado. SQLite descartável.
//
// Rodar: node --import tsx --test test/verificacao-codigo.test.ts

import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-verificar-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
process.env.APP_ENCRYPTION_KEY = "89abcdef01234567".repeat(4);

type Prisma = typeof import("../src/lib/db").prisma;
type Mod = typeof import("../src/lib/relatorio-fiscalizacao");
let prisma: Prisma;
let mod: Mod;
let empresaId: string;

before(async () => {
  execFileSync("npx", ["prisma", "db", "push", "--skip-generate", "--accept-data-loss"], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, CHECKPOINT_DISABLE: "1" },
    stdio: "ignore",
  });
  ({ prisma } = await import("../src/lib/db"));
  mod = await import("../src/lib/relatorio-fiscalizacao");
  const empresa = await prisma.company.create({
    data: {
      name: "Verificável Ltda",
      slug: "verificavel",
      cnpj: "22.333.444/0001-55",
      termsVersion: "v9",
      termsAcceptedAt: new Date("2026-08-12T10:00:00Z"),
      createdAt: new Date("2026-02-01T10:00:00Z"),
    },
  });
  empresaId = empresa.id;
  await prisma.channel.create({ data: { companyId: empresa.id, slug: "verificavel", name: "Principal" } });
});

after(async () => {
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

test("gerarCodigo: formato FS-XXXXX-XXXXX-XXXXX-XXXXX, alfabeto sem ambiguidade, 1.000 sem colisão", () => {
  const vistos = new Set<string>();
  for (let i = 0; i < 1000; i++) {
    const c = mod.gerarCodigo();
    assert.match(c, /^FS-[A-Z2-9]{5}-[A-Z2-9]{5}-[A-Z2-9]{5}-[A-Z2-9]{5}$/);
    assert.ok(mod.codigoValido(c));
    for (const ch of c.replace(/^FS-/, "").replace(/-/g, "")) assert.ok(ALFABETO.includes(ch), `char ${ch}`);
    assert.ok(!/[01IO]/.test(c.slice(3)), "sem 0/1/I/O");
    vistos.add(c);
  }
  assert.equal(vistos.size, 1000);
});

test("normalizarCodigo: aceita minúsculas, espaços, sem hífens, sem prefixo; recusa o resto", () => {
  const c = "FS-ABCDE-FGHJK-LMNPQ-RSTUV";
  assert.equal(mod.normalizarCodigo(c), c);
  assert.equal(mod.normalizarCodigo("fs-abcde-fghjk-lmnpq-rstuv"), c);
  assert.equal(mod.normalizarCodigo("  ABCDE FGHJK LMNPQ RSTUV "), c);
  assert.equal(mod.normalizarCodigo("ABCDEFGHJKLMNPQRSTUV"), c);
  assert.equal(mod.normalizarCodigo("fs abcde.fghjk_lmnpq-rstuv"), c);
  assert.equal(mod.normalizarCodigo("FS-ABCDE-FGHJK-LMNPQ-RSTU2"), "FS-ABCDE-FGHJK-LMNPQ-RSTU2");
  // 0/O/1/I não existem no alfabeto: código com eles é inválido.
  for (const ruim of ["FS-ABCDE-FGH1K-LMNPQ-RSTUV", "FS-ABCDE-FGH0K-LMNPQ-RSTUV", "FS-ABCDE-FGHIK-LMNPQ-RSTUV", "FS-ABCDE-FGHOK-LMNPQ-RSTUV", "", "FS-ABCDE", "FS-ABCDE-FGHJK-LMNPQ-RSTU", "FS-ABCDE-FGHJK-LMNPQ-RSTUVW", "FS-ABCDE-FGHJK-LMNPQ-RSTU!", "'; DROP TABLE --", "FS-ÁBCDE-FGHJK-LMNPQ-RSTUV"]) {
    assert.equal(mod.normalizarCodigo(ruim), null, JSON.stringify(ruim));
  }
  assert.equal(mod.normalizarCodigo(undefined as unknown as string), null);
});

test("buscarPorCodigoPublico: DTO público sem solicitante/destinatário/bytes; null para inválido/inexistente; revogado sinalizado", async () => {
  const agora = new Date("2026-08-16T12:00:00Z");
  const r = await mod.emitirRelatorio({
    companyId: empresaId,
    periodo: { inicioDia: "2026-02-01", fimDia: "2026-08-16" },
    solicitanteTipo: "ORGAO_FISCALIZADOR",
    solicitante: "SEGREDO-SOLICITANTE ofício 9",
    destinatario: "SEGREDO-DESTINATARIO",
    urlBase: "https://farolseguro.test",
    agora,
  });
  const v = await mod.buscarPorCodigoPublico(r.codigo);
  assert.ok(v);
  assert.deepEqual(Object.keys(v).sort(), [
    "codigo", "conteudoHash", "csvHash", "emitidoEm", "emitidoPor", "empresaCnpj", "empresaNome",
    "pdfHash", "periodoFimDia", "periodoInicioDia", "revogadoEm", "solicitanteTipo", "totalCasos",
  ]);
  const json = JSON.stringify(v);
  assert.ok(!json.includes("SEGREDO"), "solicitante/destinatário não são públicos");
  assert.equal(v.codigo, r.codigo);
  assert.equal(v.empresaNome, "Verificável Ltda");
  assert.equal(v.empresaCnpj, "22.333.444/0001-55");
  assert.equal(v.periodoInicioDia, "2026-02-01");
  assert.equal(v.periodoFimDia, "2026-08-16");
  assert.equal(v.emitidoEm.getTime(), agora.getTime());
  assert.equal(v.emitidoPor.cnpj, "68.375.028/0001-47");
  assert.equal(v.solicitanteTipo, "ORGAO_FISCALIZADOR");
  assert.equal(v.totalCasos, 0);
  assert.equal(v.conteudoHash, r.conteudoHash);
  assert.equal(v.pdfHash, r.pdfHash);
  assert.equal(v.csvHash, r.csvHash);
  assert.equal(v.revogadoEm, null);

  // Aceita o que o humano digita.
  assert.equal((await mod.buscarPorCodigoPublico(r.codigo.toLowerCase().replace(/-/g, " ")))?.codigo, r.codigo);
  assert.equal((await mod.buscarPorCodigoPublico(r.codigo.slice(3).replace(/-/g, "")))?.codigo, r.codigo);
  // Inválido e inexistente: mesma resposta (null).
  assert.equal(await mod.buscarPorCodigoPublico("nada"), null);
  assert.equal(await mod.buscarPorCodigoPublico("FS-ABCDE-FGHJK-LMNPQ-RSTUV"), null);
  assert.equal(await mod.buscarPorCodigoPublico(""), null);

  await mod.revogarRelatorio({ id: r.id, motivo: "teste", companyId: empresaId, agora });
  const rev = await mod.buscarPorCodigoPublico(r.codigo);
  assert.equal(rev?.revogadoEm?.getTime(), agora.getTime());
  assert.equal(rev?.pdfHash, r.pdfHash, "hashes seguem disponíveis para conferência");
});
