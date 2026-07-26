import argon2 from "argon2";

export function hashSecret(secret: string): Promise<string> {
  return argon2.hash(secret);
}

export async function verifySecret(hash: string, secret: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, secret);
  } catch {
    return false;
  }
}
