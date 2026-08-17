// Cadastro PENDENTE do double opt-in (fluxo B do /comecar): o formulário
// validado fica em PendingSignup com um token de 24h enviado por e-mail; o
// canal só nasce quando o link é aberto e a pessoa clica em "Ativar meu
// canal". No banco vai só o SHA-256 do token (src/lib/token.ts).

import type { PendingSignup } from "@prisma/client";
import { prisma } from "@/lib/db";
import { newToken, tokenKey } from "@/lib/auth/token";
import type { CadastroPronto } from "./dados";

// Validade do link de verificação de e-mail (double opt-in): 24h.
export const PENDING_TTL_MS = 24 * 60 * 60 * 1000;

// Cria (ou renova) o pendente e devolve o token CRU para o link do e-mail.
// Anti-abuso: apaga pendentes anteriores não consumidos do mesmo e-mail para
// não multiplicar tokens válidos.
export async function criarPendente(
  cadastro: CadastroPronto,
): Promise<{ token: string }> {
  await prisma.pendingSignup.deleteMany({
    where: { adminEmail: cadastro.adminEmail, consumedAt: null },
  });

  const token = newToken();
  const expiresAt = new Date(Date.now() + PENDING_TTL_MS);
  await prisma.pendingSignup.create({
    data: {
      token: tokenKey(token),
      companyName: cadastro.companyName,
      cnpj: cadastro.cnpj,
      adminName: cadastro.adminName,
      adminEmail: cadastro.adminEmail,
      phone: cadastro.phone,
      headcount: cadastro.headcount,
      plan: cadastro.plan,
      termsVersion: cadastro.termsVersion,
      cnpjPorte: cadastro.cnpjPorte ?? null,
      cnpjCapitalSocial: cadastro.cnpjCapitalSocial ?? null,
      cnpjSituacao: cadastro.cnpjSituacao ?? null,
      intendedBillingCycle: cadastro.intendedBillingCycle,
      expiresAt,
    },
  });
  return { token };
}

export type PendenteResolvido =
  | { ok: true; pending: PendingSignup }
  // Códigos que a página /comecar/confirmar traduz em texto.
  | { ok: false; error: "invalid" | "consumed" | "expired" };

// Localiza o pendente pelo token cru e confere que ainda vale.
export async function resolverPendente(
  token: string,
): Promise<PendenteResolvido> {
  const pending = await prisma.pendingSignup.findUnique({
    where: { token: tokenKey(token) },
  });
  if (!pending) return { ok: false, error: "invalid" };
  if (pending.consumedAt) return { ok: false, error: "consumed" };
  if (pending.expiresAt <= new Date()) return { ok: false, error: "expired" };
  return { ok: true, pending };
}

// Marca como consumido (single-use) — também quando a ativação é recusada
// por duplicidade, para não deixar o token ativo à toa.
export async function consumirPendente(id: string): Promise<void> {
  await prisma.pendingSignup.update({
    where: { id },
    data: { consumedAt: new Date() },
  });
}

// O cadastro guardado no pendente, no formato que ativarCanal() provisiona
// (mesmos campos do fluxo A; nulos do banco viram ausentes).
export function cadastroDoPendente(pending: PendingSignup): CadastroPronto {
  return {
    companyName: pending.companyName,
    cnpj: pending.cnpj,
    adminName: pending.adminName,
    adminEmail: pending.adminEmail,
    phone: pending.phone ?? undefined,
    headcount: pending.headcount,
    plan: pending.plan,
    termsVersion: pending.termsVersion,
    cnpjPorte: pending.cnpjPorte ?? undefined,
    cnpjCapitalSocial: pending.cnpjCapitalSocial ?? undefined,
    cnpjSituacao: pending.cnpjSituacao ?? undefined,
    intendedBillingCycle: pending.intendedBillingCycle ?? undefined,
  };
}
