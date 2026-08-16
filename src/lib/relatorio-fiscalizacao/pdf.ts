// Renderizador PDF do relatório com pdf-lib (JS puro, sem binário nativo, sem
// rede — decisão 8 do plano). A4, Helvetica/Helvetica-Bold (WinAnsi cobre a
// acentuação do pt-BR; caracteres fora dele são trocados — "→" vira "->"),
// quebra de página manual, rodapé em todas as páginas com o código de
// verificação, o SHA-256 do conteúdo e "página X de Y", QR do link
// /verificar/<código> na primeira página, datas de criação/modificação
// fixadas em emitidoEm e producer/creator fixos (bytes reprodutíveis).
//
// Recebe apenas o Documento neutro (documento.ts): este arquivo não sabe o
// que é um caso, um relato ou um protocolo — só desenha texto e tabelas.
import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import type { Documento, Tabela } from "./documento";

// ---- Página e tipografia ---------------------------------------------------
const A4: [number, number] = [595.28, 841.89];
const MARGEM_X = 50;
const MARGEM_TOPO = 56;
const MARGEM_BASE = 64; // espaço reservado ao rodapé
const LARGURA = A4[0] - 2 * MARGEM_X;

const TAM_TITULO = 15;
const TAM_SUBTITULO = 10;
const TAM_SECAO = 11;
const TAM_CORPO = 9.2;
const TAM_TABELA = 7.6;
const TAM_RODAPE = 6.8;
const ENTRELINHA = 1.32;

const NAVY = rgb(0.06, 0.13, 0.24);
const AMBAR = rgb(0.83, 0.55, 0.05);
const CINZA = rgb(0.42, 0.45, 0.5);
const CINZA_CLARO = rgb(0.93, 0.94, 0.95);
const LINHA = rgb(0.78, 0.8, 0.83);
const PRETO = rgb(0.1, 0.1, 0.12);

export const PDF_PRODUCER = "FarolSeguro — relatorio-fiscalizacao (pdf-lib)";
export const PDF_CREATOR = "FarolSeguro";

// ---- Texto seguro para WinAnsi -------------------------------------------
// Latin-1 (0x20–0x7E, 0xA0–0xFF) + os poucos símbolos tipográficos que a
// WinAnsi tem (travessões, aspas curvas, bullet, reticências, euro).
const REGEX_FORA_WINANSI = /[^\x20-\x7E\xA0-\xFF–—‘’“”•…€]/gu;
const SUBSTITUICOES: Record<string, string> = {
  "→": "->",
  "←": "<-",
  "≥": ">=",
  "≤": "<=",
  "−": "-",
  " ": " ",
  "\t": " ",
  "\r": "",
  "\n": " ",
};
export function textoWinAnsi(s: string): string {
  return s
    .replace(/[→←≥≤− \t\r\n]/g, (c) => SUBSTITUICOES[c] ?? "")
    .replace(REGEX_FORA_WINANSI, "?");
}

// ---- Motor de layout ------------------------------------------------------
type Fontes = { normal: PDFFont; negrito: PDFFont };

class Layout {
  readonly doc: PDFDocument;
  readonly fontes: Fontes;
  page!: PDFPage;
  y = 0;
  paginas: PDFPage[] = [];

  constructor(doc: PDFDocument, fontes: Fontes) {
    this.doc = doc;
    this.fontes = fontes;
    this.novaPagina();
  }

  novaPagina(): void {
    this.page = this.doc.addPage(A4);
    this.paginas.push(this.page);
    this.y = A4[1] - MARGEM_TOPO;
  }

  garantir(altura: number): void {
    if (this.y - altura < MARGEM_BASE) this.novaPagina();
  }

