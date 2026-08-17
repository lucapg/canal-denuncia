"use server";

// Ações da lista de empresas do backoffice. Por ora só a notificação de
// nova versão do Termo de Adesão (cláusula 12.2): um e-mail por ADMIN das
// empresas ativas em versão anterior à vigente, com TERMO_NOTIFICADO na
// trilha de cada empresa. Idempotente por versão: empresa que já tem
// TERMO_NOTIFICADO da versão vigente na trilha não recebe de novo. Resultado
// volta pela URL (?termo=notificado&enviados=…&falhas=…&puladas=…), só números.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { isBackofficeSession } from "@/lib/backoffice";
import { publicBaseUrl } from "@/lib/public-url";
import { sendTermsUpdateEmail } from "@/lib/email";
import { recordAudit } from "@/lib/audit";
import { currentTerms, isTermsOutdated, termsEffectiveFrom, fmtDataBr } from "@/lib/terms";

async function requireBackoffice(): Promise<void> {
  if (!(await isBackofficeSession())) redirect("/backoffice/login");
}

export async function notificarTermoDesatualizado(): Promise<void> {
  await requireBackoffice();

  const cur = currentTerms();
  // Prefixo do detail de TERMO_NOTIFICADO — a idempotência procura por ele
  // (o " —" evita que "v1" case com "v10").
  const prefixo = `Termo de Adesão ${cur.version} —`;
  const base = await publicBaseUrl();

  const empresas = await prisma.company.findMany({
    where: { status: { not: "CANCELED" } },
    select: {
      id: true,
      name: true,
      termsVersion: true,
      admins: {
        where: { role: "ADMIN" },
        select: { name: true, email: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  let enviados = 0;
  let falhas = 0;
  let puladas = 0;

  for (const e of empresas) {
    if (!isTermsOutdated(e.termsVersion)) continue;
    const admins = e.admins.filter((a) => a.email.trim().length > 0);
    if (admins.length === 0) continue;

    const ja = await prisma.auditLog.findFirst({
      where: {
        companyId: e.id,
        action: "TERMO_NOTIFICADO",
        detail: { startsWith: prefixo },
      },
      select: { id: true },
    });
    if (ja) {
      puladas += 1;
      continue;
    }

    const ok: string[] = [];
    const erro: string[] = [];
    for (const a of admins) {
      const sent = await sendTermsUpdateEmail({
        to: a.email,
        adminName: a.name,
        companyName: e.name,
        version: cur.version,
        effectiveFrom: fmtDataBr(termsEffectiveFrom(cur)),
        summary: cur.summary,
        material: cur.material,
        termosUrl: `${base}/termos`,
        historicoUrl: `${base}/termos/historico`,
        aceiteUrl: `${base}/admin/termo`,
      });
      (sent ? ok : erro).push(a.email);
    }
    enviados += ok.length;
    falhas += erro.length;

    // Só registra (e só vira "já notificada") quando ALGUM aviso saiu — senão
    // o próximo clique tenta de novo.
    if (ok.length > 0) {
      await recordAudit({
        companyId: e.id,
        actorType: "SYSTEM",
        actorLabel: "Backoffice",
        action: "TERMO_NOTIFICADO",
        detail:
          `${prefixo} aviso de nova versão (vigência ${fmtDataBr(termsEffectiveFrom(cur))}, ` +
          `${cur.material ? "mudança material, aceite expresso" : "não material, uso continuado"}) ` +
          `enviado em ${new Date().toISOString()} a ${ok.length} administrador(es): ${ok.join(", ")}` +
          (erro.length > 0 ? ` (falha no envio a: ${erro.join(", ")})` : "") +
          `. Versão aceita pela empresa até então: ${e.termsVersion ?? "nenhuma registrada"}.`,
      });
    }
  }

  revalidatePath("/backoffice/empresas");
  redirect(
    `/backoffice/empresas?termo=notificado&enviados=${enviados}&falhas=${falhas}&puladas=${puladas}`,
  );
}
