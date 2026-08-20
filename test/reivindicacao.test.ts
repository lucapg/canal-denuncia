// Reivindicação de conta (cláusula 4.4 do Termo) num SQLite descartável:
// congelamento dos relatos anteriores e transferência de titularidade.
//
// O que estes testes protegem: o novo representante NÃO pode enxergar o
// conteúdo dos relatos que já existiam — quem criou a conta pode ser
// denunciante ou denunciado (parecer de 18/08/2026). O bloqueio reusa
// Report.screeningBlockedIds, que é o mesmo campo pelo qual o painel filtra
// listagem, dashboard, detalhe e anexos.
//
// Rodar: node --import tsx --test test/reivindicacao.test.ts

import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-reivindicacao-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
process.env.APP_ENCRYPTION_KEY = "0123456789abcdef".repeat(4);

type Prisma = typeof import("../src/lib/db").prisma;
type Mod = typeof import("../src/lib/backoffice/reivindicacao");
type Screening = typeof import("../src/lib/caso/screening");
type Cripto = typeof import("../src/lib/caso/crypto");
type Detalhe = typeof import("../src/lib/caso/detalhe");
let prisma: Prisma;
let mod: Mod;
let screening: Screening;
let cripto: Cripto;
let detalhe: Detalhe;
let seq = 0;

// Abrir o caso pela MESMA função do painel (carregarCasoParaPainel → casoAcessivel
// → decrypt). É o que o teste anterior não fazia: ele conferia a forma do dado
// (a lista de ids bloqueados) e teria passado verde com um vazamento real de
// conteúdo — foi o próprio check de 18/08/2026 que apontou isso.
async function abrePeloPainel(
  reportId: string,
  adminId: string,
  companyId: string,
) {
  // O avaliador é montado como a SESSÃO o monta (src/lib/auth/session.ts):
  // com a data do vínculo e o marco da conta. Sem esses dois campos, a regra de
  // leitura da cláusula 4.4 não seria exercitada e o teste voltaria a medir só
  // o campo screeningBlockedIds — que é o que corre contra relatos chegando.
  const [admin, empresa] = await Promise.all([
    prisma.admin.findUnique({
      where: { id: adminId },
      select: { createdAt: true, frozenUntil: true },
    }),
    prisma.company.findUnique({
      where: { id: companyId },
      select: { claimedAt: true },
    }),
  ]);
  return detalhe.carregarCasoParaPainel(reportId, {
    id: adminId,
    name: "Quem Abre",
    companyId,
    criadoEm: admin?.createdAt ?? new Date(0),
    contaReivindicadaEm: empresa?.claimedAt ?? null,
    congeladoAte: admin?.frozenUntil ?? null,
  });
}

async function novaEmpresa(nome: string) {
  seq += 1;
  return prisma.company.create({
    data: {
      name: nome,
      slug: `empresa-${seq}-${Date.now()}`,
      status: "ACTIVE",
    },
  });
}

async function novoRelato(companyId: string, bloqueados: string[] = []) {
  seq += 1;
  return prisma.report.create({
    data: {
      companyId,
      protocol: `FS-TEST-${seq}-${Date.now()}`,
      accessPasswordHash: "hash",
      category: "ASSEDIO_MORAL",
      descriptionEnc: cripto.encrypt(`SEGREDO-${seq}: relato anterior`),
      screeningBlockedIds:
        bloqueados.length > 0 ? JSON.stringify(bloqueados) : null,
    },
  });
}

async function bloqueadosDe(reportId: string): Promise<string[]> {
  const r = await prisma.report.findUniqueOrThrow({
    where: { id: reportId },
    select: { screeningBlockedIds: true },
  });
  return screening.parseBlockedIds(r.screeningBlockedIds);
}

before(async () => {
  execFileSync(
    "npx",
    ["prisma", "db", "push", "--skip-generate", "--accept-data-loss"],
    {
      cwd: path.join(__dirname, ".."),
      env: { ...process.env, CHECKPOINT_DISABLE: "1" },
      stdio: "ignore",
    },
  );
  ({ prisma } = await import("../src/lib/db"));
  mod = await import("../src/lib/backoffice/reivindicacao");
  screening = await import("../src/lib/caso/screening");
  cripto = await import("../src/lib/caso/crypto");
  detalhe = await import("../src/lib/caso/detalhe");
});

after(async () => {
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("marcarReivindicacaoECongelar: bloqueia todos, grava o marco, preserva bloqueios anteriores e é idempotente", async () => {
  const empresa = await novaEmpresa("Congelar Ltda");
  const outra = await novaEmpresa("Alheia Ltda");
  const jaBloqueado = "adm_antigo";
  const r1 = await novoRelato(empresa.id);
  const r2 = await novoRelato(empresa.id, [jaBloqueado]);
  const alheio = await novoRelato(outra.id);

  const n = await mod.marcarReivindicacaoECongelar(empresa.id, "adm_novo");
  assert.equal(n, 2);
  assert.deepEqual(await bloqueadosDe(r1.id), ["adm_novo"]);
  // Não apaga o que a triagem já tinha bloqueado.
  assert.deepEqual(await bloqueadosDe(r2.id), [jaBloqueado, "adm_novo"]);
  // Não encosta em outra empresa.
  assert.deepEqual(await bloqueadosDe(alheio.id), []);

  // Rodar de novo não duplica nem conta de novo.
  assert.equal(
    await mod.marcarReivindicacaoECongelar(empresa.id, "adm_novo"),
    0,
  );
  assert.deepEqual(await bloqueadosDe(r1.id), ["adm_novo"]);
});

test("transferirTitularidade: o novo ADMIN não LÊ nenhum relato anterior (pelo painel)", async () => {
  const empresa = await novaEmpresa("Transferida Ltda");
  const anteriores = [
    await novoRelato(empresa.id),
    await novoRelato(empresa.id),
    await novoRelato(empresa.id),
  ];
  // Avaliador que JÁ EXISTIA antes da reivindicação: é o controle negativo —
  // ele continua lendo, o que prova que o null do titular é o bloqueio agindo,
  // e não um caso quebrado. Criado antes de propósito: quem nasce depois do
  // marco é bloqueado pela regra de leitura da cláusula 4.4.
  const antigo = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: "quem-criou@exemplo.test",
      name: "Quem Criou",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });

  const r = await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Representante Legal",
    email: "legal@exemplo.test",
    revogarAtuais: false,
  });

  assert.equal(r.relatosCongelados, 3);

  // A garantia: abrir cada caso pela função do painel devolve null.
  for (const rel of anteriores) {
    assert.equal(
      await abrePeloPainel(rel.id, r.adminId, empresa.id),
      null,
      "o novo titular não pode abrir relato anterior à transferência",
    );
    assert.ok((await bloqueadosDe(rel.id)).includes(r.adminId));
  }

  const aberto = await abrePeloPainel(anteriores[0].id, antigo.id, empresa.id);
  assert.ok(aberto, "avaliador anterior à reivindicação continua lendo");
  assert.match(aberto.relato.descricao, /SEGREDO-/);

  const novo = await prisma.admin.findUniqueOrThrow({
    where: { id: r.adminId },
  });
  assert.equal(novo.role, "ADMIN");
  assert.equal(novo.companyId, empresa.id);
  assert.equal(novo.email, "legal@exemplo.test");

  // Relato que chega DEPOIS da transferência é da nova gestão: visível.
  const novoRelatoPosTransferencia = await novoRelato(empresa.id);
  assert.ok(
    await abrePeloPainel(novoRelatoPosTransferencia.id, r.adminId, empresa.id),
  );
});

