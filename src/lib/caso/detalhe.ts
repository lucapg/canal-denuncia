// Detalhe de um caso para o painel: carrega, autoriza e DESCRIPTOGRAFA UMA
// VEZ, devolvendo um DTO em claro para a página renderizar sem chamar
// `decrypt` (facilita auditar onde os campos sensíveis são abertos:
// grep de `decrypt(` em src/app/** deve dar zero).
//
// Efeito colateral intencional: abrir o caso expõe relato, identidade e
// mensagens decriptados, então a leitura fica registrada na trilha
// (REPORT_VIEWED, deduplicado por avaliador e caso em 60 min — recarga e
// troca de aba não viram linhas novas). O registro mora AQUI, junto da
// descriptografia, para nenhum consumidor obter o texto em claro sem
// deixar rastro (auditoria 16/08/2026: trilha registra leitura).

import type { SessionAdmin } from "../auth/session";
import { prisma } from "../db";
import { decrypt, decryptNullable } from "./crypto";
import { recordAuditDedup } from "../audit";
import { parseBlockedIds } from "./screening";
import { casoAcessivel } from "./acesso";

// Janela de deduplicação do REPORT_VIEWED (mesmo avaliador, mesmo caso).
export const REPORT_VIEWED_DEDUP_MS = 60 * 60 * 1000;

// Derivado da sessão real (não um objeto estrutural qualquer): impede que um
// companyId vindo de formulário se passe por sessão (check de segurança 17/08).
// Inclui os dois campos da cláusula 4.4 (data do vínculo e marco da conta):
// sem eles, a página do caso aplicaria só a triagem, e um vínculo criado depois
// de uma reivindicação abriria relato anterior a ela.
export type AvaliadorSessao = Pick<
  SessionAdmin,
  | "id"
  | "name"
  | "companyId"
  | "criadoEm"
  | "contaReivindicadaEm"
  | "congeladoAte"
>;

// A identificação é armazenada como JSON estruturado {nome, email?, telefone?}.
// Registros antigos podem estar em texto livre — nesse caso vai cru em `texto`.
export type ContatoDenunciante = {
  nome?: string;
  email?: string;
  telefone?: string;
};

export type IdentidadeDenunciante =
  | { formato: "contato"; contato: ContatoDenunciante }
  | { formato: "texto"; texto: string | null };

export type MensagemCaso = {
  id: string;
  sender: string; // "ADMIN" | "REPORTER"
  autor: string; // nome do avaliador, "Responsável" ou "Denunciante"
  texto: string;
  createdAt: Date;
};

export type NotaCaso = {
  id: string;
  autor: string; // nome do avaliador ou "Responsável"
  texto: string;
  createdAt: Date;
};

export type AnexoCaso = {
  id: string;
  filename: string;
  mime: string;
  size: number;
  expiresAt: Date;
};

export type EventoTrilhaCaso = {
  id: string;
  createdAt: Date;
  ator: string; // actorLabel ou, na falta, actorType
  action: string;
  detail: string | null;
};

export type AvaliadorComAcesso = {
  id: string;
  name: string;
  sector: string | null;
};

export type CasoPainel = {
  id: string;
  protocol: string;
  category: string;
  status: string;
  priority: string | null;
  isAnonymous: boolean;
  incidentDate: string | null;
  reporterRelation: string | null;
  // Unidade (canal) em que a denúncia foi registrada — preenchida SÓ quando a
  // empresa tem mais de um canal; com um canal só sai null e a página não
  // exibe nada. Caso legado sem channelId conta como "Principal" (mesma
  // convenção da lista de denúncias e do relatório).
  unidade: string | null;
  createdAt: Date;
  updatedAt: Date;
  // Campos sensíveis já em claro.
  relato: {
    descricao: string;
    local: string | null;
    testemunhas: string | null;
    evidencias: string | null;
  };
  identidade: IdentidadeDenunciante;
  mensagens: MensagemCaso[]; // ordem cronológica
  notas: NotaCaso[]; // mais recente primeiro
  anexos: AnexoCaso[]; // só metadados; o arquivo sai por /admin/anexos/[id]
  trilha: EventoTrilhaCaso[]; // mais recente primeiro
  // Triagem de conflito: avaliadores da empresa que AINDA têm acesso ao caso
  // (quem foi bloqueado pela triagem ou por restrição manual fica de fora —
  // e a lista, de propósito, não revela quem são).
  avaliadoresComAcesso: AvaliadorComAcesso[];
};

