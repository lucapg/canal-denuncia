import Link from "next/link";
import { BrandMark } from "@/components/BrandLogo";
import { logout } from "./actions";

export function AdminTopbar({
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
