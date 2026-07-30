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
  checkoutUrl,
  GRACE_DAYS,
  type BillingCycle,
} from "@/lib/billing";
import { AdminTopbar } from "../AdminTopbar";

export const metadata = {
  title: "Assinatura · Painel",
  robots: { index: false, follow: false },
};

const DAY_MS = 24 * 60 * 60 * 1000;

function brl(value: number): string {
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function fmtData(d: Date): string {
  return d.toLocaleDateString("pt-BR");
}

// CTA de pagamento da faixa+ciclo: usa a URL do gateway quando existir
// (checkoutUrl em src/lib/billing.ts — hoje null) e, enquanto não existe,
// cai no e-mail comercial com os dados da contratação já preenchidos
// (faturamento com NFS-e, Pix ou cartão — Cláusula 5 do Termo de Adesão).
function paymentHref(
  tier: PriceTier,
  cycle: BillingCycle,
  companyName: string,
  cnpj: string | null,
): string {
  const gateway = checkoutUrl(tier, cycle);
  if (gateway) return gateway;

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
export default async function AssinaturaPage() {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");

  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: {
      name: true,
      cnpj: true,
      status: true,
      trialEndsAt: true,
      headcount: true,
      billingCycle: true,
      subscriptionStartedAt: true,
      subscriptionEndsAt: true,
    },
  });
  if (!company) redirect("/admin/login");

  const now = new Date();
  const expirado = trialExpirado(company, now);
  const emTrial = company.status === "TRIAL" && !expirado;
  const diasRestantes =
    emTrial && company.trialEndsAt
      ? Math.max(1, Math.ceil((company.trialEndsAt.getTime() - now.getTime()) / DAY_MS))
      : null;

  const vencida = assinaturaVencida(company, now);
  const temAdesao = company.billingCycle != null && company.subscriptionEndsAt != null;
  const adesaoVigente = temAdesao && !vencida && company.status !== "SUSPENDED";

  const tier = tierForHeadcount(company.headcount);
  const faixaLabel = headcountRangeLabel(company.headcount);
  const ciclo = cycleLabel(company.billingCycle);

  return (
    <>
      <AdminTopbar adminName={admin.name} role={admin.role} />
      <main className="container-wide" style={{ maxWidth: 760 }}>
        <h1>Assinatura</h1>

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
            <strong>
              Sua assinatura {ciclo !== "—" ? `${ciclo} ` : ""}venceu em{" "}
              {fmtData(company.subscriptionEndsAt)}.
            </strong>{" "}
            Renove para manter o acesso ao painel — após {GRACE_DAYS} dias do
            vencimento ele fica bloqueado até a renovação. O canal de denúncias
            continua no ar normalmente.
          </div>
        )}

        {emTrial && (
          <p className="muted">
            Você está no <strong>teste grátis</strong>
            {company.trialEndsAt
              ? (
                  <>
                    {" "}até <strong>{fmtData(company.trialEndsAt)}</strong>
                    {diasRestantes != null
                      ? ` (${diasRestantes} dia${diasRestantes === 1 ? "" : "s"} restante${diasRestantes === 1 ? "" : "s"})`
                      : ""}
                  </>
                )
              : ""}
            . Contrate agora e não interrompa o acesso ao painel.
          </p>
        )}
        {adesaoVigente && company.subscriptionEndsAt && (
          <p className="muted">
            Sua assinatura está em dia:{" "}
            <strong>plano {ciclo}</strong>, válida até{" "}
            <strong>{fmtData(company.subscriptionEndsAt)}</strong>. Obrigado!
          </p>
        )}
        {company.status === "ACTIVE" && !temAdesao && (
          <p className="muted">Sua assinatura está em dia. Obrigado!</p>
        )}
        {company.status === "PAST_DUE" && !vencida && (
          <p className="muted">
            Há um pagamento pendente na sua assinatura — regularize para evitar
            a suspensão do painel.
          </p>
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
                    <td>Mensal</td>
                    <td>
                      R$ {brl(tier.monthly)}
                      <small>/mês</small>
                    </td>
                    <td>
                      <a
                        className="btn btn-secondary btn-compact"
                        href={paymentHref(tier, "mensal", company.name, company.cnpj)}
                      >
                        Assinar mensal
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td>Anual — 2 meses grátis</td>
                    <td>
                      R$ {brl(annualPriceForTier(tier))}
                      <small>/ano</small>{" "}
                      <span className="muted">
                        (paga {ANNUAL_MONTHS_CHARGED}, usa 12 — equivale a R${" "}
                        {brl(annualPriceForTier(tier) / 12)}/mês)
                      </span>
                    </td>
                    <td>
                      <a
                        className="btn btn-beacon btn-compact"
                        href={paymentHref(tier, "anual", company.name, company.cnpj)}
                      >
                        Assinar anual
                      </a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="muted" style={{ marginBottom: 0 }}>
              Formas de pagamento: faturamento (boleto com NFS-e), Pix ou
              cartão de crédito. Ao clicar, você fala direto com o nosso
              comercial e ativamos a assinatura no mesmo dia útil. A faixa
              declarada determina o preço (Cláusula 4 do Termo de Adesão) — se
              o número de colaboradores mudou, avise no mesmo contato.
            </p>
          </div>
        )}
      </main>
    </>
  );
}
