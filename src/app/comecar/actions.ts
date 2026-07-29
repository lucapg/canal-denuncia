"use server";

import crypto from "crypto";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { signupSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/ratelimit";
import { verifyTurnstile } from "@/lib/turnstile";
import { provisionCompany } from "@/lib/provisioning";
import { planFromHeadcount } from "@/lib/plans";
import { formatCnpj } from "@/lib/cnpj";
import { lookupCnpj } from "@/lib/brasilapi";
import {
  sendWelcomeEmail,
  sendVerificationEmail,
} from "@/lib/email";

// Versão vigente do Termo de Adesão (docs/termo-de-adesao.md). Suba junto com o
// texto sempre que o termo mudar — fica gravado no aceite de cada empresa.
const TERMS_VERSION = "v5";

// Duração do trial gratuito: 30 dias corridos a partir do provisionamento.
const TRIAL_DAYS = 30;

// Validade do link de verificação de e-mail (double opt-in): 24h.
const PENDING_TTL_MS = 24 * 60 * 60 * 1000;

export type SignupResult = {
  channelUrl: string;
  adminUrl: string;
  adminEmail: string;
  // Presente só quando a senha foi GERADA (fluxo dev sem verificação de
  // e-mail). No fluxo normal a pessoa define a própria senha na ativação.
  password?: string;
  companyName: string;
  emailSent: boolean;
};

export type SignupState = {
  ok: boolean;
  error?: string;
  // Fluxo double opt-in: quando há e-mail configurado, o cadastro fica PENDENTE
  // e enviamos um link de verificação. pending=false quando provisionamos na
  // hora (sem BREVO_API_KEY, ex.: dev).
  pending?: boolean;
  email?: string;
  result?: SignupResult;
};

// Monta a URL pública base a partir do host da requisição (como em /divulgacao).
async function baseUrl(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

export async function submitSignup(
  _prev: SignupState,
  formData: FormData,
): Promise<SignupState> {
  // Rate limit do cadastro (chave lógica, sem qualquer dado pessoal).
  const rl = rateLimit("signup", 5, 60_000);
  if (!rl.ok) {
    return {
      ok: false,
      error: "Muitas tentativas de cadastro. Tente novamente em instantes.",
    };
  }

  // Anti-bot (quando configurado).
  const human = await verifyTurnstile(formData.get("cf-turnstile-response"));
  if (!human) {
    return { ok: false, error: "Confirme que você é humano e tente de novo." };
  }

  const parsed = signupSchema.safeParse({
    companyName: formData.get("companyName"),
    cnpj: formData.get("cnpj"),
    adminName: formData.get("adminName"),
    adminEmail: formData.get("adminEmail"),
    phone: formData.get("phone") ?? "",
    headcount: formData.get("headcount"),
    acceptTerms: formData.get("acceptTerms") === "on",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  const data = parsed.data;
  const adminEmail = data.adminEmail;

  // E-mail do responsável não pode já ter conta: o self-service cria empresa
  // NOVA. Quem já usa a plataforma (mesmo como avaliador de outras empresas)
  // deve falar com o suporte/onboarding para abrir outra empresa.
  const existing = await prisma.admin.findFirst({
    where: { email: adminEmail },
    select: { id: true },
  });
  if (existing) {
    return {
      ok: false,
      error:
        "Já existe uma conta com este e-mail. Use a área do responsável para entrar.",
    };
  }

  // CNPJ único por empresa: evita cadastro duplicado da mesma organização.
  // Guardamos o CNPJ sempre formatado, então a comparação é pelo valor formatado.
  const cnpjFormatted = formatCnpj(data.cnpj);
  const cnpjClash = await prisma.company.findFirst({
    where: { cnpj: cnpjFormatted },
    select: { id: true },
  });
  if (cnpjClash) {
    return {
      ok: false,
      error:
        "Já existe uma conta para este CNPJ. Use a área do responsável para entrar ou fale conosco.",
    };
  }

  // Confere na BrasilAPI que o CNPJ existe na Receita Federal. Best-effort:
  // se a API estiver indisponível (null), o cadastro segue normalmente —
  // só rejeitamos quando a Receita afirma que o CNPJ não existe.
  const lookup = await lookupCnpj(data.cnpj);
  if (lookup && !lookup.found) {
    return {
      ok: false,
      error:
        "CNPJ não encontrado na Receita Federal. Confira os números e tente novamente.",
    };
  }
  // Porte e capital social da Receita: guardados no cadastro como sinal de
  // auditoria (comparáveis depois com o headcount declarado).
  const cnpjPorte = lookup?.found ? lookup.porte ?? undefined : undefined;
  const cnpjCapitalSocial = lookup?.found
    ? lookup.capitalSocial ?? undefined
    : undefined;

  // Razão social é a OFICIAL da Receita sempre que a consulta funciona — o
  // campo do formulário é somente leitura e este é o reforço no servidor.
  // O valor digitado só vale no fallback de indisponibilidade da BrasilAPI.
  if (lookup?.found && lookup.razaoSocial) {
    data.companyName = lookup.razaoSocial;
  }

  const plan = planFromHeadcount(data.headcount);
  const phone = data.phone?.trim() || undefined;

  // FLUXO A — sem e-mail configurado (ex.: dev): provisiona na hora, como antes.
  // Isso evita travar o usuário quando não há como confirmar por e-mail.
  if (!process.env.BREVO_API_KEY) {
    const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
    const result = await provisionCompany({
      name: data.companyName,
      adminName: data.adminName,
      adminEmail,
      plan,
      status: "TRIAL",
      trialEndsAt,
      cnpj: cnpjFormatted,
      billingEmail: adminEmail,
      billingPhone: phone,
      headcount: data.headcount,
      cnpjPorte,
      cnpjCapitalSocial,
      termsVersion: TERMS_VERSION,
      origin: "self-service/comecar",
    });

    const base = await baseUrl();
    const channelUrl = `${base}${result.channelUrlPath}`;
    const adminUrl = `${base}/admin/login`;

    // Boas-vindas best-effort (aqui só chega quando não há BREVO_API_KEY, então
    // não envia nada; mantido por simetria/segurança se a env mudar em runtime).
    let emailSent = false;
    try {
      await sendWelcomeEmail({
        to: adminEmail,
        companyName: data.companyName,
        channelUrl,
        adminUrl,
        adminEmail,
      });
      emailSent = Boolean(process.env.BREVO_API_KEY);
    } catch {
      emailSent = false;
    }

    return {
      ok: true,
      pending: false,
      result: {
        channelUrl,
        adminUrl,
        adminEmail,
        password: result.password,
        companyName: data.companyName,
        emailSent,
      },
    };
  }

  // FLUXO B — e-mail configurado: double opt-in. Cria (ou renova) um cadastro
  // pendente e envia o link de confirmação. O canal só nasce ao clicar no link.
  // Anti-abuso: apaga pendentes anteriores não consumidos do mesmo e-mail para
  // não multiplicar tokens válidos.
  await prisma.pendingSignup.deleteMany({
    where: { adminEmail, consumedAt: null },
  });

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + PENDING_TTL_MS);
  await prisma.pendingSignup.create({
    data: {
      token,
      companyName: data.companyName,
      cnpj: cnpjFormatted,
      adminName: data.adminName,
      adminEmail,
      phone,
      headcount: data.headcount,
      plan,
      termsVersion: TERMS_VERSION,
      cnpjPorte: cnpjPorte ?? null,
      cnpjCapitalSocial: cnpjCapitalSocial ?? null,
      expiresAt,
    },
  });

  const base = await baseUrl();
  const confirmUrl = `${base}/comecar/confirmar?token=${token}`;
  await sendVerificationEmail({
    to: adminEmail,
    companyName: data.companyName,
    confirmUrl,
  });

  return { ok: true, pending: true, email: adminEmail };
}

export type ConfirmState = {
  ok: boolean;
  error?: string;
  result?: SignupResult;
};

// Wrapper para useActionState: o botão "Ativar meu canal" envia o token num campo
// oculto do formulário. Isso mantém o provisionamento fora de GET/prefetch.
export async function confirmSignupForm(
  _prev: ConfirmState,
  formData: FormData,
): Promise<ConfirmState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) {
    return { ok: false, error: "A senha deve ter pelo menos 8 caracteres." };
  }
  if (password.length > 200) {
    return { ok: false, error: "Senha muito longa." };
  }
  if (password !== confirm) {
    return { ok: false, error: "As senhas não conferem." };
  }
  return confirmSignup(String(formData.get("token") ?? ""), password);
}

// Confirmação do cadastro pendente: chamada pela página /comecar/confirmar via
// botão "Ativar meu canal" (nunca em GET/prefetch, para não provisionar por
// acidente). Valida o token, provisiona a empresa e devolve as credenciais.
export async function confirmSignup(
  token: string,
  // Senha definida pela pessoa na ativação. Sem ela (ex.: chamadas legadas),
  // o provisionamento gera uma — mantida por compatibilidade.
  password?: string,
): Promise<ConfirmState> {
  if (!token || typeof token !== "string") {
    return { ok: false, error: "Link inválido." };
  }

  // Rate limit defensivo do endpoint de confirmação.
  const rl = rateLimit("signup-confirm", 10, 60_000);
  if (!rl.ok) {
    return {
      ok: false,
      error: "Muitas tentativas. Tente novamente em instantes.",
    };
  }

  const pending = await prisma.pendingSignup.findUnique({ where: { token } });
  if (!pending) {
    return { ok: false, error: "invalid" };
  }
  if (pending.consumedAt) {
    return { ok: false, error: "consumed" };
  }
  if (pending.expiresAt <= new Date()) {
    return { ok: false, error: "expired" };
  }

  // Reprocessa duplicidade: e-mail/CNPJ podem ter virado conta nesse meio tempo.
  const existing = await prisma.admin.findFirst({
    where: { email: pending.adminEmail },
    select: { id: true },
  });
  if (existing) {
    // Marca como consumido para não deixar o token ativo à toa.
    await prisma.pendingSignup.update({
      where: { id: pending.id },
      data: { consumedAt: new Date() },
    });
    return {
      ok: false,
      error:
        "Já existe uma conta com este e-mail. Use a área do responsável para entrar.",
    };
  }
  const cnpjClash = await prisma.company.findFirst({
    where: { cnpj: pending.cnpj },
    select: { id: true },
  });
  if (cnpjClash) {
    await prisma.pendingSignup.update({
      where: { id: pending.id },
      data: { consumedAt: new Date() },
    });
    return {
      ok: false,
      error:
        "Já existe uma conta para este CNPJ. Use a área do responsável para entrar ou fale conosco.",
    };
  }

  const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
  const result = await provisionCompany({
    name: pending.companyName,
    adminName: pending.adminName,
    adminEmail: pending.adminEmail,
    plan: pending.plan,
    status: "TRIAL",
    trialEndsAt,
    cnpj: pending.cnpj,
    billingEmail: pending.adminEmail,
    billingPhone: pending.phone ?? undefined,
    headcount: pending.headcount,
    cnpjPorte: pending.cnpjPorte ?? undefined,
    cnpjCapitalSocial: pending.cnpjCapitalSocial ?? undefined,
    termsVersion: pending.termsVersion,
    password,
    origin: "self-service/comecar (verificado)",
  });

  // Marca o pendente como consumido (single-use).
  await prisma.pendingSignup.update({
    where: { id: pending.id },
    data: { consumedAt: new Date() },
  });

  const base = await baseUrl();
  const channelUrl = `${base}${result.channelUrlPath}`;
  const adminUrl = `${base}/admin/login`;

  // Boas-vindas SEM senha (a pessoa acabou de definir a dela): best-effort,
  // jamais quebra a ativação.
  let emailSent = false;
  try {
    await sendWelcomeEmail({
      to: pending.adminEmail,
      companyName: pending.companyName,
      channelUrl,
      adminUrl,
      adminEmail: pending.adminEmail,
    });
    emailSent = Boolean(process.env.BREVO_API_KEY);
  } catch {
    emailSent = false;
  }

  return {
    ok: true,
    result: {
      channelUrl,
      adminUrl,
      adminEmail: pending.adminEmail,
      // Sem senha no retorno: quem ativou definiu a própria.
      password: password ? undefined : result.password,
      companyName: pending.companyName,
      emailSent,
    },
  };
}
