// Canário ESTÁTICO do histórico da triagem, que mora em DOIS formatos desde
// 80e64a9: o legado imutável (Report.screeningInfoEnc — array cifrado de uma
// era em que este domínio regravava o campo inteiro) e a tabela ScreeningEvent
// (uma linha por evento, INSERT que não perde escrita concorrente). Não houve
// backfill, de propósito: migrar exigiria decifrar e regravar o acervo.
//
// A consequência é o que este teste vigia: quem ler só UM dos lados devolve
// histórico INCOMPLETO. Na trilha do painel isso é um buraco; na guarda do
// refino é falha de segurança — a restrição manual gravada antes de a tabela
// existir mora só no legado, e um leitor cego a ela deixa a IA liberar o
// avaliador que um humano restringiu (a corrida que 80e64a9 fechou).
//
// Estático de propósito: os testes de comportamento (screening-info.test.ts,
// ai-triage-guarda.test.ts) provam que os DOIS leitores de hoje leem os dois
// lados. Nenhum deles pega o TERCEIRO leitor que nascer amanhã lendo só a
// tabela — e é o mais provável, porque a tabela é a parte visível e o legado
// não aparece em nenhum schema novo.
//
// O QUE ESTE CANÁRIO NÃO PEGA (medido no check de 22/08/2026, e é fronteira
// de regex, não descuido): nome do model ou da tabela montado em variável —
// `include: { [campo]: true }` e `$queryRawUnsafe(`... FROM ${T}`)`. Nenhuma
// expressão regular alcança isso sem virar análise sintática; quem escreve
// assim já está contornando, e contra isso o canário nunca protegeu. O scan
// também cobre só src/: um leitor em test/ ou em scripts/ passa, de propósito
// — script de manutenção não é o terceiro leitor de produção que se vigia
// aqui. Resíduo do outro lado: o nome dentro de uma STRING derruba o teste
// (a mensagem diz qual arquivo, e renomear a string resolve). NÃO conserte
// isso apagando strings junto com os comentários: o SQL cru mora em template
// literal e sumiria junto — medido nos dois sentidos, o mutante do SQL passa a
// escapar. O falso positivo da string é o preço de detectar SQL cru, e o preço
// está certo.
//
// PRECISA DE UMA LEITURA NOVA? O caminho previsto é escrevê-la DENTRO de
// screening-info.ts e declará-la em LEITURAS_COMBINADAS — vale para a métrica
// agregada da UI de explicabilidade (contar por período só faz sentido sobre a
// tabela, e o legado não tem período consultável) e para uma purga por idade
// do evento. Entrar na allowlist com um arquivo novo é a exceção, não a porta.
//
// Rodar: node --import tsx --test test/screening-historico-fonte.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const RAIZ = path.join(__dirname, "..");
const SRC = path.join(RAIZ, "src");

// Os únicos módulos que podem tocar o histórico direto no banco:
//
// - screening-info.ts: a leitura combinada (lerEventosDeTriagem) e o append
//   atômico na tabela (appendScreeningEvents). É a porta de todo o resto.
// - ai-triage.ts: a guarda do refino (temRestricaoManual) não passa pela
//   leitura combinada de propósito — consulta a tabela por índice em colunas
//   em claro, sem decifrar nada, e SÓ cai no legado se não achar. Mesmo assim
//   lê os dois lados, que é a propriedade exigida abaixo.
const LEITORES_PERMITIDOS = new Set([
  "lib/caso/screening-info.ts",
  "lib/caso/ai-triage.ts",
]);

