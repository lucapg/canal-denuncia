"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { deleteUser, type UserActionState } from "./actions";

function ConfirmButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className="btn-danger"
      style={{ padding: "6px 12px", fontSize: "0.85rem" }}
      disabled={pending}
    >
      {pending ? "Excluindo..." : "Confirmar exclusão"}
    </button>
  );
}

// Confirmação em duas etapas (sem window.confirm): o primeiro clique arma a
// exclusão; só o segundo, em "Confirmar exclusão", envia a action.
export function DeleteUserButton({
  userId,
  userName,
}: {
  userId: string;
  userName: string;
}) {
  const [armed, setArmed] = useState(false);
  const [state, action] = useActionState<UserActionState, FormData>(
    deleteUser,
    {},
  );

  if (!armed) {
    return (
      <button
        type="button"
        className="btn-danger"
        style={{ padding: "6px 12px", fontSize: "0.85rem" }}
        onClick={() => setArmed(true)}
        aria-label={`Excluir usuário ${userName}`}
      >
        Excluir
      </button>
    );
  }

  return (
    <form
      action={action}
      style={{
        display: "inline-flex",
        gap: 6,
        alignItems: "center",
        flexWrap: "wrap",
      }}
    >
      <input type="hidden" name="userId" value={userId} />
      <ConfirmButton />
      <button
        type="button"
        className="btn-secondary"
        style={{ padding: "6px 12px", fontSize: "0.85rem" }}
        onClick={() => setArmed(false)}
      >
        Cancelar
      </button>
      {state.error && (
        <span className="error" style={{ display: "block", marginTop: 4 }}>
          {state.error}
        </span>
      )}
    </form>
  );
}
