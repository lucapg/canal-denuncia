"use server";

import { prisma } from "@/lib/db";
import { reportSchema } from "@/lib/validation";
import { createReport } from "@/lib/reports";
import { rateLimit } from "@/lib/ratelimit";
import { verifyTurnstile } from "@/lib/turnstile";
import {
  MAX_FILES,
  MAX_FILE_BYTES,
  sniffAttachmentMime,
  saveAttachments,
  purgeExpiredAttachments,
} from "@/lib/attachments";

// O <input type="date"> envia "YYYY-MM-DD"; guardamos em pt-BR (dd/mm/aaaa),
// que é como o admin e o acompanhamento exibem o texto livre já existente.
function formatIncidentDate(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : value;
}

export type SubmitState = {
  ok: boolean;
  error?: string;
  result?: { protocol: string; password: string };
};

export async function submitReport(
  slug: string,
  _prev: SubmitState,
  formData: FormData,
): Promise<SubmitState> {
  // Rate limit por canal (chave logica, sem qualquer dado do denunciante).
  const rl = rateLimit(`report:${slug}`, 10, 60_000);
  if (!rl.ok) {
    return { ok: false, error: "Muitos envios. Tente novamente em instantes." };
  }

  // O slug identifica o canal (unidade); a denúncia registra em qual unidade
  // foi feita via channelId.
  const channel = await prisma.channel.findUnique({ where: { slug } });
  if (!channel) return { ok: false, error: "Canal não encontrado." };

  // Anti-bot (quando configurado). Não coleta dados do denunciante.
  const human = await verifyTurnstile(formData.get("cf-turnstile-response"));
  if (!human) {
    return { ok: false, error: 'Confirme que você é humano e tente de novo.' };
  }

  const parsed = reportSchema.safeParse({
    category: formData.get("category"),
    description: formData.get("description"),
    incidentDate: formData.get("incidentDate") ?? "",
    location: formData.get("location") ?? "",
    relation: formData.get("relation") ?? "",
    witnesses: formData.get("witnesses") ?? "",
    evidence: formData.get("evidence") ?? "",
    identify: formData.get("identify"),
    identityName: formData.get("identityName") ?? "",
    identityEmail: formData.get("identityEmail") ?? "",
    identityPhone: formData.get("identityPhone") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  const data = parsed.data;

  // Anexos (opcionais): valida quantidade, tamanho e tipo REAL (magic bytes)
  // antes de criar o relato — nada é gravado se algum arquivo for inválido.
  const rawFiles = formData
    .getAll("attachments")
    .filter((f): f is File => f instanceof File && f.size > 0);
  if (rawFiles.length > MAX_FILES) {
    return {
      ok: false,
      error: `Envie no máximo ${MAX_FILES} arquivos.`,
    };
  }
  const files: { name: string; mime: string; data: Buffer }[] = [];
  for (const f of rawFiles) {
    if (f.size > MAX_FILE_BYTES) {
      return {
        ok: false,
        error: `Cada arquivo pode ter no máximo 5 MB (${f.name} excede o limite).`,
      };
    }
    const buf = Buffer.from(await f.arrayBuffer());
    const mime = sniffAttachmentMime(buf);
    if (!mime) {
      return {
        ok: false,
        error: `Formato não aceito (${f.name}). Envie JPG, JPEG, PNG ou PDF.`,
      };
    }
    files.push({ name: f.name, mime, data: buf });
  }

  // Identificação estruturada: guardamos como JSON (criptografado) apenas os
  // campos preenchidos, com o nome sempre presente. Anônimo → nada.
  let identity: string | undefined;
  if (data.identify === "identificar") {
    const contato: Record<string, string> = { nome: data.identityName!.trim() };
    if (data.identityEmail?.trim()) contato.email = data.identityEmail.trim();
    if (data.identityPhone?.trim()) contato.telefone = data.identityPhone.trim();
    identity = JSON.stringify(contato);
  }

  const { protocol, password, reportId } = await createReport({
    companyId: channel.companyId,
    channelId: channel.id,
    category: data.category,
    description: data.description,
    incidentDate: data.incidentDate
      ? formatIncidentDate(data.incidentDate)
      : undefined,
    location: data.location || undefined,
    relation: data.relation || undefined,
    witnesses: data.witnesses || undefined,
    evidence: data.evidence || undefined,
    identity,
    // Nomes dos anexos entram na triagem de conflito de interesse.
    attachmentNames: files.map((f) => f.name),
  });

  if (files.length > 0) {
    await saveAttachments(reportId, files);
  }
  // Expurgo oportunista da retenção de 1 ano.
  await purgeExpiredAttachments();

  return { ok: true, result: { protocol, password } };
}