  // Quebra `texto` em linhas que cabem em `largura` (palavras; palavra maior
  // que a largura — hash, URL — é partida por caractere).
  quebrar(texto: string, fonte: PDFFont, tam: number, largura: number): string[] {
    const linhas: string[] = [];
    const larguraDe = (t: string) => fonte.widthOfTextAtSize(t, tam);
    let atual = "";
    const empurrar = (palavra: string) => {
      const tentativa = atual ? `${atual} ${palavra}` : palavra;
      if (larguraDe(tentativa) <= largura) {
        atual = tentativa;
        return;
      }
      if (atual) linhas.push(atual);
      atual = "";
      if (larguraDe(palavra) <= largura) {
        atual = palavra;
        return;
      }
      // Palavra longa (URL, slug, hash): quebra primeiro nos hífens/barras
      // (o separador fica no fim da linha), depois por caractere.
      const partes = palavra.match(/[^-/]+[-/]?|[-/]+/g) ?? [palavra];
      let pedaco = "";
      for (const parte of partes) {
        if (larguraDe(pedaco + parte) <= largura) {
          pedaco += parte;
          continue;
        }
        if (pedaco) linhas.push(pedaco);
        pedaco = "";
        if (larguraDe(parte) <= largura) {
          pedaco = parte;
          continue;
        }
        for (const ch of parte) {
          if (larguraDe(pedaco + ch) > largura && pedaco) {
            linhas.push(pedaco);
            pedaco = "";
          }
          pedaco += ch;
        }
      }
      atual = pedaco;
    };
    for (const palavra of texto.split(/\s+/).filter(Boolean)) empurrar(palavra);
    if (atual) linhas.push(atual);
    return linhas.length ? linhas : [""];
  }

  paragrafo(
    texto: string,
    o: { fonte?: PDFFont; tam?: number; cor?: ReturnType<typeof rgb>; recuo?: number; espacoDepois?: number; marcador?: string } = {},
  ): void {
    const fonte = o.fonte ?? this.fontes.normal;
    const tam = o.tam ?? TAM_CORPO;
    const recuo = o.recuo ?? 0;
    const alturaLinha = tam * ENTRELINHA;
    const linhas = this.quebrar(textoWinAnsi(texto), fonte, tam, LARGURA - recuo);
    for (let i = 0; i < linhas.length; i++) {
      this.garantir(alturaLinha);
      if (i === 0 && o.marcador) {
        this.page.drawText(textoWinAnsi(o.marcador), { x: MARGEM_X + recuo - 10, y: this.y - tam, size: tam, font: fonte, color: o.cor ?? PRETO });
      }
      this.page.drawText(linhas[i], { x: MARGEM_X + recuo, y: this.y - tam, size: tam, font: fonte, color: o.cor ?? PRETO });
      this.y -= alturaLinha;
    }
    this.y -= o.espacoDepois ?? tam * 0.6;
  }

  tituloSecao(texto: string): void {
    this.garantir(TAM_SECAO * 3.2);
    this.y -= TAM_SECAO * 0.6;
    this.page.drawText(textoWinAnsi(texto), { x: MARGEM_X, y: this.y - TAM_SECAO, size: TAM_SECAO, font: this.fontes.negrito, color: NAVY });
    this.y -= TAM_SECAO * 1.35;
    this.page.drawLine({ start: { x: MARGEM_X, y: this.y }, end: { x: MARGEM_X + LARGURA, y: this.y }, thickness: 0.6, color: AMBAR });
    this.y -= TAM_SECAO * 0.9;
  }

