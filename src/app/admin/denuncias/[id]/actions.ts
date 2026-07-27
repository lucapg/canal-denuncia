"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSessionAdmin } from "@/lib/session";
import { encrypt } from "@/lib/crypto";
import { recordAudit } from "@/lib/audit";
import { statusLabel } from "@/lib/constants";
import {
  statusSchema,
  prioritySchema,
  noteSchema,
  adminMessageSchema,
} from "@/lib/validation";
import { priorityLabel } from "@/lib/priority";
import { isBlockedForAdmin } from "@/lib/screening";

export type ActionState = { error?: string; ok?: boolean };

// Garante que o admin logado so opera em denuncias da propria empresa e que
// não está impedido pela triagem de conflito de interesse.
async function authorize(reportId: string) {
  const admin = await getSessionAdmin();
  if (!admin) return null;
  const report = await prisma.report.findUnique({ where: { id: reportId } });
  if (!report || report.companyId !== admin.companyId) return null;
  if (isBlockedForAdmin(report.screeningBlockedIds, admin.id)) return null;
  return { admin, report };
}

export async function changeStatus(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = statusSchema.safeParse({
    reportId: formData.get("reportId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { error: "Status inválido." };

  const ctx = await authorize(parsed.data.reportId);
  if (!ctx) return { error: "Não autorizado." };

  await prisma.report.update({
    where: { id: parsed.data.reportId },
    data: { status: parsed.data.status },
  });
  await recordAudit({
    companyId: ctx.admin.companyId,
    reportId: ctx.report.id,
    actorType: "ADMIN",
    actorId: ctx.admin.id,
    actorLabel: ctx.admin.name,
    action: "STATUS_CHANGED",
    detail: `${statusLabel(ctx.report.status)} → ${statusLabel(parsed.data.status)}`,
  });

  revalidatePath(`/admin/denuncias/${parsed.data.reportId}`);
  return { ok: true };
}

export async function changePriority(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = prioritySchema.safeParse({
    reportId: formData.get("reportId"),
    priority: formData.get("priority"),
  });
  if (!parsed.success) return { error: "Prioridade inválida." };

  const ctx = await authorize(parsed.data.reportId);
  if (!ctx) return { error: "Não autorizado." };

  await prisma.report.update({
    where: { id: parsed.data.reportId },
    data: { priority: parsed.data.priority },
  });
  await recordAudit({
    companyId: ctx.admin.companyId,
    reportId: ctx.report.id,
    actorType: "ADMIN",
    actorId: ctx.admin.id,
    actorLabel: ctx.admin.name,
    action: "PRIORIDADE_ALTERADA",
    detail: `${priorityLabel(ctx.report.priority) ?? "Sem prioridade"} → ${priorityLabel(parsed.data.priority)}`,
  });

  revalidatePath(`/admin/denuncias/${parsed.data.reportId}`);
  revalidatePath("/admin");
  return { ok: true };
}

export async function addNote(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = noteSchema.safeParse({
    reportId: formData.get("reportId"),
    body: formData.get("body"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const ctx = await authorize(parsed.data.reportId);
  if (!ctx) return { error: "Não autorizado." };

  await prisma.internalNote.create({
    data: {
      reportId: ctx.report.id,
      authorId: ctx.admin.id,
      bodyEnc: encrypt(parsed.data.body),
    },
  });
  await recordAudit({
    companyId: ctx.admin.companyId,
    reportId: ctx.report.id,
    actorType: "ADMIN",
    actorId: ctx.admin.id,
    actorLabel: ctx.admin.name,
    action: "NOTE_ADDED",
  });

  revalidatePath(`/admin/denuncias/${parsed.data.reportId}`);
  return { ok: true };
}

export async function replyToReporter(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = adminMessageSchema.safeParse({
    reportId: formData.get("reportId"),
    body: formData.get("body"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const ctx = await authorize(parsed.data.reportId);
  if (!ctx) return { error: "Não autorizado." };

  await prisma.message.create({
    data: {
      reportId: ctx.report.id,
      sender: "ADMIN",
      authorId: ctx.admin.id,
      bodyEnc: encrypt(parsed.data.body),
    },
  });
  await recordAudit({
    companyId: ctx.admin.companyId,
    reportId: ctx.report.id,
    actorType: "ADMIN",
    actorId: ctx.admin.id,
    actorLabel: ctx.admin.name,
    action: "ADMIN_MESSAGE",
  });

  revalidatePath(`/admin/denuncias/${parsed.data.reportId}`);
  return { ok: true };
}
