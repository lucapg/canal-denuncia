import { PASSOS } from "@/content/landing";

// Do relato à resposta, em três passos.
export function ComoFunciona() {
  return (
    <section className="lp-band" id="como-funciona">
      <div className="lp-section">
        <div className="lp-section-head">
          <span className="eyebrow">Como funciona</span>
          <h2>Do relato à resposta, em três passos</h2>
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
      </div>
    </section>
  );
}
