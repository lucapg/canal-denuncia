// Guarda do refino por IA contra desfazer RESTRIÇÃO MANUAL
// (src/lib/caso/ai-triage.ts × src/lib/caso/restricao.ts), num SQLite
// descartável e com Ollama FALSO que sempre libera (fetch interceptado, sem
// rede — mesmo formato de resposta de test/ai-triage-core.test.ts).
//
// O que estes testes protegem: a decisão humana prevalece. O modelo pode
// negar o conflito com toda a clareza do mundo — se existe evento
// restricao-manual para o avaliador, o bloqueio fica; e o evento de
// explicabilidade grava o DESFECHO real (liberado só quando removeu), não a
// intenção do modelo.
//
// Rodar: node --import tsx --test test/ai-triage-guarda.test.ts

import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-ai-guarda-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
process.env.APP_ENCRYPTION_KEY = "0123456789abcdef".repeat(4);
// Refino LIGADO: é o comportamento sob teste (os demais testes o desligam).
process.env.OLLAMA_TRIAGE_MODEL = "modelo-teste";
process.env.OLLAMA_URL = "http://ollama.test:11434";

type Prisma = typeof import("../src/lib/db").prisma;
type AiTriage = typeof import("../src/lib/caso/ai-triage");
type Restricao = typeof import("../src/lib/caso/restricao");
type Screening = typeof import("../src/lib/caso/screening");
type ScreeningInfo = typeof import("../src/lib/caso/screening-info");
type Cripto = typeof import("../src/lib/caso/crypto");
let prisma: Prisma;
let aiTriage: AiTriage;
let restricao: Restricao;
let screening: Screening;
let screeningInfo: ScreeningInfo;
let cripto: Cripto;
let seq = 0;

// Ollama falso que SEMPRE libera: a pergunta direta ("refere-se ao
// avaliador?") responde "nao" e a invertida ("é outra pessoa?") responde
// "sim" — a dupla confirmação fecha pelo desbloqueio. A variante é detectada
// pelo JSON Schema do `format`, que nomeia o campo esperado.
function ollamaLiberador(): (typeof globalThis)["fetch"] {
  return (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? "{}")) as {
      format?: unknown;
    };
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

async function novaEmpresa(nome: string) {
  seq += 1;
  return prisma.company.create({
    data: {
      name: nome,
      slug: `empresa-guarda-${seq}-${Date.now()}`,
      status: "ACTIVE",
    },
  });
}

async function novoRelato(companyId: string, bloqueados: string[] = []) {
  seq += 1;
  return prisma.report.create({
    data: {
      companyId,
      protocol: `FS-GUARDA-${seq}-${Date.now()}`,
      accessPasswordHash: "hash",
      category: "ASSEDIO_MORAL",
      descriptionEnc: cripto.encrypt(`relato ${seq}`),
      screeningBlockedIds:
        bloqueados.length > 0 ? JSON.stringify(bloqueados) : null,
    },
  });
}

