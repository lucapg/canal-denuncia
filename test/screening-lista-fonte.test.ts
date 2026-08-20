// Canário ESTÁTICO da lista de bloqueios da triagem
// (Report.screeningBlockedIds): o read-modify-write que perdia bloqueio sob
// concorrência (12 de 30 execuções, check de 20/08/2026 — o avaliador ACUSADO
// abria a própria denúncia) não pode voltar em NENHUM escritor.
//
// Estático de propósito: o teste de comportamento não pega a regressão — a
// perda só aparece sob corrida real, e corrida forçada flakeia no runner do
// CI (54d728a → a7275fc). Aqui a exigência é sobre a FORMA: escrever a lista
// é privilégio de dois módulos, e sempre como statement atômico no banco.
//
// Rodar: node --import tsx --test test/screening-lista-fonte.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const RAIZ = path.join(__dirname, "..");
const SRC = path.join(RAIZ, "src");

// Os únicos módulos que podem ESCREVER a lista, cada um com o próprio
// statement atômico: as primitivas por relato (screening-lista.ts) e o
// congelamento em lote da reivindicação (por companyId + data).
const ESCRITORES_PERMITIDOS = new Set([
  "lib/caso/screening-lista.ts",
  "lib/backoffice/reivindicacao.ts",
]);

function arquivosDoSrc(): string[] {
  const achados: string[] = [];
  for (const e of fs.readdirSync(SRC, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!e.isFile() || !/\.(ts|tsx)$/.test(e.name)) continue;
    achados.push(path.relative(SRC, path.join(e.parentPath ?? e.path, e.name)));
  }
  return achados.sort();
}

test("ninguém grava a lista inteira do cliente (JSON.stringify sobre o campo)", () => {
  const infratores: string[] = [];
  for (const rel of arquivosDoSrc()) {
    const fonte = fs.readFileSync(path.join(SRC, rel), "utf8");
    if (/screeningBlockedIds:\s*JSON\.stringify/.test(fonte)) {
      infratores.push(rel);
    }
  }
  assert.deepEqual(
    infratores,
    [],
    `gravam a lista inteira do cliente — read-modify-write perde a escrita concorrente de outro dono: ${infratores.join(", ")}`,
  );
});

test("nenhuma escrita da lista via Prisma data: — só statement atômico", () => {
  // `data: { ... screeningBlockedIds ... }` é escrita via ORM: o valor foi
  // montado no cliente, então HOUVE um estado da lista fora do banco — mesmo
  // sem JSON.stringify aparente (variável, helper, spread). Leitura (`select`)
  // não usa `data:` e não casa aqui.
  const ESCRITA_ORM = /data:\s*\{[^}]*screeningBlockedIds/;
  const infratores: string[] = [];
  for (const rel of arquivosDoSrc()) {
    const fonte = fs.readFileSync(path.join(SRC, rel), "utf8");
    if (ESCRITA_ORM.test(fonte)) infratores.push(rel);
  }
  assert.deepEqual(
    infratores,
    [],
    `escrevem screeningBlockedIds pelo ORM (estado da lista montado no cliente): ${infratores.join(", ")}`,
  );
});

test("SET screeningBlockedIds (SQL cru) só nos dois escritores permitidos", () => {
  const infratores: string[] = [];
  for (const rel of arquivosDoSrc()) {
    if (ESCRITORES_PERMITIDOS.has(rel)) continue;
    const fonte = fs.readFileSync(path.join(SRC, rel), "utf8");
    if (/SET\s+screeningBlockedIds/i.test(fonte)) infratores.push(rel);
  }
  assert.deepEqual(
    infratores,
    [],
    `escrevem a lista por SQL fora dos escritores permitidos: ${infratores.join(", ")}`,
  );
});

function corpoDaFuncao(fonte: string, assinatura: string): string {
  const inicio = fonte.indexOf(assinatura);
  assert.notEqual(inicio, -1, `função não encontrada: ${assinatura}`);
  const resto = fonte.slice(inicio);
  const proximoExport = resto.indexOf("\nexport ");
  return proximoExport === -1 ? resto : resto.slice(0, proximoExport);
}

test("as primitivas mantêm a forma atômica (json_insert/json_group_array no banco)", () => {
  const fonte = fs.readFileSync(
    path.join(SRC, "lib/caso/screening-lista.ts"),
    "utf8",
  );

  const adicao = corpoDaFuncao(
    fonte,
    "export async function bloquearAvaliadores",
  );
  assert.match(
    adicao,
    /\$executeRaw`[\s\S]*UPDATE Report[\s\S]*json_insert/,
    "a adição precisa ser um UPDATE atômico com json_insert",
  );
  assert.match(
    adicao,
    /NOT EXISTS[\s\S]*json_each/,
    "a adição precisa ser idempotente (NOT EXISTS sobre json_each)",
  );

  const remocao = corpoDaFuncao(
    fonte,
    "export async function liberarAvaliador",
  );
  assert.match(
    remocao,
    /\$executeRaw`[\s\S]*UPDATE Report[\s\S]*json_group_array/,
    "a remoção precisa reconstruir a lista DENTRO do statement (json_group_array)",
  );
  assert.match(
    remocao,
    /AND EXISTS[\s\S]*json_each/,
    "a remoção só toca a linha se o id estiver na lista (EXISTS sobre json_each)",
  );
});
