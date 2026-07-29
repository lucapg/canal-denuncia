import Link from "next/link";
import { PRICE_TIERS, ANNUAL_MONTHS_CHARGED } from "@/lib/plans";

// Preço por faixa de colaboradores, duas ofertas: Mensal e Anual (2 meses
// grátis — paga 10 mensalidades e usa 12, em qualquer faixa). Tudo incluído em
// todas as faixas — não existe plano maior nem menor, só o tamanho da empresa.
// Server component: sem estado, sem toggle.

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
  return (
    <div className="lp-prices-wrap">
      <p className="lp-trial-note">
        O preço acompanha o número de colaboradores do CNPJ — e todo o resto é
        igual em todas as faixas. Toda assinatura começa com
        <strong> 30 dias grátis</strong> — sem cartão de crédito, sem
        compromisso.
      </p>

      <div className="lp-compare lp-tiers">
        <table>
          <thead>
            <tr>
              <th scope="col">Colaboradores</th>
              <th scope="col">Mensal</th>
              <th scope="col" className="col-us">
                Anual — 2 meses grátis
              </th>
            </tr>
          </thead>
          <tbody>
            {PRICE_TIERS.map((tier) => {
              const annual = tier.monthly * ANNUAL_MONTHS_CHARGED;
              const equivalent = annual / 12;
              return (
                <tr key={tier.label}>
                  <th scope="row">{tier.label}</th>
                  <td>
                    R$ {brl(tier.monthly)}
                    <small>/mês</small>
                  </td>
                  <td className="col-us">
                    R$ {brl(annual)}
                    <small>/ano</small>{" "}
                    <span className="lp-tier-eq">
                      equivale a R$ {brl(equivalent)}/mês
                    </span>
                  </td>
                </tr>
              );
            })}
            <tr>
              <th scope="row">2000 ou mais</th>
              <td colSpan={2}>
                Proposta e onboarding dedicados —{" "}
                <a href={contactHref}>fale conosco</a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="lp-trial-note">
        No anual, você paga {ANNUAL_MONTHS_CHARGED} meses e usa 12 — em
        qualquer faixa.
      </p>

      <div className="plan plan-featured lp-plan-solo">
        <span className="plan-flag">Tudo incluído</span>
        <h3>Um único plano, em todas as faixas</h3>
        <p className="plan-for">
          Nada de recursos bloqueados: a faixa só define o preço.
        </p>
        <ul>
          {FEATURES.map((feat) => (
            <li key={feat}>{feat}</li>
          ))}
        </ul>
        <p className="plan-cycle">
          30 dias grátis, sem cartão · cancele quando quiser
        </p>
        <Link className="btn btn-beacon" href={comecarHref}>
          Começar grátis
        </Link>
      </div>

      <p className="muted" style={{ textAlign: "center", marginTop: 12 }}>
        Precisa de onboarding acompanhado ou condições especiais?{" "}
        <a href={contactHref}>Fale conosco</a>.
      </p>
    </div>
  );
}
