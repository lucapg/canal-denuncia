// Componentes de gráfico do backoffice: SVG puro renderizado no servidor, sem
// biblioteca client-side e sem dado saindo da VPS. Paleta conforme a
// referência dataviz: 1 série por gráfico, cada métrica com a sua cor fixa
// (empresas azul, denúncias laranja, atividade verde-água, receita verde);
// texto sempre em tinta neutra, nunca na cor da série. Cores de status
// (ok/atenção/crítico) são reservadas e andam sempre com rótulo em texto —
// nunca só a cor.

export const COLOR_EMPRESAS = "#2a78d6";
export const COLOR_DENUNCIAS = "#eb6834";
export const COLOR_ATIVIDADE = "#1baf7a";
export const COLOR_RECEITA = "#008300";
export const INK_MUTED = "#898781";
export const INK_SECONDARY = "#52514e";
export const BASELINE = "#c3c2b7";

// Status (paleta fixa, distinta das séries): good / warning / critical.
export const STATUS_COLORS = {
  ok: "#0ca30c",
  atencao: "#fab219",
  critico: "#d03b3b",
} as const;

export const STATUS_LABELS = {
  ok: "OK",
  atencao: "Atenção",
  critico: "Crítico",
} as const;

type Nivel = keyof typeof STATUS_COLORS;

