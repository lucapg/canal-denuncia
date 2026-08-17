"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requirePainelAccess } from "@/lib/auth/session";
import {
  registrarAceiteTermo,
  TERMS_ACCEPTED_COOKIE,
  TERMS_ACCEPTED_TTL_S,
  TERMS_NOTICE_COOKIE,
} from "@/lib/termo/aceite";
import { CURRENT_TERMS_VERSION } from "@/lib/termo/versoes";
import { erro, type ActionState } from "@/lib/action-state";

// Aceite do Termo de Adesão pelo ADMIN no painel (cláusulas 12.4/12.6) e
// dispensa do aviso ("Entendi") do banner do shell.
//
// Guard: requirePainelAccess — a MESMA regra de requireCompanyAccess (login +
// conta em dia), sem redirect e SEM o interstitial (senão a própria action
// de aceite seria mandada de volta a /admin/termo). Só ADMIN aceita; a caixa
// de confirmação (representante autorizado) é obrigatória.
//
// As recusas voltam em ESTADO (`ActionState`), mostradas pelo próprio
// formulário; a confirmação do aceite, que aparece em OUTRA página
// (/admin/assinatura), vai num cookie de uso único. Antes as duas viajavam na
// URL (`?erro=papel|confirmacao`, `?termo=aceito`) — Fase 2 §6.

// Recusas do aceite (antes o dicionário ERROS da página, atrás de `?erro=`).
const ERROS = {
  confirmacao:
    "Marque a confirmação de que leu o Termo e é representante autorizado para registrar o aceite.",
  papel: "Só o administrador da conta pode aceitar o Termo de Adesão.",
};

// Cookie da dispensa do banner (TERMS_NOTICE_COOKIE em src/lib/termo/aceite):
// guarda a versão dispensada por 30 dias — uma versão nova volta a mostrar o
// aviso. Só do painel (path /admin).
const NOTICE_TTL_S = 30 * 24 * 60 * 60;

export async function aceitarTermo(
  _anterior: ActionState<string>,
  formData: FormData,
): Promise<ActionState<string>> {
  const acesso = await requirePainelAccess();
  if (!acesso.ok) {
    redirect(acesso.status === 401 ? "/admin/login" : "/admin/assinatura");
  }
  const admin = acesso.admin;
  if (admin.role !== "ADMIN") return erro(ERROS.papel);
  if (formData.get("confirmo") !== "on") return erro(ERROS.confirmacao);

  await registrarAceiteTermo(admin.companyId, admin, new Date());

  const jar = await cookies();
  // O aviso do banner perde o objeto; limpa a dispensa para não sobrar lixo.
  jar.delete({ name: TERMS_NOTICE_COOKIE, path: "/admin" });
  // Aviso "Termo aceito" da /admin/assinatura, de uso único: apagado no
  // navegador quando aparece (AvisoUsoUnico) e curto para o caso sem JS.
  jar.set(TERMS_ACCEPTED_COOKIE, CURRENT_TERMS_VERSION, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: TERMS_ACCEPTED_TTL_S,
  });
  redirect("/admin/assinatura");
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
