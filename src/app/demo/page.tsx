import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { BrandMark } from "@/components/BrandLogo";
import { SiteFooter } from "@/components/SiteFooter";
import { DemoJourney } from "./DemoJourney";

const CONTACT = `mailto:${BRAND.contactEmail}?subject=${encodeURIComponent(
  `Quero conhecer o ${BRAND.name}`,
)}`;

export const metadata: Metadata = {
  title: `Demonstração — ${BRAND.name}`,
  description:
    "Uma jornada guiada, lado a lado: veja o mesmo caso pelos olhos de quem denuncia e pelos do comitê da empresa — anonimato, protocolo e trilha de auditoria.",
};

export default function DemoPage() {
  return (
    <div className="lp">
      {/* NAV — mesma marca e tom da landing */}
      <nav className="lp-nav">
        <div className="lp-nav-inner">
          <Link href="/" className="brand-mark">
            <BrandMark />
          </Link>
          <div className="lp-nav-links">
            <span className="lp-nav-menu">
              <Link href="/#precos">Preços</Link>
              <Link href="/#faq">Dúvidas</Link>
            </span>
            <Link className="btn" href="/">
              ← Voltar
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <header className="demo-hero">
        <div className="demo-hero-inner">
          <span className="eyebrow">Demonstração guiada</span>
          <h1>
            Veja o {BRAND.name} funcionando,{" "}
            <span className="hl">dos dois lados</span>
          </h1>
          <p>
            O mesmo caso, em cinco passos: à esquerda, quem denuncia; à direita,
            o comitê da empresa. Avance e acompanhe o que acontece — e por quê.
          </p>
        </div>
      </header>

      {/* JORNADA (interativa) */}
      <main className="demo-main">
        <DemoJourney />
      </main>

      {/* RODAPÉ */}
      <SiteFooter note="Demonstração simulada — dados fictícios, nenhum caso real." />
    </div>
  );
}
