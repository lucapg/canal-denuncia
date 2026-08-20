// A tabela de eventos da triagem (ScreeningEvent) num SQLite descartável: o
// que estes testes protegem é a PROPRIEDADE que motivou a tabela — appends
// concorrentes não se perdem (INSERT por linha, sem read-modify-write) — e a
// TRANSIÇÃO: o histórico anterior mora imutável em Report.screeningInfoEnc, a
// leitura combina os dois e a guarda do refino enxerga restrição manual
// LEGADA. Sem isso, uma restrição gravada antes da tabela sumiria da guarda e
// o refino voltaria a liberar quem um humano restringiu (check de 20/08/2026).
//
// Rodar: node --import tsx --test test/screening-info.test.ts

import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-screening-info-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
process.env.APP_ENCRYPTION_KEY = "0123456789abcdef".repeat(4);
// Refino LIGADO: o teste da guarda sobre o legado precisa dele.
process.env.OLLAMA_TRIAGE_MODEL = "modelo-teste";
process.env.OLLAMA_URL = "http://ollama.test:11434";

type Prisma = typeof import("../src/lib/db").prisma;
type ScreeningInfo = typeof import("../src/lib/caso/screening-info");
type AiTriage = typeof import("../src/lib/caso/ai-triage");
type Screening = typeof import("../src/lib/caso/screening");
type Cripto = typeof import("../src/lib/caso/crypto");
let prisma: Prisma;
let screeningInfo: ScreeningInfo;
let aiTriage: AiTriage;
let screening: Screening;
let cripto: Cripto;
let seq = 0;

// Ollama falso que SEMPRE libera (mesmo formato de ai-triage-guarda.test.ts).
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

async function novaEmpresa(nome: string) {
  seq += 1;
  return prisma.company.create({
    data: {
      name: nome,
      slug: `empresa-info-${seq}-${Date.now()}`,
      status: "ACTIVE",
    },
  });
}

