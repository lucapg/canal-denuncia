"use server";

// Ações comerciais do backoffice sobre UMA empresa. Sem gateway de pagamento,
// quem ativa/renova é o dono do SaaS ao receber o contato comercial da página
// /admin/assinatura — estas ações fecham esse ciclo manual. Todas exigem a
// sessão do backoffice (mesma auth de /backoffice) e registram na trilha de
// auditoria da empresa (actorType SYSTEM, rótulo "Backoffice").
//
// Feedback em ESTADO (`ActionState`), não na URL: cada action revalida a
// página e devolve a mensagem pronta em `result` (sucesso) ou `error`
// (recusa) — o formulário da página a mostra pelo `FormComAviso`. Antes as
// mensagens viajavam como `?msg=` e eram traduzidas por um dicionário na
// página (Fase 2 §6: estado em URL vaza no histórico e no Referer).

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { erro, sucesso, type ActionState } from "@/lib/action-state";
import { requireBackoffice } from "@/lib/auth/backoffice";
import { auditarComoBackoffice } from "@/lib/audit";
import {
  marcarReivindicacaoECongelar,
  transferirTitularidade,
} from "@/lib/backoffice/reivindicacao";
import {
  fimDaVigencia,
  ehCicloDeCobranca,
  interpretarPrecoDeFundador,
  rotuloDoCiclo,
  PRECO_FUNDADOR_MIN,
  PRECO_FUNDADOR_MAX,
  type CicloDeCobranca,
} from "@/lib/billing/assinatura";
import { fmtData } from "@/lib/formato";

// Mensagens devolvidas à página (textos idênticos aos do antigo dicionário
// MSGS de page.tsx, que traduzia o `?msg=`).
const MSG = {
  adesao: "Adesão registrada — conta ativa e vigência calculada.",
  renovada: "Renovação registrada — nova vigência calculada.",
  corrigida: "Assinatura corrigida.",
  suspensa: "Conta suspensa — painel da empresa bloqueado.",
  reativada: "Conta reativada.",
  cancelada: "Conta marcada como cancelada.",
  semmudanca: "Nada a fazer: a conta já estava nesse status.",
  invalido: "Dados inválidos — confira ciclo e data e tente de novo.",
  fundadorDefinido:
    "Condição de fundador registrada — é o preço que passa a ser cobrado.",
  fundadorRemovido:
    "Condição de fundador removida — a empresa volta ao preço da faixa.",
  fundadorSemNada: "Nada a fazer: a conta não tinha condição de fundador.",
  fundadorInvalido: `Preço inválido — informe um valor inteiro entre R$ ${PRECO_FUNDADOR_MIN} e R$ ${PRECO_FUNDADOR_MAX}.`,
  transferenciaInvalida:
    "Dados inválidos — informe nome (2+ caracteres) e um e-mail válido do representante legal.",
  jaExiste: "Já existe um usuário com esse e-mail nesta empresa.",
};

