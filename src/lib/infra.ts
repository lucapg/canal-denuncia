// Métricas de infraestrutura da VPS para o backoffice (/backoffice). O app
// roda em Docker na própria VPS, então os números do host valem para o alerta:
// loadavg e /proc/meminfo do container refletem a máquina inteira, e o statfs
// do diretório de dados (volume ./data montado em /app/data) mede o disco que
// realmente guarda banco e anexos. Sem coleta externa: tudo é lido do sistema
// no momento da renderização da página.

import os from "os";
import path from "path";
import { promises as fsp } from "fs";
import { fmtNumero } from "./formato";

export type NivelAlerta = "ok" | "atencao" | "critico";

// Limiar de disco: alerta quando resta pouco espaço no volume dos dados.
export const DISCO_ATENCAO_PCT = 15; // < 15% livre → atenção
export const DISCO_CRITICO_PCT = 8; // < 8% livre → crítico

// Limiar de carga: load average (5 min) dividido pelo nº de CPUs. Até 0.9 a
// máquina acompanha; acima disso há fila; 1.5+ é sobrecarga sustentada.
export const CARGA_ATENCAO = 0.9;
export const CARGA_CRITICA = 1.5;

// Limiar de memória em uso (sobre a disponível real, ver memoriaInfo).
export const MEM_ATENCAO_PCT = 90;
export const MEM_CRITICO_PCT = 95;

export type DiscoInfo = {
  caminho: string;
  totalBytes: number;
  livreBytes: number;
  livrePct: number; // 0–100
  nivel: NivelAlerta;
};

// Diretório dos dados persistentes, derivado do DATABASE_URL: em produção
// "file:/app/data/prod.db" → /app/data; em dev o Prisma resolve caminhos
// relativos a partir de prisma/ ("file:./dev.db" → prisma/dev.db).
export function dataDir(): string {
  const url = process.env.DATABASE_URL ?? "";
  if (url.startsWith("file:")) {
    const p = url.slice("file:".length);
    const abs = path.isAbsolute(p) ? p : path.join(process.cwd(), "prisma", p);
    return path.dirname(abs);
  }
  return process.cwd();
}

export async function discoInfo(): Promise<DiscoInfo | null> {
  const caminho = dataDir();
  try {
    const s = await fsp.statfs(caminho);
    const total = Number(s.blocks) * Number(s.bsize);
    // bavail = blocos livres para usuário comum (desconta a reserva do root),
    // o mesmo "Avail" do df — é o espaço que o app de fato consegue usar.
    const livre = Number(s.bavail) * Number(s.bsize);
    if (!total) return null;
    const livrePct = (livre / total) * 100;
    const nivel: NivelAlerta =
      livrePct < DISCO_CRITICO_PCT
        ? "critico"
        : livrePct < DISCO_ATENCAO_PCT
          ? "atencao"
          : "ok";
    return { caminho, totalBytes: total, livreBytes: livre, livrePct, nivel };
  } catch {
    // statfs indisponível (plataforma sem suporte): a UI mostra "sem leitura".
    return null;
  }
}

export type CargaInfo = {
  load1: number;
  load5: number;
  load15: number;
  cpus: number;
  razao: number; // load5 / cpus
  nivel: NivelAlerta;
};

export function cargaInfo(): CargaInfo {
  const [load1, load5, load15] = os.loadavg();
  const cpus = Math.max(1, os.cpus().length);
  const razao = load5 / cpus;
  const nivel: NivelAlerta =
    razao >= CARGA_CRITICA
      ? "critico"
      : razao >= CARGA_ATENCAO
        ? "atencao"
        : "ok";
  return { load1, load5, load15, cpus, razao, nivel };
}

export type MemoriaInfo = {
  totalBytes: number;
  disponivelBytes: number;
  usadaPct: number; // 0–100
  nivel: NivelAlerta;
};

// os.freemem() no Linux é o MemFree, que NÃO conta o page cache — acusaria
// memória cheia numa máquina saudável. O MemAvailable do /proc/meminfo é a
// estimativa real do kernel; fora do Linux (dev no macOS), cai no freemem.
async function memoriaDisponivel(): Promise<number> {
  try {
    const meminfo = await fsp.readFile("/proc/meminfo", "utf8");
    const m = meminfo.match(/^MemAvailable:\s+(\d+)\s*kB/m);
    if (m) return Number(m[1]) * 1024;
  } catch {
    // sem /proc (macOS etc.) — segue o fallback
  }
  return os.freemem();
}

export async function memoriaInfo(): Promise<MemoriaInfo> {
  const totalBytes = os.totalmem();
  const disponivelBytes = await memoriaDisponivel();
  const usadaPct =
    totalBytes > 0 ? ((totalBytes - disponivelBytes) / totalBytes) * 100 : 0;
  const nivel: NivelAlerta =
    usadaPct >= MEM_CRITICO_PCT
      ? "critico"
      : usadaPct >= MEM_ATENCAO_PCT
        ? "atencao"
        : "ok";
  return { totalBytes, disponivelBytes, usadaPct, nivel };
}

export function fmtGB(bytes: number): string {
  return `${fmtNumero(bytes / 1024 ** 3, 1)} GB`;
}
