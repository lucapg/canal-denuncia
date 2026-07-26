import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { BrandMark } from "@/components/BrandLogo";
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
      <footer className="site-footer">
        <div className="site-footer-inner">
          <div>
            <span className="brand-mark">
              <BrandMark />
            </span>
            <p>{BRAND.descriptor} Anonimato verificável, protocolo em toda denúncia e trilha de auditoria pronta para a fiscalização.</p>
          </div>
          <div>
            <p style={{ marginTop: 0 }}>
              Canal de exemplo: <Link href="/c/demo">/c/demo</Link>
              <br />
              Área do responsável: <Link href="/admin/login">/admin/login</Link>
              <br />
              Contato: <a href={CONTACT}>{BRAND.contactEmail}</a>
              <br />
              <Link href="/">← Voltar para a página inicial</Link>
            </p>
          </div>
        </div>
        <div className="site-footer-legal">
          {BRAND.name} · {BRAND.domain}. Demonstração simulada — dados fictícios,
          nenhum caso real.
        </div>
      </footer>
    </div>
  );
}
