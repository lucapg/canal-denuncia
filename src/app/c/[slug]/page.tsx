import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";

import { prisma } from "@/lib/db";
import { BRAND } from "@/lib/brand";
import { BrandGlyph } from "@/components/BrandLogo";
import { turnstileSiteKey } from "@/lib/auth/turnstile";
import { ReportForm } from "./ReportForm";

// O canal do denunciante fica fora dos buscadores (achado do check de
// segurança de 22/08/2026, autorizado pelo Lucas em 23/08): indexar a página
// publicaria o slug — que carrega sufixo aleatório justamente para que só
// chegue quem recebeu o endereço pela empresa (docs/onboarding.md, "Por que
// o link não é óbvio") — e associaria a empresa ao produto na busca. Mesmo
// padrão de src/app/verificar/**. Import só de tipo: nada entra no fecho que
// test/anonimato-fonte.test.ts vigia. E NÃO bloquear /c/ num robots.txt:
// o robô precisa conseguir ler a página para ver o noindex — com Disallow
// ele para de rastrear e pode manter a URL indexada por links externos
// (noindex+disallow é o erro clássico).
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function ChannelPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const params = await props.params;
  // O slug público identifica o CANAL (unidade); a empresa vem por relação.
  // Empresas antigas têm um canal "Principal" com o mesmo slug de antes.
  // As unidades da empresa vêm juntas, da mais antiga (a matriz/principal)
  // para a mais nova: com mais de uma, o formulário deixa o denunciante
  // indicar em qual delas o fato aconteceu.
  const channel = await prisma.channel.findUnique({
    where: { slug: params.slug },
    include: {
      company: {
        include: {
          channels: {
            select: { id: true, name: true, slug: true },
            orderBy: { createdAt: "asc" },
          },
        },
      },
    },
  });
  if (!channel) notFound();

  const company = channel.company;
  const unidades = company.channels;
  // A lista só vai ao formulário quando há escolha a fazer — com uma unidade
  // única, nada muda para o denunciante.
  const unidadesDoRelato =
    unidades.length > 1
      ? unidades.map((u) => ({ id: u.id, name: u.name }))
      : undefined;
  // Só exibimos o nome da unidade quando a empresa tem mais de uma — com um
  // canal único, "Principal" seria ruído para o denunciante.
  const displayName =
    unidades.length > 1 ? `${company.name} — ${channel.name}` : company.name;

  return (
    <div>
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
            <h1>Canal de Denúncias — {displayName}</h1>
          </div>
          <p>
            Um espaço seguro e sigiloso para relatar condutas inadequadas. Você
            pode permanecer anônimo do começo ao fim.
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
            O que a gente <strong style={{ marginLeft: 4 }}>não</strong>
            &nbsp;coleta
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
              <span className="no">✕</span> Sua identidade — a menos que você
              escolha se identificar
            </li>
          </ul>
          <p className="seal-foot">
            O anonimato aqui não é só uma promessa: esses dados simplesmente não
            são registrados.
          </p>
        </div>

        <p style={{ margin: "0 0 16px" }}>
          <Link href={`/c/${channel.slug}/acompanhar`}>
            Já tenho um protocolo — acompanhar denúncia →
          </Link>
        </p>

        {/* Orientação pré-relato: melhora a qualidade do relato e registra as
            regras de boa-fé, sem adicionar fricção de campos. */}
        <div className="card" style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: "1.05rem" }}>Antes de começar</h2>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            <li>Você pode relatar de forma 100% anônima.</li>
            <li>
              Ao enviar, você recebe um <strong>protocolo e uma senha</strong>,
              mostrados uma única vez — guarde-os. Sem eles não é possível
              acompanhar o caso, e não conseguimos recuperá-los.
            </li>
            <li>
              Relate com verdade e boa-fé. Quanto mais detalhes (datas, locais,
              testemunhas, evidências), melhor a apuração. Relatos de má-fé
              podem ser encerrados sem resposta conclusiva.
            </li>
            <li className="muted">
              Este canal é para condutas inadequadas — reclamações sobre
              produtos ou serviços devem ir aos canais de atendimento da
              empresa.
            </li>
          </ul>
        </div>

        <ReportForm
          slug={channel.slug}
          turnstileSiteKey={turnstileSiteKey()}
          unidades={unidadesDoRelato}
          unidadeAtualId={unidadesDoRelato ? channel.id : undefined}
        />

        {/* Link discreto do processo de reivindicação: é por aqui que a
            empresa VERDADEIRA descobre como agir se este canal tiver sido
            criado em nome dela sem autorização. Discreto de propósito — não
            pode assustar o denunciante. */}
        <p
          className="muted"
          style={{ fontSize: "0.8rem", margin: "24px 0 8px" }}
        >
          Representa legalmente esta empresa e não reconhece este canal?{" "}
          <Link href="/reivindicar">Saiba como reivindicar a conta</Link>.
        </p>
      </main>
    </div>
  );
}
