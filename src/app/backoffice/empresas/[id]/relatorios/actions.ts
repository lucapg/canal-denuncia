"use server";

// Emissão e revogação do relatório de verificação à fiscalização (Termo,
// cláusula 8) a partir do backoffice — docs/relatorio-fiscalizacao-plano.md
// §4/§7 (passo 10). Toda a regra (termo aceito, período por dia, snapshot só
// de metadados, PDF/CSV, hashes, auditoria) mora em
// src/lib/relatorio-fiscalizacao/; aqui só se lê o formulário, chama o
// módulo e devolve à página o resultado em ESTADO (`ActionState`).
//
// Os códigos de erro do módulo (ErroRelatorio) viram texto pt-BR AQUI, por
// uma whitelist (`ERROS`) — nada de texto livre do módulo indo para a tela,
// e nada na URL: antes o retorno era `?msg=rel-erro&erro=<codigo>` e a
// página traduzia (Fase 2 §6 — estado em URL vaza no histórico e no
// Referer). Sessão do backoffice obrigatória, como nas ações comerciais de
// ../actions.ts.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { erro, sucesso, type ActionState } from "@/lib/action-state";
import { requireBackoffice } from "@/lib/auth/backoffice";
import { publicBaseUrl } from "@/lib/public-url";
import {
  diaBR,
  emitirRelatorio,
  revogarRelatorio,
  ErroRelatorio,
  type CodigoErroRelatorio,
  type SolicitanteTipo,
} from "@/lib/relatorio-fiscalizacao";

function campo(formData: FormData, nome: string): string {
  const v = formData.get(nome);
  return typeof v === "string" ? v.trim() : "";
}

// Códigos de erro desta camada, que não existem no módulo: a caixa de
// confirmação do formulário não marcada e a falha inesperada.
type ErroDoFormulario = "CONFIRMACAO_OBRIGATORIA" | "INESPERADO";

// Erros da emissão/revogação em pt-BR (antes o dicionário ERROS_RELATORIO da
// página; textos idênticos). O Record exaustivo faz o build quebrar se o
// módulo ganhar um código novo sem texto aqui.
const ERROS: Record<CodigoErroRelatorio | ErroDoFormulario, string> = {
  TERMO_SEM_CLAUSULA_8:
    "Emissão recusada: a empresa não tem versão do Termo de Adesão registrada, e a emissão depende da cláusula 8 (relatório à fiscalização) aceita por ela.",
  PERIODO_INVALIDO:
    "Período inválido: informe início e fim (AAAA-MM-DD), com início até o fim e fim não futuro (horário de Brasília).",
  DADOS_INVALIDOS:
    "Dados inválidos: preencha o tipo de solicitante, a identificação e o destinatário (até 300 caracteres cada).",
  EMPRESA_NAO_ENCONTRADA: "Empresa não encontrada.",
  CONTEUDO_NAO_PERMITIDO:
    "Emissão ABORTADA pela guarda de metadados: o snapshot continha texto fora do vocabulário permitido. Nada foi gravado — trate como bug e não emita até apurar.",
  RELATORIO_NAO_ENCONTRADO: "Relatório não encontrado para esta empresa.",
  JA_REVOGADO: "Este relatório já estava revogado.",
  MOTIVO_OBRIGATORIO: "Informe o motivo da revogação.",
  CONFIRMACAO_OBRIGATORIA:
    "Marque a confirmação de amparo na cláusula 8 para emitir.",
  INESPERADO:
    "Falha inesperada ao processar o relatório — veja o log do servidor. Nada foi gravado.",
};

function mensagemDeErro(codigo: string): string {
  return ERROS[codigo as keyof typeof ERROS] ?? ERROS.INESPERADO;
}

const MSG_REVOGADO =
  "Relatório de verificação revogado — /verificar passa a informar a revogação.";

// Dados do aviso pós-emissão (código, links e downloads) — o que a página
// montava a partir do `?msg=rel-emitido&rid=…`. Só primitivos: quem mostra o
// aviso é um componente de cliente.
export type AvisoEmissao = {
  companyId: string;
  id: string;
  codigo: string;
  totalCasos: number;
  periodoInicioBR: string;
  periodoFimBR: string;
  urlVerificacao: string;
};

export async function emitirRelatorioFiscalizacao(
  _anterior: ActionState<AvisoEmissao>,
  formData: FormData,
): Promise<ActionState<AvisoEmissao>> {
  await requireBackoffice();

  const companyId = campo(formData, "companyId");
  if (!companyId) redirect("/backoffice/empresas");

  if (campo(formData, "confirmo") !== "on") {
    return erro(mensagemDeErro("CONFIRMACAO_OBRIGATORIA"));
  }

  const inicioDia = campo(formData, "inicio");
  const fimDia = campo(formData, "fim");

  let resultado: {
    id: string;
    codigo: string;
    totalCasos: number;
    urlVerificacao: string;
  } | null = null;
  let codigoErro: string | null = null;
  try {
    resultado = await emitirRelatorio({
      companyId,
      periodo: { inicioDia, fimDia },
      // O módulo valida o tipo (DADOS_INVALIDOS se não for um dos dois).
      solicitanteTipo: campo(formData, "solicitanteTipo") as SolicitanteTipo,
      solicitante: campo(formData, "solicitante"),
      destinatario: campo(formData, "destinatario"),
      urlBase: await publicBaseUrl(),
    });
  } catch (e) {
    if (e instanceof ErroRelatorio) {
      codigoErro = e.codigo;
    } else {
      console.error(
        "[backoffice] emissão do relatório de verificação falhou:",
        e,
      );
      codigoErro = "INESPERADO";
    }
  }
  if (!resultado) return erro(mensagemDeErro(codigoErro ?? "INESPERADO"));

  // A lista de emissões da página precisa mostrar a nova.
  revalidatePath(`/backoffice/empresas/${companyId}`);
  return sucesso({
    companyId,
    id: resultado.id,
    codigo: resultado.codigo,
    totalCasos: resultado.totalCasos,
    // Os dias gravados são os do formulário (o módulo valida, não normaliza).
    periodoInicioBR: diaBR(inicioDia),
    periodoFimBR: diaBR(fimDia),
    urlVerificacao: resultado.urlVerificacao,
  });
}

export async function revogarRelatorioFiscalizacao(
  _anterior: ActionState<string>,
  formData: FormData,
): Promise<ActionState<string>> {
  await requireBackoffice();

  const companyId = campo(formData, "companyId");
  const rid = campo(formData, "rid");
  if (!companyId) redirect("/backoffice/empresas");

  let codigoErro: string | null = null;
  try {
    // companyId restringe: um rid de outra empresa não é revogado daqui.
    await revogarRelatorio({
      id: rid,
      motivo: campo(formData, "motivo"),
      companyId,
    });
  } catch (e) {
    if (e instanceof ErroRelatorio) {
      codigoErro = e.codigo;
    } else {
      console.error(
        "[backoffice] revogação do relatório de verificação falhou:",
        e,
      );
      codigoErro = "INESPERADO";
    }
  }
  if (codigoErro) return erro(mensagemDeErro(codigoErro));

  revalidatePath(`/backoffice/empresas/${companyId}`);
  return sucesso(MSG_REVOGADO);
}
