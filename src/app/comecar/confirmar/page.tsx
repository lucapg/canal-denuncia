import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { BRAND } from "@/lib/brand";
import { BrandMark } from "@/components/BrandLogo";
import { ConfirmPanel } from "./ConfirmPanel";

export const metadata: Metadata = {
  title: `Confirmar cadastro — ${BRAND.name}`,
  robots: { index: false, follow: false },
};

// Página de confirmação do double opt-in. Roda em GET: apenas VALIDA o token e,
// se estiver ok, mostra o botão que dispara a server action de provisionamento.
// Nunca provisiona no GET (evita ativação acidental por prefetch).
export default async function ConfirmarPage(
  props: {
    searchParams: Promise<{ token?: string | string[] }>;
  }
) {
  const searchParams = await props.searchParams;
  const raw = searchParams.token;
  const token = Array.isArray(raw) ? raw[0] : raw;

  let content: React.ReactNode;

  if (!token) {
    content = (
      <InvalidNotice
        title="Link de confirmação ausente"
        message="Não encontramos um token de confirmação neste link. Refaça o cadastro para receber um novo link de ativação."
      />
    );
  } else {
    const pending = await prisma.pendingSignup.findUnique({ where: { token } });
    const now = new Date();

    if (!pending || pending.consumedAt || pending.expiresAt <= now) {
      // Não distinguimos "não existe" de "expirado/usado" na cópia — mensagem
      // amigável e única, com caminho para refazer.
      content = (
        <InvalidNotice
          title="Link inválido ou expirado"
          message="Este link de confirmação não é mais válido — ele pode ter expirado (vale 24h) ou já ter sido usado. Refaça o cadastro para receber um novo."
        />
      );
    } else {
      content = (
        <ConfirmPanel token={token} companyName={pending.companyName} />
      );
    }
  }

  return (
    <div className="lp">
      <nav className="lp-nav">
        <div className="lp-nav-inner">
          <Link href="/" className="brand-mark">
            <BrandMark />
          </Link>
          <div className="lp-nav-links">
            <Link href="/">← Voltar ao site</Link>
          </div>
        </div>
      </nav>

      <main className="container-wide" style={{ maxWidth: 720 }}>
        <div style={{ margin: "32px 0 8px" }}>
          <span className="eyebrow">Confirmação de cadastro</span>
          <h1 style={{ marginTop: 8 }}>Ative seu canal de denúncias</h1>
        </div>
        {content}
        <p style={{ margin: "20px 0 48px" }} />
      </main>
    </div>
  );
}

function InvalidNotice({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div className="card">
      <h2>{title}</h2>
      <p className="muted" style={{ marginTop: 0 }}>
        {message}
      </p>
      <p className="stack" style={{ marginTop: 16 }}>
        <Link className="btn btn-beacon" href="/comecar">
          Refazer cadastro
        </Link>
      </p>
    </div>
  );
}