async function novaMaria(companyId: string) {
  seq += 1;
  return prisma.admin.create({
    data: {
      companyId,
      email: `maria-${seq}-${Date.now()}@exemplo.test`,
      name: "Maria da Silva",
      role: "USER",
      sector: "Recursos Humanos",
      passwordHash: "hash",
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

async function eventosRefinoDe(reportId: string) {
  const r = await prisma.report.findUniqueOrThrow({
    where: { id: reportId },
    select: { screeningInfoEnc: true },
  });
  return screeningInfo
    .parseScreeningInfo(r.screeningInfoEnc)
    .filter((e) => e.tipo === "refino-ia");
}

async function trilhaDeLiberacao(reportId: string) {
  return prisma.auditLog.findMany({
    where: {
      reportId,
      action: "TRIAGEM_CONFLITO",
      detail: { contains: "liberou" },
    },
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
  screeningInfo = await import("../src/lib/caso/screening-info");
  cripto = await import("../src/lib/caso/crypto");
});

after(async () => {
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("restrição manual prevalece: o refino que liberaria NÃO remove, e o evento diz o porquê", async () => {
  const empresa = await novaEmpresa("Decisão Humana Ltda");
  const maria = await novaMaria(empresa.id);
  const gestor = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `gestor-${Date.now()}@exemplo.test`,
      name: "Gestor Um",
      role: "ADMIN",
      passwordHash: "hash",
    },
  });
  // Maria entrou na lista pela triagem por termos; um humano então a
  // restringiu de novo (alvo já na lista → só o evento manual é gravado).
  // É exatamente o cenário medido no check de 20/08: sem a guarda, o refino
  // apagava a decisão.
  const r = await novoRelato(empresa.id, [maria.id]);
  await restricao.restringirAvaliador({
    reportId: r.id,
    companyId: empresa.id,
    alvo: { id: maria.id, name: maria.name },
    por: { id: gestor.id, name: gestor.name },
    motivo: "envolvimento confirmado pela testemunha",
  });

  await comOllamaLiberador(() =>
    aiTriage.refineScreeningForReport({
      reportId: r.id,
      companyId: empresa.id,
      candidates: [{ id: maria.id, terms: ["maria"] }],
      reportText: "A Maria da Silva, do RH, participou do ocorrido.",
    }),
  );

  assert.deepEqual(await bloqueadosDe(r.id), [maria.id], "bloqueio mantido");
  assert.equal(
    (await trilhaDeLiberacao(r.id)).length,
    0,
    "sem trilha de liberação",
  );
  const eventos = await eventosRefinoDe(r.id);
  assert.equal(eventos.length, 1);
  assert.equal(eventos[0]?.liberado, false);
  assert.match(eventos[0]?.motivo ?? "", /restrição manual/);
});

test("sem restrição manual: o refino remove, audita e o evento grava liberado:true", async () => {
  const empresa = await novaEmpresa("Falso Positivo Ltda");
  const maria = await novaMaria(empresa.id);
  const r = await novoRelato(empresa.id, [maria.id]);

  await comOllamaLiberador(() =>
    aiTriage.refineScreeningForReport({
      reportId: r.id,
      companyId: empresa.id,
      candidates: [{ id: maria.id, terms: ["maria"] }],
      reportText: "A Maria citada é a da padaria, não a Maria da Silva do RH.",
    }),
  );

  assert.deepEqual(await bloqueadosDe(r.id), [], "bloqueio removido");
  assert.equal((await trilhaDeLiberacao(r.id)).length, 1);
  const eventos = await eventosRefinoDe(r.id);
  assert.equal(eventos.length, 1);
  assert.equal(eventos[0]?.liberado, true);
});

test("id já fora da lista: nada liberado agora — sem trilha e evento com liberado:false", async () => {
  const empresa = await novaEmpresa("Já Liberado Ltda");
  const maria = await novaMaria(empresa.id);
  // O candidato existe, mas a lista está vazia (outro caminho liberou antes
  // de o modelo terminar). O evento antes gravava liberado:true mesmo assim
  // (achado 3.6 do check de 20/08) — divergindo da trilha, que corretamente
  // não registrava nada.
  const r = await novoRelato(empresa.id);

  await comOllamaLiberador(() =>
    aiTriage.refineScreeningForReport({
      reportId: r.id,
      companyId: empresa.id,
      candidates: [{ id: maria.id, terms: ["maria"] }],
      reportText: "A Maria da Silva, do RH, participou do ocorrido.",
    }),
  );

  assert.deepEqual(await bloqueadosDe(r.id), []);
  assert.equal((await trilhaDeLiberacao(r.id)).length, 0);
  const eventos = await eventosRefinoDe(r.id);
  assert.equal(eventos.length, 1);
  assert.equal(eventos[0]?.liberado, false);
});
