"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { NAO_AUTORIZADO_MSG, getSessionAdmin } from "@/lib/session";
import { hashSecret, verifySecret } from "@/lib/hash";
import { newToken, tokenKey } from "@/lib/token";
import { publicBaseUrl } from "@/lib/public-url";
import { sendPasswordChangeConfirmEmail } from "@/lib/email";
import { maskEmail } from "@/lib/mask-email";
import { recordAudit } from "@/lib/audit";
import { rateLimit, rateLimitBySource } from "@/lib/ratelimit";
import { clientKey } from "@/lib/client-key";

// Validade do link de confirmação da troca: 1h (como o de redefinição).
const CHANGE_TTL_MS = 60 * 60 * 1000;

// Mesmo critério de senha do restante do app (mín. 8, máx. 200).
const changeSchema = z
  .object({
    current: z.string().min(1, "Informe a senha atual.").max(200),
    password: z
      .string()
      .min(8, "A nova senha deve ter pelo menos 8 caracteres.")
      .max(200, "Senha muito longa."),
    confirm: z.string(),
  })
  .superRefine((val, ctx) => {
    if (val.password !== val.confirm) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirm"],
        message: "As senhas não conferem.",
      });
    }
  });

export type ChangePasswordState = {
  ok: boolean;
  error?: string;
  // E-mail mascarado para a UI dizer onde o link caiu (nunca o endereço cheio).
  maskedEmail?: string;
};

// Pede a troca de senha do PRÓPRIO usuário logado. A senha NÃO muda aqui:
// com a senha atual correta, grava um PasswordChangeRequest (hash da senha
// nova + hash do token, 1 h) e manda o link de confirmação para o e-mail da
// conta. A troca em si acontece em /admin/senha/confirmar (confirmPasswordChange).
// Pedido do Lucas (16/08/2026): troca de senha confirmada por link no e-mail.
export async function requestPasswordChange(
  _prev: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const rl = rateLimitBySource(
    "pwchange",
    await clientKey(),
    { limit: 5, windowMs: 60_000 },
    { limit: 300, windowMs: 60_000 },
  );
  if (!rl.ok) {
    return {
      ok: false,
      error: "Muitas tentativas. Aguarde um minuto e tente novamente.",
    };
  }

  const admin = await getSessionAdmin();
  if (!admin) return { ok: false, error: NAO_AUTORIZADO_MSG };

  const parsed = changeSchema.safeParse({
    current: formData.get("current"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  const record = await prisma.admin.findUnique({ where: { id: admin.id } });
  if (!record) return { ok: false, error: NAO_AUTORIZADO_MSG };

  // Bucket por CONTA além do por origem: uma sessão roubada não pode usar
  // esta action como oráculo da senha atual espalhando tentativas por IPs
  // (check de segurança 16/08, ressalva 1). 5 tentativas/10 min por e-mail.
  const rlConta = rateLimit(
    `pwchange:acct:${tokenKey(admin.email)}`,
    5,
    10 * 60_000,
  );
  if (!rlConta.ok) {
    return {
      ok: false,
      error: "Muitas tentativas. Aguarde alguns minutos e tente novamente.",
    };
  }

  const valid = await verifySecret(record.passwordHash, parsed.data.current);
  if (!valid) return { ok: false, error: "Senha atual incorreta." };

  const now = new Date();
  const token = newToken();
  const newPasswordHash = await hashSecret(parsed.data.password);

  await prisma.$transaction([
    // Só vale o pedido mais recente: os pendentes anteriores deste vínculo
    // são invalidados; os já vencidos são apagados (retenção — ver
    // docs/politica-retencao.md, anexo interno).
    prisma.passwordChangeRequest.deleteMany({
      where: { admin: { email: admin.email }, expiresAt: { lt: now } },
    }),
    // Por E-MAIL (não por adminId): avaliador multi-empresas tem vários
    // vínculos, e um pedido novo deve invalidar os pendentes de todos.
    prisma.passwordChangeRequest.updateMany({
      where: { admin: { email: admin.email }, usedAt: null },
      data: { usedAt: now },
    }),
    prisma.passwordChangeRequest.create({
      data: {
        adminId: admin.id,
        token: tokenKey(token),
        newPasswordHash,
        expiresAt: new Date(now.getTime() + CHANGE_TTL_MS),
      },
    }),
  ]);

  const confirmUrl = `${await publicBaseUrl()}/admin/senha/confirmar?token=${token}`;

  const sent = await sendPasswordChangeConfirmEmail({
    to: admin.email,
    adminName: admin.name,
    confirmUrl,
  });
  // Sem provedor de e-mail configurado (dev), o link só existe aqui: loga no
  // console do servidor para permitir o teste manual. NUNCA em produção — o
  // token cru não pode ir para log.
  if (!sent && process.env.NODE_ENV !== "production") {
    console.info(
      `[dev] Link de confirmação da troca de senha (${maskEmail(admin.email)}): ${confirmUrl}`,
    );
  }

  await recordAudit({
    companyId: admin.companyId,
    actorType: "ADMIN",
    actorId: admin.id,
    actorLabel: admin.name,
    action: "SENHA_TROCA_SOLICITADA",
    detail:
      "Troca de senha solicitada pelo próprio usuário; aguardando confirmação por link enviado ao e-mail (válido por 1 hora).",
  });

  return { ok: true, maskedEmail: maskEmail(admin.email) };
}
