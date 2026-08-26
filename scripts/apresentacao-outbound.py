#!/usr/bin/env python3
"""Gera a apresentação de OUTBOUND do FarolSeguro (PDF, A4 paisagem).

Deck de apoio de conversa para leads que ainda não conhecem o produto:
pouco texto por slide, progressão problema → solução → prova → preço → CTA.

Uso:
    python scripts/apresentacao-outbound.py [saida.pdf]
    (padrão: ~/Desktop/apresentacao-outbound-farolseguro.pdf)

Dependências (venv): reportlab; opcionalmente fonttools + brotli para embutir
Besley/Archivo a partir dos woff2 do build do Next (.next/static/media).
Sem eles (ou sem build), cai em Helvetica.
"""

from __future__ import annotations

import re
import sys
import tempfile
from pathlib import Path

from reportlab.lib.colors import Color, HexColor
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas as pdfcanvas

ROOT = Path(__file__).resolve().parents[1]

# ─────────────────────────────────────────────────────────────────────────────
# PREÇOS E OFERTAS — bloco único.
# FONTE ÚNICA DA VERDADE: src/lib/billing/plans.ts (PRICE_TIERS, ANNUAL_MONTHS_CHARGED,
# ENTERPRISE_HEADCOUNT) e src/lib/billing/assinatura.ts (TRIAL_DIAS_TOTAIS).
# Se mudar lá, atualize aqui e regenere o PDF. O script confere as duas fontes
# em tempo de execução e ABORTA se algo faltar ou divergir.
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
            "Sem a fonte única de preços o guarda não confere nada — não gero o PDF."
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
        print("AVISO: não consegui ler PRICE_TIERS de plans.ts; conferir à mão.", file=sys.stderr)
        return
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
            "Sem a fonte única do trial o guarda não confere os dias — não gero o PDF."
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
# Identidade: navy profundo + âmbar (único acento) + névoa clara.
# ─────────────────────────────────────────────────────────────────────────────
NAVY = HexColor("#0a1b2c")
NAVY_PANEL = HexColor("#112a40")
NAVY_LINE = HexColor("#1e3a53")
AMBER = HexColor("#f6a821")
AMBER_DEEP = HexColor("#8a5a00")  # âmbar escurecido p/ texto pequeno em fundo claro
MIST = HexColor("#eef2f5")
PAPER = HexColor("#ffffff")
INK = HexColor("#0a1b2c")
INK_MUTED = HexColor("#46586a")
MIST_LINE = HexColor("#d3dce3")
ON_NAVY = HexColor("#f2f6f9")
ON_NAVY_MUTED = HexColor("#9db1c2")

PAGE_W, PAGE_H = landscape(A4)  # 842 x 595 pt
MX = 64  # margem horizontal


# ─────────────────────────────────────────────────────────────────────────────
# Fontes: Besley (display) + Archivo (texto), embutidas a partir dos woff2
# que o next/font deixa em .next/static/media. Fallback: Helvetica.
# ─────────────────────────────────────────────────────────────────────────────
ACCENT_PROBE = "ãáàâçéêíóôõúüÃÁÀÂÇÉÊÍÓÔÕÚ—·“”R$0123456789"

FALLBACK_FONTS = {
    "disp_black": "Helvetica-Bold",
    "disp_bold": "Helvetica-Bold",
    "disp_reg": "Helvetica",
    "disp_it": "Helvetica-Oblique",
    "body": "Helvetica",
    "body_semi": "Helvetica-Bold",
    "body_bold": "Helvetica-Bold",
}


