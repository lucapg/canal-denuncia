import type { ReactNode } from "react";
import { SiteFooter } from "./SiteFooter";
import { SiteNav } from "./SiteNav";

// Casca das páginas jurídicas públicas (/termos, /dpa, /retencao,
// /privacidade): nav, coluna de leitura (860px), título, linha de versão,
// o conteúdo (o card com as cláusulas) e o parágrafo final de navegação. Só a
// moldura vive aqui — o TEXTO de cada documento fica na própria página (o de
// /termos é versionado por TERMS_HISTORY e não pode mudar sem subir a versão).
export function PaginaLegal({
  titulo,
  subtitulo,
  rodape,
  children,
}: {
  titulo: ReactNode;
  subtitulo: ReactNode;
  // Parágrafo final ("Voltar para a página inicial…").
  rodape: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="lp">
      <SiteNav />

      <main className="container-wide" style={{ maxWidth: 860 }}>
        <h1 style={{ marginTop: 32 }}>{titulo}</h1>
        <p className="muted">{subtitulo}</p>

        {children}

        <p className="muted" style={{ margin: "24px 0 48px" }}>
          {rodape}
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}

// Última linha do card jurídico: versão do documento e referências cruzadas.
export function RodapeVersao({ children }: { children: ReactNode }) {
  return (
    <p className="muted" style={{ marginBottom: 0 }}>
      {children}
    </p>
  );
}
