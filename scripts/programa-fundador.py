#!/usr/bin/env python3
"""Gera o convite do PROGRAMA FUNDADOR do FarolSeguro (PDF, A4 retrato).

Documento de entrega às 5-8 primeiras empresas: o que elas recebem, o que
pedimos em troca e o que é justo saberem antes de entrar. O raciocínio por trás
das condições está em docs/trafego/programa-fundador.md.

Uso:
    python scripts/programa-fundador.py [saida.pdf]
    (padrão: ~/Desktop/programa-fundador-farolseguro.pdf)

Dependências (venv): reportlab; opcionalmente fonttools + brotli para embutir
Besley/Archivo a partir dos woff2 do build do Next (.next/static/media).
Sem eles (ou sem build), cai em Helvetica.

Restrições de copy: segue docs/trafego/copy-sem-parecer-juridico.md — nenhum
valor de multa, nenhum caso de tribunal, nada de Lei 12.846/2013 fora do
contexto de administração pública, nenhuma conclusão sobre a situação legal de
quem lê.
"""

from __future__ import annotations

import re
import sys
import tempfile
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas as pdfcanvas

ROOT = Path(__file__).resolve().parents[1]

# ─────────────────────────────────────────────────────────────────────────────
# CONDIÇÕES DO PROGRAMA — bloco único.
# O preço de fundador é o STARTING_MONTHLY_PRICE de src/lib/plans.ts aplicado a
# QUALQUER faixa; o script confere plans.ts em execução e ABORTA se divergir.
# ─────────────────────────────────────────────────────────────────────────────
PRECO_FUNDADOR = 49          # = PRICE_TIERS[0].monthly
CARENCIA_DIAS = 90           # período grátis do programa (o trial padrão é 30)
VAGAS = "5 a 8"
PORTE_ALVO = "20 a 100 colaboradores"


def ler_plans_ts() -> list[tuple[str, int]]:
    """Devolve as faixas de src/lib/plans.ts e aborta se o preço-âncora mudou."""
    plans = ROOT / "src" / "lib" / "plans.ts"
    if not plans.exists():
        sys.exit(f"ERRO: {plans} não encontrado — não dá para conferir os preços.")
    tiers = [
        (label, int(monthly))
        for _upto, label, monthly in re.findall(
            r'\{\s*upTo:\s*(\d+),\s*label:\s*"([^"]+)",\s*monthly:\s*(\d+)\s*\}',
            plans.read_text(encoding="utf-8"),
        )
    ]
    if not tiers:
        sys.exit("ERRO: não consegui ler PRICE_TIERS de src/lib/plans.ts.")
    if tiers[0][1] != PRECO_FUNDADOR:
        sys.exit(
            "ERRO: o preço de fundador não bate com a faixa de entrada de plans.ts.\n"
            f"  plans.ts: R$ {tiers[0][1]}   script: R$ {PRECO_FUNDADOR}\n"
            "Atualize PRECO_FUNDADOR no topo do script e rode de novo."
        )
    return tiers


def ler_brand_ts() -> dict[str, str]:
    """Identidade legal e contatos — fonte única em src/lib/brand.ts."""
    src = (ROOT / "src" / "lib" / "brand.ts").read_text(encoding="utf-8")
    campos = {}
    for chave in ("name", "domain", "contactEmail", "legalName", "legalCnpj"):
        m = re.search(rf'{chave}:\s*"([^"]+)"', src)
        if not m:
            sys.exit(f"ERRO: campo '{chave}' não encontrado em src/lib/brand.ts.")
        campos[chave] = m.group(1)
    if campos["legalCnpj"].startswith("["):
        sys.exit("ERRO: brand.ts ainda tem placeholder no CNPJ — não gere o PDF.")
    return campos