def registrar_fontes() -> dict[str, str]:
    try:
        from fontTools.ttLib import TTFont as FTFont
        from fontTools.varLib import instancer

        media = ROOT / ".next" / "static" / "media"
        fontes: dict[tuple[str, bool], Path] = {}
        for p in sorted(media.glob("*.woff2")):
            f = FTFont(str(p))
            nome = f["name"].getDebugName(4) or f["name"].getDebugName(1) or ""
            familia = next((x for x in ("Besley", "Archivo") if x in nome), None)
            if familia is None or "fvar" not in f:
                continue
            cmap = f.getBestCmap()
            if any(ord(ch) not in cmap for ch in ACCENT_PROBE):
                continue  # subset sem acentos pt-BR não serve
            fontes[(familia, "Italic" in nome)] = p

        specs = [  # nome no PDF, família, itálico, peso instanciado
            ("Besley-Black", "Besley", False, 800),
            ("Besley-Bold", "Besley", False, 700),
            ("Besley-Regular", "Besley", False, 400),
            ("Besley-MedItalic", "Besley", True, 500),
            ("Archivo-Regular", "Archivo", False, 400),
            ("Archivo-SemiBold", "Archivo", False, 600),
            ("Archivo-Bold", "Archivo", False, 700),
        ]
        tmp = Path(tempfile.mkdtemp(prefix="farol-fontes-"))
        for reg, familia, italico, peso in specs:
            f = FTFont(str(fontes[(familia, italico)]))
            instancer.instantiateVariableFont(f, {"wght": peso}, inplace=True)
            # Nome interno ÚNICO por instância: os woff2 do next/font compartilham
            # o mesmo nome de família e o reportlab colide os subsets embutidos
            # (métricas erradas no PDF) quando dois pesos têm o mesmo nome.
            name = f["name"]
            for nid in (1, 3, 4, 6, 16, 17):
                name.setName(reg, nid, 3, 1, 0x409)
            f.flavor = None  # woff2 → ttf
            destino = tmp / f"{reg}.ttf"
            f.save(str(destino))
            pdfmetrics.registerFont(TTFont(reg, str(destino)))
        return {
            "disp_black": "Besley-Black",
            "disp_bold": "Besley-Bold",
            "disp_reg": "Besley-Regular",
            "disp_it": "Besley-MedItalic",
            "body": "Archivo-Regular",
            "body_semi": "Archivo-SemiBold",
            "body_bold": "Archivo-Bold",
        }
    except Exception as e:  # sem fonttools/brotli ou sem build do Next
        print(f"AVISO: usando Helvetica (fontes da marca indisponíveis: {e})", file=sys.stderr)
        return dict(FALLBACK_FONTS)


F = registrar_fontes()


# ─────────────────────────────────────────────────────────────────────────────
# Helpers de desenho
# ─────────────────────────────────────────────────────────────────────────────
def wrap(texto: str, fonte: str, tam: float, larg: float) -> list[str]:
    linhas, atual = [], ""
    for palavra in texto.split():
        tent = f"{atual} {palavra}".strip()
        if stringWidth(tent, fonte, tam) <= larg:
            atual = tent
        else:
            if atual:
                linhas.append(atual)
            atual = palavra
    if atual:
        linhas.append(atual)
    return linhas


def par(c, x, y, texto, fonte, tam, cor, larg, leading=None, align="left"):
    """Desenha um parágrafo com quebra; devolve o y da linha seguinte."""
    leading = leading or tam * 1.42
    c.setFont(fonte, tam)
    c.setFillColor(cor)
    for linha in wrap(texto, fonte, tam, larg):
        if align == "center":
            c.drawCentredString(x, y, linha)
        else:
            c.drawString(x, y, linha)
        y -= leading
    return y


def eyebrow(c, x, y, texto, on_dark=False):
    c.setFillColor(AMBER)
    c.rect(x, y + 2.4, 16, 3.4, stroke=0, fill=1)
    # saveState: o charSpace (Tc) é estado gráfico da página e vazaria para
    # todo o texto desenhado depois — o q/Q isola o tracking do eyebrow.
    c.saveState()
    t = c.beginText(x + 26, y)
    t.setFont(F["body_semi"], 10)
    t.setCharSpace(2.4)
    t.setFillColor(ON_NAVY_MUTED if on_dark else INK_MUTED)
    t.textOut(texto.upper())
    c.drawText(t)
    c.restoreState()


def fundo(c, escuro: bool):
    c.setFillColor(NAVY if escuro else MIST)
    c.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)


def rodape(c, n: int, escuro: bool):
    c.setFont(F["body"], 8.5)
    c.setFillColor(ON_NAVY_MUTED if escuro else INK_MUTED)
    c.drawString(MX, 24, f"FarolSeguro · {SITE} · página {n}")


