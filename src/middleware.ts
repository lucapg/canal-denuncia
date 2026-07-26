import { NextRequest, NextResponse } from "next/server";

// Contextos embutidos/sandboxed (iframes, webviews) enviam `Origin: null` em
// POSTs, e o Next 14 responde 500 ao tentar interpretar esse valor como URL.
export function middleware(req: NextRequest) {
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
