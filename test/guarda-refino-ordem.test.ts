// As DUAS metades da guarda do refino e a ORDEM das escritas da restrição
// manual (src/lib/caso/ai-triage.ts × src/lib/caso/restricao.ts), num SQLite
// descartável e com Ollama FALSO que sempre libera.
//
// Por que este arquivo existe, separado de test/ai-triage-guarda.test.ts:
// aquele prova que a decisão humana prevalece quando a restrição JÁ está
// registrada. Este prova as três coisas que sustentam a garantia quando os
// dois fluxos se cruzam — e que passavam VERDES sem ele (check de 20/08/2026):
//
//   1. a PRÉ-guarda existe: com restrição manual registrada, o refino não
//      chega a mexer na lista. Sem ela, o refino remove e só depois reverte —
//      e nessa janela o restringido abre o caso.
//   2. a PÓS-guarda existe: se a restrição chega DEPOIS da pré-guarda ter
//      lido e ANTES da remoção, a reversão devolve o bloqueio.
//   3. a ORDEM do lado manual: o evento restricao-manual é gravado ANTES da
//      escrita na lista. Invertida, o refino não vê o evento, remove, e nada
//      reverte — o furo que o lote veio consertar volta inteiro.
//
// Como a intercalação é forçada: um middleware do Prisma segura a PRIMEIRA
// escrita crua ($executeRaw) e a solta sob comando. É one-shot — arma, pega a
// primeira, desarma —, então basta disparar primeiro o lado que se quer
// congelar. Determinístico: nada de corrida com sorte, que o CI já provou
// flakear (54d728a → a7275fc).
//
// Rodar: node --import tsx --test test/guarda-refino-ordem.test.ts

import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-guarda-ordem-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
process.env.APP_ENCRYPTION_KEY = "0123456789abcdef".repeat(4);
// Refino LIGADO: é o comportamento sob teste.
process.env.OLLAMA_TRIAGE_MODEL = "modelo-teste";
process.env.OLLAMA_URL = "http://ollama.test:11434";

type Prisma = typeof import("../src/lib/db").prisma;
type AiTriage = typeof import("../src/lib/caso/ai-triage");
type Restricao = typeof import("../src/lib/caso/restricao");
type Screening = typeof import("../src/lib/caso/screening");
type Cripto = typeof import("../src/lib/caso/crypto");
let prisma: Prisma;
let aiTriage: AiTriage;
let restricao: Restricao;
let screening: Screening;
let cripto: Cripto;
let seq = 0;

// Ollama falso que SEMPRE libera (mesmo formato de ai-triage-guarda.test.ts):
// a pergunta direta responde "nao" e a invertida "sim", e a dupla confirmação
// fecha pelo desbloqueio. Sem isso, não há o que a guarda impedir.
function ollamaLiberador(): (typeof globalThis)["fetch"] {
  return (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? "{}")) as { format?: unknown };
    const inversa = JSON.stringify(body.format ?? {}).includes(
      "citado_e_outra_pessoa",
    );
    const content = inversa
      ? { citado_e_outra_pessoa: "sim", motivo: "trata-se de um homônimo" }
      : { refere_se_ao_avaliador: "nao", motivo: "trata-se de um homônimo" };
    return new Response(
      JSON.stringify({ message: { content: JSON.stringify(content) } }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  }) as typeof fetch;
}

async function comOllamaLiberador<T>(fn: () => Promise<T>): Promise<T> {
  const previous = globalThis.fetch;
  globalThis.fetch = ollamaLiberador();
  try {
    return await fn();
  } finally {
    globalThis.fetch = previous;
  }
}

// ---------------------------------------------------------------------------
// Congelador da primeira escrita crua
// ---------------------------------------------------------------------------
//
// `escritasCruas` conta os $executeRaw (as duas primitivas da lista são os
// únicos deste fecho de código). `congelarProximaEscrita` arma o gate: a
// próxima escrita para e devolve um `soltar()`. Como é one-shot, quem dispara
// primeiro é quem fica congelado — é assim que se escolhe o ponto da
// intercalação sem depender de contar operações.
let escritasCruas = 0;
let gateArmado = false;
let soltarGate: (() => void) | null = null;
let gateDisparou: (() => void) | null = null;

function congelarProximaEscrita(): Promise<() => void> {
  gateArmado = true;
  return new Promise<() => void>((resolveArmado) => {
    gateDisparou = () => resolveArmado(() => soltarGate?.());
  });
}

async function novaEmpresa(nome: string) {
  seq += 1;
  return prisma.company.create({
    data: {
      name: nome,
      slug: `empresa-ordem-${seq}-${Date.now()}`,
      status: "ACTIVE",
    },
  });
}

async function novaMaria(companyId: string) {
  seq += 1;
  return prisma.admin.create({
    data: {
      companyId,
      email: `maria-ordem-${seq}-${Date.now()}@exemplo.test`,
      name: "Maria da Silva",
      role: "USER",
      sector: "Recursos Humanos",
      passwordHash: "hash",
    },
  });
}

