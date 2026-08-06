import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionAdmin } from "@/lib/session";
import { BRAND } from "@/lib/brand";
import {
  ANNUAL_MONTHS_CHARGED,
  headcountRangeLabel,
  type PriceTier,
} from "@/lib/plans";
import {
  tierForHeadcount,
  annualPriceForTier,
  trialExpirado,
  assinaturaVencida,
  cycleLabel,
  diasAte,
  GRACE_DAYS,
  TRIAL_TOTAL_DAYS,
  type BillingCycle,
} from "@/lib/billing";
import { asaasConfigured } from "@/lib/asaas";
import { iniciarCheckout } from "./actions";
import { SettingsShell } from "../SettingsShell";

export const metadata = {
  title: "Assinatura · Painel",
  robots: { index: false, follow: false },
};

function brl(value: number): string {
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function fmtData(d: Date): string {
  return d.toLocaleDateString("pt-BR");
}

// CTA de pagamento por E-MAIL comercial, com os dados da contratação já
// preenchidos (faturamento com NFS-e, Pix ou cartão — Cláusula 5 do Termo de
// Adesão). É o caminho quando o checkout Asaas está desligado (sem
// ASAAS_API_KEY, conta sem CNPJ) e a alternativa citada nos avisos de erro.
function paymentHref(
  tier: PriceTier,
  cycle: BillingCycle,
  companyName: string,
  cnpj: string | null,
): string {
  const price =
    cycle === "mensal"
      ? `R$ ${brl(tier.monthly)}/mês`
      : `R$ ${brl(annualPriceForTier(tier))}/ano`;
  const subject = `Assinatura ${BRAND.name} — plano ${cycle} — faixa ${tier.label} colaboradores`;
  const body = [
    `Empresa: ${companyName}`,
    `CNPJ: ${cnpj ?? "—"}`,
    `Faixa de colaboradores: ${tier.label}`,
    `Oferta: ${cycle} (${price})`,
    "",
    "Quero contratar. Forma de pagamento preferida (faturamento com NFS-e, Pix ou cartão):",
  ].join("\n");
  return `mailto:${BRAND.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// Página de assinatura do painel: mostra o plano da FAIXA DECLARADA no
// cadastro (a empresa não escolhe faixa menor aqui — reenquadramento é com o
// comercial, ver Cláusula 4 do Termo) e a situação da assinatura (ciclo e
// validade registrados pelo backoffice na adesão). É para cá que
// requireCompanyAccess redireciona quando o trial ou a assinatura vencem;
// por isso ela mesma NÃO usa o guard.
export default async function AssinaturaPage(props: {
  // Next 15: searchParams é Promise. ?checkout= é o retorno da action de
  // checkout (erro | email | indisponivel) — ver actions.ts.
  searchParams: Promise<{ checkout?: string | string[] }>;
}) {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");

  const sp = await props.searchParams;
  const checkout = Array.isArray(sp.checkout) ? sp.checkout[0] : sp.checkout;

  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: {
      name: true,
      cnpj: true,
      status: true,
      trialEndsAt: true,
      headcount: true,
      billingCycle: true,
      intendedBillingCycle: true,
      subscriptionStartedAt: true,
      subscriptionEndsAt: true,
    },
  });
  if (!company) redirect("/admin/login");

  const now = new Date();
  const expirado = trialExpirado(company, now);
  const emTrial = company.status === "TRIAL" && !expirado;

  const vencida = assinaturaVencida(company, now);
  const temAdesao = company.billingCycle != null && company.subscriptionEndsAt != null;

  const tier = tierForHeadcount(company.headcount);
  const faixaLabel = headcountRangeLabel(company.headcount);
  const ciclo = cycleLabel(company.billingCycle);

  // Checkout self-service Asaas: exige a integração configurada e o CNPJ da
  // conta (o gateway cobra por CNPJ). Fora disso — e no enterprise — os
  // botões seguem no caminho por e-mail comercial (paymentHref).
  const gatewayAtivo =
    asaasConfigured() && company.cnpj != null && tier !== "ENTERPRISE";

  // Destaque da oferta escolhida no cadastro (landing → ?ciclo=): só faz
  // sentido ANTES da adesão registrada — depois, o que vale é billingCycle.
  const escolhaCadastro = !temAdesao ? company.intendedBillingCycle : null;

  // ------------------------------------------------------------------
  // Card de destaque com o TEMPO RESTANTE do plano — presente em todos os
  // estados (pedido do Lucas: "quanto tempo falta" sempre visível), com
  // barra de progresso do período quando há período definido. Números sempre
  // em texto (a cor da barra é reforço, nunca a única pista).
  // ------------------------------------------------------------------
  const s = (n: number) => (n === 1 ? "" : "s");
  type Hero = {
    label: string;
    num: string;
    unit?: string;
    when?: string;
    pct?: number; // 0..100: fração DECORRIDA do período
    barLabel?: string;
    nivel: "ok" | "atencao" | "critico" | "neutro";
    note?: string;
  };

  let hero: Hero;
  if (emTrial && company.trialEndsAt) {
    const restantes = Math.max(1, diasAte(company.trialEndsAt, now));
    const pct =
      ((TRIAL_TOTAL_DAYS - restantes) / TRIAL_TOTAL_DAYS) * 100;
    hero = {
      label: "Teste grátis",
      num: String(restantes),
      unit: `dia${s(restantes)} restante${s(restantes)}`,
      when: `até ${fmtData(company.trialEndsAt)}`,
      pct,
      barLabel: `Período de teste de ${TRIAL_TOTAL_DAYS} dias decorrido`,
      nivel: restantes <= 3 ? "critico" : restantes <= 7 ? "atencao" : "ok",
      note: "Contrate agora e não interrompa o acesso ao painel.",
    };
  } else if (expirado && company.trialEndsAt) {
    const ha = Math.max(0, -diasAte(company.trialEndsAt, now));
    hero = {
      label: "Teste grátis encerrado",
      num: "0",
      unit: "dias restantes",
      when: `terminou em ${fmtData(company.trialEndsAt)}${ha > 0 ? ` (há ${ha} dia${s(ha)})` : ""}`,
      pct: 100,
      barLabel: "Período de teste decorrido",
      nivel: "critico",
    };
  } else if (company.status === "SUSPENDED") {
    hero = {
      label: "Assinatura",
      num: "Suspensa",
      when: company.subscriptionEndsAt
        ? `venceu em ${fmtData(company.subscriptionEndsAt)}`
        : undefined,
      nivel: "critico",
    };
  } else if (temAdesao && vencida && company.subscriptionEndsAt) {
    const ha = Math.max(0, -diasAte(company.subscriptionEndsAt, now));
    const bloqueiaEm = GRACE_DAYS - ha;
    hero = {
      label: `Assinatura ${ciclo} vencida`,
      num: ha === 0 ? "venceu hoje" : `venceu há ${ha} dia${s(ha)}`,
      when: `em ${fmtData(company.subscriptionEndsAt)}`,
      pct: Math.min(100, (ha / GRACE_DAYS) * 100),
      barLabel: `Carência de ${GRACE_DAYS} dias decorrida`,
      nivel: "critico",
      note:
        bloqueiaEm > 0
          ? `O painel será bloqueado em ${bloqueiaEm} dia${s(bloqueiaEm)} (carência de ${GRACE_DAYS} dias após o vencimento). Renove abaixo para não interromper o acesso.`
          : `A carência de ${GRACE_DAYS} dias terminou e o painel está bloqueado — renove abaixo para voltar.`,
    };
  } else if (temAdesao && company.subscriptionEndsAt) {
    const restantes = Math.max(1, diasAte(company.subscriptionEndsAt, now));
    // Início real da vigência; sem registro do início (correção manual, por
    // exemplo), aproxima pelo ciclo para a barra não sumir.
    const inicioAprox = new Date(company.subscriptionEndsAt);
    inicioAprox.setMonth(
      inicioAprox.getMonth() - (company.billingCycle === "ANUAL" ? 12 : 1),
    );
    const inicio = company.subscriptionStartedAt ?? inicioAprox;
    const total = company.subscriptionEndsAt.getTime() - inicio.getTime();
    const pct =
      total > 0
        ? Math.min(100, Math.max(0, ((now.getTime() - inicio.getTime()) / total) * 100))
        : 0;
    hero = {
      label: `Assinatura ${ciclo}`,
      num: String(restantes),
      unit: `dia${s(restantes)} restante${s(restantes)}`,
      when: `válida até ${fmtData(company.subscriptionEndsAt)}`,
      pct,
      barLabel: "Ciclo de cobrança decorrido",
      nivel: restantes <= 3 ? "critico" : restantes <= 7 ? "atencao" : "ok",
      note:
        company.status === "PAST_DUE"
          ? "Há um pagamento pendente — regularize para evitar a suspensão do painel."
          : undefined,
    };
  } else if (company.status === "ACTIVE") {
    hero = {
      label: "Assinatura ativa",
      num: "Ativa",
      when: "renovação ainda não registrada",
      nivel: "neutro",
      note:
        "A validade e os dias restantes aparecem aqui assim que a adesão for registrada pelo nosso comercial. Já contratou e não vê a data? Fale com a gente que registramos na hora.",
    };
  } else if (company.status === "PAST_DUE") {
    hero = {
      label: "Assinatura",
      num: "Pagamento pendente",
      nivel: "atencao",
      note: "Regularize para evitar a suspensão do painel.",
    };
  } else {
    hero = {
      label: "Assinatura",
      num: company.status === "CANCELED" ? "Cancelada" : company.status,
      nivel: "neutro",
      note: "Fale com a gente para reativar o seu canal.",
    };
  }

  return (
    <SettingsShell admin={admin} active="assinatura">
      <div style={{ maxWidth: 760 }}>
        <h2 className="settings-title">Assinatura</h2>

        <section
          className={`sub-status is-${hero.nivel}`}
          aria-label="Situação da assinatura"
        >
          <div className="sub-status-top">
            <span className="sub-status-label">{hero.label}</span>
            {hero.when && <span className="sub-status-when">{hero.when}</span>}
          </div>
          <div className="sub-status-days">
            {hero.num}
            {hero.unit && <span className="sub-status-unit">{hero.unit}</span>}
          </div>
          {hero.pct != null && (
            <div
              className="sub-bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(hero.pct)}
              aria-label={hero.barLabel ?? "Período decorrido"}
            >
              <span
                className="sub-bar-fill"
                style={{ width: `${Math.min(100, Math.max(hero.pct, 2))}%` }}
              />
            </div>
          )}
          {hero.note && <p className="sub-status-note">{hero.note}</p>}
        </section>

        {/* Retorno do checkout Asaas (?checkout= gravado pela action). */}
        {checkout === "erro" && (
          <div className="notice notice-warn" style={{ marginBottom: 16 }}>
            <strong>Não conseguimos abrir o checkout agora.</strong> Nenhuma
            cobrança foi feita. Tente de novo em instantes — ou use os botões
            abaixo com o e-mail como alternativa: nosso comercial ativa a
            assinatura no mesmo dia útil.
          </div>
        )}
        {checkout === "email" && (
          <div className="notice" style={{ marginBottom: 16 }}>
            <strong>Assinatura criada!</strong> A cobrança chega no seu e-mail
            de faturamento com o link para pagar (Pix, boleto ou cartão). A
            ativação é automática assim que o pagamento for confirmado.
          </div>
        )}
        {checkout === "indisponivel" && (
          <div className="notice" style={{ marginBottom: 16 }}>
            O checkout automático não está disponível para a sua conta no
            momento. Use os botões abaixo para contratar pelo e-mail comercial
            — ativamos a assinatura no mesmo dia útil.
          </div>
        )}

        {expirado && (
          <div className="notice" style={{ marginBottom: 16 }}>
            <strong>
              Seu período de teste de 30 dias terminou
              {company.trialEndsAt ? ` em ${fmtData(company.trialEndsAt)}` : ""}.
            </strong>{" "}
            O painel fica bloqueado até a contratação do plano — mas o seu
            canal de denúncias <strong>continua no ar</strong>: colaboradores
            seguem registrando e acompanhando relatos normalmente, e nada se
            perde.
          </div>
        )}
        {company.status === "SUSPENDED" && (
          <div className="notice" style={{ marginBottom: 16 }}>
            <strong>Conta suspensa.</strong>{" "}
            {company.subscriptionEndsAt
              ? `Sua assinatura ${ciclo !== "—" ? `${ciclo} ` : ""}venceu em ${fmtData(company.subscriptionEndsAt)} e não foi renovada. `
              : ""}
            Regularize a assinatura para voltar ao painel. O canal de denúncias
            continua no ar e nenhum relato se perde.
          </div>
        )}
        {company.status !== "SUSPENDED" && vencida && company.subscriptionEndsAt && (
          <div className="notice" style={{ marginBottom: 16 }}>
            O seu canal de denúncias <strong>continua no ar normalmente</strong>{" "}
            durante a renovação — colaboradores seguem registrando e
            acompanhando relatos, e nada se perde.
          </div>
        )}

        {temAdesao && (
          <div className="card">
            <h2 style={{ marginTop: 0 }}>Sua adesão</h2>
            <div className="table-wrap">
              <table>
                <tbody>
                  <tr>
                    <th scope="row">Faixa de colaboradores</th>
                    <td>{faixaLabel}</td>
                  </tr>
                  <tr>
                    <th scope="row">Ciclo de cobrança</th>
                    <td style={{ textTransform: "capitalize" }}>{ciclo}</td>
                  </tr>
                  {company.subscriptionStartedAt && (
                    <tr>
                      <th scope="row">Início da vigência</th>
                      <td>{fmtData(company.subscriptionStartedAt)}</td>
                    </tr>
                  )}
                  {company.subscriptionEndsAt && (
                    <tr>
                      <th scope="row">{vencida ? "Venceu em" : "Válida até"}</th>
                      <td>
                        <strong>{fmtData(company.subscriptionEndsAt)}</strong>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tier === "ENTERPRISE" ? (
          <div className="card">
            <h2 style={{ marginTop: 0 }}>Proposta dedicada</h2>
            <p>
              Sua empresa declarou <strong>{faixaLabel}</strong> no cadastro.
              A partir de 2000 colaboradores a contratação é por proposta e
              onboarding dedicados — fale com a gente e retornamos rápido.
            </p>
            <a
              className="btn btn-beacon"
              href={`mailto:${BRAND.contactEmail}?subject=${encodeURIComponent(
                `Proposta dedicada ${BRAND.name} — ${company.name} (2000 ou mais colaboradores)`,
              )}`}
            >
              Falar com o comercial
            </a>
          </div>
        ) : (
          <div className="card">
            <h2 style={{ marginTop: 0 }}>
              {temAdesao ? "Renovar ou mudar de ciclo" : "Seu plano — tudo incluído"}
            </h2>
            <p className="muted" style={{ marginTop: 0 }}>
              O preço corresponde à faixa de colaboradores declarada no
              cadastro: <strong>{faixaLabel}</strong>. Todos os recursos estão
              incluídos em todas as faixas.
            </p>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Oferta</th>
                    <th>Preço</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      Mensal
                      {escolhaCadastro === "MENSAL" && (
                        <span className="choice-badge">
                          sua escolha no cadastro
                        </span>
                      )}
                    </td>
                    <td>
                      R$ {brl(tier.monthly)}
                      <small>/mês</small>
                    </td>
                    <td>
                      {gatewayAtivo ? (
                        <form
                          action={iniciarCheckout.bind(null, "mensal")}
                          style={{ display: "inline" }}
                        >
                          <button
                            type="submit"
                            className="btn btn-secondary btn-compact"
                          >
                            Assinar mensal
                          </button>
                        </form>
                      ) : (
                        <a
                          className="btn btn-secondary btn-compact"
                          href={paymentHref(tier, "mensal", company.name, company.cnpj)}
                        >
                          Assinar mensal
                        </a>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      Anual — 2 meses grátis
                      {escolhaCadastro === "ANUAL" && (
                        <span className="choice-badge">
                          sua escolha no cadastro
                        </span>
                      )}
                    </td>
                    <td>
                      R$ {brl(annualPriceForTier(tier))}
                      <small>/ano</small>{" "}
                      <span className="muted">
                        (paga {ANNUAL_MONTHS_CHARGED}, usa 12 — equivale a R${" "}
                        {brl(annualPriceForTier(tier) / 12)}/mês)
                      </span>
                    </td>
                    <td>
                      {gatewayAtivo ? (
                        <form
                          action={iniciarCheckout.bind(null, "anual")}
                          style={{ display: "inline" }}
                        >
                          <button
                            type="submit"
                            className="btn btn-beacon btn-compact"
                          >
                            Assinar anual
                          </button>
                        </form>
                      ) : (
                        <a
                          className="btn btn-beacon btn-compact"
                          href={paymentHref(tier, "anual", company.name, company.cnpj)}
                        >
                          Assinar anual
                        </a>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {gatewayAtivo ? (
              <p className="muted" style={{ marginBottom: 0 }}>
                Ao clicar, você será direcionado ao nosso parceiro de
                pagamentos (Asaas) para pagar com Pix, boleto ou cartão de
                crédito — a ativação é automática na confirmação do pagamento,
                com NFS-e. A faixa declarada determina o preço (Cláusula 4 do
                Termo de Adesão) — se o número de colaboradores mudou, fale
                com a gente antes de contratar.
              </p>
            ) : (
              <p className="muted" style={{ marginBottom: 0 }}>
                Formas de pagamento: faturamento (boleto com NFS-e), Pix ou
                cartão de crédito. Ao clicar, você fala direto com o nosso
                comercial e ativamos a assinatura no mesmo dia útil. A faixa
                declarada determina o preço (Cláusula 4 do Termo de Adesão) — se
                o número de colaboradores mudou, avise no mesmo contato.
              </p>
            )}
          </div>
        )}
      </div>
    </SettingsShell>
  );
}
