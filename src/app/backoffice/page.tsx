import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { isBackofficeSession } from "@/lib/backoffice";
import {
  monthlyPriceForHeadcount,
  planLabel,
  porteConflitaComHeadcount,
  headcountRangeLabel,
  PRICE_TIERS,
} from "@/lib/plans";
import {
  discoInfo,
  cargaInfo,
  memoriaInfo,
  fmtGB,
  DISCO_ATENCAO_PCT,
  CARGA_ATENCAO,
  MEM_ATENCAO_PCT,
} from "@/lib/infra";
import {
  churn,
  acumuladoPorMes,
  diasRestantes,
  proximoAniversario,
  histogramaPorHora,
  histogramaPorDiaSemana,
} from "@/lib/backoffice-metrics";
import {
  BarChart,
  LineChart,
  HBars,
  Tile,
  InfraTile,
  TrialBar,
  COLOR_EMPRESAS,
  COLOR_DENUNCIAS,
  COLOR_ATIVIDADE,
  COLOR_RECEITA,
} from "./charts";
import { sinaisDeCadastro } from "@/lib/signup-signals";
import { logoutBackoffice } from "./actions";

export const metadata = {
  title: "Backoffice · Métricas",
  robots: { index: false, follow: false },
};

// Sem isso, o build no Docker (onde BACKOFFICE_PASSWORD não existe) pré-renderiza
// a página estaticamente: isBackofficeSession() devolve false ANTES de tocar em
// cookies(), o Next congela o redirect e o backoffice fica inacessível em produção.
export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKS = 12;
// Janela de "renovação próxima": aniversários de contrato nos próximos 45 dias.
const RENOVACAO_DIAS = 45;

// Segunda-feira 00:00 da semana de uma data (semanas do gráfico).
function weekStart(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = (x.getDay() + 6) % 7; // 0 = segunda
  x.setDate(x.getDate() - dow);
  return x;
}

function weeklyBuckets(dates: Date[]): { label: string; value: number }[] {
  const start = weekStart(new Date());
  const buckets: { key: number; label: string; value: number }[] = [];
  for (let i = WEEKS - 1; i >= 0; i--) {
    const s = new Date(start.getTime() - i * 7 * DAY_MS);
    buckets.push({
      key: s.getTime(),
      label: `${String(s.getDate()).padStart(2, "0")}/${String(s.getMonth() + 1).padStart(2, "0")}`,
      value: 0,
    });
  }
  const first = buckets[0].key;
  for (const d of dates) {
    const k = weekStart(d).getTime();
    if (k < first) continue;
    const b = buckets.find((x) => x.key === k);
    if (b) b.value += 1;
  }
  return buckets.map(({ label, value }) => ({ label, value }));
}

function fmtBRL(v: number): string {
  return `R$ ${v.toLocaleString("pt-BR")}`;
}

function fmtData(d: Date): string {
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
}

