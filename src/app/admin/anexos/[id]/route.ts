import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionAdmin } from "@/lib/session";
import { isBlockedForAdmin } from "@/lib/screening";
import { readAttachment } from "@/lib/attachments";

// Download de anexo do relato — só para avaliador autenticado da MESMA
// empresa e não impedido pela triagem de conflito. O arquivo sai decriptado
// na hora; nada de link público.
export async function GET(
  _req: Request,
  props: { params: Promise<{ id: string }> },
) {
  const { id } = await props.params;
  const admin = await getSessionAdmin();
  if (!admin) return new NextResponse("Não autorizado", { status: 401 });

  const att = await prisma.attachment.findUnique({
    where: { id },
    include: {
      report: {
        select: { id: true, companyId: true, screeningBlockedIds: true },
      },
    },
  });
  if (!att || att.report.companyId !== admin.companyId) {
    return new NextResponse("Não encontrado", { status: 404 });
  }
  if (isBlockedForAdmin(att.report.screeningBlockedIds, admin.id)) {
    return new NextResponse("Não encontrado", { status: 404 });
  }
  if (att.expiresAt <= new Date()) {
    return new NextResponse("Anexo expirado (retenção de 1 ano)", {
      status: 410,
    });
  }

  const data = await readAttachment(att.report.id, att.id);
  if (!data) return new NextResponse("Não encontrado", { status: 404 });

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": att.mime,
      "Content-Disposition": `attachment; filename="${encodeURIComponent(att.filename)}"`,
      "Cache-Control": "no-store",
    },
  });
}
