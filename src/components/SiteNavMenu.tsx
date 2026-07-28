"use client";

import { useState } from "react";
import Link from "next/link";

// Parte interativa do cabeçalho: o menu retrátil (hambúrguer) do mobile.
// Client component separado para o SiteNav continuar server component.
// useState em vez de <details>/<summary> porque fechar ao tocar num link
// (inclusive âncoras "/#..." na própria home) exigiria JS de qualquer
// forma — e o botão controla aria-expanded/aria-label direto.
export function SiteNavMenu({
  items,
  cta,
}: {
  items: { href: string; label: string }[];
  cta: boolean;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        className="lp-nav-burger"
        aria-label={open ? "Fechar menu" : "Abrir menu"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="lp-nav-burger-icon" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        Menu
      </button>
      {open && (
        <div className="lp-nav-panel">
          {items.map((item) => (
            <Link key={item.href} href={item.href} onClick={close}>
              {item.label}
            </Link>
          ))}
          <div className="lp-nav-panel-actions">
            <Link className="btn" href="/demo" onClick={close}>
              Ver demonstração
            </Link>
            {cta && (
              <Link className="btn btn-beacon" href="/comecar" onClick={close}>
                Começar grátis
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}
