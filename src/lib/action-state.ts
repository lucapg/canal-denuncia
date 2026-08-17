// Estado devolvido pelas server actions usadas com `useActionState`.
//
// Um formato só para o que antes eram 14 (`{error?}`, `{ok; error?}`,
// `{ok?; error?; warn?}`, `{ok; error?; maskedEmail?}`…). Convenção:
//
// - `ok === undefined` → o formulário AINDA NÃO FOI submetido (é o estado
//   inicial que o componente passa ao `useActionState`; use `{}`).
// - `ok === false`     → a action recusou; `error` traz a mensagem para a UI
//   (`FormError`). É o único caminho que preenche `error`.
// - `ok === true`      → a action concluiu; o que ela tiver a devolver ao
//   cliente vai em `result` (tipado por `T`) — nunca em campos soltos.
//
// A UI deve testar `state.ok` (truthy) para sucesso e `state.error` para erro;
// nada depende de `ok === false` explicitamente, então o estado inicial `{}`
// e um `{ ok: false }` legado são equivalentes para o componente.
//
// Não migrado de propósito: `CheckoutResult` (/admin/assinatura) é uma união
// discriminada `{ok: true; url} | {ok: false; motivo}` consumida por um botão
// (não por `useActionState`) — o padrão mais correto para quem precisa
// distinguir motivos; fica como está.
//
// Este módulo é importado pelo canal do denunciante (src/app/c/**): NUNCA
// importar aqui nada que leia IP/headers (docs/anonimato.md).

export type ActionState<T = undefined> = {
  ok?: boolean;
  error?: string;
  result?: T;
};

// Recusa: `ok: false` + mensagem. `result` fica de fora — o parâmetro de
// tipo existe só para a recusa caber no estado da action que a devolve
// (`ActionState<string>` etc.); sem ele, `ActionState<undefined>` não é
// atribuível a `ActionState<string>` pela variância do TypeScript.
export function erro<T = undefined>(error: string): ActionState<T> {
  return { ok: false, error };
}

// Sucesso, com ou sem carga para o cliente.
export function sucesso(): ActionState;
export function sucesso<T>(result: T): ActionState<T>;
export function sucesso<T>(result?: T): ActionState<T> {
  return result === undefined ? { ok: true } : { ok: true, result };
}
