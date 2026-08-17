import { BENEFICIOS } from "@/content/landing";

// Resultado de negócio. Fica logo depois do hero de propósito: quem chega de
// anúncio frio precisa ver o que a empresa ganha ANTES de como a ferramenta
// funciona.
export function Beneficios() {
  return (
    <section className="lp-band" id="beneficios">
      <div className="lp-section">
        <div className="lp-section-head">
          <span className="eyebrow">Por que ter um canal</span>
          <h2>O que a sua empresa ganha</h2>
          <p>
            Cumprir a lei é o ponto de partida. Um canal que funciona devolve o
            investimento em quatro frentes.
          </p>
        </div>
        <div className="lp-grid lp-grid-2">
          {BENEFICIOS.map((b) => (
            <article className="feat" key={b.title}>
              <div className="feat-ico" aria-hidden="true">
                {b.ico}
              </div>
              <h3>{b.title}</h3>
              <p>{b.body}</p>
              <p className="feat-anchor">{b.anchor}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
