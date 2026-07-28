import Link from "next/link";
import { MONTHLY_PRICE, ANNUAL_MONTHS_CHARGED } from "@/lib/plans";

// Preço único, duas ofertas: Mensal e Anual (2 meses grátis, com o
// equivalente mensal à vista). Tudo incluído nas duas — não existe plano
// maior nem menor. Server component: sem estado, sem toggle.

const FEATURES = [
  "Canal público com a sua marca",
  "Todas as categorias, inclusive assédio e riscos psicossociais",
  "Anônimo ou identificado, com protocolo, senha e chat",
  "Painel com status, prioridades, notas e trilha de auditoria",
  "Relatório de conformidade exportável",
  "Comitê com vários usuários e papéis",
];

function brl(value: number): string {
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export function PricingSection({
  comecarHref,
  contactHref,
}: {
  comecarHref: string;
  contactHref: string;
}) {
  const annual = MONTHLY_PRICE * ANNUAL_MONTHS_CHARGED;
  const equivalent = annual / 12;

  return (
    <div className="lp-prices-wrap">
      <p className="lp-trial-note">
        Preço único para empresas com até 2000 colaboradores, por CNPJ. Toda
        assinatura começa com
        <strong> 7 dias grátis</strong> — sem cartão de crédito, sem
        compromisso.
      </p>

      <div className="lp-prices lp-prices-2">
        <div className="plan">
          <h3>Mensal</h3>
          <p className="plan-for">Flexibilidade total</p>
          <div className="plan-price">
            <span className="cur">R$ </span>
            {brl(MONTHLY_PRICE)}
            <small>/mês</small>
          </div>
          <p className="plan-cycle">7 dias grátis, sem cartão · cancele quando quiser</p>
          <ul>
            {FEATURES.map((feat) => (
              <li key={feat}>{feat}</li>
            ))}
          </ul>
          <Link className="btn btn-secondary" href={comecarHref}>
            Começar grátis
          </Link>
        </div>

        <div className="plan plan-featured">
          <span className="plan-flag">2 meses grátis</span>
          <h3>Anual</h3>
          <p className="plan-for">Melhor valor</p>
          <div className="plan-price">
            <span className="cur">R$ </span>
            {brl(annual)}
            <small>/ano</small>
          </div>
          <p className="plan-cycle">
            equivale a R$ {brl(equivalent)}/mês · você paga{" "}
            {ANNUAL_MONTHS_CHARGED} meses e usa 12
          </p>
          <ul>
            {FEATURES.map((feat) => (
              <li key={feat}>{feat}</li>
            ))}
          </ul>
          <Link className="btn btn-beacon" href={comecarHref}>
            Começar grátis
          </Link>
        </div>
      </div>

      <p className="lp-trial-note" style={{ marginTop: 18 }}>
        <strong>Mais de 2000 colaboradores?</strong> Empresas desse porte têm
        atendimento com proposta e onboarding dedicados.{" "}
        <a href={contactHref}>Fale conosco</a>.
      </p>

      <p className="muted" style={{ textAlign: "center", marginTop: 12 }}>
        Precisa de onboarding acompanhado ou condições especiais?{" "}
        <a href={contactHref}>Fale conosco</a>.
      </p>
    </div>
  );
}
