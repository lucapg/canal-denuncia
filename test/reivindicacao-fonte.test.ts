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
  for (const e of fs.readdirSync(SRC, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!e.isFile() || !/\.(ts|tsx)$/.test(e.name)) continue;
    achados.push(path.relative(SRC, path.join(e.parentPath ?? e.path, e.name)));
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

test("a criação de usuário do painel passa pelo chokepoint e não varre o corpo congelado", () => {
  const action = fs.readFileSync(
    path.join(SRC, "app/admin/usuarios/actions.ts"),
    "utf8",
  );
  assert.match(
    action,
    /criarVinculoRespeitandoReivindicacao\(/,
    "createUser precisa criar o vínculo pelo chokepoint que congela o que é anterior à reivindicação",
  );
  assert.match(
    action,
    /\.\.\.\(await escopoDaRetriagemDaEmpresa\(admin\.companyId\)\)/,
    "a re-triagem precisa limitar a varredura ao que é posterior ao marco — senão o cadastro vira oráculo sobre o corpo congelado",
  );
});

test("o chokepoint cria o vínculo e congela, ambos com o client normal", () => {
  // Já foi exigido que os dois passos fossem atômicos, quando o congelamento
  // era a garantia. Hoje a garantia é a regra de leitura — o vínculo nasce com
  // criadoEm > marco e por isso não alcança o passado, mesmo que a varredura
  // ainda esteja rodando —, e a varredura precisa ficar fora de transação para
  // não segurar o lock de escrita enquanto uma denúncia entra (19/08/2026).
  const fonte = fs.readFileSync(
    path.join(SRC, "lib/backoffice/reivindicacao.ts"),
    "utf8",
  );
  const corpo = fonte.slice(
    fonte.indexOf("export async function criarVinculoRespeitandoReivindicacao"),
  );
  const ateOProximoExport = corpo.slice(
    0,
    corpo.indexOf("\nexport ") === -1 ? undefined : corpo.indexOf("\nexport "),
  );
  assert.match(ateOProximoExport, /prisma\.admin\.create/);
  assert.match(ateOProximoExport, /congelarAnterioresAoMarcoNaTx\(\s*prisma,/);
  assert.doesNotMatch(
    ateOProximoExport,
    /\$transaction/,
    "a criação do vínculo não precisa de transação, e a varredura não pode rodar dentro de uma",
  );
});

// As superfícies que listam ou entregam caso no painel não podem aplicar o
// filtro à mão: em 18/08/2026 três mutações (apagar a regra do dashboard, da
// lista e dos anexos) não quebraram teste algum, porque cada tela replicava a
// condição. Agora existe um ponto único — relatoVisivelPara — e este teste
// impede que alguém volte a filtrar por conta própria.
const SUPERFICIES_DE_LISTAGEM = [
  "app/admin/page.tsx",
  "app/admin/denuncias/page.tsx",
  "app/admin/anexos/[id]/route.ts",
  "lib/painel-relatorio/consulta.ts",
];

// Superfícies que não listam relato, mas entregam METADADO por caso ou volume:
// download da emissão, listagem das emissões (o código leva ao /verificar
// público) e o banner de casos em stand-by. Todas precisam conhecer o marco.
const SUPERFICIES_DE_METADADO = [
  "app/admin/relatorio/emitidos/[rid]/[formato]/route.ts",
  "app/admin/relatorio/page.tsx",
  "app/admin/usuarios/page.tsx",
];

test("as superfícies do painel filtram pelo ponto único, não à mão", () => {
  for (const rel of SUPERFICIES_DE_LISTAGEM) {
    const fonte = fs.readFileSync(path.join(SRC, rel), "utf8");
    assert.match(
      fonte,
      /relatoVisivelPara\(/,
      `${rel} precisa filtrar por relatoVisivelPara`,
    );
    assert.doesNotMatch(
      fonte,
      /isBlockedForAdmin\(/,
      `${rel} não pode chamar isBlockedForAdmin direto — o filtro completo mora em relatoVisivelPara`,
    );
  }
});

test("o ponto único aplica as duas regras e a empresa", () => {
  const fonte = fs.readFileSync(path.join(SRC, "lib/caso/acesso.ts"), "utf8");
  const corpo = fonte.slice(
    fonte.indexOf("export function relatoVisivelPara"),
    fonte.indexOf("export function casoAcessivel"),
  );
  assert.match(corpo, /report\.companyId !== admin\.companyId/);
  assert.match(corpo, /isBlockedForAdmin\(/);
  assert.match(corpo, /bloqueadoPorReivindicacao\(/);
});

// Cada uma usa a função pura correspondente — e é a função que tem teste de
// comportamento. Exigir só "cita marcoDoAvaliador" não bastava: a chamada podia
// continuar lá com o resultado ignorado, e a mutação passava.
const GUARDA_ESPERADA: Record<string, RegExp> = {
  "app/admin/relatorio/emitidos/[rid]/[formato]/route.ts":
    /if \(!emissaoVisivelPara\(arq\.periodoInicio, admin\)\)/,
  "app/admin/relatorio/page.tsx":
    /\.filter\(\(e\) => emissaoVisivelPorDia\(e\.periodoInicioDia, admin, diaISO\)\)/,
  "app/admin/usuarios/page.tsx":
    /contarCasosEmStandby\(\s*reportsScreening,\s*users,\s*admin,/,
};

test("as superfícies de metadado aplicam a guarda do marco", () => {
  for (const rel of SUPERFICIES_DE_METADADO) {
    const fonte = fs.readFileSync(path.join(SRC, rel), "utf8");
    assert.match(
      fonte,
      GUARDA_ESPERADA[rel],
      `${rel} entrega metadado por caso ou volume e precisa aplicar a guarda do marco (cláusula 4.4)`,
    );
  }
});

// A varredura de congelamento faz um UPDATE por relato. Dentro da transação,
// ela segura o lock de escrita do SQLite — e o canal do denunciante escreve no
// mesmo banco. Em 19/08/2026 foi o CI que mostrou: o teste de concorrência
// estourou o timeout do Prisma no runner, o que em produção seria uma denúncia
// esperando (ou a transferência falhando) numa conta grande.
//
// Este canário é estrutural de propósito: o teste de comportamento não pega a
// regressão em máquina rápida, porque o timeout só estoura sob carga.
test("a varredura de congelamento roda FORA da transação", () => {
  const fonte = fs.readFileSync(
    path.join(SRC, "lib/backoffice/reivindicacao.ts"),
    "utf8",
  );

  // Sombreamento: `const prisma = tx` faria `bloquearEm(prisma, …)` passar no
  // canário enquanto rodava dentro da transação. O nome do client é a única
  // coisa que este teste tem para olhar, então ele precisa ser inequívoco.
  assert.doesNotMatch(
    fonte,
    /\b(const|let|var)\s+prisma\s*=/,
    "nada pode sombrear o nome `prisma` neste arquivo — o canário confia nele",
  );

  for (const chamada of fonte.matchAll(/bloquearEm\(\s*([A-Za-z]+)/g)) {
    const cliente = chamada[1];
    assert.ok(
      cliente === "prisma" || cliente === "tx",
      `bloquearEm chamado com cliente inesperado: ${cliente}`,
    );
  }

  // Nas duas operações do backoffice, o cliente é o `prisma` normal.
  // Corpo da função: do cabeçalho dela até o próximo `export` no arquivo.
  const corpoDe = (nome: string) => {
    const inicio = fonte.indexOf(`export async function ${nome}`);
    assert.notEqual(inicio, -1, `${nome} não encontrada`);
    const depois = fonte.indexOf("\nexport ", inicio + 10);
    return fonte.slice(inicio, depois === -1 ? undefined : depois);
  };

  const transferencia = corpoDe("transferirTitularidade");
  assert.match(
    transferencia,
    /bloquearEm\(\s*prisma,/,
    "transferirTitularidade tem de varrer fora da transação",
  );

  const avulso = corpoDe("marcarReivindicacaoECongelar");
  assert.match(
    avulso,
    /bloquearEm\(\s*prisma,/,
    "marcarReivindicacaoECongelar tem de varrer fora da transação",
  );

  // E a transação de cada uma não pode conter a varredura.
  for (const [nome, trecho] of [
    ["transferirTitularidade", transferencia],
    ["marcarReivindicacaoECongelar", avulso],
  ] as const) {
    assert.doesNotMatch(
      trecho,
      /bloquearEm\(\s*tx/,
      `${nome}: a varredura não pode voltar para dentro da transação`,
    );
  }
});
