import type { Metadata } from "next";
import { PaginaLegal } from "@/components/PaginaLegal";
import {
  TERMOS_META,
  TERMOS_RODAPE,
  TERMOS_SUBTITULO,
  TERMOS_TITULO,
  TextoTermos,
} from "@/content/legal/termos";

export const metadata: Metadata = TERMOS_META;

// Só a casca: o texto do Termo (versão vigente, a única publicada) mora em
// src/content/legal/termos.tsx. Mudar aquele texto exige subir
// CURRENT_TERMS_VERSION em src/lib/termo/versoes.ts (TERMS_VERSION, em
// src/lib/signup/dados.ts, lê de lá) — passo a passo em
// docs/termos-versionamento.md.
export default function TermosPage() {
  return (
    <PaginaLegal
      titulo={TERMOS_TITULO}
      subtitulo={TERMOS_SUBTITULO}
      rodape={TERMOS_RODAPE}
    >
      <TextoTermos />
    </PaginaLegal>
  );
}