async function novoRelato(
  companyId: string,
  extras: { bloqueados?: string[]; legadoEnc?: string } = {},
) {
  seq += 1;
  return prisma.report.create({
    data: {
      companyId,
      protocol: `FS-INFO-${seq}-${Date.now()}`,
      accessPasswordHash: "hash",
      category: "ASSEDIO_MORAL",
      descriptionEnc: cripto.encrypt(`relato ${seq}`),
      screeningBlockedIds:
        extras.bloqueados && extras.bloqueados.length > 0
          ? JSON.stringify(extras.bloqueados)
          : null,
      screeningInfoEnc: extras.legadoEnc ?? null,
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
  screeningInfo = await import("../src/lib/caso/screening-info");
  aiTriage = await import("../src/lib/caso/ai-triage");
  screening = await import("../src/lib/caso/screening");
  cripto = await import("../src/lib/caso/crypto");
});

after(async () => {
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("dois appends viram duas linhas: nada se perde nem se sobrescreve", async () => {
  const empresa = await novaEmpresa("Append Ltda");
  const r = await novoRelato(empresa.id);

  await screeningInfo.appendScreeningEvents(r.id, [
    {
      tipo: "bloqueio",
      adminId: "adm_a",
      origem: "criacao",
      termos: ["alice"],
      em: "2026-08-20T10:00:00.000Z",
    },
  ]);
  await screeningInfo.appendScreeningEvents(r.id, [
    {
      tipo: "restricao-manual",
      adminId: "adm_b",
      porAdminId: "adm_chefe",
      porNome: "Gestor Um",
      motivo: "impedimento declarado",
      em: "2026-08-20T10:05:00.000Z",
    },
  ]);

  const linhas = await prisma.screeningEvent.findMany({
    where: { reportId: r.id },
    orderBy: { createdAt: "asc" },
  });
  assert.equal(linhas.length, 2);
  assert.deepEqual(
    linhas.map((l) => [l.type, l.adminId]),
    [
      ["bloqueio", "adm_a"],
      ["restricao-manual", "adm_b"],
    ],
  );

  const eventos = await screeningInfo.lerEventosDeTriagem(r.id);
  assert.deepEqual(
    eventos.map((e) => e.adminId),
    ["adm_a", "adm_b"],
  );
});

test("legado + tabela: a leitura combina os dois em ordem cronológica", async () => {
  const empresa = await novaEmpresa("Legado Ltda");
  const legado = [
    {
      tipo: "bloqueio",
      adminId: "adm_antigo",
      origem: "criacao",
      termos: ["maria"],
      em: "2026-08-01T09:00:00.000Z",
    },
    {
      tipo: "refino-ia",
      adminId: "adm_antigo",
      veredito: "incerto",
      motivo: "contexto insuficiente",
      liberado: false,
      em: "2026-08-01T09:02:00.000Z",
    },
  ];
  const r = await novoRelato(empresa.id, {
    legadoEnc: cripto.encrypt(JSON.stringify(legado)),
  });
  await screeningInfo.appendScreeningEvents(r.id, [
    {
      tipo: "restricao-manual",
      adminId: "adm_novo",
      porAdminId: "adm_chefe",
      porNome: "Gestor Um",
      motivo: "novo impedimento",
      em: "2026-08-20T11:00:00.000Z",
    },
  ]);

  const eventos = await screeningInfo.lerEventosDeTriagem(r.id);
  assert.deepEqual(
    eventos.map((e) => [e.tipo, e.adminId]),
    [
      ["bloqueio", "adm_antigo"],
      ["refino-ia", "adm_antigo"],
      ["restricao-manual", "adm_novo"],
    ],
  );
  // O campo legado permanece intocado: a escrita nova não o regrava.
  const cru = await prisma.report.findUniqueOrThrow({
    where: { id: r.id },
    select: { screeningInfoEnc: true },
  });
  assert.deepEqual(
    screeningInfo.parseScreeningInfo(cru.screeningInfoEnc),
    legado,
  );
});

test("guarda vê restrição manual que existe SÓ no legado: o refino não libera", async () => {
  const empresa = await novaEmpresa("Guarda Legada Ltda");
  const maria = await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: `maria-info-${Date.now()}@exemplo.test`,
      name: "Maria da Silva",
      role: "USER",
      passwordHash: "hash",
    },
  });
  // A restrição manual foi gravada ANTES da tabela existir: só no campo.
  const r = await novoRelato(empresa.id, {
    bloqueados: [maria.id],
    legadoEnc: cripto.encrypt(
      JSON.stringify([
        {
          tipo: "restricao-manual",
          adminId: maria.id,
          porAdminId: "adm_chefe",
          porNome: "Gestor Um",
          motivo: "irmã do acusado",
          em: "2026-08-10T08:00:00.000Z",
        },
      ]),
    ),
  });

  await comOllamaLiberador(() =>
    aiTriage.refineScreeningForReport({
      reportId: r.id,
      companyId: empresa.id,
      candidates: [{ id: maria.id, terms: ["maria"] }],
      reportText: "relato citando Maria da Silva",
    }),
  );

  const bloqueados = screening.parseBlockedIds(
    (
      await prisma.report.findUniqueOrThrow({
        where: { id: r.id },
        select: { screeningBlockedIds: true },
      })
    ).screeningBlockedIds,
  );
  assert.deepEqual(
    bloqueados,
    [maria.id],
    "restrição legada tem de prevalecer",
  );
  const refino = (await screeningInfo.lerEventosDeTriagem(r.id)).filter(
    (e) => e.tipo === "refino-ia",
  );
  assert.equal(refino.length, 1);
  assert.equal(refino[0]?.tipo === "refino-ia" && refino[0].liberado, false);
});

test("a linha da tabela não expõe conteúdo: motivo cifrado, projeções em claro", async () => {
  const empresa = await novaEmpresa("Cifra Ltda");
  const r = await novoRelato(empresa.id);
  const motivo = "suspeita-sigilosa-sobre-o-financeiro";

  await screeningInfo.appendScreeningEvents(r.id, [
    {
      tipo: "restricao-manual",
      adminId: "adm_x",
      porAdminId: "adm_chefe",
      porNome: "Gestora Dois",
      motivo,
      em: "2026-08-20T12:00:00.000Z",
    },
  ]);

  const linha = await prisma.screeningEvent.findFirstOrThrow({
    where: { reportId: r.id },
  });
  assert.equal(linha.type, "restricao-manual");
  assert.equal(linha.adminId, "adm_x");
  assert.ok(!linha.payloadEnc.includes(motivo), "motivo não pode ir em claro");
  assert.ok(
    !linha.payloadEnc.includes("Gestora Dois"),
    "nome não pode ir em claro",
  );
  // E a leitura reconstrói o evento inteiro, com o motivo.
  const [evento] = await screeningInfo.lerEventosDeTriagem(r.id);
  assert.ok(evento && evento.tipo === "restricao-manual");
  assert.equal(evento.motivo, motivo);
});
