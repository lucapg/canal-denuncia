import Link from "next/link";
import { BrandMark } from "@/components/BrandLogo";
import { BRAND } from "@/lib/brand";

// Moldura das páginas públicas de verificação (/verificar e
// /verificar/[codigo]) — docs/relatorio-fiscalizacao-plano.md §4. Um cais
// escuro (navy) com o facho do farol varrendo, e sobre ele a "folha": o
// documento claro em que o resultado é carimbado. Sem login, sem tracking,
// sem recurso externo; CSS em globals.css (bloco "verificação pública").
// O rodapé diz o que o relatório contém e não contém e aponta termos,
// privacidade e o encarregado — é a única navegação, de propósito.

export function VerificarShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="vf-page">
      <header className="vf-topo">
        <Link href="/" className="brand-mark vf-brand" aria-label={`${BRAND.name} — página inicial`}>
          <BrandMark glyphSize={22} />
        </Link>
        <p className="vf-eyebrow">Verificação de relatório emitido pela plataforma</p>
      </header>

      <main className="vf-main">{children}</main>

      <footer className="vf-rodape">
        <div className="vf-rodape-grid">
          <div>
            <h2 className="vf-rodape-titulo">O que o relatório contém</h2>
            <p>
              Só metadados e indicadores do canal de denúncias da empresa no
              período: contagens por status, categoria e unidade, datas por dia,
              tempos de resposta em horas ou dias, códigos de caso anonimizados
              (irreversíveis) e a existência do canal. É o documento previsto na
              cláusula 8 do Termo de Adesão.
            </p>
          </div>
          <div>
            <h2 className="vf-rodape-titulo">O que ele nunca contém</h2>
            <p>
              O teor das denúncias, mensagens, notas internas ou anexos; a
              identidade ou qualquer dado pessoal de quem relatou; os
              protocolos reais; nomes de avaliadores; IP, navegador ou
              localização de quem quer que seja — a plataforma não os registra.
            </p>
          </div>
        </div>
        <p className="vf-rodape-legal">
          Emitido por {BRAND.legalName}, CNPJ {BRAND.legalCnpj}, operadora do{" "}
          {BRAND.name}. <Link href="/termos">Termo de Adesão</Link> ·{" "}
          <Link href="/privacidade">Política de Privacidade</Link> · Encarregado
          de dados: <a href={`mailto:${BRAND.privacyEmail}`}>{BRAND.privacyEmail}</a>
        </p>
      </footer>
    </div>
  );
}
