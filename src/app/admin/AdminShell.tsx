import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/BrandLogo";
import { prisma } from "@/lib/db";
import { getSessionAdmin, getCompanyLinks } from "@/lib/auth/session";
import { logout, switchCompany } from "./actions";
import { AdminMobileNav } from "./AdminMobileNav";
import { AdminTour, TourReplayButton } from "./AdminTour";
import { TermsBanner } from "./TermsBanner";
import { roleLabel } from "@/lib/constants";

// Shell da área do cliente: sidebar fixa à esquerda no desktop (Dashboard,
// Denúncias, Configurações), canvas claro à direita. No mobile a sidebar vira
// drawer acionado pela pílula navy "Menu" (mesmo padrão do site). A assinatura
// da casa — a linha do horizonte âmbar — fecha o bloco da marca no topo da
// sidebar. Server component: o seletor multi-empresas funciona sem JS
// (details/summary + forms de server action).

export type AdminNavKey = "dashboard" | "denuncias" | "configuracoes" | "none";

// Ícones em traço (currentColor) — nada de emoji nem libs.
function IconDashboard() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 11.5h4.4V17H3zM7.8 3h4.4v14H7.8zM12.6 7.5H17V17h-4.4z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconReports() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 4.5h12M4 10h12M4 15.5h8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}
function IconSettings() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="2.6" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10 2.6v2.1M10 15.3v2.1M2.6 10h2.1M15.3 10h2.1M4.8 4.8l1.5 1.5M13.7 13.7l1.5 1.5M15.2 4.8l-1.5 1.5M6.3 13.7l-1.5 1.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

const NAV_ITEMS: {
  key: AdminNavKey;
  href: string;
  label: string;
  icon: () => ReactNode;
}[] = [
  { key: "dashboard", href: "/admin", label: "Dashboard", icon: IconDashboard },
  {
    key: "denuncias",
    href: "/admin/denuncias",
    label: "Denúncias",
    icon: IconReports,
  },
  {
    key: "configuracoes",
    href: "/admin/configuracoes",
    label: "Configurações",
    icon: IconSettings,
  },
];

// Seletor do avaliador multi-empresas: só aparece quando o e-mail da sessão
// tem vínculo com 2+ empresas. Cada opção envia a action switchCompany, que
// valida o e-mail e ROTACIONA a sessão — funciona sem JavaScript.
async function CompanySwitcher() {
  const admin = await getSessionAdmin();
  if (!admin) return null;
  const links = await getCompanyLinks(admin.email);
  if (links.length <= 1) return null;

  const current = links.find((l) => l.adminId === admin.id);

  return (
    <details className="ash-company">
      <summary title="Trocar de empresa">
        <span className="ash-company-label">Empresa</span>
        <span className="ash-company-name">
          {current?.companyName ?? "Empresa"}
        </span>
        <span aria-hidden="true" className="ash-company-caret">
          ▾
        </span>
      </summary>
      <div className="ash-company-menu">
        {links.map((l) => (
          <form key={l.adminId} action={switchCompany}>
            <input type="hidden" name="targetAdminId" value={l.adminId} />
            <button type="submit" disabled={l.adminId === admin.id}>
              {l.companyName}
              {l.adminId === admin.id ? " (atual)" : ""}
            </button>
          </form>
        ))}
      </div>
    </details>
  );
}

export async function AdminShell({
  admin,
  active,
  title,
  lede,
  actions,
  semAvisoTermo = false,
  children,
}: {
  admin: { name: string; role: string };
  active: AdminNavKey;
  // Título e ação primária do cabeçalho da página (ex.: "Exportar relatório").
  title?: string;
  lede?: ReactNode;
  actions?: ReactNode;
  // /admin/termo (a própria página de aceite) não repete a faixa do Termo.
  semAvisoTermo?: boolean;
  children: ReactNode;
}) {
  // O drawer mobile precisa saber se há 2+ vínculos para oferecer a troca de
  // empresa (via /admin/selecionar — a mesma tela do pós-login).
  const session = await getSessionAdmin();
  const links = session ? await getCompanyLinks(session.email) : [];
  const multiCompany = links.length > 1;

  // Tour guiado: monta no Dashboard e nas páginas do hub de Configurações —
  // os passos das opções de configuração navegam para lá no meio do tour e o
  // componente precisa existir na página de destino para retomar (nunca em
  // login/selecionar — essas telas nem usam o shell). Só abre sozinho no
  // Dashboard, enquanto tourCompletedAt é nulo NESTE vínculo (empresa nova
  // pode ter papel diferente → tour volta lá).
  let tourPending = false;
  if (active === "dashboard" && session) {
    const row = await prisma.admin.findUnique({
      where: { id: session.id },
      select: { tourCompletedAt: true },
    });
    tourPending = row?.tourCompletedAt == null;
  }

  return (
    <div className="ash">
      <aside className="ash-sidebar">
        <div className="ash-brand">
          <Link href="/admin" className="brand-mark">
            <BrandMark />
          </Link>
          {/* assinatura da casa: a linha do horizonte âmbar */}
          <span className="ash-horizon" aria-hidden="true" />
        </div>

        <nav className="ash-nav" aria-label="Navegação do painel">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={`ash-nav-item${active === item.key ? " is-active" : ""}`}
              aria-current={active === item.key ? "page" : undefined}
              data-tour={`nav-${item.key}`}
            >
              <span className="ash-nav-ico">{item.icon()}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <CompanySwitcher />

        <div className="ash-user">
          <span className="ash-user-name">{admin.name}</span>
          <span className="ash-user-role">{roleLabel(admin.role)}</span>
          {/* replay do tour guiado: discreto, mas sempre à mão (≥44px) */}
          <TourReplayButton className="ash-tour-replay" />
          <form action={logout}>
            <button className="btn-secondary ash-logout" type="submit">
              Sair
            </button>
          </form>
        </div>
      </aside>

      <AdminMobileNav
        items={NAV_ITEMS.map(({ key, href, label }) => ({ key, href, label }))}
        active={active}
        adminName={admin.name}
        multiCompany={multiCompany}
      />

      <div className="ash-main">
        {/* faixa do Termo de Adesão (cláusula 12): nova versão / aceite pendente */}
        {!semAvisoTermo && session && (
          <TermsBanner role={admin.role} companyId={session.companyId} />
        )}
        <main className="ash-content">
          {(title || actions) && (
            <header className="ash-head">
              <div>
                {title && <h1>{title}</h1>}
                {lede && <div className="ash-lede">{lede}</div>}
              </div>
              {actions && (
                <div className="ash-head-actions no-print">{actions}</div>
              )}
            </header>
          )}
          {children}
        </main>
      </div>

      {(active === "dashboard" || active === "configuracoes") && (
        <AdminTour role={admin.role} autoStart={tourPending} />
      )}
    </div>
  );
}
