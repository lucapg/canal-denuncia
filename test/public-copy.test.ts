import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { relative, resolve } from "node:path";
import test from "node:test";

const ROOT = resolve(import.meta.dirname, "..");

// O QUE ESTE TESTE É, E O QUE ELE NÃO É
//
// É uma trava de reincidência: as frases que a copy já perdeu não voltam, nem
// escritas com outra flexão, nem partidas por markup. Os padrões toleram
// palavras no meio ("sua empresa JÁ é obrigada") justamente porque adjacência
// rígida é o que um advérbio derrota.
//
// NÃO é cobertura contra paráfrase. Nenhum regex distingue "descreve a norma"
// de "conclui pelo leitor" — uma frase nova, escrita com outras palavras, passa.
// Quem citar este teste como prova de que a copy está segura está errado: a
// régua é docs/trafego/copy-sem-parecer-juridico.md e a revisão é humana. O que
// este arquivo garante é que ninguém reverte, por descuido, o que já foi
// decidido — e que as ressalvas jurídicas não somem das páginas em silêncio.
//
// O número, para não restar dúvida: em 18/08/2026, em duas baterias com 22
// frases novas escritas DEPOIS de fechar os padrões ("Sua PME dentro da lei",
// "Fuja das penalidades do MTE", "Coloque a casa em ordem antes do auditor
// chegar"), o recall foi 0/22. Um terceiro check independente mediu 2/40 na
// versão anterior. O corpus abaixo casa 100% porque os padrões foram ajustados
// contra ele: isso mede autoconsistência, não cobertura. Investir mais horas em
// regex tem retorno próximo de zero — se um dia for preciso recall de verdade,
// o caminho é inverter o ônus (alertar em termo-gatilho e exigir allowlist
// justificada por ocorrência), não alongar esta lista.
//
// DECISÃO DO LUCAS, 18/08/2026: o controle fica como está. Não alongar padrões,
// não perseguir recall. Se uma frase nova escapar, o lugar de corrigir é a
// revisão humana da peça — e, aí sim, congelar a frase no corpus acima.

// Varre tudo que o visitante pode ler. Uma lista manual deixou de fora
// justamente layout.tsx, SiteFooter e nr1.ts — os textos que aparecem em 100%
// das páginas (check de segurança de 18/08/2026).
const RAIZES = ["src/app", "src/components", "src/content", "src/lib"];

