// Cadastro de unidades (src/lib/empresa/unidades.ts) num SQLite descartável:
// só ADMIN escreve, escopo por empresa, CNPJ opcional validado/normalizado,
// slug de filial com o mesmo gerador do provisionamento e as travas de
// exclusão (matriz/única/e com denúncias). Desde o Termo v3 (parecer 6,
// 27/08/2026), criarFilial exige o aceite da v3 — cadastrar filial é a opção
// expressa pelo contrato único da matriz — e o CNPJ de filial, quando a
// empresa tem Company.cnpj, precisa ter a MESMA RAIZ (8 primeiros dígitos,
// cláusula 3.2). A matriz é a unidade MAIS ANTIGA —
// mesma convenção do relatório (src/lib/painel-relatorio) — e por isso os
// canais dos cenários nascem com createdAt explícito.
//
// Rodar: node --import tsx --test test/unidades.test.ts

import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-unidades-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;

type Prisma = typeof import("../src/lib/db").prisma;
type Mod = typeof import("../src/lib/empresa/unidades");
let prisma: Prisma;
let mod: Mod;
let seq = 0;

// CNPJs de teste: os dois primeiros passam no módulo 11; o terceiro tem o
// último dígito verificador errado.
const CNPJ_VALIDO = "04252011000110";
const CNPJ_VALIDO_MASCARADO = "11.222.333/0001-81";
const CNPJ_INVALIDO = "11.222.333/0001-80";
// Mesma raiz do CNPJ_VALIDO (04.252.011), número de ordem 0002 — o par dos
// cenários de raiz da cláusula 3.2 (DVs conferidos pelo módulo 11).
const CNPJ_MESMA_RAIZ = "04252011000209";

// termsVersion/cnpj opcionais: o padrão (sem os campos) é a conta antiga —
// nunca aceitou termo nenhum e não tem CNPJ gravado. Os cenários de
// criarFilial passam termsVersion "v3" por causa do gate do parecer 6.
async function novaEmpresa(
  nome: string,
  dados?: { termsVersion?: string; cnpj?: string },
) {
  seq += 1;
  return prisma.company.create({
    data: {
      name: nome,
      slug: `empresa-${seq}-${Date.now()}`,
      status: "ACTIVE",
      termsVersion: dados?.termsVersion ?? null,
      cnpj: dados?.cnpj ?? null,
    },
  });
}

// Canal com createdAt explícito: quem nasce antes é a matriz, sem depender do
// relógio do teste.
async function novoCanal(
  companyId: string,
  nome: string,
  criadaEm: string,
  slug?: string,
) {
  seq += 1;
  return prisma.channel.create({
    data: {
      companyId,
      name: nome,
      slug: slug ?? `canal-${seq}-${Date.now()}`,
      createdAt: new Date(criadaEm),
    },
  });
}

async function novoRelato(companyId: string, channelId: string | null) {
  seq += 1;
  return prisma.report.create({
    data: {
      companyId,
      channelId,
      protocol: `FS-TEST-${seq}-${Date.now()}`,
      accessPasswordHash: "hash",
      category: "ASSEDIO_MORAL",
      descriptionEnc: "cifrado",
    },
  });
}

function ator(companyId: string, role: "ADMIN" | "GESTOR", nome = "Ana Admin") {
  seq += 1;
  return { id: `adm-${seq}`, name: nome, companyId, role };
}

async function auditoria(companyId: string, action: string) {
  return prisma.auditLog.findMany({
    where: { companyId, action },
    orderBy: { createdAt: "asc" },
  });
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
  mod = await import("../src/lib/empresa/unidades");
});

