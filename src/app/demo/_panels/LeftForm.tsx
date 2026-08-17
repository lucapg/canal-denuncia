import { ANEXO_NOME, CATEGORIA, DESCRICAO } from "../_roteiro";

// Passo 1, lado de quem denuncia: o formulário do canal, preenchido. Todos os
// campos são somente leitura — o único elemento vivo é o botão "Enviar", que
// avança a jornada.
export function LeftForm({ onSend }: { onSend: () => void }) {
  return (
    <div className="card demo-card">
      <h3 className="demo-card-title">Registrar denúncia</h3>
      <label className="demo-flabel" id="demo-cat-label">
        Categoria
      </label>
      <div
        className="demo-select"
        role="img"
        aria-labelledby="demo-cat-label"
        aria-label={`Categoria selecionada: ${CATEGORIA}`}
      >
        <span>{CATEGORIA}</span>
        <span className="demo-caret" aria-hidden="true">
          ▾
        </span>
      </div>

      <label className="demo-flabel" htmlFor="demo-desc">
        Descrição
      </label>
      <textarea
        id="demo-desc"
        className="demo-textarea"
        readOnly
        rows={4}
        value={DESCRICAO}
        aria-label="Descrição da denúncia (exemplo)"
      />

      <label className="demo-flabel">Arquivos (opcional)</label>
      <div className="demo-file" role="img" aria-label={`Anexo: ${ANEXO_NOME}`}>
        <span aria-hidden="true">📎</span> {ANEXO_NOME}
        <span className="muted"> · criptografado, excluído após 1 ano</span>
      </div>

      <div className="confirm-check demo-anon">
        <input
          type="checkbox"
          checked
          readOnly
          aria-hidden="true"
          tabIndex={-1}
        />
        <span>
          <strong>Denúncia anônima</strong>
          <br />
          <span className="muted">
            Não pedimos seu nome nem registramos quem você é.
          </span>
        </span>
      </div>

      <button
        type="button"
        className="btn btn-beacon btn-block demo-send"
        onClick={onSend}
      >
        Enviar denúncia
      </button>
    </div>
  );
}
