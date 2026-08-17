"use client";

import { useState } from "react";
import Link from "next/link";
import { CONTACT, STEPS, TOTAL } from "./_roteiro";
import { LeftForm } from "./_panels/LeftForm";
import { LeftReceipt } from "./_panels/LeftReceipt";
import { LeftTrack } from "./_panels/LeftTrack";
import { RightEmpty } from "./_panels/RightEmpty";
import { RightList } from "./_panels/RightList";
import { RightCase } from "./_panels/RightCase";

// Jornada guiada de /demo: o único componente com estado (o passo atual). O
// roteiro e os dados de exemplo ficam em `_roteiro.ts`; cada cartão dos dois
// lados, em `_panels/`. Os painéis são puros (só props), mas continuam no
// bundle do cliente por serem renderizados daqui — a divisão é de organização,
// não de bundle.

/* ---------- LADO ESQUERDO: quem denuncia ---------- */

function LeftPanel({ step, onSend }: { step: number; onSend: () => void }) {
  if (step === 1) return <LeftForm onSend={onSend} />;
  if (step === 2) return <LeftReceipt />;
  return <LeftTrack step={step} />;
}

/* ---------- LADO DIREITO: a empresa (comitê) ---------- */

function RightPanel({ step }: { step: number }) {
  if (step === 1) return <RightEmpty />;
  if (step === 2) return <RightList />;
  return <RightCase step={step} />;
}

/* ---------- Jornada ---------- */

export function DemoJourney() {
  const [step, setStep] = useState(1);
  const meta = STEPS[step - 1];
  const leftDim = meta.active === "right";
  const rightDim = meta.active === "left";

  const next = () => setStep((s) => Math.min(TOTAL, s + 1));
  const prev = () => setStep((s) => Math.max(1, s - 1));

  return (
    <section className="demo-journey" aria-label="Demonstração guiada">
      {/* Controles */}
      <div className="demo-controls">
        <div className="demo-nav-btns">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={prev}
            disabled={step === 1}
          >
            ← Anterior
          </button>
          <button
            type="button"
            className="btn btn-beacon"
            onClick={next}
            disabled={step === TOTAL}
          >
            Próximo →
          </button>
        </div>

        <div className="demo-progress" aria-hidden="true">
          <div className="demo-dots">
            {STEPS.map((s, i) => (
              <button
                key={s.title}
                type="button"
                className={`demo-dot${i + 1 === step ? " is-active" : ""}${
                  i + 1 < step ? " is-done" : ""
                }`}
                onClick={() => setStep(i + 1)}
                aria-label={`Ir para o passo ${i + 1}: ${s.title}`}
                title={`Passo ${i + 1}: ${s.title}`}
              />
            ))}
          </div>
          <span className="demo-progress-label">
            Passo {step} de {TOTAL} · {meta.title}
          </span>
        </div>
      </div>

      {/* Legenda do passo */}
      <p className="demo-legend" role="status" aria-live="polite">
        <span className="demo-legend-tag">Passo {step}</span>
        {meta.legend}
      </p>

      {/* Palco: dois lados */}
      <div className="demo-stage">
        <div
          className={`demo-side${leftDim ? " is-dim" : ""}`}
          aria-hidden={leftDim ? true : undefined}
        >
          <span className="demo-side-tag demo-tag-person">Quem denuncia</span>
          <LeftPanel step={step} onSend={next} />
        </div>

        <div
          className={`demo-side${rightDim ? " is-dim" : ""}`}
          aria-hidden={rightDim ? true : undefined}
        >
          <span className="demo-side-tag demo-tag-company">A empresa</span>
          <RightPanel step={step} />
        </div>
      </div>

      {/* CTA final — sempre visível abaixo */}
      <div className="demo-cta">
        <h2>Pronto para acender o seu?</h2>
        <p>
          Ative o canal da sua empresa em minutos, com 30 dias grátis para
          testar, sem pedir cartão. Prefere conversar antes? Fale conosco.
        </p>
        <div className="demo-cta-actions">
          <Link className="btn btn-beacon" href="/comecar">
            Começar grátis
          </Link>
          <a className="btn btn-secondary" href={CONTACT}>
            Falar conosco
          </a>
        </div>
      </div>
    </section>
  );
}
