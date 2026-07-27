// Verificação do Cloudflare Turnstile ("confirme que é humano") no servidor.
// Feature opcional: sem TURNSTILE_SECRET_KEY no ambiente, a checagem é
// aprovada — assim dev e produção funcionam antes de as chaves existirem.
// O widget não coleta dados pessoais do denunciante (compatível com a
// promessa de anonimato; a Cloudflare já é a camada de proteção do site).

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function turnstileSiteKey(): string | null {
  return process.env.TURNSTILE_SITE_KEY || null;
}

export async function verifyTurnstile(
  token: FormDataEntryValue | null,
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true; // feature desligada

  if (typeof token !== "string" || !token) return false;

  try {
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
    });
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    // Indisponibilidade da verificação não pode bloquear uma denúncia.
    return true;
  }
}
