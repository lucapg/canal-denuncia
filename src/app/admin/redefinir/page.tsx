import type { Metadata } from "next";
import { tokenKey } from "@/lib/token";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { BRAND } from "@/lib/brand";
import { BrandMark } from "@/components/BrandLogo";
import { RedefinirForm } from "./RedefinirForm";

export const metadata: Metadata = {
  title: `Definir nova senha — ${BRAND.name}`,
  robots: { index: false, follow: false },
};

// Roda em GET: valida o token só para decidir se mostra o formulário ou uma
// mensagem amigável. A redefinição em si acontece na server action (POST).
export default async function RedefinirPage(
  props: {
    searchParams: Promise<{ token?: string | string[] }>;
  }
) {
  const searchParams = await props.searchParams;
  const raw = searchParams.token;
  const token = Array.isArray(raw) ? raw[0] : raw;

  let valid = false;
  if (token) {
    const reset = await prisma.passwordResetToken.findUnique({
      where: { token: tokenKey(token) },
    });
    valid = Boolean(
      reset && !reset.usedAt && reset.expiresAt > new Date(),
    );
  }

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
        <h1 style={{ marginTop: 16 }}>Nova senha</h1>
        <p className="muted">Defina uma nova senha para o painel.</p>
      </header>

      {valid && token ? (
        <RedefinirForm token={token} />
      ) : (
        <div className="card">
          <h2>Link inválido ou expirado</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Este link de redefinição não é válido — ele pode ter expirado (vale
            1 hora) ou já ter sido usado. Solicite um novo para continuar.
          </p>
          <p className="stack" style={{ marginTop: 16 }}>
            <Link className="btn btn-beacon" href="/admin/recuperar">
              Solicitar novo link
            </Link>
          </p>
        </div>
      )}
    </main>
  );
}
