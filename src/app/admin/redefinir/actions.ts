"use server";

import { z } from "zod";
import { passwordWithConfirm } from "@/lib/validation";
import { tokenKey } from "@/lib/token";
import { prisma } from "@/lib/db";
import { hashSecret } from "@/lib/hash";
import { auditarComoAdmin } from "@/lib/audit";
import { limitarPorOrigem } from "@/lib/client-key";
import { primeiroErro } from "@/lib/action-guards";
import { erro, sucesso, type ActionState } from "@/lib/action-state";

// Mesmo critério de senha do userSchema (mín. 8, máx. 200), com confirmação.
const resetSchema = passwordWithConfirm({ token: z.string().min(1) });

// `result.invalidToken`: o link (expirado/usado) foi descoberto no submit —
// a UI troca o formulário pelo caminho de saída "solicitar novo link".
export type ResetState = ActionState<{ invalidToken: true }>;

export async function resetPassword(
  _prev: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const rl = await limitarPorOrigem(
    "pwreset-confirm",
    { limit: 10, windowMs: 60_000 },
    { limit: 300, windowMs: 60_000 },
  );
  if (!rl.ok) {
    return erro("Muitas tentativas. Aguarde um minuto e tente novamente.");
  }

  const parsed = resetSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return erro(primeiroErro(parsed));
  }

  const { token, password } = parsed.data;

  const reset = await prisma.passwordResetToken.findUnique({
    where: { token: tokenKey(token) },
    include: { admin: true },
  });
  if (!reset || reset.usedAt || reset.expiresAt <= new Date()) {
    return {
      ...erro(
        "Este link de redefinição não é mais válido. Solicite um novo pela página de recuperação.",
      ),
      result: { invalidToken: true },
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

  return sucesso();
}
