import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const ROOT = resolve(import.meta.dirname, "..");

// Toda a copy que fala com quem ainda não é cliente. Seções da landing entram
// pelo diretório inteiro: seção nova nasce coberta, sem depender de alguém
// lembrar de listá-la aqui.
const COPY_FILES = [
  ...readdirSync(resolve(ROOT, "src/app/_sections"))
    .filter((f) => f.endsWith(".tsx"))
    .map((f) => `src/app/_sections/${f}`),
  "src/app/diagnostico/Quiz.tsx",
  "src/app/base-legal/page.tsx",
  "src/content/landing.ts",
  "src/app/blog/[slug]/page.tsx",
  "src/app/blog/posts.ts",
  "src/app/comecar/page.tsx",
  "src/app/demo/page.tsx",
  "src/app/page.tsx",
];

// A régua é docs/trafego/copy-sem-parecer-juridico.md. Os padrões abaixo não
// listam as frases que já saíram: descrevem a FAMÍLIA de claim que a régua
// proíbe. Em 04/08/2026 uma varredura por palavra ("multa", "R$") deu tudo
// limpo enquanto nove anúncios diziam a mesma coisa com outras palavras — é
// esse erro que este teste existe para não repetir.
const PROHIBITED_COPY: { pattern: RegExp; familia: string }[] = [
  // Família 1 — conclusão sobre a situação jurídica de quem lê.
  {
    pattern: /sua empresa (é|e|está|esta) (obrigada|irregular)/i,
    familia: "veredito sobre o leitor",
  },
  {
    pattern:
      /você (é|e|está|esta) (obrigad[oa]|irregular|em situação irregular)/i,
    familia: "veredito sobre o leitor",
  },
  {
    pattern:
      /(não sabe se|descubra se) (a sua|sua|você) (empresa )?(é|e) obrigad/i,
    familia: "veredito sobre o leitor",
  },
  {
    pattern: /\bregulariz(e|ar|e-se|ação|acao)\b/i,
    familia: "pressupõe que o leitor está irregular",
  },
  {
    pattern: /a exigência está atendida|exigência atendida/i,
    familia: "declara conformidade pelo cliente",
  },

  // Família 2 — promessa de resultado jurídico.
  {
    pattern:
      /(fica|fique|entra|entregamos|garantimos|garanta)\s+(em\s+)?conformidade/i,
    familia: "promessa de conformidade",
  },
  {
    pattern: /cumpr[ae]\s+a\s+(NR-?1|Lei\s*14\.457)/i,
    familia: "promessa de conformidade",
  },
  {
    pattern:
      /(cobre|atende|resolve)\s+(o\s+)?(que\s+)?a\s+(lei|norma|NR-?1)\s+(exige|pede)/i,
    familia: "promessa de conformidade",
  },
  {
    pattern: /um único canal cobre as três frentes/i,
    familia: "promessa de conformidade",
  },
  {
    pattern: /cobre o núcleo do que a fiscalização espera/i,
    familia: "promessa de conformidade",
  },

  // Família 3 — multa e autuação com cifra ou promessa de evitar (regra 1).
  {
    pattern:
      /(evite|evita|sem risco de|livre de|escape d[ae])\s+(a\s+)?(multa|autuação|autuacao)/i,
    familia: "promessa de evitar sanção",
  },
  {
    pattern: /multa\s+(de|até|ate|a partir de)\s*R\$/i,
    familia: "valor de multa",
  },
  {
    pattern: /R\$\s?[\d.,]+\s*(mil|milhõe?s?|milhoes?)\s+(de\s+)?multa/i,
    familia: "valor de multa",
  },

  // Família 4 — a NR-1 fala em "procedimentos", não em "canal de denúncias".
  {
    pattern: /NR-?1[^.]{0,80}exige[^.]{0,60}canal/i,
    familia: "atribui à NR-1 a palavra 'canal'",
  },
  {
    pattern: /canal[^.]{0,60}exigido pela NR-?1/i,
    familia: "atribui à NR-1 a palavra 'canal'",
  },
];

// Só o que o visitante lê. Comentários saem antes da varredura: eles citam de
// propósito as frases banidas para registrar por que saíram — e um teste que
// enxerga comentário fica verde por causa de uma justificativa em vez da copy
// (foi o que aconteceu com a ressalva "caso concreto" do diagnóstico).
function source(path: string): string {
  return readFileSync(resolve(ROOT, path), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^[ \t]*\/\/.*$/gm, " ");
}

test("copy pública não publica vereditos ou promessas jurídicas categóricas", () => {
  for (const path of COPY_FILES) {
    const text = source(path);
    for (const { pattern, familia } of PROHIBITED_COPY) {
      assert.doesNotMatch(
        text,
        pattern,
        `${path} voltou a publicar claim da família "${familia}": ${pattern}`,
      );
    }
  }
});

// Regra 3 da régua: a Lei 12.846/2013 é sobre atos contra a administração
// pública. Citá-la solta numa página que fala com PME é o erro de blog que a
// régua proíbe — então cada menção precisa do contexto por perto.
test("Lei 12.846 só aparece no contexto de administração pública", () => {
  for (const path of COPY_FILES) {
    const text = source(path);
    const marca = /12\.846/g;
    for (const achado of text.matchAll(marca)) {
      const janela = text.slice(
        Math.max(0, achado.index - 400),
        achado.index + 400,
      );
      assert.match(
        janela,
        /(órgãos?|orgaos?|poder|administração|administracao)\s+públic|publica|licitaç|licitac|edital|14\.133/i,
        `${path}: menção à Lei 12.846 sem o contexto de administração pública`,
      );
    }
  }
});

test("o diagnóstico mantém os quatro cenários e o enquadramento informativo", () => {
  const quiz = source("src/app/diagnostico/Quiz.tsx");

  for (const level of ["obrigada", "recomendada", "coberta", "dispensada"]) {
    assert.match(quiz, new RegExp(`level: "${level}"`));
  }
  assert.match(quiz, /enquadramento provável/);
  assert.match(quiz, /não é aconselhamento jurídico/);
  assert.match(quiz, /caso concreto/);
  assert.match(quiz, /RH\/SESMT|RH, SESMT|apoio jurídico/i);
});

test("base legal e blog preservam as fontes e exibem a ressalva de escopo", () => {
  const baseLegal = source("src/app/base-legal/page.tsx");
  const blogPage = source("src/app/blog/[slug]/page.tsx");

  assert.match(baseLegal, /Lei 14\.457\/2022/);
  assert.match(baseLegal, /NR-1/);
  assert.match(baseLegal, /SiteFooter note=/);
  assert.match(blogPage, /SiteFooter note=/);
  assert.match(blogPage, /não substitui aconselhamento jurídico/i);
});
