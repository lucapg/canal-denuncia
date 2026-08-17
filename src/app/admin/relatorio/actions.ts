"use server";

import { requirePainelAccess } from "@/lib/auth/session";
import { recordAuditDedup } from "@/lib/audit";
import { rateLimit } from "@/lib/auth/ratelimit";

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
  // Um ADMIN autenticado poderia inflar a própria trilha clicando em série:
  // limite por conta e deduplicação de 2 min (mesma janela do download de
  // relatório à fiscalização) mantêm a trilha legível.
  if (!rateLimit("relatorio-impressao", acesso.admin.id).ok) return;
  await recordAuditDedup(
    {
      companyId: acesso.admin.companyId,
      actorType: "ADMIN",
      actorId: acesso.admin.id,
      actorLabel: acesso.admin.name,
      action: "RELATORIO_GERADO",
      detail: "Relatório de conformidade impresso ou salvo em PDF",
    },
    2 * 60_000,
    { matchDetail: true },
  );
}
