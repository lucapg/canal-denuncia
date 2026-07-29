import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { STARTING_MONTHLY_PRICE } from "@/lib/plans";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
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
      <SiteNav />

      <main className="lp-section blog-article">
        {/* Volta para a lista — antes ficava no nav; movido para o conteúdo
            para o cabeçalho ficar padrão em todo o site. */}
        <p style={{ marginTop: 24, marginBottom: 0 }}>
          <Link href="/blog">← Todos os artigos</Link>
        </p>
        <p className="blog-card-date" style={{ marginTop: 16 }}>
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
            A partir de R$ {STARTING_MONTHLY_PRICE}/mês, conforme o número de
            colaboradores, 30 dias grátis, sem cartão. Não sabe se é obrigado?{" "}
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
