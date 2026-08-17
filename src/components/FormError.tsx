// Erro de formulário (retorno de server action). Nada renderiza sem erro;
// com erro, o parágrafo é anunciado por leitores de tela (role="alert").
export function FormError({ error }: { error?: string | null }) {
  if (!error) return null;
  return (
    <p className="error" role="alert">
      {error}
    </p>
  );
}
