// Passo 1, lado da empresa: o painel do comitê antes de qualquer relato.
export function RightEmpty() {
  return (
    <div className="card demo-card demo-empty">
      <h3 className="demo-card-title">Painel do comitê</h3>
      <div className="demo-empty-state">
        <p className="muted">Nenhuma denúncia ainda.</p>
        <p className="muted">Aguardando novos relatos…</p>
      </div>
    </div>
  );
}