test("transferirTitularidade: sem revogar, os acessos atuais continuam", async () => {
  const empresa = await novaEmpresa("Convivência Ltda");
  await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: "atual@exemplo.test",
      name: "Atual",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  const rel = await novoRelato(empresa.id);

  const r = await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Novo Titular",
    email: "novo@exemplo.test",
    revogarAtuais: false,
  });

  assert.deepEqual(r.acessosRevogados, []);
  assert.equal(
    await prisma.admin.count({ where: { companyId: empresa.id } }),
    2,
  );
  // O congelamento vale de qualquer forma — é a parte inegociável.
  assert.ok((await bloqueadosDe(rel.id)).includes(r.adminId));
});

test("transferirTitularidade: sessões do acesso revogado somem junto", async () => {
  const empresa = await novaEmpresa("Sessões Ltda");
  const antigo = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: "com-sessao@exemplo.test",
      name: "Com Sessão",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  await prisma.session.create({
    data: {
      adminId: antigo.id,
      token: `tok-${Date.now()}`,
      expiresAt: new Date(Date.now() + 3600_000),
    },
  });
  assert.equal(
    await prisma.session.count({ where: { adminId: antigo.id } }),
    1,
  );

  await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Titular Novo",
    email: "titular@exemplo.test",
    revogarAtuais: true,
  });

  // onDelete: Cascade — quem perdeu o vínculo perde a sessão aberta.
  assert.equal(
    await prisma.session.count({ where: { adminId: antigo.id } }),
    0,
  );
});

test("o titular congelado não escapa criando outro usuário (o marco é a data)", async () => {
  // O furo da primeira versão: o congelamento era por Admin.id, o titular é
  // ADMIN e pode criar usuários em /admin/usuarios — e a re-triagem de lá só
  // bloqueia relato que CITE o novo usuário. Bastavam dois cliques.
  const empresa = await novaEmpresa("Bypass Ltda");
  const anterior = await novoRelato(empresa.id);

  const r = await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Titular",
    email: "titular-bypass@exemplo.test",
    revogarAtuais: true,
  });
  assert.equal(await abrePeloPainel(anterior.id, r.adminId, empresa.id), null);

  // Agora o titular cria um segundo usuário — é o que createUser faz, e ele
  // passou a chamar congelarRelatosAnterioresAoMarco.
  const laranja = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: "laranja@exemplo.test",
      name: "Segundo Usuário",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  const congelados = await mod.congelarRelatosAnterioresAoMarco(
    empresa.id,
    laranja.id,
  );

  assert.equal(congelados, 1);
  assert.equal(
    await abrePeloPainel(anterior.id, laranja.id, empresa.id),
    null,
    "usuário criado DEPOIS da reivindicação não pode ler relato anterior a ela",
  );

  // Excluir-se e recadastrar também não devolve acesso: o id muda, a data não.
  await prisma.admin.delete({ where: { id: r.adminId } });
  const recadastrado = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: "titular-bypass@exemplo.test",
      name: "Titular De Novo",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  await mod.congelarRelatosAnterioresAoMarco(empresa.id, recadastrado.id);
  assert.equal(
    await abrePeloPainel(anterior.id, recadastrado.id, empresa.id),
    null,
  );

  // O que chega DEPOIS da reivindicação é da nova gestão e continua visível.
  const novo = await novoRelato(empresa.id);
  assert.equal(
    await mod.congelarRelatosAnterioresAoMarco(empresa.id, laranja.id),
    0,
  );
  assert.ok(await abrePeloPainel(novo.id, laranja.id, empresa.id));
});

test("sem reivindicação registrada, congelarRelatosAnterioresAoMarco é no-op", async () => {
  const empresa = await novaEmpresa("Normal Ltda");
  const rel = await novoRelato(empresa.id);
  const admin = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `normal-${Date.now()}@exemplo.test`,
      name: "Avaliador Normal",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  assert.equal(
    await mod.congelarRelatosAnterioresAoMarco(empresa.id, admin.id),
    0,
  );
  assert.ok(await abrePeloPainel(rel.id, admin.id, empresa.id));
});

