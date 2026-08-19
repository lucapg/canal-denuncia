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
  // Cláusula 4.4. OBRIGATÓRIOS de propósito: enquanto eram opcionais, um
  // call-site novo que os esquecesse desligava a garantia e compilava limpo
  // (check de 18/08/2026).
  criadoEm: Date;
  contaReivindicadaEm: Date | null;
  // Congelamento deste vínculo especificamente — usado quando a conta é
  // reivindicada com o acesso já existente, caso em que o vínculo é ANTERIOR
  // ao marco da empresa e `contaReivindicadaEm` sozinho não o alcançaria.
  congeladoAte: Date | null;
};

type CasoMinimo = {
  companyId: string;
  screeningBlockedIds: string | null;
  createdAt: Date;
};

// Conta reivindicada (cláusula 4.4): um vínculo criado a partir da
// transferência não alcança relato anterior a ela. É regra de LEITURA, e não
// de escrita, de propósito: o congelamento gravado em screeningBlockedIds
// depende de uma varredura que corre contra relatos chegando ao mesmo tempo, e
// o check de 18/08/2026 provou que essa corrida deixava relato legível. Aqui
// não há corrida — a comparação é entre três carimbos que já existem.
// A data a partir da qual ESTE avaliador não enxerga o passado. Duas origens,
// e vale a mais restritiva: o congelamento do próprio vínculo (conta
// reivindicada com o acesso já existente) e o marco da empresa (para quem
// nasceu depois dele). Null = nada a esconder.
export function marcoDoAvaliador(admin: AvaliadorDoCaso): Date | null {
  const daEmpresa =
    admin.contaReivindicadaEm && admin.criadoEm >= admin.contaReivindicadaEm
      ? admin.contaReivindicadaEm
      : null;
  const doVinculo = admin.congeladoAte;
  if (!daEmpresa) return doVinculo;
  if (!doVinculo) return daEmpresa;
  return doVinculo > daEmpresa ? doVinculo : daEmpresa;
}

export function bloqueadoPorReivindicacao(
  report: { createdAt: Date },
  admin: AvaliadorDoCaso,
): boolean {
  const marco = marcoDoAvaliador(admin);
  return marco != null && report.createdAt <= marco;
}

// PONTO ÚNICO do filtro de visibilidade de relato no painel. Toda superfície
// que lista, conta ou entrega caso passa por aqui — dashboard, lista, anexos,
// relatório do painel — e o detalhe/actions usam casoAcessivel, que chama esta.
//
// Existe porque o filtro estava replicado em cada tela: em 18/08/2026 três
// mutações (apagar a regra do dashboard, da lista e dos anexos) não quebraram
// nenhum teste, exatamente por não haver um lugar só para exercitar.
export function relatoVisivelPara<T extends CasoMinimo>(
  report: T,
  admin: AvaliadorDoCaso,
): boolean {
  if (report.companyId !== admin.companyId) return false;
  if (isBlockedForAdmin(report.screeningBlockedIds, admin.id)) return false;
  return !bloqueadoPorReivindicacao(report, admin);
}

export function casoAcessivel<T extends CasoMinimo>(
  report: T | null,
  admin: AvaliadorDoCaso,
): T | null {
  if (!report) return null;
  return relatoVisivelPara(report, admin) ? report : null;
}

// ---------------------------------------------------------------------------
// Metadado por caso e volume (cláusula 4.4)
// ---------------------------------------------------------------------------
//
// Não é só o conteúdo do relato que a reivindicação protege: emissão à
// fiscalização traz metadados por caso, a listagem dessas emissões expõe o
// código que abre a página pública /verificar (que informa período e total de
// casos) e o banner de stand-by publica o volume exato do que foi congelado.
// As três funções abaixo existem para que essas superfícies não repitam a
// regra à mão — foi assim que elas ficaram de fora nas rodadas anteriores.

// O documento cobre datas anteriores ao marco de quem pede?
export function emissaoVisivelPara(
  periodoInicio: Date,
  admin: AvaliadorDoCaso,
): boolean {
  const marco = marcoDoAvaliador(admin);
  return marco == null || periodoInicio > marco;
}

// Mesma regra pela granularidade de DIA ("AAAA-MM-DD", dia de Brasília), que é
// como a listagem do painel guarda o período. Conservador no empate: emissão
// que começa no mesmo dia da reivindicação não aparece.
export function emissaoVisivelPorDia(
  periodoInicioDia: string,
  admin: AvaliadorDoCaso,
  diaDoMarco: (d: Date) => string,
): boolean {
  const marco = marcoDoAvaliador(admin);
  return marco == null || periodoInicioDia > diaDoMarco(marco);
}

// Casos que NENHUM avaliador atual consegue ver (stand-by da triagem). Relato
// anterior ao marco de quem olha fica fora da conta: o número seria o volume
// exato do que a reivindicação congelou.
export function contarCasosEmStandby(
  relatos: { createdAt: Date; screeningBlockedIds: string | null }[],
  usuarios: { id: string }[],
  admin: AvaliadorDoCaso,
  bloqueados: (json: string | null) => string[],
): number {
  if (usuarios.length === 0) return 0;
  const marco = marcoDoAvaliador(admin);
  return relatos.filter((r) => {
    if (marco != null && r.createdAt <= marco) return false;
    const lista = bloqueados(r.screeningBlockedIds);
    return usuarios.every((u) => lista.includes(u.id));
  }).length;
}
