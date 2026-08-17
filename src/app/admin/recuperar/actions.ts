"use server";

import { newToken, tokenKey } from "@/lib/auth/token";
import { z } from "zod";
import { publicBaseUrl } from "@/lib/public-url";
import { RESET_TTL_MS } from "@/lib/ttl";
import { prisma } from "@/lib/db";
import { limitarPorOrigem } from "@/lib/auth/client-key";
import { sendPasswordResetEmail } from "@/lib/email";
import { checarHumano, ERRO_TURNSTILE } from "@/lib/action-guards";
import { erro, sucesso, type ActionState } from "@/lib/action-state";

const emailSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
});

export type RecoverState = ActionState;

// Resposta SEMPRE genérica: nunca revela se o e-mail existe. Se existir admin,
// cria um token de redefinição (apagando os anteriores não usados) e envia o
// link por e-mail (best-effort).
export async function requestPasswordReset(
  _prev: RecoverState,
  formData: FormData,
): Promise<RecoverState> {
  // Por origem + teto global (cada pedido pode enviar e-mail): LIMITES.
  const rl = await limitarPorOrigem("pwreset-request");
  if (!rl.ok) {
    return erro("Muitas tentativas. Aguarde um minuto e tente novamente.");
  }

  // Anti-bot (quando configurado): mesma checagem do cadastro e do login.
  if (!(await checarHumano(formData))) {
    return erro(ERRO_TURNSTILE);
  }

  const parsed = emailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return erro("Informe um e-mail válido.");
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
  return sucesso();
}
