// T2 — teste ESTÁTICO do isolamento do módulo src/lib/relatorio-fiscalizacao/
// (camada 2 do bloqueio estrutural — docs/relatorio-fiscalizacao-plano.md §3).
//
// Lê o código-fonte e falha se qualquer arquivo do diretório importar
// @/lib/caso/crypto, @/lib/caso/reports ou @/lib/caso/screening, ou contiver os tokens
// proibidos (decrypt, nomes de colunas cifradas, filename, incidentDate,
// accessPasswordHash…). `detail` só é permitido em transicoes.ts (o único
// leitor de AuditLog.detail). Também garante que a área pública /verificar,
// quando existir, não importe o prisma diretamente (só vê o DTO de
// buscarPorCodigoPublico).
//
// Canário de compilação (T5 do plano): além deste teste, selecao.ts tem
// asserções de tipo `SemProibidos<...>`; acrescentar `descriptionEnc: true`
// (ou qualquer chave de `Proibidos`, em qualquer nível) a uma seleção faz
// `npx tsc --noEmit -p .` e `npm run build` falharem com
// "Type 'true' is not assignable to type 'never'".
//
// Rodar: node --import tsx --test test/relatorio-fiscalizacao-fonte.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const RAIZ = path.join(__dirname, "..");
const MODULO = path.join(RAIZ, "src", "lib", "relatorio-fiscalizacao");
const VERIFICAR = path.join(RAIZ, "src", "app", "verificar");

const IMPORTS_PROIBIDOS = [
  "@/lib/caso/crypto",
  "./crypto",
  "../crypto",
  "/crypto",
  "@/lib/caso/reports",
  "@/lib/caso/screening",
  "@/lib/caso/screening-info",
  "@/lib/caso/ai-triage",
  "@/lib/caso/ai-triage-core",
  "@/lib/caso/attachments",
  "@/lib/caso/detalhe",
  "@/lib/caso/acesso",
];

// Tokens que não podem aparecer em NENHUM arquivo do módulo. `detail` fica
// fora desta lista e é tratado à parte (só transicoes.ts).
const TOKENS_PROIBIDOS = [
  "decrypt",
  "descriptionEnc",
  "locationEnc",
  "witnessesEnc",
  "evidenceEnc",
  "identityEnc",
  "screeningInfoEnc",
  "screeningBlockedIds",
  "bodyEnc",
  "filename",
  "incidentDate",
  "accessPasswordHash",
  "passwordHash",
  "reporterRelation",
  "internalNote",
  "InternalNote",
];

// Linhas de comentário são ignoradas na busca de tokens: os arquivos
// explicam por que NÃO leem esses campos, e o comentário não é código.
function semComentarios(fonte: string): string {
  return fonte
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .filter((l) => !l.trim().startsWith("//"))
    .join("\n");
}

function arquivosTs(dirRaiz: string): string[] {
  if (!fs.existsSync(dirRaiz)) return [];
  const saida: string[] = [];
  const pilha = [dirRaiz];
  while (pilha.length) {
    const d = pilha.pop()!;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) pilha.push(p);
      else if (/\.tsx?$/.test(e.name)) saida.push(p);
    }
  }
  return saida.sort();
}

const arquivosModulo = arquivosTs(MODULO);

test("o módulo existe e tem os arquivos previstos no plano", () => {
  const nomes = arquivosModulo.map((p) => path.basename(p));
  for (const esperado of [
    "selecao.ts",
    "transicoes.ts",
    "anonimizacao.ts",
    "codigo.ts",
    "canonico.ts",
    "guarda.ts",
    "snapshot.ts",
    "index.ts",
  ]) {
    assert.ok(nomes.includes(esperado), `falta ${esperado}`);
  }
});

test("nenhum arquivo do módulo importa crypto.ts, reports.ts, screening.ts ou afins", () => {
  for (const arq of arquivosModulo) {
    const fonte = semComentarios(fs.readFileSync(arq, "utf8"));
    const imports = [
      ...fonte.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g),
    ].map((m) => m[1]);
    for (const imp of imports) {
      for (const proibido of IMPORTS_PROIBIDOS) {
        assert.ok(
          !imp.endsWith(proibido) && imp !== proibido,
          `${path.relative(RAIZ, arq)} importa "${imp}" (proibido: ${proibido})`,
        );
      }
    }
    // Comentários também não devem trazer import de crypto (grep de auditoria).
    assert.ok(
      !/from\s+["'][^"']*\/crypto["']/.test(fs.readFileSync(arq, "utf8")),
      `${path.relative(RAIZ, arq)} menciona import de crypto`,
    );
  }
});

test("nenhum arquivo do módulo contém tokens de campos sensíveis (fora de comentários)", () => {
  for (const arq of arquivosModulo) {
    const fonte = semComentarios(fs.readFileSync(arq, "utf8"));
    for (const token of TOKENS_PROIBIDOS) {
      const re = new RegExp(`\\b${token}\\b`);
      // Exceção única e controlada: selecao.ts LISTA os nomes proibidos no
      // tipo `Proibidos` (é a whitelist negativa) — mas só dentro do union.
      if (path.basename(arq) === "selecao.ts") {
        const semTipoProibidos = fonte.replace(
          /export type Proibidos =[\s\S]*?;/,
          "",
        );
        assert.ok(
          !re.test(semTipoProibidos),
          `${path.relative(RAIZ, arq)} usa "${token}" fora do tipo Proibidos`,
        );
        continue;
      }
      assert.ok(
        !re.test(fonte),
        `${path.relative(RAIZ, arq)} contém "${token}"`,
      );
    }
  }
});

