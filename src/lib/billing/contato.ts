// CTA de pagamento por E-MAIL comercial, com os dados da contratação já
// preenchidos (faturamento com NFS-e, Pix ou cartão — Cláusula 5 do Termo de
// Adesão). É o caminho quando o checkout Asaas está desligado (sem
// ASAAS_API_KEY, conta sem CNPJ) e a alternativa citada nos avisos de erro.
//
// Identificadores em pt-BR (CLAUDE.md: camada de domínio): o arquivo estava em
// inglês e foi convertido inteiro ao ganhar a condição de fundador.

import { BRAND } from "../brand";
import { type CicloDaOferta } from "./assinatura";
import { fmtBRL } from "../formato";

export type PedidoDeContratacao = {
  ciclo: CicloDaOferta;
  // Preços VIGENTES da empresa, já resolvidos por quem chama: a condição de
  // fundador substitui a faixa, então o link não pode recalcular por conta
  // própria — mandaria o cliente pedir um preço que ele não paga.
  mensal: number;
  anual: number;
  faixaLabel: string;
  fundador: boolean;
  nomeDaEmpresa: string;
  cnpj: string | null;
};

export function linkDePagamento(pedido: PedidoDeContratacao): string {
  const preco =
    pedido.ciclo === "mensal"
      ? `${fmtBRL(pedido.mensal)}/mês`
      : `${fmtBRL(pedido.anual)}/ano`;
  const condicao = pedido.fundador
    ? "condição de fundador"
    : `faixa ${pedido.faixaLabel} colaboradores`;
  const assunto = `Assinatura ${BRAND.name} — plano ${pedido.ciclo} — ${condicao}`;
  const corpo = [
    `Empresa: ${pedido.nomeDaEmpresa}`,
    `CNPJ: ${pedido.cnpj ?? "—"}`,
    `Faixa de colaboradores: ${pedido.faixaLabel}`,
    ...(pedido.fundador
      ? ["Condição: fundador (preço registrado em carta)"]
      : []),
    `Oferta: ${pedido.ciclo} (${preco})`,
    "",
    "Quero contratar. Forma de pagamento preferida (faturamento com NFS-e, Pix ou cartão):",
  ].join("\n");
  return `mailto:${BRAND.contactEmail}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
}