# ─────────────────────────────────────────────────────────────────────────────
# Identidade: navy profundo + âmbar (único acento) + névoa clara.
# Mesma paleta de scripts/apresentacao-outbound.py.
# ─────────────────────────────────────────────────────────────────────────────
NAVY = HexColor("#0a1b2c")
AMBER = HexColor("#f6a821")
AMBER_DEEP = HexColor("#8a5a00")
MIST = HexColor("#eef2f5")
PAPER = HexColor("#ffffff")
INK = HexColor("#0a1b2c")
INK_MUTED = HexColor("#46586a")
MIST_LINE = HexColor("#d3dce3")
ON_NAVY = HexColor("#f2f6f9")
ON_NAVY_MUTED = HexColor("#9db1c2")

PAGE_W, PAGE_H = A4  # 595 x 842 pt
MX = 56              # margem horizontal
COL = PAGE_W - 2 * MX

ACCENT_PROBE = "ãáàâçéêíóôõúüÃÁÀÂÇÉÊÍÓÔÕÚ—·“”R$0123456789"

FALLBACK_FONTS = {
    "disp_black": "Helvetica-Bold",
    "disp_bold": "Helvetica-Bold",
    "disp_reg": "Helvetica",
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
            if any(ord(ch) not in f.getBestCmap() for ch in ACCENT_PROBE):
                continue  # subset sem acentos pt-BR não serve
            fontes[(familia, "Italic" in nome)] = p

        specs = [  # nome no PDF, família, itálico, peso instanciado
            ("PF-Besley-Black", "Besley", False, 800),
            ("PF-Besley-Bold", "Besley", False, 700),
            ("PF-Besley-Regular", "Besley", False, 400),
            ("PF-Archivo-Regular", "Archivo", False, 400),
            ("PF-Archivo-SemiBold", "Archivo", False, 600),
            ("PF-Archivo-Bold", "Archivo", False, 700),
        ]
        tmp = Path(tempfile.mkdtemp(prefix="farol-fundador-"))
        for reg, familia, italico, peso in specs:
            f = FTFont(str(fontes[(familia, italico)]))
            instancer.instantiateVariableFont(f, {"wght": peso}, inplace=True)
            # Nome interno ÚNICO por instância: os woff2 do next/font compartilham
            # o mesmo nome de família e o reportlab colide os subsets embutidos.
            for nid in (1, 3, 4, 6, 16, 17):
                f["name"].setName(reg, nid, 3, 1, 0x409)
            f.flavor = None  # woff2 → ttf
            destino = tmp / f"{reg}.ttf"
            f.save(str(destino))
            pdfmetrics.registerFont(TTFont(reg, str(destino)))
        return {
            "disp_black": "PF-Besley-Black",
            "disp_bold": "PF-Besley-Bold",
            "disp_reg": "PF-Besley-Regular",
            "body": "PF-Archivo-Regular",
            "body_semi": "PF-Archivo-SemiBold",
            "body_bold": "PF-Archivo-Bold",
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


def par(c, x, y, texto, fonte, tam, cor, larg, leading=None):
    """Desenha um parágrafo com quebra; devolve o y da linha seguinte."""
    leading = leading or tam * 1.5
    c.setFont(fonte, tam)
    c.setFillColor(cor)
    for linha in wrap(texto, fonte, tam, larg):
        c.drawString(x, y, linha)
        y -= leading
    return y


def altura_par(texto, fonte, tam, larg, leading=None) -> float:
    leading = leading or tam * 1.5
    return len(wrap(texto, fonte, tam, larg)) * leading


def eyebrow(c, x, y, texto, on_dark=False):
    c.setFillColor(AMBER)
    c.rect(x, y + 2.4, 15, 3.2, stroke=0, fill=1)
    # saveState: o charSpace (Tc) é estado gráfico da página e vazaria para todo
    # o texto desenhado depois — o q/Q isola o tracking do eyebrow.
    c.saveState()
    t = c.beginText(x + 24, y)
    t.setFont(F["body_semi"], 8.5)
    t.setCharSpace(2.2)
    t.setFillColor(ON_NAVY_MUTED if on_dark else INK_MUTED)
    t.textOut(texto.upper())
    c.drawText(t)
    c.restoreState()


def cartao(c, x, y, w, h, fundo=PAPER, borda=MIST_LINE, topo_ambar=False, raio=9):
    c.setFillColor(fundo)
    c.setStrokeColor(borda)
    c.setLineWidth(0.8)
    c.roundRect(x, y, w, h, raio, stroke=1, fill=1)
    if topo_ambar:
        c.setFillColor(AMBER)
        c.rect(x + raio, y + h - 3, w - 2 * raio, 3, stroke=0, fill=1)


def rodape(c, brand, pagina, total):
    c.setStrokeColor(MIST_LINE)
    c.setLineWidth(0.8)
    c.line(MX, 52, PAGE_W - MX, 52)
    c.setFont(F["body"], 7.6)
    c.setFillColor(INK_MUTED)
    c.drawString(MX, 40, f"{brand['legalName']} · CNPJ {brand['legalCnpj']}")
    c.drawRightString(PAGE_W - MX, 40, f"{brand['domain']} · {pagina}/{total}")


# ─────────────────────────────────────────────────────────────────────────────
# Página 1 — o convite e a oferta
# ─────────────────────────────────────────────────────────────────────────────
def pagina1(c, brand, tiers):
    # Faixa navy do topo
    topo_h = 152
    c.setFillColor(NAVY)
    c.rect(0, PAGE_H - topo_h, PAGE_W, topo_h, stroke=0, fill=1)

    # Feixe do farol: cunhas âmbar translúcidas saindo do canto superior direito
    # Alfas baixos de propósito: acima de ~0.08 o âmbar sobre o navy vira um
    # oliva barrento e o feixe lê como mancha, não como luz.
    c.saveState()
    for escala, alfa in ((1.0, 0.035), (0.58, 0.055), (0.26, 0.085)):
        c.setFillColor(AMBER, alpha=alfa)
        p = c.beginPath()
        p.moveTo(PAGE_W, PAGE_H)
        p.lineTo(PAGE_W - 250 * escala, PAGE_H - topo_h)
        p.lineTo(PAGE_W, PAGE_H - topo_h)
        p.close()
        c.drawPath(p, stroke=0, fill=1)
    c.restoreState()

    eyebrow(c, MX, PAGE_H - 46, "Programa Fundador", on_dark=True)

    c.setFont(F["disp_black"], 27)
    c.setFillColor(ON_NAVY)
    c.drawString(MX, PAGE_H - 84, "Convite às primeiras")
    c.drawString(MX, PAGE_H - 112, "empresas a usar o " + brand["name"])

    c.setFont(F["body"], 9.6)
    c.setFillColor(ON_NAVY_MUTED)
    c.drawString(MX, PAGE_H - 134, f"{VAGAS} empresas · {PORTE_ALVO}")

    y = PAGE_H - topo_h - 34

    y = par(
        c, MX, y,
        "O FarolSeguro é um canal de denúncias para empresas: a pessoa relata em "
        "menos de dois minutos, sem se identificar e sem instalar nada; cada relato "
        "recebe um protocolo e um chat próprio, onde o comitê da sua empresa responde; "
        "e cada movimentação fica registrada com autor, ação e data.",
        F["body"], 10.2, INK, COL, 15.6,
    )
    y -= 12
    y = par(
        c, MX, y,
        "O produto está no ar e funcionando. O que ainda não temos são clientes "
        "usando no dia a dia — e é por isso que este convite existe. Estamos "
        "escolhendo poucas empresas para entrar agora, em condição de fundador, em "
        "troca de algo que dinheiro não compra: dizer o que está errado enquanto "
        "ainda dá para corrigir barato.",
        F["body"], 10.2, INK, COL, 15.6,
    )

    # ── Cartão da oferta
    y -= 22
    card_h = 186
    cartao(c, MX, y - card_h, COL, card_h, fundo=MIST, topo_ambar=True)
    cx, cy = MX + 24, y - 30

    eyebrow(c, cx, cy, "O que você recebe")
    cy -= 28

    c.setFont(F["disp_black"], 30)
    c.setFillColor(INK)
    c.drawString(cx, cy - 8, f"{CARENCIA_DIAS} dias")
    largura = stringWidth(f"{CARENCIA_DIAS} dias", F["disp_black"], 30)
    c.setFont(F["body_semi"], 11)
    c.setFillColor(INK_MUTED)
    c.drawString(cx + largura + 10, cy - 8, "sem pagar nada")

    cy -= 34
    c.setFont(F["disp_bold"], 15)
    c.setFillColor(INK)
    c.drawString(cx, cy, f"Depois: R$ {PRECO_FUNDADOR}/mês — em qualquer faixa de porte")
    cy -= 18
    cy = par(
        c, cx, cy,
        f"R$ {PRECO_FUNDADOR} é o preço da nossa menor faixa. Como fundador, você paga "
        f"esse valor mesmo estando numa faixa acima — hoje a faixa de "
        f"{tiers[2][0]} colaboradores custa R$ {tiers[2][1]}/mês. O preço fica "
        "travado enquanto a assinatura seguir ativa, sem reajuste de tabela.",
        F["body"], 9.4, INK_MUTED, COL - 48,
    )

    cy -= 6
    c.setFont(F["body_semi"], 9.4)
    c.setFillColor(AMBER_DEEP)
    c.drawString(cx, cy, "Tudo incluído: sem cobrança por usuário, por denúncia ou por relatório.")

    y -= card_h + 26

    # ── Linhas de reforço
    eyebrow(c, MX, y, "Por que vale entrar agora")
    y -= 24

    itens = [
        ("Preço que ninguém mais terá",
         "Quando o programa fechar, o preço volta a ser o da tabela publicada no site. "
         "Quem entra agora fica com o valor de fundador enquanto continuar conosco."),
        ("Linha direta com quem faz o produto",
         "Seu pedido não entra numa fila de suporte: ele conversa com quem escreve o "
         "código. Nos primeiros meses, isso muda o produto de verdade."),
        ("Influência no que vem depois",
         "O que você pedir nas conversas mensais entra na fila de desenvolvimento "
         "antes do que planejamos sozinhos."),
        ("Sai do papel na mesma semana",
         "Não há projeto de implantação: o canal é criado em minutos e o painel já "
         "entrega o link e o QR code prontos para divulgar à equipe."),
    ]
    for titulo, corpo in itens:
        c.setFillColor(AMBER)
        c.circle(MX + 3.2, y + 3.4, 3.2, stroke=0, fill=1)
        c.setFont(F["body_bold"], 10.4)
        c.setFillColor(INK)
        c.drawString(MX + 16, y, titulo)
        y -= 15
        y = par(c, MX + 16, y, corpo, F["body"], 9.6, INK_MUTED, COL - 16, 14.4)
        y -= 14

    rodape(c, brand, 1, 2)
    c.showPage()


# ─────────────────────────────────────────────────────────────────────────────
# Página 2 — a contrapartida e o que é justo saber antes
# ─────────────────────────────────────────────────────────────────────────────
def pagina2(c, brand):
    y = PAGE_H - 62

    eyebrow(c, MX, y, "O que pedimos em troca")
    y -= 30
    c.setFont(F["disp_black"], 21)
    c.setFillColor(INK)
    c.drawString(MX, y, "Combinado agora, por escrito")
    y -= 22
    y = par(
        c, MX, y,
        "Preferimos deixar claro no papel a pedir favor depois. Qualquer um dos "
        "quatro itens pode ser recusado sem que você perca a condição de fundador.",
        F["body"], 10, INK_MUTED, COL,
    )
    y -= 16

    pedidos = [
        ("Uma conversa de 30 minutos por mês, nos três primeiros meses",
         "É o item que mais nos importa. Queremos ouvir o que atrapalhou, o que faltou "
         "e o que a sua equipe não entendeu — inclusive quando a resposta for que "
         "vocês não usaram."),
        ("Um depoimento escrito aos 60 dias de uso",
         "Com nome, cargo e empresa. Sessenta dias porque antes disso não há "
         "experiência suficiente para um depoimento honesto — e depoimento que não "
         "é honesto não serve para nós."),
        ("Autorização para usar o logotipo da sua empresa",
         "No site e em materiais comerciais, indicando que vocês usam o FarolSeguro. "
         "Nada sobre o conteúdo dos relatos, que é sempre confidencial."),
        ("Duas apresentações a outras empresas",
         "Nome e contato de quem faça sentido conhecer o produto. Uma apresentação "
         "vale mais que qualquer anúncio que a gente possa pagar."),
    ]
    for i, (titulo, corpo) in enumerate(pedidos, 1):
        c.setFillColor(NAVY)
        c.circle(MX + 8, y + 3, 8.5, stroke=0, fill=1)
        c.setFont(F["body_bold"], 9)
        c.setFillColor(AMBER)
        c.drawCentredString(MX + 8, y, str(i))
        c.setFont(F["body_bold"], 10.2)
        c.setFillColor(INK)
        c.drawString(MX + 26, y, titulo)
        y -= 15
        y = par(c, MX + 26, y, corpo, F["body"], 9.4, INK_MUTED, COL - 26)
        y -= 14

    # ── Cartão de transparência
    y -= 6
    textos = [
        ("Vocês serão os primeiros.",
         "O produto está em produção e funcionando, mas ainda não oferecemos "
         "compromisso formal de nível de serviço. Em troca, o suporte é direto com "
         "o fundador — e isso costuma resolver mais rápido que uma central."),
        ("Serão denúncias de verdade.",
         "Assédio, fraude, casos com pessoas reais dentro. Antes de divulgar o canal "
         "à equipe, vamos combinar como funciona o suporte se algo travar no meio de "
         "um caso."),
        ("Não prestamos consultoria jurídica e não apuramos por vocês.",
         "A ferramenta recebe, organiza e registra. Quem investiga e responde é o "
         "comitê da sua empresa. Quais obrigações legais se aplicam ao seu caso é "
         "avaliação que depende de apoio jurídico próprio."),
        ("O canal não cobre tudo o que a NR-1 pede.",
         "As ações de capacitação periódica previstas no item 1.4.1.1 seguem sendo "
         "papel da empresa, e o canal não substitui o PGR."),
    ]
    corpo_larg = COL - 48
    card_h = 46 + sum(
        13 + altura_par(corpo, F["body"], 9.2, corpo_larg, 13) + 9
        for _t, corpo in textos
    )
    cartao(c, MX, y - card_h, COL, card_h, fundo=PAPER, borda=MIST_LINE)
    cx, cy = MX + 24, y - 28
    eyebrow(c, cx, cy, "O que é justo você saber antes")
    cy -= 26
    for titulo, corpo in textos:
        c.setFont(F["body_bold"], 9.6)
        c.setFillColor(INK)
        c.drawString(cx, cy, titulo)
        cy -= 13
        cy = par(c, cx, cy, corpo, F["body"], 9.2, INK_MUTED, corpo_larg, 13)
        cy -= 9

    y -= card_h + 26

    # ── Fecho
    c.setFont(F["disp_bold"], 13)
    c.setFillColor(INK)
    c.drawString(MX, y, "Para entrar")
    y -= 18
    y = par(
        c, MX, y,
        f"Responda a este documento confirmando que aceita as condições acima. Criamos "
        f"o canal da sua empresa no mesmo dia — leva minutos, não há projeto de "
        f"implantação — e os {CARENCIA_DIAS} dias começam a contar a partir da "
        f"ativação. Dúvidas antes de decidir: {brand['contactEmail']}.",
        F["body"], 10, INK, COL,
    )

    rodape(c, brand, 2, 2)
    c.showPage()


def main():
    tiers = ler_plans_ts()
    brand = ler_brand_ts()
    destino = (
        Path(sys.argv[1]) if len(sys.argv) > 1
        else Path.home() / "Desktop" / "programa-fundador-farolseguro.pdf"
    )
    destino.parent.mkdir(parents=True, exist_ok=True)
    c = pdfcanvas.Canvas(str(destino), pagesize=A4)
    c.setTitle(f"{brand['name']} — Programa Fundador")
    c.setAuthor(brand["legalName"])
    c.setSubject("Convite às primeiras empresas a usar o FarolSeguro")
    pagina1(c, brand, tiers)
    pagina2(c, brand)
    c.save()
    print(f"OK: {destino} ({len(destino.read_bytes()) // 1024} KB, 2 páginas)")


if __name__ == "__main__":
    main()
