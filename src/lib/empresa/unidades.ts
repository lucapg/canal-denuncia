// Unidades (canais) da empresa no painel: listagem com contagem de denúncias
// e o cadastro de filiais pelo ADMIN — criar, renomear/editar CNPJ e excluir.
//
// A unidade é o model Channel: cada uma tem slug público próprio servindo
// /c/[slug]. A MAIS ANTIGA é a principal (matriz) — mesma convenção do
// relatório (src/lib/painel-relatorio) — e não pode ser excluída; o slug dela
// é o slug da própria empresa, criado no signup (src/lib/signup/provisioning.ts).
//
// O CNPJ da unidade é opcional: o contrato é pelo CNPJ da MATRIZ
// (Company.cnpj) e, quando informado, o CNPJ da filial precisa compartilhar a
// RAIZ (8 primeiros dígitos) do CNPJ da matriz — cláusula 3.2 do Termo (v3).
// Guardamos formatado ("00.000.000/0000-00"), como Company.cnpj.
//
// As escritas exigem papel ADMIN (GESTOR só enxerga a lista) e gravam
// auditoria aqui mesmo, com o ator do painel — mesmo desenho de
// src/lib/termo/aceite.ts, que mantém regra e trilha num lugar só.

import { prisma } from "../db";
import { auditarComoAdmin } from "../audit";
import { formatCnpj, isValidCnpj, onlyDigits } from "../signup/cnpj";
import { generateCompanySlug } from "../signup/slug";
import { termsVersionNumber } from "../termo/versoes";

// Ator do painel (estruturalmente compatível com SessionAdmin): as escritas
// usam id/nome para a trilha, companyId como ESCOPO e role como permissão.
export type AtorPainel = {
  id: string;
  name: string;
  companyId: string;
  role: string;
};

export type UnidadeDaEmpresa = {
  id: string;
  nome: string;
  slug: string;
  cnpj: string | null;
  criadaEm: Date;
  // A unidade mais antiga da empresa (matriz): não pode ser excluída e
  // absorve, na contagem, as denúncias sem unidade (anteriores ao backfill).
  principal: boolean;
  totalDenuncias: number;
};

export type ResultadoUnidade<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; unidade: T })
  | { ok: false; erro: string };

export const ERRO_SOMENTE_ADMIN =
  "Apenas administradores podem gerenciar unidades.";
export const ERRO_UNIDADE_NAO_ENCONTRADA = "Unidade não encontrada.";
export const ERRO_NOME_INVALIDO =
  "Informe o nome da unidade (entre 2 e 80 caracteres).";
export const ERRO_CNPJ_INVALIDO = "CNPJ inválido. Confira os números.";
export const ERRO_EXCLUIR_UNICA =
  "A única unidade da empresa não pode ser excluída.";
export const ERRO_EXCLUIR_MATRIZ =
  "A unidade principal (matriz) não pode ser excluída.";
export const ERRO_EXCLUIR_COM_DENUNCIAS =
  "Esta unidade já recebeu denúncias e não pode ser excluída — o histórico dos casos precisa ser preservado.";

// Versão do Termo que introduziu o contrato único pela matriz (v3, parecer
// jurídico 6 de 27/08/2026). O parecer manda a base antiga migrar por OPÇÃO
// EXPRESSA — e cadastrar a primeira filial É o ato de optar, então o aceite
// vem antes de qualquer filial. Constante própria DE PROPÓSITO: não amarrar a
// CURRENT_TERMS_VERSION, que continuará subindo com versões futuras sem
// relação com filiais — o gate é "aceitou a v3 ou posterior", não "aceitou a
// última".
const VERSAO_MINIMA_FILIAIS = 3;

export const ERRO_ACEITE_TERMO_FILIAIS =
  "O cadastro de filiais faz parte do Termo de Adesão v3 (contrato único pela matriz). Para cadastrar filiais, aceite a versão vigente do Termo em /admin/termo.";

