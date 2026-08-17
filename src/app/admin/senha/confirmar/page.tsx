import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { BrandMark } from "@/components/BrandLogo";
import { ConfirmarForm } from "./ConfirmarForm";

export const metadata: Metadata = {
  title: `Confirmar troca de senha — ${BRAND.name}`,
  robots: { index: false, follow: false },
};

// Página pública aberta pelo link do e-mail. O GET NÃO aplica nada nem
// consulta o token (scanners de e-mail abrem links): só mostra o botão. A
// troca acontece na server action (POST), que valida o token e responde
// "inválido ou expirado" quando for o caso. Sem token na URL, já mostra a
// mensagem de link inválido.
export default async function ConfirmarSenhaPage(props: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const searchParams = await props.searchParams;
  const raw = searchParams.token;
  const token = Array.isArray(raw) ? raw[0] : raw;

  return (
    <main className="container" style={{ maxWidth: 460 }}>
      <header style={{ textAlign: "center", margin: "8px 0 22px" }}>
        <Link
          href="/"
          className="brand-mark"
          style={{ fontSize: "1.35rem", justifyContent: "center" }}
        >
          <BrandMark glyphSize={22} />
        </Link>
        <h1 style={{ marginTop: 16 }}>Confirmar troca de senha</h1>
        <p className="muted">Último passo para a nova senha valer.</p>
      </header>

      {token ? (
        <ConfirmarForm token={token} />
      ) : (
        <div className="card">
          <h2>Link inválido ou expirado</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Link inválido ou expirado. Peça a troca de novo pelo painel.
          </p>
          <p className="stack" style={{ marginTop: 16 }}>
            <Link className="btn btn-beacon" href="/admin/senha">
              Ir para o painel
            </Link>
          </p>
        </div>
      )}
    </main>
  );
}