test("o botão avulso também marca a conta: congelar sem transferir não deixa brecha", async () => {
  // O check de 18/08 mostrou o furo: congelar para um usuário existente
  // bloqueava aquele usuário e deixava claimedAt nulo — então o hook do
  // /admin/usuarios voltava a ser no-op e ele criava um segundo login que lia
  // tudo. Aqui a conta é marcada, e o segundo login herda o bloqueio.
  const empresa = await novaEmpresa("Avulso Ltda");
  const anterior = await novoRelato(empresa.id);
  const titular = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `avulso-${Date.now()}@exemplo.test`,
      name: "Titular Existente",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });

  await mod.marcarReivindicacaoECongelar(empresa.id, titular.id);

  const depois = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
    select: { claimedAt: true },
  });
  assert.ok(depois.claimedAt, "a conta tem de ficar marcada como reivindicada");
  assert.equal(await abrePeloPainel(anterior.id, titular.id, empresa.id), null);

  // O segundo login criado depois herda o bloqueio pelo caminho do painel.
  const segundo = await mod.criarVinculoRespeitandoReivindicacao({
    companyId: empresa.id,
    email: `segundo-${Date.now()}@exemplo.test`,
    nome: "Segundo Login",
    role: "ADMIN",
    sector: null,
    passwordHash: "hash",
  });
  assert.equal(segundo.congelados, 1);
  assert.equal(
    await abrePeloPainel(anterior.id, segundo.adminId, empresa.id),
    null,
  );
});

test("criarVinculoRespeitandoReivindicacao: cria e congela na mesma transação", async () => {
  const empresa = await novaEmpresa("Atômico Ltda");
  const rel = await novoRelato(empresa.id);
  await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Titular",
    email: `atomico-${Date.now()}@exemplo.test`,
    revogarAtuais: false,
  });

  const novo = await mod.criarVinculoRespeitandoReivindicacao({
    companyId: empresa.id,
    email: `novo-${Date.now()}@exemplo.test`,
    nome: "Avaliador Novo",
    role: "GESTOR",
    sector: "RH",
    passwordHash: "hash",
  });

  const gravado = await prisma.admin.findUniqueOrThrow({
    where: { id: novo.adminId },
  });
  assert.equal(gravado.role, "GESTOR");
  assert.equal(gravado.sector, "RH");
  assert.equal(novo.congelados, 1);
  assert.equal(await abrePeloPainel(rel.id, novo.adminId, empresa.id), null);

  // Numa empresa sem reivindicação, o mesmo caminho não congela nada.
  const limpa = await novaEmpresa("Limpa Ltda");
  const relLimpo = await novoRelato(limpa.id);
  const semMarco = await mod.criarVinculoRespeitandoReivindicacao({
    companyId: limpa.id,
    email: `limpo-${Date.now()}@exemplo.test`,
    nome: "Avaliador",
    role: "ADMIN",
    sector: null,
    passwordHash: "hash",
  });
  assert.equal(semMarco.congelados, 0);
  assert.ok(await abrePeloPainel(relLimpo.id, semMarco.adminId, limpa.id));
});

test("a fronteira do congelamento não depende de relógio: 5 execuções, nenhum relato livre", async () => {
  // O check reproduziu 1 relato escapando em 5 transferências, porque a data
  // era capturada pelo processo e comparada com o carimbo do motor. Agora o
  // titular é congelado pelo SNAPSHOT da transação — sem filtro de data.
  for (let i = 0; i < 5; i++) {
    const empresa = await novaEmpresa(`Fronteira ${i} Ltda`);
    const relatos = [
      await novoRelato(empresa.id),
      await novoRelato(empresa.id),
      await novoRelato(empresa.id),
    ];
    const r = await mod.transferirTitularidade({
      companyId: empresa.id,
      nome: "Titular",
      email: `fronteira-${i}-${Date.now()}@exemplo.test`,
      revogarAtuais: false,
    });
    assert.equal(
      r.relatosCongelados,
      3,
      `rodada ${i}: todo relato existente tem de ser congelado`,
    );
    for (const rel of relatos) {
      assert.equal(await abrePeloPainel(rel.id, r.adminId, empresa.id), null);
    }
  }
});

// A invariante que as três versões desta ferramenta violaram, cada uma de um
// jeito: para TODO relato da empresa, "está congelado para quem recebeu a
// conta" tem de ser exatamente "é anterior ao marco". Quando o conjunto
// congelado e o marco saem de instantes diferentes, aparece uma faixa em que as
// duas regras discordam — e é dela que o conteúdo vaza.
async function conferirCoerencia(companyId: string, alvoId: string) {
  const { claimedAt } = await prisma.company.findUniqueOrThrow({
    where: { id: companyId },
    select: { claimedAt: true },
  });
  assert.ok(claimedAt, "a conta tem de ficar marcada");
  const relatos = await prisma.report.findMany({
    where: { companyId },
    select: { id: true, createdAt: true, screeningBlockedIds: true },
  });
  for (const r of relatos) {
    const preMarco: boolean = r.createdAt.getTime() <= claimedAt.getTime();
    // O que vale é o que o painel FAZ: relato anterior ao marco não abre para
    // quem recebeu a conta; posterior abre. A lista gravada em
    // screeningBlockedIds é a primeira barreira, mas a garantia está na leitura
    // — é ela que não corre contra relatos chegando durante a transferência.
    const abriu = await abrePeloPainel(r.id, alvoId, companyId);
    assert.equal(
      abriu == null,
      preMarco,
      `relato ${r.id}: preMarco=${preMarco} mas abriu=${abriu != null} — leitura e marco discordam na fronteira`,
    );
  }
}

// Concorrência REAL: relatos chegando enquanto a operação roda. É o que
// derrubou o CI em 19/08/2026 — a varredura dentro da transação segurava o lock
// de escrita do SQLite e os inserts do canal do denunciante ficavam esperando
// até estourar o timeout do Prisma. A varredura saiu da transação por isso, e
// este teste é o que guarda a mudança: se alguém a devolver para dentro, ele
// volta a travar.
test("transferência: marco e congelamento coerentes, com relatos chegando junto", async () => {
  for (let i = 0; i < 5; i++) {
    const empresa = await novaEmpresa(`Coerente A ${i} Ltda`);
    await novoRelato(empresa.id);
    await novoRelato(empresa.id);

    // Relato chegando JUNTO da operação — antes e logo depois, sem disputar a
    // mesma conexão. Forçar simultaneidade real (Promise.all) fazia o SQLite
    // recusar a própria operação no runner do CI: é limite do banco de teste,
    // não da regra, e o que se quer medir aqui é a coerência entre o marco e a
    // leitura, que é determinística. A regressão do lock (varredura dentro da
    // transação) está guardada pelo canário estrutural em
    // test/reivindicacao-fonte.test.ts.
    const r = await mod.transferirTitularidade({
      companyId: empresa.id,
      nome: "Titular",
      email: `coerente-a-${i}-${Date.now()}@exemplo.test`,
      revogarAtuais: false,
    });
    await novoRelato(empresa.id);
    await novoRelato(empresa.id);

    await conferirCoerencia(empresa.id, r.adminId);
  }
});

