"""Build the Hybrid 21 puck badge as pure SVG paths (text outlined, no font dependency).

Layout is computed from real glyph bounds so the text stack is optically centred and every
gap is explicit. Stripes are clipped to a circle concentric with the ring, so their ends follow
the puck's curve instead of ending in square corners.
"""
import math, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen

FONTS = sys.argv[1]
OUT = sys.argv[2]
AMBER, RED, NAVY, BLACK = '#FFB001', '#CB0101', '#1A2D72', '#000000'

C = 256            # centre of the 512 canvas
PUCK_R = 208       # black puck
RING_R, RING_W = 186, 12
INNER = RING_R - RING_W / 2          # 180: inner edge of the ring
CLIP_R = INNER - 14                  # stripes stop 14 px short of the ring, following its curve


def outline(font_path, text, cap_height, tracking_em=0.0):
    """Return (path_d, width, height) of `text` scaled so capital height == cap_height, origin top-left."""
    f = TTFont(font_path)
    gs, cmap = f.getGlyphSet(), f.getBestCmap()
    upm = f['head'].unitsPerEm
    cap = getattr(f['OS/2'], 'sCapHeight', 0) or upm * 0.7
    s = cap_height / cap
    x, parts, xmin, xmax, ymin, ymax = 0, [], 1e9, -1e9, 1e9, -1e9
    names = [cmap[ord(ch)] for ch in text]
    for i, n in enumerate(names):
        g = gs[n]
        bp = BoundsPen(gs); g.draw(bp)
        if bp.bounds:
            bx0, by0, bx1, by1 = bp.bounds
            xmin, xmax = min(xmin, x + bx0), max(xmax, x + bx1)
            ymin, ymax = min(ymin, by0), max(ymax, by1)
        parts.append((x, g))
        x += g.width + (tracking_em * upm if i < len(names) - 1 else 0)
    # flip y, scale, move so bounds start at (0, 0)
    d = []
    for gx, g in parts:
        sp = SVGPathPen(gs)
        g.draw(TransformPen(sp, (s, 0, 0, -s, (gx - xmin) * s, ymax * s)))
        d.append(sp.getCommands())
    return ' '.join(d), (xmax - xmin) * s, (ymax - ymin) * s


hy_d, hy_w, hy_h = outline(f'{FONTS}/ClashDisplay-Semibold.otf', 'HYBRID', 26, tracking_em=0.16)
n_d, n_w, n_h = outline(f'{FONTS}/LeagueGothic-Regular.otf', '21', 150)

GAP_TOP, GAP_MID, BAND1, GAP_BAND, BAND2 = 20, 22, 16, 8, 7
stack = hy_h + GAP_TOP + n_h + GAP_MID + BAND1 + GAP_BAND + BAND2
top = C - stack / 2 - 4            # nudge up 4 px: optical centre sits above geometric centre
y_hy = top
y_n = y_hy + hy_h + GAP_TOP
y_b1 = y_n + n_h + GAP_MID
y_b2 = y_b1 + BAND1 + GAP_BAND


def half_chord(r, y):
    return math.sqrt(max(r * r - (y - C) ** 2, 0))

# sanity: nothing may touch the ring's inner edge
for label, y0, y1, w in [('HYBRID', y_hy, y_hy + hy_h, hy_w), ('21', y_n, y_n + n_h, n_w)]:
    room = min(half_chord(INNER, y0), half_chord(INNER, y1)) * 2
    assert w + 2 * 16 <= room, f'{label} too wide: {w:.1f} vs room {room:.1f}'
assert y_b2 + BAND2 < C + CLIP_R, 'stripes fall outside the clip circle'

badge = f'''<defs><clipPath id="h21-inner"><circle cx="{C}" cy="{C}" r="{CLIP_R}"/></clipPath></defs>
<circle cx="{C}" cy="{C}" r="{PUCK_R}" fill="{BLACK}"/>
<circle cx="{C}" cy="{C}" r="{RING_R}" fill="none" stroke="{AMBER}" stroke-width="{RING_W}"/>
<path fill="#FFFFFF" transform="translate({C - hy_w / 2:.2f} {y_hy:.2f})" d="{hy_d}"/>
<path fill="{AMBER}" transform="translate({C - n_w / 2:.2f} {y_n:.2f})" d="{n_d}"/>
<g clip-path="url(#h21-inner)">
  <rect x="0" y="{y_b1:.2f}" width="512" height="{BAND1}" fill="{RED}"/>
  <rect x="0" y="{y_b2:.2f}" width="512" height="{BAND2}" fill="{AMBER}"/>
</g>'''

def svg(body, bg=None, title='Hybrid 21'):
    rect = f'<rect width="512" height="512" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="{title}">{rect}{badge if body else ""}</svg>\n'

open(f'{OUT}/logo-puck.svg', 'w').write(svg(True))
open(f'{OUT}/app-icon-puck-navy.svg', 'w').write(svg(True, NAVY))
open(f'{OUT}/app-icon-puck-amber.svg', 'w').write(svg(True, AMBER))
print(f'HYBRID {hy_w:.1f}x{hy_h:.1f}  21 {n_w:.1f}x{n_h:.1f}  stack {stack:.1f}  bands at {y_b1:.1f}/{y_b2:.1f}')

# Small-size variant (<= 48 px: favicon, Settings rows): the word drops out, 21 grows.
s_d, s_w, s_h = outline(f'{FONTS}/LeagueGothic-Regular.otf', '21', 196)
S_GAP, S_B1, S_GB, S_B2 = 22, 20, 10, 9
s_stack = s_h + S_GAP + S_B1 + S_GB + S_B2
s_top = C - s_stack / 2 - 4
s_b1 = s_top + s_h + S_GAP
s_b2 = s_b1 + S_B1 + S_GB
room = min(half_chord(INNER, s_top), half_chord(INNER, s_top + s_h)) * 2
assert s_w + 32 <= room, f'small 21 too wide: {s_w:.1f} vs {room:.1f}'
small = f'''<defs><clipPath id="h21-inner-s"><circle cx="{C}" cy="{C}" r="{CLIP_R}"/></clipPath></defs>
<circle cx="{C}" cy="{C}" r="{PUCK_R}" fill="{BLACK}"/>
<circle cx="{C}" cy="{C}" r="{RING_R}" fill="none" stroke="{AMBER}" stroke-width="{RING_W + 4}"/>
<path fill="{AMBER}" transform="translate({C - s_w / 2:.2f} {s_top:.2f})" d="{s_d}"/>
<g clip-path="url(#h21-inner-s)">
  <rect x="0" y="{s_b1:.2f}" width="512" height="{S_B1}" fill="{RED}"/>
  <rect x="0" y="{s_b2:.2f}" width="512" height="{S_B2}" fill="{AMBER}"/>
</g>'''
open(f'{OUT}/logo-puck-small.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Hybrid 21">{small}</svg>\n')
open(f'{OUT}/app-icon-puck-navy-small.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Hybrid 21"><rect width="512" height="512" fill="{NAVY}"/>{small}</svg>\n')
open(f'{OUT}/app-icon-puck-amber-small.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Hybrid 21"><rect width="512" height="512" fill="{AMBER}"/>{small}</svg>\n')
print(f'small 21 {s_w:.1f}x{s_h:.1f} bands {s_b1:.1f}/{s_b2:.1f}')