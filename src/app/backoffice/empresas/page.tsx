import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { isBackofficeSession } from "@/lib/backoffice";
import { headcountRangeLabel, monthlyPriceForHeadcount } from "@/lib/plans";
import { assinaturaVencida, cycleLabel } from "@/lib/billing";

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
export default async function BackofficeEmpresasPage() {
  if (!(await isBackofficeSession())) redirect("/backoffice/login");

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
    },
    orderBy: { createdAt: "desc" },
  });

  const now = new Date();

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
                  <td>R$ {monthlyPriceForHeadcount(c.headcount).toLocaleString("pt-BR")}</td>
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
                  <td colSpan={8} className="muted">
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
