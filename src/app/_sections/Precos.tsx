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
          <h2>Transparente, como deveria ser</h2>
          <p>
            Preço por faixa de colaboradores, publicado aqui no site. Nenhum
            concorrente publica preço — nós publicamos.
          </p>
          <p className="lp-plans-note">
            Tudo incluído: todas as categorias (inclusive assédio e riscos
            psicossociais), anonimato, chat, trilha de auditoria e relatório.
            Sem cobrança extra por usuário ou por denúncia. O preço vale por
            CNPJ: matriz e cada filial contratam o seu próprio canal.
          </p>
        </div>

        <PricingSection comecarHref={COMECAR} contactHref={CONTACT} />
      </div>
    </section>
  );
}
