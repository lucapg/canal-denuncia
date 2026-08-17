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
  termsInForce,
  termsValidityRange,
  fmtDataBr,
} from "@/lib/termo/versoes";
import { termoHistorico } from "@/content/termos";
import { Notice } from "@/components/Notice";

// Texto integral de uma versão ANTERIOR do Termo (v5..v10), com a faixa no
// topo dizendo o período em que vigorou e apontando para a publicada. Rotas
// estáticas: só as versões do registro que têm texto em src/content/termos/;
// qualquer outra é 404 (a publicada mora em /termos).
//
// Durante o aviso prévio de 30 dias (cláusula 12.2) uma destas versões ainda
// está EM VIGOR — a publicada em /termos só passa a valer na data de
// vigência. A faixa diz qual é o caso; por isso a página revalida.
export const revalidate = 3600;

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
    description: `Texto integral da versão ${versao} do Termo de Adesão do FarolSeguro. A versão publicada está em /termos.`,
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

export default async function TermoVersaoPage(props: {
  params: Promise<Params>;
}) {
  const { versao } = await props.params;
  const meta = termsByVersion(versao);
  const texto =
    versao === CURRENT_TERMS_VERSION ? null : termoHistorico(versao);
  if (!meta || !texto) notFound();

  const idx = TERMS_HISTORY.findIndex((t) => t.version === versao);
  const proxima = TERMS_HISTORY[idx + 1]?.version ?? null;
  // Aviso prévio de 30 dias (cláusula 12.2): esta versão pode ser a que ainda
  // está EM VIGOR, mesmo já havendo texto publicado mais novo em /termos.
  const emVigor = termsInForce().version === versao;

  return (
    <div className="lp">
      <SiteNav />

      <main className="container-wide" style={{ maxWidth: 860 }}>
        <h1 style={{ marginTop: 32 }}>Termo de Adesão — {BRAND.name}</h1>
        <p className="muted">
          Versão {versao} ({emVigor ? "em vigor" : "anterior"}) · {BRAND.name} ·{" "}
          {BRAND.domain}
        </p>

        <Notice tipo={emVigor ? "info" : "warn"} role="note">
          <strong>
            Versão {versao} — {faixaVigencia(versao, proxima)}.
          </strong>{" "}
          {emVigor ? (
            <>
              Esta é a versão <strong>em vigor hoje</strong>. Já está publicada
              a versão {CURRENT_TERMS_VERSION}, em{" "}
              <Link href="/termos">{BRAND.domain}/termos</Link>, que passa a
              valer no fim deste período (aviso prévio de 30 dias, cláusula
              12.2) — veja o{" "}
              <Link href="/termos/historico">histórico de versões</Link>.
            </>
          ) : (
            <>
              Esta não é a versão atual — veja{" "}
              <Link href="/termos">{BRAND.domain}/termos</Link> (versão{" "}
              {CURRENT_TERMS_VERSION}) e o{" "}
              <Link href="/termos/historico">histórico de versões</Link>.
            </>
          )}
          {meta.summary && <> O que esta versão trouxe: {meta.summary}</>}
          {meta.nota && <> {meta.nota}</>}
        </Notice>

        <div className="card">
          <MarkdownMinimo source={texto} />
        </div>

        <p className="muted" style={{ margin: "24px 0 48px" }}>
          Voltar para o{" "}
          <Link href="/termos/historico">histórico de versões</Link> ou para o{" "}
          <Link href="/termos">Termo de Adesão vigente</Link>.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
