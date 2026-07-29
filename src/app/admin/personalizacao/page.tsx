import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireCompanyAccess } from "@/lib/session";
import { AdminTopbar } from "../AdminTopbar";
import { LogoForm } from "./BrandingForms";
import { removeLogo } from "./actions";

// Personalização de marca da página pública do canal: logo (base64 inline,
// validado por magic bytes no servidor).
export default async function PersonalizacaoPage() {
  // Guard do painel: exige login e redireciona para /admin/assinatura se o
  // trial venceu (o canal público do denunciante nunca é bloqueado).
  const admin = await requireCompanyAccess();

  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: { name: true, logoMime: true, logoData: true },
  });
  if (!company) redirect("/admin/login");

  const hasLogo = Boolean(company.logoMime && company.logoData);

  return (
    <>
      <AdminTopbar adminName={admin.name} role={admin.role} />
      <main className="container-wide">
        <h1>Personalização</h1>
        <p className="muted">
          Deixe a página pública do canal com a cara de{" "}
          <strong>{company.name}</strong>: logo ao lado do nome.
        </p>

        <div className="card">
          <h2>Prévia</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Como o topo da página do canal fica para o denunciante:
          </p>
          <div
            className="channel-hero"
            style={{ borderRadius: "var(--radius-sm)" }}
          >
            <div className="channel-hero-inner" style={{ padding: "20px 22px 24px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                {hasLogo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`data:${company.logoMime};base64,${company.logoData}`}
                    alt={`Logo de ${company.name}`}
                    style={{
                      height: 46,
                      width: "auto",
                      maxWidth: 160,
                      objectFit: "contain",
                      background: "#fff",
                      borderRadius: 8,
                      padding: 5,
                    }}
                  />
                )}
                <h3 style={{ color: "#fff", margin: 0 }}>
                  Canal de Denúncias — {company.name}
                </h3>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <h2>Logo</h2>
          {hasLogo && (
            <div style={{ marginBottom: 6 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`data:${company.logoMime};base64,${company.logoData}`}
                alt={`Logo atual de ${company.name}`}
                style={{
                  height: 64,
                  width: "auto",
                  maxWidth: 220,
                  objectFit: "contain",
                  border: "1px solid var(--line)",
                  borderRadius: "var(--radius-sm)",
                  padding: 8,
                  background: "#fff",
                }}
              />
              <form action={removeLogo} style={{ marginTop: 10 }}>
                <button className="btn-danger" type="submit">
                  Remover logo
                </button>
              </form>
            </div>
          )}
          <LogoForm />
        </div>
      </main>
    </>
  );
}
