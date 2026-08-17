"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { completeTour } from "./actions";
import { STEPS, ZONE_PATHS, inZone, type TourStep } from "./_tour-steps";

// Estado e persistência do tour guiado do painel — quando abre, em que passo
// está e o que sobrevive a uma navegação.
//
// Regras de comportamento (decididas e documentadas):
// - Abre sozinho apenas quando Admin.tourCompletedAt é nulo (por vínculo) —
//   é o `autoStart` que a AdminShell passa.
// - Passos com `zone` vivem em outra página: ao avançar/voltar para um deles,
//   gravamos o passo em sessionStorage (RESUME_KEY) e navegamos — o tour
//   remonta na página de destino e reabre no mesmo passo. Sem timers: o alvo
//   já está no DOM quando o efeito de medição roda.
// - "Pular tour" e "Concluir" PERSISTEM via server action completeTour().
// - Esc fecha SEM persistir (fica com quem usa o hook): o tour volta no
//   próximo acesso — só uma decisão explícita (pular/concluir) silencia de vez.

// Comunicação com o botão "Rever tour": na própria página do Dashboard basta
// um evento; vindo de outra página, gravamos um flag em sessionStorage e
// navegamos — o tour lê o flag ao montar.
const TOUR_EVENT = "farolseguro:tour";
const RESTART_KEY = "farolseguro-tour-restart";
// Passo a retomar depois de uma navegação no meio do tour (guarda a `key` do
// passo, não o índice — robusto caso a lista mude entre as páginas).
const RESUME_KEY = "farolseguro-tour-resume";

// Chamado pelo botão "Rever tour" (rodapé do menu e drawer do mobile).
export function pedirReverTour(irParaODashboard: () => void): void {
  if (window.location.pathname === "/admin") {
    window.dispatchEvent(new Event(TOUR_EVENT));
    return;
  }
  try {
    sessionStorage.setItem(RESTART_KEY, "1");
  } catch {
    // sessionStorage indisponível: o tour abre só se já estiver no /admin
  }
  irParaODashboard();
}

export type TourState = {
  // Passos que este papel enxerga (GESTOR não vê Usuários/Assinatura).
  steps: TourStep[];
  open: boolean;
  idx: number;
  // Fecha sem persistir — usado pelo Esc, que deixa o tour voltar depois.
  setOpen: (open: boolean) => void;
  goTo: (next: number) => void;
  // Concluir OU pular: persiste a decisão (por vínculo) e fecha.
  finish: () => void;
};

export function useTourState({
  role,
  autoStart,
}: {
  role: string;
  autoStart: boolean;
}): TourState {
  // GESTOR não enxerga Usuários/Assinatura — os passos somem do total também.
  const steps = STEPS.filter((s) => !s.adminOnly || role === "ADMIN");
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const router = useRouter();

  const start = useCallback(() => {
    setIdx(0);
    setOpen(true);
  }, []);

  // Vai para o passo `next`. Se o alvo vive em outra página (zone diferente
  // da atual), grava o passo em sessionStorage e navega: o tour remonta no
  // destino e reabre ali (efeito de mount lê RESUME_KEY). O replay começa do
  // zero, então RESTART_KEY tem prioridade sobre RESUME_KEY no mount.
  const goTo = useCallback(
    (next: number) => {
      const dest = steps[next];
      if (!dest) return;
      if (dest.zone && !inZone(dest.zone)) {
        try {
          sessionStorage.setItem(RESUME_KEY, dest.key);
        } catch {
          // Sem sessionStorage o passo não atravessa a navegação: melhor
          // ficar na página e mostrar o cartão central do que sumir no meio.
          setIdx(next);
          return;
        }
        setOpen(false);
        router.push(ZONE_PATHS[dest.zone]);
        return;
      }
      setIdx(next);
    },
    // steps deriva só de STEPS (constante) + role.
    [router, role], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // Primeiro acesso (tourCompletedAt nulo), replay pedido em outra página ou
  // retomada de um tour que navegou até aqui no meio dos passos.
  useEffect(() => {
    let replay = false;
    let resumeAt = -1;
    try {
      replay = sessionStorage.getItem(RESTART_KEY) === "1";
      if (replay) sessionStorage.removeItem(RESTART_KEY);
      const resumeKey = sessionStorage.getItem(RESUME_KEY);
      if (resumeKey != null) {
        sessionStorage.removeItem(RESUME_KEY);
        resumeAt = steps.findIndex((s) => s.key === resumeKey);
      }
    } catch {
      // sem sessionStorage, só o autoStart decide
    }
    if (autoStart || replay) {
      start();
      return;
    }
    if (resumeAt >= 0) {
      setIdx(resumeAt);
      setOpen(true);
    }
    // steps deriva só de STEPS (constante) + role.
  }, [autoStart, start, role]); // eslint-disable-line react-hooks/exhaustive-deps

  // "Rever tour" clicado já no Dashboard.
  useEffect(() => {
    window.addEventListener(TOUR_EVENT, start);
    return () => window.removeEventListener(TOUR_EVENT, start);
  }, [start]);

  // Concluir OU pular: persiste a decisão (por vínculo) e fecha.
  const finish = useCallback(() => {
    setOpen(false);
    void completeTour().catch(() => {
      // Falha de rede: sem drama — o tour volta no próximo acesso.
    });
  }, []);

  return { steps, open, idx, setOpen, goTo, finish };
}
