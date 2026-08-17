// Cadastro self-service (/comecar, server action submitSignup) num SQLite
// descartável, SEM rede: a BrasilAPI e a Brevo são um mock de fetch; o
// Turnstile fica desligado (sem chaves) salvo no teste que o liga; a
// requisição do Next é simulada só para `headers()` (rate limit por origem).
// Cobre os dois fluxos: A (sem BREVO_API_KEY, provisiona na hora — só fora
// de produção) e B (double opt-in: PendingSignup + e-mail de verificação).
// São testes de CARACTERIZAÇÃO — afirmam o comportamento vigente (mensagens,
// ordem das checagens, campos gravados) para o fatiamento não mudar nada.
//
// Rodar: node --import tsx --test test/signup-comecar.test.ts

import test, { before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { AsyncLocalStorage } from "node:async_hooks";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-signup-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
// Base pública fixa: os links de e-mail e do resultado saem daqui, e assim
// publicBaseUrl() não precisa do host da requisição.
const BASE = "https://farol.test";
process.env.APP_PUBLIC_URL = BASE;
delete process.env.BREVO_API_KEY;
delete process.env.TURNSTILE_SITE_KEY;
delete process.env.TURNSTILE_SECRET_KEY;
// O Next só instancia um AsyncLocalStorage real quando ele existe no global
// (no runtime do servidor existe; no Node cru, não).
(globalThis as unknown as { AsyncLocalStorage: unknown }).AsyncLocalStorage =
  AsyncLocalStorage;

type Prisma = typeof import("../src/lib/db").prisma;
type Actions = typeof import("../src/app/comecar/actions");
let prisma: Prisma;
let actions: Actions;
let tokenKey: typeof import("../src/lib/auth/token").tokenKey;
let TERMS_VERSION: string;
let TRIAL_DAYS: number;
let PLANO: string;

// ---- Simulação da requisição (só headers(); o IP alimenta o rate limit) ----

async function comoRequisicao<T>(ip: string, fn: () => Promise<T>): Promise<T> {
  const { workAsyncStorage } =
    await import("next/dist/server/app-render/work-async-storage.external");
  const { workUnitAsyncStorage } =
    await import("next/dist/server/app-render/work-unit-async-storage.external");
  const workStore = {
    route: "/comecar",
    isStaticGeneration: false,
    forceStatic: false,
    dynamicShouldError: false,
  } as never;
  const requestStore = {
    type: "request",
    phase: "action",
    headers: new Headers({ "x-forwarded-for": ip }),
    implicitTags: { tags: [], expirationsByCacheKind: new Map() },
  } as never;
  return workAsyncStorage.run(workStore, () =>
    workUnitAsyncStorage.run(requestStore, fn),
  );
}

// ---- Mock de rede: BrasilAPI (Receita) e Brevo (e-mail) -------------------

type Receita = {
  razao_social: string;
  descricao_situacao_cadastral?: string;
  porte?: string;
  capital_social?: number;
};
// digits → resposta; "404" = não existe; "fora" = API indisponível (500).
let receita: Record<string, Receita | "404" | "fora"> = {};
type Email = { to: string; subject: string; html: string };
let emails: Email[] = [];
let brevoForaDoAr = false;
let consultasReceita: string[] = [];

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const fetchOriginal = globalThis.fetch;
function instalarMock() {
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    const cnpj = /^https:\/\/brasilapi\.com\.br\/api\/cnpj\/v1\/(\d+)$/.exec(
      url,
    );
    if (cnpj) {
      consultasReceita.push(cnpj[1]);
      const r = receita[cnpj[1]];
      if (!r || r === "fora") return jsonResponse(500, { message: "fora" });
      if (r === "404") return jsonResponse(404, { message: "não existe" });
      return jsonResponse(200, r);
    }
    if (url === "https://api.brevo.com/v3/smtp/email") {
      if (brevoForaDoAr) throw new TypeError("fetch failed");
      const body = JSON.parse(String(init?.body)) as {
        to: { email: string }[];
        subject: string;
        htmlContent: string;
      };
      emails.push({
        to: body.to[0].email,
        subject: body.subject,
        html: body.htmlContent,
      });
      return jsonResponse(201, { messageId: "x" });
    }
    throw new Error(`fetch inesperado no teste: ${url}`);
  };
}

