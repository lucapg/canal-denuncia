"use server";

import { requirePainelAccess } from "@/lib/auth/session";
import { auditarComoAdmin } from "@/lib/audit";

// Registro na trilha de que o relatório de conformidade foi IMPRESSO/salvo em
// PDF — disparado pelo clique em "Imprimir / salvar PDF" (PrintButton), antes
// de abrir o diálogo de impressão. Abrir a página não gera mais evento
// (Fase 2, §10a); a exportação em CSV registra na própria rota de download.
// Mesmo action name RELATORIO_GERADO do histórico; o `detail` distingue.
//
// Não devolve nada e não lança para o cliente: sem sessão válida (ou painel
// bloqueado por cobrança) simplesmente não registra — a impressão em si é
// local ao navegador e a página já exigiu login para ser renderizada.
export async function registrarImpressaoRelatorio(): Promise<void> {
  const acesso = await requirePainelAccess();
  if (!acesso.ok) return;
  await auditarComoAdmin(
    acesso.admin,
    "RELATORIO_GERADO",
    "Relatório de conformidade impresso ou salvo em PDF",
  );
}
