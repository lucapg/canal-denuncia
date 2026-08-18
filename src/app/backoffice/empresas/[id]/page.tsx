import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireBackoffice } from "@/lib/auth/backoffice";
import {
  ANNUAL_MONTHS_CHARGED,
  headcountRangeLabel,
  monthlyPriceForHeadcount,
  planLabel,
  STARTING_MONTHLY_PRICE,
} from "@/lib/billing/plans";
import {
  assinaturaVencida,
  mensalidadeParaSoma,
  resumoCondicaoDeFundador,
  rotuloDoCiclo,
  CARENCIA_DIAS,
  CICLOS_DE_COBRANCA,
  PRECO_FUNDADOR_MIN,
  PRECO_FUNDADOR_MAX,
} from "@/lib/billing/assinatura";
import { sinaisDeCadastro } from "@/lib/signup/sinais";
import {
  registrarAdesao,
  congelarRelatosParaUsuario,
  corrigirAssinatura,
  definirCondicaoDeFundador,
  removerCondicaoDeFundador,
  transferirTitularidadeDaConta,
  mudarStatusDaConta,
} from "./actions";
import { diaISO, listarEmissoesDaEmpresa } from "@/lib/relatorio-fiscalizacao";
import { RelatorioFiscalizacaoCards } from "./RelatorioFiscalizacaoCards";
import { FormComAviso } from "@/components/FormComAviso";
import { Notice } from "@/components/Notice";
import { fmtBRL, fmtData, fmtDataHora } from "@/lib/formato";

export const metadata = {
  title: "Backoffice · Empresa",
  robots: { index: false, follow: false },
};

// Mesma razão do /backoffice: sem isso o build pré-renderiza e congela o
// redirect de login (BACKOFFICE_PASSWORD não existe no build).
export const dynamic = "force-dynamic";

// Ações de assinatura registradas pela trilha de auditoria (para o histórico).
const BILLING_ACTIONS = [
  "TITULARIDADE_TRANSFERIDA",
  "CONTA_CONGELADA",
  "FUNDADOR_DEFINIDO",
  "FUNDADOR_REMOVIDO",
  "ADESAO_REGISTRADA",
  "ASSINATURA_RENOVADA",
  "ASSINATURA_CORRIGIDA",
  "CONTA_SUSPENSA",
  "CONTA_REATIVADA",
  "CONTA_CANCELADA",
];

