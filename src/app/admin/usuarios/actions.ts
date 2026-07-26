"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSessionAdmin } from "@/lib/session";
import { hashSecret } from "@/lib/hash";
import { recordAudit } from "@/lib/audit";
import { userSchema } from "@/lib/validation";

export type UserActionState = { error?: string; ok?: boolean };

export async function createUser(
  _prev: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  const admin = await getSessionAdmin();
  if (!admin) return { error: "Não autorizado." };

  const parsed = userSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const { name, email, password } = parsed.data;

  // E-mail é único globalmente; evita colisão com usuários de qualquer empresa.
  const existing = await prisma.admin.findUnique({ where: { email } });
  if (existing) return { error: "Já existe um usuário com esse e-mail." };

  await prisma.admin.create({
    data: {
      companyId: admin.companyId,
      email,
      name,
      passwordHash: await hashSecret(password),
    },
  });

  await recordAudit({
    companyId: admin.companyId,
    actorType: "ADMIN",
    actorId: admin.id,
    actorLabel: admin.name,
    action: "USUARIO_CRIADO",
    detail: email,
  });

  revalidatePath("/admin/usuarios");
  return { ok: true };
}
