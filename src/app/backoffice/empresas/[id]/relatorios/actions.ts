"use server";

// Emissão e revogação do relatório de verificação à fiscalização (Termo v9,
// cláusula 8) a partir do backoffice — docs/relatorio-fiscalizacao-plano.md
// §4/§7 (passo 10). Toda a regra (termo v9+, período por dia, snapshot só
// de metadados, PDF/CSV, hashes, auditoria) mora em
// src/lib/relatorio-fiscalizacao/; aqui só se lê o formulário, chama o
// módulo e volta à página da empresa com a mensagem certa (`?msg=`).
//
// Erros do módulo (ErroRelatorio) viram `?msg=rel-erro&erro=<codigo>` — a
// página traduz o código para a mensagem pt-BR (whitelist; nada de texto
// livre refletido na URL). Sessão do backoffice obrigatória, como nas ações
// comerciais de ../actions.ts.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isBackofficeSession } from "@/lib/backoffice";
import { publicBaseUrl } from "@/lib/public-url";
import {
  emitirRelatorio,
  revogarRelatorio,
  ErroRelatorio,
  type SolicitanteTipo,
} from "@/lib/relatorio-fiscalizacao";

async function requireBackoffice(): Promise<void> {
  if (!(await isBackofficeSession())) redirect("/backoffice/login");
}

function backTo(companyId: string, query: string): never {
  revalidatePath(`/backoffice/empresas/${companyId}`);
  redirect(`/backoffice/empresas/${companyId}?${query}`);
}

function campo(formData: FormData, nome: string): string {
  const v = formData.get(nome);
  return typeof v === "string" ? v.trim() : "";
}

// Código de erro extra desta camada (não existe no módulo): a caixa de
// confirmação do formulário não foi marcada.
export type ErroFormularioRelatorio = "CONFIRMACAO_OBRIGATORIA" | "INESPERADO";

export async function emitirRelatorioFiscalizacao(formData: FormData): Promise<void> {
  await requireBackoffice();

  const companyId = campo(formData, "companyId");
  if (!companyId) redirect("/backoffice/empresas");

  if (campo(formData, "confirmo") !== "on") {
    backTo(companyId, "msg=rel-erro&erro=CONFIRMACAO_OBRIGATORIA");
  }

  // Sem redirect dentro do try: redirect() lança e seria engolido pelo catch.
  let resultado: { id: string } | null = null;
  let erro: string | null = null;
  try {
    resultado = await emitirRelatorio({
      companyId,
      periodo: { inicioDia: campo(formData, "inicio"), fimDia: campo(formData, "fim") },
      // O módulo valida o tipo (DADOS_INVALIDOS se não for um dos dois).
      solicitanteTipo: campo(formData, "solicitanteTipo") as SolicitanteTipo,
      solicitante: campo(formData, "solicitante"),
      destinatario: campo(formData, "destinatario"),
      urlBase: await publicBaseUrl(),
    });
  } catch (e) {
    if (e instanceof ErroRelatorio) {
      erro = e.codigo;
    } else {
      console.error("[backoffice] emissão do relatório de verificação falhou:", e);
      erro = "INESPERADO";
    }
  }
  if (!resultado) {
    backTo(companyId, `msg=rel-erro&erro=${encodeURIComponent(erro ?? "INESPERADO")}`);
  }
  backTo(companyId, `msg=rel-emitido&rid=${encodeURIComponent(resultado.id)}`);
}

export async function revogarRelatorioFiscalizacao(formData: FormData): Promise<void> {
  await requireBackoffice();

  const companyId = campo(formData, "companyId");
  const rid = campo(formData, "rid");
  if (!companyId) redirect("/backoffice/empresas");

  let erro: string | null = null;
  try {
    // companyId restringe: um rid de outra empresa não é revogado daqui.
    await revogarRelatorio({ id: rid, motivo: campo(formData, "motivo"), companyId });
  } catch (e) {
    if (e instanceof ErroRelatorio) {
      erro = e.codigo;
    } else {
      console.error("[backoffice] revogação do relatório de verificação falhou:", e);
      erro = "INESPERADO";
    }
  }
  if (erro) backTo(companyId, `msg=rel-erro&erro=${encodeURIComponent(erro)}`);
  backTo(companyId, "msg=rel-revogado");
}
