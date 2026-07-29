import Link from "next/link";
import { BrandMark } from "@/components/BrandLogo";
import { getSessionAdmin, getCompanyLinks } from "@/lib/session";
import { logout, switchCompany } from "./actions";

// Seletor do avaliador multi-empresas: só aparece quando o e-mail da sessão
// tem vínculo com 2+ empresas. Cada opção envia a action switchCompany, que
// valida o e-mail e ROTACIONA a sessão para o vínculo escolhido — funciona sem
// JavaScript no cliente (details/summary + forms).
async function CompanySwitcher() {
  const admin = await getSessionAdmin();
  if (!admin) return null;
  const links = await getCompanyLinks(admin.email);
  if (links.length <= 1) return null;

  const current = links.find((l) => l.adminId === admin.id);

  return (
    <details className="company-switcher" style={{ position: "relative" }}>
      <summary
        style={{
          cursor: "pointer",
          listStyle: "none",
          fontSize: "0.9rem",
          opacity: 0.9,
          padding: "6px 10px",
          border: "1px solid rgba(255,255,255,0.35)",
          borderRadius: 8,
          whiteSpace: "nowrap",
        }}
        title="Trocar de empresa"
      >
        {current?.companyName ?? "Empresa"} ▾
      </summary>
      <div
        style={{
          position: "absolute",
          right: 0,
          top: "calc(100% + 6px)",
          background: "#fff",
          color: "#1a2233",
          borderRadius: 10,
          boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
          padding: 8,
          minWidth: 240,
          zIndex: 50,
        }}
      >
        {links.map((l) => (
          <form key={l.adminId} action={switchCompany}>
            <input type="hidden" name="targetAdminId" value={l.adminId} />
            <button
              type="submit"
              disabled={l.adminId === admin.id}
              style={{
                width: "100%",
                textAlign: "left",
                background: "none",
                border: "none",
                padding: "8px 10px",
                borderRadius: 6,
                cursor: l.adminId === admin.id ? "default" : "pointer",
                fontWeight: l.adminId === admin.id ? 700 : 400,
                color: "inherit",
                font: "inherit",
              }}
            >
              {l.companyName}
              {l.adminId === admin.id ? " (atual)" : ""}
            </button>
          </form>
        ))}
      </div>
    </details>
  );
}

export async function AdminTopbar({
  adminName,
  role,
}: {
  adminName: string;
  // Papel do usuário logado: o link "Usuários" só aparece para ADMIN (a
  // página e as actions também são restritas no servidor).
  role?: string;
}) {
  return (
    <div className="topbar">
      <div className="topbar-inner">
        <span style={{ display: "inline-flex", alignItems: "center", gap: 18 }}>
          <Link href="/admin" className="brand-mark" style={{ color: "#fff" }}>
            <BrandMark />
            <span
              style={{ opacity: 0.6, fontWeight: 500, fontSize: "0.85rem" }}
            >
              · Painel
            </span>
          </Link>
          {role === "ADMIN" && (
            <Link
              href="/admin/usuarios"
              style={{ fontSize: "0.9rem", opacity: 0.9 }}
            >
              Usuários
            </Link>
          )}
          <Link
            href="/admin/divulgacao"
            style={{ fontSize: "0.9rem", opacity: 0.9 }}
          >
            Divulgação
          </Link>
          <Link
            href="/admin/personalizacao"
            style={{ fontSize: "0.9rem", opacity: 0.9 }}
          >
            Personalização
          </Link>
          <Link
            href="/admin/relatorio"
            style={{ fontSize: "0.9rem", opacity: 0.9 }}
          >
            Relatório
          </Link>
          {role === "ADMIN" && (
            <Link
              href="/admin/assinatura"
              style={{ fontSize: "0.9rem", opacity: 0.9 }}
            >
              Assinatura
            </Link>
          )}
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 14 }}>
          <CompanySwitcher />
          <span style={{ fontSize: "0.9rem", opacity: 0.9 }}>{adminName}</span>
          <Link
            href="/admin/senha"
            style={{ fontSize: "0.9rem", opacity: 0.9 }}
          >
            Alterar senha
          </Link>
          <form action={logout} style={{ display: "inline" }}>
            <button className="btn-secondary" style={{ padding: "7px 14px" }}>
              Sair
            </button>
          </form>
        </span>
      </div>
    </div>
  );
}
