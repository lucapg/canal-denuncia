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
  assert.match(ateOProximoExport, /congelarAnterioresAoMarco\(/);
  // O vínculo criado pelo painel também carrega o carimbo: sem ele, numa
  // segunda reivindicação a regra de leitura desliga para quem foi criado aqui.
  assert.match(ateOProximoExport, /frozenUntil:/);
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
test("o congelamento é UM statement atômico, fora de transação", () => {
  // Duas exigências que vieram juntas do check de 19/08/2026:
  //
  // 1. Fora de transação, porque a varredura segurava o lock de escrita e o
  //    canal do denunciante ficava parado durante a operação inteira.
  // 2. Atômico no banco, porque `screeningBlockedIds` tem OUTRO DONO: a triagem
  //    de conflito escreve na mesma coluna quando chega mensagem do
  //    denunciante. Ler-modificar-gravar no cliente, sem o isolamento da
  //    transação, perdia o bloqueio da triagem — e o avaliador acusado abria a
  //    própria denúncia. A 4.4 tem plano B (os marcos); a triagem não tem.
  const fonte = fs.readFileSync(
    path.join(SRC, "lib/backoffice/reivindicacao.ts"),
    "utf8",
  );

  assert.match(
    fonte,
    /\$executeRaw`[\s\S]*UPDATE Report[\s\S]*json_insert/,
    "o congelamento precisa ser um UPDATE em lote com json_insert",
  );
  assert.match(
    fonte,
    /NOT EXISTS[\s\S]*json_each/,
    "o statement precisa ser idempotente (NOT EXISTS sobre json_each)",
  );
  assert.doesNotMatch(
    fonte,
    /screeningBlockedIds: JSON\.stringify/,
    "gravar a lista inteira do cliente é read-modify-write: perde a escrita concorrente da triagem",
  );
  assert.doesNotMatch(
    fonte,
    /\$transaction[\s\S]{0,400}congelarRelatosAte/,
    "o congelamento não pode voltar para dentro de uma transação",
  );
});
