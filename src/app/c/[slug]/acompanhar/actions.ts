"use server";

import { prisma } from "@/lib/db";
import { trackSchema, trackMessageSchema } from "@/lib/validation";
import {
  authenticateReport,
  buildReporterView,
  addReporterMessage,
  type ReporterView,
} from "@/lib/reports";
import { rateLimit } from "@/lib/ratelimit";
import type { ActionState } from "@/lib/action-state";
import {
  checarHumano,
  ERRO_TURNSTILE,
  primeiroErro,
} from "@/lib/action-guards";

// ActionState estendido (não usa `result`): `view` é a denúncia autenticada e
// `protocol`/`password` voltam ao cliente para permitir o envio de novas
// mensagens sem re-login — o TrackClient lê os três direto do estado.
export type TrackState = ActionState & {
  view?: ReporterView;
  protocol?: string;
  password?: string;
};

export async function loadReport(
  slug: string,
  _prev: TrackState,
  formData: FormData,
): Promise<TrackState> {
  const rl = rateLimit(`track:${slug}`, 15, 60_000);
  if (!rl.ok)
    return { ok: false, error: "Muitas tentativas. Aguarde um momento." };

  // O slug identifica o canal (unidade); a autenticação da denúncia continua
  // no escopo da EMPRESA — o denunciante pode acompanhar por qualquer unidade.
  const channel = await prisma.channel.findUnique({ where: { slug } });
  if (!channel) return { ok: false, error: "Canal não encontrado." };

  // Anti-bot (quando configurado). Não coleta dados do denunciante — mesma
  // checagem do formulário de denúncia. A senha de acesso é curta e o
  // protocolo é conhecido: sem isto, só o rate limit por slug segurava a
  // adivinhação (auditoria 16/08/2026, achado M8).
  if (!(await checarHumano(formData))) {
    return { ok: false, error: ERRO_TURNSTILE };
  }

  const parsed = trackSchema.safeParse({
    protocol: formData.get("protocol"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: primeiroErro(parsed) };
  }

  const report = await authenticateReport(
    channel.companyId,
    parsed.data.protocol,
    parsed.data.password,
  );
  if (!report) return { ok: false, error: "Protocolo ou senha incorretos." };

  const view = await buildReporterView(report.id);
  if (!view) return { ok: false, error: "Denúncia não encontrada." };

  return {
    ok: true,
    view,
    protocol: parsed.data.protocol,
    password: parsed.data.password,
  };
}

export async function sendReporterMessage(
  slug: string,
  _prev: TrackState,
  formData: FormData,
): Promise<TrackState> {
  const rl = rateLimit(`trackmsg:${slug}`, 30, 60_000);
  if (!rl.ok)
    return { ok: false, error: "Muitas mensagens. Aguarde um momento." };

  const channel = await prisma.channel.findUnique({ where: { slug } });
  if (!channel) return { ok: false, error: "Canal não encontrado." };

  // Anti-bot também aqui: o envio autentica protocolo + senha de novo, logo é
  // a mesma superfície de adivinhação do acesso.
  if (!(await checarHumano(formData))) {
    return { ok: false, error: ERRO_TURNSTILE };
  }

  const parsed = trackMessageSchema.safeParse({
    protocol: formData.get("protocol"),
    password: formData.get("password"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return { ok: false, error: primeiroErro(parsed) };
  }

  const report = await authenticateReport(
    channel.companyId,
    parsed.data.protocol,
    parsed.data.password,
  );
  if (!report)
    return { ok: false, error: "Sessão inválida. Faça login novamente." };

  await addReporterMessage(channel.companyId, report.id, parsed.data.body);
  const view = await buildReporterView(report.id);

  return {
    ok: true,
    view: view ?? undefined,
    protocol: parsed.data.protocol,
    password: parsed.data.password,
  };
}
