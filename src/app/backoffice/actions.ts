"use server";

import { redirect } from "next/navigation";
import { rateLimit } from "@/lib/ratelimit";
import { verifyTurnstile } from "@/lib/turnstile";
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
  const rl = rateLimit("backoffice-login", 5, 60_000);
  if (!rl.ok) {
    return { error: "Muitas tentativas. Aguarde um minuto." };
  }
  if (!backofficeEnabled()) {
    return {
      error:
        "Backoffice não configurado (defina BACKOFFICE_PASSWORD e APP_ENCRYPTION_KEY).",
    };
  }
  // Anti-bot (quando configurado) — mesmo padrão dos formulários públicos;
  // roda antes de comparar a senha para não dar tentativas de graça a scripts.
  const human = await verifyTurnstile(formData.get("cf-turnstile-response"));
  if (!human) {
    return { error: "Confirme que você é humano e tente de novo." };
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
