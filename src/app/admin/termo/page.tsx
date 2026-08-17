import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requirePainelAccess } from "@/lib/auth/session";
import { BRAND } from "@/lib/brand";
import {
  TERMS_HISTORY,
  CURRENT_TERMS_VERSION,
  currentTerms,
  termsVersionNumber,
  termsEffectiveFrom,
  termsAguardandoVigencia,
  fmtDataBr,
} from "@/lib/termo/versoes";
import { estadoTermo } from "@/lib/termo/aceite";
import { termoHistorico } from "@/content/termos";
import { AdminShell } from "../AdminShell";
import { aceitarTermo } from "./actions";
import { FormComAviso } from "@/components/FormComAviso";
import { fmtDataHoraMin } from "@/lib/formato";

export const metadata = {
  title: "Termo de Adesão · Painel",
  robots: { index: false, follow: false },
};

// Página de aceite do Termo de Adesão no painel (cláusulas 12.4 e 12.6). É o
// INTERSTITIAL para o ADMIN quando há mudança material em vigor sem aceite
// (requireCompanyAccess manda para cá) e o destino do "Aceitar agora" do
// banner para versões não materiais. Por isso NÃO usa requireCompanyAccess
// (seria um loop): usa requirePainelAccess — login + conta em dia — e trata
// os dois casos com redirect próprio. GESTOR chega e vê só a situação.
//
// As recusas do aceite aparecem no próprio formulário, pelo estado devolvido
// pela action (antes vinham em `?erro=` e um dicionário aqui — Fase 2 §6).
//
// Ajuste preventivo do parecer jurídico de 17/08/2026 (§3.5): enquanto houver
// versão nova pendente, a página oferece o link para o texto integral da
// versão que a empresa aceitou (/termos/historico/vN), para comparação
// durante o prazo de deliberação.