async function novoGestor(companyId: string) {
  seq += 1;
  return prisma.admin.create({
    data: {
      companyId,
      email: `gestor-ordem-${seq}-${Date.now()}@exemplo.test`,
      name: "Gestor Um",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
}

async function novoRelato(companyId: string, bloqueados: string[]) {
  seq += 1;
  return prisma.report.create({
    data: {
      companyId,
      protocol: `FS-ORDEM-${seq}-${Date.now()}`,
      accessPasswordHash: "hash",
      category: "ASSEDIO_MORAL",
      descriptionEnc: cripto.encrypt(`relato ${seq} citando Maria da Silva`),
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

// O refino de UM candidato, com o modelo mandando liberar.
function refinar(reportId: string, companyId: string, adminId: string) {
  return comOllamaLiberador(() =>
    aiTriage.refineScreeningForReport({
      reportId,
      companyId,
      candidates: [{ id: adminId, terms: ["maria"] }],
      reportText: "relato citando Maria da Silva",
    }),
  );
}

function restringir(
  reportId: string,
  companyId: string,
  alvoId: string,
  porId: string,
) {
  return restricao.restringirAvaliador({
    reportId,
    companyId,
    alvo: { id: alvoId, name: "Maria da Silva" },
    por: { id: porId, name: "Gestor Um" },
    motivo: "irmã do acusado — impedimento declarado pelo comitê",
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
  aiTriage = await import("../src/lib/caso/ai-triage");
  restricao = await import("../src/lib/caso/restricao");
  screening = await import("../src/lib/caso/screening");
  cripto = await import("../src/lib/caso/crypto");

  prisma.$use(async (params, next) => {
    if (params.action !== "executeRaw") return next(params);
    escritasCruas += 1;
    if (gateArmado) {
      gateArmado = false;
      await new Promise<void>((liberar) => {
        soltarGate = liberar;
        gateDisparou?.();
      });
    }
    return next(params);
  });
});

after(async () => {
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

// 1) PRÉ-guarda. Sem ela a suíte fica verde: a pós-guarda reverte e o estado
// final é o mesmo. O que a pré garante é que a lista NUNCA chega a perder o
// id — sem isso existe uma janela real (uma ida ao banco) em que o avaliador
// restringido a mão consegue abrir o caso.
test("restrição já registrada: o refino não emite NENHUMA escrita na lista", async () => {
  const empresa = await novaEmpresa("Pré-guarda Ltda");
  const maria = await novaMaria(empresa.id);
  const gestor = await novoGestor(empresa.id);
  const relato = await novoRelato(empresa.id, [maria.id]);

  await restringir(relato.id, empresa.id, maria.id, gestor.id);

  const antes = escritasCruas;
  await refinar(relato.id, empresa.id, maria.id);
  const escritasDoRefino = escritasCruas - antes;

  assert.equal(
    escritasDoRefino,
    0,
    "o refino removeu (e talvez tenha revertido): com restrição manual registrada ele não pode tocar a lista",
  );
  assert.deepEqual(await bloqueadosDe(relato.id), [maria.id]);
});

// 2) PÓS-guarda. A restrição inteira acontece DEPOIS de a pré-guarda ter lido
// o histórico e ANTES de a remoção acontecer — a janela que só a reversão
// cobre. Congelamos a primeira escrita crua, que é a remoção do refino.
test("restrição chega entre a pré-guarda e a remoção: a reversão devolve o bloqueio", async () => {
  const empresa = await novaEmpresa("Pós-guarda Ltda");
  const maria = await novaMaria(empresa.id);
  const gestor = await novoGestor(empresa.id);
  const relato = await novoRelato(empresa.id, [maria.id]);

  // O refino começa e congela na remoção: neste ponto a pré-guarda já leu o
  // histórico e não viu restrição nenhuma.
  const congelado = congelarProximaEscrita();
  const refino = refinar(relato.id, empresa.id, maria.id);
  const soltar = await congelado;

  // O humano restringe agora, com a remoção ainda pendurada.
  await restringir(relato.id, empresa.id, maria.id, gestor.id);

  soltar();
  await refino;

  assert.deepEqual(
    await bloqueadosDe(relato.id),
    [maria.id],
    "a remoção passou e nada a reverteu: a pós-guarda não está protegendo",
  );
});

// 3) A ORDEM do lado manual. O evento restricao-manual tem de ser gravado
// ANTES da escrita na lista. Congelamos a primeira escrita crua — que é a
// escrita da LISTA pela restrição — e rodamos o refino inteiro nesse ponto:
// com a ordem certa o evento já está no histórico e a pré-guarda recusa; com
// a ordem invertida o refino não vê evento nenhum, remove, e a reversão
// também não dispara.
test("ordem do lado manual: o evento entra no histórico antes da escrita na lista", async () => {
  const empresa = await novaEmpresa("Ordem Ltda");
  const maria = await novaMaria(empresa.id);
  const gestor = await novoGestor(empresa.id);
  const relato = await novoRelato(empresa.id, [maria.id]);

  // A restrição começa e congela na escrita da lista.
  const congelado = congelarProximaEscrita();
  const manual = restringir(relato.id, empresa.id, maria.id, gestor.id);
  const soltar = await congelado;

  // O refino roda INTEIRO com a restrição pendurada nesse ponto.
  await refinar(relato.id, empresa.id, maria.id);

  assert.deepEqual(
    await bloqueadosDe(relato.id),
    [maria.id],
    "o refino liberou quem estava sendo restringido: o evento manual precisa ser gravado ANTES da escrita na lista",
  );

  soltar();
  await manual;

  assert.deepEqual(await bloqueadosDe(relato.id), [maria.id]);
});