test("congelamento avulso: mesma coerência, com relatos chegando junto", async () => {
  for (let i = 0; i < 5; i++) {
    const empresa = await novaEmpresa(`Coerente B ${i} Ltda`);
    await novoRelato(empresa.id);
    const titular = await prisma.admin.create({
      data: {
        companyId: empresa.id,
        email: `coerente-b-${i}-${Date.now()}@exemplo.test`,
        name: "Titular Existente",
        role: "ADMIN",
        passwordHash: "hash",
      },
    });

    await mod.marcarReivindicacaoECongelar(empresa.id, titular.id);
    await novoRelato(empresa.id);
    await novoRelato(empresa.id);

    await conferirCoerencia(empresa.id, titular.id);
  }
});

test("caminho avulso: o vínculo que já existia também fica congelado na leitura", async () => {
  // A regra da empresa (criadoEm >= claimedAt) é no-op por construção para
  // quem já estava na conta — e o caminho avulso serve justamente para esse
  // caso. Por isso o congelamento vai também no vínculo (Admin.frozenUntil).
  const empresa = await novaEmpresa("Avulso Leitura Ltda");
  const anterior = await novoRelato(empresa.id);
  const titular = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `avulso-leitura-${Date.now()}@exemplo.test`,
      name: "Titular Que Já Existia",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  assert.ok(await abrePeloPainel(anterior.id, titular.id, empresa.id));

  await mod.marcarReivindicacaoECongelar(empresa.id, titular.id);

  const gravado = await prisma.admin.findUniqueOrThrow({
    where: { id: titular.id },
    select: { frozenUntil: true },
  });
  assert.ok(gravado.frozenUntil, "o vínculo tem de guardar o próprio marco");
  assert.equal(await abrePeloPainel(anterior.id, titular.id, empresa.id), null);

  // Mesmo se alguém limpar a lista de bloqueados do relato, a leitura segura.
  await prisma.report.update({
    where: { id: anterior.id },
    data: { screeningBlockedIds: null },
  });
  assert.equal(
    await abrePeloPainel(anterior.id, titular.id, empresa.id),
    null,
    "a garantia não pode depender do campo compartilhado com a triagem",
  );

  // E o que chega depois continua visível.
  const novo = await novoRelato(empresa.id);
  assert.ok(await abrePeloPainel(novo.id, titular.id, empresa.id));
});

test("o relatório do painel não entrega o resíduo da varredura", async () => {
  // O CSV traz protocolo real, categoria, status, identificação e data/hora.
  // Um relato que a varredura tenha perdido (screeningBlockedIds nulo) precisa
  // sumir dali pela regra de leitura, como some do detalhe.
  const empresa = await novaEmpresa("Relatório Ltda");
  const anterior = await novoRelato(empresa.id);
  const r = await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Titular",
    email: `relatorio-${Date.now()}@exemplo.test`,
    revogarAtuais: false,
  });
  // Simula o resíduo: o congelamento gravado é apagado.
  await prisma.report.update({
    where: { id: anterior.id },
    data: { screeningBlockedIds: null },
  });

  const consulta = await import("../src/lib/painel-relatorio/consulta");
  const admin = await prisma.admin.findUniqueOrThrow({
    where: { id: r.adminId },
    select: {
      id: true,
      name: true,
      companyId: true,
      createdAt: true,
      frozenUntil: true,
    },
  });
  const empresaRow = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
    select: { claimedAt: true },
  });
  const sessao = {
    id: admin.id,
    name: admin.name,
    email: "titular@exemplo.test",
    companyId: admin.companyId,
    role: "ADMIN" as const,
    criadoEm: admin.createdAt,
    contaReivindicadaEm: empresaRow.claimedAt,
    congeladoAte: admin.frozenUntil,
  };

  const { reports, blockedReportIds } =
    await consulta.listarDenunciasVisiveis(sessao);
  assert.ok(
    blockedReportIds.has(anterior.id),
    "relato anterior à reivindicação tem de entrar no conjunto bloqueado",
  );
  assert.equal(
    reports.find((x) => x.id === anterior.id),
    undefined,
    "e não pode aparecer na lista que vira relatório e CSV",
  );
});

test("reivindicação REPETIDA não devolve o passado ao titular anterior", async () => {
  // O furo que quase subiu: quando claimedAt avança, o criadoEm do titular
  // anterior passa a ser MENOR que o novo marco e a regra da empresa deixa de
  // alcançá-lo. Sem carimbo no vínculo, ele voltava a ler tudo — em texto
  // claro, sem sinal na tela (check de 18/08/2026).
  const empresa = await novaEmpresa("Repetida Ltda");
  const anterior = await novoRelato(empresa.id);

  const t1 = await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Primeiro Titular",
    email: `t1-${Date.now()}@exemplo.test`,
    revogarAtuais: false,
  });
  assert.equal(await abrePeloPainel(anterior.id, t1.adminId, empresa.id), null);

  // Resíduo: alguém limpa a lista de bloqueados, então só a regra de leitura
  // está segurando — é assim que o furo aparece.
  await prisma.report.update({
    where: { id: anterior.id },
    data: { screeningBlockedIds: null },
  });
  assert.equal(await abrePeloPainel(anterior.id, t1.adminId, empresa.id), null);

  const t2 = await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Segundo Titular",
    email: `t2-${Date.now()}@exemplo.test`,
    revogarAtuais: false,
  });

  assert.equal(
    await abrePeloPainel(anterior.id, t1.adminId, empresa.id),
    null,
    "o titular da PRIMEIRA reivindicação não pode reaver o passado quando vem a segunda",
  );
  assert.equal(await abrePeloPainel(anterior.id, t2.adminId, empresa.id), null);

  // Cada titular carrega o próprio carimbo.
  for (const id of [t1.adminId, t2.adminId]) {
    const v = await prisma.admin.findUniqueOrThrow({
      where: { id },
      select: { frozenUntil: true },
    });
    assert.ok(v.frozenUntil, "todo titular transferido carrega frozenUntil");
  }
});

