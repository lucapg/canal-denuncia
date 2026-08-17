import Link from "next/link";
import type { Nr1Status } from "@/lib/nr1";
import { LEIS } from "@/content/landing";

// O que cada norma pede, e o que o canal registra.
export function Conformidade({ nr1 }: { nr1: Nr1Status }) {
  return (
    <section className="lp-section" id="conformidade">
      <div className="lp-section-head">
        <span className="eyebrow">Conformidade legal</span>
        {/* Sem "entregamos conformidade": a alínea c do item 1.4.1.1
            (capacitação periódica) não é coberta pelo produto e o canal
            não substitui o PGR — prometer conformidade integral é falso.
            A H2 descreve o que a seção realmente mostra. */}
        <h2>O que cada norma pede, e o que o canal registra</h2>
        <p>
          {nr1.detail} Um único canal cobre as três frentes que a lei exige.
        </p>
      </div>
      <div className="lp-laws">
        {LEIS.map((l) => (
          <article className="law" key={l.tag}>
            <span className="law-tag">{l.tag}</span>
            <h3>{l.title}</h3>
            <p>{l.body}</p>
          </article>
        ))}
      </div>
      <p
        style={{
          textAlign: "center",
          marginTop: 22,
          display: "flex",
          gap: 12,
          justifyContent: "center",
          flexWrap: "wrap",
        }}
      >
        <Link className="btn btn-beacon" href="/diagnostico">
          Minha empresa é obrigada? Faça o teste →
        </Link>
        <Link className="btn btn-secondary" href="/base-legal">
          Entenda a base legal completa
        </Link>
      </p>
    </section>
  );
}