// Sem BREVO_API_KEY o módulo de e-mail só loga: capturamos o console.info para
// provar que alerta e boas-vindas foram CHAMADOS.
let logs: string[] = [];
const infoOriginal = console.info;

// ---- Dados de cadastro ------------------------------------------------------

// CNPJ válido a partir de 12 dígitos (dígitos verificadores por módulo 11).
function cnpjDe(base12: string): string {
  const dv = (digits: string, pesos: number[]) => {
    const soma = pesos.reduce((acc, p, i) => acc + Number(digits[i]) * p, 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const d1 = dv(base12, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = dv(base12 + d1, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return `${base12}${d1}${d2}`;
}
function fmt(digits: string): string {
  return digits.replace(
    /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
    "$1.$2.$3/$4-$5",
  );
}

let seq = 0;
// Um CNPJ novo por cenário (a BrasilAPI é cacheada por CNPJ no processo).
function novoCnpj(): string {
  seq += 1;
  return cnpjDe(String(10_000_000_000 + seq).padStart(12, "0"));
}
let ipSeq = 0;
function novoIp(): string {
  ipSeq += 1;
  return `10.0.${Math.floor(ipSeq / 250)}.${ipSeq % 250}`;
}

const ATIVA: Receita = {
  razao_social: "EMPRESA OFICIAL DA RECEITA LTDA",
  descricao_situacao_cadastral: "ATIVA",
  porte: "EMPRESA DE PEQUENO PORTE",
  capital_social: 150000,
};

function campos(extra: Record<string, string | undefined> = {}) {
  const c: Record<string, string | undefined> = {
    companyName: "Nome Digitado no Formulário",
    cnpj: undefined,
    adminName: "  Ana Souza ",
    adminEmail: "Ana@Empresa-Teste.com.br",
    phone: " (41) 99999-0000 ",
    headcount: "99",
    acceptTerms: "on",
    legalRep: "on",
    ...extra,
  };
  const fd = new FormData();
  for (const [k, v] of Object.entries(c)) if (v !== undefined) fd.set(k, v);
  return fd;
}

async function enviar(fd: FormData, ip = novoIp()) {
  return comoRequisicao(ip, () => actions.submitSignup({ ok: false }, fd));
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
  actions = await import("../src/app/comecar/actions");
  ({ tokenKey } = await import("../src/lib/auth/token"));
  ({ CURRENT_TERMS_VERSION: TERMS_VERSION } =
    await import("../src/lib/termo/versoes"));
  ({ TRIAL_DIAS_TOTAIS: TRIAL_DAYS } =
    await import("../src/lib/billing/assinatura"));
  const plans = await import("../src/lib/billing/plans");
  PLANO = plans.planFromHeadcount(99);
  instalarMock();
  console.info = (...args: unknown[]) => {
    logs.push(args.map(String).join(" "));
  };
});

after(async () => {
  globalThis.fetch = fetchOriginal;
  console.info = infoOriginal;
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

beforeEach(() => {
  receita = {};
  emails = [];
  logs = [];
  consultasReceita = [];
  brevoForaDoAr = false;
  delete process.env.BREVO_API_KEY;
  delete process.env.TURNSTILE_SITE_KEY;
  delete process.env.TURNSTILE_SECRET_KEY;
});

// ---- Guardas e validação ----------------------------------------------------

test("rate limit por origem: 3 por minuto; a 4ª tentativa da mesma origem é barrada antes de tudo", async () => {
  const ip = novoIp();
  // Dados inválidos de propósito: as 3 primeiras respondem com o erro de
  // validação (passaram pelo rate limit); a 4ª nem chega lá.
  for (let i = 0; i < 3; i++) {
    const r = await enviar(campos({ cnpj: "123" }), ip);
    assert.equal(r.error, "CNPJ inválido. Confira os números.");
  }
  const r = await enviar(campos({ cnpj: "123" }), ip);
  assert.deepEqual(r, {
    ok: false,
    error: "Muitas tentativas de cadastro. Tente novamente em instantes.",
  });
});

test("Turnstile configurado e sem token no formulário: rejeita com a mensagem padrão", async () => {
  process.env.TURNSTILE_SITE_KEY = "0xSITE";
  process.env.TURNSTILE_SECRET_KEY = "0xSECRET";
  const r = await enviar(campos({ cnpj: novoCnpj() }));
  assert.deepEqual(r, {
    ok: false,
    error: "Confirme que você é humano e tente de novo.",
  });
});

test("validação: faixa fora das opções, CNPJ inválido, termo e declaração de representante obrigatórios", async () => {
  const cnpj = novoCnpj();
  assert.equal(
    (await enviar(campos({ cnpj, headcount: "50" }))).error,
    "Selecione a faixa de colaboradores.",
  );
  assert.equal(
    (await enviar(campos({ cnpj: "11.111.111/1111-11" }))).error,
    "CNPJ inválido. Confira os números.",
  );
  assert.equal(
    (await enviar(campos({ cnpj, acceptTerms: undefined }))).error,
    "É preciso aceitar o Termo de Adesão.",
  );
  assert.equal(
    (await enviar(campos({ cnpj, legalRep: undefined }))).error,
    "Confirme que você é representante legal da empresa (ou autorizado por ela).",
  );
  assert.equal(await prisma.company.count(), 0);
});

test("e-mail que já tem conta: mensagem exata, checada ANTES do CNPJ e sem consultar a Receita", async () => {
  const cnpj = novoCnpj();
  const empresa = await prisma.company.create({
    data: { name: "Já Existe", slug: "ja-existe", cnpj: fmt(cnpj) },
  });
  await prisma.admin.create({
    data: {
      companyId: empresa.id,
      email: "ja@existe.com.br",
      name: "Já",
      passwordHash: "x",
    },
  });
  // E-mail E CNPJ repetidos: vence a mensagem do e-mail (ordem das checagens).
  const r = await enviar(campos({ cnpj, adminEmail: "JA@existe.com.br" }));
  assert.deepEqual(r, {
    ok: false,
    error:
      "Já existe uma conta com este e-mail. Use a área do responsável para entrar.",
  });
  assert.deepEqual(consultasReceita, []);
  assert.equal(emails.length, 0);
});

test("CNPJ que já tem conta (comparado formatado): mensagem exata, antes da Receita", async () => {
  const cnpj = novoCnpj();
  await prisma.company.create({
    data: { name: "Dona do CNPJ", slug: "dona-cnpj", cnpj: fmt(cnpj) },
  });
  const r = await enviar(campos({ cnpj }));
  assert.deepEqual(r, {
    ok: false,
    error:
      "Já existe uma conta para este CNPJ. Use a área do responsável para entrar ou fale conosco.",
  });
  assert.deepEqual(consultasReceita, []);
});

test("situação cadastral não-ATIVA na Receita bloqueia no servidor, com a situação na mensagem", async () => {
  const cnpj = novoCnpj();
  receita[cnpj] = { ...ATIVA, descricao_situacao_cadastral: "BAIXADA" };
  const r = await enviar(campos({ cnpj }));
  assert.deepEqual(r, {
    ok: false,
    error:
      "Este CNPJ consta como BAIXADA na Receita Federal e não " +
      "pode concluir o cadastro self-service. Se houver engano, fale com a gente.",
  });
  assert.equal(await prisma.company.count({ where: { cnpj: fmt(cnpj) } }), 0);
});

// ---- FLUXO A: sem BREVO_API_KEY (fora de produção) provisiona na hora -------

test("fluxo A: provisiona na hora com razão social da Receita, termo vigente, trial, sinais e URLs; alerta e boas-vindas chamados", async () => {
  const cnpj = novoCnpj();
  receita[cnpj] = ATIVA;
  const antes = Date.now();
  const r = await enviar(campos({ cnpj }));
  assert.equal(r.ok, true, r.error);
  assert.equal(r.pending, false);
  assert.ok(r.result);

  const company = await prisma.company.findFirstOrThrow({
    where: { cnpj: fmt(cnpj) },
    include: { channels: true, admins: true },
  });
  // Dados gravados: razão social OFICIAL (não a digitada), plano por faixa,
  // TRIAL de TRIAL_DIAS_TOTAIS, aceite do termo vigente, sinais da Receita,
  // ciclo pretendido default MENSAL, telefone/e-mail de cobrança.
  assert.equal(company.name, "EMPRESA OFICIAL DA RECEITA LTDA");
  assert.equal(company.plan, PLANO);
  assert.equal(company.status, "TRIAL");
  const esperado = antes + TRIAL_DAYS * 24 * 60 * 60 * 1000;
  assert.ok(
    Math.abs(company.trialEndsAt!.getTime() - esperado) < 10_000,
    "trialEndsAt = agora + TRIAL_DIAS_TOTAIS",
  );
  assert.equal(company.termsVersion, TERMS_VERSION);
  assert.ok(
    company.termsAcceptedAt &&
      company.termsAcceptedAt.getTime() >= antes - 1000,
  );
  assert.equal(company.cnpjPorte, "EMPRESA DE PEQUENO PORTE");
  assert.equal(company.cnpjCapitalSocial, 150000);
  assert.equal(company.cnpjSituacao, "ATIVA");
  assert.equal(company.intendedBillingCycle, "MENSAL");
  assert.equal(company.headcount, 99);
  assert.equal(company.billingEmail, "ana@empresa-teste.com.br");
  assert.equal(company.billingPhone, "(41) 99999-0000");
  // Canal "Principal" com o slug da empresa e o primeiro admin (e-mail em
  // minúsculas, nome sem espaços, papel ADMIN).
  assert.equal(company.channels.length, 1);
  assert.equal(company.channels[0].name, "Principal");
  assert.equal(company.channels[0].slug, company.slug);
  assert.equal(company.admins.length, 1);
  assert.equal(company.admins[0].email, "ana@empresa-teste.com.br");
  assert.equal(company.admins[0].name, "Ana Souza");
  assert.equal(company.admins[0].role, "ADMIN");
  // Trilha: EMPRESA_CRIADA e TERMO_ACEITO com a origem do self-service.
  const trilha = await prisma.auditLog.findMany({
    where: { companyId: company.id },
    orderBy: { createdAt: "asc" },
  });
  assert.deepEqual(
    trilha.map((t) => [t.action, t.actorLabel]),
    [
      ["EMPRESA_CRIADA", "self-service/comecar"],
      ["TERMO_ACEITO", "self-service/comecar"],
    ],
  );
  assert.match(
    trilha[1].detail!,
    new RegExp(`Termo de Adesão ${TERMS_VERSION} aceito`),
  );
  // Resultado para a tela de sucesso: URLs a partir da base pública, senha
  // GERADA (fluxo dev), e-mail não enviado.
  assert.deepEqual(r.result, {
    channelUrl: `${BASE}/c/${company.slug}`,
    adminUrl: `${BASE}/admin/login`,
    adminEmail: "ana@empresa-teste.com.br",
    password: r.result.password,
    companyName: "EMPRESA OFICIAL DA RECEITA LTDA",
    emailSent: false,
  });
  assert.equal(typeof r.result.password, "string");
  assert.equal(r.result.password!.length, 14);
  // Sem provedor: alerta de cadastro e boas-vindas foram chamados (só logam).
  assert.deepEqual(logs, [
    "[email] BREVO_API_KEY ausente — alerta de cadastro novo não enviado (fluxo segue normal).",
    "[email] BREVO_API_KEY ausente — e-mail de boas-vindas não enviado (fluxo segue normal).",
  ]);
  assert.equal(await prisma.pendingSignup.count(), 0);
});

test("fluxo A: ciclo=anual vira intendedBillingCycle ANUAL; qualquer outro valor cai em MENSAL", async () => {
  const c1 = novoCnpj();
  receita[c1] = ATIVA;
  const r1 = await enviar(
    campos({ cnpj: c1, adminEmail: "anual@empresa.com.br", ciclo: "anual" }),
  );
  assert.equal(r1.ok, true, r1.error);
  const c2 = novoCnpj();
  receita[c2] = ATIVA;
  const r2 = await enviar(
    campos({
      cnpj: c2,
      adminEmail: "outro@empresa.com.br",
      ciclo: "trimestral",
    }),
  );
  assert.equal(r2.ok, true, r2.error);
  const [e1, e2] = await Promise.all([
    prisma.company.findFirstOrThrow({ where: { cnpj: fmt(c1) } }),
    prisma.company.findFirstOrThrow({ where: { cnpj: fmt(c2) } }),
  ]);
  assert.equal(e1.intendedBillingCycle, "ANUAL");
  assert.equal(e2.intendedBillingCycle, "MENSAL");
});

test("fluxo A: Receita indisponível ou CNPJ não encontrado (404) NÃO bloqueia — nome digitado, situação nula", async () => {
  const c1 = novoCnpj();
  receita[c1] = "fora";
  const r1 = await enviar(
    campos({ cnpj: c1, adminEmail: "fora@empresa.com.br" }),
  );
  assert.equal(r1.ok, true, r1.error);
  const e1 = await prisma.company.findFirstOrThrow({
    where: { cnpj: fmt(c1) },
  });
  assert.equal(e1.name, "Nome Digitado no Formulário");
  assert.equal(e1.cnpjSituacao, null);
  assert.equal(e1.cnpjPorte, null);
  assert.equal(e1.cnpjCapitalSocial, null);

  const c2 = novoCnpj();
  receita[c2] = "404";
  const r2 = await enviar(
    campos({ cnpj: c2, adminEmail: "quatro@empresa.com.br" }),
  );
  assert.equal(r2.ok, true, r2.error);
  const e2 = await prisma.company.findFirstOrThrow({
    where: { cnpj: fmt(c2) },
  });
  assert.equal(e2.name, "Nome Digitado no Formulário");
  assert.equal(e2.cnpjSituacao, null);
});

test("produção sem BREVO_API_KEY: cadastro bloqueado (verificação de e-mail é obrigatória), nada criado", async () => {
  const cnpj = novoCnpj();
  receita[cnpj] = ATIVA;
  const env = process.env.NODE_ENV;
  const errorOriginal = console.error;
  const erros: string[] = [];
  console.error = (...args: unknown[]) => {
    erros.push(args.map(String).join(" "));
  };
  try {
    (process.env as Record<string, string>).NODE_ENV = "production";
    const r = await enviar(campos({ cnpj, adminEmail: "prod@empresa.com.br" }));
    assert.deepEqual(r, {
      ok: false,
      error:
        "O cadastro está temporariamente indisponível. Tente novamente mais tarde ou fale com a gente.",
    });
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = env;
    console.error = errorOriginal;
  }
  assert.equal(erros.length, 1);
  assert.match(erros[0], /BREVO_API_KEY ausente em produção/);
  assert.equal(await prisma.company.count({ where: { cnpj: fmt(cnpj) } }), 0);
  assert.equal(await prisma.pendingSignup.count(), 0);
});

// ---- FLUXO B: com BREVO_API_KEY, double opt-in ------------------------------

test("fluxo B: cria PendingSignup (token só hasheado, 24h, dados normalizados) e envia o link de verificação; nada provisionado", async () => {
  process.env.BREVO_API_KEY = "chave-de-teste";
  const cnpj = novoCnpj();
  receita[cnpj] = ATIVA;
  const antes = Date.now();
  const r = await enviar(
    campos({ cnpj, adminEmail: "Pendente@Empresa.com.br", ciclo: "anual" }),
  );
  assert.deepEqual(r, {
    ok: true,
    pending: true,
    email: "pendente@empresa.com.br",
  });
  assert.equal(await prisma.company.count({ where: { cnpj: fmt(cnpj) } }), 0);

  const pendente = await prisma.pendingSignup.findFirstOrThrow({
    where: { adminEmail: "pendente@empresa.com.br" },
  });
  assert.equal(pendente.companyName, "EMPRESA OFICIAL DA RECEITA LTDA");
  assert.equal(pendente.cnpj, fmt(cnpj));
  assert.equal(pendente.adminName, "Ana Souza");
  assert.equal(pendente.phone, "(41) 99999-0000");
  assert.equal(pendente.headcount, 99);
  assert.equal(pendente.plan, PLANO);
  assert.equal(pendente.termsVersion, TERMS_VERSION);
  assert.equal(pendente.cnpjPorte, "EMPRESA DE PEQUENO PORTE");
  assert.equal(pendente.cnpjCapitalSocial, 150000);
  assert.equal(pendente.cnpjSituacao, "ATIVA");
  assert.equal(pendente.intendedBillingCycle, "ANUAL");
  assert.equal(pendente.consumedAt, null);
  const ttl = pendente.expiresAt.getTime() - antes;
  assert.ok(Math.abs(ttl - 24 * 60 * 60 * 1000) < 10_000, "expira em 24h");

  // E-mail de verificação com o token CRU no link; no banco só o SHA-256.
  assert.equal(emails.length, 1);
  assert.equal(emails[0].to, "pendente@empresa.com.br");
  assert.equal(emails[0].subject, "Confirme seu cadastro no FarolSeguro");
  const m = new RegExp(`${BASE}/comecar/confirmar\\?token=([0-9a-f]{64})`).exec(
    emails[0].html,
  );
  assert.ok(m, "link de confirmação no e-mail");
  assert.equal(tokenKey(m![1]), pendente.token);
  assert.notEqual(m![1], pendente.token);
  assert.match(emails[0].html, /Olá, EMPRESA OFICIAL DA RECEITA LTDA!/);
});

test("fluxo B: novo envio do mesmo e-mail apaga o pendente anterior não consumido (um token válido por vez)", async () => {
  process.env.BREVO_API_KEY = "chave-de-teste";
  const cnpj = novoCnpj();
  receita[cnpj] = ATIVA;
  const fd = () => campos({ cnpj, adminEmail: "renova@empresa.com.br" });
  assert.equal((await enviar(fd())).pending, true);
  const primeiro = await prisma.pendingSignup.findFirstOrThrow({
    where: { adminEmail: "renova@empresa.com.br" },
  });
  assert.equal((await enviar(fd())).pending, true);
  const todos = await prisma.pendingSignup.findMany({
    where: { adminEmail: "renova@empresa.com.br" },
  });
  assert.equal(todos.length, 1);
  assert.notEqual(todos[0].id, primeiro.id);
  assert.equal(emails.length, 2);
});

test("fluxo B: Brevo fora do ar não quebra o cadastro — o pendente fica criado e a resposta é a mesma", async () => {
  process.env.BREVO_API_KEY = "chave-de-teste";
  brevoForaDoAr = true;
  const cnpj = novoCnpj();
  receita[cnpj] = ATIVA;
  const warnOriginal = console.warn;
  console.warn = () => {};
  try {
    const r = await enviar(
      campos({ cnpj, adminEmail: "semrede@empresa.com.br" }),
    );
    assert.deepEqual(r, {
      ok: true,
      pending: true,
      email: "semrede@empresa.com.br",
    });
  } finally {
    console.warn = warnOriginal;
  }
  assert.equal(
    await prisma.pendingSignup.count({
      where: { adminEmail: "semrede@empresa.com.br" },
    }),
    1,
  );
});
