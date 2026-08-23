import type { Metadata } from "next";

// Fora dos buscadores, como a página de relato — ver o comentário em ../page.tsx.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { BRAND } from "@/lib/brand";
import { BrandGlyph } from "@/components/BrandLogo";
import { turnstileSiteKey } from "@/lib/auth/turnstile";
import { TrackClient } from "./TrackClient";

export default async function AcompanharPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const params = await props.params;
  // Resolução pelo canal (unidade), como na página principal do canal.
  const channel = await prisma.channel.findUnique({
    where: { slug: params.slug },
    include: {
      company: { include: { _count: { select: { channels: true } } } },
    },
  });
  if (!channel) notFound();

  const company = channel.company;
  const displayName =
    company._count.channels > 1
      ? `${company.name} — ${channel.name}`
      : company.name;

  return (
    <div>
      <header className="channel-hero">
        <div className="channel-hero-inner">
          <Link href={`/c/${channel.slug}`} className="backlink">
            ← Voltar ao canal
          </Link>
          <span className="channel-eyebrow" style={{ marginTop: 12 }}>
            <BrandGlyph size={15} />
            Canal seguro · {BRAND.name}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {company.logoMime && company.logoData && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`data:${company.logoMime};base64,${company.logoData}`}
                alt={`Logo de ${company.name}`}
                style={{
                  height: 46,
                  width: "auto",
                  maxWidth: 160,
                  objectFit: "contain",
                  background: "#fff",
                  borderRadius: 8,
                  padding: 5,
                  marginTop: 14,
                }}
              />
            )}
            <h1>Acompanhar denúncia — {displayName}</h1>
          </div>
          <p>Use o protocolo e a senha que você recebeu ao enviar o relato.</p>
        </div>
      </header>
      <main className="container">
        <TrackClient
          slug={channel.slug}
          turnstileSiteKey={turnstileSiteKey()}
        />
      </main>
    </div>
  );
}
