// Teste ESTÁTICO da promessa de anonimato (docs/anonimato.md): nada no canal
// do denunciante (src/app/c/**) lê a origem da requisição — nem diretamente,
// nem por tabela. Sem bundler: lê os arquivos, resolve os imports `@/…` e
// relativos até 3 níveis a partir de src/app/c/** e falha se algum módulo
// alcançado (1) for src/lib/client-key.ts — o único que lê IP —, (2) ler
// cabeçalhos de origem (x-forwarded-for, cf-connecting-ip, x-real-ip,
// user-agent, `req.ip`, `remoteAddress`) ou (3) importar `userAgent` de
// next/server. `headers()` de next/headers só é problema se o mesmo módulo
// tocar num desses cabeçalhos (public-url.ts lê só host/proto).
//
// Rodar: node --import tsx --test test/anonimato-fonte.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const RAIZ = path.join(__dirname, "..");
const SRC = path.join(RAIZ, "src");
const CANAL = path.join(SRC, "app", "c");
const GUARDS = path.join(SRC, "lib", "action-guards.ts");
// Sem teto de profundidade: o BFS varre o fecho transitivo inteiro (o grafo
// real tem 3 níveis hoje; um quarto amanhã não pode escapar da verificação).

function arquivos(dir: string): string[] {
  const out: string[] = [];
  for (const nome of fs.readdirSync(dir)) {
    const p = path.join(dir, nome);
    if (fs.statSync(p).isDirectory()) out.push(...arquivos(p));
    else if (/\.tsx?$/.test(nome)) out.push(p);
  }
  return out;
}

const rel = (p: string) => path.relative(RAIZ, p);

// Cabeçalhos/propriedades que identificam a origem — proibidos em qualquer
// módulo alcançável a partir do canal.
const PROIBIDOS: { nome: string; re: RegExp }[] = [
  { nome: "client-key", re: /client-key/ },
  { nome: "x-forwarded-for", re: /x-forwarded-for/i },
  { nome: "cf-connecting-ip", re: /cf-connecting-ip/i },
  { nome: "x-real-ip", re: /x-real-ip/i },
  { nome: "user-agent", re: /["'`]user-agent["'`]/i },
  { nome: "req.ip", re: /\b(req|request)\.ip\b/ },
  { nome: "remoteAddress", re: /remoteAddress/ },
  {
    nome: "userAgent de next/server",
    re: /import\s*(?:type\s*)?\{[^}]*\buserAgent\b[^}]*\}\s*from\s*["']next\/server["']/,
  },
];

// Especificadores importados por um arquivo: `import … from "x"`,
// `export … from "x"`, `import("x")` e `require("x")`.
function especificadores(src: string): string[] {
  const out = new Set<string>();
  const re =
    /(?:import|export)\s+(?:type\s+)?(?:[\w*{}\s,$]+\s+from\s+)?["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)|require\(\s*["']([^"']+)["']\s*\)/g;
  for (const m of src.matchAll(re)) out.add(m[1] ?? m[2] ?? m[3]);
  return [...out];
}

// Resolve um especificador para um arquivo em src/ (ou null para pacotes de
// node_modules e caminhos fora de src/).
function resolver(spec: string, deArquivo: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = path.join(SRC, spec.slice(2));
  else if (spec.startsWith("."))
    base = path.resolve(path.dirname(deArquivo), spec);
  else return null;
  const candidatos = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
  ];
  for (const c of candidatos) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  return null;
}

// Módulos alcançáveis a partir de `raiz` (fecho transitivo completo), com a
// cadeia de imports que levou a cada um (para a mensagem de erro).
function alcancaveis(raiz: string): Map<string, string[]> {
  const vistos = new Map<string, string[]>([[raiz, [raiz]]]);
  let fronteira = [raiz];
  while (fronteira.length) {
    const proxima: string[] = [];
    for (const arq of fronteira) {
      const src = fs.readFileSync(arq, "utf8");
      for (const spec of especificadores(src)) {
        const alvo = resolver(spec, arq);
        if (!alvo || vistos.has(alvo)) continue;
        vistos.set(alvo, [...(vistos.get(arq) ?? []), alvo]);
        proxima.push(alvo);
      }
    }
    fronteira = proxima;
  }
  return vistos;
}

