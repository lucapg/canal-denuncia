import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { BrandMark } from "@/components/BrandLogo";
import { Quiz } from "./Quiz";

export const metadata: Metadata = {
  title: `Minha empresa precisa de canal de denúncias? — ${BRAND.name}`,
  description:
    "Responda 3 perguntas e descubra, com base na Lei 14.457/2022 e na NR-1, se a sua empresa é obrigada a ter um canal de denúncias. Diagnóstico honesto, direto no navegador.",
};

export default function DiagnosticoPage() {
  return (
    <div className="lp">
      <nav className="lp-nav">
        <div className="lp-nav-inner">
          <Link href="/" className="brand-mark">
            <BrandMark />
          </Link>
          <div className="lp-nav-links">
            <Link href="/base-legal">Base legal</Link>
            <Link href="/#precos">Preços</Link>
            <Link className="btn btn-beacon" href="/comecar">
              Começar grátis
            </Link>
          </div>
        </div>
      </nav>

      <header className="lp-hero" style={{ paddingBottom: 40 }}>
        <div className="lp-section">
          <div style={{ maxWidth: 720 }}>
            <span className="eyebrow" style={{ color: "var(--beacon)" }}>
              Diagnóstico em 1 minuto
            </span>
            <h1 style={{ marginTop: 10 }}>
              Como sei se minha empresa{" "}
              <span className="hl">precisa</span> deste serviço?
            </h1>
            <p className="lp-lede" style={{ maxWidth: "50ch" }}>
              Responda 3 perguntas e receba uma resposta honesta, com base na
              Lei 14.457/2022, na NR-1 e na NR-5 — inclusive se a resposta for
              que a sua empresa não precisa do serviço.
            </p>
          </div>
        </div>
      </header>

      <main className="lp-section" style={{ maxWidth: 760 }}>
        <Quiz />
        <p className="muted" style={{ textAlign: "center", marginTop: 18 }}>
          Quer entender o embasamento completo?{" "}
          <Link href="/base-legal">Leia o guia da base legal</Link>.
        </p>
      </main>

      <footer className="site-footer">
        <div className="site-footer-legal">
          {BRAND.name} · {BRAND.domain}. Diagnóstico informativo — não
          substitui aconselhamento jurídico.
        </div>
      </footer>
    </div>
  );
}