def feixe(c, x, y, meia_altura=140, camadas=((1.0, 0.05), (0.66, 0.09), (0.36, 0.15))):
    """Cone de luz do farol: sai do ponto (x, y) e abre até a borda direita."""
    c.saveState()
    for fator, alfa in camadas:
        h = meia_altura * fator
        c.setFillColor(Color(0.965, 0.659, 0.129, alpha=alfa))
        p = c.beginPath()
        p.moveTo(x, y)
        p.lineTo(PAGE_W, y + h)
        p.lineTo(PAGE_W, y - h)
        p.close()
        c.drawPath(p, stroke=0, fill=1)
    # lanterna: ponto âmbar com halo
    for raio, alfa in ((16, 0.18), (10, 0.45), (5.2, 1.0)):
        c.setFillColor(Color(0.965, 0.659, 0.129, alpha=alfa))
        c.circle(x, y, raio, stroke=0, fill=1)
    c.restoreState()


def cartao(c, x, y, w, h, fundo_cor=PAPER, borda=MIST_LINE, topo_ambar=False, raio=10):
    c.setFillColor(fundo_cor)
    c.setStrokeColor(borda)
    c.setLineWidth(1)
    c.roundRect(x, y, w, h, raio, stroke=1, fill=1)
    if topo_ambar:
        c.setFillColor(AMBER)
        c.roundRect(x + 18, y + h - 5, 34, 3.4, 1.7, stroke=0, fill=1)


# ─────────────────────────────────────────────────────────────────────────────
# Slides
# ─────────────────────────────────────────────────────────────────────────────
def s1_capa(c):
    fundo(c, escuro=True)
    feixe(c, 118, 455, meia_altura=150)

    eyebrow(c, MX, 312, "Canal de denúncias para empresas", on_dark=True)
    c.setFont(F["disp_black"], 62)
    c.setFillColor(ON_NAVY)
    c.drawString(MX, 244, "FarolSeguro")

    y = 196
    y = par(
        c, MX, y,
        "Canal de denúncias que sua empresa ativa em minutos —",
        F["disp_reg"], 19, ON_NAVY, 660, leading=28,
    )
    c.setFont(F["disp_it"], 19)
    c.setFillColor(AMBER)
    c.drawString(MX, y, "com anonimato que dá para provar.")

    c.setFillColor(AMBER)
    c.circle(MX + 3.2, 78 + 3.4, 3.2, stroke=0, fill=1)
    c.setFont(F["body_semi"], 12)
    c.setFillColor(ON_NAVY)
    c.drawString(MX + 14, 78, f"{SITE}   ·   {TRIAL_LINE}")
    c.showPage()


