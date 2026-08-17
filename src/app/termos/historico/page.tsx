import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import {
  TERMS_HISTORY,
  CURRENT_TERMS_VERSION,
  currentTerms,
  termsAguardandoVigencia,
  termsInForce,
  termsPublishedAt,
  termsValidityRange,
  fmtDataBr,
  type TermsVersion,
} from "@/lib/termo/versoes";
import { termoHistorico } from "@/content/termos";

export const metadata: Metadata = {
  title: `Histórico de versões do Termo de Adesão — ${BRAND.name}`,
  description:
    "Todas as versões do Termo de Adesão do FarolSeguro, com data de vigência e resumo do que mudou em cada uma (cláusula 12.1).",
};

// Histórico público das versões do Termo (cláusula 12.1): a tabela nasce do
// registro único src/lib/termo/versoes.ts; o texto de cada versão anterior vem de
// src/content/termos/ (fonte canônica: docs/termos-historico/). A publicada
// aponta para /termos. Mesmo layout de /termos.
//
// Duas condições distintas, por causa do rito dos 30 dias (cláusula 12.2):
// PUBLICADA (CURRENT_TERMS_VERSION, o texto de /termos) e EM VIGOR HOJE
// (termsInForce). Durante o aviso prévio elas são versões diferentes — a
// v11 está publicada desde 17/08/2026 e só vige em 16/09/2026, enquanto a
// v10 continua em vigor. Por isso a página revalida: o "em vigor" vira sozinho.
export const revalidate = 3600;

function vigenciaLabel(t: TermsVersion): string {
  const r = termsValidityRange(t.version);
  if (!r) return "—";
  const publicada = termsPublishedAt(t);
  if (publicada !== r.start) {
    return `publicada em ${fmtDataBr(publicada)}, vigente a partir de ${fmtDataBr(r.start)}`;
  }
  if (r.end == null) return `desde ${fmtDataBr(r.start)} (vigente)`;
  if (r.end < r.start) {
    return `${fmtDataBr(r.start)} (substituída no mesmo dia)`;
  }
  if (r.end === r.start) return `${fmtDataBr(r.start)} (um dia)`;
  return `${fmtDataBr(r.start)} a ${fmtDataBr(r.end)}`;
}

export default function TermosHistoricoPage() {
  const rows = [...TERMS_HISTORY].reverse();
  const publicada = currentTerms();
  const emVigor = termsInForce();
  const aguardando = termsAguardandoVigencia(publicada);
  return (
    <div className="lp">
      <SiteNav />

      <main className="container-wide" style={{ maxWidth: 860 }}>
        <h1 style={{ marginTop: 32 }}>
          Histórico de versões do Termo de Adesão
        </h1>
        <p className="muted">
          {BRAND.name} · {BRAND.domain} · versão publicada:{" "}
          <Link href="/termos">{CURRENT_TERMS_VERSION}</Link>
          {aguardando ? (
            <>
              {" "}
              (vigente a partir de {fmtDataBr(publicada.date)}) · em vigor hoje:{" "}
              <Link href={`/termos/historico/${emVigor.version}`}>
                {emVigor.version}
              </Link>
            </>
          ) : (
            <> (em vigor)</>
          )}
        </p>

        <div className="card">
          <p style={{ marginTop: 0 }}>
            Cada versão do Termo recebe número e data de vigência (cláusula
            12.1). A tabela lista todas as versões que já vigoraram, o resumo do
            que mudou em cada uma e o texto integral. Versões anteriores à v5
            nunca chegaram a valer para nenhuma contratante e não constam.
          </p>
          {aguardando && (
            <p style={{ marginTop: 0 }}>
              Uma nova versão é{" "}
              <strong>publicada com 30 (trinta) dias de antecedência</strong> da
              sua vigência (cláusula 12.2): até lá continua valendo a versão
              anterior. Hoje, o texto publicado é a{" "}
              <Link href="/termos">{publicada.version}</Link> (vigente a partir
              de {fmtDataBr(publicada.date)}) e a versão{" "}
              <strong>em vigor</strong> é a{" "}
              <Link href={`/termos/historico/${emVigor.version}`}>
                {emVigor.version}
              </Link>
              .
            </p>
          )}
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Versão</th>
                  <th>Vigência</th>
                  <th>O que mudou</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => {
                  const atual = t.version === CURRENT_TERMS_VERSION;
                  const vigente = t.version === emVigor.version;
                  const temTexto = atual || termoHistorico(t.version) != null;
                  return (
                    <tr key={t.version}>
                      <td>
                        <strong>{t.version}</strong>
                        {vigente && (
                          <>
                            {" "}
                            <span className="choice-badge">em vigor</span>
                          </>
                        )}
                        {atual && !vigente && (
                          <>
                            {" "}
                            <span className="choice-badge">publicada</span>
                          </>
                        )}
                      </td>
                      <td
                        style={{
                          whiteSpace: atual && !vigente ? "normal" : "nowrap",
                          minWidth: atual && !vigente ? 200 : undefined,
                        }}
                      >
                        {vigenciaLabel(t)}
                      </td>
                      <td>
                        {t.summary}
                        {t.nota && (
                          <>
                            {" "}
                            <em className="muted">{t.nota}</em>
                          </>
                        )}
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        {temTexto ? (
                          <Link
                            href={
                              atual
                                ? "/termos"
                                : `/termos/historico/${t.version}`
                            }
                          >
                            ler
                          </Link>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ marginBottom: 0 }}>
            A versão aceita por cada empresa, com data e hora, fica registrada
            na trilha de auditoria da conta e aparece no painel (cláusula 12.6).
          </p>
        </div>

        <p className="muted" style={{ margin: "24px 0 48px" }}>
          Voltar para o <Link href="/termos">Termo de Adesão vigente</Link> ou
          para <Link href="/">a página inicial</Link>.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
