import { PASSOS, PASSOS_EMPRESA } from "@/content/landing";

// Do relato à resposta, em três passos — e, abaixo, os três passos do lado
// da empresa (cadastro → e-mail → divulgação), com o tempo de cada um.
export function ComoFunciona() {
  return (
    <section className="lp-band" id="como-funciona">
      <div className="lp-section">
        <div className="lp-section-head">
          <span className="eyebrow">Como funciona</span>
          <h2>
            Do relato à resposta, <span className="hl">em três passos</span>
          </h2>
          <p>Uma sequência simples para quem denuncia e para quem apura.</p>
        </div>
        <div className="lp-steps">
          {PASSOS.map((p, i) => (
            <div className="step" key={p.title}>
              <span className="step-n">{String(i + 1).padStart(2, "0")}</span>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </div>
          ))}
        </div>
        <h3 className="lp-steps-head">
          E do lado da empresa, do cadastro ao canal no ar
          <small>Sem projeto de implantação nem proposta comercial no meio.</small>
        </h3>
        <div className="lp-steps">
          {PASSOS_EMPRESA.map((p, i) => (
            <div className="step" key={p.title}>
              <span className="step-n">{String(i + 1).padStart(2, "0")}</span>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
