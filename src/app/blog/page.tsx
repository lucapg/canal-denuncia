import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { BrandMark } from "@/components/BrandLogo";
import { SiteFooter } from "@/components/SiteFooter";
import { POSTS } from "./posts";

export const metadata: Metadata = {
  title: `Blog — ${BRAND.name}`,
  description:
    "Conformidade sem juridiquês: NR-1, Lei 14.457/2022, anonimato e boas práticas de canal de denúncias para empresas de qualquer porte.",
};

function fmtDate(iso: string): string {
  return new Date(`${iso}T12:00:00-03:00`).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default function BlogPage() {
  const posts = [...POSTS].sort((a, b) => (a.date < b.date ? 1 : -1));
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
          <span className="eyebrow" style={{ color: "var(--beacon)" }}>
            Blog
          </span>
          <h1 style={{ marginTop: 10 }}>
            Conformidade sem <span className="hl">juridiquês</span>
          </h1>
          <p className="lp-lede" style={{ maxWidth: "52ch" }}>
            NR-1, Lei 14.457/2022, anonimato e boas práticas de canal de
            denúncias — direto ao ponto, com as fontes para conferir.
          </p>
        </div>
      </header>

      <main className="lp-section">
        <div className="blog-grid">
          {posts.map((p) => (
            <Link key={p.slug} href={`/blog/${p.slug}`} className="blog-card">
              <span className="blog-card-date">{fmtDate(p.date)}</span>
              <h2>{p.title}</h2>
              <p>{p.description}</p>
              <span className="blog-card-tags">
                {p.tags.map((t) => (
                  <span key={t} className="blog-tag">
                    {t}
                  </span>
                ))}
              </span>
            </Link>
          ))}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