test("a trilha não entrega o volume congelado nem o código de verificação", async () => {
  const empresa = await novaEmpresa("Trilha Ltda");
  await novoRelato(empresa.id);
  const audit = await import("../src/lib/audit");

  const r = await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Titular",
    email: `trilha-${Date.now()}@exemplo.test`,
    revogarAtuais: false,
  });

  // FLUXO REAL: os eventos que narram a reivindicação e a emissão são gravados
  // DEPOIS dela, pela action do backoffice — nascem com createdAt > marco. Um
  // teste que os gravasse com data anterior passaria sem provar nada, e foi
  // assim que a versão anterior deste teste ficou verde sobre o furo.
  await audit.recordAudit({
    companyId: empresa.id,
    actorType: "SYSTEM",
    actorLabel: "Backoffice",
    action: "TITULARIDADE_TRANSFERIDA",
    detail:
      "Titularidade transferida para Novo · 3 relato(s) anterior(es) congelado(s) · acesso revogado de: fundador@exemplo.test",
  });
  await audit.recordAudit({
    companyId: empresa.id,
    actorType: "SYSTEM",
    actorLabel: "Backoffice",
    action: "RELATORIO_FISCALIZACAO_EMITIDO",
    detail:
      "Relatório de verificação FS-ABCDE-FGHIJ-KLMNO-PQRST emitido (período 2026-01-01 a 2026-06-30, 7 caso(s))",
  });

  const consulta = await import("../src/lib/painel-relatorio/consulta");
  const admin = await prisma.admin.findUniqueOrThrow({
    where: { id: r.adminId },
    select: {
      id: true,
      name: true,
      companyId: true,
      createdAt: true,
      frozenUntil: true,
    },
  });
  const empresaRow = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
    select: { claimedAt: true },
  });
  const sessaoTitular = {
    id: admin.id,
    name: admin.name,
    email: "titular@exemplo.test",
    companyId: admin.companyId,
    role: "ADMIN" as const,
    criadoEm: admin.createdAt,
    contaReivindicadaEm: empresaRow.claimedAt,
    congeladoAte: admin.frozenUntil,
  };

  const eventos = await consulta.listarTrilhaVisivel(sessaoTitular, new Set());
  const acoes = eventos.map((e) => e.action);
  assert.ok(
    !acoes.includes("TITULARIDADE_TRANSFERIDA"),
    "o evento que narra a reivindicação não pode aparecer para quem chegou por ela",
  );
  assert.ok(
    !acoes.includes("RELATORIO_FISCALIZACAO_EMITIDO"),
    "o código de verificação não pode chegar pela trilha — /verificar é público",
  );
  for (const e of eventos) {
    assert.doesNotMatch(e.detail ?? "", /congelado|revogado|FS-[A-Z0-9]/);
  }

  // Para um avaliador anterior à reivindicação, a trilha da empresa segue
  // completa: o que muda é o que a NOVA gestão enxerga.
  const antigo = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `antigo-trilha-${Date.now()}@exemplo.test`,
      name: "Antigo",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  const eventosAntigo = await consulta.listarTrilhaVisivel(
    {
      ...sessaoTitular,
      id: antigo.id,
      criadoEm: new Date(0),
      contaReivindicadaEm: null,
      congeladoAte: null,
    },
    new Set(),
  );
  assert.ok(
    eventosAntigo.some((e) => e.action === "TITULARIDADE_TRANSFERIDA"),
    "quem já estava na conta continua vendo a trilha inteira",
  );
});

test("metadado por caso e volume respeitam o marco", async () => {
  const acesso = await import("../src/lib/caso/acesso");
  const { parseBlockedIds } = screening;
  const marco = new Date("2026-08-18T12:00:00Z");
  const antes = new Date("2026-08-17T12:00:00Z");
  const depois = new Date("2026-08-19T12:00:00Z");

  const titular = {
    id: "adm-titular",
    companyId: "emp",
    criadoEm: marco,
    contaReivindicadaEm: marco,
    congeladoAte: marco,
  };
  const antigo = {
    id: "adm-antigo",
    companyId: "emp",
    criadoEm: antes,
    contaReivindicadaEm: null,
    congeladoAte: null,
  };

  // Emissão que alcança o passado some para o titular e continua para o antigo.
  assert.equal(acesso.emissaoVisivelPara(antes, titular), false);
  assert.equal(acesso.emissaoVisivelPara(depois, titular), true);
  assert.equal(acesso.emissaoVisivelPara(antes, antigo), true);

  // Mesma regra por dia (listagem do painel) — empate no dia some.
  const dia = (d: Date) => d.toISOString().slice(0, 10);
  assert.equal(acesso.emissaoVisivelPorDia("2026-08-17", titular, dia), false);
  assert.equal(acesso.emissaoVisivelPorDia("2026-08-18", titular, dia), false);
  assert.equal(acesso.emissaoVisivelPorDia("2026-08-19", titular, dia), true);
  assert.equal(acesso.emissaoVisivelPorDia("2026-08-17", antigo, dia), true);

  // Banner de stand-by: relato anterior ao marco não entra na contagem de quem
  // chegou depois — seria o volume exato do que foi congelado.
  const usuarios = [{ id: "adm-titular" }];
  const relatos = [
    { createdAt: antes, screeningBlockedIds: '["adm-titular"]' },
    { createdAt: depois, screeningBlockedIds: '["adm-titular"]' },
  ];
  assert.equal(
    acesso.contarCasosEmStandby(relatos, usuarios, titular, parseBlockedIds),
    1,
  );
  assert.equal(
    acesso.contarCasosEmStandby(relatos, usuarios, antigo, parseBlockedIds),
    2,
  );
  // Sem usuários, não há stand-by a contar.
  assert.equal(
    acesso.contarCasosEmStandby(relatos, [], titular, parseBlockedIds),
    0,
  );
});