function hojeISO(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Visão comercial de UMA empresa no backoffice: dados do cadastro, situação
// da assinatura e as ações manuais (registrar adesão/renovação, corrigir,
// suspender/reativar/cancelar) — o "gateway humano" enquanto não há gateway
// de pagamento.
//
// O resultado de cada ação aparece JUNTO DO FORMULÁRIO que a disparou, pelo
// estado devolvido pela server action (FormComAviso). Antes vinha na URL
// (`?msg=`/`?erro=`/`?rid=`) e era traduzido por dicionários aqui — Fase 2
// §6: estado em URL vaza no histórico e no Referer, e a mensagem reaparecia
// a cada recarga.
export default async function BackofficeEmpresaPage(props: {
  params: Promise<{ id: string }>;
}) {
  await requireBackoffice();
  const { id } = await props.params;

  const company = await prisma.company.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      cnpj: true,
      cnpjPorte: true,
      cnpjSituacao: true,
      plan: true,
      status: true,
      headcount: true,
      founderMonthlyPrice: true,
      founderPriceUntil: true,
      billingEmail: true,
      billingPhone: true,
      trialEndsAt: true,
      billingCycle: true,
      intendedBillingCycle: true,
      subscriptionStartedAt: true,
      subscriptionEndsAt: true,
      asaasSubscriptionId: true,
      termsAcceptedAt: true,
      termsVersion: true,
      createdAt: true,
    },
  });
  if (!company) notFound();

  // Relatório de verificação (Termo, cl. 8): emissões anteriores e o dia
  // do canal mais antigo (default do período — dias em horário de Brasília,
  // como o módulo exige).
  const [usuarios, emissoes, canalMaisAntigo] = await Promise.all([
    prisma.admin.findMany({
      where: { companyId: company.id },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, email: true, role: true },
    }),
    listarEmissoesDaEmpresa(company.id),
    prisma.channel.findFirst({
      where: { companyId: company.id },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
    }),
  ]);

  const audits = await prisma.auditLog.findMany({
    where: { companyId: company.id, action: { in: BILLING_ACTIONS } },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: { id: true, action: true, detail: true, createdAt: true },
  });

  const now = new Date();
  const vencida = assinaturaVencida(company, now);
  // O que a empresa paga de fato: a condição de fundador substitui a faixa.
  // O preço da FAIXA continua exibido à parte — é o dado de cadastro, e some
  // da tela se as duas linhas mostrarem o mesmo número.
  const mensal = mensalidadeParaSoma(company);
  const precoDaFaixa = monthlyPriceForHeadcount(company.headcount);
  const condicaoFundador = resumoCondicaoDeFundador(company, now);
  const sinais = sinaisDeCadastro(company);

  return (
    <main className="container-wide" style={{ maxWidth: 860, paddingTop: 24 }}>
      <p style={{ marginBottom: 4 }}>
        <Link href="/backoffice/empresas">← Empresas</Link>
      </p>
      <h1 style={{ marginTop: 0 }}>{company.name}</h1>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Cadastro e assinatura</h2>
        <div className="table-wrap">
          <table>
            <tbody>
              <tr>
                <th scope="row">CNPJ</th>
                <td>{company.cnpj ?? "—"}</td>
              </tr>
              <tr>
                <th scope="row">Porte (Receita)</th>
                <td>{company.cnpjPorte ?? "—"}</td>
              </tr>
              <tr>
                <th scope="row">Situação cadastral (Receita)</th>
                <td>
                  {company.cnpjSituacao ??
                    (company.cnpj
                      ? "não conferida no cadastro (Receita indisponível)"
                      : "—")}
                </td>
              </tr>
              <tr>
                <th scope="row">Sinais de atenção</th>
                <td>
                  {sinais.length > 0 ? `⚠ ${sinais.join("; ")}` : "nenhum"}
                </td>
              </tr>
              <tr>
                <th scope="row">Faixa declarada</th>
                <td>
                  {headcountRangeLabel(company.headcount)} —{" "}
                  {fmtBRL(precoDaFaixa)}/mês ou{" "}
                  {fmtBRL(precoDaFaixa * ANNUAL_MONTHS_CHARGED)}/ano
                </td>
              </tr>
              <tr>
                <th scope="row">Mensalidade cobrada</th>
                <td>
                  {fmtBRL(mensal)}/mês
                  {condicaoFundador ? " · condição de fundador" : ""}
                </td>
              </tr>
              <tr>
                <th scope="row">Plano (rótulo)</th>
                <td>{planLabel(company.plan)}</td>
              </tr>
              <tr>
                <th scope="row">Contato de cobrança</th>
                <td>
                  {company.billingEmail ?? "—"}
                  {company.billingPhone ? ` · ${company.billingPhone}` : ""}
                </td>
              </tr>
              <tr>
                <th scope="row">Status</th>
                <td>
                  <strong>{company.status}</strong>
                  {company.status === "TRIAL" && company.trialEndsAt
                    ? ` — teste até ${fmtData(company.trialEndsAt)}`
                    : ""}
                </td>
              </tr>
              <tr>
                <th scope="row">Ciclo de cobrança</th>
                <td style={{ textTransform: "capitalize" }}>
                  {rotuloDoCiclo(company.billingCycle)}
                </td>
              </tr>
              <tr>
                <th scope="row">Ciclo pretendido no cadastro</th>
                <td style={{ textTransform: "capitalize" }}>
                  {rotuloDoCiclo(company.intendedBillingCycle)}
                </td>
              </tr>
              <tr>
                <th scope="row">Vigência</th>
                <td>
                  {company.subscriptionEndsAt ? (
                    <>
                      {company.subscriptionStartedAt
                        ? `${fmtData(company.subscriptionStartedAt)} até `
                        : "até "}
                      <strong>{fmtData(company.subscriptionEndsAt)}</strong>
                      {vencida
                        ? ` — VENCIDA (painel bloqueia ${CARENCIA_DIAS} dias após o vencimento)`
                        : ""}
                    </>
                  ) : (
                    "sem adesão registrada"
                  )}
                </td>
              </tr>
              <tr>
                <th scope="row">Cadastro / aceite do termo</th>
                <td>
                  {fmtData(company.createdAt)}
                  {company.termsAcceptedAt
                    ? ` · termo aceito em ${fmtData(company.termsAcceptedAt)}`
                    : ""}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Registrar adesão / renovação</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Use ao confirmar o pagamento recebido pelo contato comercial: define o
          ciclo, calcula a validade (início + 1 mês ou + 12 meses) e marca a
          conta como <strong>ACTIVE</strong> — também reativa conta suspensa ou
          cancelada que voltou a pagar. Tudo fica na auditoria da empresa.
        </p>
        <FormComAviso
          acao={registrarAdesao}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            alignItems: "flex-end",
          }}
        >
          <input type="hidden" name="companyId" value={company.id} />
          <label>
            Ciclo
            <br />
            {/* Default: ciclo já registrado; sem registro, o pretendido do
                cadastro (a oferta que o cliente clicou na landing). */}
            <select
              name="ciclo"
              defaultValue={
                company.billingCycle ?? company.intendedBillingCycle ?? "MENSAL"
              }
              required
            >
              {CICLOS_DE_COBRANCA.map((c) => (
                <option key={c} value={c}>
                  {rotuloDoCiclo(c)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Início da vigência
            <br />
            <input
              type="date"
              name="inicio"
              defaultValue={hojeISO()}
              required
            />
          </label>
          <button type="submit" className="btn-beacon">
            Registrar e ativar
          </button>
        </FormComAviso>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Corrigir assinatura</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Ajuste manual de ciclo e/ou validade (erro de registro, acordo
          comercial). Não muda o status da conta.
        </p>
        <FormComAviso
          acao={corrigirAssinatura}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            alignItems: "flex-end",
          }}
        >
          <input type="hidden" name="companyId" value={company.id} />
          <label>
            Ciclo
            <br />
            <select
              name="ciclo"
              defaultValue={company.billingCycle ?? "MENSAL"}
              required
            >
              {CICLOS_DE_COBRANCA.map((c) => (
                <option key={c} value={c}>
                  {rotuloDoCiclo(c)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Válida até
            <br />
            <input
              type="date"
              name="validade"
              defaultValue={
                company.subscriptionEndsAt
                  ? company.subscriptionEndsAt.toISOString().slice(0, 10)
                  : ""
              }
              required
            />
          </label>
          <button type="submit" className="btn-secondary">
            Salvar correção
          </button>
        </FormComAviso>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Condição de fundador</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Mensalidade da carta-compromisso do Programa Fundador. Enquanto
          existir, é ela que o checkout cobra, que a empresa vê na página de
          assinatura e que entra no MRR —{" "}
          <strong>independentemente da faixa de colaboradores</strong>, porque a
          carta promete que crescer de porte não tira o preço. A data é o fim da
          proteção contra reajuste (24 meses, na carta atual): passada, nada
          muda sozinho — o reajuste pelo IPCA continua sendo ato manual.
        </p>
        <p style={{ marginTop: 0 }}>
          <strong>Hoje:</strong>{" "}
          {condicaoFundador ??
            `sem condição — paga a faixa (${fmtBRL(mensal)}/mês)`}
        </p>
        {company.asaasSubscriptionId && (
          <Notice style={{ marginBottom: 12 }}>
            Esta empresa <strong>já tem assinatura ativa no Asaas</strong>. O
            valor de lá não muda por gravar aqui: o novo preço só vale quando o
            cliente refizer o checkout (que recria a assinatura) ou quando você
            ajustar a assinatura no painel do Asaas. Enquanto os dois
            divergirem, um pagamento MENOR que o registrado aqui não ativa a
            conta — o webhook recusa.
          </Notice>
        )}
        <FormComAviso
          acao={definirCondicaoDeFundador}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            alignItems: "flex-end",
          }}
        >
          <input type="hidden" name="companyId" value={company.id} />
          <label>
            Mensalidade (R$)
            <br />
            <input
              type="number"
              name="preco"
              min={PRECO_FUNDADOR_MIN}
              max={PRECO_FUNDADOR_MAX}
              step={1}
              defaultValue={
                company.founderMonthlyPrice ?? STARTING_MONTHLY_PRICE
              }
              required
              style={{ width: 120 }}
            />
          </label>
          <label>
            Sem reajuste até
            <br />
            <input
              type="date"
              name="semReajusteAte"
              defaultValue={
                company.founderPriceUntil
                  ? company.founderPriceUntil.toISOString().slice(0, 10)
                  : ""
              }
            />
          </label>
          <button type="submit" className="btn-secondary">
            Salvar condição
          </button>
        </FormComAviso>
        {company.founderMonthlyPrice != null && (
          <FormComAviso
            acao={removerCondicaoDeFundador}
            style={{ marginTop: 12 }}
          >
            <input type="hidden" name="companyId" value={company.id} />
            <button type="submit" className="btn-secondary">
              Remover condição (volta à faixa)
            </button>
          </FormComAviso>
        )}
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Reivindicação de conta</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Cláusula 4.4 do Termo (vigente em 17/09/2026). Passo a passo completo
          em <code>docs/reivindicacao-de-conta.md</code> — leia antes, sobretudo
          o contraditório de 5 dias úteis e a documentação exigida.{" "}
          <strong>
            O novo representante não pode ver o conteúdo dos relatos anteriores
          </strong>
          : quem criou a conta pode ser denunciante ou denunciado. Transferir
          por aqui já congela tudo o que existe antes de dar qualquer acesso; a
          nova gestão recebe a trilha e o relatório de metadados, emitido no
          card acima.
        </p>

        <div className="table-wrap" style={{ marginBottom: 16 }}>
          <table>
            <thead>
              <tr>
                <th>Usuário</th>
                <th>E-mail</th>
                <th>Papel</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.length === 0 ? (
                <tr>
                  <td colSpan={3} className="muted">
                    Nenhum usuário nesta conta.
                  </td>
                </tr>
              ) : (
                usuarios.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.role}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <h3 style={{ marginBottom: 4 }}>Transferir titularidade</h3>
        <p className="muted" style={{ marginTop: 0 }}>
          Cria o acesso do representante legal comprovado e marca a conta como
          reivindicada: <strong>todo relato anterior a este momento</strong>{" "}
          fica fora do alcance dele — e de qualquer usuário que ele venha a
          criar. A pessoa define a senha por &ldquo;Esqueci minha senha&rdquo;.
          Revogar os acessos atuais remove <strong>todos</strong> os usuários da
          conta, inclusive gestores que possam ser legítimos, junto com as
          sessões abertas — é irreversível, por isso vem desmarcado: confira a
          lista acima antes.
        </p>
        <FormComAviso
          acao={transferirTitularidadeDaConta}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            alignItems: "flex-end",
          }}
        >
          <input type="hidden" name="companyId" value={company.id} />
          <label>
            Nome do representante
            <br />
            <input type="text" name="nome" required minLength={2} />
          </label>
          <label>
            E-mail
            <br />
            <input type="email" name="email" required />
          </label>
          <label
            style={{ display: "flex", alignItems: "center", gap: 6 }}
            title="Remove os vínculos atuais e encerra as sessões deles"
          >
            <input type="checkbox" name="revogarAtuais" />
            Revogar acessos atuais
          </label>
          <button type="submit" className="btn-secondary">
            Transferir
          </button>
        </FormComAviso>

        {usuarios.length > 0 && (
          <>
            <h3 style={{ marginBottom: 4, marginTop: 20 }}>
              Congelar relatos para um usuário existente
            </h3>
            <p className="muted" style={{ marginTop: 0 }}>
              Para quando o acesso já foi criado antes desta ferramenta, ou
              quando a empresa titular indicou alguém que já está na conta.
            </p>
            <FormComAviso
              acao={congelarRelatosParaUsuario}
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 12,
                alignItems: "flex-end",
              }}
            >
              <input type="hidden" name="companyId" value={company.id} />
              <label>
                Usuário
                <br />
                <select name="adminId" required defaultValue="">
                  <option value="" disabled>
                    Selecione…
                  </option>
                  {usuarios.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} — {u.email}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" className="btn-secondary">
                Congelar relatos anteriores
              </button>
            </FormComAviso>
          </>
        )}
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Suspender / cancelar</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Suspender bloqueia o painel da empresa na hora (o canal do denunciante
          segue no ar, sempre). Cancelar registra o desfecho comercial. Reativar
          volta a conta para ACTIVE sem mexer na vigência.
        </p>
        {/* Um formulário para as três ações (o botão diz qual pelo
            name="acao"): assim o aviso na tela é sempre o do último clique. */}
        <FormComAviso
          acao={mudarStatusDaConta}
          style={{ display: "flex", flexWrap: "wrap", gap: 12 }}
        >
          <input type="hidden" name="companyId" value={company.id} />
          <button
            type="submit"
            name="acao"
            value="suspender"
            className="btn-danger"
          >
            Suspender conta
          </button>
          <button
            type="submit"
            name="acao"
            value="reativar"
            className="btn-secondary"
          >
            Reativar (ACTIVE)
          </button>
          <button
            type="submit"
            name="acao"
            value="cancelar"
            className="btn-secondary"
          >
            Cancelar conta
          </button>
        </FormComAviso>
      </div>

      <RelatorioFiscalizacaoCards
        companyId={company.id}
        termsVersion={company.termsVersion}
        inicioPadrao={diaISO(canalMaisAntigo?.createdAt ?? company.createdAt)}
        fimPadrao={diaISO(now)}
        emissoes={emissoes}
      />

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Histórico de assinatura</h2>
        {audits.length === 0 ? (
          <p className="muted" style={{ marginBottom: 0 }}>
            Nenhum registro ainda — as ações desta página aparecem aqui.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Quando</th>
                  <th>Ação</th>
                  <th>Detalhe</th>
                </tr>
              </thead>
              <tbody>
                {audits.map((a) => (
                  <tr key={a.id}>
                    <td>{fmtDataHora(a.createdAt)}</td>
                    <td>{a.action}</td>
                    <td>{a.detail ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
