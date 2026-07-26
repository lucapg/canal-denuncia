"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { STATUSES } from "@/lib/constants";
import { PRIORITIES } from "@/lib/priority";
import { validityMsg } from "@/lib/form-validation";
import {
  changeStatus,
  changePriority,
  addNote,
  replyToReporter,
  type ActionState,
} from "./actions";

function Submit({ children }: { children: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Salvando..." : children}
    </button>
  );
}

export function StatusForm({
  reportId,
  current,
}: {
  reportId: string;
  current: string;
}) {
  const [state, action] = useActionState<ActionState, FormData>(changeStatus, {});
  return (
    <form action={action} className="inline-actions">
      <input type="hidden" name="reportId" value={reportId} />
      <div>
        <label htmlFor="status">Alterar status</label>
        <select id="status" name="status" defaultValue={current}>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      <div style={{ flex: "0 0 auto" }}>
        <Submit>Atualizar</Submit>
      </div>
      {state.error && <p className="error">{state.error}</p>}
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
        <select id="priority" name="priority" defaultValue={current ?? ""}>
          {!current && <option value="">Sem prioridade</option>}
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
      <div style={{ flex: "0 0 auto" }}>
        <Submit>Salvar</Submit>
      </div>
      {state.error && <p className="error">{state.error}</p>}
    </form>
  );
}

export function NoteForm({ reportId }: { reportId: string }) {
  const [state, action] = useActionState<ActionState, FormData>(addNote, {});
  return (
    <form action={action}>
      <input type="hidden" name="reportId" value={reportId} />
      {state.error && <p className="error">{state.error}</p>}
      <label htmlFor="note-body">Nova nota interna (invisível ao denunciante)</label>
      <textarea
        id="note-body"
        name="body"
        required
        {...validityMsg("Escreva a nota.")}
      />
      <p style={{ marginTop: 12 }}>
        <Submit>Salvar nota</Submit>
      </p>
    </form>
  );
}

export function ReplyForm({ reportId }: { reportId: string }) {
  const [state, action] = useActionState<ActionState, FormData>(replyToReporter, {});
  return (
    <form action={action}>
      <input type="hidden" name="reportId" value={reportId} />
      {state.error && <p className="error">{state.error}</p>}
      <label htmlFor="reply-body">Responder ao denunciante</label>
      <textarea
        id="reply-body"
        name="body"
        required
        {...validityMsg("Escreva a resposta.")}
      />
      <p style={{ marginTop: 12 }}>
        <Submit>Enviar resposta</Submit>
      </p>
    </form>
  );
}
