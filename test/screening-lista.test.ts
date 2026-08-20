// Escrita atômica da lista de bloqueios da triagem de conflito
// (Report.screeningBlockedIds) num SQLite descartável. O que estes testes
// protegem é a COEXISTÊNCIA de donos: um bloqueio gravado por um dono
// sobrevive à escrita de outro — era exatamente o que o read-modify-write
// perdia (12 de 30 execuções, check de 20/08/2026), deixando o avaliador
// ACUSADO abrir a própria denúncia.
//
// Por que NÃO há rodada de concorrência forçada aqui: o repositório já
// aprendeu (54d728a → a7275fc) que corrida forçada flakeia no runner do CI.
// A proteção vem em três partes: estes testes de efeito, a FORMA das
// primitivas (um statement atômico por operação — nenhum estado da lista vive
// no cliente, logo não há janela para perder) e o canário estático em
// test/screening-lista-fonte.test.ts, que impede a volta do padrão perdedor.
//
// Rodar: node --import tsx --test test/screening-lista.test.ts

import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-screening-lista-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
process.env.APP_ENCRYPTION_KEY = "0123456789abcdef".repeat(4);
// Garante a camada 1 pura: sem refino por IA no fim-a-fim (fire-and-forget
// vira no-op e nenhum bloqueio é removido por trás dos asserts).
delete process.env.OLLAMA_TRIAGE_MODEL;

type Prisma = typeof import("../src/lib/db").prisma;
type Lista = typeof import("../src/lib/caso/screening-lista");
type Screening = typeof import("../src/lib/caso/screening");
type ScreeningInfo = typeof import("../src/lib/caso/screening-info");
type Reports = typeof import("../src/lib/caso/reports");
type Cripto = typeof import("../src/lib/caso/crypto");
let prisma: Prisma;
let lista: Lista;
let screening: Screening;
let screeningInfo: ScreeningInfo;
let reports: Reports;
let cripto: Cripto;
let seq = 0;

async function novaEmpresa(nome: string) {
  seq += 1;
  return prisma.company.create({
    data: {
      name: nome,
      slug: `empresa-lista-${seq}-${Date.now()}`,
      status: "ACTIVE",
    },
  });
}

async function novoRelato(companyId: string, bloqueados: string[] = []) {
  seq += 1;
  return prisma.report.create({
    data: {
      companyId,
      protocol: `FS-LISTA-${seq}-${Date.now()}`,
      accessPasswordHash: "hash",
      category: "ASSEDIO_MORAL",
      descriptionEnc: cripto.encrypt(`relato ${seq} sem nomes de avaliador`),
      screeningBlockedIds:
        bloqueados.length > 0 ? JSON.stringify(bloqueados) : null,
    },
  });
}

async function listaCrua(reportId: string): Promise<string | null> {
  const r = await prisma.report.findUniqueOrThrow({
    where: { id: reportId },
    select: { screeningBlockedIds: true },
  });
  return r.screeningBlockedIds;
}

async function bloqueadosDe(reportId: string): Promise<string[]> {
  return screening.parseBlockedIds(await listaCrua(reportId));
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
  lista = await import("../src/lib/caso/screening-lista");
  screening = await import("../src/lib/caso/screening");
  screeningInfo = await import("../src/lib/caso/screening-info");
  reports = await import("../src/lib/caso/reports");
  cripto = await import("../src/lib/caso/crypto");
});