// "YYYY-MM-DD" do <input type="date"> → Date ancorada ao meio-dia local, para
// a data exibida (toLocaleDateString) não escorregar um dia por fuso/DST.
function parseDateInput(v: unknown): Date | null {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function findCompany(companyId: string) {
  return prisma.company.findUnique({
    where: { id: companyId },
    select: {
      id: true,
      status: true,
      billingCycle: true,
      subscriptionStartedAt: true,
      subscriptionEndsAt: true,
      founderMonthlyPrice: true,
      founderPriceUntil: true,
    },
  });
}

// Registrar adesão OU renovação: define ciclo e início, calcula a validade
// (início + 1 mês ou + 12 meses) e marca a conta como ACTIVE — também é o
// caminho para reativar uma conta suspensa/cancelada que voltou a pagar.
export async function registrarAdesao(
  _anterior: ActionState<string>,
  formData: FormData,
): Promise<ActionState<string>> {
  await requireBackoffice();

  const companyId = String(formData.get("companyId") ?? "");
  const ciclo = String(formData.get("ciclo") ?? "");
  const inicio = parseDateInput(formData.get("inicio"));
  const company = companyId ? await findCompany(companyId) : null;
  if (!company) redirect("/backoffice/empresas");
  if (!ehCicloDeCobranca(ciclo) || !inicio) return erro(MSG.invalido);

  const fim = fimDaVigencia(inicio, ciclo as CicloDeCobranca);
  const renovacao = company.subscriptionEndsAt != null;

  await prisma.company.update({
    where: { id: company.id },
    data: {
      billingCycle: ciclo,
      subscriptionStartedAt: inicio,
      subscriptionEndsAt: fim,
      status: "ACTIVE",
    },
  });
  await auditarComoBackoffice(
    company.id,
    renovacao ? "ASSINATURA_RENOVADA" : "ADESAO_REGISTRADA",
    `Ciclo ${rotuloDoCiclo(ciclo)} · vigência de ${fmtData(inicio)} até ${fmtData(fim)} · status ACTIVE (antes: ${company.status})`,
  );
  revalidatePath(`/backoffice/empresas/${company.id}`);
  return sucesso(renovacao ? MSG.renovada : MSG.adesao);
}

// Correção manual (erro de digitação, acordo comercial): muda ciclo e/ou
// validade diretamente, sem recalcular nem mexer no status.
export async function corrigirAssinatura(
  _anterior: ActionState<string>,
  formData: FormData,
): Promise<ActionState<string>> {
  await requireBackoffice();

  const companyId = String(formData.get("companyId") ?? "");
  const ciclo = String(formData.get("ciclo") ?? "");
  const validade = parseDateInput(formData.get("validade"));
  const company = companyId ? await findCompany(companyId) : null;
  if (!company) redirect("/backoffice/empresas");
  if (!ehCicloDeCobranca(ciclo) || !validade) return erro(MSG.invalido);

  await prisma.company.update({
    where: { id: company.id },
    data: { billingCycle: ciclo, subscriptionEndsAt: validade },
  });
  await auditarComoBackoffice(
    company.id,
    "ASSINATURA_CORRIGIDA",
    `Ciclo ${rotuloDoCiclo(company.billingCycle)} → ${rotuloDoCiclo(ciclo)} · validade ` +
      `${company.subscriptionEndsAt ? fmtData(company.subscriptionEndsAt) : "—"} → ${fmtData(validade)}`,
  );
  revalidatePath(`/backoffice/empresas/${company.id}`);
  return sucesso(MSG.corrigida);
}

// Mudança manual de status (suspender / reativar / cancelar). Suspender é o
// que efetivamente bloqueia o painel na hora; cancelar marca o desfecho
// comercial (o bloqueio pelo vencimento + carência segue valendo).
//
// As três são UMA action, escolhida pelo botão de envio (`name="acao"`): com
// o aviso em estado, três formulários separados deixariam na tela a mensagem
// da ação anterior, agora falsa. Um formulário só = um aviso, sempre o do
// último clique.
const ACOES_DE_STATUS = {
  suspender: {
    status: "SUSPENDED",
    action: "CONTA_SUSPENSA",
    mensagem: MSG.suspensa,
  },
  reativar: {
    status: "ACTIVE",
    action: "CONTA_REATIVADA",
    mensagem: MSG.reativada,
  },
  cancelar: {
    status: "CANCELED",
    action: "CONTA_CANCELADA",
    mensagem: MSG.cancelada,
  },
} as const;

export async function mudarStatusDaConta(
  _anterior: ActionState<string>,
  formData: FormData,
): Promise<ActionState<string>> {
  await requireBackoffice();

  // Formulário adulterado (botão sem `acao` conhecida): mesma saída do
  // companyId inválido, a lista.
  const escolha = String(formData.get("acao") ?? "");
  const alvo =
    escolha in ACOES_DE_STATUS
      ? ACOES_DE_STATUS[escolha as keyof typeof ACOES_DE_STATUS]
      : null;
  const companyId = String(formData.get("companyId") ?? "");
  const company = companyId ? await findCompany(companyId) : null;
  if (!alvo || !company) redirect("/backoffice/empresas");
  const novoStatus = alvo.status;
  if (company.status === novoStatus) return erro(MSG.semmudanca);

  await prisma.company.update({
    where: { id: company.id },
    data: { status: novoStatus },
  });
  await auditarComoBackoffice(
    company.id,
    alvo.action,
    `Status ${company.status} → ${novoStatus}`,
  );
  revalidatePath(`/backoffice/empresas/${company.id}`);
  return sucesso(alvo.mensagem);
}

// Condição de fundador: grava o preço da carta-compromisso
// (docs/trafego/carta-fundador.md) e a data em que a proteção contra reajuste
// termina. A partir daqui é ESTE valor que o checkout manda para o Asaas, que
// a página de assinatura mostra e que o MRR soma — antes, o R$ 49 era aplicado
// na mão no painel do gateway a cada fundador, o que sobrevive a dois e falha
// no terceiro.
//
// A data é só um lembrete: passada, o preço continua o mesmo e o reajuste
// (Cláusula 6.1 do Termo, IPCA) segue sendo ato manual — nada aqui reajusta
// sozinho, porque cobrar mais de um cliente nunca deve ser efeito colateral.
export async function definirCondicaoDeFundador(
  _anterior: ActionState<string>,
  formData: FormData,
): Promise<ActionState<string>> {
  await requireBackoffice();

  const companyId = String(formData.get("companyId") ?? "");
  const company = companyId ? await findCompany(companyId) : null;
  if (!company) redirect("/backoffice/empresas");

  const preco = interpretarPrecoDeFundador(formData.get("preco"));
  if (preco == null) return erro(MSG.fundadorInvalido);

  // Sem data é aceito de propósito: registra a condição de quem ainda não tem
  // carta assinada, e o backoffice mostra "sem prazo de reajuste registrado".
  // Consequência assumida: salvar com o campo vazio APAGA a data anterior. O
  // formulário repopula o valor gravado, então o caminho normal preserva; um
  // POST sem o campo limpa, e a trilha registra a mudança.
  const semReajusteAte = parseDateInput(formData.get("semReajusteAte"));

  await prisma.company.update({
    where: { id: company.id },
    data: { founderMonthlyPrice: preco, founderPriceUntil: semReajusteAte },
  });
  await auditarComoBackoffice(
    company.id,
    "FUNDADOR_DEFINIDO",
    `Mensalidade ${company.founderMonthlyPrice != null ? `R$ ${company.founderMonthlyPrice}` : "faixa"} → R$ ${preco} · ` +
      `sem reajuste até ${semReajusteAte ? fmtData(semReajusteAte) : "—"}`,
  );
  revalidatePath(`/backoffice/empresas/${company.id}`);
  return sucesso(MSG.fundadorDefinido);
}

// Remove a condição: a empresa volta ao preço da faixa. Só use quando a carta
// foi encerrada (cancelamento, por exemplo) — a carta promete que crescer de
// porte NÃO tira o preço, então isto não é "atualização de faixa".
export async function removerCondicaoDeFundador(
  _anterior: ActionState<string>,
  formData: FormData,
): Promise<ActionState<string>> {
  await requireBackoffice();

  const companyId = String(formData.get("companyId") ?? "");
  const company = companyId ? await findCompany(companyId) : null;
  if (!company) redirect("/backoffice/empresas");
  if (company.founderMonthlyPrice == null) return erro(MSG.fundadorSemNada);

  await prisma.company.update({
    where: { id: company.id },
    data: { founderMonthlyPrice: null, founderPriceUntil: null },
  });
  await auditarComoBackoffice(
    company.id,
    "FUNDADOR_REMOVIDO",
    `Mensalidade R$ ${company.founderMonthlyPrice} → preço da faixa`,
  );
  revalidatePath(`/backoffice/empresas/${company.id}`);
  return sucesso(MSG.fundadorRemovido);
}

// ---------------------------------------------------------------------------
// Reivindicação de conta (cláusula 4.4; docs/reivindicacao-de-conta.md)
// ---------------------------------------------------------------------------

// Congela os relatos existentes para um usuário JÁ criado — o caso em que a
// empresa titular indicou alguém que já tem acesso, ou em que a transferência
// foi feita antes desta ferramenta existir.
export async function congelarRelatosParaUsuario(
  _anterior: ActionState<string>,
  formData: FormData,
): Promise<ActionState<string>> {
  await requireBackoffice();

  const companyId = String(formData.get("companyId") ?? "");
  const adminId = String(formData.get("adminId") ?? "");
  const company = companyId ? await findCompany(companyId) : null;
  if (!company) redirect("/backoffice/empresas");

  const alvo = adminId
    ? await prisma.admin.findFirst({
        where: { id: adminId, companyId: company.id },
        select: { id: true, name: true, email: true },
      })
    : null;
  if (!alvo) return erro("Selecione um usuário desta empresa.");

  const congelados = await marcarReivindicacaoECongelar(company.id, alvo.id);
  await auditarComoBackoffice(
    company.id,
    "CONTA_CONGELADA",
    `${alvo.name} (${alvo.email}) impedido de acessar ${congelados} relato(s) anterior(es); conta marcada como reivindicada, então usuários criados a partir de agora também não alcançam o que é anterior — cláusula 4.4`,
  );
  revalidatePath(`/backoffice/empresas/${company.id}`);
  return sucesso(
    congelados > 0
      ? `Pronto: ${congelados} relato(s) anterior(es) congelado(s) para ${alvo.name}.`
      : `Nada a fazer: ${alvo.name} já estava impedido de ver os relatos anteriores.`,
  );
}

// Transfere a titularidade ao representante legal comprovado. Cria o ADMIN,
// congela TODOS os relatos anteriores para ele e, por padrão, revoga os
// acessos atuais — que é o que caracteriza a transferência.
export async function transferirTitularidadeDaConta(
  _anterior: ActionState<string>,
  formData: FormData,
): Promise<ActionState<string>> {
  await requireBackoffice();

  const companyId = String(formData.get("companyId") ?? "");
  const company = companyId ? await findCompany(companyId) : null;
  if (!company) redirect("/backoffice/empresas");

  const nome = String(formData.get("nome") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const revogarAtuais = formData.get("revogarAtuais") === "on";
  if (nome.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return erro(MSG.transferenciaInvalida);
  }

  const jaNaEmpresa = await prisma.admin.findFirst({
    where: { companyId: company.id, email },
    select: { id: true },
  });
  if (jaNaEmpresa) return erro(MSG.jaExiste);

  const r = await transferirTitularidade({
    companyId: company.id,
    nome,
    email,
    revogarAtuais,
  });

  await auditarComoBackoffice(
    company.id,
    "TITULARIDADE_TRANSFERIDA",
    `Titularidade transferida para ${nome} (${email}) · ${r.relatosCongelados} relato(s) anterior(es) congelado(s) · ` +
      (r.acessosRevogados.length > 0
        ? `acesso revogado de: ${r.acessosRevogados.join(", ")}`
        : "acessos anteriores mantidos a pedido") +
      " · reivindicação de conta, cláusula 4.4",
  );
  revalidatePath(`/backoffice/empresas/${company.id}`);
  return sucesso(
    `Titularidade transferida para ${nome}. ${r.relatosCongelados} relato(s) anterior(es) congelado(s)` +
      (r.acessosRevogados.length > 0
        ? `; ${r.acessosRevogados.length} acesso(s) revogado(s).`
        : "; acessos anteriores mantidos.") +
      " Falta a pessoa definir a senha (Esqueci minha senha) e receber o relatório de metadados.",
  );
}
