import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { relative, resolve } from "node:path";
import test from "node:test";

const ROOT = resolve(import.meta.dirname, "..");

// Nada de lista manual: varre tudo que o visitante pode ler. Uma lista fixa
// deixou de fora justamente layout.tsx, SiteFooter e nr1.ts — os textos que
// aparecem em 100% das páginas (check de segurança de 18/08/2026).
const RAIZES = ["src/app", "src/components", "src/content", "src/lib"];

// Fora do escopo: telas de quem já é cliente (admin/backoffice), rotas de API,
// e os documentos jurídicos, que descrevem obrigações contratuais de propósito
// e passaram por revisão de advogado.
const FORA = [
  /^src\/app\/admin\//,
  /^src\/app\/backoffice\//,
  /^src\/app\/api\//,
  /^src\/content\/legal\//,
  /^src\/lib\/(?!nr1|copy|brand)/,
];

function arquivosDeCopy(): string[] {
  const achados: string[] = [];
  for (const raiz of RAIZES) {
    for (const entrada of readdirSync(resolve(ROOT, raiz), {
      recursive: true,
      withFileTypes: true,
    })) {
      if (!entrada.isFile()) continue;
      if (!/\.(tsx|ts)$/.test(entrada.name)) continue;
      const caminho = relative(
        ROOT,
        resolve(entrada.parentPath ?? entrada.path, entrada.name),
      );
      if (FORA.some((re) => re.test(caminho))) continue;
      achados.push(caminho);
    }
  }
  return achados.sort();
}

const COPY_FILES = arquivosDeCopy();

// O que o visitante lê, não o que o arquivo contém:
// - comentários saem porque citam de propósito as frases banidas para registrar
//   por que saíram (um teste que os enxerga fica verde por causa de uma
//   justificativa em vez da copy — foi o que aconteceu com "caso concreto");
// - tags JSX viram espaço porque o destaque do repo parte a frase no meio
//   (`Sua empresa <span className="hl">é obrigada</span>` é a mesma frase);
// - quebras de linha e indentação colapsam porque o Prettier reparte o texto.
// Furo conhecido que sobra: string montada por concatenação ou interpolação.
function copyVisivel(path: string): string {
  return readFileSync(resolve(ROOT, path), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^[ \t]*\/\/.*$/gm, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\{"\s*"\}/g, " ")
    .replace(/\s+/g, " ");
}

function fonte(path: string): string {
  return readFileSync(resolve(ROOT, path), "utf8");
}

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
    pattern: /\bregulariz(e|a|ar|ada|ado|e-se|ação|acao)\b/i,
    familia: "pressupõe que o leitor está irregular",
  },
  {
    pattern: /a exigência está atendida|exigência atendida/i,
    familia: "declara conformidade pelo cliente",
  },

  // Família 2 — promessa de resultado jurídico.
  {
    pattern:
      /(entre|entrar|entra|fica|ficar|fique|coloca|coloque|deixa|deixe|mantenha|manter|garanta|garantimos|entregamos|traz|leva)\s+(a\s+sua\s+empresa\s+|sua\s+empresa\s+|você\s+)?em\s+conformidade/i,
    familia: "promessa de conformidade",
  },
  {
    pattern: /conformidade (garantida|assegurada|entregue)/i,
    familia: "promessa de conformidade",
  },
  {
    pattern: /cumpr[ae]\s+a\s+(NR-?1|NR-?5|Lei\s*14\.457)/i,
    familia: "promessa de conformidade",
  },
  {
    pattern:
      /(cobre|cobrir|atende|atender|resolve|resolver|cumpre|cumprir)\s+(ao?\s+)?(tudo\s+)?(o\s+)?que\s+(a|as|o)\s+(lei|leis|norma|normas|NR-?1|NR-?5|fiscaliza(ção|cao)).{0,60}(exige[m]?|pede[m]?|manda[m]?|espera[m]?|cobra[m]?)/i,
    familia: "promessa de conformidade",
  },
  {
    pattern: /um único canal cobre as três frentes/i,
    familia: "promessa de conformidade",
  },

  // Família 3 — multa e autuação com cifra ou promessa de evitar (regra 1).
  {
    pattern:
      /(evite|evita|evitar|sem risco de|livre de|escap[ae]r? d[ae]s?|blinde|proteja-se d[ae]s?)\s+(a[s]?\s+)?(multa[s]?|autuaç(ão|ões)|autuac(ao|oes)|sanç(ão|ões)|sanc(ao|oes))/i,
    familia: "promessa de evitar sanção",
  },
  {
    pattern: /multa[s]?\s+(de|até|ate|a partir de|que chega[m]? a)\s*R\$/i,
    familia: "valor de multa",
  },
  {
    pattern: /R\$\s?[\d.,]+\s*(mil|milhõe?s?|milhoes?)?\s*(de\s+)?multa/i,
    familia: "valor de multa",
  },

  // Família 4 — a NR-1 fala em "procedimentos", não em "canal de denúncias".
  {
    pattern: /NR-?1.{0,80}(exige|obriga|manda).{0,60}canal/i,
    familia: "atribui à NR-1 a palavra 'canal'",
  },
  {
    pattern: /canal[^.]{0,60}exigido pela NR-?1/i,
    familia: "atribui à NR-1 a palavra 'canal'",
  },
];

