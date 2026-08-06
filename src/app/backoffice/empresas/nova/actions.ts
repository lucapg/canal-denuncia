"use server";

// Cadastro MANUAL de empresa pelo backoffice — a versão com interface do CLI
// prisma/create-company.ts (docs/onboarding.md). Reaproveita a MESMA lógica
// compartilhada dos dois onboardings (provisionCompany: slug não óbvio, canal
// "Principal", primeiro admin, auditoria EMPRESA_CRIADA) e o MESMO convite
// por e-mail do cadastro de usuários do painel (PasswordResetToken de 48h +
// /admin/redefinir): ninguém — nem o operador — conhece a senha inicial.
//
// Aceite de termos: como no CLI, NÃO é registrado (não houve aceite; o
// self-service é o único fluxo em que o responsável aceita o Termo). A coluna
// termsAcceptedAt fica nula e o onboarding assistido cobre a formalização.

import crypto from "crypto";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { isBackofficeSession } from "@/lib/backoffice";
import { backofficeCompanySchema } from "@/lib/validation";
import { formatCnpj } from "@/lib/cnpj";
import { lookupCnpj } from "@/lib/brasilapi";
import { planFromHeadcount } from "@/lib/plans";
import { provisionCompany } from "@/lib/provisioning";
import { TRIAL_TOTAL_DAYS } from "@/lib/billing";
import { recordAudit } from "@/lib/audit";
import { sendUserInviteEmail } from "@/lib/email";
import { BRAND } from "@/lib/brand";

// Mesmo prazo do convite de usuário do painel (/admin/usuarios).
const INVITE_TTL_MS = 48 * 60 * 60 * 1000;
// Mesma duração do trial do self-service (fonte única em src/lib/billing.ts).
const TRIAL_DAYS = TRIAL_TOTAL_DAYS;

export type NovaEmpresaResult = {
  companyId: string;
  slug: string;
  channelUrl: string;
  trackUrl: string;
  adminUrl: string;
  adminEmail: string;
  inviteUrl: string;
  emailSent: boolean;
  status: "TRIAL" | "ACTIVE";
  trialEndsAt: string | null; // já formatada pt-BR
};

export type NovaEmpresaState = {
  error?: string;
  result?: NovaEmpresaResult;
};

