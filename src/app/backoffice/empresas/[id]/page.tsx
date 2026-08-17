import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireBackoffice } from "@/lib/backoffice";
import {
  ANNUAL_MONTHS_CHARGED,
  headcountRangeLabel,
  monthlyPriceForHeadcount,
  planLabel,
} from "@/lib/plans";
import {
  assinaturaVencida,
  cycleLabel,
  GRACE_DAYS,
  SUBSCRIPTION_CYCLES,
} from "@/lib/billing";
import { sinaisDeCadastro } from "@/lib/signup-signals";
import {
  registrarAdesao,
  corrigirAssinatura,
  suspenderConta,
  reativarConta,
  cancelarConta,
} from "./actions";
import { publicBaseUrl } from "@/lib/public-url";
import {
  diaISO,
  listarEmissoesDaEmpresa,
  type CodigoErroRelatorio,
} from "@/lib/relatorio-fiscalizacao";
import {
  NoticeEmissao,
  RelatorioFiscalizacaoCards,
} from "./RelatorioFiscalizacaoCards";
import type { ErroFormularioRelatorio } from "./relatorios/actions";

export const metadata = {
  title: "Backoffice · Empresa",
  robots: { index: false, follow: false },
};

// Mesma razão do /backoffice: sem isso o build pré-renderiza e congela o
// redirect de login (BACKOFFICE_PASSWORD não existe no build).
export const dynamic = "force-dynamic";

const MSGS: Record<string, string> = {
  adesao: "Adesão registrada — conta ativa e vigência calculada.",
  renovada: "Renovação registrada — nova vigência calculada.",
  corrigida: "Assinatura corrigida.",
  suspensa: "Conta suspensa — painel da empresa bloqueado.",
  reativada: "Conta reativada.",
  cancelada: "Conta marcada como cancelada.",
  semmudanca: "Nada a fazer: a conta já estava nesse status.",
  invalido: "Dados inválidos — confira ciclo e data e tente de novo.",
  // Relatório de verificação à fiscalização (Termo v9, cl. 8). "rel-emitido"
  // não entra aqui: vira o aviso com código/links (RelatorioFiscalizacaoCards).
  "rel-revogado":
    "Relatório de verificação revogado — /verificar passa a informar a revogação.",
};

// Erros da emissão/revogação (?msg=rel-erro&erro=<codigo>): a action só
// devolve o código; o texto pt-BR nasce aqui (whitelist, nada refletido).
const ERROS_RELATORIO: Record<
  CodigoErroRelatorio | ErroFormularioRelatorio,
  string
> = {
  TERMO_SEM_CLAUSULA_8:
    "Emissão recusada: a empresa aceitou um Termo de Adesão anterior ao v9, sem a cláusula 8 (relatório à fiscalização).",
  PERIODO_INVALIDO:
    "Período inválido: informe início e fim (AAAA-MM-DD), com início até o fim e fim não futuro (horário de Brasília).",
  DADOS_INVALIDOS:
    "Dados inválidos: preencha o tipo de solicitante, a identificação e o destinatário (até 300 caracteres cada).",
  EMPRESA_NAO_ENCONTRADA: "Empresa não encontrada.",
  CONTEUDO_NAO_PERMITIDO:
    "Emissão ABORTADA pela guarda de metadados: o snapshot continha texto fora do vocabulário permitido. Nada foi gravado — trate como bug e não emita até apurar.",
  RELATORIO_NAO_ENCONTRADO: "Relatório não encontrado para esta empresa.",
  JA_REVOGADO: "Este relatório já estava revogado.",
  MOTIVO_OBRIGATORIO: "Informe o motivo da revogação.",
  CONFIRMACAO_OBRIGATORIA:
    "Marque a confirmação de amparo na cláusula 8 para emitir.",
  INESPERADO:
    "Falha inesperada ao processar o relatório — veja o log do servidor. Nada foi gravado.",
};

// Ações de assinatura registradas pela trilha de auditoria (para o histórico).
const BILLING_ACTIONS = [
  "ADESAO_REGISTRADA",
  "ASSINATURA_RENOVADA",
  "ASSINATURA_CORRIGIDA",
  "CONTA_SUSPENSA",
  "CONTA_REATIVADA",
  "CONTA_CANCELADA",
];

function fmtData(d: Date): string {
  return d.toLocaleDateString("pt-BR");
}

function fmtBRL(v: number): string {
  return `R$ ${v.toLocaleString("pt-BR")}`;
}

