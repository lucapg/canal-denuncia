import type { Metadata } from "next";
import { PaginaLegal } from "@/components/PaginaLegal";
import {
  DPA_META,
  DPA_RODAPE,
  DPA_SUBTITULO,
  DPA_TITULO,
  TextoDpa,
} from "@/content/legal/dpa";

export const metadata: Metadata = DPA_META;

// Só a casca: o texto do DPA mora em src/content/legal/dpa.tsx.
export default function DpaPage() {
  return (
    <PaginaLegal
      titulo={DPA_TITULO}
      subtitulo={DPA_SUBTITULO}
      rodape={DPA_RODAPE}
    >
      <TextoDpa />
    </PaginaLegal>
  );
}