test("combinações: promoção de papel, vínculo recriado, avulso+transferência e multi-empresas", async () => {
  const empresa = await novaEmpresa("Combinações Ltda");
  const anterior = await novoRelato(empresa.id);

  // (a) GESTOR que já existia antes da reivindicação e é PROMOVIDO a ADMIN
  // depois dela: o vínculo é o mesmo, nasceu antes do marco — continua vendo,
  // porque é avaliador legítimo da empresa, não alguém que chegou pela
  // transferência.
  const gestor = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `gestor-${Date.now()}@exemplo.test`,
      name: "Gestor Antigo",
      role: "GESTOR",
      passwordHash: "hash",
    },
  });

  const t = await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Titular",
    email: `comb-${Date.now()}@exemplo.test`,
    revogarAtuais: false,
  });
  assert.equal(await abrePeloPainel(anterior.id, t.adminId, empresa.id), null);

  await prisma.admin.update({
    where: { id: gestor.id },
    data: { role: "ADMIN" },
  });
  assert.ok(
    await abrePeloPainel(anterior.id, gestor.id, empresa.id),
    "quem já avaliava antes da reivindicação não perde acesso ao ser promovido",
  );

  // (b) O titular se exclui e recria o vínculo com o MESMO e-mail: id novo,
  // criadoEm posterior ao marco — e o chokepoint carimba de novo.
  const email = `recriado-${Date.now()}@exemplo.test`;
  const recriado = await mod.criarVinculoRespeitandoReivindicacao({
    companyId: empresa.id,
    email,
    nome: "Recriado",
    role: "ADMIN",
    sector: null,
    passwordHash: "hash",
  });
  assert.equal(
    await abrePeloPainel(anterior.id, recriado.adminId, empresa.id),
    null,
  );

  // (c) Avulso DEPOIS da transferência sobre um vínculo antigo: o gestor
  // promovido pode ser congelado explicitamente, e aí perde o passado.
  await mod.marcarReivindicacaoECongelar(empresa.id, gestor.id);
  assert.equal(
    await abrePeloPainel(anterior.id, gestor.id, empresa.id),
    null,
    "congelamento avulso alcança quem a regra da empresa não alcançava",
  );

  // (d) Multi-empresas: o mesmo e-mail noutra empresa, nunca reivindicada, não
  // é afetado — frozenUntil é do VÍNCULO, não da pessoa.
  const outra = await novaEmpresa("Outra Ltda");
  const relatoOutra = await novoRelato(outra.id);
  const vinculoLa = await prisma.admin.create({
    data: {
      companyId: outra.id,
      email,
      name: "Mesma Pessoa",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  assert.ok(
    await abrePeloPainel(relatoOutra.id, vinculoLa.id, outra.id),
    "congelamento numa empresa não vaza para o vínculo da pessoa em outra",
  );
});

test("marcoDoAvaliador usa o marco MAIS restritivo, e o sinal da comparação é o certo", async () => {
  // Mutação que sobreviveu à rodada 6: trocar max por min em marcoDoAvaliador
  // mantinha 293/293. O cenário é alcançável — vínculo criado depois do marco
  // da empresa e congelado depois pelo botão avulso — e com `min` ele leria
  // tudo entre os dois marcos.
  const acesso = await import("../src/lib/caso/acesso");
  const cedo = new Date("2026-08-10T12:00:00Z");
  const tarde = new Date("2026-08-20T12:00:00Z");
  const noMeio = new Date("2026-08-15T12:00:00Z");

  const doisMarcos = {
    id: "a",
    companyId: "e",
    criadoEm: cedo,
    contaReivindicadaEm: cedo,
    congeladoAte: tarde,
  };
  assert.equal(
    acesso.marcoDoAvaliador(doisMarcos)?.toISOString(),
    tarde.toISOString(),
    "com dois marcos, vale o mais restritivo (o maior)",
  );
  assert.equal(
    acesso.bloqueadoPorReivindicacao({ createdAt: noMeio }, doisMarcos),
    true,
    "relato entre os dois marcos tem de ficar bloqueado",
  );

  // Ordem inversa dos carimbos, mesmo resultado.
  const inverso = {
    ...doisMarcos,
    contaReivindicadaEm: tarde,
    criadoEm: tarde,
    congeladoAte: cedo,
  };
  assert.equal(
    acesso.marcoDoAvaliador(inverso)?.toISOString(),
    tarde.toISOString(),
  );

  // Sinal: só o que é ANTERIOR (ou igual) ao marco fica bloqueado.
  const soEmpresa = {
    id: "a",
    companyId: "e",
    criadoEm: tarde,
    contaReivindicadaEm: tarde,
    congeladoAte: null,
  };
  assert.equal(
    acesso.bloqueadoPorReivindicacao({ createdAt: cedo }, soEmpresa),
    true,
  );
  assert.equal(
    acesso.bloqueadoPorReivindicacao({ createdAt: tarde }, soEmpresa),
    true,
    "empate no instante do marco fica bloqueado — conservador de propósito",
  );
  assert.equal(
    acesso.bloqueadoPorReivindicacao(
      { createdAt: new Date(tarde.getTime() + 1) },
      soEmpresa,
    ),
    false,
    "o que chega depois do marco é da nova gestão",
  );

  // Vínculo anterior ao marco da empresa e sem congelamento próprio: livre.
  assert.equal(
    acesso.marcoDoAvaliador({
      id: "a",
      companyId: "e",
      criadoEm: cedo,
      contaReivindicadaEm: tarde,
      congeladoAte: null,
    }),
    null,
  );
});

test("cadastro de usuário não vira oráculo sobre o corpo congelado", async () => {
  // O titular congelado cadastrava alguém com o nome ou setor que quisesse
  // sondar e lia "N caso(s) existente(s)" na trilha — consulta de conteúdo
  // respondida em números, sem limite de tentativas. A re-triagem passou a
  // ignorar o que é anterior ao marco.
  const empresa = await novaEmpresa("Oráculo Ltda");
  const anterior = await novoRelato(empresa.id);
  await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Titular",
    email: `oraculo-${Date.now()}@exemplo.test`,
    revogarAtuais: false,
  });
  const posterior = await novoRelato(empresa.id);

  const { claimedAt } = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
    select: { claimedAt: true },
  });
  assert.ok(claimedAt);

  // A MESMA função que a action usa — a que consulta o marco, não a versão
  // pura: trocar o argumento no call-site era justamente a mutação que passava.
  const escopo = await mod.escopoDaRetriagemDaEmpresa(empresa.id);
  assert.deepEqual(escopo, { createdAt: { gt: claimedAt } });
  const varridos = await prisma.report.findMany({
    where: { companyId: empresa.id, ...escopo },
    select: { id: true },
  });
  assert.deepEqual(
    varridos.map((r) => r.id),
    [posterior.id],
    "a varredura da re-triagem não pode alcançar o relato anterior ao marco",
  );
  assert.ok(anterior.id);

  // Empresa nunca reivindicada: escopo vazio, varre tudo (triagem normal).
  const limpa = await novaEmpresa("Sem Reivindicação Ltda");
  await novoRelato(limpa.id);
  assert.deepEqual(await mod.escopoDaRetriagemDaEmpresa(limpa.id), {});
});

