import Link from "next/link";
import { COMECAR, DEMO } from "@/content/landing";

// CTA final.
export function CtaFinal() {
  return (
    <section className="lp-band">
      <div className="lp-section">
        <div className="lp-cta-grid">
          <div className="lp-cta">
            <span className="eyebrow">Comece agora</span>
            <h2>O próximo relato da sua empresa não precisa se perder</h2>
            <p>
              Em minutos o canal está no ar, e a partir daí cada relato tem
              protocolo, resposta registrada e data. São 30 dias grátis, sem
              pedir cartão — você testa com o canal em produção antes de
              decidir. Prefere ver antes? Abra a demonstração e faça um relato
              de teste.
            </p>
            <div className="lp-cta-actions">
              <Link className="btn btn-beacon" href={COMECAR}>
                Começar grátis
              </Link>
              <Link className="btn btn-secondary" href={DEMO}>
                Ver demonstração
              </Link>
            </div>
          </div>
          {/* Foto: Pexels (licença livre para uso comercial, sem atribuição) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="lp-photo"
            src="/img/equipe-acordo.jpg"
            alt="Equipe de trabalho fechando um acordo em reunião"
            width={1200}
            height={800}
            loading="lazy"
          />
        </div>
      </div>
    </section>
  );
}
