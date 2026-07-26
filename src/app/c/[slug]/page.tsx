import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { BRAND } from "@/lib/brand";
import { accentStyle } from "@/lib/color";
import { BrandGlyph } from "@/components/BrandLogo";
import { ReportForm } from "./ReportForm";

export default async function ChannelPage(
  props: {
    params: Promise<{ slug: string }>;
  }
) {
  const params = await props.params;
  // O slug público identifica o CANAL (unidade); a empresa vem por relação.
  // Empresas antigas têm um canal "Principal" com o mesmo slug de antes.
  const channel = await prisma.channel.findUnique({
    where: { slug: params.slug },
    include: {
      company: { include: { _count: { select: { channels: true } } } },
    },
  });
  if (!channel) notFound();

  const company = channel.company;
  // Só exibimos o nome da unidade quando a empresa tem mais de uma — com um
  // canal único, "Principal" seria ruído para o denunciante.
  const displayName =
    company._count.channels > 1
      ? `${company.name} — ${channel.name}`
      : company.name;

  return (
    // A cor de destaque da empresa (quando definida) sobrescreve as variáveis
    // CSS do tema para toda a página — botões e foco herdam automaticamente.
    <div style={accentStyle(company.accentColor)}>
      <header className="channel-hero">
        <div className="channel-hero-inner">
          <span className="channel-eyebrow">
            <BrandGlyph size={15} />
            Canal seguro · {BRAND.name}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {company.logoMime && company.logoData && (
              // Logo em data: URI (permitido pela CSP). Fundo branco para
              // logos escuros não sumirem no hero escuro.
              // eslint-disable-next-line @next/next/no-img-element
              (<img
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
              />)
            )}
            <h1>Canal de Denúncias — {displayName}</h1>
          </div>
          <p>
            Um espaço seguro e sigiloso para relatar condutas inadequadas. Você pode
            permanecer anônimo do começo ao fim.
          </p>
        </div>
      </header>
      <main className="container">
        <div className="privacy-seal">
          <div className="seal-head">
            <svg
              className="seal-shield"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            O que a gente <strong style={{ marginLeft: 4 }}>não</strong>&nbsp;coleta
          </div>
          <ul>
            <li>
              <span className="no">✕</span> Seu endereço IP
            </li>
            <li>
              <span className="no">✕</span> Seu navegador ou dispositivo
            </li>
            <li>
              <span className="no">✕</span> Sua localização
            </li>
            <li>
              <span className="no">✕</span> Sua identidade — a menos que você escolha se
              identificar
            </li>
          </ul>
          <p className="seal-foot">
            O anonimato aqui não é só uma promessa: esses dados simplesmente não são
            registrados.
          </p>
        </div>

        <p style={{ margin: "0 0 16px" }}>
          <Link href={`/c/${channel.slug}/acompanhar`}>
            Já tenho um protocolo — acompanhar denúncia →
          </Link>
        </p>

        <ReportForm slug={channel.slug} />
      </main>
    </div>
  );
}
