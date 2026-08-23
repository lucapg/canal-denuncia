import Link from "next/link";
import type { Nr1Status } from "@/lib/nr1";
import { LEIS } from "@/content/landing";

// O que cada norma pede, e o que o canal registra.
export function Conformidade({ nr1 }: { nr1: Nr1Status }) {
  return (
    <section className="lp-section" id="conformidade">
      <div className="lp-section-head">
        <span className="eyebrow">Normas e operação</span>
        {/* Sem "entregamos conformidade" e sem eyebrow "Conformidade legal": a
            alínea c do item 1.4.1.1 (capacitação periódica) não é coberta pelo
            produto e o canal não substitui o PGR — prometer conformidade
            integral é falso. A H2 descreve o que a seção realmente mostra. */}
        <h2>
          O que cada norma pede, e{" "}
          <span className="hl">o que o canal registra</span>
        </h2>
        <p>
          {nr1.detail} O FarolSeguro organiza o recebimento e o registro dos
          relatos; confira na fonte o que cada norma descreve e valide a
          aplicação ao seu caso com RH/SESMT ou apoio jurídico.
        </p>
      </div>
      <div className="lp-laws">
        {LEIS.map((l) => (
          <article className="law" key={l.tag}>
            <span className="law-tag">{l.tag}</span>
            <h3>{l.title}</h3>
            <p className="law-linha">
              <strong>A norma diz:</strong> {l.norma}
            </p>
            <p className="law-linha law-linha-registra">
              <strong>O canal registra:</strong> {l.registra}
            </p>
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
          Quero entender o que se aplica à minha empresa →
        </Link>
        <Link className="btn btn-secondary" href="/base-legal">
          Entenda a base legal completa
        </Link>
      </p>
    </section>
  );
}
