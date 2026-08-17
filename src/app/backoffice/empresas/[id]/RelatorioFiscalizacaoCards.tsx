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
import { Notice } from "@/components/Notice";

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

function downloadHref(
  companyId: string,
  rid: string,
  formato: "pdf" | "csv",
): string {
  return `/backoffice/empresas/${companyId}/relatorios/${rid}/${formato}`;
}

// Aviso pós-emissão (?msg=rel-emitido&rid=…): código, link público copiável
// e downloads. A página o renderiza no topo, junto das outras mensagens.
export function NoticeEmissao({
  companyId,
  emissao,
  urlBase, // base pública (publicBaseUrl) para o link /verificar copiável
}: {
  companyId: string;
  emissao: EmissaoResumo;
  urlBase: string;
}) {
  const recemEmitida = emissao;
  return (
    <Notice style={{ marginBottom: 16 }}>
      <p style={{ marginTop: 0 }}>
        <strong>Relatório de verificação emitido</strong> —{" "}
        {recemEmitida.totalCasos} caso(s) no período{" "}
        {diaBR(recemEmitida.periodoInicioDia)} a{" "}
        {diaBR(recemEmitida.periodoFimDia)}. A emissão foi registrada na trilha
        de auditoria da empresa.
      </p>
      <CopyField label="Código de verificação" value={recemEmitida.codigo} />
      <CopyField
        label="Link público de verificação"
        value={urlVerificar(urlBase, recemEmitida.codigo)}
      />
      <p
        style={{
          marginBottom: 0,
          marginTop: 12,
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <a
          className="btn btn-beacon btn-compact"
          href={downloadHref(companyId, recemEmitida.id, "pdf")}
        >
          Baixar PDF
        </a>
        <a
          className="btn btn-secondary btn-compact"
          href={downloadHref(companyId, recemEmitida.id, "csv")}
        >
          Baixar CSV
        </a>
        <a
          className="btn btn-secondary btn-compact"
          href={`/verificar/${recemEmitida.codigo}`}
        >
          Abrir /verificar
        </a>
      </p>
    </Notice>
  );
}

export function RelatorioFiscalizacaoCards({
  companyId,
  termsVersion,
  inicioPadrao,
  fimPadrao,
  emissoes,
}: Props) {
  const autorizado = termoAutorizaRelatorio(termsVersion);

  return (
    <>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>
          Relatório à fiscalização (Termo v9, cl. 8)
        </h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Emite, em nome da Digital Logic, o relatório de verificação do canal
          desta empresa: <strong>só metadados</strong> (contagens, datas por
          dia, códigos anonimizados), <strong>100% dos casos</strong> do período
          — inclusive os bloqueados pela triagem de conflito. A emissão fica na
          trilha de auditoria da empresa e visível aos administradores no painel
          dela. PDF e CSV ficam guardados aqui, com código público de
          verificação em <code>/verificar</code>.
        </p>

        {!autorizado && (
          <Notice tipo="warn" role="status">
            <strong>Emissão indisponível.</strong> Esta empresa aceitou o Termo
            de Adesão <strong>{termsVersion ?? "sem versão registrada"}</strong>
            , que não contém a cláusula 8 (relatório à fiscalização). A emissão
            exige o termo v9 ou posterior — não há caminho de autorização
            escrita (decisão de 16/08/2026: as empresas pré-v9 são de teste).
          </Notice>
        )}

        <form action={emitirRelatorioFiscalizacao}>
          <input type="hidden" name="companyId" value={companyId} />
          <fieldset
            disabled={!autorizado}
            style={{ border: "none", padding: 0, margin: 0, minWidth: 0 }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 12,
                alignItems: "flex-end",
              }}
            >
              <label style={{ flex: "1 1 160px", margin: 0 }}>
                Período — início
                <br />
                <input
                  type="date"
                  name="inicio"
                  defaultValue={inicioPadrao}
                  max={fimPadrao}
                  required
                />
              </label>
              <label style={{ flex: "1 1 160px", margin: 0 }}>
                Período — fim
                <br />
                <input
                  type="date"
                  name="fim"
                  defaultValue={fimPadrao}
                  max={fimPadrao}
                  required
                />
              </label>
              <label style={{ flex: "1 1 220px", margin: 0 }}>
                Solicitante
                <br />
                <select
                  name="solicitanteTipo"
                  defaultValue="ORGAO_FISCALIZADOR"
                  required
                  style={{ minHeight: 46 }}
                >
                  {(
                    Object.keys(
                      SOLICITANTE_TIPO_LABEL,
                    ) as (keyof typeof SOLICITANTE_TIPO_LABEL)[]
                  ).map((k) => (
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
                de Adesão {termsVersion ?? "v9"} aceito por esta empresa e que o
                documento será entregue apenas ao destinatário informado.
              </span>
            </label>
            <div style={{ marginTop: 16 }}>
              <button
                type="submit"
                className="btn-beacon"
                disabled={!autorizado}
              >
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
          <ul className="bo-emissoes-lista">
            {emissoes.map((e) => {
              const revogada = e.revogadoEm != null;
              return (
                <li
                  key={e.id}
                  className={`bo-emissao${revogada ? " bo-emissao--revogada" : ""}`}
                >
                  <div className="bo-emissao-topo">
                    <span className="bo-emissao-quando">
                      {fmtDataHora(e.emitidoEm)}
                    </span>
                    <span>
                      Período{" "}
                      <strong>
                        {diaBR(e.periodoInicioDia)} a {diaBR(e.periodoFimDia)}
                      </strong>
                    </span>
                    <span>
                      <strong>{e.totalCasos}</strong> caso(s)
                    </span>
                    <span>Termo {e.termosVersao ?? "—"}</span>
                    {revogada ? (
                      <span className="badge badge-arquivada">
                        Revogada em {fmtData(e.revogadoEm as Date)}
                      </span>
                    ) : (
                      <span className="badge badge-concluida">Vigente</span>
                    )}
                  </div>
                  <dl className="bo-emissao-dados">
                    <div>
                      <dt>Solicitante</dt>
                      <dd>
                        {SOLICITANTE_TIPO_LABEL[e.solicitanteTipo]}
                        <span className="bo-emissao-sub">{e.solicitante}</span>
                      </dd>
                    </div>
                    <div>
                      <dt>Destinatário</dt>
                      <dd>{e.destinatario}</dd>
                    </div>
                    {revogada && (
                      <div>
                        <dt>Motivo da revogação</dt>
                        <dd>{e.revogadoMotivo}</dd>
                      </div>
                    )}
                  </dl>
                  <div className="bo-emissao-codigo">
                    <CopyField label="Código de verificação" value={e.codigo} />
                  </div>
                  <div className="bo-emissao-acoes">
                    <a
                      className="btn btn-secondary btn-compact"
                      href={downloadHref(companyId, e.id, "pdf")}
                    >
                      Baixar PDF
                    </a>
                    <a
                      className="btn btn-secondary btn-compact"
                      href={downloadHref(companyId, e.id, "csv")}
                    >
                      Baixar CSV
                    </a>
                    <a
                      className="btn btn-secondary btn-compact"
                      href={`/verificar/${e.codigo}`}
                    >
                      Abrir /verificar
                    </a>
                    {!revogada && (
                      <form
                        action={revogarRelatorioFiscalizacao}
                        className="bo-emissao-revogar"
                      >
                        <input
                          type="hidden"
                          name="companyId"
                          value={companyId}
                        />
                        <input type="hidden" name="rid" value={e.id} />
                        <label htmlFor={`motivo-${e.id}`}>
                          Motivo da revogação
                        </label>
                        <input
                          id={`motivo-${e.id}`}
                          type="text"
                          name="motivo"
                          maxLength={300}
                          placeholder="obrigatório — vai para a trilha da empresa"
                          required
                        />
                        <button
                          type="submit"
                          className="btn-danger btn-compact"
                        >
                          Revogar
                        </button>
                      </form>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
