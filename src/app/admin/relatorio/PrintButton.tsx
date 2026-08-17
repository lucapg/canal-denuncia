"use client";

import { useState } from "react";

// Botão de exportação: dispara a impressão do navegador, que permite ao gestor
// salvar como PDF ou imprimir. O CSS @media print em globals.css cuida de
// esconder a topbar e os botões e deixar o documento com aparência de relatório.
//
// `antesDeImprimir` (opcional): server action registrada ANTES de abrir o
// diálogo — no relatório de conformidade, grava RELATORIO_GERADO na trilha.
// A impressão acontece de qualquer jeito (finally): falha de rede no registro
// não pode impedir o gestor de imprimir; o aviso vai ao console.
export function PrintButton({
  antesDeImprimir,
}: {
  antesDeImprimir?: () => Promise<void>;
}) {
  const [aguardando, setAguardando] = useState(false);
  async function imprimir() {
    if (!antesDeImprimir) {
      window.print();
      return;
    }
    setAguardando(true);
    try {
      await antesDeImprimir();
    } catch (e) {
      console.warn("Registro da impressão do relatório falhou:", e);
    } finally {
      setAguardando(false);
      window.print();
    }
  }
  return (
    <button
      type="button"
      className="btn-beacon"
      onClick={imprimir}
      disabled={aguardando}
    >
      Imprimir / salvar PDF
    </button>
  );
}