function parseIdentidade(identity: string | null): IdentidadeDenunciante {
  if (identity) {
    try {
      const p = JSON.parse(identity);
      if (p && typeof p === "object") {
        return { formato: "contato", contato: p as ContatoDenunciante };
      }
    } catch {
      // texto livre (registro antigo)
    }
  }
  return { formato: "texto", texto: identity };
}

// Carrega o caso para o painel do avaliador `admin`. Devolve `null` quando o
// caso não existe, é de outra empresa ou o avaliador está impedido pela
// triagem (mesma regra das actions — src/lib/caso/acesso.ts); nesse caso nada
// é descriptografado nem registrado.
export async function carregarCasoParaPainel(
  reportId: string,
  admin: AvaliadorSessao,
): Promise<CasoPainel | null> {
  const report = casoAcessivel(
    await prisma.report.findUnique({
      where: { id: reportId },
      include: {
        channel: { select: { name: true } },
        messages: { orderBy: { createdAt: "asc" } },
        notes: { orderBy: { createdAt: "desc" } },
        audits: { orderBy: { createdAt: "desc" } },
        attachments: { orderBy: { createdAt: "asc" } },
      },
    }),
    admin,
  );
  if (!report) return null;

  // Trilha de LEITURA (ver cabeçalho). A linha recém-gravada aparece na
  // trilha do caso na próxima renderização — como antes.
  await recordAuditDedup(
    {
      companyId: admin.companyId,
      reportId: report.id,
      actorType: "ADMIN",
      actorId: admin.id,
      actorLabel: admin.name,
      action: "REPORT_VIEWED",
    },
    REPORT_VIEWED_DEDUP_MS,
  );

  // Avaliadores da empresa: resolvem os nomes dos autores de mensagens e
  // notas (authorId é sempre um Admin desta empresa; excluído → "Responsável")
  // e alimentam a lista de quem ainda tem acesso ao caso.
  const membros = await prisma.admin.findMany({
    where: { companyId: admin.companyId },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, sector: true },
  });
  const nomeDoAutor = new Map(membros.map((m) => [m.id, m.name]));
  const bloqueados = parseBlockedIds(report.screeningBlockedIds);
  // Unidade só interessa quando a empresa é multiUnit (mais de um canal) —
  // com um só, o campo sai null e a página do caso não muda.
  const canais = await prisma.channel.count({
    where: { companyId: admin.companyId },
  });

  return {
    id: report.id,
    protocol: report.protocol,
    category: report.category,
    status: report.status,
    priority: report.priority,
    isAnonymous: report.isAnonymous,
    incidentDate: report.incidentDate,
    reporterRelation: report.reporterRelation,
    unidade: canais > 1 ? (report.channel?.name ?? "Principal") : null,
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
    relato: {
      descricao: decrypt(report.descriptionEnc),
      local: decryptNullable(report.locationEnc),
      testemunhas: decryptNullable(report.witnessesEnc),
      evidencias: decryptNullable(report.evidenceEnc),
    },
    identidade: parseIdentidade(decryptNullable(report.identityEnc)),
    mensagens: report.messages.map((m) => ({
      id: m.id,
      sender: m.sender,
      autor:
        m.sender === "ADMIN"
          ? ((m.authorId && nomeDoAutor.get(m.authorId)) ?? "Responsável")
          : "Denunciante",
      texto: decrypt(m.bodyEnc),
      createdAt: m.createdAt,
    })),
    notas: report.notes.map((n) => ({
      id: n.id,
      autor: nomeDoAutor.get(n.authorId) ?? "Responsável",
      texto: decrypt(n.bodyEnc),
      createdAt: n.createdAt,
    })),
    anexos: report.attachments.map((a) => ({
      id: a.id,
      filename: a.filename,
      mime: a.mime,
      size: a.size,
      expiresAt: a.expiresAt,
    })),
    trilha: report.audits.map((a) => ({
      id: a.id,
      createdAt: a.createdAt,
      ator: a.actorLabel ?? a.actorType,
      action: a.action,
      detail: a.detail,
    })),
    avaliadoresComAcesso: membros.filter((m) => !bloqueados.includes(m.id)),
  };
}
