import { PricingSection } from "@/components/PricingSection";
import { COMECAR, CONTACT } from "@/content/landing";

// Preços — a tabela por faixa vive em PricingSection (compartilhada com
// /comecar); aqui fica só a moldura e a nota do que está incluído.
export function Precos() {
  return (
    <section className="lp-band-paper" id="precos">
      <div className="lp-section">
        <div className="lp-section-head">
          <span className="eyebrow">Preços</span>
          <h2>
            <span className="hl">Transparente</span>, como deveria ser
          </h2>
          <p>
            Preço por faixa de colaboradores, publicado aqui no site. Nenhum
            concorrente publica preço — nós publicamos. Nas faixas publicadas,
            o valor que está aqui é o que a sua empresa paga — sem cotação, sem
            proposta comercial e sem formulário perguntando o seu cargo.
          </p>
          <p className="lp-plans-note">
            Tudo incluído: todas as categorias (inclusive assédio e riscos
            psicossociais), anonimato, chat, trilha de auditoria e relatório.
            Sem cobrança extra por usuário ou por denúncia. Um contrato só,
            pelo CNPJ da matriz — filiais no mesmo painel, preço pela soma de
            colaboradores de todas as unidades.
          </p>
        </div>

        <PricingSection comecarHref={COMECAR} contactHref={CONTACT} />
      </div>
    </section>
  );
}