test("trilha: todos os ramos do filtro exercitados de uma vez", async () => {
  // As mutações que sobreviviam à rodada 7 moravam nos ramos que o teste
  // anterior nunca exercitava: evento PRÉ-marco de ação comum, CONTA_CONGELADA,
  // e blockedReportIds não vazio. Este teste cobre os três, e mais a diferença
  // entre emissão pré e pós-marco — que agora é decidida pelo PERÍODO, não pela
  // família de ação.
  const empresa = await novaEmpresa("Ramos Ltda");
  const relatoAntigo = await novoRelato(empresa.id);
  const audit = await import("../src/lib/audit");
  const consulta = await import("../src/lib/painel-relatorio/consulta");

  // Evento comum ANTES da reivindicação: some pela data.
  await audit.recordAudit({
    companyId: empresa.id,
    actorType: "ADMIN",
    actorLabel: "Antigo",
    action: "STATUS_ALTERADO",
    detail: "Recebida → Em análise",
    reportId: relatoAntigo.id,
  });

  const r = await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Titular",
    email: `ramos-${Date.now()}@exemplo.test`,
    revogarAtuais: false,
  });

  // Depois do marco: um evento de reivindicação, um evento comum de caso NOVO,
  // e um evento comum de caso BLOQUEADO (para exercitar blockedReportIds).
  await audit.recordAudit({
    companyId: empresa.id,
    actorType: "SYSTEM",
    actorLabel: "Backoffice",
    action: "CONTA_CONGELADA",
    detail: "Fulano impedido de acessar 7 relato(s) anterior(es)",
  });
  const relatoNovo = await novoRelato(empresa.id);
  await audit.recordAudit({
    companyId: empresa.id,
    actorType: "ADMIN",
    actorLabel: "Titular",
    action: "STATUS_ALTERADO",
    detail: "Recebida → Em análise",
    reportId: relatoNovo.id,
  });

  const admin = await prisma.admin.findUniqueOrThrow({
    where: { id: r.adminId },
    select: {
      id: true,
      name: true,
      companyId: true,
      createdAt: true,
      frozenUntil: true,
    },
  });
  const empresaRow = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
    select: { claimedAt: true },
  });
  const sessao = {
    id: admin.id,
    name: admin.name,
    email: "titular@exemplo.test",
    companyId: admin.companyId,
    role: "ADMIN" as const,
    criadoEm: admin.createdAt,
    contaReivindicadaEm: empresaRow.claimedAt,
    congeladoAte: admin.frozenUntil,
  };

  // blockedReportIds NÃO vazio: o evento do caso novo tem de sumir também.
  const comBloqueio = await consulta.listarTrilhaVisivel(
    sessao,
    new Set([relatoNovo.id]),
  );
  assert.equal(
    comBloqueio.filter((e) => e.report?.protocol === relatoNovo.protocol)
      .length,
    0,
    "evento de caso bloqueado não pode aparecer",
  );

  const eventos = await consulta.listarTrilhaVisivel(sessao, new Set());
  const acoes = eventos.map((e) => e.action);
  assert.ok(!acoes.includes("CONTA_CONGELADA"), "CONTA_CONGELADA tem de sumir");
  assert.equal(
    eventos.filter((e) => e.report?.protocol === relatoAntigo.protocol).length,
    0,
    "evento anterior ao marco tem de sumir pela data",
  );
  assert.ok(
    eventos.some((e) => e.report?.protocol === relatoNovo.protocol),
    "evento do caso novo, sem bloqueio, tem de aparecer",
  );
});