  tabela(t: Tabela): void {
    const colunas = t.colunas.map(textoWinAnsi);
    const linhas = t.linhas.map((l) => l.map(textoWinAnsi));
    const nCol = colunas.length;
    // Tabelas largas (casos) descem meio ponto para caber em A4 retrato.
    const tam = nCol >= 8 ? TAM_TABELA - 0.6 : TAM_TABELA;
    const alturaLinha = tam * ENTRELINHA;
    const padX = 4;
    const padY = 3;

    // Larguras: natural (conteúdo inteiro numa linha) e mínima (a palavra
    // mais larga da coluna, com teto — datas e códigos não são partidos).
    // Cabe tudo? Usa a natural. Senão, cada coluna fica com a mínima e o
    // espaço restante é distribuído proporcionalmente ao que falta para a
    // natural.
    const larguraTexto = (t: string, f: PDFFont) => f.widthOfTextAtSize(t, tam);
    const palavraMaisLarga = (t: string, f: PDFFont) =>
      Math.max(0, ...t.split(/\s+/).map((w) => larguraTexto(w, f)));
    const natural: number[] = [];
    const minima: number[] = [];
    for (let i = 0; i < nCol; i++) {
      const cab = larguraTexto(colunas[i], this.fontes.negrito);
      const celulas = linhas.map((l) => larguraTexto(l[i] ?? "", this.fontes.normal));
      natural.push(Math.max(cab, ...celulas, 20) + 2 * padX);
      // Palavras de DADOS (datas, códigos) pesam até 60 pt — só slugs/URLs
      // muito longos são partidos (nos hífens/barras); palavras do
      // cabeçalho pesam até 46 pt (um título pode quebrar, um dado não).
      const dados = Math.max(0, ...linhas.map((l) => palavraMaisLarga(l[i] ?? "", this.fontes.normal)));
      const cabecalho = palavraMaisLarga(colunas[i], this.fontes.negrito);
      minima.push(Math.max(Math.min(dados, 60), Math.min(cabecalho, 46), 20) + 2 * padX);
    }
    const somaNatural = natural.reduce((a, b) => a + b, 0);
    let larguras: number[];
    if (somaNatural <= LARGURA) {
      larguras = natural;
    } else {
      const somaMinima = minima.reduce((a, b) => a + b, 0);
      if (somaMinima >= LARGURA) {
        larguras = minima.map((w) => (w * LARGURA) / somaMinima);
      } else {
        const sobra = LARGURA - somaMinima;
        const falta = natural.map((w, i) => Math.max(0, w - minima[i]));
        const somaFalta = falta.reduce((a, b) => a + b, 0) || 1;
        larguras = minima.map((w, i) => w + (sobra * falta[i]) / somaFalta);
      }
    }

    if (t.titulo) {
      this.garantir(tam * 2.4 + alturaLinha * 2);
      this.page.drawText(textoWinAnsi(t.titulo), { x: MARGEM_X, y: this.y - tam - 1, size: tam + 1, font: this.fontes.negrito, color: NAVY });
      this.y -= (tam + 1) * 1.6;
    }

    const desenharLinha = (celulas: string[], fonte: PDFFont, fundo: boolean) => {
      const wraps = celulas.map((c, i) => this.quebrar(c, fonte, tam, larguras[i] - 2 * padX));
      const nLinhas = Math.max(...wraps.map((w) => w.length));
      const altura = nLinhas * alturaLinha + 2 * padY;
      return { wraps, altura, fonte, fundo };
    };
    const pintar = (l: ReturnType<typeof desenharLinha>) => {
      const topo = this.y;
      if (l.fundo) {
        this.page.drawRectangle({ x: MARGEM_X, y: topo - l.altura, width: LARGURA, height: l.altura, color: CINZA_CLARO });
      }
      let x = MARGEM_X;
      l.wraps.forEach((w, i) => {
        w.forEach((linha, k) => {
          this.page.drawText(linha, { x: x + padX, y: topo - padY - tam - k * alturaLinha, size: tam, font: l.fonte, color: PRETO });
        });
        x += larguras[i];
      });
      this.page.drawLine({ start: { x: MARGEM_X, y: topo - l.altura }, end: { x: MARGEM_X + LARGURA, y: topo - l.altura }, thickness: 0.4, color: LINHA });
      this.y -= l.altura;
    };

    const cabecalho = desenharLinha(colunas, this.fontes.negrito, true);
    // Não deixa o cabeçalho órfão: exige espaço para ele + as 3 primeiras linhas.
    const primeiras = linhas.slice(0, 3).map((l) => desenharLinha(l, this.fontes.normal, false).altura);
    this.garantir(cabecalho.altura + primeiras.reduce((a, b) => a + b, 0) + alturaLinha);
    pintar(cabecalho);
    for (const l of linhas) {
      const celulas = Array.from({ length: nCol }, (_, i) => l[i] ?? "");
      const linha = desenharLinha(celulas, this.fontes.normal, false);
      if (this.y - linha.altura < MARGEM_BASE) {
        this.novaPagina();
        pintar(cabecalho); // repete o cabeçalho na página nova
      }
      pintar(linha);
    }
    this.y -= tam * 1.2;
  }
}

// ---- Documento -> PDF ------------------------------------------------------
export type OpcoesPdf = {
  emitidoEm: Date; // fixa CreationDate/ModDate
  urlVerificacao?: string; // default: doc.urlVerificacao
};

