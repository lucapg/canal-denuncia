"use server";

import { newToken, tokenKey } from "@/lib/token";
import { publicBaseUrl } from "@/lib/public-url";
import { prisma } from "@/lib/db";
import { signupSchema } from "@/lib/validation";
import { rateLimitBySource } from "@/lib/ratelimit";
import { clientKey } from "@/lib/client-key";
import { verifyTurnstile } from "@/lib/turnstile";
import { provisionCompany } from "@/lib/provisioning";
import { planFromHeadcount, headcountRangeLabel } from "@/lib/plans";
import { formatCnpj } from "@/lib/cnpj";
import { lookupCnpj } from "@/lib/brasilapi";
import { TRIAL_TOTAL_DAYS, cycleLabel } from "@/lib/billing";
import { sinaisDeCadastro } from "@/lib/signup-signals";
import {
  sendWelcomeEmail,
  sendVerificationEmail,
  sendSignupAlertEmail,
} from "@/lib/email";

// Versão vigente do Termo de Adesão (docs/termo-de-adesao.md). Suba junto com o
// texto sempre que o termo mudar — fica gravado no aceite de cada empresa.
// v6: representação autorizada + processo de reivindicação (/reivindicar).
// v7: razão social/CNPJ da Digital Logic e foro Curitiba/PR.
// v8: sem multa/juros por atraso — carência de 7 dias + suspensão do painel.
// v9: revisão do advogado (16/08) — vigência por modalidade, incidentes 48 h úteis, relatório à fiscalização, ressalvas 14.457/NR-1.
const TERMS_VERSION = "v9";

// Duração do trial gratuito, a partir do provisionamento (fonte única em
// src/lib/billing.ts — a página de assinatura usa o mesmo total na barra).
const TRIAL_DAYS = TRIAL_TOTAL_DAYS;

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

// Corrida rara: dois cadastros simultâneos do mesmo CNPJ passam pela checagem
// prévia, mas o índice único de Company.cnpj barra o segundo (P2002). Vira o
// mesmo erro amigável da checagem normal.
function isUniqueConstraintError(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    (e as { code?: string }).code === "P2002"
  );
}

const CNPJ_EXISTS_ERROR =
  "Já existe uma conta para este CNPJ. Use a área do responsável para entrar ou fale conosco.";

// Monta a URL pública base a partir do host da requisição (como em /divulgacao).
const baseUrl = publicBaseUrl;

