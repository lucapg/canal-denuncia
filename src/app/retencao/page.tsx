import type { Metadata } from "next";
import { PaginaLegal } from "@/components/PaginaLegal";
import {
  RETENCAO_META,
  RETENCAO_RODAPE,
  RETENCAO_SUBTITULO,
  RETENCAO_TITULO,
  TextoRetencao,
} from "@/content/legal/retencao";

export const metadata: Metadata = RETENCAO_META;

// Só a casca: o texto da política e a tabela de retenção moram em
// src/content/legal/retencao.tsx.
export default function RetencaoPage() {
  return (
    <PaginaLegal
      titulo={RETENCAO_TITULO}
      subtitulo={RETENCAO_SUBTITULO}
      rodape={RETENCAO_RODAPE}
    >
      <TextoRetencao />
    </PaginaLegal>
  );
}
