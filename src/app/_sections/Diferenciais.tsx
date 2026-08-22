import { BRAND } from "@/lib/brand";
import { DIFERENCIAIS } from "@/content/landing";

// O que os canais tradicionais não entregam — os sete pontos de diferenciação.
export function Diferenciais() {
  return (
    <section className="lp-section" id="diferenciais">
      <div className="lp-section-head">
        <span className="eyebrow">Por que o {BRAND.name}</span>
        <h2>
          O que os canais tradicionais{" "}
          <span className="hl">não entregam</span>
        </h2>
        <p>
          As soluções tradicionais são caras, opacas e desenhadas para grandes
          corporações. Invertemos essa lógica em sete pontos.
        </p>
      </div>
      <div className="lp-grid">
        {DIFERENCIAIS.map((f) => (
          <article className="feat" key={f.title}>
            <div className="feat-ico" aria-hidden="true">
              {f.ico}
            </div>
            <h3>{f.title}</h3>
            <p>{f.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
