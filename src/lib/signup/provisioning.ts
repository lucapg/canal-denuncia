import { prisma } from "../db";
import { hashSecret } from "../auth/hash";
import { generateCompanySlug, generateInitialPassword } from "./slug";
import { recordAudit } from "../audit";

// Provisionamento de uma empresa contratante: cria Company, o canal "Principal"
// (mesmo slug da empresa) e o primeiro Admin, com senha inicial forte e slug
// público não óbvio. É a lógica compartilhada entre o CLI de onboarding
// (prisma/create-company.ts) e o cadastro self-service (/comecar). Manter num
// único lugar evita duplicação e garante que os dois caminhos criem contas
// idênticas (mesma trilha de auditoria, mesmo hash argon2).

export type ProvisionInput = {
  name: string;
  adminName: string;
  adminEmail: string;
  // Setor do primeiro admin (opcional): alimenta a triagem de conflito de
  // interesse, como no cadastro de usuários pelo painel.
  adminSector?: string;
  plan: string;
  // Ciclo de vida: "ACTIVE" no CLI, "TRIAL" no self-service.
  status: string;
  trialEndsAt?: Date;
  cnpj?: string;
  billingEmail?: string;
  billingPhone?: string;
  headcount?: number;
  // Porte/capital/situação cadastral da Receita (BrasilAPI), quando a
  // consulta respondeu. cnpjSituacao ausente = Receita não verificada no
  // cadastro (sinal de revisão no backoffice).
  cnpjPorte?: string;
  cnpjCapitalSocial?: number;
  cnpjSituacao?: string;
  // Ciclo escolhido no cadastro ("MENSAL" | "ANUAL") — intenção declarada,
  // não a adesão registrada (ver Company.intendedBillingCycle).
  intendedBillingCycle?: string;
  // Versão do Termo de Adesão aceita (só no self-service). Se informado,
  // registra o aceite (termsAcceptedAt=now + auditoria TERMO_ACEITO).
  termsVersion?: string;
  // Senha do primeiro admin: usa a informada ou gera uma forte de 14 chars.
  password?: string;
  // Rótulo da origem para a trilha de auditoria (ex.: "onboarding/create-company"
  // ou "self-service/comecar"). Ajuda a distinguir cadastros na auditoria.
  origin?: string;
};

export type ProvisionResult = {
  company: Awaited<ReturnType<typeof prisma.company.create>>;
  channel: Awaited<ReturnType<typeof prisma.channel.create>>;
  admin: Awaited<ReturnType<typeof prisma.admin.create>>;
  password: string;
  slug: string;
  channelUrlPath: string;
};

export async function provisionCompany(
  input: ProvisionInput,
): Promise<ProvisionResult> {
  const name = input.name.trim();
  const adminName = input.adminName.trim();
  const adminEmail = input.adminEmail.trim().toLowerCase();
  const origin = input.origin ?? "provisioning";

  // Senha: informada ou gerada (forte e legível). O gestor troca no 1º acesso.
  const password = input.password?.trim() || generateInitialPassword(14);

  // Slug único (o campo Channel.slug é @unique). Tenta algumas vezes por
  // segurança, embora a colisão do sufixo aleatório seja improvável.
  let slug = generateCompanySlug(name);
  for (let attempt = 0; attempt < 5; attempt++) {
    const clash = await prisma.channel.findUnique({ where: { slug } });
    if (!clash) break;
    slug = generateCompanySlug(name);
  }

  const passwordHash = await hashSecret(password);
  const acceptedTerms = Boolean(input.termsVersion);
  const now = new Date();

  const company = await prisma.company.create({
    data: {
      slug,
      name,
      plan: input.plan,
      status: input.status,
      trialEndsAt: input.trialEndsAt ?? null,
      cnpj: input.cnpj ?? null,
      billingEmail: input.billingEmail ?? null,
      billingPhone: input.billingPhone ?? null,
      headcount: input.headcount ?? null,
      cnpjPorte: input.cnpjPorte ?? null,
      cnpjCapitalSocial: input.cnpjCapitalSocial ?? null,
      cnpjSituacao: input.cnpjSituacao ?? null,
      intendedBillingCycle: input.intendedBillingCycle ?? null,
      termsAcceptedAt: acceptedTerms ? now : null,
      termsVersion: input.termsVersion ?? null,
    },
  });

  // Canal "Principal" com o mesmo slug da empresa: é ele que responde pela
  // URL pública /c/[slug] (a resolução é feita pelo Channel).
  const channel = await prisma.channel.create({
    data: { companyId: company.id, name: "Principal", slug },
  });

  const admin = await prisma.admin.create({
    data: {
      companyId: company.id,
      email: adminEmail,
      name: adminName,
      // O primeiro usuário da empresa é sempre administrador: é ele quem
      // convida o restante do comitê pelo painel.
      role: "ADMIN",
      sector: input.adminSector?.trim() || null,
      passwordHash,
    },
  });

  await recordAudit({
    companyId: company.id,
    actorType: "SYSTEM",
    actorLabel: origin,
    action: "EMPRESA_CRIADA",
    detail: `Empresa "${name}" (slug: ${slug}, plano: ${input.plan}, status: ${input.status}) e admin ${adminEmail} criados via ${origin}.`,
  });

  // Aceite do Termo de Adesão: só quando termsVersion é informado (self-service).
  if (acceptedTerms) {
    await recordAudit({
      companyId: company.id,
      actorType: "SYSTEM",
      actorLabel: origin,
      action: "TERMO_ACEITO",
      // A declaração de representante legal é condição de envio do formulário
      // (validada no servidor pelo signupSchema), então todo aceite
      // self-service a carrega junto.
      detail: `Termo de Adesão ${input.termsVersion} aceito em ${now.toISOString()} pelo responsável ${adminEmail}, que declarou ser representante legal da empresa ou estar autorizado por ela.`,
    });
  }

  return {
    company,
    channel,
    admin,
    password,
    slug,
    channelUrlPath: `/c/${slug}`,
  };
}
