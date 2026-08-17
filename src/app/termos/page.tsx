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

// Só a casca: o texto do Termo (versão vigente) mora em
// src/content/legal/termos.tsx, ao lado das versões históricas em
// src/content/termos/. Mudar aquele texto exige subir CURRENT_TERMS_VERSION
// em src/lib/termo/versoes.ts e TERMS_VERSION em src/lib/signup/dados.ts — passo a
// passo em docs/termos-versionamento.md.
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
