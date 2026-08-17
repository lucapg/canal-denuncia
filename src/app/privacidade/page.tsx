import type { Metadata } from "next";
import { PaginaLegal } from "@/components/PaginaLegal";
import {
  PRIVACIDADE_META,
  PRIVACIDADE_RODAPE,
  PRIVACIDADE_SUBTITULO,
  PRIVACIDADE_TITULO,
  TextoPrivacidade,
} from "@/content/legal/privacidade";

export const metadata: Metadata = PRIVACIDADE_META;

// Só a casca: o texto da política mora em src/content/legal/privacidade.tsx.
export default function PrivacidadePage() {
  return (
    <PaginaLegal
      titulo={PRIVACIDADE_TITULO}
      subtitulo={PRIVACIDADE_SUBTITULO}
      rodape={PRIVACIDADE_RODAPE}
    >
      <TextoPrivacidade />
    </PaginaLegal>
  );
}
