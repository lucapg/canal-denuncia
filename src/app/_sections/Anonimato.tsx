import {
  ANONIMATO_NAO_COLETADO,
  ANONIMATO_REGISTRADO,
} from "@/content/landing";

// Anonimato verificável — promove o selo de "o que não coletamos" (que hoje só
// vive em /c/[slug], a página do denunciante) para a home, e acrescenta a
// coluna do que fica registrado: é essa segunda coluna que responde à pergunta
// de quem decide a compra — "se não guarda nada, o que eu mostro para o
// auditor?".
export function Anonimato() {
  return (
    <section className="lp-section" id="anonimato">
      <div className="lp-section-head">
        <span className="eyebrow">Anonimato verificável</span>
        <h2>
          Anonimato que você <span className="hl">pode conferir</span>
        </h2>
        <p>
          A maioria dos canais promete anonimato em contrato. Aqui ele é uma
          consequência da arquitetura: o dado não deixa de ser mostrado — ele
          não chega a existir.
        </p>
      </div>
      <div className="anon-table">
        <div className="anon-col anon-col-no">
          <h3>O que nunca é coletado</h3>
          <ul>
            {ANONIMATO_NAO_COLETADO.map((item) => (
              <li key={item}>
                <span className="mark" aria-hidden="true">
                  ✕
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="anon-col anon-col-yes">
          <h3>O que fica registrado</h3>
          <ul>
            {ANONIMATO_REGISTRADO.map((item) => (
              <li key={item}>
                <span className="mark" aria-hidden="true">
                  ✓
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="anon-close">
        A coluna da esquerda é o que protege quem relata. A da direita é o que
        você apresenta à fiscalização. Nenhuma das duas depende de confiar na
        nossa palavra.
      </p>
    </section>
  );
}
