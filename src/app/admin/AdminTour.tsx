"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { pedirReverTour, useTourState } from "./useTourState";
import { useSpotlight } from "./useSpotlight";

// Tour guiado do primeiro acesso ao painel — feito em casa, sem lib externa
// (regra do produto: nada de CDN/dependência nova). Os alvos são marcados com
// data-tour="..." nos elementos reais; `useSpotlight` mede a posição, aqui a
// gente recorta o alvo com um anel âmbar (box-shadow gigante escurece o resto)
// e mostra um balão com título, texto curto e Próximo/Voltar/Pular. O conteúdo
// dos passos está em `_tour-steps.ts`; quando abre, em que passo está e o que
// atravessa uma navegação, em `useTourState.ts`.
//
// Regras de comportamento (decididas e documentadas):
// - Monta no Dashboard e nas páginas do hub de Configurações (AdminShell,
//   active === "dashboard" | "configuracoes") — nunca em /admin/login nem
//   /admin/selecionar. Abre sozinho só no Dashboard.
// - Esc fecha SEM persistir: o tour volta no próximo acesso — só uma decisão
//   explícita (pular/concluir) silencia de vez.
// - Alvo invisível (ex.: item do menu dentro do drawer fechado no mobile) →
//   o passo vira cartão centralizado com o mesmo texto, sem quebrar.
// - Nada fica bloqueado: o pano de fundo não captura cliques
//   (pointer-events: none) e dá para pular a qualquer momento.

export function TourReplayButton({
  className,
  onActivate,
}: {
  className?: string;
  onActivate?: () => void;
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        onActivate?.();
        pedirReverTour(() => router.push("/admin"));
      }}
    >
      <span className="ash-tour-ico" aria-hidden="true">
        ?
      </span>
      Rever tour
    </button>
  );
}

export function AdminTour({
  role,
  autoStart,
}: {
  role: string;
  autoStart: boolean;
}) {
  const { steps, open, idx, setOpen, goTo, finish } = useTourState({
    role,
    autoStart,
  });
  const { rect, balloonRef } = useSpotlight({
    open,
    idx,
    target: steps[idx]?.target,
  });

  // Esc fecha SEM marcar como visto — volta no próximo acesso.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  if (!open || steps.length === 0) return null;
  const step = steps[idx];
  const last = idx === steps.length - 1;

  return (
    <div className="tour no-print">
      {rect ? (
        <div
          className="tour-ring"
          aria-hidden="true"
          style={{
            top: rect.top - 6,
            left: rect.left - 6,
            width: rect.width + 12,
            height: rect.height + 12,
          }}
        />
      ) : (
        <div className="tour-dim" aria-hidden="true" />
      )}
      <div
        ref={balloonRef}
        className={`tour-balloon${rect ? "" : " is-centered"}`}
        role="dialog"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        tabIndex={-1}
      >
        <p className="tour-kicker">
          Passo {idx + 1} de {steps.length}
        </p>
        <h2 id="tour-title">{step.title}</h2>
        <p id="tour-body" className="tour-body">
          {step.body}
        </p>
        <div className="tour-actions">
          {idx > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-compact"
              onClick={() => goTo(idx - 1)}
            >
              Voltar
            </button>
          )}
          <button
            type="button"
            className="btn btn-beacon btn-compact"
            onClick={() => (last ? finish() : goTo(idx + 1))}
          >
            {last ? "Concluir" : "Próximo"}
          </button>
          {!last && (
            <button type="button" className="tour-skip" onClick={finish}>
              Pular tour
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
