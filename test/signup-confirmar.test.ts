// Confirmação do cadastro pendente (/comecar/confirmar — confirmSignup e
// confirmSignupForm) num SQLite descartável, SEM rede (BrasilAPI e Brevo
// mockadas no fetch). Mesmo ambiente de test/signup-comecar.test.ts; aqui o
// foco é o token (inválido/consumido/expirado), a rechecagem de duplicidade,
// o provisionamento com os dados do pendente, alerta + boas-vindas pela Brevo
// e a ida-e-volta completa submitSignup (fluxo B) → confirmSignup.
//
// Rodar: node --import tsx --test test/signup-confirmar.test.ts

import test, { before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { AsyncLocalStorage } from "node:async_hooks";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "farol-confirm-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
const BASE = "https://farol.test";
process.env.APP_PUBLIC_URL = BASE;
delete process.env.TURNSTILE_SITE_KEY;
delete process.env.TURNSTILE_SECRET_KEY;
// Aqui a Brevo está "configurada" (fluxo B) — a chave só faz o módulo de
// e-mail chamar o fetch mockado.
process.env.BREVO_API_KEY = "chave-de-teste";
(globalThis as unknown as { AsyncLocalStorage: unknown }).AsyncLocalStorage =
  AsyncLocalStorage;

type Prisma = typeof import("../src/lib/db").prisma;
type Actions = typeof import("../src/app/comecar/actions");
let prisma: Prisma;
let actions: Actions;
let newToken: typeof import("../src/lib/auth/token").newToken;
let tokenKey: typeof import("../src/lib/auth/token").tokenKey;
let verifySecret: typeof import("../src/lib/auth/hash").verifySecret;
let TERMS_VERSION: string;
let TRIAL_DAYS: number;
let CONTATO: string;

async function comoRequisicao<T>(ip: string, fn: () => Promise<T>): Promise<T> {
  const { workAsyncStorage } =
    await import("next/dist/server/app-render/work-async-storage.external");
  const { workUnitAsyncStorage } =
    await import("next/dist/server/app-render/work-unit-async-storage.external");
  const workStore = {
    route: "/comecar/confirmar",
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

type Receita = {
  razao_social: string;
  descricao_situacao_cadastral?: string;
  porte?: string;
  capital_social?: number;
};
let receita: Record<string, Receita> = {};
type Email = { to: string; subject: string; html: string };
let emails: Email[] = [];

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
      const r = receita[cnpj[1]];
      return r
        ? jsonResponse(200, r)
        : jsonResponse(404, { message: "não existe" });
    }
    if (url === "https://api.brevo.com/v3/smtp/email") {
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
function novoCnpj(): string {
  seq += 1;
  return cnpjDe(String(20_000_000_000 + seq).padStart(12, "0"));
}
let ipSeq = 0;
function novoIp(): string {
  ipSeq += 1;
  return `10.1.${Math.floor(ipSeq / 250)}.${ipSeq % 250}`;
}

// Pendente como o submitSignup grava (fluxo B), com o token CRU devolvido.
async function pendente(extra: Record<string, unknown> = {}) {
  seq += 1;
  const token = newToken();
  const row = await prisma.pendingSignup.create({
    data: {
      token: tokenKey(token),
      companyName: `Pendente ${seq} Ltda`,
      cnpj: fmt(novoCnpj()),
      adminName: "Bruno Lima",
      adminEmail: `bruno${seq}@empresa-pendente.com.br`,
      phone: "(11) 98888-0000",
      headcount: 499,
      plan: "UNICO",
      termsVersion: "v9",
      cnpjPorte: "DEMAIS",
      cnpjCapitalSocial: 900000,
      cnpjSituacao: "ATIVA",
      intendedBillingCycle: "ANUAL",
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      ...extra,
    },
  });
  return { token, row };
}

async function confirmar(token: string, password?: string, ip = novoIp()) {
  return comoRequisicao(ip, () => actions.confirmSignup(token, password));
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
  ({ newToken, tokenKey } = await import("../src/lib/auth/token"));
  ({ verifySecret } = await import("../src/lib/auth/hash"));
  ({ CURRENT_TERMS_VERSION: TERMS_VERSION } =
    await import("../src/lib/termo/versoes"));
  ({ TRIAL_DIAS_TOTAIS: TRIAL_DAYS } =
    await import("../src/lib/billing/assinatura"));
  ({
    BRAND: { contactEmail: CONTATO },
  } = await import("../src/lib/brand"));
  instalarMock();
});

after(async () => {
  globalThis.fetch = fetchOriginal;
  await prisma.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true });
});

