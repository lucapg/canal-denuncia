"use client";

import Link from "next/link";
import { useState } from "react";

type Plan = {
  name: string;
  for: string;
  price: string | null;
  // Preço "a partir de" (plano negociado por volume): mantém o número na
  // página — promessa da marca — mesmo quando o valor final é conversado.
  from?: boolean;
  features: string[];
  cta: { label: string; href: string; variant: string };
  featured: boolean;
};

type Billing = "mensal" | "anual";

// Preço anual = 10x a mensalidade (2 meses grátis).
const ANNUAL_MULTIPLIER = 10;

function toNumber(price: string): number {
  return Number(price);
}

function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR");
}

export function PricingSection({ plans }: { plans: Plan[] }) {
  const [billing, setBilling] = useState<Billing>("mensal");
  const anual = billing === "anual";

  return (
    <div className="lp-prices-wrap">
      <div
        className="billing-toggle"
        role="group"
        aria-label="Escolha o ciclo de cobrança"
      >
        <button
          type="button"
          className="billing-opt"
          aria-pressed={!anual}
          onClick={() => setBilling("mensal")}
        >
          Mensal
        </button>
        <button
          type="button"
          className="billing-opt"
          aria-pressed={anual}
          onClick={() => setBilling("anual")}
        >
          Anual
          <span className="billing-save">2 meses grátis</span>
        </button>
      </div>

      <p className="lp-trial-note">
        Todo plano começa com o <strong>1º mês grátis</strong> — sem cartão de
        crédito, sem compromisso.
      </p>

      <div className="lp-prices">
        {plans.map((plan) => {
          const monthly = plan.price ? toNumber(plan.price) : null;
          const annual = monthly !== null ? monthly * ANNUAL_MULTIPLIER : null;
          const monthlyEquivalent =
            annual !== null ? Math.round(annual / 12) : null;

          return (
            <div
              className={`plan${plan.featured ? " plan-featured" : ""}`}
              key={plan.name}
            >
              {plan.featured && <span className="plan-flag">Mais escolhido</span>}
              <h3>{plan.name}</h3>
              <p className="plan-for">{plan.for}</p>

              {monthly !== null ? (
                anual ? (
                  <>
                    <div className="plan-price">
                      {plan.from && <span className="cur">a partir de </span>}
                      <span className="cur">R$ </span>
                      {formatBRL(annual!)}
                      <small>/ano</small>
                    </div>
                    <p className="plan-cycle">
                      equivale a R$ {formatBRL(monthlyEquivalent!)}/mês · 2 meses
                      grátis
                    </p>
                  </>
                ) : (
                  <>
                    <div className="plan-price">
                      {plan.from && <span className="cur">a partir de </span>}
                      <span className="cur">R$ </span>
                      {formatBRL(monthly)}
                      <small>/mês</small>
                    </div>
                    <p className="plan-cycle">
                      {plan.from
                        ? "valor final conforme o volume de colaboradores"
                        : "1º mês grátis, sem cartão · cancele quando quiser"}
                    </p>
                  </>
                )
              ) : (
                <>
                  <div className="plan-price">Sob consulta</div>
                  <p className="plan-cycle">condições por volume</p>
                </>
              )}

              <ul>
                {plan.features.map((feat) => (
                  <li key={feat}>{feat}</li>
                ))}
              </ul>

              {plan.cta.href.startsWith("mailto:") ? (
                <a className={`btn ${plan.cta.variant}`} href={plan.cta.href}>
                  {plan.cta.label}
                </a>
              ) : (
                <Link className={`btn ${plan.cta.variant}`} href={plan.cta.href}>
                  {plan.cta.label}
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
