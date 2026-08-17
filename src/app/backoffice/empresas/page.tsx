import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireBackoffice } from "@/lib/backoffice";
import { headcountRangeLabel, monthlyPriceForHeadcount } from "@/lib/plans";
import { assinaturaVencida, cycleLabel } from "@/lib/billing";
import {
  currentTerms,
  isTermsOutdated,
  termsEffectiveFrom,
  fmtDataBr,
} from "@/lib/terms";
import { notificarTermoDesatualizado } from "./actions";
import { Notice } from "@/components/Notice";

export const metadata = {
  title: "Backoffice · Empresas",
  robots: { index: false, follow: false },
};

// Mesma razão do /backoffice: sem isso o build pré-renderiza e congela o
// redirect de login (BACKOFFICE_PASSWORD não existe no build).
export const dynamic = "force-dynamic";

function fmtData(d: Date): string {
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
}

// Lista de empresas do backoffice — porta de entrada para a visão comercial
// de cada uma (registrar adesão/renovação, corrigir, suspender/cancelar).
// Só números na URL de retorno da notificação do Termo (nada refletido).
function n(v: string | undefined): number {
  const x = Number(v);
  return Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0;
}

export default async function BackofficeEmpresasPage(props: {
  searchParams: Promise<{
    termo?: string;
    enviados?: string;
    falhas?: string;
    puladas?: string;
  }>;
}) {
  await requireBackoffice();
  const searchParams = await props.searchParams;

  const companies = await prisma.company.findMany({
    select: {
      id: true,
      name: true,
      cnpj: true,
      status: true,
      headcount: true,
      trialEndsAt: true,
      billingCycle: true,
      subscriptionEndsAt: true,
      createdAt: true,
      termsVersion: true,
      _count: { select: { admins: { where: { role: "ADMIN" } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  const now = new Date();

  // Termo de Adesão (cláusula 12.2): empresas ativas (não CANCELED) em versão
  // anterior à vigente, e quantas delas já receberam o aviso desta versão.
  const termo = currentTerms();
  const desatualizadas = companies.filter(
    (c) => c.status !== "CANCELED" && isTermsOutdated(c.termsVersion),
  );
  const semAdmin = desatualizadas.filter((c) => c._count.admins === 0).length;
  const notificadas = desatualizadas.length
    ? await prisma.auditLog.groupBy({
        by: ["companyId"],
        where: {
          companyId: { in: desatualizadas.map((c) => c.id) },
          action: "TERMO_NOTIFICADO",
          detail: { startsWith: `Termo de Adesão ${termo.version} —` },
        },
      })
    : [];
  const jaNotificadas = notificadas.length;
  const aNotificar = desatualizadas.length - jaNotificadas - semAdmin;
  const resultado =
    searchParams.termo === "notificado"
      ? {
          enviados: n(searchParams.enviados),
          falhas: n(searchParams.falhas),
          puladas: n(searchParams.puladas),
        }
      : null;

  return (
    <main className="container-wide" style={{ paddingTop: 24 }}>
      <p style={{ marginBottom: 4 }}>
        <Link href="/backoffice">← Métricas</Link>
      </p>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <h1 style={{ marginTop: 0 }}>Empresas ({companies.length})</h1>
        <Link
          className="btn btn-beacon btn-compact"
          href="/backoffice/empresas/nova"
        >
          Cadastrar empresa
        </Link>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>
          Termo de Adesão — versão vigente {termo.version} (vigência{" "}
          {fmtDataBr(termsEffectiveFrom(termo))}
          {termo.material ? ", mudança material" : ", não material"})
        </h2>
        {resultado && (
          <Notice role="status">
            Aviso do Termo {termo.version}:{" "}
            <strong>{resultado.enviados}</strong> e-mail(s) enviado(s),{" "}
            <strong>{resultado.falhas}</strong> falha(s)
            {resultado.puladas > 0
              ? `, ${resultado.puladas} empresa(s) já notificada(s) antes (puladas)`
              : ""}
            .
            {resultado.falhas > 0 && !process.env.BREVO_API_KEY
              ? " Sem BREVO_API_KEY neste ambiente — nenhum e-mail sai de verdade."
              : ""}
          </Notice>
        )}
        <p style={{ marginTop: 0 }}>
          <strong>{desatualizadas.length}</strong> empresa(s) ativa(s) em versão
          anterior à vigente
          {desatualizadas.length > 0 && (
            <>
              {" "}
              — {jaNotificadas} já notificada(s) desta versão
              {semAdmin > 0 ? `, ${semAdmin} sem administrador com e-mail` : ""}
              , <strong>{Math.max(0, aNotificar)}</strong> a notificar
            </>
          )}
          . O aviso vai a cada ADMIN da empresa (um e-mail por pessoa), com o
          resumo, a vigência e o que fazer; a trilha da empresa recebe
          TERMO_NOTIFICADO. Empresas já notificadas desta versão e as canceladas
          ficam de fora.
        </p>
        <form action={notificarTermoDesatualizado}>
          <button
            type="submit"
            className="btn btn-beacon btn-compact"
            disabled={aNotificar <= 0}
          >
            Notificar administradores das empresas desatualizadas
          </button>
        </form>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Empresa</th>
                <th>CNPJ</th>
                <th>Faixa</th>
                <th>Mensalidade</th>
                <th>Status</th>
                <th>Ciclo</th>
                <th>Válida até</th>
                <th>Termo</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/backoffice/empresas/${c.id}`}>{c.name}</Link>
                  </td>
                  <td>{c.cnpj ?? "—"}</td>
                  <td>{headcountRangeLabel(c.headcount)}</td>
                  <td>
                    R${" "}
                    {monthlyPriceForHeadcount(c.headcount).toLocaleString(
                      "pt-BR",
                    )}
                  </td>
                  <td>
                    {c.status}
                    {c.status === "TRIAL" && c.trialEndsAt
                      ? ` (até ${fmtData(c.trialEndsAt)})`
                      : ""}
                  </td>
                  <td style={{ textTransform: "capitalize" }}>
                    {cycleLabel(c.billingCycle)}
                  </td>
                  <td>
                    {c.subscriptionEndsAt ? (
                      <>
                        {fmtData(c.subscriptionEndsAt)}
                        {assinaturaVencida(c, now) ? " · vencida" : ""}
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    {c.termsVersion ?? "—"}
                    {c.status !== "CANCELED" && isTermsOutdated(c.termsVersion)
                      ? " · desatualizado"
                      : ""}
                  </td>
                  <td>
                    <Link
                      className="btn btn-secondary btn-compact"
                      href={`/backoffice/empresas/${c.id}`}
                    >
                      Gerenciar
                    </Link>
                  </td>
                </tr>
              ))}
              {companies.length === 0 && (
                <tr>
                  <td colSpan={9} className="muted">
                    Nenhuma empresa cadastrada ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
