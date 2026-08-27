import Link from "next/link";
import {
  PRICE_TIERS,
  ANNUAL_MONTHS_CHARGED,
  ENTERPRISE_HEADCOUNT,
} from "@/lib/billing/plans";
import { fmtBRL, fmtPreco } from "@/lib/formato";

// Preço por faixa de colaboradores em cards verticais, um por faixa, com
// toggle Mensal/Anual no topo. Tudo incluído em todas as faixas — o checklist
// é idêntico de propósito: não existe plano maior nem menor, só o tamanho da
// empresa. Server component sem JS: o toggle são dois radios estilizados e a
// troca de preço é CSS puro (:has + :checked), então os dois preços ficam no
// DOM e tudo funciona sem JavaScript. Preços SEMPRE de src/lib/plans.ts.

const FEATURES = [
  "Canal público com a sua marca",
  "Todas as categorias, inclusive assédio e riscos psicossociais",
  "Anônimo ou identificado, com protocolo, senha e chat",
  "Painel com status, prioridades, notas e trilha de auditoria",
  "Relatório de conformidade exportável",
  "Comitê com vários usuários e papéis",
];

// Ícones próprios em traço (sem lib): a empresa "cresce" da esquerda para a
// direita — uma pessoa, duas pessoas, um prédio, duas torres.
const TIER_ICONS = [
  // 1 a 19 — uma pessoa
  <svg
    key="i1"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="8" r="3.4" />
    <path d="M5.6 19.4c1-3.6 3.5-5.4 6.4-5.4s5.4 1.8 6.4 5.4" />
  </svg>,
  // 20 a 99 — duas pessoas
  <svg
    key="i2"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="9" cy="8.6" r="3" />
    <path d="M3.6 19.2c.9-3.2 3-4.8 5.4-4.8s4.5 1.6 5.4 4.8" />
    <path d="M15 6a3 3 0 1 1 1.3 5.7" />
    <path d="M16.6 14.6c2.1.5 3.4 2 4 4.6" />
  </svg>,
  // 100 a 499 — um prédio
  <svg
    key="i3"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M6 20V6.8L12 4l6 2.8V20" />
    <path d="M3.5 20h17" />
    <path d="M9.2 10h5.6M9.2 13h5.6" />
    <path d="M10.6 20v-3.2h2.8V20" />
  </svg>,
  // 500 a 1999 — duas torres
  <svg
    key="i4"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4.5 20V8.5h6V20" />
    <path d="M13.5 20V4h6v16" />
    <path d="M2.5 20h19" />
    <path d="M6.7 11.5h1.6M6.7 14.5h1.6M15.7 7h1.6M15.7 10h1.6M15.7 13h1.6" />
  </svg>,
];

// 2000+ — o farol da casa
const ENTERPRISE_ICON = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M9.6 21 11 7.5h2L14.4 21" />
    <path d="M10.4 7.5V4.8h3.2v2.7" />
    <path d="M7.5 21h9" />
    <path d="M8.6 4.4 6.2 3.1M15.4 4.4l2.4-1.3M12 3.4V1.5" />
    <path d="M10.1 15.5h3.8" />
  </svg>
);

export function PricingSection({
  comecarHref,
  contactHref,
}: {
  comecarHref: string;
  contactHref: string;
}) {
  return (
    <div className="lp-prices-wrap">
      <fieldset className="billing-toggle">
        <legend className="sr-only">
          Período de cobrança dos preços exibidos
        </legend>
        <label className="billing-opt">
          <input
            type="radio"
            name="billing-period"
            value="mensal"
            defaultChecked
          />
          <span>Mensal</span>
        </label>
        <label className="billing-opt">
          <input type="radio" name="billing-period" value="anual" />
          <span>Anual</span>
          <span className="billing-save">ganhe 2 meses</span>
        </label>
      </fieldset>

      <p className="lp-trial-note">
        O preço acompanha a soma de colaboradores de todas as unidades — e todo
        o resto é igual em todas as faixas. Toda assinatura começa com
        {/* "sem cartão de crédito" solto sugeria que cartão é O meio de
            cobrança, e a maior parte das empresas paga por boleto ou
            faturamento com NF. A frase fica amarrada ao teste, que é o que ela
            de fato descreve. Desde 23/08/2026 a FAQ lista os meios aceitos
            (fatura do Asaas: Pix, boleto ou cartão) e esta frase é só a
            característica do trial, como previsto. */}
        <strong> 30 dias grátis</strong> — para testar não pedimos cartão nem
        qualquer dado de pagamento.
      </p>

      <div className="lp-tier-grid">
        {PRICE_TIERS.map((tier, i) => {
          const annual = tier.monthly * ANNUAL_MONTHS_CHARGED;
          const equivalent = annual / 12;
          return (
            <article className="tier-card" key={tier.label}>
              <span
                className={`tier-ico ${i % 2 === 0 ? "tier-ico-amber" : "tier-ico-navy"}`}
                aria-hidden="true"
              >
                {TIER_ICONS[i]}
              </span>
              <h3 className="tier-name">{tier.label}</h3>
              <p className="tier-for">colaboradores no total</p>
              <p className="tier-price tier-price-mensal">
                <span className="tier-amount">
                  <span className="cur">R$ </span>
                  {fmtPreco(tier.monthly)}
                </span>
                <span className="tier-per">/mês</span>
              </p>
              <p className="tier-price tier-price-anual">
                <span className="tier-amount">
                  <span className="cur">R$ </span>
                  {fmtPreco(annual)}
                </span>
                <span className="tier-per">/ano</span>
                <span className="tier-eq">
                  equivale a {fmtBRL(equivalent)}/mês
                </span>
              </p>
              {/* CTA por faixa+ciclo: como o toggle é CSS-only, cada card tem
                  DOIS links no DOM (um por ciclo) e o CSS exibe só o do estado
                  ativo — mesma técnica dos preços. O link oculto sai com
                  display:none, que já o remove da árvore de acessibilidade e
                  do tab order (sem precisar de aria-hidden). O /comecar lê
                  faixa (teto gravado em Company.headcount) e ciclo para
                  pré-preencher o cadastro. */}
              <Link
                className="btn btn-beacon tier-cta tier-cta-mensal"
                href={`${comecarHref}?faixa=${tier.upTo}&ciclo=mensal`}
              >
                Testar grátis por 30 dias
              </Link>
              <Link
                className="btn btn-beacon tier-cta tier-cta-anual"
                href={`${comecarHref}?faixa=${tier.upTo}&ciclo=anual`}
              >
                Testar grátis por 30 dias
              </Link>
              <p className="tier-incl-title">O que está incluso?</p>
              <ul className="tier-incl">
                {FEATURES.map((feat) => (
                  <li key={feat}>{feat}</li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>

      <p className="lp-annual-note">
        No anual, você paga {ANNUAL_MONTHS_CHARGED} meses e usa 12 — em qualquer
        faixa. O contrato é um só, pela matriz — filiais incluídas —, e você
        cancela quando quiser.
      </p>

      <aside className="tier-enterprise">
        <span className="tier-ico" aria-hidden="true">
          {ENTERPRISE_ICON}
        </span>
        <div className="tier-enterprise-copy">
          <h3>Sua empresa tem {ENTERPRISE_HEADCOUNT.label} colaboradores?</h3>
          <p>
            Fale conosco e feche um plano personalizado — proposta e onboarding
            dedicados, com tudo incluído do mesmo jeito.
          </p>
        </div>
        <a className="btn btn-beacon" href={contactHref}>
          Fale conosco
        </a>
      </aside>
    </div>
  );
}
