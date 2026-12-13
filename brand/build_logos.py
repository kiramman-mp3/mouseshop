"""Genera los logos de Mouse Shop en SVG con las letras convertidas a trazos.

Uso:  python brand/build_logos.py
Salida: brand/logo/*.svg
"""
import math
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

HERE = Path(__file__).parent
FONT = TTFont(HERE / "fonts" / "AlfaSlabOne-Regular.ttf")
GS = FONT.getGlyphSet()
CMAP = FONT.getBestCmap()
UPM = FONT["head"].unitsPerEm
CAP = FONT["OS/2"].sCapHeight or 700

TINTA, HUESO, QUESO, BLANCO = "#121212", "#F3EFE6", "#F6C343", "#FFFFFF"
STRETCH = 1.22  # alargado vertical, como el logo original

_paths = {}


def glyph(ch):
    name = CMAP[ord(ch)]
    if name not in _paths:
        pen = SVGPathPen(GS)
        GS[name].draw(pen)
        _paths[name] = (pen.getCommands(), GS[name].width)
    return _paths[name]


def text_width(txt, size, tracking=0.0):
    return sum(glyph(c)[1] for c in txt) * size / UPM + tracking * (len(txt) - 1)


def line(txt, cx, baseline, size, fill, tracking=0.0, stretch=STRETCH):
    """Una línea centrada en cx, con la base en `baseline`."""
    s = size / UPM
    x = cx - text_width(txt, size, tracking) / 2
    out = []
    for c in txt:
        d, adv = glyph(c)
        if d:
            out.append(
                f'<path transform="translate({x:.2f} {baseline:.2f}) scale({s:.5f} {-s * stretch:.5f})" d="{d}"/>'
            )
        x += adv * s + tracking
    return f'<g fill="{fill}">{"".join(out)}</g>'


def ring_text(txt, cx, cy, r, size, fill):
    """Texto alrededor de un círculo, repartido parejo en toda la vuelta."""
    s = size / UPM
    widths = [glyph(c)[1] * s for c in txt]
    gap = (2 * math.pi * r - sum(widths)) / len(txt)
    pos, out = 0.0, []
    for c, w in zip(txt, widths):
        mid = pos + w / 2
        theta = math.pi + mid / r  # empieza a la izquierda y va por arriba
        px, py = cx + r * math.cos(theta), cy + r * math.sin(theta)
        d, _ = glyph(c)
        if d:
            out.append(
                f'<path transform="translate({px:.2f} {py:.2f}) rotate({math.degrees(theta) + 90:.3f}) '
                f'translate({-w / 2:.2f} {CAP * s / 2:.2f}) scale({s:.5f} {-s:.5f})" d="{d}"/>'
            )
        pos += w + gap
    return f'<g fill="{fill}">{"".join(out)}</g>'


def svg(body, title, bg=None, rx=0):
    rect = f'<rect width="300" height="300" rx="{rx}" fill="{bg}"/>' if bg else ""
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" role="img">'
        f"<title>{title}</title>{rect}{body}</svg>\n"
    )


def stacked(size, top_fill, bot_fill, cy=150, gap_ratio=1.0):
    """MOUSE / SHOP apilado y centrado verticalmente en cy."""
    h = CAP * size / UPM * STRETCH
    lead = h * 0.22 * gap_ratio
    b1 = cy - lead / 2
    b2 = cy + lead / 2 + h
    return line("MOUSE", 150, b1, size, top_fill, 1) + line("SHOP", 150, b2, size, bot_fill, 1)


def logo_a(ring, top, bot, bg=None):
    return svg(
        f'<circle cx="150" cy="150" r="136" fill="none" stroke="{ring}" stroke-width="16"/>'
        + stacked(48, top, bot),
        "Mouse Shop",
        bg,
    )


SELLO_TXT = "ROPA · CALZADO · TECNOLOGÍA · QUERO · TUNGURAHUA · ECUADOR · "


def sello(fg, accent, bg=None):
    return svg(
        f'<circle cx="150" cy="150" r="144" fill="none" stroke="{fg}" stroke-width="6"/>'
        f'<circle cx="150" cy="150" r="100" fill="none" stroke="{fg}" stroke-width="3"/>'
        + ring_text(SELLO_TXT, 150, 150, 122, 15.5, fg)
        + stacked(38, fg, accent),
        "Mouse Shop — sello",
        bg,
    )


def monograma(ring, fill, bg=None, rx=0):
    h = CAP * 95 / UPM * STRETCH
    return svg(
        f'<circle cx="150" cy="150" r="130" fill="none" stroke="{ring}" stroke-width="22"/>'
        + line("MS", 150, 150 + h / 2, 95, fill, 2),
        "Mouse Shop",
        bg,
        rx,
    )


def favicon():
    h = CAP * 120 / UPM * STRETCH
    return svg(line("MS", 150, 150 + h / 2, 120, BLANCO, 2), "Mouse Shop", TINTA, 64)


OUT = HERE / "logo"
OUT.mkdir(exist_ok=True)
files = {
    "mouseshop-logo.svg": logo_a(TINTA, TINTA, TINTA),
    "mouseshop-logo-negativo.svg": logo_a(BLANCO, BLANCO, BLANCO),
    "mouseshop-logo-negativo-fondo.svg": logo_a(BLANCO, BLANCO, BLANCO, TINTA),
    "mouseshop-logo-amarillo-fondo.svg": logo_a(TINTA, TINTA, TINTA, QUESO),
    "mouseshop-sello.svg": sello(TINTA, TINTA),
    "mouseshop-sello-negativo-fondo.svg": sello(BLANCO, BLANCO, TINTA),
    "mouseshop-monograma.svg": monograma(TINTA, TINTA),
    "favicon.svg": favicon(),
}
for name, content in files.items():
    (OUT / name).write_text(content, encoding="utf-8")
    print("ok", name)
