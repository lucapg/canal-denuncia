import { NextRequest, NextResponse } from "next/server";

// Limite de corpo por rota. O bodySizeLimit das server actions (next.config.js)
// é GLOBAL — 30 MB por causa dos anexos do relato — e o Next bufferiza o
// corpo em memória ANTES de qualquer action/rate limit rodar. Para não deixar
// 30 MB entrarem por qualquer formulário (login, cadastro, backoffice...),
// cortamos aqui pelo Content-Length, antes do parse: só o canal do
// denunciante (/c/…), que recebe os anexos, mantém o teto do Next.
export const CORPO_MAX_PADRAO_BYTES = 2 * 1024 * 1024; // 2 MB
const METODOS_COM_CORPO = new Set(["POST", "PUT", "PATCH"]);

// Função pura de decisão (testável sem NextRequest): true = responder 413.
// contentLength: valor do header (string) ou null se ausente — sem header não
// há como decidir aqui; o Next aplica seu próprio limite depois.
export function deveRejeitarPorTamanho(
  method: string,
  pathname: string,
  contentLength: string | number | null,
  limite = CORPO_MAX_PADRAO_BYTES,
): boolean {
  if (!METODOS_COM_CORPO.has(method.toUpperCase())) return false;
  if (pathname === "/c" || pathname.startsWith("/c/")) return false;
  if (contentLength === null || contentLength === "") return false;
  const n = typeof contentLength === "number" ? contentLength : Number(contentLength);
  if (!Number.isFinite(n)) return false;
  return n > limite;
}

// /backoffice é a área do dono e não deve existir para o público: a partir de
// 16/08 ela só responde fora do domínio público — na prática, pela porta
// interna 127.0.0.1:3300 (compose) exposta à tailnet via `tailscale serve`
// (https://droops.tail33cab9.ts.net:8443) ou por túnel SSH. O único caminho
// que chega aqui com o Host público é o proxy (NPM/Cloudflare), então
// bloquear esses Hosts fecha a porta da internet sem depender de IP — que,
// atrás do Cloudflare, é sempre o do visitante, nunca o da tailnet.
// (auditoria 16/08, pendência M4/61-3.)
const HOSTS_PUBLICOS = new Set(["farolseguro.com.br", "www.farolseguro.com.br"]);

export function backofficeBloqueadoPorHost(
  pathname: string,
  host: string | null,
): boolean {
  if (pathname !== "/backoffice" && !pathname.startsWith("/backoffice/")) {
    return false;
  }
  const h = (host ?? "").split(":")[0].toLowerCase();
  return HOSTS_PUBLICOS.has(h);
}

export function middleware(req: NextRequest) {
  if (
    backofficeBloqueadoPorHost(
      req.nextUrl.pathname,
      req.headers.get("x-forwarded-host") ?? req.headers.get("host"),
    )
  ) {
    // 404 (não 403): não confirma ao público que a área existe.
    return new NextResponse("Não encontrado", { status: 404 });
  }

  if (
    deveRejeitarPorTamanho(
      req.method,
      req.nextUrl.pathname,
      req.headers.get("content-length"),
    )
  ) {
    return new NextResponse("Requisição grande demais (limite de 2 MB).", {
      status: 413,
    });
  }

  // Contextos embutidos/sandboxed (iframes, webviews) enviam `Origin: null` em
  // POSTs, e o Next 14 responde 500 ao tentar interpretar esse valor como URL.
  if (req.method === "POST" && req.headers.get("origin") === "null") {
    if (process.env.NODE_ENV !== "production") {
      const headers = new Headers(req.headers);
      headers.set("origin", req.nextUrl.origin);
      return NextResponse.next({ request: { headers } });
    }
    return new NextResponse("Origem da requisição inválida.", { status: 403 });
  }
  return NextResponse.next();
}