after(async () => {
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("bloqueio de outro dono sobrevive; o retorno lista só o que ESTA chamada inseriu", async () => {
  const empresa = await novaEmpresa("Coexistência Ltda");
  const r = await novoRelato(empresa.id, ["adm_a"]);

  const inseridos = await lista.bloquearAvaliadores(r.id, ["adm_b", "adm_a"]);

  // adm_a já estava (outro dono): não é inserção desta chamada.
  assert.deepEqual(inseridos, ["adm_b"]);
  assert.deepEqual(await bloqueadosDe(r.id), ["adm_a", "adm_b"]);
});

test("repetir é no-op: sem duplicata na lista e retorno vazio", async () => {
  const empresa = await novaEmpresa("Idempotência Ltda");
  const r = await novoRelato(empresa.id);

  assert.deepEqual(await lista.bloquearAvaliadores(r.id, ["adm_x"]), ["adm_x"]);
  assert.deepEqual(await lista.bloquearAvaliadores(r.id, ["adm_x"]), []);
  assert.deepEqual(await bloqueadosDe(r.id), ["adm_x"]);
});

test("lista null nasce como array só com o id", async () => {
  const empresa = await novaEmpresa("Do Zero Ltda");
  const r = await novoRelato(empresa.id);
  assert.equal(await listaCrua(r.id), null);

  await lista.bloquearAvaliadores(r.id, ["adm_solo"]);

  assert.deepEqual(await bloqueadosDe(r.id), ["adm_solo"]);
});

test("relato inexistente: nada inserido, retorno vazio", async () => {
  assert.deepEqual(
    await lista.bloquearAvaliadores("relato-que-nao-existe", ["adm_a"]),
    [],
  );
});

test("liberar remove só o alvo e preserva os demais", async () => {
  const empresa = await novaEmpresa("Cirúrgica Ltda");
  const r = await novoRelato(empresa.id, ["adm_a", "adm_b", "adm_c"]);

  assert.equal(await lista.liberarAvaliador(r.id, "adm_b"), true);

  assert.deepEqual(await bloqueadosDe(r.id), ["adm_a", "adm_c"]);
});

test("liberar id ausente devolve false e não toca a lista", async () => {
  const empresa = await novaEmpresa("Ausente Ltda");
  const r = await novoRelato(empresa.id, ["adm_a"]);
  const semLista = await novoRelato(empresa.id);

  assert.equal(await lista.liberarAvaliador(r.id, "adm_zz"), false);
  assert.deepEqual(await bloqueadosDe(r.id), ["adm_a"]);

  // Lista null: também não há o que liberar (e ela continua null).
  assert.equal(await lista.liberarAvaliador(semLista.id, "adm_a"), false);
  assert.equal(await listaCrua(semLista.id), null);
});

test("liberar o último deixa '[]', que parseBlockedIds lê como lista vazia", async () => {
  const empresa = await novaEmpresa("Último Ltda");
  const r = await novoRelato(empresa.id, ["adm_unico"]);

  assert.equal(await lista.liberarAvaliador(r.id, "adm_unico"), true);

  assert.equal(await listaCrua(r.id), "[]");
  assert.deepEqual(await bloqueadosDe(r.id), []);
});

test("fim-a-fim: mensagem do denunciante soma ao bloqueio alheio; liberar um não arrasta o outro", async () => {
  const empresa = await novaEmpresa("Fim A Fim Ltda");
  // Dois avaliadores reais: a triagem da mensagem varre TODOS os membros.
  const alice = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `alice-${Date.now()}@exemplo.test`,
      name: "Alice Prado",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  const bruno = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `bruno-${Date.now()}@exemplo.test`,
      name: "Bruno Sales",
      role: "USER",
      passwordHash: "hash",
    },
  });
  // Alice foi bloqueada por OUTRO dono (ex.: restrição manual) — a mensagem
  // abaixo não a cita, então a triagem dela não tem por que reescrevê-la.
  const r = await novoRelato(empresa.id, [alice.id]);

  await reports.addReporterMessage(
    empresa.id,
    r.id,
    "quem me assediou foi o Bruno Sales, do estoque",
  );

  const depois = await bloqueadosDe(r.id);
  assert.ok(depois.includes(alice.id), "o bloqueio alheio não pode sumir");
  assert.ok(depois.includes(bruno.id), "o citado na mensagem entra na lista");

  // A explicabilidade registrou o bloqueio de QUEM esta mensagem inseriu — e
  // só dele (o mapeamento inseridos → termos casados não pode trocar de dono).
  const eventos = await screeningInfo.lerEventosDeTriagem(r.id);
  const bloqueios = eventos.filter((e) => e.tipo === "bloqueio");
  assert.deepEqual(
    bloqueios.map((e) => e.adminId),
    [bruno.id],
  );
  const bloqueio = bloqueios[0];
  assert.ok(bloqueio && bloqueio.tipo === "bloqueio");
  assert.equal(bloqueio.origem, "mensagem");

  // O refino liberando um NÃO arrasta o outro: era a corrida no sentido
  // inverso (regravar a lista filtrada por cima de um acréscimo alheio).
  assert.equal(await lista.liberarAvaliador(r.id, bruno.id), true);
  const final = await bloqueadosDe(r.id);
  assert.deepEqual(final, [alice.id]);

  // Mensagem que não cita ninguém: não mexe na lista.
  await reports.addReporterMessage(empresa.id, r.id, "alguma novidade?");
  assert.deepEqual(await bloqueadosDe(r.id), [alice.id]);
});

