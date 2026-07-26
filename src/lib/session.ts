import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./db";

const COOKIE_NAME = "cd_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 horas

export type SessionAdmin = {
  id: string;
  name: string;
  email: string;
  companyId: string;
  role: string;
};

export async function createSession(adminId: string): Promise<void> {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await prisma.session.create({ data: { token, adminId, expiresAt } });

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function getSessionAdmin(): Promise<SessionAdmin | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    include: { admin: true },
  });
  if (!session || session.expiresAt <= new Date()) return null;

  return {
    id: session.admin.id,
    name: session.admin.name,
    email: session.admin.email,
    companyId: session.admin.companyId,
    role: session.admin.role,
  };
}

// Derruba todas as sessões do admin EXCETO a atual (troca de senha pelo
// próprio usuário: força novo login nos demais dispositivos sem deslogá-lo).
export async function destroyOtherSessions(adminId: string): Promise<void> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  await prisma.session.deleteMany({
    where: { adminId, ...(token ? { token: { not: token } } : {}) },
  });
}

export async function destroySession(): Promise<void> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { token } });
  }
  (await cookies()).delete(COOKIE_NAME);
}
