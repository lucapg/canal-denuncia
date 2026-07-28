"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { getSessionAdmin } from "@/lib/session";
import { hashSecret } from "@/lib/hash";
import { recordAudit } from "@/lib/audit";
import { userSchema } from "@/lib/validation";
import { sendUserInviteEmail } from "@/lib/email";
import { decrypt, decryptNullable } from "@/lib/crypto";
import { memberMatchedTerms, parseBlockedIds } from "@/lib/screening";
import { refineScreeningInBackground, type AiTriageJob } from "@/lib/ai-triage";
import { appendScreeningEvents } from "@/lib/screening-info";

// Validade do link de convite (definição da primeira senha): 48h.
const INVITE_TTL_MS = 48 * 60 * 60 * 1000;

export type UserActionState = { error?: string; ok?: boolean; warn?: string };

export async function createUser(
  _prev: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  const admin = await getSessionAdmin();
  if (!admin) return { error: "Não autorizado." };
  if (admin.role !== "ADMIN") {
    return { error: "Apenas administradores podem cadastrar usuários." };
  }

  const parsed = userSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    role: formData.get("role"),
    sector: formData.get("sector"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const { name, email, role, sector } = parsed.data;

  // E-mail é único globalmente; evita colisão com usuários de qualquer empresa.
  const existing = await prisma.admin.findUnique({ where: { email } });
  if (existing) return { error: "Já existe um usuário com esse e-mail." };

  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: { name: true },
  });
  if (!company) return { error: "Não autorizado." };

  // Ninguém conhece esta senha (nem quem cadastra): a conta só se torna
  // utilizável quando o convidado define a própria senha pelo link.
  const unusablePassword = crypto.randomBytes(32).toString("hex");
  const user = await prisma.admin.create({
    data: {
      companyId: admin.companyId,
      email,
      name,
      role,
      sector,
      passwordHash: await hashSecret(unusablePassword),
    },
  });

  // Re-triagem de conflito: o avaliador novo também não pode ver casos já
  // existentes que citem o nome ou o setor dele. (É esta mesma checagem que
  // libera casos em stand-by para avaliadores sem conflito.)
  const openReports = await prisma.report.findMany({
    where: { companyId: admin.companyId },
    select: {
      id: true,
      screeningBlockedIds: true,
      descriptionEnc: true,
      locationEnc: true,
      witnessesEnc: true,
      evidenceEnc: true,
      identityEnc: true,
    },
  });
  let rescreened = 0;
  const aiJobs: AiTriageJob[] = [];
  for (const r of openReports) {
    const texts = [
      decrypt(r.descriptionEnc),
      decryptNullable(r.locationEnc),
      decryptNullable(r.witnessesEnc),
      decryptNullable(r.evidenceEnc),
      // A identidade opcional do denunciante também conta (mesma regra da
      // triagem feita na criação do relato).
      decryptNullable(r.identityEnc),
    ];
    const terms = memberMatchedTerms(texts, { id: user.id, name, sector });
    if (terms.length === 0) continue;
    const blocked = parseBlockedIds(r.screeningBlockedIds);
    if (blocked.includes(user.id)) continue;
    blocked.push(user.id);
    await prisma.report.update({
      where: { id: r.id },
      data: { screeningBlockedIds: JSON.stringify(blocked) },
    });
    // Explicabilidade (criptografada): quais termos bloquearam o novo usuário.
    await appendScreeningEvents(r.id, [
      {
        tipo: "bloqueio",
        adminId: user.id,
        origem: "novo-avaliador",
        termos: terms,
        em: new Date().toISOString(),
      },
    ]);
    rescreened++;
    aiJobs.push({
      reportId: r.id,
      companyId: admin.companyId,
      candidates: [{ id: user.id, terms }],
      reportText: texts.filter(Boolean).join("\n"),
    });
  }
  if (rescreened > 0) {
    await recordAudit({
      companyId: admin.companyId,
      actorType: "SYSTEM",
      actorLabel: "Triagem automática",
      action: "TRIAGEM_CONFLITO",
      detail: `Novo avaliador impedido de acessar ${rescreened} caso(s) existente(s) por possível conflito de interesse.`,
    });
  }
  // Refino por IA local (opcional, fire-and-forget): reavalia os bloqueios do
  // novo usuário em série — só remove com veredito "não" claro do modelo.
  refineScreeningInBackground(aiJobs);

  // O convite reaproveita o fluxo de redefinição de senha (/admin/redefinir),
  // que já valida o token, exige confirmação e marca o link como usado.
  const token = crypto.randomBytes(32).toString("hex");
  await prisma.passwordResetToken.create({
    data: {
      adminId: user.id,
      token,
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    },
  });

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  const inviteUrl = `${proto}://${host}/admin/redefinir?token=${token}`;

  const sent = await sendUserInviteEmail({
    to: email,
    userName: name,
    inviterName: admin.name,
    companyName: company.name,
    inviteUrl,
  });

  await recordAudit({
    companyId: admin.companyId,
    actorType: "ADMIN",
    actorId: admin.id,
    actorLabel: admin.name,
    action: "USUARIO_CRIADO",
    detail: `${email} (papel: ${role}); convite ${sent ? "enviado por e-mail" : "NÃO enviado — falha no e-mail"}.`,
  });

  revalidatePath("/admin/usuarios");
  if (!sent) {
    return {
      ok: true,
      warn:
        "Usuário criado, mas o e-mail de convite não pôde ser enviado. " +
        'Peça para a pessoa usar "Esqueci minha senha" na tela de login para definir a senha.',
    };
  }
  return { ok: true };
}

export async function deleteUser(
  _prev: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  const admin = await getSessionAdmin();
  if (!admin) return { error: "Não autorizado." };
  if (admin.role !== "ADMIN") {
    return { error: "Apenas administradores podem excluir usuários." };
  }

  const userId = formData.get("userId");
  if (typeof userId !== "string" || !userId) return { error: "Dados inválidos." };

  const target = await prisma.admin.findUnique({ where: { id: userId } });
  if (!target || target.companyId !== admin.companyId) {
    return { error: "Usuário não encontrado." };
  }
  // Quem exclui não pode se excluir: garante que sempre reste ao menos um
  // administrador na empresa (o próprio autor da exclusão).
  if (target.id === admin.id) {
    return { error: "Você não pode excluir a própria conta." };
  }

  // Sessões e tokens de senha caem em cascata. Mensagens, notas internas e a
  // trilha de auditoria são preservadas — o nome do autor já fica registrado.
  await prisma.admin.delete({ where: { id: target.id } });

  await recordAudit({
    companyId: admin.companyId,
    actorType: "ADMIN",
    actorId: admin.id,
    actorLabel: admin.name,
    action: "USUARIO_EXCLUIDO",
    detail: `${target.email} (papel: ${target.role}) excluído por ${admin.name}.`,
  });

  revalidatePath("/admin/usuarios");
  return { ok: true };
}
