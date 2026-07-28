import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { BrandMark } from "@/components/BrandLogo";
import { SiteFooter } from "@/components/SiteFooter";
import { POSTS, getPost } from "../posts";

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const post = getPost(slug);
  if (!post) return {};
  return {
    title: `${post.title} — ${BRAND.name}`,
    description: post.description,
  };
}

function fmtDate(iso: string): string {
  return new Date(`${iso}T12:00:00-03:00`).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default async function BlogPostPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const post = getPost(slug);
  if (!post) notFound();

  return (
    <div className="lp">
      <nav className="lp-nav">
        <div className="lp-nav-inner">
          <Link href="/" className="brand-mark">
            <BrandMark />
          </Link>
          <div className="lp-nav-links">
            <Link href="/blog">← Todos os artigos</Link>
            <Link className="btn btn-beacon" href="/comecar">
              Começar grátis
            </Link>
          </div>
        </div>
      </nav>

      <main className="lp-section blog-article">
        <p className="blog-card-date" style={{ marginTop: 24 }}>
          {fmtDate(post.date)}
        </p>
        <h1>{post.title}</h1>
        <p className="blog-card-tags" style={{ marginBottom: 28 }}>
          {post.tags.map((t) => (
            <span key={t} className="blog-tag">
              {t}
            </span>
          ))}
        </p>
        {post.blocks.map((b, i) => {
          if (b.type === "h2") return <h2 key={i}>{b.text}</h2>;
          if (b.type === "ul")
            return (
              <ul key={i}>
                {b.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            );
          return <p key={i}>{b.text}</p>;
        })}

        <div className="card" style={{ marginTop: 32 }}>
          <h2 style={{ marginTop: 0, fontSize: "1.1rem" }}>
            Coloque seu canal em conformidade hoje
          </h2>
          <p className="muted">
            R$ 147/mês para empresas com até 2000 colaboradores, 7 dias grátis,
            sem cartão. Não sabe se é obrigado?{" "}
            <Link href="/diagnostico">Faça o teste de 1 minuto</Link>.
          </p>
          <Link className="btn btn-beacon" href="/comecar">
            Começar grátis
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
