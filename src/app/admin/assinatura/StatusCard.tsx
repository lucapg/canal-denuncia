import type { Hero } from "@/lib/billing/hero";

// Card de destaque da situação da assinatura (componente puro — o estado vem
// de statusHero em src/lib/billing/hero.ts). Números sempre em texto; a barra
// de progresso é reforço visual com role="progressbar" e o rótulo do período.
export function StatusCard({ hero }: { hero: Hero }) {
  return (
    <section
      className={`sub-status is-${hero.nivel}`}
      aria-label="Situação da assinatura"
    >
      <div className="sub-status-top">
        <span className="sub-status-label">{hero.label}</span>
        {hero.when && <span className="sub-status-when">{hero.when}</span>}
      </div>
      <div className="sub-status-days">
        {hero.num}
        {hero.unit && <span className="sub-status-unit">{hero.unit}</span>}
      </div>
      {hero.pct != null && (
        <div
          className="sub-bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(hero.pct)}
          aria-label={hero.barLabel ?? "Período decorrido"}
        >
          <span
            className="sub-bar-fill"
            style={{ width: `${Math.min(100, Math.max(hero.pct, 2))}%` }}
          />
        </div>
      )}
      {hero.note && <p className="sub-status-note">{hero.note}</p>}
    </section>
  );
}
