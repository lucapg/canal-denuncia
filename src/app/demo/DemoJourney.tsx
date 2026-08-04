"use client";

import { useState } from "react";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { statusBadgeClass } from "@/lib/brand";
import { statusLabel } from "@/lib/constants";

// Contato: mesmo mailto usado na landing (src/app/page.tsx).
const CONTACT = `mailto:${BRAND.contactEmail}?subject=${encodeURIComponent(
  `Quero conhecer o ${BRAND.name}`,
)}`;

// Dados fixos (canned) — nada é gerado em tempo de execução. Timestamps são
// rótulos fixos ("Hoje, 09:14"), nunca Date.now()/Math.random.
const PROTOCOL = "FAROL-7K2X-9QMP";
// Mesmo formato da senha real (src/lib/protocol.ts): 3 palavras + 2 dígitos.
const SENHA = "brisa-farol-porto-42";
const CATEGORIA = "Assédio moral";
const DESCRICAO =
  "Meu supervisor faz comentários humilhantes na frente da equipe e me passa tarefas fora do meu cargo como punição. Já se repetiu várias vezes nas últimas semanas.";
const ADMIN = "Administrador Demo";

const RECEBIDA_EM = "Hoje, 09:14";
const ANALISE_EM = "Hoje, 09:32";
const NOTA_EM = "Hoje, 09:33";
const RESPOSTA_EM = "Hoje, 10:05";
const REPLY_EM = "Hoje, 14:20";
const CONCLUIDA_EM = "Hoje, 16:48";

const MSG_COMITE =
  "Recebemos sua denúncia e já iniciamos a apuração. Obrigado pelo relato.";
const MSG_DENUNCIANTE =
  "Obrigado. Fico à disposição para prestar mais detalhes se precisarem.";
const NOTA_INTERNA = "Encaminhado ao comitê de ética para apuração.";
const ANEXO_NOME = "comprovante-conversa.png";
const ANEXO_INFO = "180 KB · disponível por 1 ano";
const PRIORIDADE_EM = "Hoje, 09:35";

type ActiveSide = "left" | "right" | "both";

const STEPS: {
  title: string;
  legend: string;
  active: ActiveSide;
}[] = [
  {
    title: "Relato",
    active: "left",
    legend:
      "Não coletamos IP, navegador nem localização. Quem relata pode ficar anônimo — e continua anônimo do começo ao fim.",
  },
  {
    title: "Protocolo e senha",
    active: "both",
    legend:
      "O protocolo e a senha são a chave do caso. Com eles, a pessoa acompanha e conversa com a empresa sem nunca se identificar.",
  },
  {
    title: "Em análise",
    active: "right",
    legend:
      "O comitê abre o caso, define a prioridade e cada ação fica registrada. Casos parados ganham alerta de prazo automaticamente.",
  },
  {
    title: "Resposta",
    active: "both",
    legend:
      "Canal de mão dupla: o comitê responde pelo chat do caso e a pessoa responde de volta, sempre anônima.",
  },
  {
    title: "Conclusão e auditoria",
    active: "right",
    legend:
      "A trilha de auditoria registra quem fez o quê, e quando — é o que você apresenta à fiscalização para demonstrar como o relato foi tratado.",
  },
];

const TOTAL = STEPS.length;

