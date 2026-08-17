import { FAQ } from "@/content/landing";

// Perguntas rápidas.
export function Faq() {
  return (
    <section className="lp-band-paper" id="faq">
      <div className="lp-section">
        <div className="lp-section-head">
          <span className="eyebrow">Dúvidas</span>
          <h2>Perguntas rápidas</h2>
        </div>
        <div className="lp-faq">
          {FAQ.map((item) => (
            <details className="faq-item" key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
