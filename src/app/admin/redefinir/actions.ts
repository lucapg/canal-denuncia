"use server";

import { z } from "zod";
import { passwordWithConfirm } from "@/lib/validation";
import { tokenKey } from "@/lib/token";
import { prisma } from "@/lib/db";
import { hashSecret } from "@/lib/hash";
import { auditarComoAdmin } from "@/lib/audit";
import { rateLimitBySource } from "@/lib/ratelimit";
import { clientKey } from "@/lib/client-key";

// Mesmo critério de senha do userSchema (mín. 8, máx. 200), com confirmação.
const resetSchema = passwordWithConfirm({ token: z.string().min(1) });

export type ResetState = {
  ok: boolean;
  error?: string;
  invalidToken?: boolean;
};

export async function resetPassword(
  _prev: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const rl = rateLimitBySource(
    "pwreset-confirm",
    await clientKey(),
    { limit: 10, windowMs: 60_000 },
    { limit: 300, windowMs: 60_000 },
  );
  if (!rl.ok) {
    return {
      ok: false,
      error: "Muitas tentativas. Aguarde um minuto e tente novamente.",
    };
  }

  const parsed = resetSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  const { token, password } = parsed.data;

  const reset = await prisma.passwordResetToken.findUnique({
    where: { token: tokenKey(token) },
    include: { admin: true },
  });
  if (!reset || reset.usedAt || reset.expiresAt <= new Date()) {
    return {
      ok: false,
      invalidToken: true,
      error:
        "Este link de redefinição não é mais válido. Solicite um novo pela página de recuperação.",
    };
  }

  const passwordHash = await hashSecret(password);

  // Credencial unificada por e-mail (avaliador multi-empresas): a nova senha
  // vale para TODOS os vínculos da pessoa. Marca o token como usado e derruba
  // TODAS as sessões de todos os vínculos (força novo login em qualquer
  // dispositivo, em qualquer empresa).
  await prisma.admin.updateMany({
    where: { email: reset.admin.email },
    data: { passwordHash },
  });
  await prisma.passwordResetToken.update({
    where: { id: reset.id },
    data: { usedAt: new Date() },
  });
  await prisma.session.deleteMany({
    where: { admin: { email: reset.admin.email } },
  });

  await auditarComoAdmin(
    reset.admin,
    "SENHA_REDEFINIDA",
    `Senha redefinida via link de recuperação; sessões ativas encerradas.`,
  );

  return { ok: true };
}