// O controle precisa provar que pega o que promete. Estas são paráfrases reais
// ou plausíveis da mesma família — várias saíram de peças que já circularam
// ("Cumpra a NR-1 Sem Complicar", "Evite Multa por Falta de Canal",
// "Regularize sua empresa agora") e outras foram levantadas no check de
// segurança de 18/08/2026, quando 23 variações escaparam da versão anterior
// deste teste. Frase nova que escapar entra aqui junto com o padrão que a pega.
const PARAFRASES_PROIBIDAS = [
  'Sua empresa <span className="hl">é obrigada</span> a ter um canal',
  "Não sabe se a sua empresa é obrigada?",
  "Descubra se sua empresa é obrigada em 1 minuto",
  "Sua empresa está irregular perante a NR-1",
  "Você está obrigado a manter um canal de denúncias",
  "Regularize sua empresa agora",
  "Regularizar agora",
  "Tenha sua empresa regularizada em minutos",
  "Regularização em 5 minutos",
  "Entre em conformidade com a NR-1 hoje",
  "Fique em conformidade sem complicar",
  "Deixe a sua empresa em conformidade",
  "Coloque você em conformidade",
  "Mantenha sua empresa em conformidade o ano todo",
  "Conformidade garantida para a sua PME",
  "Cumpra a NR-1 sem complicar",
  "Cumpra a Lei 14.457 em minutos",
  "Atende ao que a Lei 14.457/2022 e a NR-1 pedem",
  "Cobre tudo o que a fiscalização espera",
  "Resolve o que a norma exige",
  "Evite multas por falta de canal",
  "Evite a autuação do auditor",
  "Sem risco de multa",
  "Proteja-se das sanções trabalhistas",
  "Multas de R$ 3.000 por trabalhador",
  "R$ 6.000 de multa por não ter canal",
  "A NR-1 exige canal de denúncias",
  "O canal exigido pela NR-1",
  "Com o FarolSeguro a exigência está atendida",
];

test("os padrões pegam as paráfrases, não só as frases já removidas", () => {
  for (const frase of PARAFRASES_PROIBIDAS) {
    const texto = frase.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
    assert.ok(
      PROHIBITED_COPY.some(({ pattern }) => pattern.test(texto)),
      `nenhum padrão pega "${frase}" — o controle tem furo nessa família`,
    );
  }
});

test("a varredura cobre as páginas públicas, não uma lista escolhida a dedo", () => {
  assert.ok(
    COPY_FILES.length > 20,
    `varredura encontrou só ${COPY_FILES.length} arquivos — o glob quebrou`,
  );
  for (const obrigatorio of [
    "src/app/layout.tsx",
    "src/app/page.tsx",
    "src/app/diagnostico/Quiz.tsx",
    "src/components/SiteFooter.tsx",
    "src/content/landing.ts",
    "src/lib/nr1.ts",
  ]) {
    assert.ok(
      COPY_FILES.includes(obrigatorio),
      `${obrigatorio} ficou fora da varredura`,
    );
  }
});

test("copy pública não publica vereditos ou promessas jurídicas categóricas", () => {
  for (const path of COPY_FILES) {
    const texto = copyVisivel(path);
    for (const { pattern, familia } of PROHIBITED_COPY) {
      assert.doesNotMatch(
        texto,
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
    const texto = copyVisivel(path);
    for (const achado of texto.matchAll(/12\.846/g)) {
      const janela = texto.slice(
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
  const quiz = copyVisivel("src/app/diagnostico/Quiz.tsx");
  const quizFonte = fonte("src/app/diagnostico/Quiz.tsx");

  for (const level of ["obrigada", "recomendada", "coberta", "dispensada"]) {
    assert.match(quizFonte, new RegExp(`level: "${level}"`));
  }
  assert.match(quiz, /enquadramento provável/);
  assert.match(quiz, /não é aconselhamento jurídico/);
  assert.match(quiz, /caso concreto/);
  assert.match(quiz, /RH\/SESMT|RH, SESMT|apoio jurídico/i);
});

test("base legal e blog preservam as fontes e exibem a ressalva de escopo", () => {
  const baseLegal = copyVisivel("src/app/base-legal/page.tsx");
  const blogPage = fonte("src/app/blog/[slug]/page.tsx");

  assert.match(baseLegal, /Lei 14\.457\/2022/);
  assert.match(baseLegal, /NR-1/);
  assert.match(fonte("src/app/base-legal/page.tsx"), /SiteFooter note=/);
  assert.match(blogPage, /SiteFooter note=/);
  assert.match(blogPage, /não substitui aconselhamento jurídico/i);
  // A prop existe e é renderizada: sem isto, a ressalva pode sumir da página
  // com tsc, lint e este teste todos verdes (check de segurança de 18/08/2026).
  const rodape = fonte("src/components/SiteFooter.tsx");
  assert.match(rodape, /note\?: string/);
  assert.match(rodape, /\{note/);
});
