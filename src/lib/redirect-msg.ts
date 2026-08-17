import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

// Fim de server action que volta para uma página com um aviso na query
// (?msg=…): revalida a página e redireciona. `never` porque redirect() lança.
// (Trocar o padrão ?msg= por estado é Fase 2 do plano de refatoração.)
export function voltarCom(path: string, params: Record<string, string>): never {
  revalidatePath(path);
  const query = new URLSearchParams(params).toString();
  redirect(query ? `${path}?${query}` : path);
}