export default async function TermoPage() {
  const acesso = await requirePainelAccess();
  if (!acesso.ok) {
    // Sessão ausente → login; conta bloqueada por cobrança → assinatura (a
    // mesma porta do guard das páginas).
    redirect(acesso.status === 401 ? "/admin/login" : "/admin/assinatura");
  }
  const admin = acesso.admin;

  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: { name: true, termsVersion: true, termsAcceptedAt: true },
  });
  if (!company) redirect("/admin/login");

  const estado = estadoTermo(company.termsVersion, company.termsAcceptedAt);
  const cur = currentTerms();
  const podeAceitar = admin.role === "ADMIN";
  const bloqueante = estado.materialEmVigor != null;

  // Versões entre a aceita e a vigente: é "o que muda" para esta empresa.
  const aceitaN = termsVersionNumber(company.termsVersion);
  const novidades = TERMS_HISTORY.filter(
    (t) => termsVersionNumber(t.version) > aceitaN,
  );

  // Versão aceita pela empresa, para comparar lado a lado com a nova: só
  // quando ela existe, não é a publicada e tem texto arquivado em
  // src/content/termos/ (as demais caem no histórico geral).
  const versaoAceita = company.termsVersion;
  const linkVersaoAceita =
    versaoAceita != null &&
    versaoAceita !== CURRENT_TERMS_VERSION &&
    termoHistorico(versaoAceita) != null
      ? `/termos/historico/${versaoAceita}`
      : null;

  const assuntoCancelamento = `Cancelamento — ${company.name} — não aceito o Termo de Adesão ${cur.version}`;
  const corpoCancelamento = [
    `Empresa: ${company.name}`,
    `Administrador: ${admin.name} (${admin.email})`,
    `Versão aceita atualmente: ${company.termsVersion ?? "nenhuma registrada"}`,
    "",
    `Não concordo com a versão ${cur.version} do Termo de Adesão e quero rescindir sem ônus (cláusula 12.5), com efeito ao final do ciclo pago vigente.`,
  ].join("\n");
  const mailtoCancelar = `mailto:${BRAND.contactEmail}?subject=${encodeURIComponent(assuntoCancelamento)}&body=${encodeURIComponent(corpoCancelamento)}`;

  return (
    <AdminShell
      admin={admin}
      active="none"
      title="Termo de Adesão"
      lede={
        <>
          {company.name} · versão aceita:{" "}
          <strong>{company.termsVersion ?? "nenhuma registrada"}</strong>
          {company.termsAcceptedAt && (
            <> em {fmtDataHoraMin(company.termsAcceptedAt)}</>
          )}
        </>
      }
      semAvisoTermo
    >
      <div style={{ maxWidth: 760 }}>
        {!estado.desatualizado ? (
          <div className="card">
            <h2 style={{ marginTop: 0 }}>
              Sua empresa está na versão mais recente
            </h2>
            <p>
              A versão <strong>{CURRENT_TERMS_VERSION}</strong> do Termo de
              Adesão (
              {termsAguardandoVigencia(cur)
                ? `vigente a partir de ${fmtDataBr(termsEffectiveFrom(cur))}`
                : `vigente desde ${fmtDataBr(termsEffectiveFrom(cur))}`}
              ) é a aceita por {company.name}
              {company.termsAcceptedAt && (
                <>
                  , em{" "}
                  <strong>{fmtDataHoraMin(company.termsAcceptedAt)}</strong>
                </>
              )}
              . O registro fica na trilha de auditoria da conta (cláusula 12.6).
            </p>
            <p style={{ marginBottom: 0 }}>
              <Link href="/termos">Ler o Termo vigente</Link> ·{" "}
              <Link href="/termos/historico">Histórico de versões</Link> ·{" "}
              <Link href="/admin">Voltar ao painel</Link>
            </p>
          </div>
        ) : (
          <>
            <section
              className={`notice${bloqueante ? " notice-warn" : ""}`}
              style={{ marginTop: 0 }}
              aria-label="Nova versão do Termo de Adesão"
            >
              <strong>
                Nova versão do Termo de Adesão: {cur.version}, vigente em{" "}
                {fmtDataBr(termsEffectiveFrom(cur))}.
              </strong>{" "}
              {bloqueante ? (
                <>
                  A versão {estado.materialEmVigor?.version} traz mudança
                  material (cláusula 12.4) e já está em vigor: o acesso do
                  administrador ao painel depende do aceite expresso abaixo. Até
                  o aceite, permanece aplicável a versão anteriormente aceita.
                </>
              ) : (
                <>
                  Esta versão não agrava obrigações da sua empresa (cláusula
                  12.3): passa a valer pelo uso continuado do serviço a partir
                  da vigência, sem exigir aceite. Se preferir, registre o aceite
                  expresso abaixo — ele fica na trilha de auditoria da conta.
                </>
              )}
            </section>

            <div className="card">
              <h2 style={{ marginTop: 0 }}>O que muda</h2>
              <ul>
                {novidades.map((t) => (
                  <li key={t.version}>
                    <strong>{t.version}</strong> (vigência{" "}
                    {fmtDataBr(termsEffectiveFrom(t))}
                    {t.material ? ", mudança material" : ""}): {t.summary}
                  </li>
                ))}
              </ul>
              <p className="muted" style={{ marginBottom: 0 }}>
                Texto integral:{" "}
                <Link href="/termos">
                  Termo de Adesão {cur.version} (o novo)
                </Link>
                {linkVersaoAceita && (
                  <>
                    {" · "}
                    <Link href={linkVersaoAceita}>
                      Ler a versão {versaoAceita} que sua empresa aceitou
                    </Link>
                  </>
                )}{" "}
                · <Link href="/termos/historico">histórico de versões</Link>{" "}
                (com o texto de cada versão anterior).
              </p>
            </div>

            {podeAceitar ? (
              <div className="card">
                <h2 style={{ marginTop: 0 }}>Aceite</h2>
                <FormComAviso acao={aceitarTermo}>
                  <label className="confirm-check">
                    <input type="checkbox" name="confirmo" required />
                    <span>
                      Li a versão {cur.version} do Termo de Adesão e declaro ser
                      representante autorizado de {company.name}, com poderes
                      para aceitá-la em nome da empresa. O aceite será
                      registrado com data, hora e versão.
                    </span>
                  </label>
                  <div style={{ marginTop: 16 }}>
                    <button type="submit" className="btn btn-beacon">
                      Li e aceito a versão {cur.version}
                    </button>
                  </div>
                </FormComAviso>
              </div>
            ) : (
              <div className="card">
                <h2 style={{ marginTop: 0 }}>Aceite</h2>
                <p style={{ marginBottom: 0 }}>
                  Só o <strong>administrador da conta</strong> pode aceitar a
                  nova versão do Termo. Você continua usando o painel
                  normalmente; avise o administrador para registrar o aceite.
                </p>
              </div>
            )}

            <div className="card">
              <h2 style={{ marginTop: 0 }}>Não aceito — quero cancelar</h2>
              <p>
                Se não concorda com a nova versão, sua empresa pode rescindir o
                contrato sem qualquer ônus até a data de vigência, com efeito ao
                final do ciclo pago vigente (cláusula 12.5). Nada é cancelado
                automaticamente por esta página: o pedido é feito ao nosso
                contato e você recebe a confirmação por e-mail. Os dados ficam
                disponíveis para exportação por 30 dias após o encerramento
                (cláusula 9.3).
              </p>
              <p style={{ marginBottom: 0 }}>
                <a className="btn btn-secondary" href={mailtoCancelar}>
                  Pedir o cancelamento por e-mail
                </a>{" "}
                <Link href="/admin/assinatura" style={{ marginLeft: 12 }}>
                  Ver minha assinatura
                </Link>
              </p>
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
