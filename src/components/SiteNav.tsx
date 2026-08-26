import Link from "next/link";
// landing.css entra pela barra de navegação: TODA rota que usa as famílias
// .lp-*/.tier-*/.case-mock-*/.billing-*/.site-footer-* renderiza o SiteNav
// (landing, /base-legal, /blog, /diagnostico, /comecar, /demo, /reivindicar,
// /termos e as demais jurídicas via PaginaLegal). Assim o CSS da landing sai
// do crítico de /admin, /backoffice, /verificar e /c/[slug], que não o usam.
// A única exceção — o hambúrguer do AdminMobileNav — mora em base.css.
import "@/styles/landing.css";
import { BrandMark } from "./BrandLogo";
import { SiteNavMenu } from "./SiteNavMenu";

// Itens do menu, compartilhados entre o desktop (renderizado aqui) e o
// painel retrátil do mobile (SiteNavMenu). Caminhos absolutos ("/#precos")
// para funcionar de qualquer página.
const MENU_ITEMS = [
  { href: "/#como-funciona", label: "Como funciona" },
  { href: "/#precos", label: "Preços" },
  { href: "/base-legal", label: "Base legal" },
  { href: "/blog", label: "Blog" },
  { href: "/#faq", label: "Dúvidas" },
];

// Cabeçalho único das páginas de marketing/institucionais, no molde do
// SiteFooter. `cta` desliga o "Começar grátis" nas páginas do próprio
// funil de cadastro (/comecar e subpáginas), onde o botão apontaria para a
// própria página. No mobile, menu e ações ficam no painel retrátil.
export function SiteNav({ cta = true }: { cta?: boolean }) {
  return (
    <nav className="lp-nav" aria-label="Principal">
      <div className="lp-nav-inner">
        <Link href="/" className="brand-mark">
          <BrandMark />
        </Link>
        <div className="lp-nav-links">
          <span className="lp-nav-menu">
            {MENU_ITEMS.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
          </span>
          <Link className="btn" href="/demo">
            Ver demonstração
          </Link>
          {cta && (
            <Link className="btn btn-beacon" href="/comecar">
              Começar grátis
            </Link>
          )}
          <SiteNavMenu items={MENU_ITEMS} cta={cta} />
        </div>
      </div>
    </nav>
  );
}