test("mensagem cita quem JÁ está na lista: evento sai só para o realmente inserido", async () => {
  const empresa = await novaEmpresa("Citação Repetida Ltda");
  const alice = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `alice2-${Date.now()}@exemplo.test`,
      name: "Alice Prado",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  const bruno = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `bruno2-${Date.now()}@exemplo.test`,
      name: "Bruno Sales",
      role: "USER",
      passwordHash: "hash",
    },
  });
  // Alice já está na lista por outro dono; a mensagem cita OS DOIS. Se o
  // chamador ignorar o retorno do banco (added = todos os citados), Alice
  // ganharia evento de bloqueio duplicado e voltaria ao refino — é a mutação
  // que este teste mata.
  const r = await novoRelato(empresa.id, [alice.id]);

  await reports.addReporterMessage(
    empresa.id,
    r.id,
    "quem me assediou foi o Bruno Sales, com apoio da Alice Prado",
  );

  const depois = await bloqueadosDe(r.id);
  assert.deepEqual(depois.sort(), [alice.id, bruno.id].sort());
  assert.equal(new Set(depois).size, depois.length, "sem duplicata na lista");

  const eventos = await screeningInfo.lerEventosDeTriagem(r.id);
  const bloqueios = eventos.filter((e) => e.tipo === "bloqueio");
  assert.deepEqual(
    bloqueios.map((e) => e.adminId),
    [bruno.id],
    "evento só de quem ESTA mensagem inseriu",
  );
});

test("coluna corrompida com JSON válido não-array: bloquear LANÇA e não finge inserção", async () => {
  const empresa = await novaEmpresa("Coluna Doente Ltda");

  // Objeto no lugar do array: json_insert('$[#]') devolveria o valor
  // inalterado e ainda contaria a linha — o retorno diria "inseri" sem
  // inserir, e o painel registraria um bloqueio que não trava nada.
  const obj = await novoRelato(empresa.id);
  await prisma.$executeRaw`UPDATE Report SET screeningBlockedIds = '{"a":1}' WHERE id = ${obj.id}`;
  await assert.rejects(
    () => lista.bloquearAvaliadores(obj.id, ["adm_x"]),
    /não é um array JSON/,
  );
  assert.equal(await listaCrua(obj.id), '{"a":1}', "coluna intacta");

  // Escalar também é JSON válido e sofre do mesmo silêncio sem a guarda.
  const num = await novoRelato(empresa.id);
  await prisma.$executeRaw`UPDATE Report SET screeningBlockedIds = '42' WHERE id = ${num.id}`;
  await assert.rejects(
    () => lista.bloquearAvaliadores(num.id, ["adm_x"]),
    /não é um array JSON/,
  );
  assert.equal(await listaCrua(num.id), "42", "coluna intacta");
});

test("coluna com JSON malformado: bloquear lança no próprio statement", async () => {
  const empresa = await novaEmpresa("Malformado Ltda");
  const r = await novoRelato(empresa.id);
  await prisma.$executeRaw`UPDATE Report SET screeningBlockedIds = '{' WHERE id = ${r.id}`;
  await assert.rejects(() => lista.bloquearAvaliadores(r.id, ["adm_x"]));
  assert.equal(await listaCrua(r.id), "{", "coluna intacta");
});

