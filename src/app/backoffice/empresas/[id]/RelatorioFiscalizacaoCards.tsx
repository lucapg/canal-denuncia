import { CopyField } from "@/components/CopyField";
import {
  SOLICITANTE_TIPO_LABEL,
  diaBR,
  termoAutorizaRelatorio,
  type EmissaoResumo,
} from "@/lib/relatorio-fiscalizacao";
import {
  emitirRelatorioFiscalizacao,
  revogarRelatorioFiscalizacao,
} from "./relatorios/actions";

// Cards do relatório de verificação à fiscalização (Termo v9, cláusula 8) na
// página da empresa do backoffice — docs/relatorio-fiscalizacao-plano.md §4.
// Server component: só monta formulários e a listagem; a regra está no
// módulo src/lib/relatorio-fiscalizacao/ (chamado pelas actions).
//
// Decisão 1 do plano: sem termo v9+ não há emissão nem caminho de
// "autorização escrita" — o formulário aparece desabilitado com a faixa
// âmbar explicando.

type Props = {
  companyId: string;
  termsVersion: string | null;
  // Defaults do período: dia de criação do canal mais antigo → hoje
  // (AAAA-MM-DD, horário de Brasília).
  inicioPadrao: string;
  fimPadrao: string;
  emissoes: EmissaoResumo[];
  // Base pública (publicBaseUrl) para o link /verificar copiável.
  urlBase: string;
  // Emissão recém-feita (?msg=rel-emitido&rid=…) — mostra o aviso com código.
  recemEmitida: EmissaoResumo | null;
};

