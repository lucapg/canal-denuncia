// URL pública do app — a ÚNICA fonte para links que saem por e-mail
// (redefinição de senha, convite, confirmação de cadastro) e para QR/cartaz.
//
// Por que não derivar do host da requisição: o Nginx Proxy Manager repassa o
// X-Forwarded-Host que o CLIENTE enviar, e o Next aceita a server action
// quando Origin e X-Forwarded-Host batem. Um atacante pediria a redefinição de
// senha da vítima com X-Forwarded-Host apontando para o domínio dele — e-mail
// legítimo, link envenenado, token capturado (auditoria 16/08/2026, achado A1).
//
// Ordem: APP_PUBLIC_URL (env, opcional) → em produção o domínio da marca
// (fixo) → só em desenvolvimento o host da requisição (localhost:3000).
import { headers } from "next/headers";
import { BRAND } from "./brand";

export async function publicBaseUrl(): Promise<string> {
  const fromEnv = process.env.APP_PUBLIC_URL?.trim().replace(/\/+$/, "");
  if (fromEnv) return fromEnv;
  if (process.env.NODE_ENV === "production") return `https://${BRAND.domain}`;
  // Desenvolvimento: sem proxy na frente, o Host da requisição é confiável e
  // permite testar em portas/IPs alternativos.
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  return `http://${host}`;
}