// A tabela: qualquer acesso pelo Prisma Client, leitura ou escrita — inclusive
// guardada em variável antes de usar (`const t = prisma.screeningEvent`), que
// a versão anterior (exigia ponto DEPOIS do nome) deixava escapar.
const TABELA_VIA_ORM = /\.screeningEvent\b/;
// O mesmo model alcançado sem ponto: desestruturado do client
// (`const { screeningEvent } = prisma`) ou por índice de string
// (`prisma["screeningEvent"]`). Fugas 5 e 6 do check de 22/08/2026 — a
// primeira compila e nasce por distração, a segunda é teórica num client
// tipado, mas as duas custam a mesma linha.
const TABELA_INDIRETA =
  /\{[^{}]*\bscreeningEvent\b[^{}]*\}\s*=|\[\s*["']screeningEvent["']\s*\]/;
// A tabela pela RELAÇÃO (include/select/_count em Report) — contar ou listar
// só a relação dá o mesmo número incompleto. Não filtra por `: true`/`: {`
// de propósito: um DTO com campo homônimo derrubaria o teste, mas o nome
// `screeningEvents` é da camada Prisma, e a camada de domínio/UI é pt-BR
// (CLAUDE.md) — um DTO chamaria isso de `eventos`. Se um dia colidir, a
// mensagem de erro diz o que houve.
const RELACAO_VIA_ORM = /\bscreeningEvents\s*:/;
// A tabela por SQL cru. Resíduo conhecido: nome da tabela montado em variável
// (`$queryRawUnsafe(`... FROM ${T}`)`) escapa — nenhuma regex alcança isso.
const TABELA_VIA_SQL = /(?:FROM|JOIN|INTO|UPDATE)\s+"?ScreeningEvent\b/i;
// O legado por seleção/escrita no ORM (`screeningInfoEnc: true`) E por acesso
// direto ao campo (`report.screeningInfoEnc`) — este segundo é a fuga mais
// plausível de todas, porque `findUnique` SEM `select` já devolve o campo e
// decifrá-lo na mão não menciona dois-pontos nem parseScreeningInfo (check de
// segurança de 22/08/2026, fuga 1). Em selecao.ts do relatório à fiscalização
// o nome aparece como literal do tipo `Proibidos` (`| "screeningInfoEnc"`):
// não casa com nenhum dos dois.
const LEGADO_VIA_ORM = /\bscreeningInfoEnc\s*:|\.screeningInfoEnc\b/;
// O parser do legado: quem o importa está lendo o array cifrado antigo.
const PARSER_DO_LEGADO = /\bparseScreeningInfo\b/;

// Comentários não são código: os arquivos vizinhos EXPLICAM por que não leem o
// histórico direto, e essa explicação não pode derrubar o teste. Inclui o
// comentário de FIM DE LINHA — `count(...); // não usar prisma.screeningEvent`
// derrubava o teste na primeira versão (check de 22/08/2026). O corte respeita
// aspas: `//` dentro de string (uma URL) não abre comentário.
function semComentarios(fonte: string): string {
  return fonte
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map(semComentarioDeLinha)
    .join("\n");
}

function semComentarioDeLinha(linha: string): string {
  let aspa: string | null = null;
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (c === "\\") i++;
    else if (aspa) {
      if (c === aspa) aspa = null;
    } else if (c === '"' || c === "'" || c === "`") aspa = c;
    else if (c === "/" && linha[i + 1] === "/") return linha.slice(0, i);
  }
  return linha;
}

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

function fonteDe(rel: string): string {
  return semComentarios(fs.readFileSync(path.join(SRC, rel), "utf8"));
}

test("a tabela ScreeningEvent só é tocada pelos leitores permitidos", () => {
  const infratores: string[] = [];
  for (const rel of arquivosDoSrc()) {
    if (LEITORES_PERMITIDOS.has(rel)) continue;
    const fonte = fonteDe(rel);
    if (TABELA_VIA_ORM.test(fonte) || TABELA_INDIRETA.test(fonte))
      infratores.push(`${rel} (prisma client)`);
    if (RELACAO_VIA_ORM.test(fonte))
      infratores.push(`${rel} (relação em Report)`);
    if (TABELA_VIA_SQL.test(fonte)) infratores.push(`${rel} (SQL cru)`);
  }
  assert.deepEqual(
    infratores,
    [],
    `leem a tabela sem o legado — histórico incompleto, e na guarda do refino isso libera restrição manual antiga: ${infratores.join(", ")}`,
  );
});

test("o legado Report.screeningInfoEnc só é tocado pelos leitores permitidos", () => {
  const infratores: string[] = [];
  for (const rel of arquivosDoSrc()) {
    if (LEITORES_PERMITIDOS.has(rel)) continue;
    const fonte = fonteDe(rel);
    if (LEGADO_VIA_ORM.test(fonte))
      infratores.push(`${rel} (select/where/data)`);
    if (PARSER_DO_LEGADO.test(fonte))
      infratores.push(`${rel} (parseScreeningInfo)`);
  }
  assert.deepEqual(
    infratores,
    [],
    `leem o legado sem a tabela — perdem todo evento posterior a 80e64a9: ${infratores.join(", ")}`,
  );
});

// As duas leituras de hoje, por FUNÇÃO — não por arquivo. A diferença não é
// cosmética: screening-info.ts também ESCREVE na tabela (appendScreeningEvents),
// e uma exigência no nível do arquivo se daria por satisfeita com o createMany
// enquanto a leitura combinada perdia o SELECT da tabela (medido: o mutante que
// troca o findMany por lista vazia passava na versão anterior deste canário).
const LEITURAS_COMBINADAS = [
  {
    rel: "lib/caso/screening-info.ts",
    assinatura: "export async function lerEventosDeTriagem",
  },
  {
    rel: "lib/caso/ai-triage.ts",
    assinatura: "async function temRestricaoManual",
  },
];

// Corpo da função por balanceamento de chaves, a partir da assinatura. A fonte
// já vem sem comentários; chave dentro de string não ocorre nestes corpos.
function corpoDaFuncao(fonte: string, assinatura: string): string {
  const inicio = fonte.indexOf(assinatura);
  assert.notEqual(inicio, -1, `função não encontrada: ${assinatura}`);
  const abre = fonte.indexOf("{", inicio + assinatura.length);
  assert.notEqual(abre, -1, `corpo não encontrado: ${assinatura}`);
  let nivel = 0;
  for (let i = abre; i < fonte.length; i++) {
    if (fonte[i] === "{") nivel++;
    else if (fonte[i] === "}" && --nivel === 0) return fonte.slice(abre, i + 1);
  }
  assert.fail(`corpo não fecha: ${assinatura}`);
}

test("cada leitura declarada consulta os DOIS formatos no próprio corpo", () => {
  for (const { rel, assinatura } of LEITURAS_COMBINADAS) {
    const corpo = corpoDaFuncao(fonteDe(rel), assinatura);
    assert.ok(
      TABELA_VIA_ORM.test(corpo) ||
        TABELA_INDIRETA.test(corpo) ||
        TABELA_VIA_SQL.test(corpo),
      `${rel} → ${assinatura} não consulta a tabela ScreeningEvent: perde todo evento posterior a 80e64a9`,
    );
    assert.ok(
      LEGADO_VIA_ORM.test(corpo) && PARSER_DO_LEGADO.test(corpo),
      `${rel} → ${assinatura} não consulta o legado screeningInfoEnc: na guarda do refino isso libera restrição manual antiga`,
    );
  }
});

// A trava que impede a allowlist de virar cheque em branco: entrar nela custa
// declarar uma leitura acima, e a leitura declarada custa os dois formatos.
// Quem precisar de um leitor novo escreve-o completo — ou decide o contrário
// com o canário na mesa, não por acaso.
test("todo arquivo permitido declara ao menos uma leitura combinada", () => {
  for (const rel of LEITORES_PERMITIDOS) {
    assert.ok(
      fs.existsSync(path.join(SRC, rel)),
      `leitor permitido não existe mais: ${rel} — a lista precisa acompanhar o código`,
    );
    assert.ok(
      LEITURAS_COMBINADAS.some((l) => l.rel === rel),
      `${rel} pode tocar o histórico mas não declara qual função lê os dois formatos`,
    );
  }
});
