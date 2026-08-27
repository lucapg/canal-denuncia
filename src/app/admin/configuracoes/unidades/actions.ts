"use server";

import { revalidatePath } from "next/cache";
import { requirePainelAccess } from "@/lib/auth/session";
import {
  criarFilial,
  editarUnidade,
  excluirUnidade,
} from "@/lib/empresa/unidades";
import { erro, sucesso, type ActionState } from "@/lib/action-state";

// Server actions do cadastro de unidades (/admin/configuracoes/unidades).
// Preâmbulo padrão do painel: requirePainelAccess (login + conta em dia,
// auditoria 16/08/2026 achado M3). A regra "só ADMIN gerencia" e a validação
// dos campos moram no domínio (src/lib/empresa/unidades.ts), que também grava
// a trilha de auditoria — aqui só o transporte FormData -> domínio -> estado.

export type UnidadeActionState = ActionState;

function texto(valor: FormDataEntryValue | null): string {
  return typeof valor === "string" ? valor : "";
}

function revalidarUnidades() {
  // A lista de unidades alimenta também a Divulgação (link/QR por unidade) e
  // o filtro por unidade da lista de denúncias.
  revalidatePath("/admin/configuracoes/unidades");
  revalidatePath("/admin/divulgacao");
  revalidatePath("/admin/denuncias");
}

export async function cadastrarFilial(
  _anterior: UnidadeActionState,
  formData: FormData,
): Promise<UnidadeActionState> {
  const acesso = await requirePainelAccess();
  if (!acesso.ok) return erro(acesso.error);

  const resultado = await criarFilial(acesso.admin, {
    nome: texto(formData.get("nome")),
    cnpj: texto(formData.get("cnpj")),
  });
  if (!resultado.ok) return erro(resultado.erro);

  revalidarUnidades();
  return sucesso();
}

export async function salvarUnidade(
  _anterior: UnidadeActionState,
  formData: FormData,
): Promise<UnidadeActionState> {
  const acesso = await requirePainelAccess();
  if (!acesso.ok) return erro(acesso.error);

  const resultado = await editarUnidade(acesso.admin, {
    unidadeId: texto(formData.get("unidadeId")),
    nome: texto(formData.get("nome")),
    cnpj: texto(formData.get("cnpj")),
  });
  if (!resultado.ok) return erro(resultado.erro);

  revalidarUnidades();
  return sucesso();
}

export async function removerUnidade(
  _anterior: UnidadeActionState,
  formData: FormData,
): Promise<UnidadeActionState> {
  const acesso = await requirePainelAccess();
  if (!acesso.ok) return erro(acesso.error);

  const resultado = await excluirUnidade(
    acesso.admin,
    texto(formData.get("unidadeId")),
  );
  if (!resultado.ok) return erro(resultado.erro);

  revalidarUnidades();
  return sucesso();
}
