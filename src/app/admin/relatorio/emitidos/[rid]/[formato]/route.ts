import { NextResponse } from "next/server";
import { requirePainelAccess } from "@/lib/auth/session";
import { recordAuditDedup } from "@/lib/audit";
import { obterArquivo } from "@/lib/relatorio-fiscalizacao";
import { marcoDoAvaliador } from "@/lib/caso/acesso";
import { respostaArquivo } from "@/lib/http";

// Download, pelo painel da empresa, do PDF/CSV de um relatório de
// verificação emitido pela plataforma (Termo, cl. 8). Os bytes são os
// exatos gravados na emissão — o mesmo arquivo cujo SHA-256 aparece em
// /verificar/<código>.
//
// Regras (docs/relatorio-fiscalizacao-plano.md §3/§6): login + conta em dia
// (requirePainelAccess, 401/403 sem redirect); `companyId` da sessão
// obrigatório em obterArquivo (rid de outra empresa => 404); papel ADMIN
// (decisão 2 — GESTOR recebe 404, mesma resposta de "não existe"); trilha
// RELATORIO_FISCALIZACAO_BAIXADO com dedupe curto (recarga/gerenciador de
// download não afogam a trilha).

export const dynamic = "force-dynamic";
const DEDUP_JANELA_MS = 2 * 60 * 1000;

export async function GET(
  _req: Request,
  props: { params: Promise<{ rid: string; formato: string }> },
) {
  const acesso = await requirePainelAccess();
  if (!acesso.ok) {
    return new NextResponse(acesso.error, { status: acesso.status });
  }
  const admin = acesso.admin;
  const { rid, formato } = await props.params;

  if (admin.role !== "ADMIN" || (formato !== "pdf" && formato !== "csv")) {
    return new NextResponse("Não encontrado", { status: 404 });
  }
  const arq = await obterArquivo(rid, formato, { companyId: admin.companyId });
  if (!arq) return new NextResponse("Não encontrado", { status: 404 });

  // Reivindicação de conta (cláusula 4.4): quem chegou depois da transferência
  // não baixa emissão que alcança datas anteriores a ela. O documento traz
  // metadados por caso — categoria, datas, tempos — e num quadro pequeno isso
  // reidentifica, mesmo com o protocolo anonimizado (check de 18/08/2026).
  const marco = marcoDoAvaliador(admin);
  if (marco != null && arq.periodoInicio <= marco) {
    return new NextResponse("Não encontrado", { status: 404 });
  }

  await recordAuditDedup(
    {
      companyId: admin.companyId,
      actorType: "ADMIN",
      actorId: admin.id,
      actorLabel: admin.name,
      action: "RELATORIO_FISCALIZACAO_BAIXADO",
      detail:
        `Relatório de verificação ${arq.codigo} baixado pelo painel (${formato.toUpperCase()})` +
        (arq.revogadoEm ? " — emissão revogada" : ""),
    },
    DEDUP_JANELA_MS,
    { matchDetail: true }, // PDF e CSV, ou relatórios distintos, geram linhas próprias
  );

  return respostaArquivo(arq);
}