async function baseUrl(): Promise<string> {
  const fromEnv = process.env.APP_PUBLIC_URL?.replace(/\/+$/, "");
  if (fromEnv) return fromEnv;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

export async function cadastrarEmpresa(
  _prev: NovaEmpresaState,
  formData: FormData,
): Promise<NovaEmpresaState> {
  if (!(await isBackofficeSession())) {
    return { error: "Sessão do backoffice expirada — entre de novo." };
  }

  const parsed = backofficeCompanySchema.safeParse({
    companyName: formData.get("companyName"),
    cnpj: formData.get("cnpj"),
    adminName: formData.get("adminName"),
    adminEmail: formData.get("adminEmail"),
    adminSector: formData.get("adminSector"),
    headcount: formData.get("headcount"),
    inicio: formData.get("inicio"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  const data = parsed.data;

  // Mesma regra do CLI e do self-service: e-mail que já tem conta em QUALQUER
  // empresa não cria empresa nova por aqui (vínculo multi-empresas é feito
  // pelo painel da própria empresa, em Usuários).
  const existing = await prisma.admin.findFirst({
    where: { email: data.adminEmail },
    select: { id: true },
  });
  if (existing) {
    return {
      error:
        `Já existe um administrador com o e-mail "${data.adminEmail}". ` +
        "Nenhuma empresa foi criada — use outro e-mail ou crie o vínculo pelo painel da empresa.",
    };
  }

  // CNPJ (opcional aqui): formatado como no self-service, único por empresa e
  // conferido na Receita (best-effort — só rejeita quando a BrasilAPI afirma
  // que não existe). Porte/capital entram como sinal de auditoria.
  let cnpjFormatted: string | undefined;
  let cnpjPorte: string | undefined;
  let cnpjCapitalSocial: number | undefined;
  let cnpjSituacao: string | undefined;
  if (data.cnpj) {
    cnpjFormatted = formatCnpj(data.cnpj);
    const clash = await prisma.company.findFirst({
      where: { cnpj: cnpjFormatted },
      select: { id: true },
    });
    if (clash) {
      return { error: "Já existe uma empresa cadastrada com este CNPJ." };
    }
    // 404 da BrasilAPI NÃO bloqueia (a base espelho atrasa para CNPJ
    // recém-aberto — mesma regra do cadastro público /comecar); os sinais
    // ficam vazios e o operador decide.
    const lookup = await lookupCnpj(data.cnpj);
    cnpjPorte = lookup?.found ? lookup.porte ?? undefined : undefined;
    cnpjCapitalSocial = lookup?.found
      ? lookup.capitalSocial ?? undefined
      : undefined;
    // Situação não-ATIVA NÃO bloqueia aqui (o operador do backoffice vê e
    // decide), mas fica gravada e vira sinal de atenção nas listagens.
    cnpjSituacao = lookup?.found ? lookup.situacao ?? undefined : undefined;
  }

  const trialEndsAt =
    data.inicio === "TRIAL"
      ? new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000)
      : undefined;

  // Senha inicial impossível de usar (64 hex aleatórios, nunca exibida): o
  // acesso só nasce quando o responsável define a própria senha pelo convite.
  const unusablePassword = crypto.randomBytes(32).toString("hex");

  let result;
  try {
    result = await provisionCompany({
      name: data.companyName,
      adminName: data.adminName,
      adminEmail: data.adminEmail,
      adminSector: data.adminSector || undefined,
      plan: planFromHeadcount(data.headcount),
      status: data.inicio,
      trialEndsAt,
      cnpj: cnpjFormatted,
      billingEmail: data.adminEmail,
      headcount: data.headcount,
      cnpjPorte,
      cnpjCapitalSocial,
      cnpjSituacao,
      // SEM termsVersion: aceite não houve (igual ao CLI) — fica pendente.
      password: unusablePassword,
      origin: "backoffice/cadastro-manual",
    });
  } catch (e) {
    // Índice único de Company.cnpj: corrida com outro cadastro do mesmo CNPJ.
    if (
      typeof e === "object" &&
      e !== null &&
      (e as { code?: string }).code === "P2002"
    ) {
      return { error: "Já existe uma empresa cadastrada com este CNPJ." };
    }
    throw e;
  }

  // Convite: reaproveita o fluxo de redefinição (/admin/redefinir), como o
  // cadastro de usuários do painel — token de uso único, 48h.
  const token = crypto.randomBytes(32).toString("hex");
  await prisma.passwordResetToken.create({
    data: {
      adminId: result.admin.id,
      token,
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    },
  });

  const base = await baseUrl();
  const inviteUrl = `${base}/admin/redefinir?token=${token}`;

  const emailSent = await sendUserInviteEmail({
    to: data.adminEmail,
    userName: data.adminName,
    inviterName: `Equipe ${BRAND.name}`,
    companyName: data.companyName,
    inviteUrl,
  });

  await recordAudit({
    companyId: result.company.id,
    actorType: "SYSTEM",
    actorLabel: "Backoffice",
    action: "CONVITE_ADMIN_ENVIADO",
    detail:
      `Convite de definição de senha para ${data.adminEmail} (48h) ` +
      `${emailSent ? "enviado por e-mail" : "NÃO enviado — e-mail indisponível; link exibido no backoffice"}.`,
  });

  return {
    result: {
      companyId: result.company.id,
      slug: result.slug,
      channelUrl: `${base}${result.channelUrlPath}`,
      trackUrl: `${base}${result.channelUrlPath}/acompanhar`,
      adminUrl: `${base}/admin/login`,
      adminEmail: data.adminEmail,
      inviteUrl,
      emailSent,
      status: data.inicio,
      trialEndsAt: trialEndsAt ? trialEndsAt.toLocaleDateString("pt-BR") : null,
    },
  };
}
