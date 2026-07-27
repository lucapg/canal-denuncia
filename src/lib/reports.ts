import { prisma } from "./db";
import { encrypt, encryptNullable, decrypt, decryptNullable } from "./crypto";
import { hashSecret, verifySecret } from "./hash";
import { generateProtocol, generateAccessPassword, normalizeProtocol } from "./protocol";
import { recordAudit } from "./audit";
import { screenMembers } from "./screening";

export type NewReportInput = {
  companyId: string;
  channelId?: string; // unidade (canal) em que a denúncia foi registrada
  category: string;
  description: string;
  incidentDate?: string;
  location?: string;
  relation?: string; // relação autodeclarada com a empresa (opcional)
  witnesses?: string; // testemunhas indicadas (opcional)
  evidence?: string; // onde encontrar evidências (opcional)
  identity?: string; // se fornecido, denunciante optou por se identificar
  attachmentNames?: string[]; // nomes de anexos — só para a triagem de conflito
};

export type NewReportResult = { protocol: string; password: string; reportId: string };

export async function createReport(input: NewReportInput): Promise<NewReportResult> {
  const password = generateAccessPassword();
  const accessPasswordHash = await hashSecret(password);

  // Garante protocolo unico (colisao e improvavel, mas verificamos).
  let protocol = generateProtocol();
  for (let i = 0; i < 5; i++) {
    const exists = await prisma.report.findUnique({ where: { protocol } });
    if (!exists) break;
    protocol = generateProtocol();
  }

  const isAnonymous = !input.identity || input.identity.trim() === "";

  const report = await prisma.report.create({
    data: {
      companyId: input.companyId,
      channelId: input.channelId ?? null,
      protocol,
      accessPasswordHash,
      category: input.category,
      status: "RECEBIDA",
      descriptionEnc: encrypt(input.description),
      locationEnc: encryptNullable(input.location),
      witnessesEnc: encryptNullable(input.witnesses),
      evidenceEnc: encryptNullable(input.evidence),
      identityEnc: isAnonymous ? null : encrypt(input.identity as string),
      isAnonymous,
      reporterRelation: input.relation?.trim() || null,
      incidentDate: input.incidentDate?.trim() || null,
    },
  });

  await recordAudit({
    companyId: input.companyId,
    reportId: report.id,
    actorType: "REPORTER",
    actorLabel: "Denunciante",
    action: "REPORT_CREATED",
    detail: `Categoria: ${input.category}`,
  });

  // Triagem de conflito de interesse ANTES de o caso chegar à equipe:
  // avaliadores citados no relato (nome/setor) ficam impedidos de vê-lo.
  const members = await prisma.admin.findMany({
    where: { companyId: input.companyId },
    select: { id: true, name: true, sector: true },
  });
  const blocked = screenMembers(
    [
      input.description,
      input.location,
      input.witnesses,
      input.evidence,
      ...(input.attachmentNames ?? []),
    ],
    members,
  );
  if (blocked.length > 0) {
    await prisma.report.update({
      where: { id: report.id },
      data: { screeningBlockedIds: JSON.stringify(blocked) },
    });
    // Detalhe propositalmente genérico: não nomeia os impedidos (a própria
    // trilha é visível a quem acessa o caso).
    const standby = blocked.length === members.length;
    await recordAudit({
      companyId: input.companyId,
      reportId: report.id,
      actorType: "SYSTEM",
      actorLabel: "Triagem automática",
      action: "TRIAGEM_CONFLITO",
      detail: standby
        ? `Todos os ${members.length} avaliador(es) atuais foram impedidos por possível conflito de interesse — caso em stand-by até haver avaliador sem conflito.`
        : `${blocked.length} de ${members.length} avaliador(es) impedido(s) de acessar o caso por possível conflito de interesse.`,
    });
  }

  return { protocol, password, reportId: report.id };
}

// Autentica o acesso do denunciante exigindo protocolo + senha juntos.
export async function authenticateReport(
  companyId: string,
  protocolInput: string,
  password: string,
) {
  const protocol = normalizeProtocol(protocolInput);
  const report = await prisma.report.findUnique({ where: { protocol } });
  if (!report || report.companyId !== companyId) return null;

  const valid = await verifySecret(report.accessPasswordHash, password);
  if (!valid) return null;

  return report;
}

export async function addReporterMessage(
  companyId: string,
  reportId: string,
  body: string,
): Promise<void> {
  await prisma.message.create({
    data: { reportId, sender: "REPORTER", bodyEnc: encrypt(body) },
  });
  await recordAudit({
    companyId,
    reportId,
    actorType: "REPORTER",
    actorLabel: "Denunciante",
    action: "REPORTER_MESSAGE",
  });
}

export type ReporterView = {
  protocol: string;
  status: string;
  category: string;
  createdAt: Date;
  description: string;
  location: string | null;
  incidentDate: string | null;
  identity: string | null;
  messages: { id: string; sender: string; body: string; createdAt: Date }[];
};

export async function buildReporterView(reportId: string): Promise<ReporterView | null> {
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!report) return null;

  return {
    protocol: report.protocol,
    status: report.status,
    category: report.category,
    createdAt: report.createdAt,
    description: decrypt(report.descriptionEnc),
    location: decryptNullable(report.locationEnc),
    incidentDate: report.incidentDate,
    identity: decryptNullable(report.identityEnc),
    messages: report.messages.map((m) => ({
      id: m.id,
      sender: m.sender,
      body: decrypt(m.bodyEnc),
      createdAt: m.createdAt,
    })),
  };
}