export async function submitSignup(
  _prev: SignupState,
  formData: FormData,
): Promise<SignupState> {
  // Rate limit do cadastro (fluxo da contratante — não do denunciante).
  // Por origem 3/min; teto global 30/min (cada cadastro envia e-mail).
  const rl = rateLimitBySource(
    "signup",
    await clientKey(),
    { limit: 3, windowMs: 60_000 },
    { limit: 30, windowMs: 60_000 },
  );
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
    legalRep: formData.get("legalRep") === "on",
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

  // Confere na BrasilAPI que o CNPJ existe na Receita Federal. Best-effort
  // nos DOIS sentidos: API indisponível (null) segue normalmente, e 404
  // TAMBÉM segue — a BrasilAPI espelha a Receita com dumps mensais, então
  // CNPJ recém-aberto (semanas) legitimamente "não existe" lá. O dígito
  // verificador já foi validado no schema; o 404 vira cadastro com situação
  // nula, que o backoffice lista como sinal "revisar" (mesmo tratamento da
  // API fora do ar). Rejeitar aqui barraria empresa nova de verdade.
  const lookup = await lookupCnpj(data.cnpj);
  // Situação cadastral não-ATIVA (BAIXADA, INAPTA, SUSPENSA, NULA): bloqueia
  // no SERVIDOR — o aviso do formulário era só cosmético e um cadastro
  // mal-intencionado podia ignorá-lo. Empresa nessa situação não contrata
  // canal self-service; casos legítimos raros vão para o contato humano.
  if (lookup?.found && lookup.situacao && lookup.situacao !== "ATIVA") {
    return {
      ok: false,
      error:
        `Este CNPJ consta como ${lookup.situacao} na Receita Federal e não ` +
        "pode concluir o cadastro self-service. Se houver engano, fale com a gente.",
    };
  }

  // Porte, capital e situação da Receita: guardados no cadastro como sinal de
  // auditoria (comparáveis depois com o headcount declarado). Situação nula
  // no banco = Receita não consultada na hora => sinal "revisar" no backoffice.
  const cnpjPorte = lookup?.found ? lookup.porte ?? undefined : undefined;
  const cnpjCapitalSocial = lookup?.found
    ? lookup.capitalSocial ?? undefined
    : undefined;
  const cnpjSituacao = lookup?.found ? lookup.situacao ?? undefined : undefined;

  // Razão social é a OFICIAL da Receita sempre que a consulta funciona — o
  // campo do formulário é somente leitura e este é o reforço no servidor.
  // O valor digitado só vale no fallback de indisponibilidade da BrasilAPI.
  if (lookup?.found && lookup.razaoSocial) {
    data.companyName = lookup.razaoSocial;
  }

  const plan = planFromHeadcount(data.headcount);
  const phone = data.phone?.trim() || undefined;

  // Ciclo pretendido (oferta clicada na landing, campo oculto do formulário).
  // Só intenção declarada — a adesão registrada é outra coluna
  // (billingCycle). Qualquer valor fora de "anual" cai no default mensal.
  const intendedBillingCycle =
    String(formData.get("ciclo") ?? "") === "anual" ? "ANUAL" : "MENSAL";

  // FLUXO A — sem e-mail configurado: provisiona na hora. SÓ FORA DE
  // PRODUÇÃO (ex.: dev): a verificação de e-mail é degrau antifraude — em
  // produção, BREVO_API_KEY ausente não pode virar bypass silencioso do
  // double opt-in (senha na tela sem confirmar o e-mail).
  if (!process.env.BREVO_API_KEY) {
    if (process.env.NODE_ENV === "production") {
      console.error(
        "[signup] BREVO_API_KEY ausente em produção — cadastro self-service bloqueado (verificação de e-mail é obrigatória).",
      );
      return {
        ok: false,
        error:
          "O cadastro está temporariamente indisponível. Tente novamente mais tarde ou fale com a gente.",
      };
    }
    const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
    let result;
    try {
      result = await provisionCompany({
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
        cnpjSituacao,
        intendedBillingCycle,
        termsVersion: TERMS_VERSION,
        origin: "self-service/comecar",
      });
    } catch (e) {
      if (isUniqueConstraintError(e)) {
        return { ok: false, error: CNPJ_EXISTS_ERROR };
      }
      throw e;
    }

    // Alerta de cadastro novo para o dono (best-effort; sem provedor em dev
    // vira só um log — mantido por simetria com o fluxo verificado).
    await sendSignupAlertEmail({
      companyName: data.companyName,
      cnpj: cnpjFormatted,
      adminName: data.adminName,
      adminEmail,
      headcountLabel: headcountRangeLabel(data.headcount),
      cicloPretendido: cycleLabel(intendedBillingCycle),
      origin: "self-service SEM verificação de e-mail (dev)",
      sinais: sinaisDeCadastro({
        billingEmail: adminEmail,
        cnpj: cnpjFormatted,
        cnpjSituacao: cnpjSituacao ?? null,
        cnpjPorte: cnpjPorte ?? null,
        headcount: data.headcount,
      }),
      backofficeUrl: `${await baseUrl()}/backoffice/empresas/${result.company.id}`,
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

  const token = newToken();
  const expiresAt = new Date(Date.now() + PENDING_TTL_MS);
  await prisma.pendingSignup.create({
    data: {
      token: tokenKey(token),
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
      cnpjSituacao: cnpjSituacao ?? null,
      intendedBillingCycle,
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
  const rl = rateLimitBySource(
    "signup-confirm",
    await clientKey(),
    { limit: 10, windowMs: 60_000 },
    { limit: 200, windowMs: 60_000 },
  );
  if (!rl.ok) {
    return {
      ok: false,
      error: "Muitas tentativas. Tente novamente em instantes.",
    };
  }

  const pending = await prisma.pendingSignup.findUnique({
    where: { token: tokenKey(token) },
  });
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
  let result;
  try {
    result = await provisionCompany({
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
      cnpjSituacao: pending.cnpjSituacao ?? undefined,
      intendedBillingCycle: pending.intendedBillingCycle ?? undefined,
      termsVersion: pending.termsVersion,
      password,
      origin: "self-service/comecar (verificado)",
    });
  } catch (e) {
    if (isUniqueConstraintError(e)) {
      await prisma.pendingSignup.update({
        where: { id: pending.id },
        data: { consumedAt: new Date() },
      });
      return { ok: false, error: CNPJ_EXISTS_ERROR };
    }
    throw e;
  }

  // Marca o pendente como consumido (single-use).
  await prisma.pendingSignup.update({
    where: { id: pending.id },
    data: { consumedAt: new Date() },
  });

  // Alerta de cadastro novo para o dono, com os sinais de atenção calculados
  // (best-effort — a falha do e-mail jamais quebra a ativação).
  await sendSignupAlertEmail({
    companyName: pending.companyName,
    cnpj: pending.cnpj,
    adminName: pending.adminName,
    adminEmail: pending.adminEmail,
    headcountLabel: headcountRangeLabel(pending.headcount),
    cicloPretendido: cycleLabel(pending.intendedBillingCycle),
    origin: "self-service (e-mail verificado)",
    sinais: sinaisDeCadastro({
      billingEmail: pending.adminEmail,
      cnpj: pending.cnpj,
      cnpjSituacao: pending.cnpjSituacao,
      cnpjPorte: pending.cnpjPorte,
      headcount: pending.headcount,
    }),
    backofficeUrl: `${await baseUrl()}/backoffice/empresas/${result.company.id}`,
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
