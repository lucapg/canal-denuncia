// Teste ESTÁTICO do chokepoint da reivindicação (cláusula 4.4): todo vínculo de
// Admin criado depois de uma conta ser reivindicada tem de nascer sem alcance
// ao que é anterior à transferência.
//
// Por que estático: o congelamento é aplicado numa função
// (criarVinculoRespeitandoReivindicacao) que /admin/usuarios chama. Um teste de
// comportamento exercita a função, mas NÃO impede alguém de voltar a criar
// Admin direto com prisma.admin.create noutro lugar — e aí o bypass volta em
// silêncio. Foi exatamente o que o check de 18/08/2026 mostrou: apagar a
// chamada da action deixava a suíte inteira verde.
//
// Regra: só dois módulos podem criar vínculo de Admin —
//   - src/lib/backoffice/reivindicacao.ts, o chokepoint (e ele congela);
//   - src/lib/signup/provisioning.ts, o cadastro da empresa nova (não há
//     relato anterior nem reivindicação possível: a conta nasce ali).
//
// Rodar: node --import tsx --test test/reivindicacao-fonte.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const RAIZ = path.join(__dirname, "..");
const SRC = path.join(RAIZ, "src");

const PERMITIDOS = new Set([
  "lib/backoffice/reivindicacao.ts",
  "lib/signup/provisioning.ts",
]);

// `admin.create(` cobre prisma.admin.create e tx.admin.create.
const CRIA_VINCULO = /\badmin\.create\s*\(/;

function arquivosDoSrc(): string[] {
  const achados: string[] = [];
  for (const e of fs.readdirSync(SRC, { recursive: true, withFileTypes: true })) {
    if (!e.isFile() || !/\.(ts|tsx)$/.test(e.name)) continue;
    achados.push(
      path.relative(SRC, path.join(e.parentPath ?? e.path, e.name)),
    );
  }
  return achados.sort();
}

test("só o chokepoint e o cadastro de empresa criam vínculo de Admin", () => {
  const infratores: string[] = [];
  for (const rel of arquivosDoSrc()) {
    if (PERMITIDOS.has(rel)) continue;
    const fonte = fs.readFileSync(path.join(SRC, rel), "utf8");
    // Tipos não criam nada: `ReturnType<typeof prisma.admin.create>`.
    const semTipos = fonte.replace(/typeof\s+prisma\.admin\.create/g, "");
    if (CRIA_VINCULO.test(semTipos)) infratores.push(rel);
  }
  assert.deepEqual(
    infratores,
    [],
    `criam vínculo de Admin fora do chokepoint (o congelamento da cláusula 4.4 não seria aplicado): ${infratores.join(", ")}`,
  );
});

test("a criação de usuário do painel passa pelo chokepoint", () => {
  const action = fs.readFileSync(
    path.join(SRC, "app/admin/usuarios/actions.ts"),
    "utf8",
  );
  assert.match(
    action,
    /criarVinculoRespeitandoReivindicacao\(/,
    "createUser precisa criar o vínculo pelo chokepoint que congela o que é anterior à reivindicação",
  );
});

test("o chokepoint congela dentro da mesma transação da criação", () => {
  const fonte = fs.readFileSync(
    path.join(SRC, "lib/backoffice/reivindicacao.ts"),
    "utf8",
  );
  const corpo = fonte.slice(
    fonte.indexOf("export async function criarVinculoRespeitandoReivindicacao"),
  );
  assert.match(corpo, /prisma\.\$transaction/);
  assert.match(corpo, /tx\.admin\.create/);
  assert.match(corpo, /congelarAnterioresAoMarcoNaTx\(\s*tx/);
});
