// Regra ÚNICA de acesso de um avaliador a um caso pelo painel — usada pela
// página do caso (src/lib/caso/detalhe.ts) e pelas server actions
// (src/app/admin/denuncias/[id]/actions.ts): o caso existe, pertence à
// empresa da sessão e o avaliador não está impedido pela triagem de conflito
// de interesse (automática ou restrição manual — docs/triagem-conflito.md).
// Fora disso devolve `null`: para o avaliador impedido é como se o caso não
// existisse (a página dá 404 e a action responde "Não autorizado.").

import { isBlockedForAdmin } from "../screening";

export type AvaliadorDoCaso = { id: string; companyId: string };

type CasoMinimo = { companyId: string; screeningBlockedIds: string | null };

export function casoAcessivel<T extends CasoMinimo>(
  report: T | null,
  admin: AvaliadorDoCaso,
): T | null {
  if (!report || report.companyId !== admin.companyId) return null;
  if (isBlockedForAdmin(report.screeningBlockedIds, admin.id)) return null;
  return report;
}
