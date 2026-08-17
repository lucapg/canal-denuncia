// Teste ESTÁTICO da promessa de anonimato (docs/anonimato.md): nada no canal
// do denunciante (src/app/c/**) lê a origem da requisição. O único módulo que
// lê IP é src/lib/client-key.ts — e ele não pode chegar lá nem por tabela:
// action-guards.ts (usado pelas actions de /c) também não pode importá-lo.
//
// Rodar: node --import tsx --test test/anonimato-fonte.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const RAIZ = path.join(__dirname, "..");
const CANAL = path.join(RAIZ, "src", "app", "c");
const GUARDS = path.join(RAIZ, "src", "lib", "action-guards.ts");

function arquivos(dir: string): string[] {
  const out: string[] = [];
  for (const nome of fs.readdirSync(dir)) {
    const p = path.join(dir, nome);
    if (fs.statSync(p).isDirectory()) out.push(...arquivos(p));
    else if (/\.tsx?$/.test(nome)) out.push(p);
  }
  return out;
}

const PROIBIDOS = ["client-key", "x-forwarded-for", "cf-connecting-ip"];

test("src/app/c/** não importa client-key nem lê cabeçalhos de origem", () => {
  for (const arq of arquivos(CANAL)) {
    const src = fs.readFileSync(arq, "utf8");
    for (const token of PROIBIDOS) {
      assert.ok(
        !src.includes(token),
        `${path.relative(RAIZ, arq)} contém "${token}"`,
      );
    }
  }
});

test("action-guards.ts (importado por /c) não importa client-key", () => {
  const src = fs.readFileSync(GUARDS, "utf8");
  assert.ok(!/from\s+["'][^"']*client-key["']/.test(src));
});
