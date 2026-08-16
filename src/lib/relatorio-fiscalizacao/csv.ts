// CSV do relatório, no mesmo dialeto do CSV do painel
// (src/app/admin/relatorio/csv/route.ts): BOM UTF-8, separador ";", CRLF,
// campos com aspas quando preciso — abre direto no Excel pt-BR. Renderiza o
// Documento neutro: cabeçalho de verificação, identificação, e cada seção
// com parágrafos, itens e tabelas.
import type { Documento } from "./documento";

export function csvField(value: string | number): string {
  const s = String(value);
  if (/[";\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

const CRLF = "\r\n";

export function renderCsv(doc: Documento): Uint8Array {
  const linhas: string[] = [];
  const linha = (...campos: (string | number)[]) => linhas.push(campos.map(csvField).join(";"));

  linha(doc.titulo);
  linha(doc.subtitulo);
  linha("Código de verificação", doc.codigo);
  linha("SHA-256 do conteúdo", doc.conteudoHash);
  linha("Emitido em", doc.emitidoEm);
  linha("Emitido por", `${doc.emitidoPor.nome} — CNPJ ${doc.emitidoPor.cnpj}`);
  linha("Verificação", doc.urlVerificacao);
  linha();
  linha("Identificação");
  for (const i of doc.identificacao) linha(i.rotulo, i.valor);

  for (const s of doc.secoes) {
    linha();
    linha(s.titulo);
    for (const p of s.paragrafos) linha(p);
    for (const it of s.itens ?? []) linha(`- ${it}`);
    for (const t of s.tabelas ?? []) {
      if (t.titulo) linha(t.titulo);
      linha(...t.colunas);
      for (const r of t.linhas) linha(...r);
    }
  }
  const texto = "﻿" + linhas.join(CRLF) + CRLF;
  return new TextEncoder().encode(texto);
}