export async function renderPdf(doc: Documento, o: OpcoesPdf): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrito = await pdf.embedFont(StandardFonts.HelveticaBold);
  const layout = new Layout(pdf, { normal, negrito });
  const urlVerificacao = o.urlVerificacao ?? doc.urlVerificacao;

  // Metadados fixos.
  pdf.setTitle(`${doc.titulo} — ${doc.codigo}`);
  pdf.setSubject(doc.subtitulo);
  pdf.setAuthor(doc.emitidoPor.nome);
  pdf.setProducer(PDF_PRODUCER);
  pdf.setCreator(PDF_CREATOR);
  pdf.setKeywords([doc.codigo, "canal de denúncias", "verificação"]);
  pdf.setLanguage("pt-BR");
  pdf.setCreationDate(o.emitidoEm);
  pdf.setModificationDate(o.emitidoEm);

  // QR do link de verificação (primeira página, canto superior direito).
  const qrPng = await QRCode.toBuffer(urlVerificacao, { type: "png", errorCorrectionLevel: "M", margin: 1, scale: 4 });
  const qr = await pdf.embedPng(qrPng);
  const qrLado = 74;
  const p1 = layout.page;
  p1.drawImage(qr, { x: A4[0] - MARGEM_X - qrLado, y: A4[1] - MARGEM_TOPO - qrLado + 6, width: qrLado, height: qrLado });
  p1.drawText("verificar", { x: A4[0] - MARGEM_X - qrLado + 18, y: A4[1] - MARGEM_TOPO - qrLado - 4, size: 6.5, font: normal, color: CINZA });

  // Título.
  const larguraTitulo = LARGURA - qrLado - 14;
  for (const linha of layout.quebrar(textoWinAnsi(doc.titulo), negrito, TAM_TITULO, larguraTitulo)) {
    layout.page.drawText(linha, { x: MARGEM_X, y: layout.y - TAM_TITULO, size: TAM_TITULO, font: negrito, color: NAVY });
    layout.y -= TAM_TITULO * ENTRELINHA;
  }
  for (const linha of layout.quebrar(textoWinAnsi(doc.subtitulo), normal, TAM_SUBTITULO, larguraTitulo)) {
    layout.page.drawText(linha, { x: MARGEM_X, y: layout.y - TAM_SUBTITULO, size: TAM_SUBTITULO, font: normal, color: CINZA });
    layout.y -= TAM_SUBTITULO * ENTRELINHA;
  }
  layout.y -= 6;
  layout.page.drawLine({ start: { x: MARGEM_X, y: layout.y }, end: { x: MARGEM_X + larguraTitulo, y: layout.y }, thickness: 1.2, color: AMBAR });
  layout.y -= 14;
  if (layout.y > A4[1] - MARGEM_TOPO - qrLado - 4) layout.y = A4[1] - MARGEM_TOPO - qrLado - 4;

  // Identificação (tabela rótulo/valor).
  layout.tabela({ colunas: ["Campo", "Valor"], linhas: doc.identificacao.map((i) => [i.rotulo, i.valor]) });

  // Seções.
  for (const s of doc.secoes) {
    layout.tituloSecao(s.titulo);
    for (const p of s.paragrafos) layout.paragrafo(p);
    for (const it of s.itens ?? []) layout.paragrafo(it, { recuo: 12, marcador: "•", espacoDepois: 2 });
    if (s.itens?.length) layout.y -= 6;
    for (const t of s.tabelas ?? []) layout.tabela(t);
  }

  // Rodapé em todas as páginas (com o total já conhecido).
  const total = layout.paginas.length;
  const rodape1 = textoWinAnsi(`Código de verificação ${doc.codigo} — ${urlVerificacao}`);
  const rodape2 = textoWinAnsi(`SHA-256 do conteúdo: ${doc.conteudoHash}`);
  const rodape3 = textoWinAnsi(`Emitido em ${doc.emitidoEm} por ${doc.emitidoPor.nome}, CNPJ ${doc.emitidoPor.cnpj}. Só metadados.`);
  layout.paginas.forEach((pg, i) => {
    const yBase = 30;
    pg.drawLine({ start: { x: MARGEM_X, y: yBase + 24 }, end: { x: MARGEM_X + LARGURA, y: yBase + 24 }, thickness: 0.4, color: LINHA });
    pg.drawText(rodape1, { x: MARGEM_X, y: yBase + 15, size: TAM_RODAPE, font: negrito, color: NAVY });
    pg.drawText(rodape2, { x: MARGEM_X, y: yBase + 7, size: TAM_RODAPE, font: normal, color: PRETO });
    const pagina = textoWinAnsi(`página ${i + 1} de ${total}`);
    pg.drawText(pagina, { x: MARGEM_X + LARGURA - normal.widthOfTextAtSize(pagina, TAM_RODAPE), y: yBase + 15, size: TAM_RODAPE, font: normal, color: CINZA });
    pg.drawText(rodape3, { x: MARGEM_X, y: yBase - 1, size: TAM_RODAPE - 0.6, font: normal, color: CINZA });
  });

  return pdf.save({ useObjectStreams: false });
}
