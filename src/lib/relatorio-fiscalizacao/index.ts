// ============================================================================
// Relatório de verificação do canal de denúncias — emitido PELA PLATAFORMA à
// fiscalização, a órgãos reguladores ou à própria empresa (Termo v9, cl. 8;
// docs/relatorio-fiscalizacao-plano.md). API pública do módulo.
//
// Garantias deste diretório (auditar com `grep`):
//   1. Toda leitura Prisma passa pelas seleções whitelist de selecao.ts, com
//      asserção de tipo que quebra o build se um campo proibido entrar.
//   2. Nenhum arquivo importa @/lib/crypto, @/lib/reports, @/lib/screening;
//      nenhum `decrypt`; `detail` só em transicoes.ts (teste estático T2).
//   3. O snapshot passa por assertSomenteMetadados (guarda.ts) antes de virar
//      documento: string fora do vocabulário aborta a emissão.
//   4. Canário fim a fim (test/relatorio-fiscalizacao-canario.test.ts):
//      sentinelas em todos os campos sensíveis não aparecem em JSON,
//      documento, CSV nem PDF (streams inflados); protocolo real ausente.
//   O snapshot cobre 100% dos casos do período, SEM filtro de triagem de
//   conflito (inclusive stand-by). Datas por dia (Brasília); tempos em h/d.
//
// Como usar (superfícies — backoffice, painel, /verificar):
//
//   import {
//     emitirRelatorio, revogarRelatorio, buscarPorCodigoPublico,
//     listarEmissoesDaEmpresa, obterArquivo, ErroRelatorio,
//   } from "@/lib/relatorio-fiscalizacao";
//
//   // Emitir (backoffice; requireBackoffice antes). Exige termo v9+.
//   try {
//     const r = await emitirRelatorio({
//       companyId, periodo: { inicioDia: "2026-01-01", fimDia: "2026-08-16" },
//       solicitanteTipo: "ORGAO_FISCALIZADOR" | "EMPRESA",
//       solicitante: "AFT — SRTb/PR, ofício nº …", destinatario: "…",
//       urlBase: await publicBaseUrl(),          // src/lib/public-url.ts
//     });
//     // r: { id, codigo, emitidoEm, totalCasos, conteudoHash, pdfHash, csvHash, urlVerificacao }
//   } catch (e) {
//     if (e instanceof ErroRelatorio) switch (e.codigo) {
//       case "TERMO_SEM_CLAUSULA_8":  // empresa com termo < v9 (ou nulo): recusar com aviso
//       case "PERIODO_INVALIDO":      // dia malformado, início > fim, fim futuro
//       case "DADOS_INVALIDOS":       // solicitante/destinatário/tipo vazios ou > 300 chars
//       case "EMPRESA_NAO_ENCONTRADA":
//       case "CONTEUDO_NAO_PERMITIDO":// guarda de runtime disparou (bug) — não emitir, avisar
//       ...
//     }
//     // e.message já vem em pt-BR e pode ir para a tela.
//   }
//   // Período sem casos NÃO é erro: emite com totalCasos = 0 ("existência do canal").
//
//   // Revogar (backoffice): motivo obrigatório; grava revogadoEm/revogadoMotivo
//   // + auditoria. Erros: MOTIVO_OBRIGATORIO, RELATORIO_NAO_ENCONTRADO, JA_REVOGADO.
//   await revogarRelatorio({ id, motivo });
//
//   // Listar (painel: só papel ADMIN vê — decisão 2; backoffice: todos):
//   const emissoes = await listarEmissoesDaEmpresa(companyId); // sem bytes
//
//   // Download (route handler): bytes exatos gravados na emissão.
//   const arq = await obterArquivo(rid, "pdf" | "csv", { companyId }); // companyId opcional (painel: obrigatório)
//   if (!arq) return 404;
//   new Response(arq.bytes, { headers: {
//     "Content-Type": arq.contentType,
//     "Content-Disposition": `attachment; filename="${arq.nomeArquivo}"`,
//   }});
//   // Painel: registrar recordAuditDedup(RELATORIO_FISCALIZACAO_BAIXADO) — a cargo da rota.
//
//   // Público (/verificar/[codigo]): aceita o que o humano digitou.
//   const v = await buscarPorCodigoPublico(param); // null => "Código não encontrado" (inválido e inexistente iguais)
//   // v: { codigo, empresaNome, empresaCnpj, periodoInicioDia, periodoFimDia, emitidoEm,
//   //      emitidoPor, solicitanteTipo, totalCasos, conteudoHash, pdfHash, csvHash, revogadoEm }
//
// Rótulos de auditoria (ACTION_LABELS em src/app/admin/relatorio/page.tsx):
//   RELATORIO_FISCALIZACAO_EMITIDO / _REVOGADO (gravados aqui, ator SYSTEM
//   "Backoffice — Digital Logic") e _BAIXADO (a rota do painel grava).
// ============================================================================

export {
  emitirRelatorio,
  revogarRelatorio,
  buscarPorCodigoPublico,
  listarEmissoesDaEmpresa,
  obterArquivo,
  termoAutorizaRelatorio,
  ACTOR_LABEL_BACKOFFICE,
  type EmissaoInput,
  type EmissaoResultado,
  type EmissaoResumo,
  type VerificacaoPublica,
  type ArquivoRelatorio,
  type FormatoArquivo,
} from "./emissao";
export { ErroRelatorio, ErroConteudoNaoPermitido, type CodigoErroRelatorio } from "./erros";
export { gerarCodigo, normalizarCodigo, codigoValido, REGEX_CODIGO } from "./codigo";
export {
  SOLICITANTE_TIPO_LABEL,
  TITULO_RELATORIO,
  BASE_LEGAL,
  type SolicitanteTipo,
} from "./documento";
export { diaBR, diaISO, instanteBR } from "./datas";
export type { Snapshot, CasoMeta } from "./selecao";