test("`detail` só aparece em transicoes.ts (e na whitelist de seleção que o entrega a ele)", () => {
  for (const arq of arquivosModulo) {
    const nome = path.basename(arq);
    if (nome === "transicoes.ts") continue;
    const fonte = semComentarios(fs.readFileSync(arq, "utf8"));
    if (nome === "selecao.ts") {
      // A seleção SELECAO_TRANSICAO precisa listar `detail: true` para o
      // Prisma entregá-lo ao parser — mas nada além disso.
      const ocorrencias = fonte.match(/\bdetail\b/g) ?? [];
      assert.equal(
        ocorrencias.length,
        1,
        "selecao.ts: `detail` só em SELECAO_TRANSICAO",
      );
      assert.match(fonte, /SELECAO_TRANSICAO = \{[^}]*detail: true/);
      continue;
    }
    if (nome === "emissao.ts") {
      // emissao.ts ESCREVE o detail dos próprios eventos de auditoria
      // (texto fixo, dentro de recordAudit) — nunca lê `.detail` nem o
      // seleciona do banco.
      assert.ok(!/\.detail\b/.test(fonte), "emissao.ts lê .detail");
      assert.ok(
        !/detail:\s*true/.test(fonte),
        "emissao.ts seleciona detail do banco",
      );
      const escritas = fonte.match(/\bdetail\b/g) ?? [];
      const dentroDeAudit =
        fonte.match(/recordAudit\(\s*\{[\s\S]*?\bdetail:/g) ?? [];
      assert.equal(
        escritas.length,
        dentroDeAudit.length,
        "emissao.ts: `detail` só como chave de recordAudit",
      );
      continue;
    }
    assert.ok(
      !/\bdetail\b/.test(fonte),
      `${path.relative(RAIZ, arq)} toca em detail`,
    );
  }
});

test("selecao.ts mantém as asserções de tipo (canário de compilação) e o tipo Proibidos completo", () => {
  const fonte = fs.readFileSync(path.join(MODULO, "selecao.ts"), "utf8");
  for (const c of [
    "SELECAO_CASO",
    "SELECAO_MENSAGEM",
    "SELECAO_ANEXO",
    "SELECAO_TRANSICAO",
    "SELECAO_EMPRESA",
    "SELECAO_CANAL",
  ]) {
    assert.match(
      fonte,
      new RegExp(`SemProibidos<typeof ${c}> = true`),
      `falta asserção para ${c}`,
    );
    assert.match(
      fonte,
      new RegExp(`export const ${c} = \\{`),
      `${c} deve ser constante exportada`,
    );
  }
  for (const campo of [
    "descriptionEnc",
    "locationEnc",
    "witnessesEnc",
    "evidenceEnc",
    "identityEnc",
    "screeningInfoEnc",
    "accessPasswordHash",
    "incidentDate",
    "bodyEnc",
    "filename",
    "mime",
    "email",
    "name",
    "sector",
  ]) {
    assert.match(
      fonte,
      new RegExp(`\\| "${campo}"`),
      `tipo Proibidos sem "${campo}"`,
    );
  }
});

test("toda consulta Prisma do módulo usa uma seleção whitelist (select: SELECAO_*) ou é contagem/gravação", () => {
  for (const arq of arquivosModulo) {
    const fonte = semComentarios(fs.readFileSync(arq, "utf8"));
    // Leituras: findMany / findUnique / findFirst precisam de `select:`.
    for (const m of fonte.matchAll(
      /prisma\.(\w+)\.(findMany|findUnique|findFirst|findUniqueOrThrow|findFirstOrThrow)\(([\s\S]*?)\n\s*\}\);/g,
    )) {
      const corpo = m[3];
      assert.ok(
        /select:\s*(SELECAO_\w+|\{)/.test(corpo),
        `${path.relative(RAIZ, arq)}: prisma.${m[1]}.${m[2]} sem select explícito`,
      );
      assert.ok(
        !/include:/.test(corpo),
        `${path.relative(RAIZ, arq)}: prisma.${m[1]}.${m[2]} usa include`,
      );
    }
    // Ninguém no módulo consulta mensagens, notas ou anexos diretamente:
    // eles só chegam aninhados em SELECAO_CASO.
    assert.ok(
      !/prisma\.(message|attachment|internalNote)\./.test(fonte),
      `${path.relative(RAIZ, arq)} consulta tabela sensível diretamente`,
    );
  }
});

test("a área pública /verificar (quando existir) não importa o prisma diretamente", () => {
  for (const arq of arquivosTs(VERIFICAR)) {
    const fonte = semComentarios(fs.readFileSync(arq, "utf8"));
    assert.ok(
      !/@\/lib\/db|from\s+["'][^"']*\/db["']|@prisma\/client/.test(fonte),
      `${path.relative(RAIZ, arq)} importa prisma`,
    );
    assert.ok(
      !/from\s+["'][^"']*\/crypto["']/.test(fonte),
      `${path.relative(RAIZ, arq)} importa crypto`,
    );
  }
});