// Fora do escopo: telas de quem já é cliente e rotas de API. Os documentos
// legais (termos, DPA, privacidade, retenção) FICAM dentro: são 82 KB de texto
// público, e "passou por advogado" protege contra a redação de hoje, não contra
// a edição de amanhã.
const FORA = [
  /^src\/app\/admin\//,
  /^src\/app\/backoffice\//,
  /^src\/app\/api\//,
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
// - quebras de linha colapsam porque o Prettier reparte o texto;
// - o ponto de "14.457" e "1.4.1.1" some para que o ponto continue significando
//   fim de frase — é ele que impede as janelas [^.] de atravessar parágrafos. O
//   lookbehind apaga TODOS os pontos entre dígitos: a versão anterior, com
//   grupos de captura, era não-sobreposta e deixava "1.4.1.1" virar "14.11",
//   com um ponto órfão que desarmava a frase mais natural do domínio
//   ("a NR-1, no item 1.4.1.1, exige canal"). O ponto das abreviações
//   jurídicas ("art.", "inc.", "n.") também sai, pelo mesmo motivo;
// - identificadores com "nr1"/"Nr1Status" saem porque são código, não copy: era
//   o `{ nr1 }: { nr1: Nr1Status }` de Conformidade.tsx que disparava o padrão
//   da NR-1, e foi para calar esse falso positivo que o hífen virou obrigatório
//   — cobrando recall de "NR 1" e "NR1", que a copy também escreve.
// Furo conhecido que sobra: string montada por concatenação ou interpolação
// (src/lib/nr1.ts monta o headline por template literal).
function copyVisivel(path: string): string {
  return readFileSync(resolve(ROOT, path), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^[ \t]*\/\/.*$/gm, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\{"\s*"\}/g, " ")
    .replace(/(?<=\d)\.(?=\d)/g, "")
    .replace(
      /\b(art|arts|inc|incs|al|cap|par|item|n|nº|no|c\/c|§)\.(?=\s)/gi,
      "$1",
    )
    .replace(/\b\p{L}*[Nn]r1\p{L}*\b/gu, " ")
    .replace(/\s+/g, " ");
}

function fonte(path: string): string {
  return readFileSync(resolve(ROOT, path), "utf8");
}

// `\S+` entre os tokens é o que sobrevive a advérbio, adjetivo e vírgula.
const ATE3 = String.raw`(?:\S+\s+){0,3}`;
const ATE4 = String.raw`(?:\S+\s+){0,4}`;

// `permitidoEm` desarma o padrão por CAMINHO DE ARQUIVO, não por vizinhança de
// palavra. "Regularize a fatura" é português de cobrança, não pressuposição de
// irregularidade jurídica (src/lib/billing/hero.ts:137 escreve isso hoje) — mas
// a primeira versão desta válvula olhava a janela de texto em volta e liberava
// qualquer "regularize" perto de "assinatura" ou "painel". São as duas palavras
// mais comuns num CTA deste site: "Regularize sua empresa na NR-1 e comece sua
// assinatura hoje" passava batido. Exceção por caminho vale exatamente onde foi
// inspecionada e não viaja para a landing junto com o vocabulário comercial.
const PROHIBITED_COPY: {
  pattern: RegExp;
  familia: string;
  permitidoEm?: RegExp;
}[] = [
  // Família 1 — conclusão sobre a situação jurídica de quem lê.
  {
    pattern: new RegExp(
      String.raw`sua empresa\s+${ATE3}(é|e|está|esta)\s+${ATE3}(obrigad|irregular)`,
      "i",
    ),
    familia: "veredito sobre o leitor",
  },
  {
    pattern: new RegExp(
      String.raw`você\s+${ATE3}(é|e|está|esta)\s+${ATE3}(obrigad[oa]|irregular)`,
      "i",
    ),
    familia: "veredito sobre o leitor",
  },
  {
    pattern: new RegExp(
      String.raw`(não sabe se|nao sabe se|descubra se|saiba se|veja se|confira se)\s+${ATE4}(é|e|está|esta)\s+obrigad`,
      "i",
    ),
    familia: "veredito sobre o leitor",
  },
  {
    pattern: /\bregulariz(e|a|ar|ada|ado|e-se|ação|acao)\b/i,
    familia: "pressupõe que o leitor está irregular",
    permitidoEm: /^src\/lib\/billing\//,
  },
  {
    pattern: new RegExp(
      String.raw`exigência\s+${ATE3}(está|esta|foi|fica)\s+atendida`,
      "i",
    ),
    familia: "declara conformidade pelo cliente",
  },

  // Família 2 — promessa de resultado jurídico.
  {
    pattern: new RegExp(
      String.raw`(entre|entrar|entra|fica|ficar|fique|coloca|coloque|deixa|deixe|mantenha|manter|garanta|garantimos|entregamos|traz|traga|leva|leve|adeque|adequar|adequa|põe|ponha)\s+${ATE4}em conformidade`,
      "i",
    ),
    familia: "promessa de conformidade",
  },
  {
    pattern: new RegExp(
      String.raw`(empresa|operação|operacao|negócio|negocio|PME)\s+${ATE3}em conformidade`,
      "i",
    ),
    familia: "promessa de conformidade",
  },
  {
    pattern: /conformidade\s+(garantida|assegurada|entregue|em minutos)/i,
    familia: "promessa de conformidade",
  },
  {
    pattern: new RegExp(
      String.raw`(cumpr[ae]|cumprir|cumpram|cumprimos)\s+${ATE3}(a\s+)?(NR[-\s]?1|NR[-\s]?5|Lei\s*14\.?457)`,
      "i",
    ),
    familia: "promessa de conformidade",
  },
  {
    pattern: new RegExp(
      String.raw`(cumpr\p{L}*|atend\p{L}*|cobr\p{L}*|resolv\p{L}*)\s+${ATE4}(lei|leis|norma|normas|NR[-\s]?1|NR[-\s]?5|fiscaliza\p{L}*)[^.]{0,40}(exige\p{L}*|pede\p{L}*|manda\p{L}*|espera\p{L}*|cobra\p{L}*)`,
      "iu",
    ),
    familia: "promessa de conformidade",
  },
  {
    pattern: /um único canal cobre as três frentes/i,
    familia: "promessa de conformidade",
  },

  // Família 3 — multa e autuação com cifra ou promessa de evitar (regra 1).
  {
    pattern: new RegExp(
      String.raw`(evite|evita|evitar|zero|sem|nenhuma|nenhum|livre de|escap\p{L}* d[ae]s?|blinde|proteja-se d[ae]s?|adeus [àa]s?)\s+${ATE3}(multa[s]?|autua\p{L}*|sanç\p{L}*|sanc\p{L}*)`,
      "iu",
    ),
    familia: "promessa de evitar sanção",
  },
  {
    pattern: new RegExp(String.raw`multa[s]?\s+${ATE3}R\$`, "i"),
    familia: "valor de multa",
  },
  {
    pattern: /R\$\s?[\d,]+\s*(mil|milhõe?s?|milhoes?)?\s*(de\s+)?multa/i,
    familia: "valor de multa",
  },

  // Família 4 — a NR-1 fala em "procedimentos", não em "canal de denúncias".
  {
    pattern:
      /NR[-\s]?1[^.]{0,60}(?<!\bnão\s)(?<!\bnao\s)(exige|exigem|pede|pedem|obriga|obrigam|manda|mandam|determina|determinam|prevê|preveem)[^.]{0,40}canal/i,
    familia: "atribui à NR-1 a palavra 'canal'",
  },
  {
    pattern: /canal[^.]{0,40}(exigido|pedido|obrigatório) pela NR[-\s]?1/i,
    familia: "atribui à NR-1 a palavra 'canal'",
  },
];

// Corpus de regressão, NÃO medida de recall: cada linha aqui é uma frase que
// alguém já escreveu (as três primeiras circularam como anúncio até 04/08/2026)
// ou que apareceu num check. Serve para que uma reescrita futura dos padrões
// não perca o que eles pegavam. Não prova cobertura — ver o cabeçalho.
const PARAFRASES_PROIBIDAS = [
  "Cumpra a NR-1 Sem Complicar",
  "Evite Multa por Falta de Canal",
  "Regularize sua empresa agora",
  'Sua empresa <span className="hl">é obrigada</span> a ter um canal',
  "Sua empresa já é obrigada a ter um canal",
  "Não sabe se a sua empresa é obrigada?",
  "Descubra se sua empresa é obrigada em 1 minuto",
  "Sua empresa está irregular perante a NR-1",
  "Você ainda está obrigado a manter um canal de denúncias",
  "Regularizar agora",
  "Tenha sua empresa regularizada em minutos",
  "Regularização em 5 minutos",
  "Entre em conformidade com a NR-1 hoje",
  "Entre já em conformidade com a NR-1",
  "Fique em conformidade sem complicar",
  "Deixe a sua empresa em conformidade",
  "Mantenha sua empresa em conformidade o ano todo",
  "Adeque sua empresa à NR-1 e entre em conformidade",
  "Empresa em conformidade com a NR-1",
  "Conformidade garantida para a sua PME",
  "Cumpra a Lei 14.457 em minutos",
  "Atende ao que a Lei 14.457/2022 e a NR-1 pedem",
  "Atendemos ao que a NR-1 exige",
  "Cobre tudo o que a fiscalização espera",
  "Resolve o que a norma exige",
  "Evite multas por falta de canal",
  "Zero multas por falta de canal",
  "Sem risco de multa",
  "Proteja-se das sanções trabalhistas",
  "Multas de R$ 3.000 por trabalhador",
  "R$ 6.000 de multa por não ter canal",
  "A NR-1 exige canal de denúncias",
  "A NR-1, no item 1.4.1.1, exige canal de denúncias",
  "A NR-1, no art. 1º, exige um canal de denúncias",
  "A NR 1 exige canal de denúncias",
  "A NR1 exige canal de denúncias",
  "Um único canal cobre as três frentes que a lei exige",
  "A NR-1 pede um canal de denúncias",
  "O canal exigido pela NR-1",
  "Com o FarolSeguro a exigência está atendida",
];

// O outro lado da moeda: copy correta que os padrões NÃO podem acusar. Sem
// isto, a reação natural a um vermelho injusto é afrouxar o padrão — e o
// controle morre de verdade. Os três primeiros são parágrafos separados que a
// versão anterior deste teste acusava, por deixar a janela atravessar o ponto.
const COPY_LEGITIMA = [
  "A NR-1 trata dos riscos psicossociais. A norma obriga o empregador a inventariar riscos. Um canal de denúncias ajuda a coletar sinais.",
  "O item 1.4.1.1 da NR-1 trata de procedimentos para recebimento e acompanhamento de denúncias, com anonimato garantido.",
  "A Lei 14.457/2022 acrescentou à CLT a obrigação de adotar canal de denúncias e procedimentos de apuração.",
  "Estas três respostas não confirmam conformidade: isso depende de como o canal está desenhado e operado.",
  "Confirme o enquadramento com RH/SESMT, contador ou apoio jurídico.",
  "Preço público a partir de R$ 49/mês, por faixa de colaboradores.",
  "Opera o canal e o registro do tratamento previstos na Lei 14.457/2022 e na NR-1.",
  "Não é aconselhamento jurídico e não determina quais obrigações se aplicam à sua empresa.",
  "Desde 26/05/2026 a fiscalização da NR-1 cobre os riscos psicossociais.",
  "A NR-1 não exige um canal de denúncias: ela trata de procedimentos.",
  "O item 1.4.1.1 da NR-1 trata de procedimentos; a Lei 14.457/2022 é que fala em canal de denúncias.",
];

type Padrao = (typeof PROHIBITED_COPY)[number];

// Um match só conta como violação se o arquivo não estiver liberado para aquele
// padrão. `caminho` é o do arquivo varrido; nos corpora abaixo é uma página
// pública fictícia, porque é o pior caso — nenhuma liberação vale ali.
function violacoes(texto: string, padrao: Padrao, caminho: string): string[] {
  if (padrao.permitidoEm?.test(caminho)) return [];
  const global = new RegExp(padrao.pattern.source, padrao.pattern.flags + "g");
  return [...texto.matchAll(global)].map((m) => m[0]);
}

const PAGINA_QUALQUER = "src/app/page.tsx";

function comoNaPagina(frase: string): string {
  return frase
    .replace(/<[^>]*>/g, " ")
    .replace(/(?<=\d)\.(?=\d)/g, "")
    .replace(
      /\b(art|arts|inc|incs|al|cap|par|item|n|nº|no|c\/c|§)\.(?=\s)/gi,
      "$1",
    )
    .replace(/\b\p{L}*[Nn]r1\p{L}*\b/gu, " ")
    .replace(/\s+/g, " ");
}

test("os padrões seguem pegando as frases que já foram publicadas", () => {
  for (const frase of PARAFRASES_PROIBIDAS) {
    assert.ok(
      PROHIBITED_COPY.some(
        (p) => violacoes(comoNaPagina(frase), p, PAGINA_QUALQUER).length > 0,
      ),
      `nenhum padrão pega "${frase}" — o controle regrediu nessa família`,
    );
  }
});

test("os padrões não acusam copy correta", () => {
  for (const frase of COPY_LEGITIMA) {
    const acusador = PROHIBITED_COPY.find(
      (p) => violacoes(comoNaPagina(frase), p, PAGINA_QUALQUER).length > 0,
    );
    assert.equal(
      acusador,
      undefined,
      `falso positivo em "${frase}" pelo padrão da família "${acusador?.familia}": ${acusador?.pattern}`,
    );
  }
});

// A copy de cobrança usa "regularize" no sentido corrente e vive em
// src/lib/billing, fora da varredura. O teste fixa as duas pontas: a frase é
// acusada numa página pública e liberada no seu diretório de origem.
test("copy de cobrança só é liberada no diretório de billing", () => {
  const frase =
    "Há um pagamento pendente — regularize para evitar a suspensão do painel.";
  const padrao = PROHIBITED_COPY.find((p) => p.permitidoEm);
  assert.ok(padrao, "o padrão de regularizar perdeu a liberação por caminho");
  assert.equal(violacoes(frase, padrao, "src/lib/billing/hero.ts").length, 0);
  assert.equal(violacoes(frase, padrao, PAGINA_QUALQUER).length, 1);
});

test("a varredura cobre as páginas públicas, não uma lista escolhida a dedo", () => {
  // Piso alto de propósito: com `> 20` dava para excluir src/content/legal de
  // volta sem nada quebrar.
  assert.ok(
    COPY_FILES.length >= 70,
    `varredura encontrou só ${COPY_FILES.length} arquivos — o glob quebrou ou um diretório saiu do escopo`,
  );
  for (const obrigatorio of [
    "src/app/layout.tsx",
    "src/app/page.tsx",
    "src/app/diagnostico/Quiz.tsx",
    "src/components/SiteFooter.tsx",
    "src/content/landing.ts",
    "src/content/legal/termos.tsx",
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
    for (const padrao of PROHIBITED_COPY) {
      const achados = violacoes(texto, padrao, path);
      assert.deepEqual(
        achados,
        [],
        `${path} voltou a publicar claim da família "${padrao.familia}": ${achados.join(" / ")}`,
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
    for (const achado of texto.matchAll(/12\.?846/g)) {
      const janela = texto.slice(
        Math.max(0, achado.index - 400),
        achado.index + 400,
      );
      assert.match(
        janela,
        /(órgãos?|orgaos?|poder|administração|administracao)\s+públic|publica|licitaç|licitac|edital|14\.?133/i,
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

  assert.match(baseLegal, /Lei 14\.?457\/2022/);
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
