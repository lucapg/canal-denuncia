// Trilha de auditoria do relatório de conformidade do painel: rótulos legíveis
// dos códigos de ação do AuditLog, resolução do nome do ator e montagem das
// linhas exibidas (funções puras — a consulta fica em consulta.ts).

import { fmtDataHora } from "../formato";

// Rótulos legíveis para os códigos de ação do AuditLog.
export const ACTION_LABELS: Record<string, string> = {
  REPORT_CREATED: "Denúncia registrada",
  REPORTER_MESSAGE: "Mensagem do denunciante",
  ADMIN_MESSAGE: "Resposta ao denunciante",
  NOTE_ADDED: "Nota interna adicionada",
  STATUS_CHANGED: "Status alterado",
  ADMIN_LOGIN: "Login de usuário",
  ADMIN_LOGOUT: "Logout de usuário",
  USUARIO_CRIADO: "Usuário cadastrado",
  // Mesmo código para o histórico (até 08/2026 abrir a página gravava
  // "gerado"); hoje só exportar CSV e imprimir/salvar PDF registram.
  RELATORIO_GERADO: "Relatório de conformidade exportado/impresso",
  EMPRESA_CRIADA: "Empresa criada",
  TERMO_ACEITO: "Termo de Adesão aceito",
  TERMO_NOTIFICADO: "Aviso de nova versão do Termo de Adesão enviado",
  SENHA_REDEFINIDA: "Senha redefinida",
  SENHA_TROCA_SOLICITADA:
    "Troca de senha solicitada (aguardando confirmação por e-mail)",
  SENHA_ALTERADA: "Senha alterada",
  TRIAGEM_CONFLITO: "Triagem de conflito de interesses",
  RESTRICAO_MANUAL: "Restrição manual de avaliador",
  USUARIO_EXCLUIDO: "Usuário excluído",
  PRIORIDADE_ALTERADA: "Prioridade alterada",
  UNIDADE_CRIADA: "Unidade criada",
  UNIDADE_EDITADA: "Unidade alterada",
  UNIDADE_EXCLUIDA: "Unidade excluída",
  PERSONALIZACAO_ALTERADA: "Personalização alterada",
  // Relatório de verificação emitido PELA PLATAFORMA à fiscalização (Termo,
  // cl. 8) — src/lib/relatorio-fiscalizacao/. Não confundir com RELATORIO_GERADO.
  RELATORIO_FISCALIZACAO_EMITIDO:
    "Relatório de verificação emitido pela plataforma",
  RELATORIO_FISCALIZACAO_REVOGADO:
    "Relatório de verificação revogado pela plataforma",
  RELATORIO_FISCALIZACAO_BAIXADO: "Relatório de verificação baixado",
  // Eventos de ACESSO (leitura) e de segurança — fora do filtro padrão da
  // trilha impressa (AuditTrail.DEFAULT_ACTIONS); entram quando o auditor
  // marca "todas".
  REPORT_VIEWED: "Caso aberto por avaliador",
  ATTACHMENT_DOWNLOADED: "Anexo baixado",
  ADMIN_LOGIN_FALHA: "Tentativa de login com senha incorreta",
};

export function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

// Evento da trilha como sai da consulta (só metadados; `detail` nunca traz
// relato, mensagem ou identidade — ver src/lib/audit.ts).
export type EventoAuditoria = {
  id: string;
  actorType: string;
  actorId: string | null;
  actorLabel: string | null;
  action: string;
  detail: string | null;
  createdAt: Date;
  report: { protocol: string } | null;
};

// Linha exibida na trilha (AuditTrail): data já formatada, ator resolvido.
export type AuditRow = {
  id: string;
  when: string;
  actor: string;
  action: string;
  label: string;
  protocol: string | null;
  detail: string;
};

// Nome ATUAL do admin quando ele ainda existe (rastreabilidade); senão o
// rótulo gravado no evento; por último o tipo do ator.
export function resolveActor(
  a: { actorType: string; actorId: string | null; actorLabel: string | null },
  adminName: ReadonlyMap<string, string>,
): string {
  if (a.actorType === "ADMIN" && a.actorId && adminName.has(a.actorId)) {
    return adminName.get(a.actorId) as string;
  }
  return a.actorLabel ?? a.actorType;
}

// Trilha exibida do mais recente para o mais antigo (a consulta permanece
// ascendente porque o cálculo de tempo até conclusão depende dessa ordem).
export function montarLinhasDaTrilha(
  audits: EventoAuditoria[],
  adminName: ReadonlyMap<string, string>,
): AuditRow[] {
  return audits
    .map((a) => ({
      id: a.id,
      when: fmtDataHora(a.createdAt),
      actor: resolveActor(a, adminName),
      action: a.action,
      label: actionLabel(a.action),
      protocol: a.report?.protocol ?? null,
      detail: a.detail ?? "",
    }))
    .reverse();
}
