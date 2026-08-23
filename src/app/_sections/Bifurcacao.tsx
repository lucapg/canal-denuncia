import Link from "next/link";
import { BIFURCACAO } from "@/content/landing";

// A bifurcação da 2ª dobra: primeira vez × troca de fornecedor. Dois cards de
// peso igual (ver o comentário em landing.ts). O feixe âmbar do divisor é
// decorativo e vem do CSS (.lp-bifurca::before).
export function Bifurcacao() {
  return (
    <section className="lp-section lp-section-tight" id="caminhos">
      <div className="lp-section-head">
        <span className="eyebrow">Por onde começar</span>
        <h2>
          Primeira vez, ou <span className="hl">troca de canal</span>?
        </h2>
      </div>
      <div className="lp-bifurca">
        {BIFURCACAO.map((c) => (
          <article
            className={`bifurca-card bifurca-${c.tom}`}
            key={c.href}
          >
            <h3>{c.title}</h3>
            <p>{c.body}</p>
            <Link
              className={c.tom === "escuro" ? "btn btn-beacon" : "btn btn-secondary"}
              href={c.href}
            >
              {c.cta}
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
