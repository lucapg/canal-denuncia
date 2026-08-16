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

export function middleware(req: NextRequest) {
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
