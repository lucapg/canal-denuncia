// Tokens de portador (sessão, redefinição de senha, convite, confirmação de
// cadastro): o valor CRU vai só para o cookie/e-mail; no banco fica o SHA-256.
// Uma cópia do SQLite (backup, leitura lateral do host) deixa de valer como
// sessão ativa ou link de reset pendente (auditoria 16/08/2026, achado A3).
// 256 bits aleatórios não precisam de sal: o hash é só para tornar a coluna
// inútil sem o valor original; a busca continua por índice único.
import crypto from "crypto";

export function newToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function tokenKey(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}
