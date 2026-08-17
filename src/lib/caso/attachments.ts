import fs from "fs/promises";
import path from "path";
import { after } from "next/server";
import { prisma } from "../db";
import { encryptBuffer, decryptBuffer } from "./crypto";
import { discoInfo, DISCO_CRITICO_PCT } from "../infra";

// Anexos do relato: poucos arquivos, pequenos, por tempo limitado — o canal
// não é um repositório de provas, é o meio de indicá-las. Limites e retenção
// existem para não sobrecarregar o servidor:
export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB por arquivo
export const MAX_TOTAL_BYTES = 15 * 1024 * 1024; // 15 MB somando os anexos do relato
export const RETENTION_DAYS = 365; // 1 ano — informado ao denunciante e no termo

// Teto agregado (auditoria 16/08, M7): o volume ./data guarda os anexos E o
// prod.db, então um canal público sem cota poderia encher o disco do banco.
// Três camadas, todas sem qualquer dado do denunciante (docs/anonimato.md):
//  1. teto por relato (MAX_TOTAL_BYTES);
//  2. cota diária de bytes por empresa, em memória (reinicia com o processo —
//     suficiente para conter abuso, como o rate limit);
//  3. espaço livre no diretório de dados antes de gravar.
export const DAILY_QUOTA_BYTES = 200 * 1024 * 1024; // 200 MB/dia por empresa
export const DAILY_QUOTA_WINDOW_MS = 24 * 60 * 60 * 1000;
export const MIN_DISK_FREE_BYTES = 500 * 1024 * 1024; // 500 MB livres, no mínimo

export type JanelaCota = { usadoBytes: number; iniciadaEm: number };
export type ResultadoCota = {
  ok: boolean;
  usadoBytes: number; // já contando os bytes pedidos, se aceitos
  restanteBytes: number;
  janela: JanelaCota;
};

// Núcleo puro da cota: dada a janela atual (ou nenhuma), decide se `bytes`
// cabem e devolve a janela seguinte. Janela fixa de 24 h contada do primeiro
// byte; vencida, recomeça do zero. Sem estado global — testável direto.
export function avaliaCota(
  janela: JanelaCota | undefined,
  bytes: number,
  agora: number,
  limite = DAILY_QUOTA_BYTES,
  janelaMs = DAILY_QUOTA_WINDOW_MS,
): ResultadoCota {
  const atual =
    !janela || agora - janela.iniciadaEm >= janelaMs
      ? { usadoBytes: 0, iniciadaEm: agora }
      : janela;
  if (bytes < 0) bytes = 0;
  if (atual.usadoBytes + bytes > limite) {
    return {
      ok: false,
      usadoBytes: atual.usadoBytes,
      restanteBytes: Math.max(0, limite - atual.usadoBytes),
      janela: atual,
    };
  }
  const nova = {
    usadoBytes: atual.usadoBytes + bytes,
    iniciadaEm: atual.iniciadaEm,
  };
  return {
    ok: true,
    usadoBytes: nova.usadoBytes,
    restanteBytes: limite - nova.usadoBytes,
    janela: nova,
  };
}

// Estado do processo: uma janela por chave lógica (id da empresa). O tamanho
// do Map é limitado ao número de empresas ativas; janelas vencidas são
// varridas de vez em quando para não acumular chaves de contas antigas.
const cotas = new Map<string, JanelaCota>();
const VARREDURA_A_PARTIR_DE = 1000;

function varreCotasVencidas(agora: number): void {
  if (cotas.size < VARREDURA_A_PARTIR_DE) return;
  for (const [k, j] of cotas) {
    if (agora - j.iniciadaEm >= DAILY_QUOTA_WINDOW_MS) cotas.delete(k);
  }
}

// Verifica E reserva: se couber, os bytes já contam na cota (conservador —
// se a gravação falhar depois, sobra um pouco a menos hoje, nunca a mais).
export function verificaCotaDiaria(
  chave: string,
  bytes: number,
  agora = Date.now(),
): ResultadoCota {
  varreCotasVencidas(agora);
  const r = avaliaCota(cotas.get(chave), bytes, agora);
  cotas.set(chave, r.janela);
  return r;
}

// Só para testes: zera o estado em memória.
export function _resetCotasParaTeste(): void {
  cotas.clear();
}

// Decisão pura sobre o disco: recusa anexos quando o volume de dados está no
// nível crítico do backoffice OU abaixo de um piso absoluto (o percentual
// engana em discos pequenos).
export function discoAceitaAnexos(
  livreBytes: number,
  livrePct: number,
  minLivreBytes = MIN_DISK_FREE_BYTES,
  criticoPct = DISCO_CRITICO_PCT,
): boolean {
  return livreBytes >= minLivreBytes && livrePct >= criticoPct;
}

// Lê o espaço livre do diretório de dados (mesmo statfs do backoffice). Sem
// leitura possível (plataforma sem statfs), não bloqueia: o teto por relato
// e a cota diária continuam valendo.
export async function verificaEspacoParaAnexos(): Promise<boolean> {
  const d = await discoInfo();
  if (!d) return true;
  return discoAceitaAnexos(d.livreBytes, d.livrePct);
}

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
  if (
    buf.length >= 3 &&
    buf[0] === 0xff &&
    buf[1] === 0xd8 &&
    buf[2] === 0xff
  ) {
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

// Variante para rodar FORA do caminho da requisição (Fase 2, §10b): agenda o
// expurgo com `after()` do Next 15 — executa depois de a resposta ser
// enviada, sem atrasar o dashboard nem o registro do relato — e nunca lança:
// falha de disco/banco no expurgo vai para o log e não derruba a página nem
// a action. Continua oportunista (sem agendador; backlog em
// docs/politica-retencao.md §D).
export function agendarExpurgoDeAnexos(): void {
  after(async () => {
    try {
      await purgeExpiredAttachments();
    } catch (e) {
      console.warn("Expurgo de anexos vencidos falhou:", e);
    }
  });
}
