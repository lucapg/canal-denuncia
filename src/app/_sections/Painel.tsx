import Link from "next/link";
import { DEMO } from "@/content/landing";

// Mockup CSS do dashboard real (evidência, não ilustração). Decorativo:
// aria-hidden, com o convite à demonstração logo abaixo.
export function Painel() {
  return (
    <section className="lp-section" id="painel">
      <div className="lp-section-head">
        <span className="eyebrow">Por dentro do painel</span>
        <h2>
          O painel que <span className="hl">o auditor</span> vai ver
        </h2>
        <p>
          Não é ilustração: é o painel real — indicadores, prioridades, prazos e
          a trilha de auditoria de cada caso.
        </p>
      </div>
      <div className="mock-wrap" aria-hidden="true">
        <div className="mock-frame">
          <div className="mock-chrome">
            <span className="mock-dot" />
            <span className="mock-dot" />
            <span className="mock-dot" />
            <span className="mock-url">farolseguro.com.br/admin</span>
          </div>
          <div className="mock-body">
            <div className="mock-kpis">
              <div className="mock-kpi">
                <strong>12</strong>
                <span>Denúncias recebidas</span>
              </div>
              <div className="mock-kpi">
                <strong>5</strong>
                <span>Casos abertos</span>
              </div>
              <div className="mock-kpi">
                <strong>1</strong>
                <span>Aguardando 1ª resposta</span>
              </div>
              <div className="mock-kpi">
                <strong>4 h</strong>
                <span>Tempo médio de 1ª resposta</span>
              </div>
            </div>
            <div className="mock-cols">
              <div className="mock-chart">
                <div className="mock-chart-title">Denúncias por mês</div>
                <div className="mock-bars">
                  {[34, 22, 46, 40, 62, 88].map((h, i) => (
                    <span key={i} style={{ height: `${h}%` }} />
                  ))}
                </div>
              </div>
              <div className="mock-list">
                <div className="mock-row">
                  <code>M4C5-KLJ5</code>
                  <span className="badge badge-analise">Em análise</span>
                  <span className="badge badge-prio-alta">Alta</span>
                </div>
                <div className="mock-row">
                  <code>SZEL-S3TR</code>
                  <span className="badge badge-recebida">Recebida</span>
                  <span className="badge badge-sla-danger">
                    Sem resposta há 4 dias
                  </span>
                </div>
                <div className="mock-row">
                  <code>799J-GJ7R</code>
                  <span className="badge badge-concluida">Concluída</span>
                  <span className="badge badge-prio-baixa">Baixa</span>
                </div>
              </div>
            </div>
          </div>
          <div className="mock-chip">
            ⊗ Triagem de conflito ativa — 1 avaliador impedido neste caso
          </div>
        </div>
      </div>
      <p className="muted" style={{ textAlign: "center", marginTop: 18 }}>
        Quer navegar de verdade?{" "}
        <Link href={DEMO}>Abra a demonstração interativa</Link>.
      </p>
    </section>
  );
}
