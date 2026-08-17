import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import {
  TERMS_HISTORY,
  CURRENT_TERMS_VERSION,
  termsValidityRange,
  fmtDataBr,
} from "@/lib/termo/versoes";
import { termoHistorico } from "@/content/termos";

export const metadata: Metadata = {
  title: `Histórico de versões do Termo de Adesão — ${BRAND.name}`,
  description:
    "Todas as versões do Termo de Adesão do FarolSeguro, com data de vigência e resumo do que mudou em cada uma (cláusula 12.1).",
};

// Histórico público das versões do Termo (cláusula 12.1): a tabela nasce do
// registro único src/lib/termo/versoes.ts; o texto de cada versão anterior vem de
// src/content/termos/ (fonte canônica: docs/termos-historico/). A vigente
// aponta para /termos. Mesmo layout de /termos.

function vigenciaLabel(version: string): string {
  const r = termsValidityRange(version);
  if (!r) return "—";
  if (r.end == null) return `desde ${fmtDataBr(r.start)} (vigente)`;
  if (r.end < r.start) {
    return `${fmtDataBr(r.start)} (substituída no mesmo dia)`;
  }
  if (r.end === r.start) return `${fmtDataBr(r.start)} (um dia)`;
  return `${fmtDataBr(r.start)} a ${fmtDataBr(r.end)}`;
}

export default function TermosHistoricoPage() {
  const rows = [...TERMS_HISTORY].reverse();
  return (
    <div className="lp">
      <SiteNav />

      <main className="container-wide" style={{ maxWidth: 860 }}>
        <h1 style={{ marginTop: 32 }}>
          Histórico de versões do Termo de Adesão
        </h1>
        <p className="muted">
          {BRAND.name} · {BRAND.domain} · versão vigente:{" "}
          <Link href="/termos">{CURRENT_TERMS_VERSION}</Link>
        </p>

        <div className="card">
          <p style={{ marginTop: 0 }}>
            Cada versão do Termo recebe número e data de vigência (cláusula
            12.1). A tabela lista todas as versões que já vigoraram, o resumo do
            que mudou em cada uma e o texto integral. Versões anteriores à v5
            nunca chegaram a valer para nenhuma contratante e não constam.
          </p>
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
                  const vigente = t.version === CURRENT_TERMS_VERSION;
                  const temTexto = vigente || termoHistorico(t.version) != null;
                  return (
                    <tr key={t.version}>
                      <td>
                        <strong>{t.version}</strong>
                        {vigente && (
                          <>
                            {" "}
                            <span className="choice-badge">vigente</span>
                          </>
                        )}
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        {vigenciaLabel(t.version)}
                      </td>
                      <td>{t.summary}</td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        {temTexto ? (
                          <Link
                            href={
                              vigente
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