after(async () => {
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("listarUnidadesDaEmpresa: ordem antiga→nova, matriz marcada e contagem por unidade (sem channelId conta na matriz; nada vaza entre empresas)", async () => {
  const empresa = await novaEmpresa("Listagem Ltda");
  const outra = await novaEmpresa("Vizinha Ltda");
  const matriz = await novoCanal(
    empresa.id,
    "Principal",
    "2026-01-01T10:00:00Z",
  );
  const filial = await novoCanal(
    empresa.id,
    "Filial Sul",
    "2026-02-01T10:00:00Z",
  );
  const alheio = await novoCanal(outra.id, "Principal", "2026-01-01T10:00:00Z");

  await novoRelato(empresa.id, matriz.id);
  await novoRelato(empresa.id, null); // anterior ao backfill: conta na matriz
  await novoRelato(empresa.id, filial.id);
  await novoRelato(outra.id, alheio.id);

  const lista = await mod.listarUnidadesDaEmpresa(empresa.id);
  assert.deepEqual(
    lista.map((u) => ({
      nome: u.nome,
      principal: u.principal,
      totalDenuncias: u.totalDenuncias,
    })),
    [
      { nome: "Principal", principal: true, totalDenuncias: 2 },
      { nome: "Filial Sul", principal: false, totalDenuncias: 1 },
    ],
  );
  assert.equal(lista[0].slug, matriz.slug);

  const daOutra = await mod.listarUnidadesDaEmpresa(outra.id);
  assert.equal(daOutra.length, 1);
  assert.equal(daOutra[0].totalDenuncias, 1);
});

test("criarFilial: GESTOR não cria (e nada é gravado)", async () => {
  const empresa = await novaEmpresa("Papel Ltda");
  await novoCanal(empresa.id, "Principal", "2026-01-01T10:00:00Z");

  const r = await mod.criarFilial(ator(empresa.id, "GESTOR"), {
    nome: "Filial Norte",
  });
  assert.deepEqual(r, { ok: false, erro: mod.ERRO_SOMENTE_ADMIN });
  assert.equal(
    await prisma.channel.count({ where: { companyId: empresa.id } }),
    1,
  );
  assert.equal((await auditoria(empresa.id, "UNIDADE_CRIADA")).length, 0);
});

test("criarFilial: CNPJ inválido falha; válido (com ou sem máscara) normaliza para a máscara canônica", async () => {
  const empresa = await novaEmpresa("Fiscal Ltda", { termsVersion: "v3" });
  await novoCanal(empresa.id, "Principal", "2026-01-01T10:00:00Z");
  const admin = ator(empresa.id, "ADMIN");

  const invalido = await mod.criarFilial(admin, {
    nome: "Filial Errada",
    cnpj: CNPJ_INVALIDO,
  });
  assert.deepEqual(invalido, { ok: false, erro: mod.ERRO_CNPJ_INVALIDO });
  assert.equal(
    await prisma.channel.count({ where: { companyId: empresa.id } }),
    1,
  );

  const soDigitos = await mod.criarFilial(admin, {
    nome: "Filial Digitada",
    cnpj: CNPJ_VALIDO,
  });
  assert.ok(soDigitos.ok);
  assert.equal(soDigitos.unidade.cnpj, "04.252.011/0001-10");

  const mascarado = await mod.criarFilial(admin, {
    nome: "Filial Mascarada",
    cnpj: CNPJ_VALIDO_MASCARADO,
  });
  assert.ok(mascarado.ok);
  assert.equal(mascarado.unidade.cnpj, "11.222.333/0001-81");

  // Sem CNPJ (vazio): fica nulo, não "".
  const semCnpj = await mod.criarFilial(admin, {
    nome: "Filial Sem CNPJ",
    cnpj: "  ",
  });
  assert.ok(semCnpj.ok);
  assert.equal(semCnpj.unidade.cnpj, null);

  const gravado = await prisma.channel.findUniqueOrThrow({
    where: { id: soDigitos.unidade.id },
  });
  assert.equal(gravado.cnpj, "04.252.011/0001-10");

  const trilha = await auditoria(empresa.id, "UNIDADE_CRIADA");
  assert.equal(trilha.length, 3);
  const evento = trilha.find((t) => /Filial Digitada/.test(t.detail ?? ""));
  assert.ok(evento);
  assert.equal(evento.actorType, "ADMIN");
  assert.equal(evento.actorId, admin.id);
  assert.match(evento.detail ?? "", /Filial "Filial Digitada" criada/);
  assert.match(evento.detail ?? "", /04\.252\.011\/0001-10/);
});

test("criarFilial: slug com sufixo aleatório, único e diferente do da matriz — mesmo com o mesmo nome", async () => {
  const empresa = await novaEmpresa("Aurora Ltda", { termsVersion: "v3" });
  const matriz = await novoCanal(
    empresa.id,
    "Principal",
    "2026-01-01T10:00:00Z",
    `aurora-ltda-abc234-${Date.now()}`,
  );
  const admin = ator(empresa.id, "ADMIN");

  const f1 = await mod.criarFilial(admin, { nome: "Aurora Ltda" });
  const f2 = await mod.criarFilial(admin, { nome: "Aurora Ltda" });
  assert.ok(f1.ok);
  assert.ok(f2.ok);

  // Kebab-case do nome + sufixo aleatório de 6 (alfabeto sem 0/o/1/l), como
  // no provisionamento do signup.
  assert.match(f1.unidade.slug, /^aurora-ltda-[a-z2-9]{6}$/);
  assert.notEqual(f1.unidade.slug, matriz.slug);
  assert.notEqual(f2.unidade.slug, matriz.slug);
  assert.notEqual(f1.unidade.slug, f2.unidade.slug);

  const slugs = (
    await prisma.channel.findMany({ where: { companyId: empresa.id } })
  ).map((c) => c.slug);
  assert.equal(new Set(slugs).size, slugs.length);
});

test("editarUnidade: renomeia e edita CNPJ sem tocar o slug; vazio remove o CNPJ", async () => {
  const empresa = await novaEmpresa("Edita Ltda");
  await novoCanal(empresa.id, "Principal", "2026-01-01T10:00:00Z");
  const filial = await novoCanal(
    empresa.id,
    "Filial Leste",
    "2026-02-01T10:00:00Z",
  );
  const admin = ator(empresa.id, "ADMIN");

  const r = await mod.editarUnidade(admin, {
    unidadeId: filial.id,
    nome: "Filial Leste — Galpão 2",
    cnpj: CNPJ_VALIDO,
  });
  assert.deepEqual(r, { ok: true });

  let depois = await prisma.channel.findUniqueOrThrow({
    where: { id: filial.id },
  });
  assert.equal(depois.name, "Filial Leste — Galpão 2");
  assert.equal(depois.cnpj, "04.252.011/0001-10");
  // Renomear NUNCA muda o endereço público (QR/cartaz já impressos).
  assert.equal(depois.slug, filial.slug);

  // CNPJ inválido não passa na edição.
  const invalido = await mod.editarUnidade(admin, {
    unidadeId: filial.id,
    nome: depois.name,
    cnpj: CNPJ_INVALIDO,
  });
  assert.deepEqual(invalido, { ok: false, erro: mod.ERRO_CNPJ_INVALIDO });

  // Vazio remove o CNPJ (volta a nulo).
  const limpa = await mod.editarUnidade(admin, {
    unidadeId: filial.id,
    nome: depois.name,
    cnpj: "",
  });
  assert.deepEqual(limpa, { ok: true });
  depois = await prisma.channel.findUniqueOrThrow({ where: { id: filial.id } });
  assert.equal(depois.cnpj, null);

  const trilha = await auditoria(empresa.id, "UNIDADE_EDITADA");
  assert.equal(trilha.length, 2);
  assert.ok(
    trilha.some((t) => /"Filial Leste" \(slug:.*alterada/.test(t.detail ?? "")),
  );
});

test("editarUnidade: GESTOR não edita; ADMIN de uma empresa não alcança unidade de outra", async () => {
  const empresaA = await novaEmpresa("Empresa A Ltda");
  const empresaB = await novaEmpresa("Empresa B Ltda");
  await novoCanal(empresaA.id, "Principal", "2026-01-01T10:00:00Z");
  const unidadeB = await novoCanal(
    empresaB.id,
    "Principal",
    "2026-01-01T10:00:00Z",
  );

  const gestorB = ator(empresaB.id, "GESTOR", "Geraldo Gestor");
  const comoGestor = await mod.editarUnidade(gestorB, {
    unidadeId: unidadeB.id,
    nome: "Tentativa do Gestor",
  });
  assert.deepEqual(comoGestor, { ok: false, erro: mod.ERRO_SOMENTE_ADMIN });

  const adminA = ator(empresaA.id, "ADMIN");
  const cruzado = await mod.editarUnidade(adminA, {
    unidadeId: unidadeB.id,
    nome: "Invasão da Empresa A",
  });
  assert.deepEqual(cruzado, {
    ok: false,
    erro: mod.ERRO_UNIDADE_NAO_ENCONTRADA,
  });

  const intacta = await prisma.channel.findUniqueOrThrow({
    where: { id: unidadeB.id },
  });
  assert.equal(intacta.name, "Principal");
  assert.equal((await auditoria(empresaB.id, "UNIDADE_EDITADA")).length, 0);
});

test("excluirUnidade: unidade com denúncia não sai; matriz e única não saem; GESTOR e empresa alheia não excluem; filial vazia sai (com trilha)", async () => {
  const empresa = await novaEmpresa("Exclui Ltda");
  const sozinha = await novaEmpresa("Sozinha Ltda");
  const matriz = await novoCanal(
    empresa.id,
    "Principal",
    "2026-01-01T10:00:00Z",
  );
  const comCaso = await novoCanal(
    empresa.id,
    "Filial Com Caso",
    "2026-02-01T10:00:00Z",
  );
  const vazia = await novoCanal(
    empresa.id,
    "Filial Vazia",
    "2026-03-01T10:00:00Z",
  );
  const unica = await novoCanal(
    sozinha.id,
    "Principal",
    "2026-01-01T10:00:00Z",
  );
  await novoRelato(empresa.id, comCaso.id);

  const admin = ator(empresa.id, "ADMIN");

  // Com denúncia registrada: não sai (o histórico do caso aponta para ela).
  const comDenuncia = await mod.excluirUnidade(admin, comCaso.id);
  assert.deepEqual(comDenuncia, {
    ok: false,
    erro: mod.ERRO_EXCLUIR_COM_DENUNCIAS,
  });

  // Matriz (a mais antiga): nunca sai.
  const daMatriz = await mod.excluirUnidade(admin, matriz.id);
  assert.deepEqual(daMatriz, { ok: false, erro: mod.ERRO_EXCLUIR_MATRIZ });

  // Única unidade da empresa: nunca sai.
  const daUnica = await mod.excluirUnidade(ator(sozinha.id, "ADMIN"), unica.id);
  assert.deepEqual(daUnica, { ok: false, erro: mod.ERRO_EXCLUIR_UNICA });

  // GESTOR: não exclui nem filial vazia.
  const comoGestor = await mod.excluirUnidade(
    ator(empresa.id, "GESTOR"),
    vazia.id,
  );
  assert.deepEqual(comoGestor, { ok: false, erro: mod.ERRO_SOMENTE_ADMIN });

  // ADMIN de outra empresa: não enxerga a unidade (mesmo erro de inexistente).
  const cruzado = await mod.excluirUnidade(ator(sozinha.id, "ADMIN"), vazia.id);
  assert.deepEqual(cruzado, {
    ok: false,
    erro: mod.ERRO_UNIDADE_NAO_ENCONTRADA,
  });

  // Nada saiu até aqui.
  assert.equal(
    await prisma.channel.count({ where: { companyId: empresa.id } }),
    3,
  );

  // Filial sem denúncias, não principal: sai, com trilha de auditoria.
  const ok = await mod.excluirUnidade(admin, vazia.id);
  assert.deepEqual(ok, { ok: true });
  assert.equal(
    await prisma.channel.findUnique({ where: { id: vazia.id } }),
    null,
  );
  const trilha = await auditoria(empresa.id, "UNIDADE_EXCLUIDA");
  assert.equal(trilha.length, 1);
  assert.match(trilha[0].detail ?? "", /Filial "Filial Vazia" excluída/);
  assert.equal(trilha[0].actorId, admin.id);
});

test("criarFilial respeita o teto de unidades por empresa", async () => {
  const empresa = await novaEmpresa("Empresa Cheia", {
    termsVersion: "v3",
  });
  await novoCanal(empresa.id, "Matriz", "2026-01-01T00:00:00Z");
  // Preenche até o teto (a matriz conta como unidade).
  const faltam = mod.MAX_UNIDADES_POR_EMPRESA - 1;
  await prisma.channel.createMany({
    data: Array.from({ length: faltam }, (_, i) => ({
      companyId: empresa.id,
      name: `Filial ${i + 1}`,
      slug: `cheia-${i + 1}-${Date.now()}`,
    })),
  });

  const admin = ator(empresa.id, "ADMIN");
  const r = await mod.criarFilial(admin, { nome: "Filial Excedente" });
  assert.deepEqual(r, { ok: false, erro: mod.ERRO_LIMITE_UNIDADES });
  assert.equal(
    await prisma.channel.count({ where: { companyId: empresa.id } }),
    mod.MAX_UNIDADES_POR_EMPRESA,
  );
  assert.equal((await auditoria(empresa.id, "UNIDADE_CRIADA")).length, 0);
});

test("criarFilial: sem o aceite do Termo v3 (v2 ou nenhum) nada é criado — cadastrar filial é a opção expressa pelo contrato único (parecer 6)", async () => {
  const naV2 = await novaEmpresa("Ainda Na V2 Ltda", { termsVersion: "v2" });
  const semAceite = await novaEmpresa("Nunca Aceitou Ltda");
  await novoCanal(naV2.id, "Principal", "2026-01-01T10:00:00Z");
  await novoCanal(semAceite.id, "Principal", "2026-01-01T10:00:00Z");

  for (const empresa of [naV2, semAceite]) {
    const r = await mod.criarFilial(ator(empresa.id, "ADMIN"), {
      nome: "Filial Bloqueada",
    });
    assert.deepEqual(r, { ok: false, erro: mod.ERRO_ACEITE_TERMO_FILIAIS });
    assert.equal(
      await prisma.channel.count({ where: { companyId: empresa.id } }),
      1,
    );
    assert.equal((await auditoria(empresa.id, "UNIDADE_CRIADA")).length, 0);
  }
});

test("criarFilial: com o Termo v3 aceito a filial é criada — e versão posterior também passa (o gate é >= v3, não == v3)", async () => {
  const naV3 = await novaEmpresa("Na V3 Ltda", { termsVersion: "v3" });
  const naV4 = await novaEmpresa("Na V4 Ltda", { termsVersion: "v4" });
  await novoCanal(naV3.id, "Principal", "2026-01-01T10:00:00Z");
  await novoCanal(naV4.id, "Principal", "2026-01-01T10:00:00Z");

  const r3 = await mod.criarFilial(ator(naV3.id, "ADMIN"), {
    nome: "Filial Liberada",
  });
  assert.ok(r3.ok);

  const r4 = await mod.criarFilial(ator(naV4.id, "ADMIN"), {
    nome: "Filial Futura",
  });
  assert.ok(r4.ok);
});

test("criarFilial: CNPJ de raiz diferente da matriz falha (cláusula 3.2) e nada é criado; mesma raiz cria", async () => {
  const empresa = await novaEmpresa("Grupo Raiz Ltda", {
    termsVersion: "v3",
    cnpj: "04.252.011/0001-10", // raiz 04.252.011
  });
  await novoCanal(empresa.id, "Principal", "2026-01-01T10:00:00Z");
  const admin = ator(empresa.id, "ADMIN");

  const divergente = await mod.criarFilial(admin, {
    nome: "Filial De Outro Grupo",
    cnpj: CNPJ_VALIDO_MASCARADO, // raiz 11.222.333
  });
  assert.deepEqual(divergente, {
    ok: false,
    erro: mod.ERRO_RAIZ_CNPJ_DIVERGENTE,
  });
  assert.equal(
    await prisma.channel.count({ where: { companyId: empresa.id } }),
    1,
  );
  assert.equal((await auditoria(empresa.id, "UNIDADE_CRIADA")).length, 0);

  // Mesma raiz, outro número de ordem (0002), sem máscara: cria e normaliza.
  const mesmaRaiz = await mod.criarFilial(admin, {
    nome: "Filial Da Mesma Raiz",
    cnpj: CNPJ_MESMA_RAIZ,
  });
  assert.ok(mesmaRaiz.ok);
  assert.equal(mesmaRaiz.unidade.cnpj, "04.252.011/0002-09");
});

test("criarFilial: empresa sem Company.cnpj (conta antiga) aceita filial com qualquer CNPJ válido", async () => {
  const empresa = await novaEmpresa("Conta Antiga Ltda", {
    termsVersion: "v3",
  });
  await novoCanal(empresa.id, "Principal", "2026-01-01T10:00:00Z");

  // Sem raiz da matriz para comparar, o CNPJ da filial só precisa ser válido.
  const r = await mod.criarFilial(ator(empresa.id, "ADMIN"), {
    nome: "Filial Da Conta Antiga",
    cnpj: CNPJ_VALIDO_MASCARADO,
  });
  assert.ok(r.ok);
  assert.equal(r.unidade.cnpj, "11.222.333/0001-81");
});

test("editarUnidade: CNPJ de raiz divergente da matriz não salva (cláusula 3.2); mesma raiz salva", async () => {
  // Sem termsVersion de propósito: o gate do Termo v3 vale só para CRIAR
  // filial (o ato de optar); editar unidade existente não é a opção.
  const empresa = await novaEmpresa("Edita Raiz Ltda", {
    cnpj: "04.252.011/0003-81", // raiz 04.252.011
  });
  await novoCanal(empresa.id, "Principal", "2026-01-01T10:00:00Z");
  const filial = await novoCanal(
    empresa.id,
    "Filial Oeste",
    "2026-02-01T10:00:00Z",
  );
  const admin = ator(empresa.id, "ADMIN");

  const divergente = await mod.editarUnidade(admin, {
    unidadeId: filial.id,
    nome: "Filial Oeste",
    cnpj: CNPJ_VALIDO_MASCARADO, // raiz 11.222.333
  });
  assert.deepEqual(divergente, {
    ok: false,
    erro: mod.ERRO_RAIZ_CNPJ_DIVERGENTE,
  });
  let depois = await prisma.channel.findUniqueOrThrow({
    where: { id: filial.id },
  });
  assert.equal(depois.cnpj, null);
  assert.equal((await auditoria(empresa.id, "UNIDADE_EDITADA")).length, 0);

  // Mesma raiz da matriz: salva normalmente (Channel.cnpj não é único).
  const mesmaRaiz = await mod.editarUnidade(admin, {
    unidadeId: filial.id,
    nome: "Filial Oeste",
    cnpj: CNPJ_VALIDO,
  });
  assert.deepEqual(mesmaRaiz, { ok: true });
  depois = await prisma.channel.findUniqueOrThrow({ where: { id: filial.id } });
  assert.equal(depois.cnpj, "04.252.011/0001-10");
});
