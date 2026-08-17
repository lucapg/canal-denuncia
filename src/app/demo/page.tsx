import type { Metadata } from "next";
import { BRAND } from "@/lib/brand";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
// depois do SiteNav de propósito: demo.css tem de vir DEPOIS de landing.css
// (que entra pelo SiteNav), como era na ordem antiga do globals.css.
import "@/styles/demo.css";
import { DemoJourney } from "./DemoJourney";

export const metadata: Metadata = {
  title: `Demonstração — ${BRAND.name}`,
  description:
    "Uma jornada guiada, lado a lado: veja o mesmo caso pelos olhos de quem denuncia e pelos do comitê da empresa — anonimato, protocolo e trilha de auditoria.",
};

export default function DemoPage() {
  return (
    <div className="lp">
      {/* NAV — cabeçalho padrão do site */}
      <SiteNav />

      {/* HERO */}
      <header className="demo-hero">
        <div className="demo-hero-inner">
          <span className="eyebrow">Demonstração guiada</span>
          <h1>
            Veja o {BRAND.name} funcionando,{" "}
            <span className="hl">dos dois lados</span>
          </h1>
          <p>
            O mesmo caso, em cinco passos, em dois painéis: um mostra quem
            denuncia; o outro, o comitê da empresa. Avance e acompanhe o que
            acontece — e por quê.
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