export const ERRO_RAIZ_CNPJ_DIVERGENTE =
  "O CNPJ da filial precisa ter a mesma raiz de CNPJ da matriz — os 8 primeiros dígitos, critério da cláusula 3.2 do Termo. Grupo econômico com CNPJs de raiz distinta contrata por proposta dedicada: fale com o contato comercial.";

// Ordem canônica das unidades: da mais antiga para a mais nova (a primeira é
// a matriz). O id desempata criações no mesmo instante, para "quem é a
// principal" ser determinístico.
const ORDEM_UNIDADES = [{ createdAt: "asc" }, { id: "asc" }] as const;

// Unidades da empresa com contagem de denúncias por unidade. Denúncias sem
// channelId (anteriores ao backfill de canais) contam na PRINCIPAL — a mesma
// atribuição do relatório (src/lib/painel-relatorio/kpis.ts).
export async function listarUnidadesDaEmpresa(
  companyId: string,
): Promise<UnidadeDaEmpresa[]> {
  const [canais, semUnidade] = await Promise.all([
    prisma.channel.findMany({
      where: { companyId },
      orderBy: [...ORDEM_UNIDADES],
      select: {
        id: true,
        name: true,
        slug: true,
        cnpj: true,
        createdAt: true,
        _count: { select: { reports: true } },
      },
    }),
    prisma.report.count({ where: { companyId, channelId: null } }),
  ]);

  return canais.map((c, idx) => ({
    id: c.id,
    nome: c.name,
    slug: c.slug,
    cnpj: c.cnpj,
    criadaEm: c.createdAt,
    principal: idx === 0,
    totalDenuncias: c._count.reports + (idx === 0 ? semUnidade : 0),
  }));
}

// ---- validações compartilhadas do cadastro ------------------------------

function validaNome(bruto: unknown): string | null {
  if (typeof bruto !== "string") return null;
  const nome = bruto.trim();
  if (nome.length < 2 || nome.length > 80) return null;
  return nome;
}

// CNPJ opcional: vazio vira null (sem CNPJ); preenchido precisa ser válido e
// é normalizado para a máscara canônica — como Company.cnpj é guardado.
function normalizaCnpjOpcional(
  bruto: unknown,
): { ok: true; cnpj: string | null } | { ok: false } {
  const texto = typeof bruto === "string" ? bruto.trim() : "";
  if (!texto) return { ok: true, cnpj: null };
  if (!isValidCnpj(texto)) return { ok: false };
  return { ok: true, cnpj: formatCnpj(texto) };
}

// Raiz do CNPJ: os 8 primeiros dígitos, comuns à matriz e às filiais da mesma
// pessoa jurídica (o que varia entre elas é o número de ordem e os dígitos
// verificadores).
function raizCnpj(cnpj: string): string {
  return onlyDigits(cnpj).slice(0, 8);
}

// Cláusula 3.2 do Termo (v3): a filial cadastrada compartilha a MESMA raiz de
// CNPJ da matriz (Company.cnpj). Só compara quando os DOIS lados existem:
// - filial sem CNPJ segue permitida (o campo é opcional);
// - empresa sem Company.cnpj gravado (conta antiga, anterior à
//   obrigatoriedade do CNPJ no cadastro) aceita sem validar — não há raiz da
//   matriz contra a qual comparar, e bloquear congelaria o cadastro de
//   filiais dessas contas.
function raizConfereComAMatriz(
  cnpjFilial: string | null,
  cnpjMatriz: string | null,
): boolean {
  if (!cnpjFilial || !cnpjMatriz) return true;
  return raizCnpj(cnpjFilial) === raizCnpj(cnpjMatriz);
}

// Unidade do ESCOPO do ator: id fora da empresa dele responde o mesmo "não
// encontrada" de sempre (não distinguir "não existe" de "não é sua").
function unidadeDaEmpresa(ator: AtorPainel, unidadeId: string) {
  return prisma.channel.findFirst({
    where: { id: unidadeId, companyId: ator.companyId },
    select: { id: true, name: true, slug: true, cnpj: true, createdAt: true },
  });
}

