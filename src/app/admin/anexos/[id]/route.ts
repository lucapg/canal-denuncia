import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePainelAccess } from "@/lib/auth/session";
import { auditarComoAdmin } from "@/lib/audit";
import { isBlockedForAdmin } from "@/lib/caso/screening";
import { bloqueadoPorReivindicacao } from "@/lib/caso/acesso";
import { leAnexo } from "@/lib/caso/anexos";

// Download de anexo do relato — só para avaliador autenticado da MESMA
// empresa e não impedido pela triagem de conflito. O arquivo sai decriptado
// na hora; nada de link público.
export async function GET(
  _req: Request,
  props: { params: Promise<{ id: string }> },
) {
  const { id } = await props.params;
  // Login + conta em dia: 401 sem sessão, 403 com painel bloqueado por
  // cobrança (o mesmo guard das páginas, sem redirect).
  const acesso = await requirePainelAccess();
  if (!acesso.ok) {
    return new NextResponse(acesso.error, { status: acesso.status });
  }
  const admin = acesso.admin;

  const att = await prisma.attachment.findUnique({
    where: { id },
    include: {
      report: {
        select: {
          id: true,
          companyId: true,
          screeningBlockedIds: true,
          createdAt: true,
        },
      },
    },
  });
  if (!att || att.report.companyId !== admin.companyId) {
    return new NextResponse("Não encontrado", { status: 404 });
  }
  if (
    isBlockedForAdmin(att.report.screeningBlockedIds, admin.id) ||
    bloqueadoPorReivindicacao(att.report, admin)
  ) {
    return new NextResponse("Não encontrado", { status: 404 });
  }
  if (att.expiresAt <= new Date()) {
    return new NextResponse("Anexo expirado (retenção de 1 ano)", {
      status: 410,
    });
  }

  const data = await leAnexo(att.report.id, att.id);
  if (!data) return new NextResponse("Não encontrado", { status: 404 });

  // Trilha: quem baixou qual anexo (id, nunca o nome do arquivo — que é
  // conteúdo do denunciante) e de qual caso. Sem dedupe: cada download é um
  // acesso ao conteúdo decriptado.
  await auditarComoAdmin(
    admin,
    "ATTACHMENT_DOWNLOADED",
    `Anexo ${att.id} baixado`,
    att.report.id,
  );

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": att.mime,
      "Content-Disposition": `attachment; filename="${encodeURIComponent(att.filename)}"`,
      "Cache-Control": "no-store",
    },
  });
}
