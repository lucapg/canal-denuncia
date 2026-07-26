"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionAdmin } from "@/lib/session";
import { recordAudit } from "@/lib/audit";
// Validação por magic bytes (nunca pelo Content-Type declarado) e limite de
// tamanho ficam em src/lib/image.ts — "use server" só pode exportar async.
import { LOGO_MAX_BYTES, sniffImageMime } from "@/lib/image";

export type BrandingState = { error?: string; ok?: boolean };

const colorSchema = z.object({
  accentColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida. Use o formato "#rrggbb".'),
});

async function audit(admin: { companyId: string; id: string; name: string }, detail: string) {
  await recordAudit({
    companyId: admin.companyId,
    actorType: "ADMIN",
    actorId: admin.id,
    actorLabel: admin.name,
    action: "PERSONALIZACAO_ALTERADA",
    detail,
  });
}

function revalidateBranding() {
  // As páginas públicas do canal usam os dados da empresa; força re-render.
  revalidatePath("/admin/personalizacao");
  revalidatePath("/c/[slug]", "page");
  revalidatePath("/c/[slug]/acompanhar", "page");
}

export async function updateAccentColor(
  _prev: BrandingState,
  formData: FormData,
): Promise<BrandingState> {
  const admin = await getSessionAdmin();
  if (!admin) return { error: "Não autorizado." };

  const parsed = colorSchema.safeParse({
    accentColor: formData.get("accentColor"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  const accentColor = parsed.data.accentColor.toLowerCase();

  await prisma.company.update({
    where: { id: admin.companyId },
    data: { accentColor },
  });
  await audit(admin, `Cor de destaque definida: ${accentColor}`);

  revalidateBranding();
  return { ok: true };
}

export async function resetAccentColor(): Promise<void> {
  const admin = await getSessionAdmin();
  if (!admin) return;

  await prisma.company.update({
    where: { id: admin.companyId },
    data: { accentColor: null },
  });
  await audit(admin, "Cor de destaque restaurada para o padrão");

  revalidateBranding();
}

export async function uploadLogo(
  _prev: BrandingState,
  formData: FormData,
): Promise<BrandingState> {
  const admin = await getSessionAdmin();
  if (!admin) return { error: "Não autorizado." };

  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Selecione um arquivo de imagem." };
  }
  if (file.size > LOGO_MAX_BYTES) {
    return { error: "Arquivo muito grande. O limite é 300 KB." };
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniffImageMime(buf);
  if (!mime) {
    return {
      error: "Formato não suportado. Envie uma imagem PNG, JPEG ou WebP.",
    };
  }

  await prisma.company.update({
    where: { id: admin.companyId },
    data: { logoMime: mime, logoData: buf.toString("base64") },
  });
  await audit(admin, `Logo atualizado (${mime}, ${Math.ceil(file.size / 1024)} KB)`);

  revalidateBranding();
  return { ok: true };
}

export async function removeLogo(): Promise<void> {
  const admin = await getSessionAdmin();
  if (!admin) return;

  await prisma.company.update({
    where: { id: admin.companyId },
    data: { logoMime: null, logoData: null },
  });
  await audit(admin, "Logo removido");

  revalidateBranding();
}
