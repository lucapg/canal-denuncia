import { BRAND } from "@/lib/brand";
import {
  SOLICITANTE_TIPO_LABEL,
  diaBR,
  type EmissaoResumo,
} from "@/lib/relatorio-fiscalizacao";
import { fmtData, fmtDataHora } from "@/lib/formato";

// Card "Relatórios emitidos pela plataforma" do /admin/relatorio (Termo v9,
// cláusula 8; docs/relatorio-fiscalizacao-plano.md §4). Só na tela
// (no-print): o relatório impresso do painel é outro documento.
//
// Decisão 2 do plano: a listagem e os downloads só aparecem para o papel
// ADMIN — o relatório da plataforma cobre 100% dos casos (inclusive os
// bloqueados pela triagem de conflito), e um GESTOR bloqueado compararia
// totais. GESTOR vê apenas o parágrafo explicativo. Aqui aparece só o TIPO
// do solicitante (SOLICITANTE_TIPO_LABEL) — nunca a identificação nem o
// destinatário, que ficam no backoffice — por isso a prop é um subconjunto
// de EmissaoResumo (a página projeta antes de passar; em dev o React
// serializa props de server components no payload de depuração).

export type EmissaoPainel = Pick<
  EmissaoResumo,
  | "id"
  | "codigo"
  | "emitidoEm"
  | "periodoInicioDia"
  | "periodoFimDia"
  | "solicitanteTipo"
  | "revogadoEm"
>;

// Projeção segura para o painel: só o que o card mostra.
export function paraPainel(e: EmissaoResumo): EmissaoPainel {
  return {
    id: e.id,
    codigo: e.codigo,
    emitidoEm: e.emitidoEm,
    periodoInicioDia: e.periodoInicioDia,
    periodoFimDia: e.periodoFimDia,
    solicitanteTipo: e.solicitanteTipo,
    revogadoEm: e.revogadoEm,
  };
}

export function EmissoesPlataforma({
  role,
  emissoes,
}: {
  role: string;
  emissoes: EmissaoPainel[];
}) {
  const podeVer = role === "ADMIN";
  return (
    <div className="card no-print">
      <h2 style={{ marginTop: 0 }}>Relatórios emitidos pela plataforma</h2>
      <p className="muted" style={{ marginTop: 0 }}>
        Pela cláusula 8 do Termo de Adesão, a {BRAND.legalName} (operadora do{" "}
        {BRAND.name}) pode emitir, a pedido da fiscalização ou da própria
        empresa, um <strong>relatório de verificação</strong> do canal: somente
        metadados e indicadores (contagens, datas por dia, códigos
        anonimizados), sem relato, mensagem, anexo ou identidade de denunciante.
        Cada emissão recebe um código público de verificação (
        <code>/verificar</code>), fica registrada nesta trilha de auditoria e
        aparece abaixo.
      </p>
      {!podeVer ? (
        <p className="muted" style={{ marginBottom: 0 }}>
          A listagem e os arquivos ficam disponíveis aos administradores da
          conta.
        </p>
      ) : emissoes.length === 0 ? (
        <p className="muted" style={{ marginBottom: 0 }}>
          Nenhum relatório emitido pela plataforma até agora.
        </p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Emitido em</th>
                <th>Período</th>
                <th>Solicitante</th>
                <th>Código</th>
                <th>Arquivos</th>
              </tr>
            </thead>
            <tbody>
              {emissoes.map((e) => {
                const revogado = e.revogadoEm != null;
                const riscado = revogado
                  ? { textDecoration: "line-through" as const, opacity: 0.7 }
                  : undefined;
                return (
                  <tr key={e.id}>
                    <td style={riscado}>{fmtDataHora(e.emitidoEm)}</td>
                    <td style={riscado}>
                      {diaBR(e.periodoInicioDia)} a {diaBR(e.periodoFimDia)}
                    </td>
                    <td style={riscado}>
                      {SOLICITANTE_TIPO_LABEL[e.solicitanteTipo]}
                    </td>
                    <td>
                      <code style={riscado}>{e.codigo}</code>
                      {revogado && (
                        <span
                          style={{
                            display: "block",
                            fontSize: "0.85rem",
                            color: "var(--danger)",
                          }}
                        >
                          Revogado em {fmtData(e.revogadoEm as Date)}
                        </span>
                      )}
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <a href={`/admin/relatorio/emitidos/${e.id}/pdf`}>PDF</a>
                      {" · "}
                      <a href={`/admin/relatorio/emitidos/${e.id}/csv`}>CSV</a>
                      {" · "}
                      <a
                        href={`/verificar/${e.codigo}`}
                        target="_blank"
                        rel="noopener"
                      >
                        Verificar
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
