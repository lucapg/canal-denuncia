// Formulário GET da verificação pública: um campo, um botão. Sem JS — o
// servidor (/verificar) normaliza e redireciona para /verificar/<código>.
// Compartilhado pela página inicial e pelo resultado "Código não encontrado".
export function FormularioCodigo({
  valorInicial = "",
  autoFocus = false,
}: {
  valorInicial?: string;
  autoFocus?: boolean;
}) {
  return (
    <form method="get" action="/verificar" className="vf-form">
      <label htmlFor="vf-codigo" className="vf-form-label">
        Código de verificação
      </label>
      <div className="vf-form-linha">
        <input
          id="vf-codigo"
          name="codigo"
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          placeholder="FS-XXXXX-XXXXX-XXXXX-XXXXX"
          defaultValue={valorInicial}
          autoFocus={autoFocus}
          required
        />
        <button type="submit" className="btn-beacon">
          Verificar
        </button>
      </div>
      <p className="vf-form-ajuda">
        O código está no cabeçalho e no rodapé de todas as páginas do PDF e na
        primeira linha do CSV. Maiúsculas, minúsculas e hífens não importam.
      </p>
    </form>
  );
}
