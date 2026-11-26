"""Build the Scoreboard wordmark SVGs (emblem + "HYBRID 21" + brand stripe) as pure paths.

Layout follows docs/design-previews/styles-v2.src.html, "Scoreboard wordmark":
emblem 70 x 40, 10 px gap, "HYBRID 21" in League Gothic 46 px (line-height .9, tracking
.02em), stripe 7 px tall, 6 px below, radius 4, amber 0-50 % / red 50-75 % / third colour.
Text is outlined with fontTools, so the SVG needs no font.

    python scripts/build-wordmark.py   (needs fontTools + brotli for .woff2)
"""
import re
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / 'src/assets/fonts/LeagueGothic-Regular.woff2'
EMBLEM = ROOT / 'src/assets/logo-submark.svg'
AMBER, RED, NAVY, WHITE = '#FFB001', '#CB0101', '#1A2D72', '#FFFFFF'

SIZE, LINE, TRACK = 46, 0.9, 0.02          # font-size px, line-height, letter-spacing em
EMB_W, EMB_H, GAP = 70, 40, 10
STRIPE_GAP, STRIPE_H = 6, 7


def text_path(text: str):
    f = TTFont(FONT)
    gs, cmap, upm = f.getGlyphSet(), f.getBestCmap(), f['head'].unitsPerEm
    s = SIZE / upm
    asc, desc = f['hhea'].ascent, -f['hhea'].descent
    # CSS line box: content area (asc + desc) centred in SIZE * LINE.
    line_h = SIZE * LINE
    baseline = (line_h - (asc + desc) * s) / 2 + asc * s
    x, d = 0.0, []
    for i, ch in enumerate(text):
        g = gs[cmap[ord(ch)]]
        pen = SVGPathPen(gs)
        g.draw(TransformPen(pen, (s, 0, 0, -s, x, baseline)))
        d.append(pen.getCommands())
        x += g.width * s + (TRACK * SIZE if i < len(text) - 1 else 0)
    return ' '.join(p for p in d if p), x, line_h


def emblem_inner(body: str, facets: str) -> str:
    svg = EMBLEM.read_text(encoding='utf8')
    inner = re.search(r'<svg[^>]*>(.*)</svg>', svg, re.S).group(1)
    inner = re.sub(r'<desc>.*?</desc>|<title>.*?</title>', '', inner, flags=re.S)
    # logo-submark.svg is the recoloured emblem: amber body, navy facets.
    inner = re.sub(r'fill="#FFB001"', 'fill="BODY"', inner, flags=re.I)
    inner = re.sub(r'fill="#1A2D72"', f'fill="{facets}"', inner, flags=re.I)
    inner = inner.replace('fill="BODY"', f'fill="{body}"')
    return inner


def build(name: str, body: str, facets: str, text_fill: str, stripe_end: str):
    d, text_w, line_h = text_path('HYBRID 21')
    row_h = max(EMB_H, line_h)
    width = EMB_W + GAP + text_w
    height = row_h + STRIPE_GAP + STRIPE_H
    emb_y = (row_h - EMB_H) / 2
    text_y = (row_h - line_h) / 2
    sy = row_h + STRIPE_GAP
    a, r = width * 0.5, width * 0.75
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width:.2f} {height:.2f}" role="img" aria-label="Hybrid 21">
<defs><clipPath id="stripe-{name}"><rect y="{sy:.2f}" width="{width:.2f}" height="{STRIPE_H}" rx="4"/></clipPath></defs>
<svg x="0" y="{emb_y:.2f}" width="{EMB_W}" height="{EMB_H}" viewBox="150 245 735 415" preserveAspectRatio="xMidYMid meet">{emblem_inner(body, facets)}</svg>
<path fill="{text_fill}" transform="translate({EMB_W + GAP} {text_y:.2f})" d="{d}"/>
<g clip-path="url(#stripe-{name})"><rect y="{sy:.2f}" width="{a:.2f}" height="{STRIPE_H}" fill="{AMBER}"/><rect x="{a:.2f}" y="{sy:.2f}" width="{r - a:.2f}" height="{STRIPE_H}" fill="{RED}"/><rect x="{r:.2f}" y="{sy:.2f}" width="{width - r:.2f}" height="{STRIPE_H}" fill="{stripe_end}"/></g>
</svg>
'''
    (ROOT / f'src/assets/{name}.svg').write_text(svg, encoding='utf8')
    print(name, round(width, 1), 'x', round(height, 1))


# Light surfaces: amber body + navy facets, navy text, amber/red/navy stripe (preview).
build('logo-wordmark', AMBER, NAVY, NAVY, NAVY)
# Navy surfaces: amber body + red facets ("Emblem on navy"), white text, the hero stripe.
build('logo-wordmark-navy', AMBER, RED, WHITE, WHITE)
