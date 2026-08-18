import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionAdmin } from "@/lib/auth/session";
import { BRAND } from "@/lib/brand";
import {
  ANNUAL_MONTHS_CHARGED,
  headcountRangeLabel,
} from "@/lib/billing/plans";
import {
  precosVigentes,
  ehCondicaoDeFundador,
  resumoCondicaoDeFundador,
  trialExpirado,
  assinaturaVencida,
  rotuloDoCiclo,
} from "@/lib/billing/assinatura";
import { statusHero } from "@/lib/billing/hero";
import { linkDePagamento } from "@/lib/billing/contato";
import { asaasConfigured } from "@/lib/billing/asaas";
import {
  CURRENT_TERMS_VERSION,
  currentTerms,
  termsAguardandoVigencia,
  termsEffectiveFrom,
  fmtDataBr,
} from "@/lib/termo/versoes";
import { estadoTermo, TERMS_ACCEPTED_COOKIE } from "@/lib/termo/aceite";
import { CheckoutButton } from "./CheckoutButton";
import { StatusCard } from "./StatusCard";
import { SettingsShell } from "../SettingsShell";
import { Notice } from "@/components/Notice";
import { AvisoUsoUnico } from "@/components/AvisoUsoUnico";
import { fmtBRL, fmtData, fmtDataHoraMin } from "@/lib/formato";

export const metadata = {
  title: "Assinatura · Painel",
  robots: { index: false, follow: false },
};