// Teto anti-abuso: cada filial cria um endereço público PERMANENTE (só sai
// se nunca recebeu denúncia), e o contrato único pela matriz tirou o freio
// econômico que o modelo por CNPJ tinha. 30 é folga para o público-alvo
// (PME até 1.999 colaboradores); acima disso é conversa com o suporte.
export const MAX_UNIDADES_POR_EMPRESA = 30;
export const ERRO_LIMITE_UNIDADES = `Limite de ${MAX_UNIDADES_POR_EMPRESA} unidades por empresa atingido. Fale com o suporte se precisar de mais.`;
export const ERRO_ENDERECO_EM_USO =
  "Não foi possível gerar um endereço único para a filial — tente de novo.";

// ---- escritas (papel ADMIN) ---------------------------------------------

// Cria uma filial da empresa do ator. O slug público nasce do MESMO gerador
// do provisionamento (nome + sufixo aleatório) e, como lá, tenta algumas
// vezes contra colisão — o campo é @unique e o sufixo torna o link não óbvio.
export async function criarFilial(
  ator: AtorPainel,
  dados: { nome: string; cnpj?: string | null },
): Promise<ResultadoUnidade<UnidadeDaEmpresa>> {
  if (ator.role !== "ADMIN") return { ok: false, erro: ERRO_SOMENTE_ADMIN };

  // Gate do parecer 6: cadastrar filial é a opção expressa pelo contrato
  // único da matriz (Termo v3) — sem o aceite da v3 (ou posterior), nada é
  // criado. O select já traz o CNPJ da matriz para a checagem de raiz abaixo.
  const empresa = await prisma.company.findUnique({
    where: { id: ator.companyId },
    select: { termsVersion: true, cnpj: true },
  });
  if (
    !empresa ||
    termsVersionNumber(empresa.termsVersion) < VERSAO_MINIMA_FILIAIS
  )
    return { ok: false, erro: ERRO_ACEITE_TERMO_FILIAIS };

  const nome = validaNome(dados.nome);
  if (!nome) return { ok: false, erro: ERRO_NOME_INVALIDO };
  const cnpj = normalizaCnpjOpcional(dados.cnpj);
  if (!cnpj.ok) return { ok: false, erro: ERRO_CNPJ_INVALIDO };
  if (!raizConfereComAMatriz(cnpj.cnpj, empresa.cnpj))
    return { ok: false, erro: ERRO_RAIZ_CNPJ_DIVERGENTE };

  const existentes = await prisma.channel.count({
    where: { companyId: ator.companyId },
  });
  if (existentes >= MAX_UNIDADES_POR_EMPRESA)
    return { ok: false, erro: ERRO_LIMITE_UNIDADES };

  let slug = generateCompanySlug(nome);
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const ocupado = await prisma.channel.findUnique({ where: { slug } });
    if (!ocupado) break;
    slug = generateCompanySlug(nome);
  }

  let canal;
  try {
    canal = await prisma.channel.create({
      data: { companyId: ator.companyId, name: nome, slug, cnpj: cnpj.cnpj },
    });
  } catch (e) {
    // Janela entre a checagem do slug e o create (campo @unique): outra
    // criação simultânea pode ocupar o slug. Erro claro em vez de 500.
    if ((e as { code?: string })?.code === "P2002")
      return { ok: false, erro: ERRO_ENDERECO_EM_USO };
    throw e;
  }

  await auditarComoAdmin(
    ator,
    "UNIDADE_CRIADA",
    `Filial "${nome}" criada (slug: ${slug}${cnpj.cnpj ? `, CNPJ: ${cnpj.cnpj}` : ", sem CNPJ"}).`,
  );

  return {
    ok: true,
    unidade: {
      id: canal.id,
      nome: canal.name,
      slug: canal.slug,
      cnpj: canal.cnpj,
      criadaEm: canal.createdAt,
      principal: false,
      totalDenuncias: 0,
    },
  };
}