export default async function BackofficePage() {
  if (!(await isBackofficeSession())) redirect("/backoffice/login");

  const now = Date.now();
  const d30 = new Date(now - 30 * DAY_MS);
  const d7fwd = new Date(now + 7 * DAY_MS);

  const [companies, reports, pendings, auditoria30, disco, memoria] =
    await Promise.all([
      prisma.company.findMany({
        select: {
          id: true,
          name: true,
          cnpj: true,
          plan: true,
          status: true,
          headcount: true,
          cnpjPorte: true,
          cnpjSituacao: true,
          billingEmail: true,
          trialEndsAt: true,
          termsAcceptedAt: true,
          billingCycle: true,
          subscriptionStartedAt: true,
          subscriptionEndsAt: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.report.findMany({ select: { createdAt: true } }),
      prisma.pendingSignup.findMany({
        select: { createdAt: true, consumedAt: true },
      }),
      // Histograma de acessos: reaproveita a trilha de auditoria que o produto
      // já grava (sem IP/user-agent por desenho) — nenhuma coleta nova.
      prisma.auditLog.findMany({
        where: { createdAt: { gte: d30 } },
        select: { createdAt: true },
      }),
      discoInfo(),
      memoriaInfo(),
    ]);
  const carga = cargaInfo();

  const novas30 = companies.filter((c) => c.createdAt >= d30).length;
  const trials = companies.filter((c) => c.status === "TRIAL");
  const ativas = companies.filter((c) => c.status === "ACTIVE");
  const trialsExpirando = trials.filter(
    (c) =>
      c.trialEndsAt && c.trialEndsAt.getTime() > now && c.trialEndsAt <= d7fwd,
  );
  // Preço vem da faixa de colaboradores (não do plano, que é único).
  const mrrAtivo = ativas.reduce(
    (s, c) => s + monthlyPriceForHeadcount(c.headcount),
    0,
  );
  const mrrPotencial = trials.reduce(
    (s, c) => s + monthlyPriceForHeadcount(c.headcount),
    0,
  );
  const denuncias30 = reports.filter((r) => r.createdAt >= d30).length;

  // Churn (definição em src/lib/backoffice-metrics.ts, resumida no tooltip).
  const ch = churn(companies, new Date(now));
  const churnTooltip =
    "Perdida = empresa cancelada/suspensa ou trial que venceu sem virar pagante. " +
    "Taxa = perdidas ÷ (ativas + perdidas); trials em andamento ficam fora da conta.";

  // Funil do double opt-in (30 dias): iniciados x confirmados.
  const pend30 = pendings.filter((p) => p.createdAt >= d30);
  const confirmados30 = pend30.filter((p) => p.consumedAt).length;
  const taxaConfirm =
    pend30.length > 0
      ? `${Math.round((confirmados30 / pend30.length) * 100)}%`
      : "—";

  // MRR por faixa de colaboradores (só pagantes).
  const mrrPorFaixa = PRICE_TIERS.map((t) => {
    const doTier = ativas.filter(
      (c) => monthlyPriceForHeadcount(c.headcount) === t.monthly,
    );
    return {
      label: `${t.label} (${doTier.length})`,
      value: doTier.length * t.monthly,
    };
  });

  const porPlano = ["UNICO", "ESSENCIAL", "CRESCIMENTO", "SOB_MEDIDA"]
    .map((p) => ({
      label: planLabel(p),
      value: companies.filter((c) => c.plan === p).length,
    }))
    .filter((p) => p.value > 0);

  // Trials com contagem regressiva (inclui vencidos ainda não convertidos).
  const trialsDetalhe = trials
    .filter((c) => c.trialEndsAt)
    .map((c) => ({
      ...c,
      fim: c.trialEndsAt as Date,
      dias: diasRestantes(c.trialEndsAt as Date, new Date(now)),
    }))
    .sort((a, b) => a.dias - b.dias);

  // Renovações próximas: com adesão registrada no backoffice, o vencimento é
  // a validade real (subscriptionEndsAt) — inclusive vencidas dentro da
  // carência, que aparecem com dias negativos. Sem registro (contas antigas),
  // cai na aproximação de sempre: aniversário do aceite do termo/cadastro.
  const renovacoes = ativas
    .map((c) => {
      const base = c.subscriptionStartedAt ?? c.termsAcceptedAt ?? c.createdAt;
      const renovaEm =
        c.subscriptionEndsAt ?? proximoAniversario(base, new Date(now));
      return {
        ...c,
        base,
        renovaEm,
        estimado: c.subscriptionEndsAt == null,
        dias: diasRestantes(renovaEm, new Date(now)),
      };
    })
    .filter((c) => c.dias <= RENOVACAO_DIAS)
    .sort((a, b) => a.dias - b.dias);

  const divergentes = companies.filter((c) =>
    porteConflitaComHeadcount(c.cnpjPorte, c.headcount),
  );
  const recentes = companies.slice(0, 10);

  const datasAuditoria = auditoria30.map((a) => a.createdAt);

  return (
    <main className="container-wide" style={{ paddingTop: 24 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
        }}
      >
        <h1>Backoffice</h1>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <Link className="btn btn-secondary btn-compact" href="/backoffice/empresas">
            Empresas
          </Link>
          <form action={logoutBackoffice}>
            <button type="submit" className="btn-secondary">
              Sair
            </button>
          </form>
        </div>
      </div>

      {/* Saúde da VPS (o backoffice roda na própria máquina de produção). */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
          marginTop: 8,
        }}
      >
        <InfraTile
          label="Disco (volume dos dados)"
          value={
            disco
              ? `${disco.livrePct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% livre`
              : "sem leitura"
          }
          nivel={disco?.nivel ?? "atencao"}
          detail={
            disco
              ? `${fmtGB(disco.livreBytes)} livres de ${fmtGB(disco.totalBytes)} em ${disco.caminho}`
              : "statfs indisponível nesta plataforma"
          }
          tooltip={`Atenção abaixo de ${DISCO_ATENCAO_PCT}% livre no volume do banco e dos anexos.`}
        />
        <InfraTile
          label="Carga da CPU (load 5 min)"
          value={`${carga.load5.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} / ${carga.cpus} CPU${carga.cpus > 1 ? "s" : ""}`}
          nivel={carga.nivel}
          detail={`1 min ${carga.load1.toFixed(2)} · 15 min ${carga.load15.toFixed(2)}`}
          tooltip={`Atenção quando o load de 5 min passa de ${CARGA_ATENCAO} por CPU (fila de processamento).`}
        />
        <InfraTile
          label="Memória em uso"
          value={`${memoria.usadaPct.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%`}
          nivel={memoria.nivel}
          detail={`${fmtGB(memoria.disponivelBytes)} disponíveis de ${fmtGB(memoria.totalBytes)}`}
          tooltip={`Atenção acima de ${MEM_ATENCAO_PCT}% em uso (MemAvailable do kernel, conta o cache liberável).`}
        />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: 12,
          marginTop: 12,
        }}
      >
        <Tile
          label="Empresas cadastradas"
          value={String(companies.length)}
          hint={`+${novas30} nos últimos 30 dias`}
        />
        <Tile
          label="MRR ativo"
          value={fmtBRL(mrrAtivo)}
          hint={`faturamento mensal contratado · ${ativas.length} pagante(s)`}
        />
        <Tile
          label="MRR potencial (trials)"
          value={fmtBRL(mrrPotencial)}
          hint={`${trials.length} trial(s) em andamento`}
        />
        <Tile
          label="Trials expirando em 7 dias"
          value={String(trialsExpirando.length)}
          hint="hora de conversar sobre conversão"
        />
        <Tile
          label="Churn"
          value={ch.taxa != null ? `${Math.round(ch.taxa * 100)}%` : "—"}
          hint={`${ch.perdidas} perdida(s) de ${ch.base} com desfecho (passe o mouse p/ definição)`}
          tooltip={churnTooltip}
        />
        <Tile
          label="Denúncias (total)"
          value={String(reports.length)}
          hint={`${denuncias30} nos últimos 30 dias`}
        />
        <Tile
          label="Confirmação de e-mail (30d)"
          value={taxaConfirm}
          hint={`${confirmados30} de ${pend30.length} cadastros iniciados`}
        />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 12,
          marginTop: 12,
        }}
      >
        <div className="card" style={{ margin: 0 }}>
          <h2 style={{ marginTop: 0 }}>Empresas — total acumulado</h2>
          <LineChart
            data={acumuladoPorMes(
              companies.map((c) => c.createdAt),
              12,
              new Date(now),
            )}
            color={COLOR_EMPRESAS}
            title="Total acumulado de empresas cadastradas por mês, últimos 12 meses"
            titlePrefix="Até "
          />
        </div>
        <div className="card" style={{ margin: 0 }}>
          <h2 style={{ marginTop: 0 }}>Cadastros por semana</h2>
          <BarChart
            data={weeklyBuckets(companies.map((c) => c.createdAt))}
            color={COLOR_EMPRESAS}
            title="Empresas cadastradas por semana, últimas 12 semanas"
            titlePrefix="Semana de "
          />
        </div>
        <div className="card" style={{ margin: 0 }}>
          <h2 style={{ marginTop: 0 }}>Denúncias por semana</h2>
          <BarChart
            data={weeklyBuckets(reports.map((r) => r.createdAt))}
            color={COLOR_DENUNCIAS}
            title="Denúncias registradas por semana, últimas 12 semanas"
            titlePrefix="Semana de "
          />
        </div>
        <div className="card" style={{ margin: 0 }}>
          <h2 style={{ marginTop: 0 }}>MRR por faixa de colaboradores</h2>
          <HBars data={mrrPorFaixa} color={COLOR_RECEITA} fmt={fmtBRL} />
          <p className="muted" style={{ fontSize: "0.78rem", marginBottom: 0 }}>
            Somente empresas pagantes; entre parênteses, quantas em cada faixa.
          </p>
        </div>
      </div>

      {/* Pico de uso: derivado da trilha de auditoria que já existe (denúncias,
          chat, ações do painel) — sem coleta nova, sem IP, sem identidade. */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 12,
          marginTop: 12,
        }}
      >
        <div className="card" style={{ margin: 0 }}>
          <h2 style={{ marginTop: 0 }}>Atividade por hora do dia (30d)</h2>
          <BarChart
            data={histogramaPorHora(datasAuditoria)}
            color={COLOR_ATIVIDADE}
            title="Eventos da trilha de auditoria por hora do dia, últimos 30 dias, horário de Brasília"
            labelEvery={3}
          />
        </div>
        <div className="card" style={{ margin: 0 }}>
          <h2 style={{ marginTop: 0 }}>Atividade por dia da semana (30d)</h2>
          <BarChart
            data={histogramaPorDiaSemana(datasAuditoria)}
            color={COLOR_ATIVIDADE}
            title="Eventos da trilha de auditoria por dia da semana, últimos 30 dias"
            labelEvery={1}
          />
        </div>
        <div className="card" style={{ margin: 0, alignSelf: "start" }}>
          <h2 style={{ marginTop: 0 }}>Sobre estes horários</h2>
          <p className="muted" style={{ marginBottom: 0, fontSize: "0.85rem" }}>
            Fonte: eventos da trilha de auditoria dos últimos 30 dias (
            {datasAuditoria.length} evento(s): logins, denúncias, mensagens e
            ações do painel), em horário de Brasília. Nenhuma coleta nova — a
            trilha já existia e não guarda IP nem identifica denunciantes.
          </p>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>
          Trials em andamento ({trialsDetalhe.length})
        </h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Quanto falta dos 30 dias de teste de cada empresa. Vencido = ainda no
          checkout, painel bloqueado até converter.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Empresa</th>
                <th>Faixa</th>
                <th>Termina em</th>
                <th>Restante</th>
              </tr>
            </thead>
            <tbody>
              {trialsDetalhe.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/backoffice/empresas/${c.id}`}>{c.name}</Link>
                  </td>
                  <td>{headcountRangeLabel(c.headcount)}</td>
                  <td>{fmtData(c.fim)}</td>
                  <td>
                    <TrialBar diasRestantes={c.dias} />
                  </td>
                </tr>
              ))}
              {trialsDetalhe.length === 0 && (
                <tr>
                  <td colSpan={4} className="muted">
                    Nenhum trial em andamento.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>
          Renovações próximas ({renovacoes.length})
        </h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Empresas ativas vencendo nos próximos {RENOVACAO_DIAS} dias (ou já
          vencidas, com dias negativos). Com adesão registrada no backoffice,
          a data é a validade real da assinatura; “estimado” = conta antiga sem
          registro, aproximada pelo aniversário do aceite do Termo/cadastro.
          Clique na empresa para registrar a renovação.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Empresa</th>
                <th>Faixa</th>
                <th>Mensalidade</th>
                <th>Vigência desde</th>
                <th>Vence em</th>
                <th>Faltam</th>
              </tr>
            </thead>
            <tbody>
              {renovacoes.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/backoffice/empresas/${c.id}`}>{c.name}</Link>
                  </td>
                  <td>{headcountRangeLabel(c.headcount)}</td>
                  <td>{fmtBRL(monthlyPriceForHeadcount(c.headcount))}</td>
                  <td>{fmtData(c.base)}</td>
                  <td>
                    {fmtData(c.renovaEm)}
                    {c.estimado ? " (estimado)" : ""}
                  </td>
                  <td>
                    {c.dias} dia{c.dias === 1 || c.dias === -1 ? "" : "s"}
                  </td>
                </tr>
              ))}
              {renovacoes.length === 0 && (
                <tr>
                  <td colSpan={6} className="muted">
                    Nenhum vencimento de assinatura nos próximos{" "}
                    {RENOVACAO_DIAS} dias.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {porPlano.length > 0 && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Empresas por plano</h2>
          <HBars data={porPlano} color={COLOR_EMPRESAS} />
        </div>
      )}

      {divergentes.length > 0 && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>
            ⚠ Porte × colaboradores divergentes ({divergentes.length})
          </h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Porte na Receita incompatível com o número de colaboradores
            declarado — vale conferir antes de renovar/converter.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Empresa</th>
                  <th>CNPJ</th>
                  <th>Porte (Receita)</th>
                  <th>Declarado</th>
                  <th>Plano</th>
                </tr>
              </thead>
              <tbody>
                {divergentes.map((c) => (
                  <tr key={c.cnpj ?? c.name}>
                    <td>{c.name}</td>
                    <td>{c.cnpj}</td>
                    <td>{c.cnpjPorte}</td>
                    <td>{headcountRangeLabel(c.headcount)}</td>
                    <td>{planLabel(c.plan)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Últimos cadastros</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Sinais de atenção (antifraude): e-mail sem domínio corporativo,
          Receita não conferida na hora do cadastro, situação cadastral
          irregular ou porte incompatível com o declarado. Cada cadastro novo
          também chega por e-mail em tempo real.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Empresa</th>
                <th>CNPJ</th>
                <th>Plano</th>
                <th>Colab.</th>
                <th>Porte</th>
                <th>Status</th>
                <th>Criada em</th>
                <th>Sinais</th>
              </tr>
            </thead>
            <tbody>
              {recentes.map((c) => {
                const sinais = sinaisDeCadastro(c);
                return (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/backoffice/empresas/${c.id}`}>{c.name}</Link>
                    </td>
                    <td>{c.cnpj ?? "—"}</td>
                    <td>{planLabel(c.plan)}</td>
                    <td>{headcountRangeLabel(c.headcount)}</td>
                    <td>{c.cnpjPorte ?? "—"}</td>
                    <td>{c.status}</td>
                    <td>{fmtData(c.createdAt)}</td>
                    <td>
                      {sinais.length > 0 ? (
                        <span title={sinais.join("; ")}>
                          ⚠ {sinais.join("; ")}
                        </span>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {recentes.length === 0 && (
                <tr>
                  <td colSpan={8} className="muted">
                    Nenhuma empresa cadastrada ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