function hojeISO(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Visão comercial de UMA empresa no backoffice: dados do cadastro, situação
// da assinatura e as ações manuais (registrar adesão/renovação, corrigir,
// suspender/reativar/cancelar) — o "gateway humano" enquanto não há gateway
// de pagamento.
export default async function BackofficeEmpresaPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireBackoffice();
  const { id } = await props.params;
  const sp = await props.searchParams;
  const erroRelatorio =
    sp.msg === "rel-erro" && typeof sp.erro === "string"
      ? (ERROS_RELATORIO[sp.erro as keyof typeof ERROS_RELATORIO] ??
        ERROS_RELATORIO.INESPERADO)
      : undefined;
  const msg = typeof sp.msg === "string" ? MSGS[sp.msg] : undefined;
  const ridEmitido =
    sp.msg === "rel-emitido" && typeof sp.rid === "string" ? sp.rid : null;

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
      billingEmail: true,
      billingPhone: true,
      trialEndsAt: true,
      billingCycle: true,
      intendedBillingCycle: true,
      subscriptionStartedAt: true,
      subscriptionEndsAt: true,
      termsAcceptedAt: true,
      termsVersion: true,
      createdAt: true,
    },
  });
  if (!company) notFound();

  // Relatório de verificação (Termo v9, cl. 8): emissões anteriores, base
  // pública para o link /verificar e o dia do canal mais antigo (default do
  // período — dias em horário de Brasília, como o módulo exige).
  const [emissoes, urlBase, canalMaisAntigo] = await Promise.all([
    listarEmissoesDaEmpresa(company.id),
    publicBaseUrl(),
    prisma.channel.findFirst({
      where: { companyId: company.id },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
    }),
  ]);
  const recemEmitida = ridEmitido
    ? (emissoes.find((e) => e.id === ridEmitido) ?? null)
    : null;

  const audits = await prisma.auditLog.findMany({
    where: { companyId: company.id, action: { in: BILLING_ACTIONS } },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: { id: true, action: true, detail: true, createdAt: true },
  });

  const now = new Date();
  const vencida = assinaturaVencida(company, now);
  const mensal = monthlyPriceForHeadcount(company.headcount);
  const sinais = sinaisDeCadastro(company);

  return (
    <main className="container-wide" style={{ maxWidth: 860, paddingTop: 24 }}>
      <p style={{ marginBottom: 4 }}>
        <Link href="/backoffice/empresas">← Empresas</Link>
      </p>
      <h1 style={{ marginTop: 0 }}>{company.name}</h1>

      {msg && (
        <div className="notice" style={{ marginBottom: 16 }}>
          {msg}
        </div>
      )}
      {erroRelatorio && (
        <div
          className="notice notice-warn"
          role="alert"
          style={{ marginBottom: 16 }}
        >
          {erroRelatorio}
        </div>
      )}
      {recemEmitida && (
        <NoticeEmissao
          companyId={company.id}
          emissao={recemEmitida}
          urlBase={urlBase}
        />
      )}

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
                  {headcountRangeLabel(company.headcount)} — {fmtBRL(mensal)}
                  /mês ou {fmtBRL(mensal * ANNUAL_MONTHS_CHARGED)}/ano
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
                  {cycleLabel(company.billingCycle)}
                </td>
              </tr>
              <tr>
                <th scope="row">Ciclo pretendido no cadastro</th>
                <td style={{ textTransform: "capitalize" }}>
                  {cycleLabel(company.intendedBillingCycle)}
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
                        ? ` — VENCIDA (painel bloqueia ${GRACE_DAYS} dias após o vencimento)`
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
        <form
          action={registrarAdesao}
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
              {SUBSCRIPTION_CYCLES.map((c) => (
                <option key={c} value={c}>
                  {cycleLabel(c)}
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
        </form>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Corrigir assinatura</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Ajuste manual de ciclo e/ou validade (erro de registro, acordo
          comercial). Não muda o status da conta.
        </p>
        <form
          action={corrigirAssinatura}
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
              {SUBSCRIPTION_CYCLES.map((c) => (
                <option key={c} value={c}>
                  {cycleLabel(c)}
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
        </form>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Suspender / cancelar</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Suspender bloqueia o painel da empresa na hora (o canal do denunciante
          segue no ar, sempre). Cancelar registra o desfecho comercial. Reativar
          volta a conta para ACTIVE sem mexer na vigência.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <form action={suspenderConta}>
            <input type="hidden" name="companyId" value={company.id} />
            <button type="submit" className="btn-danger">
              Suspender conta
            </button>
          </form>
          <form action={reativarConta}>
            <input type="hidden" name="companyId" value={company.id} />
            <button type="submit" className="btn-secondary">
              Reativar (ACTIVE)
            </button>
          </form>
          <form action={cancelarConta}>
            <input type="hidden" name="companyId" value={company.id} />
            <button type="submit" className="btn-secondary">
              Cancelar conta
            </button>
          </form>
        </div>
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
                    <td>{a.createdAt.toLocaleString("pt-BR")}</td>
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
