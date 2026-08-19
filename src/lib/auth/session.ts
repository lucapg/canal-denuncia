import type { Admin } from "@prisma/client";
import { newToken, tokenKey } from "./token";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "../db";
import { painelBloqueado } from "../billing/assinatura";
import { materialChangeInForce } from "../termo/versoes";

const COOKIE_NAME = "cd_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 horas

// Papéis do painel. O schema guarda `role` como String (SQLite não tem enum);
// só estes dois valores entram no banco (userSchema em validation.ts,
// provisioning.ts e seeds).
export type AdminRole = "ADMIN" | "GESTOR";

// A sessão expõe só estes campos do Admin — nunca o passwordHash. Derivado
// do model para um campo novo no schema não passar despercebido aqui.
export type SessionAdmin = Pick<
  Admin,
  "id" | "name" | "email" | "companyId"
> & {
  role: AdminRole;
  // Quando este VÍNCULO foi criado e quando a conta foi reivindicada
  // (Company.claimedAt). Juntos definem, sem depender de nenhuma escrita
  // prévia, se este avaliador pode ver um relato anterior à transferência de
  // titularidade — cláusula 4.4; regra em src/lib/caso/acesso.ts.
  criadoEm: Date;
  contaReivindicadaEm: Date | null;
  congeladoAte: Date | null;
};

export async function createSession(adminId: string): Promise<void> {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await prisma.session.create({
    data: { token: tokenKey(token), adminId, expiresAt },
  });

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
    where: { token: tokenKey(token) },
    include: { admin: { include: { company: { select: { claimedAt: true } } } } },
  });
  if (!session || session.expiresAt <= new Date()) return null;

  return {
    id: session.admin.id,
    name: session.admin.name,
    email: session.admin.email,
    companyId: session.admin.companyId,
    role: session.admin.role as AdminRole,
    criadoEm: session.admin.createdAt,
    contaReivindicadaEm: session.admin.company.claimedAt,
    congeladoAte: session.admin.frozenUntil,
  };
}

// Guard das páginas do PAINEL da empresa: exige login e conta em dia. Com o
// trial vencido, conta suspensa ou assinatura vencida além da carência
// (CARENCIA_DIAS em src/lib/billing.ts), redireciona para /admin/assinatura até
// regularizar. Só o painel passa por aqui — o canal público do denunciante
// (/c/[slug]) nunca é bloqueado por cobrança. Ficam fora do guard, de
// propósito: /admin/login, /admin/senha, /admin/assinatura e /admin/termo.
//
// Termo de Adesão (cláusula 12.4): mudança MATERIAL já em vigor sem aceite
// leva o ADMIN a /admin/termo até aceitar (interstitial). O GESTOR não é
// bloqueado (não tem poder de aceitar — vê só um aviso no shell), e as
// server actions/route handlers (requirePainelAccess) também não: até o
// aceite vale a versão anterior, e o serviço segue.
export async function requireCompanyAccess(): Promise<SessionAdmin> {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");
  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: {
      status: true,
      trialEndsAt: true,
      subscriptionEndsAt: true,
      termsVersion: true,
    },
  });
  if (company != null && painelBloqueado(company))
    redirect("/admin/assinatura");
  if (
    company != null &&
    admin.role === "ADMIN" &&
    materialChangeInForce(company.termsVersion) != null
  ) {
    redirect("/admin/termo");
  }
  return admin;
}

// Empresa com painel bloqueado por cobrança (trial vencido, suspensa ou
// assinatura vencida além da carência). Empresa inexistente não bloqueia —
// mesma tolerância de sempre do guard das páginas.
async function empresaBloqueada(companyId: string): Promise<boolean> {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { status: true, trialEndsAt: true, subscriptionEndsAt: true },
  });
  return company != null && painelBloqueado(company);
}

export const PAINEL_BLOQUEADO_MSG =
  "Conta sem acesso ao painel. Regularize a assinatura.";

// Resposta genérica das actions do painel quando não há sessão válida ou o
// alvo não pertence à empresa da sessão (não distinguir os dois casos).
export const NAO_AUTORIZADO_MSG = "Não autorizado.";

export type PainelAccess =
  | { ok: true; admin: SessionAdmin }
  | { ok: false; admin: null; error: string; status: 401 | 403 };

// Guard das SERVER ACTIONS e ROUTE HANDLERS do painel: a MESMA regra de
// requireCompanyAccess (login + conta em dia), mas sem redirect — devolve o
// motivo para a action responder `{ error }` e a route responder 401/403.
// Sem isto, uma conta suspensa ou com trial vencido só perdia as páginas e
// continuava operando por POST direto (auditoria 16/08/2026, achado M3).
// Chamar SEMPRE antes de qualquer mutação. Ficam fora, de propósito, os
// fluxos que precisam funcionar bloqueados: login/logout, troca de empresa,
// /admin/senha e /admin/assinatura.
export async function requirePainelAccess(): Promise<PainelAccess> {
  const admin = await getSessionAdmin();
  if (!admin) {
    return { ok: false, admin: null, error: NAO_AUTORIZADO_MSG, status: 401 };
  }
  if (await empresaBloqueada(admin.companyId)) {
    return { ok: false, admin: null, error: PAINEL_BLOQUEADO_MSG, status: 403 };
  }
  return { ok: true, admin };
}

// Vínculo pessoa-empresa de um e-mail: uma linha por empresa atendida. É a
// base do avaliador multi-empresas — a mesma pessoa (mesmo e-mail) pode ter
// papel/setor diferentes em cada empresa.
export type CompanyLink = {
  adminId: string;
  companyId: string;
  companyName: string;
  role: string;
};

// Todos os vínculos ativos do e-mail (ordem estável por criação). Credencial é
// unificada por e-mail, então autenticar em um vínculo vale para todos.
export async function getCompanyLinks(email: string): Promise<CompanyLink[]> {
  const admins = await prisma.admin.findMany({
    where: { email },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      role: true,
      companyId: true,
      company: { select: { name: true } },
    },
  });
  return admins.map((a) => ({
    adminId: a.id,
    companyId: a.companyId,
    companyName: a.company.name,
    role: a.role,
  }));
}

// Troca a sessão para outro vínculo da MESMA pessoa (a checagem de e-mail é
// feita pelo chamador). Rotaciona o token: apaga a sessão atual e emite uma
// nova, escopada ao vínculo de destino — nada da empresa anterior sobrevive.
export async function switchSessionTo(targetAdminId: string): Promise<void> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { token: tokenKey(token) } });
  }
  await createSession(targetAdminId);
}

export async function destroySession(): Promise<void> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { token: tokenKey(token) } });
  }
  (await cookies()).delete(COOKIE_NAME);
}
