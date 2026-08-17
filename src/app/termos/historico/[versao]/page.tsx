import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import { MarkdownMinimo } from "@/components/MarkdownMinimo";
import {
  TERMS_HISTORY,
  CURRENT_TERMS_VERSION,
  termsByVersion,
  termsValidityRange,
  fmtDataBr,
} from "@/lib/terms";
import { termoHistorico } from "@/content/termos";

// Texto integral de uma versão ANTERIOR do Termo (v5..v9), com a faixa no
// topo dizendo o período em que vigorou e apontando para a vigente. Rotas
// estáticas: só as versões do registro que têm texto em src/content/termos/;
// qualquer outra é 404 (a vigente mora em /termos).

function versoesComTexto(): string[] {
  return TERMS_HISTORY.map((t) => t.version).filter(
    (v) => v !== CURRENT_TERMS_VERSION && termoHistorico(v) != null,
  );
}

export function generateStaticParams() {
  return versoesComTexto().map((versao) => ({ versao }));
}

export const dynamicParams = false;

type Params = { versao: string };

export async function generateMetadata(props: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { versao } = await props.params;
  return {
    title: `Termo de Adesão ${versao} (versão anterior) — ${BRAND.name}`,
    description: `Texto integral da versão ${versao} do Termo de Adesão do FarolSeguro, já substituída. A versão vigente está em /termos.`,
    robots: { index: false, follow: true },
  };
}

function faixaVigencia(versao: string, proxima: string | null): string {
  const r = termsValidityRange(versao);
  if (!r) return "";
  if (r.end == null) return `vigente desde ${fmtDataBr(r.start)}`;
  if (r.end < r.start) {
    return `vigente em ${fmtDataBr(r.start)}, substituída no mesmo dia pela ${proxima ?? "versão seguinte"}`;
  }
  return `vigente de ${fmtDataBr(r.start)} a ${fmtDataBr(r.end)}`;
}

export default async function TermoVersaoPage(props: { params: Promise<Params> }) {
  const { versao } = await props.params;
  const meta = termsByVersion(versao);
  const texto = versao === CURRENT_TERMS_VERSION ? null : termoHistorico(versao);
  if (!meta || !texto) notFound();

  const idx = TERMS_HISTORY.findIndex((t) => t.version === versao);
  const proxima = TERMS_HISTORY[idx + 1]?.version ?? null;

  return (
    <div className="lp">
      <SiteNav />

      <main className="container-wide" style={{ maxWidth: 860 }}>
        <h1 style={{ marginTop: 32 }}>Termo de Adesão — {BRAND.name}</h1>
        <p className="muted">
          Versão {versao} (anterior) · {BRAND.name} · {BRAND.domain}
        </p>

        <div className="notice notice-warn" role="note">
          <strong>
            Versão {versao} — {faixaVigencia(versao, proxima)}.
          </strong>{" "}
          Esta não é a versão atual — veja{" "}
          <Link href="/termos">{BRAND.domain}/termos</Link> (versão{" "}
          {CURRENT_TERMS_VERSION}) e o{" "}
          <Link href="/termos/historico">histórico de versões</Link>.
          {meta.summary && (
            <>
              {" "}
              O que esta versão trouxe: {meta.summary}
            </>
          )}
        </div>

        <div className="card">
          <MarkdownMinimo source={texto} />
        </div>

        <p className="muted" style={{ margin: "24px 0 48px" }}>
          Voltar para o <Link href="/termos/historico">histórico de versões</Link>{" "}
          ou para o <Link href="/termos">Termo de Adesão vigente</Link>.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
