import crypto from "crypto";
import argon2 from "argon2";

export function hashSecret(secret: string): Promise<string> {
  return argon2.hash(secret);
}

export async function verifySecret(
  hash: string,
  secret: string,
): Promise<boolean> {
  try {
    return await argon2.verify(hash, secret);
  } catch {
    return false;
  }
}

// Verificação "de mentira", com o MESMO custo de uma verificação real: usada
// no login quando o e-mail NÃO existe, para que a resposta demore o mesmo
// que uma senha errada de conta existente (sem isso, o tempo de resposta
// revelava se o e-mail está cadastrado — auditoria 16/08/2026, achado M10).
// O hash é gerado uma vez por processo, com os mesmos parâmetros de
// hashSecret, a partir de um segredo aleatório que ninguém conhece.
let dummyHash: Promise<string> | null = null;

export async function verifySecretDummy(secret: string): Promise<void> {
  dummyHash ??= hashSecret(crypto.randomBytes(32).toString("hex"));
  await verifySecret(await dummyHash, secret);
}
