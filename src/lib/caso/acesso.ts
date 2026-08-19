// Regra ÚNICA de acesso de um avaliador a um caso pelo painel — usada pela
// página do caso (src/lib/caso/detalhe.ts) e pelas server actions
// (src/app/admin/denuncias/[id]/actions.ts): o caso existe, pertence à
// empresa da sessão e o avaliador não está impedido pela triagem de conflito
// de interesse (automática ou restrição manual — docs/triagem-conflito.md).
// Fora disso devolve `null`: para o avaliador impedido é como se o caso não
// existisse (a página dá 404 e a action responde "Não autorizado.").

import { isBlockedForAdmin } from "./screening";

export type AvaliadorDoCaso = {
  id: string;
  companyId: string;
  // Cláusula 4.4: quando este vínculo nasceu e quando a conta foi reivindicada.
  // Opcionais para os chamadores que ainda não os carregam (o efeito, aí, é o
  // comportamento antigo — só a triagem).
  criadoEm?: Date;
  contaReivindicadaEm?: Date | null;
};

type CasoMinimo = {
  companyId: string;
  screeningBlockedIds: string | null;
  createdAt?: Date;
};

// Conta reivindicada (cláusula 4.4): um vínculo criado a partir da
// transferência não alcança relato anterior a ela. É regra de LEITURA, e não
// de escrita, de propósito: o congelamento gravado em screeningBlockedIds
// depende de uma varredura que corre contra relatos chegando ao mesmo tempo, e
// o check de 18/08/2026 provou que essa corrida deixava relato legível. Aqui
// não há corrida — a comparação é entre três carimbos que já existem.
export function bloqueadoPorReivindicacao(
  report: { createdAt?: Date },
  admin: AvaliadorDoCaso,
): boolean {
  const marco = admin.contaReivindicadaEm;
  if (!marco || !admin.criadoEm || !report.createdAt) return false;
  return admin.criadoEm >= marco && report.createdAt <= marco;
}

export function casoAcessivel<T extends CasoMinimo>(
  report: T | null,
  admin: AvaliadorDoCaso,
): T | null {
  if (!report || report.companyId !== admin.companyId) return null;
  if (isBlockedForAdmin(report.screeningBlockedIds, admin.id)) return null;
  if (bloqueadoPorReivindicacao(report, admin)) return null;
  return report;
}
