"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionAdmin } from "@/lib/session";
import { generateCompanySlug } from "@/lib/slug";
import { recordAudit } from "@/lib/audit";
import { planAllowsMultiChannel } from "@/lib/plans";

export type UnitActionState = { error?: string; ok?: boolean };

const unitSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe o nome da unidade (ex.: Filial Campinas).")
    .max(120, "Nome muito longo."),
});

export async function createUnit(
  _prev: UnitActionState,
  formData: FormData,
): Promise<UnitActionState> {
  const admin = await getSessionAdmin();
  if (!admin) return { error: "Não autorizado." };

  // Trava de escala: múltiplas unidades exigem plano Crescimento ou superior.
  // Checagem no servidor — não confiar apenas na UI.
  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
    select: { plan: true },
  });
  if (!company || !planAllowsMultiChannel(company.plan)) {
    return {
      error:
        "Várias unidades estão disponíveis nos planos Crescimento e Sob medida. Fale com a gente para migrar.",
    };
  }

  const parsed = unitSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  const { name } = parsed.data;

  // Slug público não óbvio, no mesmo padrão do onboarding de empresa: nome em
  // kebab-case + sufixo aleatório. Tentamos algumas vezes por segurança,
  // embora a colisão do sufixo seja improvável.
  let slug = generateCompanySlug(name);
  for (let attempt = 0; attempt < 5; attempt++) {
    const clash = await prisma.channel.findUnique({ where: { slug } });
    if (!clash) break;
    slug = generateCompanySlug(name);
  }

  await prisma.channel.create({
    data: { companyId: admin.companyId, name, slug },
  });

  await recordAudit({
    companyId: admin.companyId,
    actorType: "ADMIN",
    actorId: admin.id,
    actorLabel: admin.name,
    action: "UNIDADE_CRIADA",
    detail: `Unidade "${name}" (slug: ${slug})`,
  });

  revalidatePath("/admin/unidades");
  return { ok: true };
}
