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

test("o chokepoint congela dentro da mesma transação da criação", () => {
  const fonte = fs.readFileSync(
    path.join(SRC, "lib/backoffice/reivindicacao.ts"),
    "utf8",
  );
  const corpo = fonte.slice(
    fonte.indexOf("export async function criarVinculoRespeitandoReivindicacao"),
  );
  assert.match(corpo, /prisma\.\$transaction/);
  assert.match(corpo, /tx\.admin\.create/);
  assert.match(corpo, /congelarAnterioresAoMarcoNaTx\(\s*tx/);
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
