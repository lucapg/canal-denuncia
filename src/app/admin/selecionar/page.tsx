import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionAdmin, getCompanyLinks } from "@/lib/session";
import { BRAND } from "@/lib/brand";
import { BrandMark } from "@/components/BrandLogo";
import { switchCompany, logout } from "../actions";

export const metadata: Metadata = {
  title: `Escolher empresa — ${BRAND.name}`,
  robots: { index: false, follow: false },
};

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrador",
  GESTOR: "Gestor",
};

// Tela de seleção do avaliador multi-empresas: aparece após o login quando o
// e-mail tem vínculo com 2+ empresas. De propósito usa getSessionAdmin (e não
// requireCompanyAccess): o guard de assinatura/trial é da empresa ESCOLHIDA e
// roda ao entrar no painel dela — não faz sentido bloquear a escolha por causa
// da empresa em que a sessão nasceu.
export default async function SelecionarEmpresaPage() {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");

  const links = await getCompanyLinks(admin.email);
  // Com um vínculo só não há o que escolher.
  if (links.length <= 1) redirect("/admin");

  return (
    <main className="container" style={{ maxWidth: 520 }}>
      <header style={{ textAlign: "center", margin: "8px 0 22px" }}>
        <Link
          href="/"
          className="brand-mark"
          style={{ fontSize: "1.35rem", justifyContent: "center" }}
        >
          <BrandMark glyphSize={22} />
        </Link>
        <h1 style={{ marginTop: 16 }}>Escolha a empresa</h1>
        <p className="muted">
          Você atende {links.length} empresas nesta plataforma. Selecione qual
          painel deseja abrir — dá para trocar depois pelo seletor no topo.
        </p>
      </header>

      <div className="card">
        {links.map((l) => (
          <form
            key={l.adminId}
            action={switchCompany}
            style={{ marginBottom: 10 }}
          >
            <input type="hidden" name="targetAdminId" value={l.adminId} />
            <button
              type="submit"
              className={l.adminId === admin.id ? "btn" : "btn btn-secondary"}
              style={{
                width: "100%",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                textAlign: "left",
              }}
            >
              <span>{l.companyName}</span>
              <span style={{ fontSize: "0.85rem", opacity: 0.75 }}>
                {ROLE_LABELS[l.role] ?? l.role}
              </span>
            </button>
          </form>
        ))}
        <p
          className="muted"
          style={{ fontSize: "0.9rem", marginTop: 16, marginBottom: 0 }}
        >
          Conectado como {admin.email}.
        </p>
        <form action={logout} style={{ marginTop: 8 }}>
          <button
            type="submit"
            style={{
              background: "none",
              border: "none",
              padding: 0,
              color: "inherit",
              textDecoration: "underline",
              cursor: "pointer",
              font: "inherit",
            }}
            className="muted"
          >
            Sair
          </button>
        </form>
      </div>
    </main>
  );
}