// Página de assinatura do painel: mostra o plano da FAIXA DECLARADA no
// cadastro (a empresa não escolhe faixa menor aqui — reenquadramento é com o
// comercial, ver Cláusula 4 do Termo) e a situação da assinatura (ciclo e
// validade registrados pelo backoffice na adesão). É para cá que
// requireCompanyAccess redireciona quando o trial ou a assinatura vencem;
// por isso ela mesma NÃO usa o guard.
//
// Papel: só o ADMIN da conta CONTRATA/RENOVA (os botões de checkout e o
// mailto comercial). O GESTOR chega aqui pelo mesmo redirect de bloqueio
// (não dá para mandá-lo de volta a /admin — seria um loop) e vê SÓ a
// situação, com o aviso de que a contratação é com o administrador. A action
// iniciarCheckout reforça a regra no servidor.
export default async function AssinaturaPage() {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");
  const podeOperar = admin.role === "ADMIN";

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
      founderMonthlyPrice: true,
      founderPriceUntil: true,
      termsVersion: true,
      termsAcceptedAt: true,
    },
  });
  if (!company) redirect("/admin/login");

  const now = new Date();
  // Termo de Adesão aceito pela conta (cláusula 12.6: versão + data/hora no
  // painel). O cookie de uso único é a volta de /admin/termo logo após o
  // aceite (antes, `?termo=aceito` na URL — Fase 2 §6).
  const termo = estadoTermo(company.termsVersion, company.termsAcceptedAt, now);
  const termoRecemAceito = (await cookies()).has(TERMS_ACCEPTED_COOKIE);
  const expirado = trialExpirado(company, now);

  const vencida = assinaturaVencida(company, now);
  const temAdesao =
    company.billingCycle != null && company.subscriptionEndsAt != null;

  const faixaLabel = headcountRangeLabel(company.headcount);
  const ciclo = rotuloDoCiclo(company.billingCycle);

  // Preço VIGENTE: a condição de fundador, quando existe, substitui a faixa
  // (docs/trafego/carta-fundador.md). A tabela de ofertas abaixo mostra o que
  // a empresa paga de fato — nunca o preço de tabela que ela não paga.
  const precos = precosVigentes(company);
  const fundador = ehCondicaoDeFundador(company);
  const avisoFundador = resumoCondicaoDeFundador(company);

  // Checkout self-service Asaas: exige a integração configurada e o CNPJ da
  // conta (o gateway cobra por CNPJ). Fora disso — e no enterprise — os
  // botões seguem no caminho por e-mail comercial (linkDePagamento).
  const gatewayAtivo =
    asaasConfigured() && company.cnpj != null && precos != null;

  // Destaque da oferta escolhida no cadastro (landing → ?ciclo=): só faz
  // sentido ANTES da adesão registrada — depois, o que vale é billingCycle.
  const escolhaCadastro = !temAdesao ? company.intendedBillingCycle : null;

  // Card de destaque com o TEMPO RESTANTE do plano — presente em todos os
  // estados (máquina de estados em src/lib/billing/hero.ts, com teste).
  const hero = statusHero(company, now, { podeOperar });

  return (
    <SettingsShell admin={admin} active="assinatura">
      <div style={{ maxWidth: 760 }}>
        <h2 className="settings-title">Assinatura</h2>

        <StatusCard hero={hero} />

        {expirado && (
          <Notice style={{ marginBottom: 16 }}>
            <strong>
              Seu período de teste de 30 dias terminou
              {company.trialEndsAt ? ` em ${fmtData(company.trialEndsAt)}` : ""}
              .
            </strong>{" "}
            O painel fica bloqueado até a contratação do plano — mas o seu canal
            de denúncias <strong>continua no ar</strong>: colaboradores seguem
            registrando e acompanhando relatos normalmente, e nada se perde.
          </Notice>
        )}
        {company.status === "SUSPENDED" && (
          <Notice style={{ marginBottom: 16 }}>
            <strong>Conta suspensa.</strong>{" "}
            {company.subscriptionEndsAt
              ? `Sua assinatura ${ciclo !== "—" ? `${ciclo} ` : ""}venceu em ${fmtData(company.subscriptionEndsAt)} e não foi renovada. `
              : ""}
            Regularize a assinatura para voltar ao painel. O canal de denúncias
            continua no ar e nenhum relato se perde.
          </Notice>
        )}
        {company.status !== "SUSPENDED" &&
          vencida &&
          company.subscriptionEndsAt && (
            <Notice style={{ marginBottom: 16 }}>
              O seu canal de denúncias{" "}
              <strong>continua no ar normalmente</strong> durante a renovação —
              colaboradores seguem registrando e acompanhando relatos, e nada se
              perde.
            </Notice>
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
                      <th scope="row">
                        {vencida ? "Venceu em" : "Válida até"}
                      </th>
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

        {termoRecemAceito && (
          <AvisoUsoUnico cookie={TERMS_ACCEPTED_COOKIE} path="/admin">
            <strong>Termo de Adesão {CURRENT_TERMS_VERSION} aceito.</strong> O
            aceite ficou registrado na trilha de auditoria da conta, com data,
            hora e versão.
          </AvisoUsoUnico>
        )}

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Termo de Adesão</h2>
          <div className="table-wrap">
            <table>
              <tbody>
                <tr>
                  <th scope="row">Versão aceita</th>
                  <td>
                    <strong>
                      {company.termsVersion ?? "nenhuma registrada"}
                    </strong>
                    {company.termsAcceptedAt && (
                      <>, aceita em {fmtDataHoraMin(company.termsAcceptedAt)}</>
                    )}
                  </td>
                </tr>
                <tr>
                  <th scope="row">Versão vigente</th>
                  <td>
                    {/* "desde" só depois de vigorar: durante o aviso prévio
                        da cláusula 12.2 a data é futura, e /admin/termo já
                        fazia essa distinção (check de 18/08/2026). */}
                    {CURRENT_TERMS_VERSION} (
                    {termsAguardandoVigencia(currentTerms())
                      ? "vigente a partir de "
                      : "desde "}
                    {fmtDataBr(termsEffectiveFrom(currentTerms()))})
                    {termo.desatualizado ? (
                      <>
                        {" "}
                        —{" "}
                        {podeOperar ? (
                          <Link href="/admin/termo">
                            {termo.materialEmVigor
                              ? "aceite pendente (obrigatório)"
                              : "ver o que mudou e aceitar"}
                          </Link>
                        ) : (
                          <span className="muted">
                            aceite pendente com o administrador
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="muted"> — em dia</span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ marginBottom: 0 }}>
            <Link href="/termos">Termo vigente</Link> · o aceite fica na trilha
            de auditoria da conta (cláusula 12.6).
          </p>
        </div>

        {!podeOperar ? (
          <div className="card">
            <h2 style={{ marginTop: 0 }}>Contratação e renovação</h2>
            <p style={{ marginBottom: 0 }}>
              Só o <strong>administrador da conta</strong> pode contratar,
              renovar ou mudar o ciclo da assinatura. Se o painel está
              bloqueado, peça a ele para regularizar — o canal de denúncias
              continua no ar e nenhum relato se perde.
            </p>
          </div>
        ) : precos == null ? (
          <div className="card">
            <h2 style={{ marginTop: 0 }}>Proposta dedicada</h2>
            <p>
              Sua empresa declarou <strong>{faixaLabel}</strong> no cadastro. A
              partir de 2000 colaboradores a contratação é por proposta e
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
              {temAdesao
                ? "Renovar ou mudar de ciclo"
                : "Seu plano — tudo incluído"}
            </h2>
            {avisoFundador ? (
              <p className="muted" style={{ marginTop: 0 }}>
                Sua conta tem <strong>condição de fundador</strong>:{" "}
                {avisoFundador.replace("Fundador — ", "")}. O preço vale
                independentemente da faixa de colaboradores declarada no
                cadastro ({faixaLabel}), e todos os recursos estão incluídos.
              </p>
            ) : (
              <p className="muted" style={{ marginTop: 0 }}>
                O preço corresponde à faixa de colaboradores declarada no
                cadastro: <strong>{faixaLabel}</strong>. Todos os recursos estão
                incluídos em todas as faixas.
              </p>
            )}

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
                      {fmtBRL(precos.mensal)}
                      <small>/mês</small>
                    </td>
                    <td>
                      {gatewayAtivo ? (
                        <CheckoutButton
                          cycle="mensal"
                          className="btn btn-secondary btn-compact"
                        >
                          Assinar mensal
                        </CheckoutButton>
                      ) : (
                        <a
                          className="btn btn-secondary btn-compact"
                          href={linkDePagamento({
                            ciclo: "mensal",
                            mensal: precos.mensal,
                            anual: precos.anual,
                            faixaLabel,
                            fundador,
                            nomeDaEmpresa: company.name,
                            cnpj: company.cnpj,
                          })}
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
                      {fmtBRL(precos.anual)}
                      <small>/ano</small>{" "}
                      <span className="muted">
                        (paga {ANNUAL_MONTHS_CHARGED}, usa 12 — equivale a{" "}
                        {fmtBRL(precos.anual / 12)}/mês)
                      </span>
                    </td>
                    <td>
                      {gatewayAtivo ? (
                        <CheckoutButton
                          cycle="anual"
                          className="btn btn-beacon btn-compact"
                        >
                          Assinar anual
                        </CheckoutButton>
                      ) : (
                        <a
                          className="btn btn-beacon btn-compact"
                          href={linkDePagamento({
                            ciclo: "anual",
                            mensal: precos.mensal,
                            anual: precos.anual,
                            faixaLabel,
                            fundador,
                            nomeDaEmpresa: company.name,
                            cnpj: company.cnpj,
                          })}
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
                Ao clicar, você será direcionado ao nosso parceiro de pagamentos
                (Asaas) para pagar com Pix, boleto ou cartão de crédito — a
                ativação é automática na confirmação do pagamento, com NFS-e. A
                faixa declarada determina o preço (Cláusula 4 do Termo de
                Adesão) — se o número de colaboradores mudou, fale com a gente
                antes de contratar.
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