test("liberar sobre coluna-objeto: false e a coluna NÃO vira array de valores", async () => {
  const empresa = await novaEmpresa("Objeto Intacto Ltda");
  const r = await novoRelato(empresa.id);
  // O id procurado aparece como VALOR do objeto: sem o json_type no WHERE, o
  // EXISTS casaria e o json_group_array reescreveria o lixo como array dos
  // demais valores — remoção viraria "conserto" acidental de corrupção.
  await prisma.$executeRaw`UPDATE Report SET screeningBlockedIds = '{"a":"adm_x","b":"adm_y"}' WHERE id = ${r.id}`;

  assert.equal(await lista.liberarAvaliador(r.id, "adm_x"), false);
  assert.equal(await listaCrua(r.id), '{"a":"adm_x","b":"adm_y"}');
});

// A janela da CRIAÇÃO, intercalada de verdade: entre o create do relato e a
// escrita da triagem, outro dono bloqueia um dos citados. O evento de
// explicabilidade tem de sair SÓ de quem ESTA triagem inseriu — era a mutação
// N6 do check de 20/08/2026 ("eventos para todos os screened"), que passava
// verde. Técnica do gate one-shot de test/guarda-refino-ordem.test.ts: um
// middleware segura a PRIMEIRA escrita crua (o primeiro UPDATE da triagem —
// audit e create do relato são ORM e não disparam) e devolve soltar().
test("criação × outro dono na janela: evento de bloqueio sai só de quem esta triagem inseriu", async () => {
  const empresa = await novaEmpresa("Janela da Criação Ltda");
  const alice = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `alice-janela-${Date.now()}@exemplo.test`,
      name: "Alice Prado",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  const bruno = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `bruno-janela-${Date.now()}@exemplo.test`,
      name: "Bruno Sales",
      role: "USER",
      passwordHash: "hash",
    },
  });

  let armado = true;
  let liberarEscrita: (() => void) | null = null;
  let entregarSoltar: ((soltar: () => void) => void) | null = null;
  const congelado = new Promise<() => void>((res) => {
    entregarSoltar = res;
  });
  prisma.$use(async (params, next) => {
    if (params.action !== "executeRaw" || !armado) return next(params);
    armado = false;
    await new Promise<void>((lib) => {
      liberarEscrita = lib;
      entregarSoltar?.(() => liberarEscrita?.());
    });
    return next(params);
  });

  const criacao = reports.createReport({
    companyId: empresa.id,
    category: "ASSEDIO_MORAL",
    description:
      "fui assediada pela Alice Prado e o Bruno Sales presenciou tudo",
  });
  const soltar = await congelado;

  // O relato já existe (create é ORM); a triagem está congelada no primeiro
  // UPDATE. O "outro dono" bloqueia a Alice agora.
  const relato = await prisma.report.findFirstOrThrow({
    where: { companyId: empresa.id },
    select: { id: true },
  });
  await lista.bloquearAvaliadores(relato.id, [alice.id]);

  soltar();
  const { reportId } = await criacao;
  assert.equal(reportId, relato.id);

  // Os dois estão impedidos; a explicabilidade da criação registra só o
  // Bruno — a Alice é do outro dono, e quem comanda o evento é o retorno da
  // escrita atômica.
  const depois = await bloqueadosDe(reportId);
  assert.ok(depois.includes(alice.id), "o bloqueio do outro dono fica");
  assert.ok(depois.includes(bruno.id), "o citado inserido pela triagem fica");
  const bloqueiosDaCriacao = (
    await screeningInfo.lerEventosDeTriagem(reportId)
  ).filter((e) => e.tipo === "bloqueio");
  assert.deepEqual(
    bloqueiosDaCriacao.map((e) => e.adminId),
    [bruno.id],
    "evento de bloqueio da criação deve sair só de quem ela inseriu",
  );
});
