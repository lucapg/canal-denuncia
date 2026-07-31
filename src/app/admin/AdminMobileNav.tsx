"use client";

import { useState } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/BrandLogo";
import { logout } from "./actions";
import { TourReplayButton } from "./AdminTour";

// Barra + drawer do painel no mobile: preserva o padrão do site — pílula navy
// sólida (≥44px) com rótulo "Menu" e barras que viram "X" quando aberto.
// Client component pelo mesmo motivo do SiteNavMenu: fechar ao tocar num link
// e controlar aria-expanded exigem JS de qualquer forma.
export function AdminMobileNav({
  items,
  active,
  adminName,
  multiCompany,
}: {
  items: { key: string; href: string; label: string }[];
  active: string;
  adminName: string;
  multiCompany: boolean;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="ash-mobilebar no-print">
      <div className="ash-mobilebar-inner">
        <Link href="/admin" className="brand-mark" onClick={close}>
          <BrandMark />
        </Link>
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
      </div>
      {open && (
        <div className="ash-mobile-panel">
          {items.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              onClick={close}
              aria-current={active === item.key ? "page" : undefined}
              className={active === item.key ? "is-active" : undefined}
            >
              {item.label}
            </Link>
          ))}
          {multiCompany && (
            <Link href="/admin/selecionar" onClick={close}>
              Trocar de empresa
            </Link>
          )}
          {/* replay do tour: no mobile o rodapé da sidebar não existe,
              então a entrada mora no drawer (fecha o drawer ao ativar) */}
          <TourReplayButton className="ash-mobile-tour" onActivate={close} />
          <div className="ash-mobile-panel-foot">
            <span className="muted">{adminName}</span>
            <form action={logout}>
              <button className="btn-secondary" type="submit">
                Sair
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
