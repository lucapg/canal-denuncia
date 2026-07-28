import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { isBackofficeSession } from "@/lib/backoffice";
import {
  monthlyPriceForHeadcount,
  planLabel,
  porteConflitaComHeadcount,
  headcountRangeLabel,
} from "@/lib/plans";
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

// Paleta do dashboard (referência dataviz): 1 série por gráfico, cada métrica
// com a sua cor fixa. Texto sempre em tinta neutra, nunca na cor da série.
const COLOR_EMPRESAS = "#2a78d6";
const COLOR_DENUNCIAS = "#eb6834";
const INK_MUTED = "#898781";
const INK_SECONDARY = "#52514e";
const BASELINE = "#c3c2b7";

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

// Barras SVG server-side: topo arredondado ancorado na baseline, rótulos
// diretos seletivos (máximo e última semana) e <title> nativo por barra.
function BarChart({
  data,
  color,
  title,
}: {
  data: { label: string; value: number }[];
  color: string;
  title: string;
}) {
  const W = 560;
  const H = 170;
  const padB = 22;
  const padT = 18;
  const max = Math.max(1, ...data.map((d) => d.value));
  const bw = W / data.length;
  const maxIdx = data.findIndex((d) => d.value === max);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={title}
      style={{ width: "100%", height: "auto", display: "block" }}
    >
      {data.map((d, i) => {
        const h = Math.round(((H - padB - padT) * d.value) / max);
        const x = i * bw + 4;
        const w = bw - 8;
        const y = H - padB - h;
        const r = Math.min(4, h);
        const showValue = d.value > 0 && (i === maxIdx || i === data.length - 1);
        return (
          <g key={d.label}>
            {h > 0 && (
              <path
                d={`M ${x} ${H - padB} v ${-(h - r)} q 0 ${-r} ${r} ${-r} h ${w - 2 * r} q ${r} 0 ${r} ${r} v ${h - r} z`}
                fill={color}
              >
                <title>{`Semana de ${d.label}: ${d.value}`}</title>
              </path>
            )}
            {showValue && (
              <text
                x={x + w / 2}
                y={y - 5}
                textAnchor="middle"
                fontSize="11"
                fill={INK_SECONDARY}
              >
                {d.value}
              </text>
            )}
            {i % 2 === 0 && (
              <text
                x={x + w / 2}
                y={H - 7}
                textAnchor="middle"
                fontSize="10"
                fill={INK_MUTED}
              >
                {d.label}
              </text>
            )}
          </g>
        );
      })}
      <line
        x1="0"
        y1={H - padB}
        x2={W}
        y2={H - padB}
        stroke={BASELINE}
        strokeWidth="1"
      />
    </svg>
  );
}

function Tile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="card" style={{ margin: 0, padding: "14px 18px" }}>
      <div style={{ fontSize: "0.8rem", color: INK_MUTED }}>{label}</div>
      <div style={{ fontSize: "1.7rem", fontWeight: 700 }}>{value}</div>
      {hint && (
        <div style={{ fontSize: "0.78rem", color: INK_SECONDARY }}>{hint}</div>
      )}
    </div>
  );
}

function fmtBRL(v: number): string {
  return `R$ ${v.toLocaleString("pt-BR")}`;
}

export default async function BackofficePage() {
  if (!(await isBackofficeSession())) redirect("/backoffice/login");

  const [companies, reports, pendings] = await Promise.all([
    prisma.company.findMany({
      select: {
        name: true,
        cnpj: true,
        plan: true,
        status: true,
        headcount: true,
        cnpjPorte: true,
        trialEndsAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.report.findMany({ select: { createdAt: true } }),
    prisma.pendingSignup.findMany({
      select: { createdAt: true, consumedAt: true },
    }),
  ]);

  const now = Date.now();
  const d30 = new Date(now - 30 * DAY_MS);
  const d7fwd = new Date(now + 7 * DAY_MS);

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

  // Funil do double opt-in (30 dias): iniciados x confirmados.
  const pend30 = pendings.filter((p) => p.createdAt >= d30);
  const confirmados30 = pend30.filter((p) => p.consumedAt).length;
  const taxaConfirm =
    pend30.length > 0
      ? `${Math.round((confirmados30 / pend30.length) * 100)}%`
      : "—";

  const porPlano = ["ESSENCIAL", "CRESCIMENTO", "SOB_MEDIDA"].map((p) => ({
    plan: p,
    count: companies.filter((c) => c.plan === p).length,
  }));
  const maxPlano = Math.max(1, ...porPlano.map((p) => p.count));

  const divergentes = companies.filter((c) =>
    porteConflitaComHeadcount(c.cnpjPorte, c.headcount),
  );
  const recentes = companies.slice(0, 10);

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
        <form action={logoutBackoffice}>
          <button type="submit" className="btn-secondary">
            Sair
          </button>
        </form>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: 12,
          marginTop: 8,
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
          hint={`${ativas.length} empresa(s) pagante(s)`}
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
          <h2 style={{ marginTop: 0 }}>Cadastros por semana</h2>
          <BarChart
            data={weeklyBuckets(companies.map((c) => c.createdAt))}
            color={COLOR_EMPRESAS}
            title="Empresas cadastradas por semana, últimas 12 semanas"
          />
        </div>
        <div className="card" style={{ margin: 0 }}>
          <h2 style={{ marginTop: 0 }}>Denúncias por semana</h2>
          <BarChart
            data={weeklyBuckets(reports.map((r) => r.createdAt))}
            color={COLOR_DENUNCIAS}
            title="Denúncias registradas por semana, últimas 12 semanas"
          />
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Empresas por plano</h2>
        {porPlano.map((p) => (
          <div
            key={p.plan}
            style={{
              display: "grid",
              gridTemplateColumns: "110px 1fr 40px",
              alignItems: "center",
              gap: 10,
              marginBottom: 6,
            }}
          >
            <span style={{ fontSize: "0.9rem" }}>{planLabel(p.plan)}</span>
            <div>
              <div
                style={{
                  width: `${Math.max(2, (p.count / maxPlano) * 100)}%`,
                  height: 14,
                  background: COLOR_EMPRESAS,
                  borderRadius: "0 4px 4px 0",
                }}
              />
            </div>
            <span style={{ fontSize: "0.9rem", color: INK_SECONDARY }}>
              {p.count}
            </span>
          </div>
        ))}
      </div>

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
              </tr>
            </thead>
            <tbody>
              {recentes.map((c) => (
                <tr key={`${c.cnpj ?? c.name}-${c.createdAt.getTime()}`}>
                  <td>{c.name}</td>
                  <td>{c.cnpj ?? "—"}</td>
                  <td>{planLabel(c.plan)}</td>
                  <td>{headcountRangeLabel(c.headcount)}</td>
                  <td>{c.cnpjPorte ?? "—"}</td>
                  <td>{c.status}</td>
                  <td>
                    {c.createdAt.toLocaleDateString("pt-BR", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "2-digit",
                    })}
                  </td>
                </tr>
              ))}
              {recentes.length === 0 && (
                <tr>
                  <td colSpan={7} className="muted">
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
