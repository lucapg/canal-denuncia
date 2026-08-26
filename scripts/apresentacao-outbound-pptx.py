#!/usr/bin/env python3
"""Gera a apresentação de OUTBOUND do FarolSeguro (PowerPoint 16:9, editável).

Versão .pptx do deck em PDF (scripts/apresentacao-outbound.py): os mesmos
9 slides, com o mesmo conteúdo e na mesma ordem — pouco texto por slide,
progressão problema → solução → prova → preço → CTA. Todo texto fica em
caixas de texto editáveis; o visual (navy + âmbar) vem de formas nativas,
sem nenhuma imagem externa.

Uso:
    python scripts/apresentacao-outbound-pptx.py [saida.pptx]
    (padrão: ~/Desktop/apresentacao-outbound-farolseguro.pptx)

Dependências (venv): python-pptx. As fontes da marca — Besley (display) e
Archivo (texto) — são apenas NOMEADAS nas caixas; nenhum arquivo de fonte é
embutido, e quem abrir sem elas instaladas cai no fallback do PowerPoint.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_AUTO_SIZE, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Pt

ROOT = Path(__file__).resolve().parents[1]

# ─────────────────────────────────────────────────────────────────────────────
# PREÇOS E OFERTAS — bloco único.
# FONTE ÚNICA DA VERDADE: src/lib/billing/plans.ts (PRICE_TIERS,
# ANNUAL_MONTHS_CHARGED, ENTERPRISE_HEADCOUNT) e src/lib/billing/assinatura.ts
# (TRIAL_DIAS_TOTAIS). Se mudar lá, atualize aqui e regenere o .pptx. O script
# confere as duas fontes em tempo de execução e ABORTA se algo faltar ou
# divergir.
# ─────────────────────────────────────────────────────────────────────────────
PRICE_TIERS = [
    ("1 a 19", 49),
    ("20 a 99", 99),
    ("100 a 499", 299),
    ("500 a 1999", 799),
]
ANNUAL_MONTHS_CHARGED = 10  # anual: paga 10, usa 12 (= 2 meses grátis)
ENTERPRISE_LABEL = "2000 ou mais"
TRIAL_LINE = "30 dias grátis, sem cartão"
SITE = "farolseguro.com.br"
CONTACT_EMAIL = "contato@farolseguro.com.br"
NR1_DATE = "26/05/2026"


def conferir_plans_ts() -> None:
    """Compara preços e ofertas acima com src/lib/billing/{plans,assinatura}.ts; aborta se faltar ou divergir."""
    plans = ROOT / "src" / "lib" / "billing" / "plans.ts"
    if not plans.exists():
        sys.exit(
            f"ERRO: {plans} não encontrado.\n"
            "Sem a fonte única de preços o guarda não confere nada — não gero a apresentação."
        )
    src = plans.read_text(encoding="utf-8")
    tiers = [
        (label, int(monthly))
        for _upto, label, monthly in re.findall(
            r'\{\s*upTo:\s*(\d+),\s*label:\s*"([^"]+)",\s*monthly:\s*(\d+)\s*\}', src
        )
    ]
    annual = re.search(r"ANNUAL_MONTHS_CHARGED\s*=\s*(\d+)", src)
    if not tiers or not annual:
        sys.exit(
            "ERRO: não consegui ler PRICE_TIERS/ANNUAL_MONTHS_CHARGED de "
            "src/lib/billing/plans.ts — o formato mudou; ajuste o parser deste guarda."
        )
    if tiers != PRICE_TIERS or int(annual.group(1)) != ANNUAL_MONTHS_CHARGED:
        sys.exit(
            "ERRO: preços do script divergem de src/lib/billing/plans.ts.\n"
            f"  plans.ts:  {tiers}, anual={annual.group(1)}\n"
            f"  script:    {PRICE_TIERS}, anual={ANNUAL_MONTHS_CHARGED}\n"
            "Atualize o bloco de preços no topo do script e rode de novo."
        )
    ent = re.search(r'ENTERPRISE_HEADCOUNT\s*=\s*\{[^}]*label:\s*"([^"]+)"', src)
    if not ent:
        sys.exit(
            "ERRO: não consegui ler ENTERPRISE_HEADCOUNT.label de "
            "src/lib/billing/plans.ts — o formato mudou; ajuste o parser deste guarda."
        )
    if ent.group(1) != ENTERPRISE_LABEL:
        sys.exit(
            "ERRO: rótulo enterprise do script diverge de src/lib/billing/plans.ts.\n"
            f"  plans.ts:  {ent.group(1)!r}\n"
            f"  script:    {ENTERPRISE_LABEL!r}\n"
            "Atualize ENTERPRISE_LABEL no topo do script e rode de novo."
        )
    assinatura = ROOT / "src" / "lib" / "billing" / "assinatura.ts"
    if not assinatura.exists():
        sys.exit(
            f"ERRO: {assinatura} não encontrado.\n"
            "Sem a fonte única do trial o guarda não confere os dias — não gero a apresentação."
        )
    dias_ts = re.search(r"TRIAL_DIAS_TOTAIS\s*=\s*(\d+)", assinatura.read_text(encoding="utf-8"))
    dias_script = re.match(r"(\d+) dias", TRIAL_LINE)
    if not dias_ts or not dias_script:
        sys.exit(
            "ERRO: não consegui ler TRIAL_DIAS_TOTAIS de src/lib/billing/assinatura.ts "
            "(ou TRIAL_LINE não começa com 'N dias') — ajuste o parser deste guarda."
        )
    if int(dias_ts.group(1)) != int(dias_script.group(1)):
        sys.exit(
            "ERRO: dias do teste grátis divergem de src/lib/billing/assinatura.ts.\n"
            f"  assinatura.ts:        {dias_ts.group(1)}\n"
            f"  script (TRIAL_LINE):  {dias_script.group(1)}\n"
            "Atualize TRIAL_LINE no topo do script e rode de novo."
        )


# ─────────────────────────────────────────────────────────────────────────────
# Identidade: navy profundo + âmbar (único acento) + névoa clara — a mesma
# paleta do PDF irmão.
# ─────────────────────────────────────────────────────────────────────────────
NAVY = RGBColor.from_string("0a1b2c")
NAVY_PANEL = RGBColor.from_string("112a40")
NAVY_LINE = RGBColor.from_string("1e3a53")
AMBER = RGBColor.from_string("f6a821")
AMBER_DEEP = RGBColor.from_string("8a5a00")  # âmbar escurecido p/ texto pequeno em fundo claro
MIST = RGBColor.from_string("eef2f5")
PAPER = RGBColor.from_string("ffffff")
INK = RGBColor.from_string("0a1b2c")
INK_MUTED = RGBColor.from_string("46586a")
MIST_LINE = RGBColor.from_string("d3dce3")
ON_NAVY = RGBColor.from_string("f2f6f9")
ON_NAVY_MUTED = RGBColor.from_string("9db1c2")
VERDE_OK = RGBColor.from_string("1c7a4b")
VERMELHO_BLOQ = RGBColor.from_string("b3261e")

BESLEY = "Besley"    # display (títulos) — só o nome; sem arquivo embutido
ARCHIVO = "Archivo"  # texto corrido — idem

PAGE_W, PAGE_H = 960.0, 540.0  # pt (16:9 = 13,333 × 7,5 pol)
MX = 72.0  # margem horizontal


# ─────────────────────────────────────────────────────────────────────────────
# Helpers de desenho — coordenadas em PONTOS, origem no canto superior esquerdo
# (ao contrário do PDF, que mede de baixo para cima).
# ─────────────────────────────────────────────────────────────────────────────
def _sem_sombra(forma) -> None:
    forma.shadow.inherit = False


def _alfa(forma, alfa: float) -> None:
    """Aplica transparência ao preenchimento sólido (a:alpha no XML)."""
    srgb = forma._element.spPr.find(qn("a:solidFill")).find(qn("a:srgbClr"))
    srgb.append(srgb.makeelement(qn("a:alpha"), {"val": str(int(alfa * 100000))}))


def caixa(slide, x, y, w, h, texto, fonte, tam, cor, *, negrito=False,
          italico=False, alinh=PP_ALIGN.LEFT, leading=None, tracking=None,
          quebra=True):
    """Caixa de texto editável; devolve a forma."""
    tb = slide.shapes.add_textbox(Pt(x), Pt(y), Pt(w), Pt(h))
    tf = tb.text_frame
    tf.word_wrap = quebra
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.alignment = alinh
    if leading is not None:
        p.line_spacing = Pt(leading)
    r = p.add_run()
    r.text = texto
    f = r.font
    f.name = fonte
    f.size = Pt(tam)
    f.bold = negrito
    f.italic = italico
    f.color.rgb = cor
    if tracking is not None:  # espaçamento entre letras em pt (spc = centipontos)
        r._r.get_or_add_rPr().set("spc", str(int(tracking * 100)))
    return tb


def ret(slide, x, y, w, h, cor, *, borda=None, raio=None, esp=1.0):
    tipo = MSO_SHAPE.ROUNDED_RECTANGLE if raio else MSO_SHAPE.RECTANGLE
    forma = slide.shapes.add_shape(tipo, Pt(x), Pt(y), Pt(w), Pt(h))
    if raio:
        forma.adjustments[0] = min(0.5, raio / min(w, h))
    forma.fill.solid()
    forma.fill.fore_color.rgb = cor
    if borda is not None:
        forma.line.color.rgb = borda
        forma.line.width = Pt(esp)
    else:
        forma.line.fill.background()
    _sem_sombra(forma)
    return forma


def circ(slide, cx, cy, raio, cor):
    forma = slide.shapes.add_shape(
        MSO_SHAPE.OVAL, Pt(cx - raio), Pt(cy - raio), Pt(2 * raio), Pt(2 * raio)
    )
    forma.fill.solid()
    forma.fill.fore_color.rgb = cor
    forma.line.fill.background()
    _sem_sombra(forma)
    return forma


def linha(slide, x1, y1, x2, y2, cor, esp=1.0):
    con = slide.shapes.add_connector(
        MSO_CONNECTOR.STRAIGHT, Pt(x1), Pt(y1), Pt(x2), Pt(y2)
    )
    con.line.color.rgb = cor
    con.line.width = Pt(esp)
    _sem_sombra(con)
    return con


def novo_slide(prs, escuro: bool):
    slide = prs.slides.add_slide(prs.slide_layouts[6])  # layout em branco
    fundo = slide.background.fill
    fundo.solid()
    fundo.fore_color.rgb = NAVY if escuro else MIST
    return slide


def eyebrow(slide, x, y, texto, on_dark=False):
    ret(slide, x, y + 4, 16, 3.4, AMBER)
    caixa(
        slide, x + 26, y, 520, 15, texto.upper(), ARCHIVO, 10,
        ON_NAVY_MUTED if on_dark else INK_MUTED, negrito=True, tracking=2.4,
        quebra=False,
    )


def rodape(slide, n: int, escuro: bool):
    caixa(
        slide, MX, 510, 520, 13, f"FarolSeguro · {SITE} · página {n}",
        ARCHIVO, 8.5, ON_NAVY_MUTED if escuro else INK_MUTED, quebra=False,
    )


def feixe(slide, x, y, meia_altura=140.0, camadas=((1.0, 0.05), (0.66, 0.09), (0.36, 0.15))):
    """Cone de luz do farol: sai do ponto (x, y) e abre até a borda direita."""
    for fator, alfa in camadas:
        h = meia_altura * fator
        fb = slide.shapes.build_freeform(Pt(x), Pt(y), scale=1.0)
        fb.add_line_segments([(Pt(PAGE_W), Pt(y - h)), (Pt(PAGE_W), Pt(y + h))], close=True)
        forma = fb.convert_to_shape()
        forma.fill.solid()
        forma.fill.fore_color.rgb = AMBER
        forma.line.fill.background()
        _sem_sombra(forma)
        _alfa(forma, alfa)
    for raio, alfa in ((16, 0.18), (10, 0.45), (5.2, 1.0)):  # lanterna com halo
        ponto = circ(slide, x, y, raio, AMBER)
        if alfa < 1.0:
            _alfa(ponto, alfa)


def cartao(slide, x, y, w, h, fundo_cor=PAPER, borda=MIST_LINE, topo_ambar=False, raio=10):
    forma = ret(slide, x, y, w, h, fundo_cor, borda=borda, raio=raio)
    if topo_ambar:
        ret(slide, x + 18, y + 1.6, 34, 3.4, AMBER, raio=1.7)
    return forma


# ─────────────────────────────────────────────────────────────────────────────
# Slides — os mesmos 9 do PDF, mesmo conteúdo, mesma ordem.
# ─────────────────────────────────────────────────────────────────────────────
def s1_capa(prs):
    slide = novo_slide(prs, escuro=True)
    feixe(slide, 130, 118, meia_altura=150)

    eyebrow(slide, MX, 252, "Canal de denúncias para empresas", on_dark=True)
    caixa(slide, MX, 274, 720, 80, "FarolSeguro", BESLEY, 60, ON_NAVY, negrito=True, quebra=False)
    caixa(
        slide, MX, 372, 780, 32,
        "Canal de denúncias que sua empresa ativa em minutos —",
        BESLEY, 19, ON_NAVY, quebra=False,
    )
    caixa(
        slide, MX, 402, 780, 32, "com anonimato que dá para provar.",
        BESLEY, 19, AMBER, italico=True, quebra=False,
    )

    circ(slide, MX + 3.2, 469, 3.2, AMBER)
    caixa(
        slide, MX + 14, 461, 720, 18, f"{SITE}   ·   {TRIAL_LINE}",
        ARCHIVO, 12, ON_NAVY, negrito=True, quebra=False,
    )


def s2_gancho(prs):
    slide = novo_slide(prs, escuro=False)
    eyebrow(slide, MX, 58, "Por que agora")
    caixa(slide, MX, 82, 780, 46, "A fiscalização já pede.", BESLEY, 34, INK, negrito=True, quebra=False)
    caixa(
        slide, MX, 136, 800, 20,
        "Duas normas já obrigam — e o canal é a prova documental de que a empresa escuta.",
        ARCHIVO, 12.5, INK_MUTED,
    )

    cards = [
        (
            "NR-1",
            "Riscos psicossociais na mira",
            f"Fiscalização em vigor desde {NR1_DATE}. O auditor pergunta: como os relatos chegam — e o que é feito com eles?",
            "O canal é a evidência prática de escuta ativa.",
        ),
        (
            "Lei 14.457/2022",
            "Procedimentos de denúncia com a CIPA",
            "Empresas com CIPA devem fixar procedimentos para recebimento e acompanhamento de denúncias — assédio incluído.",
            "O canal é como as empresas cumprem a exigência na prática.",
        ),
    ]
    cw, ch, gap = 396.0, 196.0, 24.0
    cx = MX
    for tag, titulo, corpo, pe in cards:
        cartao(slide, cx, 178, cw, ch, topo_ambar=True)
        caixa(slide, cx + 24, 200, cw - 48, 15, tag.upper(), ARCHIVO, 10.5, AMBER_DEEP, negrito=True, quebra=False)
        caixa(slide, cx + 24, 221, cw - 48, 26, titulo, BESLEY, 18, INK, negrito=True, quebra=False)
        caixa(slide, cx + 24, 253, cw - 48, 54, corpo, ARCHIVO, 11.5, INK_MUTED, leading=16.5)
        linha(slide, cx + 24, 324, cx + cw - 24, 324, MIST_LINE, 1)
        caixa(slide, cx + 24, 336, cw - 48, 30, pe, ARCHIVO, 11, INK, negrito=True)
        cx += cw + gap

    ret(slide, MX, 404, PAGE_W - 2 * MX, 52, NAVY, raio=10)
    ret(slide, MX + 24, 428, 16, 3.4, AMBER)
    caixa(
        slide, MX + 52, 421, 760, 18,
        "Um único canal cobre as duas frentes — e gera o relatório que a fiscalização pede.",
        ARCHIVO, 12.5, ON_NAVY, negrito=True, quebra=False,
    )
    rodape(slide, 2, escuro=False)


def s3_custo(prs):
    slide = novo_slide(prs, escuro=True)
    eyebrow(slide, MX, 58, "O custo de não ter", on_dark=True)
    caixa(slide, MX, 82, 800, 46, "Quem não ouve dentro, descobre fora.", BESLEY, 34, ON_NAVY, negrito=True, quebra=False)
    caixa(
        slide, MX, 136, 800, 20,
        "Sem canal interno, o relato não desaparece — ele só muda de endereço.",
        ARCHIVO, 12.5, ON_NAVY_MUTED,
    )

    paineis = [
        (
            "Justiça do Trabalho",
            "O primeiro sinal do problema chega como processo — sem nenhuma chance de resolver antes.",
        ),
        (
            "Vitrine pública",
            "Glassdoor e redes sociais: o mercado e os candidatos ficam sabendo antes do RH.",
        ),
        (
            "Fiscalização",
            "Sem evidência de escuta ativa, a empresa chega exposta à fiscalização da NR-1.",
        ),
    ]
    cw, ch, gap = 258.0, 172.0, 21.0
    cx = MX
    for titulo, corpo in paineis:
        cartao(slide, cx, 196, cw, ch, fundo_cor=NAVY_PANEL, borda=NAVY_LINE)
        ret(slide, cx, 210, 3.4, ch - 28, AMBER)
        caixa(slide, cx + 22, 216, cw - 44, 26, titulo, BESLEY, 16, ON_NAVY, negrito=True, quebra=False)
        caixa(slide, cx + 22, 250, cw - 44, 96, corpo, ARCHIVO, 11.5, ON_NAVY_MUTED, leading=16.5)
        cx += cw + gap

    caixa(
        slide, MX, 414, PAGE_W - 2 * MX, 28,
        "O canal interno é a chance de ouvir primeiro — e de provar que ouviu.",
        BESLEY, 17, AMBER, italico=True, quebra=False,
    )
    rodape(slide, 3, escuro=True)


def s4_como_funciona(prs):
    slide = novo_slide(prs, escuro=False)
    eyebrow(slide, MX, 58, "A solução")
    caixa(slide, MX, 82, 780, 46, "No ar em minutos. Assim funciona.", BESLEY, 34, INK, negrito=True, quebra=False)

    passos = [
        ("Ative e divulgue", "QR code e cartaz prontos no painel."),
        ("Relato anônimo", "Sem login, em menos de 2 minutos."),
        ("Protocolo na hora", "Protocolo + senha, exibidos uma única vez."),
        ("Triagem automática", "Categoria, prioridade e conflito de interesses."),
        ("Apuração e retorno", "Chat pelo protocolo, com trilha de auditoria."),
    ]
    cw, ch, gap = 152.0, 170.0, 14.0
    base = 200.0   # topo dos cartões
    eixo = 172.0   # centro dos círculos numerados
    linha(slide, MX + cw / 2, eixo, MX + 4 * (cw + gap) + cw / 2, eixo, MIST_LINE, 1.6)
    cx = MX
    for i, (titulo, corpo) in enumerate(passos, start=1):
        circ(slide, cx + cw / 2, eixo, 15, NAVY)
        caixa(
            slide, cx + cw / 2 - 16, eixo - 8, 32, 16, f"{i:02d}",
            ARCHIVO, 12, AMBER, negrito=True, alinh=PP_ALIGN.CENTER, quebra=False,
        )
        cartao(slide, cx, base, cw, ch)
        caixa(slide, cx + 14, base + 16, cw - 28, 40, titulo, BESLEY, 13.5, INK, negrito=True, leading=17)
        caixa(slide, cx + 14, base + 62, cw - 28, 92, corpo, ARCHIVO, 10.5, INK_MUTED, leading=14.5)
        cx += cw + gap

    caixa(
        slide, MX, 412, PAGE_W - 2 * MX, 20,
        "Sem projeto de implantação. Sem integração obrigatória. Sem equipe de TI.",
        ARCHIVO, 12.5, INK, negrito=True, alinh=PP_ALIGN.CENTER, quebra=False,
    )
    rodape(slide, 4, escuro=False)


def s5_anonimato(prs):
    slide = novo_slide(prs, escuro=True)
    eyebrow(slide, MX, 52, "Por que o funcionário confia", on_dark=True)
    caixa(slide, MX, 76, 800, 40, "Anonimato que não é promessa.", BESLEY, 30, ON_NAVY, negrito=True, quebra=False)
    caixa(slide, MX, 114, 800, 40, "É arquitetura.", BESLEY, 30, AMBER, italico=True, quebra=False)

    fatos = [
        ("Sem IP", "Nenhum registro de IP, navegador ou localização."),
        ("Sem cadastro", "Acesso ao caso só por protocolo + senha."),
        ("Criptografia", "Relatos cifrados com AES-256-GCM."),
        ("Zero rastreadores", "Nenhum script de marketing ou analytics na página do relato."),
        ("IA 100% local", "Triagem roda em rede isolada, dentro do servidor."),
        ("Backup cifrado", "Até as cópias de segurança são criptografadas."),
    ]
    cw, ch, gapx, gapy = 258.0, 94.0, 21.0, 14.0
    for i, (titulo, corpo) in enumerate(fatos):
        col, lin = i % 3, i // 3
        x = MX + col * (cw + gapx)
        y = 170 + lin * (ch + gapy)
        cartao(slide, x, y, cw, ch, fundo_cor=NAVY_PANEL, borda=NAVY_LINE, raio=8)
        circ(slide, x + 21, y + 20, 3.0, AMBER)
        caixa(slide, x + 32, y + 13, cw - 48, 16, titulo, ARCHIVO, 12.5, ON_NAVY, negrito=True, quebra=False)
        caixa(slide, x + 32, y + 36, cw - 48, 48, corpo, ARCHIVO, 10.5, ON_NAVY_MUTED, leading=14.5)

    caixa(
        slide, MX, 408, PAGE_W - 2 * MX, 26,
        "Outras plataformas enviam seus dados para IA na nuvem. A nossa roda dentro do servidor.",
        BESLEY, 16.5, AMBER, italico=True, quebra=False,
    )
    rodape(slide, 5, escuro=True)


def s6_conflito(prs):
    slide = novo_slide(prs, escuro=False)
    eyebrow(slide, MX, 58, "O diferencial")
    caixa(
        slide, MX, 84, 640, 36, "“E se a denúncia cair na mão do denunciado?”",
        BESLEY, 27, INK, italico=True, quebra=False,
    )
    caixa(slide, MX, 124, 640, 36, "Aqui, não cai.", BESLEY, 27, INK, negrito=True, quebra=False)
    ret(slide, MX + 2, 162, 176, 4, AMBER)

    itens = [
        (
            "Bloqueio antes do primeiro olhar humano",
            "Avaliador citado na denúncia perde o acesso ao caso automaticamente, na triagem.",
        ),
        (
            "IA local libera homônimos",
            "Se o “Carlos” citado não é o avaliador Carlos, o acesso é liberado — tudo dentro do servidor.",
        ),
        (
            "Nada vaza — nem pelos números",
            "Para o avaliador bloqueado, o caso não aparece nem nos totais do painel.",
        ),
    ]
    y = 194.0
    for titulo, corpo in itens:
        circ(slide, MX + 5, y + 8, 4.4, AMBER)
        caixa(slide, MX + 22, y, 470, 20, titulo, ARCHIVO, 13.5, INK, negrito=True, quebra=False)
        caixa(slide, MX + 22, y + 23, 460, 40, corpo, ARCHIVO, 11.5, INK_MUTED, leading=16)
        y += 80

    # visual: cartão de caso com o chip de triagem (como no painel real)
    vx, vy, vw, vh = 610.0, 176.0, 278.0, 224.0
    cartao(slide, vx, vy, vw, vh)
    ret(slide, vx + 18, vy + 20, vw - 36, 30, MIST, raio=6)
    caixa(slide, vx + 30, vy + 28, vw - 60, 15, "Caso M4C5-KLJ5 · Em análise", ARCHIVO, 11, INK, negrito=True, quebra=False)
    avaliadores = [("Avaliadora Ana", True), ("Avaliador Carlos", False), ("Avaliadora Júlia", True)]
    for i, (nome, ok) in enumerate(avaliadores):
        yy = vy + 62 + i * 34
        ret(slide, vx + 18, yy, vw - 36, 28, PAPER, borda=MIST_LINE, raio=6)
        caixa(slide, vx + 30, yy + 7, 128, 14, nome, ARCHIVO, 10.5, INK if ok else INK_MUTED, quebra=False)
        caixa(
            slide, vx + vw - 130, yy + 8, 100, 13,
            "vê o caso" if ok else "bloqueado", ARCHIVO, 9.5,
            VERDE_OK if ok else VERMELHO_BLOQ, negrito=True,
            alinh=PP_ALIGN.RIGHT, quebra=False,
        )
    ret(slide, vx + 18, vy + vh - 44, vw - 36, 30, NAVY, raio=6)
    caixa(
        slide, vx + 28, vy + vh - 35, vw - 56, 13,
        "Triagem de conflito ativa · 1 impedido", ARCHIVO, 9, AMBER, negrito=True, quebra=False,
    )
    caixa(slide, vx + 18, vy + vh + 8, vw - 18, 12, "Personagens ilustrativos.", ARCHIVO, 8.5, INK_MUTED, quebra=False)
    rodape(slide, 6, escuro=False)


def s7_ganhos(prs):
    slide = novo_slide(prs, escuro=False)
    eyebrow(slide, MX, 58, "Além da conformidade")
    caixa(slide, MX, 82, 780, 46, "O que a sua empresa ganha", BESLEY, 34, INK, negrito=True, quebra=False)

    ganhos = [
        ("Conformidade demonstrável", "Relatório de conformidade e trilha de auditoria prontos para o fiscal."),
        ("Problemas chegam antes", "O relato chega a você antes de virar processo — ou post."),
        ("Custo previsível", "Preço público por faixa, tudo incluído. Sem surpresa no contrato."),
        ("Zero carga de TI", "Self-service: sem projeto, sem servidor, sem integração obrigatória."),
    ]
    cw, ch, gapx, gapy = 396.0, 138.0, 24.0, 20.0
    for i, (titulo, corpo) in enumerate(ganhos):
        col, lin = i % 2, i // 2
        x = MX + col * (cw + gapx)
        y = 162 + lin * (ch + gapy)
        cartao(slide, x, y, cw, ch, topo_ambar=True)
        caixa(slide, x + 24, y + 26, cw - 48, 26, titulo, BESLEY, 17, INK, negrito=True, quebra=False)
        caixa(slide, x + 24, y + 58, cw - 48, 56, corpo, ARCHIVO, 11.5, INK_MUTED, leading=16.5)

    rodape(slide, 7, escuro=False)


def s8_planos(prs):
    slide = novo_slide(prs, escuro=False)
    eyebrow(slide, MX, 50, "Planos")
    caixa(slide, MX, 74, 780, 44, "Preço público, tudo incluído.", BESLEY, 32, INK, negrito=True, quebra=False)
    caixa(
        slide, MX, 124, 820, 40,
        "Por faixa de colaboradores, cobrado por CNPJ. Todas as categorias, anonimato, chat, auditoria e relatório — em todos os planos.",
        ARCHIVO, 12, INK_MUTED, leading=17,
    )

    cw, ch, gap = 152.0, 168.0, 14.0
    base = 182.0
    cx = MX
    for label, mensal in PRICE_TIERS:
        cartao(slide, cx, base, cw, ch, topo_ambar=True)
        caixa(slide, cx + 16, base + 24, cw - 32, 15, label, ARCHIVO, 10.5, INK_MUTED, negrito=True, quebra=False)
        caixa(slide, cx + 16, base + 41, cw - 32, 12, "colaboradores", ARCHIVO, 9, INK_MUTED, quebra=False)
        caixa(slide, cx + 16, base + 64, cw - 32, 34, f"R$ {mensal}", BESLEY, 26, INK, negrito=True, quebra=False)
        caixa(slide, cx + 16, base + 100, cw - 32, 13, "/mês", ARCHIVO, 10, INK_MUTED, quebra=False)
        linha(slide, cx + 16, base + 126, cx + cw - 16, base + 126, MIST_LINE, 1)
        caixa(slide, cx + 16, base + 136, cw - 32, 13, "tudo incluído", ARCHIVO, 9.5, AMBER_DEEP, negrito=True, quebra=False)
        cx += cw + gap

    # 2000+: proposta dedicada
    cartao(slide, cx, base, cw, ch, fundo_cor=NAVY, borda=NAVY)
    caixa(slide, cx + 16, base + 24, cw - 32, 15, ENTERPRISE_LABEL, ARCHIVO, 10.5, ON_NAVY_MUTED, negrito=True, quebra=False)
    caixa(slide, cx + 16, base + 41, cw - 32, 12, "colaboradores", ARCHIVO, 9, ON_NAVY_MUTED, quebra=False)
    caixa(slide, cx + 16, base + 66, cw - 32, 42, "Proposta dedicada", BESLEY, 15, ON_NAVY, negrito=True, leading=19)
    linha(slide, cx + 16, base + 126, cx + cw - 16, base + 126, NAVY_LINE, 1)
    caixa(slide, cx + 16, base + 136, cw - 32, 13, "fale conosco", ARCHIVO, 9.5, AMBER, negrito=True, quebra=False)

    # ofertas
    ofertas = [
        f"Anual: pague {ANNUAL_MONTHS_CHARGED} meses, use 12 — 2 meses grátis",
        f"{TRIAL_LINE} — teste antes de pagar",
    ]
    ow = (PAGE_W - 2 * MX - 20) / 2
    ox = MX
    for texto in ofertas:
        ret(slide, ox, 384, ow, 46, PAPER, borda=MIST_LINE, raio=9)
        ret(slide, ox + 20, 405, 14, 3.2, AMBER)
        caixa(slide, ox + 44, 399, ow - 60, 16, texto, ARCHIVO, 12, INK, negrito=True, quebra=False)
        ox += ow + 20
    rodape(slide, 8, escuro=False)


def s9_cta(prs):
    slide = novo_slide(prs, escuro=True)
    feixe(slide, 108, 98, meia_altura=110, camadas=((1.0, 0.04), (0.62, 0.08), (0.33, 0.13)))

    caixa(slide, MX, 166, 820, 56, "Ative o canal da sua", BESLEY, 42, ON_NAVY, negrito=True, quebra=False)
    caixa(slide, MX, 220, 820, 56, "empresa hoje.", BESLEY, 42, ON_NAVY, negrito=True, quebra=False)
    caixa(
        slide, MX, 290, 700, 22,
        "No ar em minutos, com 30 dias grátis — sem cartão, sem projeto de implantação.",
        ARCHIVO, 13.5, ON_NAVY_MUTED,
    )

    circ(slide, MX + 3.2, 362, 3.2, AMBER)
    caixa(slide, MX + 16, 350, 560, 26, SITE, ARCHIVO, 19, AMBER, negrito=True, quebra=False)
    caixa(slide, MX + 16, 386, 560, 18, CONTACT_EMAIL, ARCHIVO, 13, ON_NAVY, quebra=False)
    caixa(slide, MX + 16, 412, 560, 18, TRIAL_LINE, ARCHIVO, 13, ON_NAVY_MUTED, quebra=False)

    rodape(slide, 9, escuro=True)


def main():
    conferir_plans_ts()
    destino = Path(sys.argv[1]) if len(sys.argv) > 1 else (
        Path.home() / "Desktop" / "apresentacao-outbound-farolseguro.pptx"
    )
    prs = Presentation()
    prs.slide_width = Pt(PAGE_W)
    prs.slide_height = Pt(PAGE_H)
    core = prs.core_properties
    core.title = "FarolSeguro — apresentação"
    core.author = "FarolSeguro"
    core.subject = "Canal de denúncias que sua empresa ativa em minutos"
    for slide_fn in (
        s1_capa, s2_gancho, s3_custo, s4_como_funciona,
        s5_anonimato, s6_conflito, s7_ganhos, s8_planos, s9_cta,
    ):
        slide_fn(prs)
    prs.save(str(destino))
    print(f"OK: {destino} ({destino.stat().st_size // 1024} KB, {len(prs.slides)} slides)")


if __name__ == "__main__":
    main()
