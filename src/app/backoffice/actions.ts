"use server";

import { redirect } from "next/navigation";
import { rateLimitBySource } from "@/lib/ratelimit";
import { clientKey } from "@/lib/client-key";
import {
  backofficeEnabled,
  checkBackofficePassword,
  createBackofficeSession,
  destroyBackofficeSession,
} from "@/lib/backoffice";

export type BackofficeLoginState = { error?: string };

export async function loginBackoffice(
  _prev: BackofficeLoginState,
  formData: FormData,
): Promise<BackofficeLoginState> {
  // A área só responde dentro da tailnet (o middleware devolve 404 no domínio
  // público); sem superfície pública, o Turnstile foi removido — nenhum bot
  // anônimo alcança aqui. Restam a rede privada, a senha (HKDF) e este rate
  // limit por origem como freio a força bruta de dentro da tailnet.
  const rl = rateLimitBySource(
    "backoffice-login",
    await clientKey(),
    { limit: 5, windowMs: 60_000 },
    { limit: 30, windowMs: 60_000 },
  );
  if (!rl.ok) {
    return { error: "Muitas tentativas. Aguarde um minuto." };
  }
  if (!backofficeEnabled()) {
    return {
      error:
        "Backoffice não configurado (defina BACKOFFICE_PASSWORD e APP_ENCRYPTION_KEY).",
    };
  }
  const password = String(formData.get("password") ?? "");
  if (!checkBackofficePassword(password)) {
    return { error: "Senha incorreta." };
  }
  await createBackofficeSession();
  redirect("/backoffice");
}

export async function logoutBackoffice(): Promise<void> {
  await destroyBackofficeSession();
  redirect("/backoffice/login");
}
