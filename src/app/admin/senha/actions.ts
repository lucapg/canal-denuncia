"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionAdmin, destroyOtherSessions } from "@/lib/session";
import { hashSecret, verifySecret } from "@/lib/hash";
import { recordAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/ratelimit";

// Mesmo critério de senha do restante do app (mín. 8, máx. 200).
const changeSchema = z
  .object({
    current: z.string().min(1, "Informe a senha atual."),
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

export type ChangePasswordState = { ok: boolean; error?: string };

export async function changeOwnPassword(
  _prev: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const rl = rateLimit("pwchange", 5, 60_000);
  if (!rl.ok) {
    return {
      ok: false,
      error: "Muitas tentativas. Aguarde um minuto e tente novamente.",
    };
  }

  const admin = await getSessionAdmin();
  if (!admin) return { ok: false, error: "Não autorizado." };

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
  if (!record) return { ok: false, error: "Não autorizado." };

  const valid = await verifySecret(record.passwordHash, parsed.data.current);
  if (!valid) return { ok: false, error: "Senha atual incorreta." };

  await prisma.admin.update({
    where: { id: admin.id },
    data: { passwordHash: await hashSecret(parsed.data.password) },
  });
  // Mantém a sessão atual; derruba as demais (outros dispositivos).
  await destroyOtherSessions(admin.id);

  await recordAudit({
    companyId: admin.companyId,
    actorType: "ADMIN",
    actorId: admin.id,
    actorLabel: admin.name,
    action: "SENHA_ALTERADA",
    detail: "Senha alterada pelo próprio usuário; demais sessões encerradas.",
  });

  return { ok: true };
}
