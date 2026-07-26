import crypto from "crypto";

// Alfabeto sem caracteres ambiguos (0/O, 1/I) para leitura humana.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomChars(n: number): string {
  const bytes = crypto.randomBytes(n);
  let out = "";
  for (let i = 0; i < n; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

// Protocolo no formato XXXX-XXXX-XXXX.
export function generateProtocol(): string {
  return `${randomChars(4)}-${randomChars(4)}-${randomChars(4)}`;
}

// Senha de acesso gerada pelo sistema (formato XXXX-XXXX-XXXX-XXXX).
export function generateAccessPassword(): string {
  return `${randomChars(4)}-${randomChars(4)}-${randomChars(4)}-${randomChars(4)}`;
}

export function normalizeProtocol(input: string): string {
  return input.trim().toUpperCase();
}
