"use server";

import crypto from "crypto";
import { z } from "zod";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";
import { sendPasswordResetEmail } from "@/lib/email";

// Validade do link de redefinição de senha: 1h.
const RESET_TTL_MS = 60 * 60 * 1000;

const emailSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
});

export type RecoverState = { ok: boolean; error?: string };

// Resposta SEMPRE genérica: nunca revela se o e-mail existe. Se existir admin,
// cria um token de redefinição (apagando os anteriores não usados) e envia o
// link por e-mail (best-effort).
export async function requestPasswordReset(
  _prev: RecoverState,
  formData: FormData,
): Promise<RecoverState> {
  const rl = rateLimit("pwreset-request", 5, 60_000);
  if (!rl.ok) {
    return {
      ok: false,
      error: "Muitas tentativas. Aguarde um minuto e tente novamente.",
    };
  }

  const parsed = emailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { ok: false, error: "Informe um e-mail válido." };
  }
  const { email } = parsed.data;

  // Multi-empresas: o e-mail pode ter vários vínculos (um por empresa). O
  // token é criado num vínculo qualquer — a redefinição propaga a senha para
  // TODOS os vínculos do e-mail (credencial unificada, ver /admin/redefinir).
  const admin = await prisma.admin.findFirst({
    where: { email },
    orderBy: { createdAt: "asc" },
  });
  if (admin) {
    // Anti-abuso: invalida tokens anteriores não usados de qualquer vínculo
    // da pessoa (mesmo e-mail).
    await prisma.passwordResetToken.deleteMany({
      where: { admin: { email }, usedAt: null },
    });

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + RESET_TTL_MS);
    await prisma.passwordResetToken.create({
      data: { adminId: admin.id, token, expiresAt },
    });

    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
    const proto = h.get("x-forwarded-proto") ?? "http";
    const resetUrl = `${proto}://${host}/admin/redefinir?token=${token}`;

    await sendPasswordResetEmail({
      to: admin.email,
      adminName: admin.name,
      resetUrl,
    });
  }

  // Sempre genérico — independente de o e-mail existir ou não.
  return { ok: true };
}
