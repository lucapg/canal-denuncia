"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { STATUSES } from "@/lib/constants";
import { PRIORITIES } from "@/lib/priority";
import { validityMsg } from "@/lib/form-validation";
import {
  changeStatus,
  changePriority,
  addNote,
  replyToReporter,
  restrictEvaluator,
  type ActionState,
} from "./actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import { Notice } from "@/components/Notice";

export function StatusForm({
  reportId,
  current,
}: {
  reportId: string;
  current: string;
}) {
  const [state, action] = useActionState<ActionState, FormData>(
    changeStatus,
    {},
  );
  return (
    <form action={action} className="inline-actions">
      <input type="hidden" name="reportId" value={reportId} />
      <div>
        <label htmlFor="status">Alterar status</label>
        {/* key={current}: o React 19 reseta o formulário depois da action e o
            defaultValue fica congelado na primeira montagem — o select voltava
            a mostrar o status antigo mesmo com a mudança salva. Trocar a key
            remonta o select com o valor recém-gravado (bug relatado 16/08). */}
        <select id="status" name="status" key={current} defaultValue={current}>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      <div style={{ flex: "0 0 auto" }}>
        <SubmitButton label="Atualizar" pendingLabel="Salvando..." />
      </div>
      <FormError error={state.error} />
    </form>
  );
}

export function PriorityForm({
  reportId,
  current,
}: {
  reportId: string;
  current: string | null;
}) {
  const [state, action] = useActionState<ActionState, FormData>(
    changePriority,
    {},
  );
  return (
    <form action={action} className="inline-actions">
      <input type="hidden" name="reportId" value={reportId} />
      <div>
        <label htmlFor="priority">Prioridade de tratamento</label>
        <select
          id="priority"
          name="priority"
          key={current ?? ""}
          defaultValue={current ?? ""}
        >
          {!current && <option value="">Sem prioridade</option>}
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
      <div style={{ flex: "0 0 auto" }}>
        <SubmitButton label="Salvar" pendingLabel="Salvando..." />
      </div>
      <FormError error={state.error} />
    </form>
  );
}

// ---- Sugestão pós-envio: "você citou um colega" ----
//
// Aviso NÃO-bloqueante exibido ao AUTOR logo após enviar mensagem/nota cujo
// texto cita o primeiro nome de outro avaliador (a triagem automática nunca
// varre textos da equipe). Nada é bloqueado aqui: o botão só leva à restrição
// manual pré-preenchida. Efêmero por desenho — vive no estado da action; a
// dispensa é lembrada por caso via sessionStorage (best-effort, sem banco)
// para o aviso não amolar repetindo o mesmo colega na mesma sessão.

const dismissKey = (reportId: string) => `fs-sugg-restricao:${reportId}`;