beforeEach(() => {
  receita = {};
  emails = [];
});

// ---- Token ------------------------------------------------------------------

test("token vazio: 'Link inválido.' antes de qualquer consulta ou rate limit", async () => {
  assert.deepEqual(await confirmar(""), { ok: false, error: "Link inválido." });
});

test("token desconhecido → 'invalid'; consumido → 'consumed'; expirado → 'expired'", async () => {
  assert.deepEqual(await confirmar("nao-existe"), {
    ok: false,
    error: "invalid",
  });
  const c = await pendente({ consumedAt: new Date() });
  assert.deepEqual(await confirmar(c.token, "senha-forte-123"), {
    ok: false,
    error: "consumed",
  });
  const e = await pendente({ expiresAt: new Date(Date.now() - 1000) });
  assert.deepEqual(await confirmar(e.token, "senha-forte-123"), {
    ok: false,
    error: "expired",
  });
  assert.equal(await prisma.company.count(), 0);
});

test("rate limit da confirmação: 10 por minuto por origem; a 11ª é barrada", async () => {
  const ip = novoIp();
  for (let i = 0; i < 10; i++) {
    assert.equal((await confirmar("x", undefined, ip)).error, "invalid");
  }
  assert.deepEqual(await confirmar("x", undefined, ip), {
    ok: false,
    error: "Muitas tentativas. Tente novamente em instantes.",
  });
});

// ---- Rechecagem de duplicidade ---------------------------------------------

test("e-mail virou conta enquanto o link esperava: mesma mensagem do cadastro e o pendente é consumido", async () => {
  const p = await pendente();
  const outra = await prisma.company.create({
    data: { name: "Outra", slug: `outra-${seq}` },
  });
  await prisma.admin.create({
    data: {
      companyId: outra.id,
      email: p.row.adminEmail,
      name: "Já",
      passwordHash: "x",
    },
  });
  assert.deepEqual(await confirmar(p.token, "senha-forte-123"), {
    ok: false,
    error:
      "Já existe uma conta com este e-mail. Use a área do responsável para entrar.",
  });
  const depois = await prisma.pendingSignup.findUniqueOrThrow({
    where: { id: p.row.id },
  });
  assert.ok(depois.consumedAt, "pendente marcado como consumido");
  assert.equal(await prisma.company.count({ where: { cnpj: p.row.cnpj } }), 0);
});

test("CNPJ virou conta enquanto o link esperava: mesma mensagem do cadastro e o pendente é consumido", async () => {
  const p = await pendente();
  await prisma.company.create({
    data: { name: "Dona", slug: `dona-${seq}`, cnpj: p.row.cnpj },
  });
  assert.deepEqual(await confirmar(p.token, "senha-forte-123"), {
    ok: false,
    error:
      "Já existe uma conta para este CNPJ. Use a área do responsável para entrar ou fale conosco.",
  });
  const depois = await prisma.pendingSignup.findUniqueOrThrow({
    where: { id: p.row.id },
  });
  assert.ok(depois.consumedAt);
  assert.equal(
    await prisma.admin.count({ where: { email: p.row.adminEmail } }),
    0,
  );
});

// ---- Ativação ---------------------------------------------------------------

