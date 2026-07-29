import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./db";
import { painelBloqueado } from "./billing";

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

// Guard das páginas do PAINEL da empresa: exige login e conta em dia. Com o
// trial vencido (ou conta suspensa), redireciona para /admin/assinatura até
// regularizar. Só o painel passa por aqui — o canal público do denunciante
// (/c/[slug]) nunca é bloqueado por cobrança. Ficam fora do guard, de
// propósito: /admin/login, /admin/senha e a própria /admin/assinatura.
export async function requireCompanyAccess(): Promise<SessionAdmin> {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");

  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: { status: true, trialEndsAt: true },
  });
  if (company && painelBloqueado(company)) redirect("/admin/assinatura");

  return admin;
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
