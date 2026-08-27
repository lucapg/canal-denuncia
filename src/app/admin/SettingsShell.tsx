import Link from "next/link";
import type { ReactNode } from "react";
import { prisma } from "@/lib/db";
import { resumoAssinatura } from "@/lib/billing/assinatura";
import { AdminShell } from "./AdminShell";

// Hub de Configurações: sub-navegação à esquerda (como na referência)
// agrupando as páginas que antes ficavam soltas na topbar. As ROTAS são as
// mesmas de sempre (/admin/usuarios, /admin/personalizacao, …) — este shell é
// só a moldura visual comum; cada página mantém seu próprio guard e actions.

export type SettingsNavKey =
  | "usuarios"
  | "unidades"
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
    key: "unidades",
    href: "/admin/configuracoes/unidades",
    label: "Unidades",
    hint: "Matriz e filiais do canal",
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
  admin: { name: string; role: string; companyId: string };
  active: SettingsNavKey;
  children: ReactNode;
}) {
  const items = ITEMS.filter((i) => !i.adminOnly || admin.role === "ADMIN");

  // Hint dinâmico do item Assinatura: o resumo real da conta ("Trial — 12
  // dias restantes", "Anual — válida até 09/07/2027") no lugar do texto
  // genérico. Uma consulta pequena, só quando o item aparece (papel ADMIN).
  const hints: Partial<Record<SettingsNavKey, string>> = {};
  if (items.some((i) => i.key === "assinatura")) {
    const company = await prisma.company.findUnique({
      where: { id: admin.companyId },
      select: {
        status: true,
        trialEndsAt: true,
        billingCycle: true,
        subscriptionEndsAt: true,
      },
    });
    if (company) hints.assinatura = resumoAssinatura(company);
  }

  return (
    <AdminShell admin={admin} active="configuracoes" title="Configurações">
      <div className="settings">
        <nav
          className="settings-nav no-print"
          aria-label="Seções de configurações"
        >
          {items.map((i) => (
            <Link
              key={i.key}
              href={i.href}
              className={`settings-nav-item${active === i.key ? " is-active" : ""}`}
              aria-current={active === i.key ? "page" : undefined}
              // alvo do tour guiado: cada opção do hub vira um passo próprio
              data-tour={`set-${i.key}`}
            >
              <span className="settings-nav-label">{i.label}</span>
              <span className="settings-nav-hint">
                {hints[i.key] ?? i.hint}
              </span>
            </Link>
          ))}
        </nav>
        <div className="settings-body">{children}</div>
      </div>
    </AdminShell>
  );
}
