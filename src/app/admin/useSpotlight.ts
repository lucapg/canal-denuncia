"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

// Posicionamento do tour guiado: mede o alvo do passo atual (elemento com
// data-tour="...") e mantém o anel e o balão colados nele durante scroll e
// resize. Alvo ausente ou invisível (ex.: item do menu dentro do drawer
// fechado no mobile) → rect nulo, e a tela vira cartão centralizado.
//
// A ordem dos efeitos importa: medir (passivo) → posicionar o balão
// (useLayoutEffect, antes da pintura) → focar o balão (passivo).

export type TargetRect = {
  top: number;
  left: number;
  width: number;
  height: number;
};

export function useSpotlight({
  open,
  idx,
  target,
}: {
  open: boolean;
  idx: number;
  target?: string;
}) {
  // null = sem alvo visível → cartão centralizado
  const [rect, setRect] = useState<TargetRect | null>(null);
  const balloonRef = useRef<HTMLDivElement | null>(null);

  // Mede o alvo do passo atual e acompanha scroll/resize enquanto aberto.
  useEffect(() => {
    if (!open) return;

    const update = () => {
      if (!target) {
        setRect(null);
        return;
      }
      const el = document.querySelector(`[data-tour="${target}"]`);
      // Sem alvo ou alvo escondido (drawer fechado no mobile) → cartão central.
      if (!el || el.getClientRects().length === 0) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };

    // Traz o alvo à vista antes de medir. Sem smooth: confiável para medir e
    // já respeita prefers-reduced-motion.
    if (target) {
      const el = document.querySelector(`[data-tour="${target}"]`);
      if (el && el.getClientRects().length > 0) {
        el.scrollIntoView({ block: "center", behavior: "auto" });
      }
    }
    update();

    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
    };
  }, [open, idx, target]);

  // Posiciona o balão: à direita de alvo na sidebar; abaixo (ou acima, se não
  // couber) dos blocos da página; sempre dentro da viewport.
  useLayoutEffect(() => {
    const node = balloonRef.current;
    if (!open || !node) return;
    if (!rect) {
      node.style.left = "";
      node.style.top = "";
      return;
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const bw = node.offsetWidth;
    const bh = node.offsetHeight;
    const gap = 14;
    let left: number;
    let top: number;
    const sidebarTarget = rect.left + rect.width < 280 && vw > 900;
    if (sidebarTarget && rect.left + rect.width + gap + bw <= vw) {
      left = rect.left + rect.width + gap;
      top = rect.top - 8;
    } else if (rect.top + rect.height + gap + bh <= vh) {
      left = rect.left;
      top = rect.top + rect.height + gap;
    } else {
      left = rect.left;
      top = rect.top - bh - gap;
    }
    left = Math.min(Math.max(left, 12), Math.max(12, vw - bw - 12));
    top = Math.min(Math.max(top, 12), Math.max(12, vh - bh - 12));
    node.style.left = `${left}px`;
    node.style.top = `${top}px`;
  }, [open, rect, idx]);

  // Foco no balão a cada passo (leitores de tela anunciam o dialog).
  useEffect(() => {
    if (open) balloonRef.current?.focus();
  }, [open, idx]);

  return { rect, balloonRef };
}
