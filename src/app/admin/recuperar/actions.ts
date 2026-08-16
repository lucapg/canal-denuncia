"use server";

import { newToken, tokenKey } from "@/lib/token";
import { z } from "zod";
import { publicBaseUrl } from "@/lib/public-url";
import { prisma } from "@/lib/db";
import { rateLimitBySource } from "@/lib/ratelimit";
import { clientKey } from "@/lib/client-key";
import { sendPasswordResetEmail } from "@/lib/email";
import { verifyTurnstile } from "@/lib/turnstile";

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
  // Por origem 3/min; teto global 60/min (cada pedido pode enviar e-mail).
  const rl = rateLimitBySource(
    "pwreset-request",
    await clientKey(),
    { limit: 3, windowMs: 60_000 },
    { limit: 60, windowMs: 60_000 },
  );
  if (!rl.ok) {
    return {
      ok: false,
      error: "Muitas tentativas. Aguarde um minuto e tente novamente.",
    };
  }

  // Anti-bot (quando configurado): mesma checagem do cadastro e do login.
  const human = await verifyTurnstile(formData.get("cf-turnstile-response"));
  if (!human) {
    return { ok: false, error: "Confirme que você é humano e tente de novo." };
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

    const token = newToken();
    const expiresAt = new Date(Date.now() + RESET_TTL_MS);
    await prisma.passwordResetToken.create({
      data: { adminId: admin.id, token: tokenKey(token), expiresAt },
    });

    const resetUrl = `${await publicBaseUrl()}/admin/redefinir?token=${token}`;

    await sendPasswordResetEmail({
      to: admin.email,
      adminName: admin.name,
      resetUrl,
    });
  }

  // Sempre genérico — independente de o e-mail existir ou não.
  return { ok: true };
}
