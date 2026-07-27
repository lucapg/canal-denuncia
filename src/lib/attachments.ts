import fs from "fs/promises";
import path from "path";
import { prisma } from "./db";
import { encryptBuffer, decryptBuffer } from "./crypto";

// Anexos do relato: poucos arquivos, pequenos, por tempo limitado — o canal
// não é um repositório de provas, é o meio de indicá-las. Limites e retenção
// existem para não sobrecarregar o servidor:
export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB por arquivo
export const RETENTION_DAYS = 365; // 1 ano — informado ao denunciante e no termo

// Diretório no volume de dados (persistente no deploy): /app/data em produção.
const BASE_DIR = process.env.ATTACHMENTS_DIR || "./data/anexos";

function fileDir(reportId: string): string {
  return path.join(BASE_DIR, reportId);
}

function filePath(reportId: string, attachmentId: string): string {
  return path.join(fileDir(reportId), `${attachmentId}.bin`);
}

// Tipo real por magic bytes — nunca pela extensão/Content-Type declarados.
export function sniffAttachmentMime(buf: Buffer): string | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "image/png";
  }
  if (buf.length >= 5 && buf.subarray(0, 5).toString("latin1") === "%PDF-") {
    return "application/pdf";
  }
  return null;
}

function sanitizeFilename(name: string): string {
  const base = path.basename(name).replace(/[^\p{L}\p{N}._ -]/gu, "_");
  return base.slice(0, 120) || "anexo";
}

// Grava os anexos validados (criptografados) e registra no banco.
export async function saveAttachments(
  reportId: string,
  files: { name: string; mime: string; data: Buffer }[],
): Promise<void> {
  if (files.length === 0) return;
  await fs.mkdir(fileDir(reportId), { recursive: true });
  const expiresAt = new Date(Date.now() + RETENTION_DAYS * 24 * 60 * 60 * 1000);
  for (const f of files) {
    const row = await prisma.attachment.create({
      data: {
        reportId,
        filename: sanitizeFilename(f.name),
        mime: f.mime,
        size: f.data.length,
        expiresAt,
      },
    });
    await fs.writeFile(filePath(reportId, row.id), encryptBuffer(f.data));
  }
}

// Lê e decripta um anexo (para download autorizado no painel).
export async function readAttachment(
  reportId: string,
  attachmentId: string,
): Promise<Buffer | null> {
  try {
    const raw = await fs.readFile(filePath(reportId, attachmentId));
    return decryptBuffer(raw);
  } catch {
    return null;
  }
}

// Expurgo da retenção (1 ano): remove arquivos e registros vencidos. Chamado
// de forma oportunista (novo relato / abertura do painel) — barato quando não
// há nada a fazer.
export async function purgeExpiredAttachments(): Promise<number> {
  const expired = await prisma.attachment.findMany({
    where: { expiresAt: { lte: new Date() } },
    select: { id: true, reportId: true },
  });
  for (const a of expired) {
    await fs.rm(filePath(a.reportId, a.id), { force: true });
    await prisma.attachment.delete({ where: { id: a.id } });
    // Remove o diretório do relato se ficou vazio.
    try {
      const rest = await fs.readdir(fileDir(a.reportId));
      if (rest.length === 0) await fs.rmdir(fileDir(a.reportId));
    } catch {
      // diretório já ausente — nada a fazer
    }
  }
  return expired.length;
}