// Status da denúncia em cada passo (1-indexado). Passo 1 ainda não existe caso.
function statusForStep(step: number): string | null {
  if (step >= 5) return "CONCLUIDA";
  if (step >= 3) return "EM_ANALISE";
  if (step >= 2) return "RECEBIDA";
  return null;
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge ${statusBadgeClass(status)}`}>
      {statusLabel(status)}
    </span>
  );
}

/* ---------- LADO ESQUERDO: quem denuncia ---------- */

function LeftForm({ onSend }: { onSend: () => void }) {
  return (
    <div className="card demo-card">
      <h3 className="demo-card-title">Registrar denúncia</h3>
      <label className="demo-flabel" id="demo-cat-label">
        Categoria
      </label>
      <div
        className="demo-select"
        role="img"
        aria-labelledby="demo-cat-label"
        aria-label={`Categoria selecionada: ${CATEGORIA}`}
      >
        <span>{CATEGORIA}</span>
        <span className="demo-caret" aria-hidden="true">
          ▾
        </span>
      </div>

      <label className="demo-flabel" htmlFor="demo-desc">
        Descrição
      </label>
      <textarea
        id="demo-desc"
        className="demo-textarea"
        readOnly
        rows={4}
        value={DESCRICAO}
        aria-label="Descrição da denúncia (exemplo)"
      />

      <label className="demo-flabel">Arquivos (opcional)</label>
      <div className="demo-file" role="img" aria-label={`Anexo: ${ANEXO_NOME}`}>
        <span aria-hidden="true">📎</span> {ANEXO_NOME}
        <span className="muted"> · criptografado, excluído após 1 ano</span>
      </div>

      <div className="confirm-check demo-anon">
        <input type="checkbox" checked readOnly aria-hidden="true" tabIndex={-1} />
        <span>
          <strong>Denúncia anônima</strong>
          <br />
          <span className="muted">
            Não pedimos seu nome nem registramos quem você é.
          </span>
        </span>
      </div>

      <button
        type="button"
        className="btn btn-beacon btn-block demo-send"
        onClick={onSend}
      >
        Enviar denúncia
      </button>
    </div>
  );
}

function LeftReceipt() {
  return (
    <div className="card demo-card">
      <h3 className="demo-card-title">Denúncia enviada</h3>
      <p className="muted demo-hint">
        Guarde estes dados: são a única forma de acompanhar e conversar sobre o
        caso — sem se identificar.
      </p>

      <p className="cred-label">Protocolo</p>
      <div className="cred-block">
        <span className="cred-value">{PROTOCOL}</span>
      </div>

      <p className="cred-label">Senha de acompanhamento</p>
      <div className="cred-block">
        <span className="cred-value">{SENHA}</span>
      </div>

      <div className="notice notice-warn demo-keep">
        Exibidos uma única vez. Sem eles, ninguém — nem a empresa — consegue
        vincular o caso a você.
      </div>
    </div>
  );
}

function LeftTrack({ step }: { step: number }) {
  const status = statusForStep(step) ?? "RECEBIDA";
  const showChat = step >= 4;
  return (
    <div className="card demo-card">
      <span className="demo-eyebrow">Você, acompanhando o caso</span>
      <div className="demo-track-head">
        <code>{PROTOCOL}</code>
        <StatusBadge status={status} />
      </div>
      <p className="muted demo-hint">
        Acesso só com protocolo e senha. Você continua anônimo.
      </p>

      {step === 3 && (
        <div className="notice notice-warn">
          O comitê moveu seu caso para <strong>Em análise</strong>.
        </div>
      )}

      {showChat && (
        <>
          <div className="chat" aria-label="Conversa com o comitê">
            <div className="msg msg-admin">
              <div>{MSG_COMITE}</div>
              <time>Comitê · {RESPOSTA_EM}</time>
            </div>
            <div className="msg msg-reporter">
              <div>{MSG_DENUNCIANTE}</div>
              <time>Você · {REPLY_EM}</time>
            </div>
          </div>
          <label className="demo-flabel" htmlFor="demo-left-reply">
            Responder (anônimo)
          </label>
          <textarea
            id="demo-left-reply"
            className="demo-textarea demo-reply"
            readOnly
            rows={2}
            placeholder="Escreva uma resposta anônima…"
            value=""
          />
          <button type="button" className="btn btn-block" disabled>
            Enviar resposta
          </button>
        </>
      )}

      {step === 5 && (
        <div className="notice demo-done">
          Seu caso foi <strong>concluído</strong>. O histórico completo continua
          disponível com seu protocolo e senha.
        </div>
      )}
    </div>
  );
}

function LeftPanel({ step, onSend }: { step: number; onSend: () => void }) {
  if (step === 1) return <LeftForm onSend={onSend} />;
  if (step === 2) return <LeftReceipt />;
  return <LeftTrack step={step} />;
}

/* ---------- LADO DIREITO: a empresa (comitê) ---------- */

function RightEmpty() {
  return (
    <div className="card demo-card demo-empty">
      <h3 className="demo-card-title">Painel do comitê</h3>
      <div className="demo-empty-state">
        <p className="muted">Nenhuma denúncia ainda.</p>
        <p className="muted">Aguardando novos relatos…</p>
      </div>
    </div>
  );
}

function RightList() {
  return (
    <div className="card demo-card">
      <h3 className="demo-card-title">Painel do comitê</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Protocolo</th>
              <th>Categoria</th>
              <th>Status</th>
              <th>Prioridade</th>
              <th>Recebida em</th>
            </tr>
          </thead>
          <tbody>
            <tr className="demo-row-new">
              <td>
                <code>{PROTOCOL}</code>
              </td>
              <td>{CATEGORIA}</td>
              <td>
                <StatusBadge status="RECEBIDA" />
              </td>
              <td>
                <span className="muted">—</span>
              </td>
              <td>{RECEBIDA_EM}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="notice" style={{ marginTop: 12 }}>
        <strong>Triagem de conflito de interesse executada</strong> — o relato
        não cita nome nem setor de nenhum avaliador: caso visível para todo o
        comitê. Se citasse, o avaliador envolvido simplesmente não o veria.
      </div>
    </div>
  );
}

function RightCase({ step }: { step: number }) {
  const status = statusForStep(step) ?? "RECEBIDA";
  const showNote = step >= 3;
  const showChat = step >= 4;
  const showAudit = step >= 5;

  return (
    <div className="card demo-card">
      <div className="demo-case-head">
        <h3 className="demo-card-title">
          Denúncia <code>{PROTOCOL}</code>
        </h3>
        <StatusBadge status={status} />
      </div>
      <p className="muted demo-case-meta">
        {CATEGORIA} · Recebida em {RECEBIDA_EM} · 1 anexo · Identificação:{" "}
        <span className="muted">Anônima</span>
      </p>

      <div className="demo-block">
        <span className="demo-block-label">Status</span>
        <StatusBadge status={status} />
      </div>

      {showNote && (
        <div className="demo-block">
          <span className="demo-block-label">Prioridade de tratamento</span>
          <span className="badge badge-prio-alta">Alta</span>
          <p className="muted demo-hint">
            Definida pelo comitê e registrada na trilha. Sem resposta em 3
            dias, o painel sinaliza o caso automaticamente.
          </p>
        </div>
      )}

      {showNote && (
        <div className="demo-block">
          <span className="demo-block-label">Anexos do denunciante</span>
          <div className="demo-file">
            <span aria-hidden="true">📎</span> {ANEXO_NOME}
            <span className="muted"> ({ANEXO_INFO})</span>
          </div>
        </div>
      )}

      {showNote && (
        <div className="demo-block">
          <span className="demo-block-label">Notas internas</span>
          <p className="muted demo-hint">
            Visíveis apenas para a equipe. O denunciante não as vê.
          </p>
          <div className="notice">
            <div>{NOTA_INTERNA}</div>
            <time className="muted">
              {ADMIN} · {NOTA_EM}
            </time>
          </div>
        </div>
      )}

      {showChat && (
        <div className="demo-block">
          <span className="demo-block-label">Conversa com o denunciante</span>
          <div className="chat">
            <div className="msg msg-admin">
              <div>{MSG_COMITE}</div>
              <time>
                {ADMIN} · {RESPOSTA_EM}
              </time>
            </div>
            <div className="msg msg-reporter">
              <div>{MSG_DENUNCIANTE}</div>
              <time>Denunciante · {REPLY_EM}</time>
            </div>
          </div>
        </div>
      )}

      {showAudit && (
        <div className="demo-block">
          <span className="demo-block-label">Trilha de auditoria</span>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Quando</th>
                  <th>Autor</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{RECEBIDA_EM}</td>
                  <td>Denunciante</td>
                  <td>Denúncia registrada</td>
                </tr>
                <tr>
                  <td>{RECEBIDA_EM}</td>
                  <td>Triagem automática</td>
                  <td>Conflito de interesse: nenhum impedimento</td>
                </tr>
                <tr>
                  <td>{ANALISE_EM}</td>
                  <td>{ADMIN}</td>
                  <td>Status: Em análise</td>
                </tr>
                <tr>
                  <td>{PRIORIDADE_EM}</td>
                  <td>{ADMIN}</td>
                  <td>Prioridade definida: Alta</td>
                </tr>
                <tr>
                  <td>{NOTA_EM}</td>
                  <td>{ADMIN}</td>
                  <td>Nota interna adicionada</td>
                </tr>
                <tr>
                  <td>{RESPOSTA_EM}</td>
                  <td>{ADMIN}</td>
                  <td>Resposta enviada</td>
                </tr>
                <tr>
                  <td>{CONCLUIDA_EM}</td>
                  <td>{ADMIN}</td>
                  <td>Status: Concluída</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function RightPanel({ step }: { step: number }) {
  if (step === 1) return <RightEmpty />;
  if (step === 2) return <RightList />;
  return <RightCase step={step} />;
}

/* ---------- Jornada ---------- */

export function DemoJourney() {
  const [step, setStep] = useState(1);
  const meta = STEPS[step - 1];
  const leftDim = meta.active === "right";
  const rightDim = meta.active === "left";

  const next = () => setStep((s) => Math.min(TOTAL, s + 1));
  const prev = () => setStep((s) => Math.max(1, s - 1));

  return (
    <section className="demo-journey" aria-label="Demonstração guiada">
      {/* Controles */}
      <div className="demo-controls">
        <div className="demo-nav-btns">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={prev}
            disabled={step === 1}
          >
            ← Anterior
          </button>
          <button
            type="button"
            className="btn btn-beacon"
            onClick={next}
            disabled={step === TOTAL}
          >
            Próximo →
          </button>
        </div>

        <div className="demo-progress" aria-hidden="true">
          <div className="demo-dots">
            {STEPS.map((s, i) => (
              <button
                key={s.title}
                type="button"
                className={`demo-dot${i + 1 === step ? " is-active" : ""}${
                  i + 1 < step ? " is-done" : ""
                }`}
                onClick={() => setStep(i + 1)}
                aria-label={`Ir para o passo ${i + 1}: ${s.title}`}
                title={`Passo ${i + 1}: ${s.title}`}
              />
            ))}
          </div>
          <span className="demo-progress-label">
            Passo {step} de {TOTAL} · {meta.title}
          </span>
        </div>
      </div>

      {/* Legenda do passo */}
      <p className="demo-legend" role="status" aria-live="polite">
        <span className="demo-legend-tag">Passo {step}</span>
        {meta.legend}
      </p>

      {/* Palco: dois lados */}
      <div className="demo-stage">
        <div
          className={`demo-side${leftDim ? " is-dim" : ""}`}
          aria-hidden={leftDim ? true : undefined}
        >
          <span className="demo-side-tag demo-tag-person">Quem denuncia</span>
          <LeftPanel step={step} onSend={next} />
        </div>

        <div
          className={`demo-side${rightDim ? " is-dim" : ""}`}
          aria-hidden={rightDim ? true : undefined}
        >
          <span className="demo-side-tag demo-tag-company">A empresa</span>
          <RightPanel step={step} />
        </div>
      </div>

      {/* CTA final — sempre visível abaixo */}
      <div className="demo-cta">
        <h2>Pronto para acender o seu?</h2>
        <p>
          Ative o canal da sua empresa em minutos, com 30 dias grátis para
          testar, sem pedir cartão. Prefere conversar antes? Fale conosco.
        </p>
        <div className="demo-cta-actions">
          <Link className="btn btn-beacon" href="/comecar">
            Começar grátis
          </Link>
          <a className="btn btn-secondary" href={CONTACT}>
            Falar conosco
          </a>
        </div>
      </div>
    </section>
  );
}
