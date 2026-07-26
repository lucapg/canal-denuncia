import crypto from "crypto";
import { cookies } from "next/headers";

// Autenticação do backoffice (área do dono, /backoffice): senha única em
// BACKOFFICE_PASSWORD e sessão em cookie assinado (HMAC com a
// APP_ENCRYPTION_KEY), sem estado no banco. Sem a env definida, a área
// inteira fica desabilitada.

const COOKIE_NAME = "cd_backoffice";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 dias

function configuredPassword(): string | null {
  return process.env.BACKOFFICE_PASSWORD?.trim() || null;
}

export function backofficeEnabled(): boolean {
  return Boolean(configuredPassword());
}

// Compara via digest para ter timingSafeEqual com buffers de mesmo tamanho.
export function checkBackofficePassword(input: string): boolean {
  const expected = configuredPassword();
  if (!expected) return false;
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function sign(payload: string): string {
  const key = (process.env.APP_ENCRYPTION_KEY ?? "") + "|backoffice";
  return crypto.createHmac("sha256", key).update(payload).digest("hex");
}

export async function createBackofficeSession(): Promise<void> {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const value = `${expiresAt}.${sign(String(expiresAt))}`;
  (await cookies()).set(COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/backoffice",
    expires: new Date(expiresAt),
  });
}

export async function isBackofficeSession(): Promise<boolean> {
  if (!backofficeEnabled()) return false;
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  if (!value) return false;
  const [expStr, sig] = value.split(".");
  const expiresAt = Number(expStr);
  if (!expiresAt || !sig || expiresAt < Date.now()) return false;
  try {
    return crypto.timingSafeEqual(
      Buffer.from(sig, "hex"),
      Buffer.from(sign(expStr), "hex"),
    );
  } catch {
    return false;
  }
}

export async function destroyBackofficeSession(): Promise<void> {
  (await cookies()).set(COOKIE_NAME, "", {
    path: "/backoffice",
    expires: new Date(0),
  });
}
