import { StatusBadge } from "@/components/StatusBadge";
import { Notice } from "@/components/Notice";
import { CATEGORIA, PROTOCOL, RECEBIDA_EM } from "../_roteiro";

// Passo 2, lado da empresa: a denúncia recém-chegada na lista, já com o
// resultado da triagem de conflito de interesse.
export function RightList() {
  return (
    <div className="card demo-card">
      <h3 className="demo-card-title">Painel do comitê</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Protocolo</th>
              <th>Categoria</th>
              <th>Status</th>
              <th>Prioridade</th>
              <th>Recebida em</th>
            </tr>
          </thead>
          <tbody>
            <tr className="demo-row-new">
              <td>
                <code>{PROTOCOL}</code>
              </td>
              <td>{CATEGORIA}</td>
              <td>
                <StatusBadge status="RECEBIDA" />
              </td>
              <td>
                <span className="muted">—</span>
              </td>
              <td>{RECEBIDA_EM}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Notice style={{ marginTop: 12 }}>
        <strong>Triagem de conflito de interesse executada</strong> — o relato
        não cita nome nem setor de nenhum avaliador: caso visível para todo o
        comitê. Se citasse, o avaliador envolvido simplesmente não o veria.
      </Notice>
    </div>
  );
}
