"use server";

import { redirect } from "next/navigation";
import { rateLimitBySource } from "@/lib/ratelimit";
import { clientKey } from "@/lib/client-key";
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
  // Por origem 5/min; teto global 30/min — força bruta distribuída fica em
  // ~43 mil tentativas/dia contra a senha única (longa) e uma origem sozinha
  // não tranca o dono para fora.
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
