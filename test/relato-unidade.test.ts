// Seleção de unidade no relato do denunciante (submitReport, /c/[slug]) num
// SQLite descartável, SEM rede: o Turnstile fica desligado (sem chaves) e o
// refino por IA é no-op (sem OLLAMA_TRIAGE_MODEL). O que estes testes
// protegem é o VÍNCULO do relato com a unidade: a escolhida pelo denunciante
// quando válida, o canal do link de entrada quando o campo não vem — e a
// recusa EXPLÍCITA (erro, nunca silêncio) quando o id aponta para unidade de
// outra empresa ou inexistente, que é o que impede um formulário forjado de
// pendurar denúncia no canal alheio.
//
// A requisição é simulada só no que o action usa de verdade: `after()` (o
// expurgo oportunista de anexos) precisa do afterContext do workStore — aqui
// um stub que registra sem executar. NÃO há request store com headers de
// propósito: o canal do denunciante não pode ler origem nenhuma
// (docs/anonimato.md); se alguém um dia enfiar um headers() no caminho do
// envio, estes testes quebram junto com test/anonimato-fonte.test.ts.
//
// Rodar: node --import tsx --test test/relato-unidade.test.ts

import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { AsyncLocalStorage } from "node:async_hooks";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-relato-unidade-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
process.env.APP_ENCRYPTION_KEY = "0123456789abcdef".repeat(4);
delete process.env.TURNSTILE_SITE_KEY;
delete process.env.TURNSTILE_SECRET_KEY;
// Camada 1 pura: sem refino por IA, o fire-and-forget vira no-op.
delete process.env.OLLAMA_TRIAGE_MODEL;
// O Next só instancia um AsyncLocalStorage real quando ele existe no global
// (no runtime do servidor existe; no Node cru, não).
(globalThis as unknown as { AsyncLocalStorage: unknown }).AsyncLocalStorage =
  AsyncLocalStorage;

type Prisma = typeof import("../src/lib/db").prisma;
type Actions = typeof import("../src/app/c/[slug]/actions");
let prisma: Prisma;
let actions: Actions;

const ERRO_UNIDADE =
  "Unidade inválida para este canal. Recarregue a página e tente de novo.";

// Simulação mínima da requisição: só o workStore, para o `after()` do expurgo
// de anexos ter um afterContext (stub — as tarefas não executam; o expurgo
// não é o assunto destes testes).
async function comoRequisicao<T>(fn: () => Promise<T>): Promise<T> {
  const { workAsyncStorage } =
    await import("next/dist/server/app-render/work-async-storage.external");
  const workStore = {
    route: "/c/[slug]",
    afterContext: { after: () => {} },
  } as never;
  return workAsyncStorage.run(workStore, fn);
}

let seq = 0;

async function novaEmpresa(nome: string) {
  seq += 1;
  return prisma.company.create({
    data: {
      name: nome,
      slug: `empresa-unidade-${seq}-${Date.now()}`,
      status: "ACTIVE",
    },
  });
}

async function novoCanal(companyId: string, nome: string) {
  seq += 1;
  return prisma.channel.create({
    data: { companyId, name: nome, slug: `canal-unidade-${seq}-${Date.now()}` },
  });
}

function fdRelato(extra: Record<string, string> = {}) {
  const fd = new FormData();
  fd.set("category", "ASSEDIO_MORAL");
  fd.set(
    "description",
    "Relato de teste com detalhes suficientes para passar na validação.",
  );
  fd.set("identify", "anonimo");
  for (const [k, v] of Object.entries(extra)) fd.set(k, v);
  return fd;
}

async function enviar(slug: string, fd: FormData) {
  return comoRequisicao(() => actions.submitReport(slug, { ok: false }, fd));
}

async function relatoPorProtocolo(protocol: string) {
  return prisma.report.findUniqueOrThrow({
    where: { protocol },
    select: { channelId: true, companyId: true },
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
  actions = await import("../src/app/c/[slug]/actions");
});

after(async () => {
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("unidade válida da mesma empresa: relato gravado com o channelId escolhido", async () => {
  const empresa = await novaEmpresa("Matriz e Filial Ltda");
  const matriz = await novoCanal(empresa.id, "Matriz");
  const filial = await novoCanal(empresa.id, "Filial Norte");

  // Entra pelo link da matriz e indica a filial.
  const r = await enviar(matriz.slug, fdRelato({ unidadeId: filial.id }));
  assert.equal(r.ok, true, r.error);
  assert.ok(r.result);
  assert.equal(typeof r.result.protocol, "string");
  assert.equal(typeof r.result.password, "string");

  const relato = await relatoPorProtocolo(r.result.protocol);
  assert.equal(relato.channelId, filial.id);
  assert.equal(relato.companyId, empresa.id);
});

test("unidade de OUTRA empresa ou inexistente: erro claro e nada gravado", async () => {
  const empresa = await novaEmpresa("Empresa Alvo Ltda");
  const canal = await novoCanal(empresa.id, "Principal");
  const outra = await novaEmpresa("Empresa Alheia Ltda");
  const canalAlheio = await novoCanal(outra.id, "Principal");

  // Canal existente, mas de outra empresa: rejeita com a mensagem exata.
  const cruzado = await enviar(
    canal.slug,
    fdRelato({ unidadeId: canalAlheio.id }),
  );
  assert.deepEqual(cruzado, { ok: false, error: ERRO_UNIDADE });

  // Id que não existe: mesma recusa explícita.
  const fantasma = await enviar(
    canal.slug,
    fdRelato({ unidadeId: "nao-existe-000" }),
  );
  assert.deepEqual(fantasma, { ok: false, error: ERRO_UNIDADE });

  // Nada foi gravado — nem na empresa de entrada, nem na alheia.
  assert.equal(
    await prisma.report.count({ where: { companyId: empresa.id } }),
    0,
  );
  assert.equal(
    await prisma.report.count({ where: { companyId: outra.id } }),
    0,
  );
});

test("sem o campo: comportamento de sempre — channelId do canal do slug de entrada", async () => {
  const empresa = await novaEmpresa("Sem Seleção Ltda");
  await novoCanal(empresa.id, "Matriz");
  const filial = await novoCanal(empresa.id, "Filial Sul");

  // Entra pela filial e não envia unidadeId: fica a filial (o canal de
  // entrada), não a matriz.
  const r = await enviar(filial.slug, fdRelato());
  assert.equal(r.ok, true, r.error);
  assert.ok(r.result);
  const relato = await relatoPorProtocolo(r.result.protocol);
  assert.equal(relato.channelId, filial.id);
  assert.equal(relato.companyId, empresa.id);

  // Campo vazio (valor que o select nunca produz) vale como ausente.
  const vazio = await enviar(filial.slug, fdRelato({ unidadeId: "" }));
  assert.equal(vazio.ok, true, vazio.error);
  assert.ok(vazio.result);
  const relatoVazio = await relatoPorProtocolo(vazio.result.protocol);
  assert.equal(relatoVazio.channelId, filial.id);
});
