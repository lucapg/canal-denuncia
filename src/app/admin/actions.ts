"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { loginSchema } from "@/lib/validation";
import { verifySecret } from "@/lib/hash";
import { createSession, destroySession, getSessionAdmin } from "@/lib/session";
import { recordAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/ratelimit";

export type LoginState = { error?: string };

export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const { email, password } = parsed.data;

  const rl = rateLimit(`login:${email}`, 5, 60_000);
  if (!rl.ok) {
    return { error: "Muitas tentativas de login. Aguarde um minuto." };
  }

  const admin = await prisma.admin.findUnique({ where: { email } });
  // Mensagem generica para nao revelar se o e-mail existe.
  const invalid = { error: "E-mail ou senha incorretos." };
  if (!admin) return invalid;

  const valid = await verifySecret(admin.passwordHash, password);
  if (!valid) return invalid;

  await createSession(admin.id);
  await recordAudit({
    companyId: admin.companyId,
    actorType: "ADMIN",
    actorId: admin.id,
    actorLabel: admin.name,
    action: "ADMIN_LOGIN",
  });

  redirect("/admin");
}

export async function logout(): Promise<void> {
  const admin = await getSessionAdmin();
  if (admin) {
    await recordAudit({
      companyId: admin.companyId,
      actorType: "ADMIN",
      actorId: admin.id,
      actorLabel: admin.name,
      action: "ADMIN_LOGOUT",
    });
  }
  await destroySession();
  redirect("/admin/login");
}
