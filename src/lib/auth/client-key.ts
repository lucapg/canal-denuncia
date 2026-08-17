// Identificador EFÊMERO da origem da requisição, só para rate limit dos
// fluxos da CONTRATANTE: login do painel, recuperação/redefinição/troca de
// senha, cadastro (/comecar), backoffice e consulta de CNPJ.
//
// NUNCA importar de src/app/c/** (canal do denunciante) — a promessa de
// anonimato (docs/anonimato.md) é que nada ali lê o IP; a verificação é
// `grep -rln "client-key" src/app/c` → vazio.
//
// O que é guardado: sha256(sal | ip) truncado, como chave de um Map em
// memória (src/lib/ratelimit.ts). O sal é aleatório por processo e rotaciona
// por dia, então o valor não é reversível, não se correlaciona entre dias e
// nunca vai a banco, log ou disco. Motivo: os limites eram contadores globais
// e 5 requisições/min de UMA origem trancavam a recuperação de senha, o
// cadastro e o backoffice para todo mundo (auditoria 16/08/2026, achado A4).
import crypto from "crypto";
import { headers } from "next/headers";
import {
  LIMITES,
  rateLimitBySource,
  type Limit,
  type NomeLimiteDuplo,
  type RateLimitResult,
} from "./ratelimit";

let salt: { day: string; value: string } = { day: "", value: "" };
function currentSalt(): string {
  const day = new Date().toISOString().slice(0, 10);
  if (salt.day !== day) {
    salt = { day, value: crypto.randomBytes(16).toString("hex") };
  }
  return salt.value;
}

export async function clientKey(): Promise<string> {
  const h = await headers();
  // Atrás do Cloudflare, o IP do cliente vem em cf-connecting-ip. Sem ele
  // (acesso direto à origem via Nginx Proxy Manager), o ÚLTIMO valor de
  // X-Forwarded-For é o remote_addr que o próprio NPM anexou — o cliente pode
  // prefixar o que quiser, mas não controla o último. Quem chega direto na
  // origem pode forjar cf-connecting-ip: nesse caso o teto global (que
  // continua existindo) é o limite, como era antes.
  const cf = h.get("cf-connecting-ip")?.trim();
  const xff = h.get("x-forwarded-for");
  const last = xff?.split(",").pop()?.trim();
  const ip = cf || last || h.get("x-real-ip")?.trim() || "desconhecido";
  return crypto
    .createHash("sha256")
    .update(`${currentSalt()}|${ip}`)
    .digest("hex")
    .slice(0, 24);
}

// Rate limit por origem + teto global (rateLimitBySource) já com a chave desta
// requisição. Vive aqui, e não em action-guards.ts, para que o único módulo
// que lê o IP continue sendo este — e a verificação
// `grep -rln "client-key" src/app/c` siga valendo.
//
// Forma preferida: só o NOME da tabela LIMITES (src/lib/ratelimit.ts) — os
// números moram lá. A forma antiga (nome, porOrigem, teto) continua aceita.
export async function limitarPorOrigem(
  nome: NomeLimiteDuplo,
): Promise<RateLimitResult>;
export async function limitarPorOrigem(
  acao: string,
  perSource: Limit,
  ceiling: Limit,
): Promise<RateLimitResult>;
export async function limitarPorOrigem(
  acao: string,
  perSource?: Limit,
  ceiling?: Limit,
): Promise<RateLimitResult> {
  if (!perSource || !ceiling) {
    const limite = LIMITES[acao as NomeLimiteDuplo];
    perSource = limite.porOrigem;
    ceiling = limite.teto;
  }
  return rateLimitBySource(acao, await clientKey(), perSource, ceiling);
}