function fmtDataHora(d: Date): string {
  return d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

function fmtData(d: Date): string {
  return d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

function urlVerificar(urlBase: string, codigo: string): string {
  return `${urlBase.replace(/\/+$/, "")}/verificar/${codigo}`;
}

function downloadHref(companyId: string, rid: string, formato: "pdf" | "csv"): string {
  return `/backoffice/empresas/${companyId}/relatorios/${rid}/${formato}`;
}

export function RelatorioFiscalizacaoCards({
  companyId,
  termsVersion,
  inicioPadrao,
  fimPadrao,
  emissoes,
  urlBase,
  recemEmitida,
}: Props) {
  const autorizado = termoAutorizaRelatorio(termsVersion);

  return (
    <>
      {recemEmitida && (
        <div className="notice" style={{ marginBottom: 16 }}>
          <p style={{ marginTop: 0 }}>
            <strong>Relatório de verificação emitido</strong> —{" "}
            {recemEmitida.totalCasos} caso(s) no período{" "}
            {diaBR(recemEmitida.periodoInicioDia)} a {diaBR(recemEmitida.periodoFimDia)}.
            A emissão foi registrada na trilha de auditoria da empresa.
          </p>
          <CopyField label="Código de verificação" value={recemEmitida.codigo} />
          <CopyField
            label="Link público de verificação"
            value={urlVerificar(urlBase, recemEmitida.codigo)}
          />
          <p style={{ marginBottom: 0, marginTop: 12, display: "flex", flexWrap: "wrap", gap: 10 }}>
            <a className="btn btn-beacon btn-compact" href={downloadHref(companyId, recemEmitida.id, "pdf")}>
              Baixar PDF
            </a>
            <a className="btn btn-secondary btn-compact" href={downloadHref(companyId, recemEmitida.id, "csv")}>
              Baixar CSV
            </a>
            <a className="btn btn-secondary btn-compact" href={`/verificar/${recemEmitida.codigo}`}>
              Abrir /verificar
            </a>
          </p>
        </div>
      )}

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Relatório à fiscalização (Termo v9, cl. 8)</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Emite, em nome da Digital Logic, o relatório de verificação do canal
          desta empresa: <strong>só metadados</strong> (contagens, datas por
          dia, códigos anonimizados), <strong>100% dos casos</strong> do período
          — inclusive os bloqueados pela triagem de conflito. A emissão fica na
          trilha de auditoria da empresa e visível aos administradores no
          painel dela. PDF e CSV ficam guardados aqui, com código público de
          verificação em <code>/verificar</code>.
        </p>

        {!autorizado && (
          <div className="notice notice-warn" role="status">
            <strong>Emissão indisponível.</strong> Esta empresa aceitou o Termo
            de Adesão <strong>{termsVersion ?? "sem versão registrada"}</strong>,
            que não contém a cláusula 8 (relatório à fiscalização). A emissão
            exige o termo v9 ou posterior — não há caminho de autorização
            escrita (decisão de 16/08/2026: as empresas pré-v9 são de teste).
          </div>
        )}

        <form action={emitirRelatorioFiscalizacao}>
          <input type="hidden" name="companyId" value={companyId} />
          <fieldset
            disabled={!autorizado}
            style={{ border: "none", padding: 0, margin: 0, minWidth: 0 }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-end" }}>
              <label style={{ flex: "1 1 160px", margin: 0 }}>
                Período — início
                <br />
                <input type="date" name="inicio" defaultValue={inicioPadrao} max={fimPadrao} required />
              </label>
              <label style={{ flex: "1 1 160px", margin: 0 }}>
                Período — fim
                <br />
                <input type="date" name="fim" defaultValue={fimPadrao} max={fimPadrao} required />
              </label>
              <label style={{ flex: "1 1 220px", margin: 0 }}>
                Solicitante
                <br />
                <select name="solicitanteTipo" defaultValue="ORGAO_FISCALIZADOR" required>
                  {(Object.keys(SOLICITANTE_TIPO_LABEL) as (keyof typeof SOLICITANTE_TIPO_LABEL)[]).map((k) => (
                    <option key={k} value={k}>
                      {SOLICITANTE_TIPO_LABEL[k]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Identificação do solicitante
              <br />
              <input
                type="text"
                name="solicitante"
                maxLength={300}
                placeholder="ex.: AFT Fulano de Tal — SRTb/PR, ofício nº 123/2026"
                required
              />
            </label>
            <label>
              Destinatário (a quem o documento é entregue)
              <br />
              <input
                type="text"
                name="destinatario"
                maxLength={300}
                placeholder="ex.: SRTb/PR — protocolo SEI nº …; ou nome e e-mail do responsável na empresa"
                required
              />
            </label>
            <label className="confirm-check" style={{ marginTop: 16 }}>
              <input type="checkbox" name="confirmo" required />
              <span>
                Confirmo que a solicitação está amparada na cláusula 8 do Termo
                de Adesão v9 aceito por esta empresa e que o documento será
                entregue apenas ao destinatário informado.
              </span>
            </label>
            <div style={{ marginTop: 16 }}>
              <button type="submit" className="btn-beacon" disabled={!autorizado}>
                Emitir relatório
              </button>
            </div>
          </fieldset>
        </form>
      </div>

      <div className="card bo-emissoes">
        <h2 style={{ marginTop: 0 }}>Emissões</h2>
        {emissoes.length === 0 ? (
          <p className="muted" style={{ marginBottom: 0 }}>
            Nenhum relatório de verificação emitido para esta empresa.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Emitido em</th>
                  <th>Período</th>
                  <th>Solicitante</th>
                  <th>Casos</th>
                  <th>Código</th>
                  <th>Arquivos</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {emissoes.map((e) => {
                  const revogada = e.revogadoEm != null;
                  const riscado = revogada ? { textDecoration: "line-through" as const, opacity: 0.7 } : undefined;
                  return (
                    <tr key={e.id}>
                      <td style={riscado}>{fmtDataHora(e.emitidoEm)}</td>
                      <td style={riscado}>
                        {diaBR(e.periodoInicioDia)} a {diaBR(e.periodoFimDia)}
                      </td>
                      <td style={riscado}>
                        <span style={{ display: "block", fontSize: "0.85rem", color: "var(--muted)" }}>
                          {SOLICITANTE_TIPO_LABEL[e.solicitanteTipo]}
                        </span>
                        {e.solicitante}
                        <span style={{ display: "block", fontSize: "0.85rem", color: "var(--muted)" }}>
                          para: {e.destinatario}
                        </span>
                      </td>
                      <td style={riscado}>{e.totalCasos}</td>
                      <td style={{ minWidth: 260 }}>
                        <div style={riscado}>
                          <CopyField label="Código" value={e.codigo} />
                        </div>
                        <a href={`/verificar/${e.codigo}`} style={{ fontSize: "0.9rem" }}>
                          /verificar/{e.codigo}
                        </a>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <a href={downloadHref(companyId, e.id, "pdf")}>PDF</a>
                        {" · "}
                        <a href={downloadHref(companyId, e.id, "csv")}>CSV</a>
                      </td>
                      <td style={{ minWidth: 220 }}>
                        {revogada ? (
                          <>
                            <strong>Revogada</strong> em {fmtData(e.revogadoEm as Date)}
                            <span style={{ display: "block", fontSize: "0.85rem", color: "var(--muted)" }}>
                              Motivo: {e.revogadoMotivo}
                            </span>
                          </>
                        ) : (
                          <form action={revogarRelatorioFiscalizacao}>
                            <input type="hidden" name="companyId" value={companyId} />
                            <input type="hidden" name="rid" value={e.id} />
                            <label style={{ margin: 0, fontWeight: 500, fontSize: "0.85rem" }}>
                              Motivo da revogação
                              <input type="text" name="motivo" maxLength={300} required style={{ marginTop: 4 }} />
                            </label>
                            <button type="submit" className="btn-danger btn-compact" style={{ marginTop: 6 }}>
                              Revogar
                            </button>
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