// Barras SVG server-side: topo arredondado ancorado na baseline, rótulos
// diretos seletivos (máximo e última posição) e <title> nativo por barra.
// `labelEvery` afina os rótulos do eixo em séries longas (ex.: 24 horas);
// `titlePrefix` monta o texto do tooltip nativo ("Semana de 01/02: 3").
export function BarChart({
  data,
  color,
  title,
  labelEvery = 2,
  titlePrefix = "",
}: {
  data: { label: string; value: number }[];
  color: string;
  title: string;
  labelEvery?: number;
  titlePrefix?: string;
}) {
  const W = 560;
  const H = 170;
  const padB = 22;
  const padT = 18;
  const max = Math.max(1, ...data.map((d) => d.value));
  const bw = W / data.length;
  const maxIdx = data.findIndex((d) => d.value === max);
  const gap = Math.min(4, Math.max(1, Math.floor(bw / 6)));
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={title}
      style={{ width: "100%", height: "auto", display: "block" }}
    >
      {data.map((d, i) => {
        const h = Math.round(((H - padB - padT) * d.value) / max);
        const x = i * bw + gap;
        const w = bw - 2 * gap;
        const y = H - padB - h;
        const r = Math.min(4, h, w / 2);
        const showValue = d.value > 0 && (i === maxIdx || i === data.length - 1);
        return (
          <g key={`${d.label}-${i}`}>
            {h > 0 && (
              <path
                d={`M ${x} ${H - padB} v ${-(h - r)} q 0 ${-r} ${r} ${-r} h ${w - 2 * r} q ${r} 0 ${r} ${r} v ${h - r} z`}
                fill={color}
              >
                <title>{`${titlePrefix}${d.label}: ${d.value}`}</title>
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
            {i % labelEvery === 0 && (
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

// Linha SVG para série acumulada (evolução de cadastros): traço de 2px, área
// leve até a baseline, marcador e rótulo direto só no último ponto, <title>
// nativo por ponto via acertadores invisíveis.
export function LineChart({
  data,
  color,
  title,
  titlePrefix = "",
}: {
  data: { label: string; value: number }[];
  color: string;
  title: string;
  titlePrefix?: string;
}) {
  const W = 560;
  const H = 170;
  const padB = 22;
  const padT = 18;
  const padX = 16;
  const max = Math.max(1, ...data.map((d) => d.value));
  const n = data.length;
  const px = (i: number) =>
    n > 1 ? padX + (i * (W - 2 * padX)) / (n - 1) : W / 2;
  const py = (v: number) => H - padB - ((H - padB - padT) * v) / max;
  const pts = data.map((d, i) => `${px(i)},${py(d.value)}`).join(" ");
  const area = `${px(0)},${H - padB} ${pts} ${px(n - 1)},${H - padB}`;
  const last = data[n - 1];
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={title}
      style={{ width: "100%", height: "auto", display: "block" }}
    >
      <polygon points={area} fill={color} opacity="0.12" />
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {data.map((d, i) => (
        <rect
          key={`${d.label}-${i}`}
          x={px(i) - (W - 2 * padX) / Math.max(1, n - 1) / 2}
          y={0}
          width={(W - 2 * padX) / Math.max(1, n - 1)}
          height={H}
          fill="transparent"
        >
          <title>{`${titlePrefix}${d.label}: ${d.value}`}</title>
        </rect>
      ))}
      {n > 0 && (
        <>
          <circle cx={px(n - 1)} cy={py(last.value)} r="4" fill={color} />
          <text
            x={Math.min(px(n - 1), W - 12)}
            y={py(last.value) - 8}
            textAnchor="end"
            fontSize="11"
            fontWeight="600"
            fill={INK_SECONDARY}
          >
            {last.value}
          </text>
        </>
      )}
      {data.map((d, i) =>
        i % 2 === 0 ? (
          <text
            key={`l-${d.label}-${i}`}
            x={px(i)}
            y={H - 7}
            textAnchor="middle"
            fontSize="10"
            fill={INK_MUTED}
          >
            {d.label}
          </text>
        ) : null,
      )}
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

// Barras horizontais com rótulo e valor em texto (ex.: empresas por plano,
// MRR por faixa) — o valor visível dispensa tooltip.
export function HBars({
  data,
  color,
  fmt = (v: number) => String(v),
}: {
  data: { label: string; value: number }[];
  color: string;
  fmt?: (v: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <>
      {data.map((d) => (
        <div
          key={d.label}
          style={{
            display: "grid",
            gridTemplateColumns: "150px 1fr 90px",
            alignItems: "center",
            gap: 10,
            marginBottom: 6,
          }}
        >
          <span style={{ fontSize: "0.9rem" }}>{d.label}</span>
          <div>
            <div
              style={{
                width: `${Math.max(2, (d.value / max) * 100)}%`,
                height: 14,
                background: color,
                borderRadius: "0 4px 4px 0",
              }}
            />
          </div>
          <span
            style={{
              fontSize: "0.9rem",
              color: INK_SECONDARY,
              textAlign: "right",
            }}
          >
            {fmt(d.value)}
          </span>
        </div>
      ))}
    </>
  );
}

export function Tile({
  label,
  value,
  hint,
  tooltip,
}: {
  label: string;
  value: string;
  hint?: string;
  tooltip?: string;
}) {
  return (
    <div className="card" style={{ margin: 0, padding: "14px 18px" }} title={tooltip}>
      <div style={{ fontSize: "0.8rem", color: INK_MUTED }}>{label}</div>
      <div style={{ fontSize: "1.7rem", fontWeight: 700 }}>{value}</div>
      {hint && (
        <div style={{ fontSize: "0.78rem", color: INK_SECONDARY }}>{hint}</div>
      )}
    </div>
  );
}

// Selo de status de infraestrutura: cor + rótulo em texto (nunca cor sozinha).
export function StatusChip({ nivel }: { nivel: Nivel }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        fontSize: "0.8rem",
        fontWeight: 600,
        color: INK_SECONDARY,
      }}
    >
      <span
        aria-hidden
        style={{
          width: 10,
          height: 10,
          borderRadius: "50%",
          background: STATUS_COLORS[nivel],
          display: "inline-block",
        }}
      />
      {STATUS_LABELS[nivel]}
    </span>
  );
}

// Tile de infraestrutura: métrica + selo de status + detalhe.
export function InfraTile({
  label,
  value,
  nivel,
  detail,
  tooltip,
}: {
  label: string;
  value: string;
  nivel: Nivel;
  detail?: string;
  tooltip?: string;
}) {
  return (
    <div
      className="card"
      style={{
        margin: 0,
        padding: "14px 18px",
        borderLeft: `3px solid ${STATUS_COLORS[nivel]}`,
      }}
      title={tooltip}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          gap: 8,
        }}
      >
        <div style={{ fontSize: "0.8rem", color: INK_MUTED }}>{label}</div>
        <StatusChip nivel={nivel} />
      </div>
      <div style={{ fontSize: "1.4rem", fontWeight: 700 }}>{value}</div>
      {detail && (
        <div style={{ fontSize: "0.78rem", color: INK_SECONDARY }}>{detail}</div>
      )}
    </div>
  );
}

// Barrinha de progresso do trial (dias corridos dos 30): valor em texto ao
// lado, cor de status conforme a urgência.
export function TrialBar({ diasRestantes }: { diasRestantes: number }) {
  const total = 30;
  const restantes = Math.max(0, Math.min(total, diasRestantes));
  const nivel: Nivel =
    diasRestantes <= 3 ? "critico" : diasRestantes <= 7 ? "atencao" : "ok";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <span
        aria-hidden
        style={{
          width: 90,
          height: 8,
          borderRadius: 4,
          background: "#e1e0d9",
          overflow: "hidden",
          display: "inline-block",
        }}
      >
        <span
          style={{
            display: "block",
            width: `${(restantes / total) * 100}%`,
            height: "100%",
            background: STATUS_COLORS[nivel],
          }}
        />
      </span>
      <span style={{ fontSize: "0.85rem", whiteSpace: "nowrap" }}>
        {diasRestantes > 0
          ? `${diasRestantes} dia${diasRestantes === 1 ? "" : "s"}`
          : "vencido"}
      </span>
    </span>
  );
}
