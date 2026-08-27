"use server";

import { prisma } from "@/lib/db";
import { reportSchema } from "@/lib/validation";
import { createReport } from "@/lib/caso/reports";
import { rateLimit } from "@/lib/auth/ratelimit";
import {
  MAX_ANEXOS,
  MAX_BYTES_POR_ANEXO,
  MAX_BYTES_POR_RELATO,
  detectaMimeDoAnexo,
  gravaAnexos,
  agendarExpurgoDeAnexos,
  verificaCotaDiaria,
  verificaEspacoParaAnexos,
} from "@/lib/caso/anexos";
import {
  checarHumano,
  ERRO_DADOS,
  ERRO_TURNSTILE,
  primeiroErro,
} from "@/lib/action-guards";
import type { ActionState } from "@/lib/action-state";

// O <input type="date"> envia "YYYY-MM-DD"; guardamos em pt-BR (dd/mm/aaaa),
// que é como o admin e o acompanhamento exibem o texto livre já existente.
function formatIncidentDate(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : value;
}

export type SubmitState = ActionState<{ protocol: string; password: string }>;

export async function submitReport(
  slug: string,
  _prev: SubmitState,
  formData: FormData,
): Promise<SubmitState> {
  // Rate limit por canal (chave logica, sem qualquer dado do denunciante).
  const rl = rateLimit("report", slug);
  if (!rl.ok) {
    return { ok: false, error: "Muitos envios. Tente novamente em instantes." };
  }

  // O slug identifica o canal (unidade); a denúncia registra em qual unidade
  // foi feita via channelId.
  const channel = await prisma.channel.findUnique({ where: { slug } });
  if (!channel) return { ok: false, error: "Canal não encontrado." };

  // Anti-bot (quando configurado). Não coleta dados do denunciante.
  if (!(await checarHumano(formData))) {
    return { ok: false, error: ERRO_TURNSTILE };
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
      error: primeiroErro(parsed),
    };
  }

  const data = parsed.data;

  // Unidade escolhida no formulário (o select só aparece quando a empresa tem
  // mais de um canal): o denunciante pode indicar em qual unidade o fato
  // aconteceu. Confiança zero no valor vindo do navegador — a unidade precisa
  // existir e pertencer à MESMA empresa do canal de entrada; unidade de outra
  // empresa ou inexistente é erro claro, nunca aceita em silêncio. Sem o
  // campo, vale o canal do link de entrada (comportamento de sempre).
  const unidadeBruta = formData.get("unidadeId");
  if (unidadeBruta !== null && typeof unidadeBruta !== "string") {
    return { ok: false, error: ERRO_DADOS };
  }
  let unidade = channel;
  if (unidadeBruta && unidadeBruta !== channel.id) {
    // Teto de tamanho só para não levar lixo arbitrário à consulta (um cuid
    // tem ~25 caracteres); acima disso trata como unidade inexistente.
    // Escopo na PRÓPRIA query (id + companyId): uma refatoração futura não
    // tem como devolver canal de outra empresa por este caminho.
    const escolhida =
      unidadeBruta.length <= 100
        ? await prisma.channel.findFirst({
            where: { id: unidadeBruta, companyId: channel.companyId },
          })
        : null;
    if (!escolhida) {
      return {
        ok: false,
        error:
          "Unidade inválida para este canal. Recarregue a página e tente de novo.",
      };
    }
    unidade = escolhida;
  }

  // Anexos (opcionais): valida quantidade, tamanho e tipo REAL (magic bytes)
  // antes de criar o relato — nada é gravado se algum arquivo for inválido.
  const rawFiles = formData
    .getAll("attachments")
    .filter((f): f is File => f instanceof File && f.size > 0);
  if (rawFiles.length > MAX_ANEXOS) {
    return {
      ok: false,
      error: `Envie no máximo ${MAX_ANEXOS} arquivos.`,
    };
  }
  // Tamanhos declarados pelo multipart: teto por arquivo e teto agregado do
  // relato, decididos ANTES de ler qualquer byte para a memória.
  let totalBytes = 0;
  for (const f of rawFiles) {
    if (f.size > MAX_BYTES_POR_ANEXO) {
      return {
        ok: false,
        error: `Cada arquivo pode ter no máximo 5 MB (${f.name} excede o limite).`,
      };
    }
    totalBytes += f.size;
  }
  if (totalBytes > MAX_BYTES_POR_RELATO) {
    return {
      ok: false,
      error:
        "Os anexos somados podem ter no máximo 15 MB. Reduza ou remova arquivos.",
    };
  }
  if (rawFiles.length > 0) {
    // Disco: o volume de dados guarda também o banco — perto do limite, os
    // anexos param antes que o relato seguinte falhe por falta de espaço.
    // O denunciante pode reenviar sem anexos; nada é gravado nesta tentativa.
    if (!(await verificaEspacoParaAnexos())) {
      return {
        ok: false,
        error:
          "Anexos temporariamente indisponíveis; envie o relato sem anexos.",
      };
    }
  }
  const files: { name: string; mime: string; data: Buffer }[] = [];
  for (const f of rawFiles) {
    const buf = Buffer.from(await f.arrayBuffer());
    const mime = detectaMimeDoAnexo(buf);
    if (!mime) {
      return {
        ok: false,
        error: `Formato não aceito (${f.name}). Envie JPG, JPEG, PNG ou PDF.`,
      };
    }
    files.push({ name: f.name, mime, data: buf });
  }
  // Cota diária de bytes por empresa (chave lógica; sem IP), reservada só
  // depois de os arquivos passarem na validação — erro de formato não gasta
  // cota. Ao estourar, o relato NÃO é gravado: o denunciante decide se envia
  // sem anexos.
  if (totalBytes > 0) {
    const cota = verificaCotaDiaria(`anexos:${channel.companyId}`, totalBytes);
    if (!cota.ok) {
      return {
        ok: false,
        error:
          "Limite diário de anexos deste canal atingido; envie o relato sem anexos ou tente amanhã.",
      };
    }
  }

  // Identificação estruturada: guardamos como JSON (criptografado) apenas os
  // campos preenchidos, com o nome sempre presente. Anônimo → nada.
  let identity: string | undefined;
  if (data.identify === "identificar") {
    // O superRefine de reportSchema já exige o nome quando a pessoa opta por
    // se identificar; o tipo não carrega essa garantia, daí o guard (em vez
    // de `!`) — na prática nunca dispara.
    const nome = data.identityName?.trim();
    if (!nome) return { ok: false, error: "Dados inválidos." };
    const contato: Record<string, string> = { nome };
    if (data.identityEmail?.trim()) contato.email = data.identityEmail.trim();
    if (data.identityPhone?.trim())
      contato.telefone = data.identityPhone.trim();
    identity = JSON.stringify(contato);
  }

  const { protocol, password, reportId } = await createReport({
    companyId: channel.companyId,
    // A unidade escolhida (validada acima) — ou o canal de entrada.
    channelId: unidade.id,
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
    await gravaAnexos(reportId, files);
  }
  // Expurgo oportunista da retenção de 1 ano — depois da resposta (after()),
  // para não atrasar a confirmação do protocolo ao denunciante.
  agendarExpurgoDeAnexos();

  return { ok: true, result: { protocol, password } };
}
