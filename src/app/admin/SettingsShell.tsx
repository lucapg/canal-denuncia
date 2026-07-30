import Link from "next/link";
import type { ReactNode } from "react";
import { AdminShell } from "./AdminShell";

// Hub de Configurações: sub-navegação à esquerda (como na referência)
// agrupando as páginas que antes ficavam soltas na topbar. As ROTAS são as
// mesmas de sempre (/admin/usuarios, /admin/personalizacao, …) — este shell é
// só a moldura visual comum; cada página mantém seu próprio guard e actions.

export type SettingsNavKey =
  | "usuarios"
  | "personalizacao"
  | "divulgacao"
  | "assinatura"
  | "senha";

const ITEMS: {
  key: SettingsNavKey;
  href: string;
  label: string;
  hint: string;
  adminOnly?: boolean;
}[] = [
  {
    key: "usuarios",
    href: "/admin/usuarios",
    label: "Usuários",
    hint: "Comitê que trata as denúncias",
    adminOnly: true,
  },
  {
    key: "personalizacao",
    href: "/admin/personalizacao",
    label: "Personalização",
    hint: "Logo na página do canal",
  },
  {
    key: "divulgacao",
    href: "/admin/divulgacao",
    label: "Divulgação",
    hint: "Link, QR code e cartaz",
  },
  {
    key: "assinatura",
    href: "/admin/assinatura",
    label: "Assinatura",
    hint: "Plano, ciclo e validade",
    adminOnly: true,
  },
  {
    key: "senha",
    href: "/admin/senha",
    label: "Senha",
    hint: "Alterar a sua senha",
  },
];

export function settingsHomeFor(role: string): string {
  return role === "ADMIN" ? "/admin/usuarios" : "/admin/personalizacao";
}

export async function SettingsShell({
  admin,
  active,
  children,
}: {
  admin: { name: string; role: string };
  active: SettingsNavKey;
  children: ReactNode;
}) {
  const items = ITEMS.filter((i) => !i.adminOnly || admin.role === "ADMIN");
  return (
    <AdminShell admin={admin} active="configuracoes" title="Configurações">
      <div className="settings">
        <nav className="settings-nav no-print" aria-label="Seções de configurações">
          {items.map((i) => (
            <Link
              key={i.key}
              href={i.href}
              className={`settings-nav-item${active === i.key ? " is-active" : ""}`}
              aria-current={active === i.key ? "page" : undefined}
            >
              <span className="settings-nav-label">{i.label}</span>
              <span className="settings-nav-hint">{i.hint}</span>
            </Link>
          ))}
        </nav>
        <div className="settings-body">{children}</div>
      </div>
    </AdminShell>
  );
}
