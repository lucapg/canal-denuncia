import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

// Autenticação do backoffice (área do dono, /backoffice): senha única em
// BACKOFFICE_PASSWORD e sessão em cookie assinado, sem estado no banco.
//
// Chave de assinatura: derivada por HKDF da APP_ENCRYPTION_KEY (nunca a chave
// AES dos relatos usada crua) com info = sha256(BACKOFFICE_PASSWORD). Efeito:
// trocar a senha do backoffice troca a chave e invalida TODAS as sessões
// abertas — é o mecanismo de revogação desta área. Fail-closed: sem
// APP_ENCRYPTION_KEY ou sem BACKOFFICE_PASSWORD não existe chave, nenhum
// cookie valida e o login não é possível (área desabilitada).
//
// Cookie: `iat.exp.hmac(iat.exp)`; TTL de 24 h — o dono entra de novo por dia.

const COOKIE_NAME = "cd_backoffice";
export const BACKOFFICE_SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 h
const HKDF_SALT = "farolseguro-backoffice";

function configuredPassword(): string | null {
  return process.env.BACKOFFICE_PASSWORD?.trim() || null;
}

function encryptionKey(): string | null {
  return process.env.APP_ENCRYPTION_KEY?.trim() || null;
}

// Habilitado só com as DUAS envs: senha (login) e chave (assinatura da sessão).
export function backofficeEnabled(): boolean {
  return Boolean(configuredPassword() && encryptionKey());
}

// Compara via digest para ter timingSafeEqual com buffers de mesmo tamanho.
export function checkBackofficePassword(input: string): boolean {
  const expected = configuredPassword();
  if (!expected || !encryptionKey()) return false;
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

// null quando falta qualquer material — nunca assina com chave vazia/parcial.
function signingKey(): Buffer | null {
  const ikm = encryptionKey();
  const password = configuredPassword();
  if (!ikm || !password) return null;
  const info = crypto.createHash("sha256").update(password).digest();
  return Buffer.from(crypto.hkdfSync("sha256", ikm, HKDF_SALT, info, 32));
}

function sign(payload: string, key: Buffer): string {
  return crypto.createHmac("sha256", key).update(payload).digest("hex");
}

// Funções puras (sem cookies()) — testáveis fora do Next.

export function createBackofficeToken(now = Date.now()): string | null {
  const key = signingKey();
  if (!key) return null;
  const iat = now;
  const exp = now + BACKOFFICE_SESSION_TTL_MS;
  const payload = `${iat}.${exp}`;
  return `${payload}.${sign(payload, key)}`;
}

export function verifyBackofficeToken(
  token: string | undefined | null,
  now = Date.now(),
): boolean {
  const key = signingKey();
  if (!key || !token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [iatStr, expStr, sig] = parts;
  if (!/^\d+$/.test(iatStr) || !/^\d+$/.test(expStr) || !sig) return false;
  const iat = Number(iatStr);
  const exp = Number(expStr);
  // Janela coerente: emitido no passado (tolerância de 1 min de relógio),
  // ainda válido e nunca mais longo que o TTL configurado.
  if (iat > now + 60_000) return false;
  if (exp <= now) return false;
  if (exp - iat > BACKOFFICE_SESSION_TTL_MS) return false;
  const expected = Buffer.from(sign(`${iatStr}.${expStr}`, key), "hex");
  // Buffer.from(hex) trunca entrada inválida em vez de lançar: o teste de
  // tamanho cobre isso antes da comparação em tempo constante.
  const given = Buffer.from(sig, "hex");
  if (given.length !== expected.length) return false;
  return crypto.timingSafeEqual(given, expected);
}

export async function createBackofficeSession(): Promise<void> {
  const now = Date.now();
  const value = createBackofficeToken(now);
  if (!value) return; // fail-closed: sem chave, sem sessão
  (await cookies()).set(COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/backoffice",
    expires: new Date(now + BACKOFFICE_SESSION_TTL_MS),
  });
}

export async function isBackofficeSession(): Promise<boolean> {
  if (!backofficeEnabled()) return false;
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  return verifyBackofficeToken(value);
}

// Guarda de páginas e server actions do backoffice: sem sessão válida, vai
// para o login. Route handlers que precisam responder 401 continuam usando
// isBackofficeSession() diretamente.
export async function requireBackoffice(): Promise<void> {
  if (!(await isBackofficeSession())) redirect("/backoffice/login");
}

export async function destroyBackofficeSession(): Promise<void> {
  (await cookies()).set(COOKIE_NAME, "", {
    path: "/backoffice",
    expires: new Date(0),
  });
}
