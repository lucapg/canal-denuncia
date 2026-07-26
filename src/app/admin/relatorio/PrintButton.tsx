"use client";

// Botão de exportação: dispara a impressão do navegador, que permite ao gestor
// salvar como PDF ou imprimir. O CSS @media print em globals.css cuida de
// esconder a topbar e os botões e deixar o documento com aparência de relatório.
export function PrintButton() {
  return (
    <button type="button" className="btn-beacon" onClick={() => window.print()}>
      Imprimir / salvar PDF
    </button>
  );
}