test("ativação com senha: provisiona com os dados do pendente (termo da época), consome o token, alerta com sinais + boas-vindas pela Brevo, sem senha no retorno", async () => {
  const p = await pendente({ adminEmail: `gratis${seq}@gmail.com` });
  const antes = Date.now();
  const r = await confirmar(p.token, "minha-senha-secreta");
  assert.equal(r.ok, true, r.error);

  const company = await prisma.company.findFirstOrThrow({
    where: { cnpj: p.row.cnpj },
    include: { channels: true, admins: true },
  });
  assert.equal(company.name, p.row.companyName);
  assert.equal(company.plan, "UNICO");
  assert.equal(company.status, "TRIAL");
  assert.ok(
    Math.abs(
      company.trialEndsAt!.getTime() -
        (antes + TRIAL_DAYS * 24 * 60 * 60 * 1000),
    ) < 10_000,
  );
  assert.equal(company.billingEmail, p.row.adminEmail);
  assert.equal(company.billingPhone, "(11) 98888-0000");
  assert.equal(company.headcount, 499);
  assert.equal(company.cnpjPorte, "DEMAIS");
  assert.equal(company.cnpjCapitalSocial, 900000);
  assert.equal(company.cnpjSituacao, "ATIVA");
  assert.equal(company.intendedBillingCycle, "ANUAL");
  // Versão do termo é a ACEITA no cadastro (gravada no pendente), não a atual.
  assert.equal(company.termsVersion, "v9");
  assert.ok(company.termsAcceptedAt);
  assert.equal(company.channels[0].slug, company.slug);
  assert.equal(company.admins.length, 1);
  assert.equal(company.admins[0].email, p.row.adminEmail);
  assert.equal(company.admins[0].name, "Bruno Lima");
  assert.ok(
    await verifySecret(company.admins[0].passwordHash, "minha-senha-secreta"),
    "senha do admin é a definida na ativação",
  );
  const trilha = await prisma.auditLog.findMany({
    where: { companyId: company.id },
    orderBy: { createdAt: "asc" },
  });
  assert.deepEqual(
    trilha.map((t) => [t.action, t.actorLabel]),
    [
      ["EMPRESA_CRIADA", "self-service/comecar (verificado)"],
      ["TERMO_ACEITO", "self-service/comecar (verificado)"],
    ],
  );

  const depois = await prisma.pendingSignup.findUniqueOrThrow({
    where: { id: p.row.id },
  });
  assert.ok(depois.consumedAt, "single-use");

  // Resultado: URLs da base pública, sem senha (a pessoa definiu a dela),
  // emailSent=true (há provedor).
  assert.deepEqual(r.result, {
    channelUrl: `${BASE}/c/${company.slug}`,
    adminUrl: `${BASE}/admin/login`,
    adminEmail: p.row.adminEmail,
    password: undefined,
    companyName: p.row.companyName,
    emailSent: true,
  });

  // Dois e-mails, nesta ordem: alerta ao dono (com sinal do domínio
  // gratuito) e boas-vindas ao responsável.
  assert.equal(emails.length, 2);
  const [alerta, boasVindas] = emails;
  assert.equal(alerta.to, CONTATO);
  assert.equal(alerta.subject, `⚠ Cadastro novo: ${p.row.companyName}`);
  assert.match(alerta.html, /self-service \(e-mail verificado\)/);
  assert.match(
    alerta.html,
    /e-mail de domínio gratuito \(sem domínio corporativo\)/,
  );
  assert.match(alerta.html, /Ciclo pretendido:<\/strong> anual/);
  assert.match(alerta.html, /Colaboradores:<\/strong> 100 a 499 colaboradores/);
  assert.ok(alerta.html.includes(`${BASE}/backoffice/empresas/${company.id}`));
  assert.equal(boasVindas.to, p.row.adminEmail);
  assert.equal(boasVindas.subject, "Seu canal FarolSeguro está no ar");
  assert.ok(boasVindas.html.includes(`${BASE}/c/${company.slug}`));
  assert.ok(boasVindas.html.includes(`${BASE}/admin/login`));
});

test("ativação legada sem senha: gera senha de 14 caracteres e a devolve; e-mail corporativo sem sinais → assunto sem ⚠", async () => {
  const p = await pendente();
  const r = await confirmar(p.token);
  assert.equal(r.ok, true, r.error);
  assert.equal(typeof r.result!.password, "string");
  assert.equal(r.result!.password!.length, 14);
  const admin = await prisma.admin.findFirstOrThrow({
    where: { email: p.row.adminEmail },
  });
  assert.ok(await verifySecret(admin.passwordHash, r.result!.password!));
  assert.equal(emails[0].subject, `Cadastro novo: ${p.row.companyName}`);
  assert.match(emails[0].html, /Nenhum sinal de atenção automático\./);
});

test("token já usado numa ativação: segunda tentativa responde 'consumed' e nada muda", async () => {
  const p = await pendente();
  assert.equal((await confirmar(p.token, "senha-forte-123")).ok, true);
  const antes = await prisma.company.count();
  assert.deepEqual(await confirmar(p.token, "senha-forte-123"), {
    ok: false,
    error: "consumed",
  });
  assert.equal(await prisma.company.count(), antes);
});