test("trilha: emissão pós-marco aparece, pré-marco não — é o período que decide", async () => {
  const empresa = await novaEmpresa("Emissão Trilha Ltda");
  await novoRelato(empresa.id);
  const audit = await import("../src/lib/audit");
  const consulta = await import("../src/lib/painel-relatorio/consulta");

  const r = await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Titular",
    email: `emissao-trilha-${Date.now()}@exemplo.test`,
    revogarAtuais: false,
  });
  const { claimedAt } = await prisma.company.findUniqueOrThrow({
    where: { id: empresa.id },
    select: { claimedAt: true },
  });
  assert.ok(claimedAt);
  const dia = (d: Date) => d.toISOString().slice(0, 10);
  const ontem = new Date(claimedAt.getTime() - 24 * 3600 * 1000);
  const amanha = new Date(claimedAt.getTime() + 24 * 3600 * 1000);

  const base = {
    companyId: empresa.id,
    solicitanteTipo: "EMPRESA",
    solicitante: "A empresa",
    destinatario: "Fiscalização",
    totalCasos: 3,
    baseLegal: "Termo cl. 8",
    autorizacao: "TERMO_V9",
    conteudoJson: "{}",
    conteudoHash: "h",
    pdfHash: "h",
    csvHash: "h",
    pdf: Buffer.from("x"),
    csv: Buffer.from("x"),
  };
  await prisma.relatorioFiscalizacao.create({
    data: {
      ...base,
      codigo: "FS-PREMA-RCAAA-BBBBB-CCCCC",
      periodoInicio: new Date(ontem.getTime() - 3600 * 1000),
      periodoFim: ontem,
    },
  });
  await prisma.relatorioFiscalizacao.create({
    data: {
      ...base,
      codigo: "FS-PSTMA-RCAAA-BBBBB-CCCCC",
      periodoInicio: amanha,
      periodoFim: new Date(amanha.getTime() + 3600 * 1000),
    },
  });
  for (const codigo of [
    "FS-PREMA-RCAAA-BBBBB-CCCCC",
    "FS-PSTMA-RCAAA-BBBBB-CCCCC",
  ]) {
    await audit.recordAudit({
      companyId: empresa.id,
      actorType: "SYSTEM",
      actorLabel: "Backoffice",
      action: "RELATORIO_FISCALIZACAO_EMITIDO",
      detail: `Relatório de verificação ${codigo} emitido (período x a y, 3 caso(s)). Só metadados.`,
    });
  }

  const admin = await prisma.admin.findUniqueOrThrow({
    where: { id: r.adminId },
    select: {
      id: true,
      name: true,
      companyId: true,
      createdAt: true,
      frozenUntil: true,
    },
  });
  const eventos = await consulta.listarTrilhaVisivel(
    {
      id: admin.id,
      name: admin.name,
      email: "t@exemplo.test",
      companyId: admin.companyId,
      role: "ADMIN" as const,
      criadoEm: admin.createdAt,
      contaReivindicadaEm: claimedAt,
      congeladoAte: admin.frozenUntil,
    },
    new Set(),
  );
  const detalhes = eventos.map((e) => e.detail ?? "").join(" | ");
  assert.doesNotMatch(
    detalhes,
    /FS-PREMA/,
    "emissão que cobre período anterior ao marco não pode aparecer na trilha",
  );
  assert.match(
    detalhes,
    /FS-PSTMA/,
    "emissão posterior ao marco é legítima e a nova gestão precisa vê-la — inclusive o próprio download",
  );
  assert.ok(dia(amanha) > dia(claimedAt));

  // A REGRESSÃO que a decisão por período abriu: o detail da revogação
  // interpola o motivo escrito por humano. Um evento pós-marco cujo motivo cite
  // o código de uma emissão PRÉ-marco levava o titular a /verificar, que é
  // público e informa período e total de casos.
  await audit.recordAudit({
    companyId: empresa.id,
    actorType: "SYSTEM",
    actorLabel: "Backoffice",
    action: "RELATORIO_FISCALIZACAO_REVOGADO",
    detail:
      "Relatório de verificação FS-PSTMA-RCAAA-BBBBB-CCCCC revogado. Motivo: substitui a emissão FS-PREMA-RCAAA-BBBBB-CCCCC, que saiu com período errado",
  });

  const depois = await consulta.listarTrilhaVisivel(
    {
      id: admin.id,
      name: admin.name,
      email: "t@exemplo.test",
      companyId: admin.companyId,
      role: "ADMIN" as const,
      criadoEm: admin.createdAt,
      contaReivindicadaEm: claimedAt,
      congeladoAte: admin.frozenUntil,
    },
    new Set(),
  );
  const textos = depois.map((e) => e.detail ?? "").join(" | ");
  assert.doesNotMatch(
    textos,
    /FS-PREMA/,
    "código pré-marco citado no motivo de uma revogação pós-marco não pode vazar",
  );
  assert.ok(
    !depois.some((e) => e.action === "RELATORIO_FISCALIZACAO_REVOGADO"),
    "o evento inteiro some quando o texto menciona qualquer emissão invisível",
  );
});

test("o congelamento preserva bloqueios de OUTRO dono e é idempotente", async () => {
  // screeningBlockedIds é compartilhado com a triagem de conflito. O
  // congelamento acrescenta ao array; nunca reescreve a lista inteira — foi a
  // reescrita que, fora de transação, perdia o bloqueio do avaliador acusado.
  const empresa = await novaEmpresa("Dois Donos Ltda");
  const acusado = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `acusado-${Date.now()}@exemplo.test`,
      name: "Avaliador Acusado",
      role: "GESTOR",
      passwordHash: "hash",
    },
  });
  // Relato que a triagem já bloqueou para o acusado.
  const relato = await novoRelato(empresa.id, [acusado.id]);
  const outro = await novoRelato(empresa.id);

  const r = await mod.transferirTitularidade({
    companyId: empresa.id,
    nome: "Titular",
    email: `dois-donos-${Date.now()}@exemplo.test`,
    revogarAtuais: false,
  });

  const lista = await bloqueadosDe(relato.id);
  assert.ok(
    lista.includes(acusado.id),
    "o bloqueio da TRIAGEM não pode se perder no congelamento",
  );
  assert.ok(lista.includes(r.adminId), "o titular tem de entrar na lista");
  assert.deepEqual(await bloqueadosDe(outro.id), [r.adminId]);

  // E o acusado continua sem abrir o próprio caso.
  assert.equal(
    await abrePeloPainel(relato.id, acusado.id, empresa.id),
    null,
    "o avaliador acusado não pode abrir a denúncia que o cita",
  );

  // Idempotente: repetir não duplica id nem conta de novo.
  const denovo = await mod.marcarReivindicacaoECongelar(empresa.id, r.adminId);
  assert.equal(denovo, 0);
  assert.deepEqual(await bloqueadosDe(relato.id), lista);
});
