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
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const { name, email, role } = parsed.data;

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
      passwordHash: await hashSecret(unusablePassword),
    },
  });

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
