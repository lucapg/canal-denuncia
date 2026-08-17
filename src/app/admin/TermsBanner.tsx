import Link from "next/link";
import { cookies } from "next/headers";
import { estadoTermoDaEmpresa, TERMS_NOTICE_COOKIE } from "@/lib/termo/aceite";
import {
  CURRENT_TERMS_VERSION,
  currentTerms,
  fmtDataBr,
  termsEffectiveFrom,
} from "@/lib/termo/versoes";
import { dispensarAvisoTermo } from "./termo/actions";

// Faixa do Termo de Adesão no topo do painel (cláusula 12). Não bloqueia:
// - ADMIN com versão anterior à vigente: "Nova versão vN (vigente em …):
//   resumo — Ler o que mudou · Aceitar agora · Entendi". "Entendi" guarda a
//   dispensa em cookie por 30 dias (por versão). Some ao aceitar.
// - GESTOR só vê aviso quando há mudança MATERIAL em vigor sem aceite (o
//   ADMIN está no interstitial /admin/termo): não tem poder de aceitar, então
//   nada de banner no caso comum.
// Server component; os botões são forms de server action (funcionam sem JS).
export async function TermsBanner({
  role,
  companyId,
}: {
  role: string;
  companyId: string;
}) {
  const estado = await estadoTermoDaEmpresa(companyId);

  if (role !== "ADMIN") {
    if (!estado.materialEmVigor) return null;
    return (
      <div className="ash-terms ash-terms-gestor" role="status">
        <p className="ash-terms-text">
          <strong>Termo de Adesão:</strong> o administrador da conta precisa
          aceitar a nova versão ({estado.materialEmVigor.version}) do Termo de
          Adesão. O painel segue funcionando normalmente até lá.{" "}
          <Link href="/termos/historico">Ver o que mudou</Link>
        </p>
      </div>
    );
  }

  if (!estado.desatualizado) return null;
  const dispensado =
    (await cookies()).get(TERMS_NOTICE_COOKIE)?.value === CURRENT_TERMS_VERSION;
  if (dispensado) return null;

  const cur = currentTerms();
  return (
    <div className="ash-terms" role="status">
      <p className="ash-terms-text">
        <strong>
          Nova versão do Termo de Adesão ({cur.version}, vigente em{" "}
          {fmtDataBr(termsEffectiveFrom(cur))}):
        </strong>{" "}
        {cur.summary}
      </p>
      <div className="ash-terms-actions">
        <Link
          href="/termos/historico"
          className="btn btn-secondary btn-compact"
        >
          Ler o que mudou
        </Link>
        <Link href="/admin/termo" className="btn btn-beacon btn-compact">
          Aceitar agora
        </Link>
        <form action={dispensarAvisoTermo}>
          <button type="submit" className="ash-terms-dismiss">
            Entendi
          </button>
        </form>
      </div>
    </div>
  );
}
