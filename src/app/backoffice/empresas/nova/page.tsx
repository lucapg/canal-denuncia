import { redirect } from "next/navigation";
import Link from "next/link";
import { isBackofficeSession } from "@/lib/backoffice";
import { ENTERPRISE_HEADCOUNT, HEADCOUNT_RANGES } from "@/lib/plans";
import { NovaEmpresaForm } from "./NovaEmpresaForm";

export const metadata = {
  title: "Backoffice · Cadastrar empresa",
  robots: { index: false, follow: false },
};

// Mesma razão do /backoffice: sem isso o build pré-renderiza e congela o
// redirect de login (BACKOFFICE_PASSWORD não existe no build).
export const dynamic = "force-dynamic";

// Cadastro manual de empresa pelo backoffice — substitui o terminal
// (npm run company:create) mantendo o mesmo provisionamento compartilhado.
export default async function NovaEmpresaPage() {
  if (!(await isBackofficeSession())) redirect("/backoffice/login");

  return (
    <main className="container-wide" style={{ maxWidth: 760, paddingTop: 24 }}>
      <p style={{ marginBottom: 4 }}>
        <Link href="/backoffice/empresas">← Empresas</Link>
      </p>
      <h1 style={{ marginTop: 0 }}>Cadastrar empresa</h1>
      <p className="muted">
        Onboarding manual (o mesmo do <code>npm run company:create</code>, sem
        terminal): cria a empresa com slug público não óbvio, o canal
        &quot;Principal&quot; e o primeiro administrador — que recebe convite
        por e-mail para definir a própria senha. As faixas são as mesmas do
        cadastro self-service.
      </p>

      <NovaEmpresaForm
        ranges={HEADCOUNT_RANGES}
        enterprise={ENTERPRISE_HEADCOUNT}
      />
    </main>
  );
}