// ---- confirmSignupForm (botão "Ativar meu canal") ---------------------------

test("confirmSignupForm: valida a senha (mín. 8, confirmação) antes do token e delega", async () => {
  const fd = (o: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(o)) f.set(k, v);
    return f;
  };
  const via = (f: FormData) =>
    comoRequisicao(novoIp(), () => actions.confirmSignupForm({ ok: false }, f));
  assert.deepEqual(
    await via(fd({ token: "x", password: "curta", confirm: "curta" })),
    { ok: false, error: "A senha deve ter pelo menos 8 caracteres." },
  );
  assert.deepEqual(
    await via(
      fd({ token: "x", password: "senha-forte-123", confirm: "outra-senha-9" }),
    ),
    { ok: false, error: "As senhas não conferem." },
  );
  assert.deepEqual(
    await via(fd({ password: "senha-forte-123", confirm: "senha-forte-123" })),
    { ok: false, error: "Link inválido." },
  );
  const p = await pendente();
  const r = await via(
    fd({
      token: p.token,
      password: "senha-forte-123",
      confirm: "senha-forte-123",
    }),
  );
  assert.equal(r.ok, true, r.error);
  const admin = await prisma.admin.findFirstOrThrow({
    where: { email: p.row.adminEmail },
  });
  assert.ok(await verifySecret(admin.passwordHash, "senha-forte-123"));
});

// ---- Ida e volta: submitSignup (fluxo B) → link do e-mail → confirmSignup ---

test("ida e volta: o que a pessoa preencheu no /comecar é o que a confirmação provisiona", async () => {
  const cnpj = novoCnpj();
  receita[cnpj] = {
    razao_social: "VOLTA COMPLETA COMERCIO LTDA",
    descricao_situacao_cadastral: "ATIVA",
    porte: "MICRO EMPRESA",
    capital_social: 5000,
  };
  const fd = new FormData();
  fd.set("companyName", "Digitado");
  fd.set("cnpj", cnpj);
  fd.set("adminName", "Carla Dias");
  fd.set("adminEmail", "Carla@VoltaCompleta.com.br");
  fd.set("phone", "(21) 97777-0000");
  fd.set("headcount", "19");
  fd.set("acceptTerms", "on");
  fd.set("legalRep", "on");
  fd.set("ciclo", "anual");
  const envio = await comoRequisicao(novoIp(), () =>
    actions.submitSignup({ ok: false }, fd),
  );
  assert.deepEqual(envio, {
    ok: true,
    pending: true,
    email: "carla@voltacompleta.com.br",
  });
  const m = new RegExp(`${BASE}/comecar/confirmar\\?token=([0-9a-f]{64})`).exec(
    emails[0].html,
  );
  assert.ok(m);
  emails = [];

  const r = await confirmar(m![1], "senha-da-carla-1");
  assert.equal(r.ok, true, r.error);
  const company = await prisma.company.findFirstOrThrow({
    where: { cnpj: fmt(cnpj) },
    include: { admins: true },
  });
  assert.equal(company.name, "VOLTA COMPLETA COMERCIO LTDA");
  assert.equal(company.headcount, 19);
  assert.equal(company.billingPhone, "(21) 97777-0000");
  assert.equal(company.cnpjPorte, "MICRO EMPRESA");
  assert.equal(company.cnpjCapitalSocial, 5000);
  assert.equal(company.cnpjSituacao, "ATIVA");
  assert.equal(company.intendedBillingCycle, "ANUAL");
  assert.equal(company.termsVersion, TERMS_VERSION);
  assert.equal(company.admins[0].email, "carla@voltacompleta.com.br");
  assert.equal(company.admins[0].name, "Carla Dias");
  assert.equal(r.result!.companyName, "VOLTA COMPLETA COMERCIO LTDA");
  assert.equal(r.result!.adminEmail, "carla@voltacompleta.com.br");
  // Alerta traz o rótulo da faixa e o ciclo pretendido do formulário.
  assert.match(emails[0].html, /Colaboradores:<\/strong> 1 a 19 colaboradores/);
  assert.match(emails[0].html, /Ciclo pretendido:<\/strong> anual/);
});
