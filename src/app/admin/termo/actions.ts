"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requirePainelAccess } from "@/lib/session";
import { registrarAceiteTermo, TERMS_NOTICE_COOKIE } from "@/lib/terms-accept";
import { CURRENT_TERMS_VERSION } from "@/lib/terms";

// Aceite do Termo de Adesão pelo ADMIN no painel (cláusulas 12.4/12.6) e
// dispensa do aviso ("Entendi") do banner do shell.
//
// Guard: requirePainelAccess — a MESMA regra de requireCompanyAccess (login +
// conta em dia), sem redirect e SEM o interstitial (senão a própria action
// de aceite seria mandada de volta a /admin/termo). Só ADMIN aceita; a caixa
// de confirmação (representante autorizado) é obrigatória.

// Cookie da dispensa do banner (TERMS_NOTICE_COOKIE em src/lib/terms-accept):
// guarda a versão dispensada por 30 dias — uma versão nova volta a mostrar o
// aviso. Só do painel (path /admin).
const NOTICE_TTL_S = 30 * 24 * 60 * 60;

export async function aceitarTermo(formData: FormData): Promise<void> {
  const acesso = await requirePainelAccess();
  if (!acesso.ok) {
    redirect(acesso.status === 401 ? "/admin/login" : "/admin/assinatura");
  }
  const admin = acesso.admin;
  if (admin.role !== "ADMIN") redirect("/admin/termo?erro=papel");
  if (formData.get("confirmo") !== "on") redirect("/admin/termo?erro=confirmacao");

  await registrarAceiteTermo(admin.companyId, admin, new Date());

  // O aviso do banner perde o objeto; limpa a dispensa para não sobrar lixo.
  (await cookies()).delete({ name: TERMS_NOTICE_COOKIE, path: "/admin" });
  redirect("/admin/assinatura?termo=aceito");
}

// "Entendi" do banner: dispensa o aviso da versão vigente por 30 dias. Sem
// redirect: o Next re-renderiza a página atual já com o cookie.
export async function dispensarAvisoTermo(): Promise<void> {
  const acesso = await requirePainelAccess();
  if (!acesso.ok) return;
  (await cookies()).set(TERMS_NOTICE_COOKIE, CURRENT_TERMS_VERSION, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: NOTICE_TTL_S,
  });
}