// Renomeia a unidade e/ou edita o CNPJ dela. O SLUG nunca muda aqui: o
// endereço público já pode estar em cartaz, QR code e holerite — renomear a
// unidade não pode quebrar link impresso.
export async function editarUnidade(
  ator: AtorPainel,
  dados: { unidadeId: string; nome: string; cnpj?: string | null },
): Promise<ResultadoUnidade> {
  if (ator.role !== "ADMIN") return { ok: false, erro: ERRO_SOMENTE_ADMIN };

  const unidade = await unidadeDaEmpresa(ator, dados.unidadeId);
  if (!unidade) return { ok: false, erro: ERRO_UNIDADE_NAO_ENCONTRADA };

  const nome = validaNome(dados.nome);
  if (!nome) return { ok: false, erro: ERRO_NOME_INVALIDO };
  const cnpj = normalizaCnpjOpcional(dados.cnpj);
  if (!cnpj.ok) return { ok: false, erro: ERRO_CNPJ_INVALIDO };

  // A cláusula 3.2 vale também aqui: sem esta checagem, a filial nasceria com
  // CNPJ da raiz certa e o trocaria depois por um de outra raiz.
  if (cnpj.cnpj) {
    const empresa = await prisma.company.findUnique({
      where: { id: ator.companyId },
      select: { cnpj: true },
    });
    if (!raizConfereComAMatriz(cnpj.cnpj, empresa?.cnpj ?? null))
      return { ok: false, erro: ERRO_RAIZ_CNPJ_DIVERGENTE };
  }

  const mudancas: string[] = [];
  if (nome !== unidade.name) {
    mudancas.push(`nome: "${unidade.name}" -> "${nome}"`);
  }
  if (cnpj.cnpj !== unidade.cnpj) {
    mudancas.push(`CNPJ: ${unidade.cnpj ?? "—"} -> ${cnpj.cnpj ?? "—"}`);
  }
  if (mudancas.length === 0) return { ok: true };

  await prisma.channel.update({
    where: { id: unidade.id },
    data: { name: nome, cnpj: cnpj.cnpj },
  });

  await auditarComoAdmin(
    ator,
    "UNIDADE_EDITADA",
    `Unidade "${unidade.name}" (slug: ${unidade.slug}) alterada — ${mudancas.join("; ")}.`,
  );

  return { ok: true };
}

// Exclui uma unidade — SÓ quando ela não tem nenhuma denúncia e não é a
// principal (a mais antiga, que também cobre "a única"): o histórico de casos
// nunca perde a unidade em que foi registrado, e a empresa nunca fica sem
// canal público.
export async function excluirUnidade(
  ator: AtorPainel,
  unidadeId: string,
): Promise<ResultadoUnidade> {
  if (ator.role !== "ADMIN") return { ok: false, erro: ERRO_SOMENTE_ADMIN };

  const unidade = await unidadeDaEmpresa(ator, unidadeId);
  if (!unidade) return { ok: false, erro: ERRO_UNIDADE_NAO_ENCONTRADA };

  const total = await prisma.channel.count({
    where: { companyId: ator.companyId },
  });
  if (total <= 1) return { ok: false, erro: ERRO_EXCLUIR_UNICA };

  const principal = await prisma.channel.findFirst({
    where: { companyId: ator.companyId },
    orderBy: [...ORDEM_UNIDADES],
    select: { id: true },
  });
  if (principal?.id === unidade.id) {
    return { ok: false, erro: ERRO_EXCLUIR_MATRIZ };
  }

  const denuncias = await prisma.report.count({
    where: { channelId: unidade.id },
  });
  if (denuncias > 0) return { ok: false, erro: ERRO_EXCLUIR_COM_DENUNCIAS };

  await prisma.channel.delete({ where: { id: unidade.id } });

  await auditarComoAdmin(
    ator,
    "UNIDADE_EXCLUIDA",
    `Filial "${unidade.name}" excluída (slug: ${unidade.slug}${unidade.cnpj ? `, CNPJ: ${unidade.cnpj}` : ""}); o endereço público /c/${unidade.slug} deixou de existir.`,
  );

  return { ok: true };
}