// Comentários fora: um "// ver client-key.ts" explicando a regra não é uma
// leitura de IP. (Remoção simples de // e /* */ — basta para código-fonte
// nosso, que não tem "//" dentro de strings relevantes a estes padrões.)
function semComentarios(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
}

function violacoes(arq: string): string[] {
  const src = semComentarios(fs.readFileSync(arq, "utf8"));
  const achados = PROIBIDOS.filter((p) => p.re.test(src)).map((p) => p.nome);
  if (path.basename(arq) === "client-key.ts")
    achados.unshift("é o client-key.ts");
  return achados;
}

test("src/app/c/** não lê IP/UA nem importa client-key (direta ou transitivamente, 3 níveis)", () => {
  const modulos = new Map<string, string[]>();
  for (const arq of arquivos(CANAL)) {
    for (const [mod, cadeia] of alcancaveis(arq)) {
      if (!modulos.has(mod)) modulos.set(mod, cadeia);
    }
  }
  // Sanidade: a varredura chegou de fato à lib (não está vazia por engano).
  const libs = [...modulos.keys()].filter((m) =>
    m.startsWith(path.join(SRC, "lib")),
  );
  assert.ok(
    libs.length >= 5,
    `poucos módulos de src/lib alcançados: ${libs.length}`,
  );
  assert.ok(
    modulos.has(path.join(SRC, "lib", "caso", "reports.ts")),
    "src/lib/caso/reports.ts deveria ser alcançável a partir de src/app/c",
  );

  const erros: string[] = [];
  for (const [mod, cadeia] of modulos) {
    const v = violacoes(mod);
    if (v.length) {
      erros.push(
        `${rel(mod)}: ${v.join(", ")} (via ${cadeia.map(rel).join(" → ")})`,
      );
    }
  }
  assert.deepEqual(erros, []);
});

test("action-guards.ts (importado por /c) não importa client-key", () => {
  const src = fs.readFileSync(GUARDS, "utf8");
  assert.ok(!/from\s+["'][^"']*client-key["']/.test(src));
});

test("o detector reconhece os padrões proibidos (autoteste)", () => {
  const casos: [string, string][] = [
    [
      'import { headers } from "next/headers"; headers().get("x-forwarded-for")',
      "x-forwarded-for",
    ],
    ['req.headers["cf-connecting-ip"]', "cf-connecting-ip"],
    ['h.get("X-Real-IP")', "x-real-ip"],
    ["const ua = h.get('user-agent')", "user-agent"],
    ["const ip = req.ip ?? null", "req.ip"],
    ["request.ip", "req.ip"],
    ["socket.remoteAddress", "remoteAddress"],
    ['import { userAgent } from "next/server"', "userAgent de next/server"],
    [
      'import { NextResponse, userAgent } from "next/server"',
      "userAgent de next/server",
    ],
    ['import { clientKey } from "@/lib/auth/client-key"', "client-key"],
  ];
  for (const [trecho, esperado] of casos) {
    const p = PROIBIDOS.find((x) => x.nome === esperado);
    assert.ok(
      p && p.re.test(trecho),
      `não detectou "${esperado}" em: ${trecho}`,
    );
  }
  // E não dispara à toa: userAgent de outro pacote e headers() só para host.
  const inocentes = [
    'import { userAgent } from "./meu-modulo"',
    'import { headers } from "next/headers"; (await headers()).get("host")',
    "const shipped = 3; // ipsum",
  ];
  for (const trecho of inocentes) {
    for (const p of PROIBIDOS) {
      assert.ok(!p.re.test(trecho), `falso positivo "${p.nome}" em: ${trecho}`);
    }
  }
});