function readDismissed(reportId: string): string[] {
  try {
    const v = JSON.parse(sessionStorage.getItem(dismissKey(reportId)) ?? "[]");
    return Array.isArray(v)
      ? v.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

function CitedSuggestions({
  reportId,
  suggest,
}: {
  reportId: string;
  suggest: { id: string; name: string }[];
}) {
  const [dismissed, setDismissed] = useState<string[]>(() =>
    readDismissed(reportId),
  );
  const visible = suggest.filter((s) => !dismissed.includes(s.id));
  if (visible.length === 0) return null;

  const dismiss = (id: string) => {
    const next = [...dismissed, id];
    setDismissed(next);
    try {
      sessionStorage.setItem(dismissKey(reportId), JSON.stringify(next));
    } catch {
      // sessionStorage indisponível: a dispensa só vale para esta renderização.
    }
  };

  return (
    <div role="status">
      {visible.map((s) => (
        <Notice key={s.id} tipo="warn">
          <p style={{ margin: "0 0 10px" }}>
            Você citou <strong>{s.name}</strong>. Ele(a) está envolvido(a) nos
            fatos? Se sim, restrinja-o(a) deste caso — ele(a) deixará de vê-lo.
          </p>
          <p style={{ display: "flex", flexWrap: "wrap", gap: 10, margin: 0 }}>
            <Link
              className="btn btn-secondary"
              href={`/admin/denuncias/${reportId}?restringir=${s.id}#restricao`}
            >
              Restringir deste caso
            </Link>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => dismiss(s.id)}
            >
              Não está envolvido(a)
            </button>
          </p>
        </Notice>
      ))}
    </div>
  );
}

export function NoteForm({ reportId }: { reportId: string }) {
  const [state, action] = useActionState<ActionState, FormData>(addNote, {});
  return (
    <form action={action}>
      <input type="hidden" name="reportId" value={reportId} />
      <FormError error={state.error} />
      {state.suggest && state.suggest.length > 0 && (
        <CitedSuggestions reportId={reportId} suggest={state.suggest} />
      )}
      <label htmlFor="note-body">
        Nova nota interna (invisível ao denunciante)
      </label>
      <textarea
        id="note-body"
        name="body"
        required
        {...validityMsg("Escreva a nota.")}
      />
      <p style={{ marginTop: 12 }}>
        <SubmitButton label="Salvar nota" pendingLabel="Salvando..." />
      </p>
    </form>
  );
}

export function ReplyForm({ reportId }: { reportId: string }) {
  const [state, action] = useActionState<ActionState, FormData>(
    replyToReporter,
    {},
  );
  return (
    <form action={action}>
      <input type="hidden" name="reportId" value={reportId} />
      <FormError error={state.error} />
      {state.suggest && state.suggest.length > 0 && (
        <CitedSuggestions reportId={reportId} suggest={state.suggest} />
      )}
      <label htmlFor="reply-body">Responder ao denunciante</label>
      <textarea
        id="reply-body"
        name="body"
        required
        {...validityMsg("Escreva a resposta.")}
      />
      <p style={{ marginTop: 12 }}>
        <SubmitButton label="Enviar resposta" pendingLabel="Salvando..." />
      </p>
    </form>
  );
}

// ---- Restrição manual de avaliador ----
//
// Igual à triagem em semântica: só ADICIONA (não há desfazer — na dúvida,
// restringe). O select oferece os avaliadores com acesso, inclusive o próprio
// usuário (auto-recusa/impedimento declarado); ao se auto-restringir, a
// action redireciona para a lista, pois o caso deixa de existir para ele.

export function RestrictForm({
  reportId,
  evaluators,
  selfId,
  defaultTargetId,
  defaultReason,
}: {
  reportId: string;
  evaluators: { id: string; name: string; sector: string | null }[];
  selfId: string;
  defaultTargetId?: string;
  defaultReason?: string;
}) {
  const [state, action] = useActionState<ActionState, FormData>(
    restrictEvaluator,
    {},
  );
  return (
    <form action={action}>
      <input type="hidden" name="reportId" value={reportId} />
      <FormError error={state.error} />
      {state.ok && (
        <Notice role="status">
          Restrição aplicada: o avaliador deixou de ver este caso na lista, no
          dashboard, no relatório e na trilha de auditoria.
        </Notice>
      )}
      <div className="row">
        <div>
          <label htmlFor="restrict-target">Avaliador a restringir</label>
          <select
            id="restrict-target"
            name="targetId"
            required
            defaultValue={defaultTargetId ?? ""}
            {...validityMsg("Selecione o avaliador.")}
          >
            <option value="" disabled>
              Selecione…
            </option>
            {evaluators.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
                {e.sector ? ` — ${e.sector}` : ""}
                {e.id === selfId ? " (você)" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>
      <label htmlFor="restrict-reason" style={{ marginTop: 12 }}>
        Motivo (obrigatório — fica criptografado no histórico da triagem)
      </label>
      <textarea
        id="restrict-reason"
        name="reason"
        rows={2}
        required
        minLength={5}
        defaultValue={defaultReason ?? ""}
        {...validityMsg("Informe o motivo da restrição (mínimo 5 caracteres).")}
      />
      <p style={{ marginTop: 12, marginBottom: 0 }}>
        <SubmitButton
          label="Restringir deste caso"
          pendingLabel="Salvando..."
        />
      </p>
    </form>
  );
}