def s2_gancho(c):
    fundo(c, escuro=False)
    eyebrow(c, MX, 520, "Por que agora")
    c.setFont(F["disp_black"], 34)
    c.setFillColor(INK)
    c.drawString(MX, 478, "A fiscalização já pede.")
    par(
        c, MX, 452,
        "Duas normas já obrigam — e o canal é a prova documental de que a empresa escuta.",
        F["body"], 12.5, INK_MUTED, 700,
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
    cw, ch, gap = 347, 218, 20
    cx = MX
    for tag, titulo, corpo, pe in cards:
        cartao(c, cx, 176, cw, ch, topo_ambar=True)
        c.setFont(F["body_semi"], 10.5)
        c.setFillColor(AMBER_DEEP)
        c.drawString(cx + 24, 176 + ch - 40, tag.upper())
        c.setFont(F["disp_bold"], 18)
        c.setFillColor(INK)
        c.drawString(cx + 24, 176 + ch - 68, titulo)
        y = par(c, cx + 24, 176 + ch - 94, corpo, F["body"], 11.5, INK_MUTED, cw - 48)
        c.setStrokeColor(MIST_LINE)
        c.setLineWidth(1)
        c.line(cx + 24, 176 + 46, cx + cw - 24, 176 + 46)
        par(c, cx + 24, 176 + 28, pe, F["body_semi"], 11, INK, cw - 48)
        cx += cw + gap

    c.setFillColor(NAVY)
    c.roundRect(MX, 92, PAGE_W - 2 * MX, 54, 10, stroke=0, fill=1)
    c.setFillColor(AMBER)
    c.rect(MX + 24, 92 + 25, 16, 3.4, stroke=0, fill=1)
    c.setFont(F["body_semi"], 12.5)
    c.setFillColor(ON_NAVY)
    c.drawString(
        MX + 52, 92 + 22,
        "Um único canal cobre as duas frentes — e gera o relatório que a fiscalização pede.",
    )
    rodape(c, 2, escuro=False)
    c.showPage()


def s3_custo(c):
    fundo(c, escuro=True)
    eyebrow(c, MX, 520, "O custo de não ter", on_dark=True)
    c.setFont(F["disp_black"], 34)
    c.setFillColor(ON_NAVY)
    c.drawString(MX, 478, "Quem não ouve dentro, descobre fora.")
    par(
        c, MX, 452,
        "Sem canal interno, o relato não desaparece — ele só muda de endereço.",
        F["body"], 12.5, ON_NAVY_MUTED, 700,
    )

    painéis = [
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
    cw, ch, gap = 226, 176, 18
    cx = MX
    for titulo, corpo in painéis:
        cartao(c, cx, 200, cw, ch, fundo_cor=NAVY_PANEL, borda=NAVY_LINE)
        c.setFillColor(AMBER)
        c.rect(cx, 200 + 14, 3.4, ch - 28, stroke=0, fill=1)
        c.setFont(F["disp_bold"], 16)
        c.setFillColor(ON_NAVY)
        for i, linha in enumerate(wrap(titulo, F["disp_bold"], 16, cw - 44)):
            c.drawString(cx + 22, 200 + ch - 40 - i * 20, linha)
        par(c, cx + 22, 200 + ch - 78, corpo, F["body"], 11.5, ON_NAVY_MUTED, cw - 44)
        cx += cw + gap

    c.setFont(F["disp_it"], 17)
    c.setFillColor(AMBER)
    c.drawString(MX, 138, "O canal interno é a chance de ouvir primeiro — e de provar que ouviu.")
    rodape(c, 3, escuro=True)
    c.showPage()


def s4_como_funciona(c):
    fundo(c, escuro=False)
    eyebrow(c, MX, 520, "A solução")
    c.setFont(F["disp_black"], 34)
    c.setFillColor(INK)
    c.drawString(MX, 478, "No ar em minutos. Assim funciona.")

    passos = [
        ("Ative e divulgue", "QR code e cartaz prontos no painel."),
        ("Relato anônimo", "Sem login, em menos de 2 minutos."),
        ("Protocolo na hora", "Protocolo + senha, exibidos uma única vez."),
        ("Triagem automática", "Categoria, prioridade e conflito de interesses."),
        ("Apuração e retorno", "Chat pelo protocolo, com trilha de auditoria."),
    ]
    cw, ch, gap = 130, 180, 16
    base = 218
    # linha que conecta os passos, atrás dos círculos
    c.setStrokeColor(MIST_LINE)
    c.setLineWidth(1.6)
    c.line(MX + cw / 2, base + ch + 16, MX + 4 * (cw + gap) + cw / 2, base + ch + 16)
    cx = MX
    for i, (titulo, corpo) in enumerate(passos, start=1):
        c.setFillColor(NAVY)
        c.circle(cx + cw / 2, base + ch + 16, 15, stroke=0, fill=1)
        c.setFont(F["body_bold"], 12)
        c.setFillColor(AMBER)
        c.drawCentredString(cx + cw / 2, base + ch + 16 - 4.2, f"{i:02d}")

        cartao(c, cx, base, cw, ch)
        yy = base + ch - 34
        c.setFont(F["disp_bold"], 13.5)
        c.setFillColor(INK)
        for linha in wrap(titulo, F["disp_bold"], 13.5, cw - 28):
            c.drawString(cx + 14, yy, linha)
            yy -= 17
        par(c, cx + 14, yy - 8, corpo, F["body"], 10.5, INK_MUTED, cw - 28, leading=14.5)
        cx += cw + gap

    par(
        c, PAGE_W / 2, 156,
        "Sem projeto de implantação. Sem integração obrigatória. Sem equipe de TI.",
        F["body_semi"], 12.5, INK, 700, align="center",
    )
    rodape(c, 4, escuro=False)
    c.showPage()


def s5_anonimato(c):
    fundo(c, escuro=True)
    eyebrow(c, MX, 528, "Por que o funcionário confia", on_dark=True)
    c.setFont(F["disp_black"], 30)
    c.setFillColor(ON_NAVY)
    c.drawString(MX, 490, "Anonimato que não é promessa.")
    c.setFont(F["disp_it"], 30)
    c.setFillColor(AMBER)
    c.drawString(MX, 454, "É arquitetura.")

    fatos = [
        ("Sem IP", "Nenhum registro de IP, navegador ou localização."),
        ("Sem cadastro", "Acesso ao caso só por protocolo + senha."),
        ("Criptografia", "Relatos cifrados com AES-256-GCM."),
        ("Zero rastreadores", "Nenhum script de marketing ou analytics na página do relato."),
        ("IA 100% local", "Triagem roda em rede isolada, dentro do servidor."),
        ("Backup cifrado", "Até as cópias de segurança são criptografadas."),
    ]
    cw, ch, gapx, gapy = 227, 96, 16, 14
    for i, (titulo, corpo) in enumerate(fatos):
        col, lin = i % 3, i // 3
        x = MX + col * (cw + gapx)
        y = 318 - lin * (ch + gapy)
        cartao(c, x, y, cw, ch, fundo_cor=NAVY_PANEL, borda=NAVY_LINE, raio=8)
        c.setFillColor(AMBER)
        c.circle(x + 21, y + ch - 24, 3.0, stroke=0, fill=1)
        c.setFont(F["body_semi"], 12.5)
        c.setFillColor(ON_NAVY)
        c.drawString(x + 32, y + ch - 28.5, titulo)
        par(c, x + 32, y + ch - 50, corpo, F["body"], 10.5, ON_NAVY_MUTED, cw - 48, leading=14.5)

    par(
        c, MX, 138,
        "Outras plataformas enviam seus dados para IA na nuvem. A nossa roda dentro do servidor.",
        F["disp_it"], 16.5, AMBER, PAGE_W - 2 * MX, leading=23,
    )
    rodape(c, 5, escuro=True)
    c.showPage()


def s6_conflito(c):
    fundo(c, escuro=False)
    eyebrow(c, MX, 520, "O diferencial")
    c.setFont(F["disp_it"], 27)
    c.setFillColor(INK)
    c.drawString(MX, 478, "“E se a denúncia cair na mão do denunciado?”")
    c.setFont(F["disp_black"], 27)
    c.drawString(MX, 438, "Aqui, não cai.")
    c.setFillColor(AMBER)
    c.rect(MX + 2, 428, 176, 4, stroke=0, fill=1)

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
    y = 384
    for titulo, corpo in itens:
        c.setFillColor(AMBER)
        c.circle(MX + 5, y + 4, 4.4, stroke=0, fill=1)
        c.setFont(F["body_semi"], 13.5)
        c.setFillColor(INK)
        c.drawString(MX + 22, y, titulo)
        y = par(c, MX + 22, y - 20, corpo, F["body"], 11.5, INK_MUTED, 400)
        y -= 16

    # visual: cartão de caso com o chip de triagem (como no painel real)
    vx, vy, vw, vh = 530, 178, 248, 226
    cartao(c, vx, vy, vw, vh)
    c.setFillColor(MIST)
    c.roundRect(vx + 18, vy + vh - 52, vw - 36, 30, 6, stroke=0, fill=1)
    c.setFont(F["body_semi"], 11)
    c.setFillColor(INK)
    c.drawString(vx + 30, vy + vh - 42, "Caso M4C5-KLJ5 · Em análise")
    for i, (nome, ok) in enumerate([("Avaliadora Ana", True), ("Avaliador Carlos", False), ("Avaliadora Júlia", True)]):
        yy = vy + vh - 88 - i * 34
        c.setFillColor(PAPER)
        c.setStrokeColor(MIST_LINE)
        c.roundRect(vx + 18, yy - 10, vw - 36, 28, 6, stroke=1, fill=1)
        c.setFont(F["body"], 10.5)
        c.setFillColor(INK if ok else INK_MUTED)
        c.drawString(vx + 30, yy - 1, nome)
        c.setFont(F["body_semi"], 9.5)
        if ok:
            c.setFillColor(HexColor("#1c7a4b"))
            c.drawRightString(vx + vw - 30, yy - 1, "vê o caso")
        else:
            c.setFillColor(HexColor("#b3261e"))
            c.drawRightString(vx + vw - 30, yy - 1, "bloqueado")
    c.setFillColor(NAVY)
    c.roundRect(vx + 18, vy + 14, vw - 36, 30, 6, stroke=0, fill=1)
    c.setFont(F["body_semi"], 9)
    c.setFillColor(AMBER)
    c.drawString(vx + 28, vy + 24.5, "Triagem de conflito ativa · 1 impedido")
    c.setFont(F["body"], 8.5)
    c.setFillColor(INK_MUTED)
    c.drawString(vx + 18, vy - 14, "Personagens ilustrativos.")

    rodape(c, 6, escuro=False)
    c.showPage()


def s7_ganhos(c):
    fundo(c, escuro=False)
    eyebrow(c, MX, 520, "Além da conformidade")
    c.setFont(F["disp_black"], 34)
    c.setFillColor(INK)
    c.drawString(MX, 478, "O que a sua empresa ganha")

    ganhos = [
        ("Conformidade demonstrável", "Relatório de conformidade e trilha de auditoria prontos para o fiscal."),
        ("Problemas chegam antes", "O relato chega a você antes de virar processo — ou post."),
        ("Custo previsível", "Preço público por faixa, tudo incluído. Sem surpresa no contrato."),
        ("Zero carga de TI", "Self-service: sem projeto, sem servidor, sem integração obrigatória."),
    ]
    cw, ch, gapx, gapy = 347, 138, 20, 18
    for i, (titulo, corpo) in enumerate(ganhos):
        col, lin = i % 2, i // 2
        x = MX + col * (cw + gapx)
        y = 300 - lin * (ch + gapy)
        cartao(c, x, y, cw, ch, topo_ambar=True)
        c.setFont(F["disp_bold"], 17)
        c.setFillColor(INK)
        c.drawString(x + 24, y + ch - 44, titulo)
        par(c, x + 24, y + ch - 70, corpo, F["body"], 11.5, INK_MUTED, cw - 48)

    rodape(c, 7, escuro=False)
    c.showPage()


def s8_planos(c):
    fundo(c, escuro=False)
    eyebrow(c, MX, 528, "Planos")
    c.setFont(F["disp_black"], 32)
    c.setFillColor(INK)
    c.drawString(MX, 488, "Preço público, tudo incluído.")
    par(
        c, MX, 462,
        "Por faixa de colaboradores, cobrado por CNPJ. Todas as categorias, anonimato, chat, auditoria e relatório — em todos os planos.",
        F["body"], 12, INK_MUTED, 700,
    )

    cw, ch, gap = 130, 172, 16
    base = 246
    cx = MX
    for label, mensal in PRICE_TIERS:
        cartao(c, cx, base, cw, ch, topo_ambar=True)
        c.setFont(F["body_semi"], 10.5)
        c.setFillColor(INK_MUTED)
        c.drawString(cx + 16, base + ch - 34, label)
        c.setFont(F["body"], 9)
        c.drawString(cx + 16, base + ch - 47, "colaboradores")
        c.setFont(F["disp_black"], 26)
        c.setFillColor(INK)
        c.drawString(cx + 16, base + ch - 86, f"R$ {mensal}")
        c.setFont(F["body"], 10)
        c.setFillColor(INK_MUTED)
        c.drawString(cx + 16, base + ch - 100, "/mês")
        c.setStrokeColor(MIST_LINE)
        c.line(cx + 16, base + 42, cx + cw - 16, base + 42)
        c.setFont(F["body_semi"], 9.5)
        c.setFillColor(AMBER_DEEP)
        c.drawString(cx + 16, base + 26, "tudo incluído")
        cx += cw + gap

    # 2000+: proposta dedicada
    cartao(c, cx, base, cw, ch, fundo_cor=NAVY, borda=NAVY)
    c.setFont(F["body_semi"], 10.5)
    c.setFillColor(ON_NAVY_MUTED)
    c.drawString(cx + 16, base + ch - 34, ENTERPRISE_LABEL)
    c.setFont(F["body"], 9)
    c.drawString(cx + 16, base + ch - 47, "colaboradores")
    c.setFont(F["disp_bold"], 15)
    c.setFillColor(ON_NAVY)
    c.drawString(cx + 16, base + ch - 80, "Proposta")
    c.drawString(cx + 16, base + ch - 98, "dedicada")
    c.setStrokeColor(NAVY_LINE)
    c.line(cx + 16, base + 42, cx + cw - 16, base + 42)
    c.setFont(F["body_semi"], 9.5)
    c.setFillColor(AMBER)
    c.drawString(cx + 16, base + 26, "fale conosco")

    # ofertas
    ofertas = [
        f"Anual: pague {ANNUAL_MONTHS_CHARGED} meses, use 12 — 2 meses grátis",
        f"{TRIAL_LINE} — teste antes de pagar",
    ]
    ow = (PAGE_W - 2 * MX - 20) / 2
    ox = MX
    for texto in ofertas:
        c.setFillColor(PAPER)
        c.setStrokeColor(MIST_LINE)
        c.roundRect(ox, 140, ow, 44, 9, stroke=1, fill=1)
        c.setFillColor(AMBER)
        c.rect(ox + 20, 140 + 20.5, 14, 3.2, stroke=0, fill=1)
        c.setFont(F["body_semi"], 12)
        c.setFillColor(INK)
        c.drawString(ox + 44, 140 + 17, texto)
        ox += ow + 20
    rodape(c, 8, escuro=False)
    c.showPage()


def s9_cta(c):
    fundo(c, escuro=True)
    feixe(c, 96, 486, meia_altura=110, camadas=((1.0, 0.04), (0.62, 0.08), (0.33, 0.13)))

    c.setFont(F["disp_black"], 42)
    c.setFillColor(ON_NAVY)
    c.drawString(MX, 356, "Ative o canal da sua")
    c.drawString(MX, 306, "empresa hoje.")
    par(
        c, MX, 262,
        "No ar em minutos, com 30 dias grátis — sem cartão, sem projeto de implantação.",
        F["body"], 13.5, ON_NAVY_MUTED, 620,
    )

    c.setFillColor(AMBER)
    c.circle(MX + 3.2, 178 + 4.6, 3.2, stroke=0, fill=1)
    c.setFont(F["body_semi"], 19)
    c.setFillColor(AMBER)
    c.drawString(MX + 16, 178, SITE)
    c.setFont(F["body"], 13)
    c.setFillColor(ON_NAVY)
    c.drawString(MX + 16, 150, CONTACT_EMAIL)
    c.setFont(F["body"], 13)
    c.setFillColor(ON_NAVY_MUTED)
    c.drawString(MX + 16, 124, TRIAL_LINE)

    rodape(c, 9, escuro=True)
    c.showPage()


def main():
    conferir_plans_ts()
    destino = Path(sys.argv[1]) if len(sys.argv) > 1 else (
        Path.home() / "Desktop" / "apresentacao-outbound-farolseguro.pdf"
    )
    c = pdfcanvas.Canvas(str(destino), pagesize=landscape(A4))
    c.setTitle("FarolSeguro — apresentação")
    c.setAuthor("FarolSeguro")
    c.setSubject("Canal de denúncias que sua empresa ativa em minutos")
    for slide in (
        s1_capa, s2_gancho, s3_custo, s4_como_funciona,
        s5_anonimato, s6_conflito, s7_ganhos, s8_planos, s9_cta,
    ):
        slide(c)
    c.save()
    print(f"OK: {destino} ({len(destino.read_bytes()) // 1024} KB, 9 slides)")


if __name__ == "__main__":
    main()
