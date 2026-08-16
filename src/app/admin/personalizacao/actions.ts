"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requirePainelAccess } from "@/lib/session";
import { recordAudit } from "@/lib/audit";
// Validação por magic bytes (nunca pelo Content-Type declarado) e limite de
// tamanho ficam em src/lib/image.ts — "use server" só pode exportar async.
import { LOGO_MAX_BYTES, sniffImageMime } from "@/lib/image";

export type BrandingState = { error?: string; ok?: boolean };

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

export async function uploadLogo(
  _prev: BrandingState,
  formData: FormData,
): Promise<BrandingState> {
  // Login + conta em dia (bloqueio por cobrança vale também para actions).
  const acesso = await requirePainelAccess();
  if (!acesso.ok) return { error: acesso.error };
  const admin = acesso.admin;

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
  const acesso = await requirePainelAccess();
  if (!acesso.ok) return;
  const admin = acesso.admin;

  await prisma.company.update({
    where: { id: admin.companyId },
    data: { logoMime: null, logoData: null },
  });
  await audit(admin, "Logo removido");

  revalidateBranding();
}
