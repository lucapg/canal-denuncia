import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { nr1Status } from "@/lib/nr1";
import { Hero } from "./_sections/Hero";
import { Beneficios } from "./_sections/Beneficios";
import { Bifurcacao } from "./_sections/Bifurcacao";
import { Diferenciais } from "./_sections/Diferenciais";
import { Anonimato } from "./_sections/Anonimato";
import { ComoFunciona } from "./_sections/ComoFunciona";
import { Painel } from "./_sections/Painel";
import { FaixaHumana } from "./_sections/FaixaHumana";
import { Conformidade } from "./_sections/Conformidade";
import { Precos } from "./_sections/Precos";
import { Comparativo } from "./_sections/Comparativo";
import { Faq } from "./_sections/Faq";
import { CtaFinal } from "./_sections/CtaFinal";

// Landing pública. Só composição: o texto de venda está em
// src/content/landing.ts e cada faixa da página em src/app/_sections/.
// `nr1Status()` é chamado uma única vez aqui e distribuído — hero e
// conformidade precisam do mesmo marco.
export default function Home() {
  const nr1 = nr1Status();

  return (
    <div className="lp">
      <SiteNav />
      <Hero nr1={nr1} />
      <Beneficios />
      <Bifurcacao />
      <Diferenciais />
      <Anonimato />
      <ComoFunciona />
      <Painel />
      <FaixaHumana />
      <Conformidade nr1={nr1} />
      <Precos />
      <Comparativo />
      <Faq />
      <CtaFinal />
      <SiteFooter />
    </div>
  );
}
