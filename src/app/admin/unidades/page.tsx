import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { getSessionAdmin } from "@/lib/session";
import { planAllowsMultiChannel } from "@/lib/plans";
import { AdminTopbar } from "../AdminTopbar";
import { UnitForm } from "./UnitForm";

// Gestão de unidades (canais): cada unidade tem seu próprio link público e QR,
// e as denúncias ficam identificadas por unidade no painel e no relatório.
export default async function UnidadesPage() {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");

  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: { plan: true },
  });
  const canMultiChannel = planAllowsMultiChannel(company?.plan ?? "ESSENCIAL");

  const channels = await prisma.channel.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { reports: true } } },
  });

  // Base pública montada a partir do host da requisição (como em Divulgação).
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  const base = `${proto}://${host}`;

  return (
    <>
      <AdminTopbar adminName={admin.name} />
      <main className="container-wide">
        <h1>Unidades</h1>
        <p className="muted">
          Crie um canal para cada unidade da empresa (matriz, filiais). Cada uma
          ganha um link e um QR code próprios, e as denúncias chegam
          identificadas por unidade.
        </p>

        <div className="card">
          <h2>Unidades cadastradas</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Link público</th>
                  <th>Denúncias</th>
                </tr>
              </thead>
              <tbody>
                {channels.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td>
                      <a
                        href={`${base}/c/${c.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <code>/c/{c.slug}</code>
                      </a>
                    </td>
                    <td>{c._count.reports}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {canMultiChannel ? (
          <div className="card">
            <h2>Criar nova unidade</h2>
            <UnitForm />
          </div>
        ) : (
          <div className="card">
            <h2>Criar nova unidade</h2>
            <div className="notice notice-warn" style={{ marginBottom: 0 }}>
              Várias unidades (um canal por matriz/filial) são um recurso dos
              planos <strong>Crescimento</strong> e <strong>Sob medida</strong>.
              No seu plano atual, a empresa opera com um único canal. Para abrir
              unidades adicionais, fale com a gente sobre a migração de plano.
            </div>
          </div>
        )}
      </main>
    </>
  );
}
