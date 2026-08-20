import { prisma } from "../db";
import { encrypt, encryptNullable, decrypt, decryptNullable } from "./crypto";
import { hashSecret, verifySecret } from "../auth/hash";
import {
  generateProtocol,
  generateAccessPassword,
  normalizeProtocol,
} from "../protocol";
import { recordAudit } from "../audit";
import { screenMembersDetailed } from "./screening";
import { bloquearAvaliadores } from "./screening-lista";
import { refineScreeningInBackground } from "./ai-triage";
import {
  appendScreeningEvents,
  type ScreeningInfoEvent,
} from "./screening-info";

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

export type NewReportResult = {
  protocol: string;
  password: string;
  reportId: string;
};

export async function createReport(
  input: NewReportInput,
): Promise<NewReportResult> {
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
  // A identidade opcional do denunciante também é varrida: ela pode citar
  // vínculo direto com um avaliador (ex.: "sou assistente da Maria Souza").
  const screenedTexts = [
    input.description,
    input.location,
    input.witnesses,
    input.evidence,
    isAnonymous ? null : input.identity,
    ...(input.attachmentNames ?? []),
  ];
  const screened = screenMembersDetailed(screenedTexts, members);
  if (screened.length > 0) {
    const blocked = screened.map((s) => s.member.id);
    // Escrita atômica (screening-lista.ts): entre o create do relato e esta
    // linha, outro dono pode ter gravado na lista (re-triagem de usuário novo,
    // congelamento da reivindicação) — regravar a lista inteira apagaria isso.
    // O retorno comanda evento e refino: quem já estava bloqueado por outro
    // dono não ganha evento duplicado nem vai ao refino — que poderia liberar
    // um congelamento da cláusula 4.4 sem saber (check de 20/08/2026).
    const inseridos = await bloquearAvaliadores(report.id, blocked);
    const acrescentados = screened.filter((s) =>
      inseridos.includes(s.member.id),
    );
    // Explicabilidade (criptografada): quais termos bloquearam cada avaliador.
    const now = new Date().toISOString();
    await appendScreeningEvents(
      report.id,
      acrescentados.map((s): ScreeningInfoEvent => ({
        tipo: "bloqueio",
        adminId: s.member.id,
        origem: "criacao",
        termos: s.terms,
        em: now,
      })),
    );
    // Detalhe propositalmente genérico: não nomeia os impedidos (a própria
    // trilha é visível a quem acessa o caso). A contagem fica sobre `screened`
    // de propósito, não sobre `inseridos`: a trilha fala de IMPEDIMENTO, e
    // todos os detectados estão impedidos — por esta triagem ou por quem
    // escreveu antes (reivindicação, re-triagem). Autoria da escrita é assunto
    // da explicabilidade acima, que sai só para os acrescentados.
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
    // Refino por IA local (opcional, fire-and-forget): reavalia os bloqueios
    // sem segurar a resposta ao denunciante e SÓ remove com "não" claro.
    if (acrescentados.length > 0) {
      refineScreeningInBackground([
        {
          reportId: report.id,
          companyId: input.companyId,
          candidates: acrescentados.map((s) => ({
            id: s.member.id,
            terms: s.terms,
          })),
          reportText: screenedTexts.filter(Boolean).join("\n"),
        },
      ]);
    }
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

  // A triagem de conflito também vale para o acompanhamento: a mensagem nova
  // pode citar um avaliador que o relato original não citava (ex.: "quem me
  // assediou foi o João, do Financeiro"). O merge é APENAS ADITIVO — bloqueios
  // existentes nunca são removidos aqui; só o refino por IA local pode
  // liberar, e apenas com veredito "não" claro.
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    select: { descriptionEnc: true },
  });
  if (!report) return;
  const members = await prisma.admin.findMany({
    where: { companyId },
    select: { id: true, name: true, sector: true },
  });
  const screened = screenMembersDetailed([body], members);
  if (screened.length === 0) return;

  // Quem decide o que é "novo" é o banco, não uma leitura prévia: a escrita
  // atômica (screening-lista.ts) devolve só os ids que ela acrescentou AGORA —
  // outro dono pode ter bloqueado o mesmo avaliador nesse meio-tempo, e os
  // eventos e o refino abaixo valem só para o que esta mensagem acrescentou.
  const inseridos = await bloquearAvaliadores(
    reportId,
    screened.map((s) => s.member.id),
  );
  const added = screened.filter((s) => inseridos.includes(s.member.id));
  if (added.length === 0) return;
  const now = new Date().toISOString();
  await appendScreeningEvents(
    reportId,
    added.map((s): ScreeningInfoEvent => ({
      tipo: "bloqueio",
      adminId: s.member.id,
      origem: "mensagem",
      termos: s.terms,
      em: now,
    })),
  );
  // Mesmo detalhe genérico da criação: a trilha não nomeia os impedidos.
  await recordAudit({
    companyId,
    reportId,
    actorType: "SYSTEM",
    actorLabel: "Triagem automática",
    action: "TRIAGEM_CONFLITO",
    detail: `${added.length} avaliador(es) impedido(s) de acessar o caso por possível conflito de interesse citado em nova mensagem do denunciante.`,
  });
  // Refino por IA local só para os ids recém-adicionados. O modelo avalia a
  // mensagem nova junto com a descrição original — a mensagem sozinha pode
  // não ter contexto suficiente ("foi a Maria mesmo").
  refineScreeningInBackground([
    {
      reportId,
      companyId,
      candidates: added.map((s) => ({ id: s.member.id, terms: s.terms })),
      reportText: [decrypt(report.descriptionEnc), body].join("\n"),
    },
  ]);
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

// Textos do denunciante que a triagem de conflito varre num relato JÁ
// GRAVADO (re-triagem ao entrar avaliador novo — /admin/usuarios): a mesma
// lista da criação (relato, local, testemunhas, evidências e identidade
// opcional), descriptografada aqui para o painel não chamar `decrypt`.
export function textosDoRelatoParaTriagem(r: {
  descriptionEnc: string;
  locationEnc: string | null;
  witnessesEnc: string | null;
  evidenceEnc: string | null;
  identityEnc: string | null;
}): Array<string | null> {
  return [
    decrypt(r.descriptionEnc),
    decryptNullable(r.locationEnc),
    decryptNullable(r.witnessesEnc),
    decryptNullable(r.evidenceEnc),
    // A identidade opcional do denunciante também conta (mesma regra da
    // triagem feita na criação do relato).
    decryptNullable(r.identityEnc),
  ];
}

export async function buildReporterView(
  reportId: string,
): Promise<ReporterView | null> {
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
