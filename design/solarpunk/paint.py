"""Painted solarpunk test: one hero scene and five nav icons, drawn as layered SVG.

A first test, not the final art. Everything is drawn here (no image models, no
borrowed scenes): a rooftop design studio above a green city on a summer
morning. Light comes from the upper left. One accent colour, FoWA coral
(#FF6B4A), from the portfolio's five line colours.

The "paint" is three tricks layered over flat shapes:
  - edges roughened by a turbulence displacement filter, so nothing is ruled;
  - every form gets a lit side, a shade side and a soft darker outline;
  - a paper grain and a dappled leaf-shadow layer over the whole scene.

Run:  python3 design/solarpunk/paint.py   (writes SVGs to design/solarpunk/svg/)
then: node design/solarpunk/render.cjs   (rasterises them to compressed WebP in beta/src/assets/paint/)
"""
import math
import os
import random

OUT = os.path.join(os.path.dirname(__file__), 'svg')
os.makedirs(OUT, exist_ok=True)

CORAL = '#FF6B4A'
INK = '#3a3a35'

# ── shared defs: the painterly filters and the grain ───────────────────────
DEFS = '''
<defs>
  <filter id="rough" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="3" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="rough2" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="9" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="soft"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="softer"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="11"/>
    <feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0 0.12  0 0 0 0.09 0"/>
  </filter>
  <filter id="paintgrain" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="9" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="g"/>
    <feColorMatrix in="g" values="0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0 0.12  0 0 0 0.16 0" result="g2"/>
    <feComposite in="g2" in2="d" operator="in" result="g3"/>
    <feMerge><feMergeNode in="d"/><feMergeNode in="g3"/></feMerge>
  </filter>
  <filter id="brush" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.004 0.03" numOctaves="3" seed="5"/>
    <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 0.95  0 0 0 0.16 0"/>
  </filter>
</defs>'''


def f(v):
    return f'{v:.1f}'


def ellipse(cx, cy, rx, ry, fill, op=1, extra=''):
    return f'<ellipse cx="{f(cx)}" cy="{f(cy)}" rx="{f(rx)}" ry="{f(ry)}" fill="{fill}" opacity="{op}" {extra}/>'


def poly(pts, fill, op=1, extra=''):
    return f'<polygon points="{" ".join(f"{f(x)},{f(y)}" for x, y in pts)}" fill="{fill}" opacity="{op}" {extra}/>'


def rect(x, y, w, h, fill, op=1, rx=0, extra=''):
    return f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{rx}" fill="{fill}" opacity="{op}" {extra}/>'


def path(d, fill='none', stroke='none', sw=1, op=1, extra=''):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" opacity="{op}" stroke-linecap="round" stroke-linejoin="round" {extra}/>'


def leaf(x, y, s, ang, lit, shade):
    """One leaf: a lens shape, lit on its upper-left half."""
    a = math.radians(ang)
    dx, dy = math.cos(a) * s, math.sin(a) * s
    nx, ny = -dy * 0.42, dx * 0.42
    tip = (x + dx, y + dy)
    d1 = f'M{f(x)} {f(y)} Q{f(x + dx / 2 + nx)} {f(y + dy / 2 + ny)} {f(tip[0])} {f(tip[1])} Q{f(x + dx / 2 - nx)} {f(y + dy / 2 - ny)} {f(x)} {f(y)}Z'
    d2 = f'M{f(x)} {f(y)} Q{f(x + dx / 2 + nx)} {f(y + dy / 2 + ny)} {f(tip[0])} {f(tip[1])}Z'
    return path(d1, fill=shade) + path(d2, fill=lit, op=0.9)


def foliage(rng, cx, cy, rx, ry, n, pal, size=(10, 18)):
    out = []
    for _ in range(n):
        t = rng.random() * math.tau
        r = math.sqrt(rng.random())
        x, y = cx + math.cos(t) * rx * r, cy + math.sin(t) * ry * r
        # leaves on the upper left catch the sun
        k = 0 if (x - cx) / rx + (y - cy) / ry < -0.4 else (1 if rng.random() < 0.6 else 2)
        lit, shade = pal[min(k, len(pal) - 1)]
        out.append(leaf(x, y, rng.uniform(*size), rng.uniform(0, 360), lit, shade))
    return ''.join(out)


GREENS = [('#a7dc7c', '#78bb5d'), ('#7cc36a', '#4e9a4f'), ('#4e9a4f', '#2f6e45')]


def cloud(cx, cy, s):
    parts = [(0, 0, 60), (58, -28, 72), (128, -4, 58), (-58, 10, 46), (182, 16, 42), (95, 22, 60)]
    o = []
    o.append(ellipse(cx + 60 * s, cy + 46 * s, 150 * s, 26 * s, '#cddceb'))
    for x, y, r in parts:
        o.append(f'<circle cx="{f(cx + x * s)}" cy="{f(cy + y * s + 8 * s)}" r="{f(r * s)}" fill="#d4e2ee"/>')
    for x, y, r in parts:
        o.append(f'<circle cx="{f(cx + x * s - 4 * s)}" cy="{f(cy + y * s)}" r="{f(r * s * 0.94)}" fill="#f7fbfd"/>')
    for x, y, r in parts[:4]:
        o.append(f'<circle cx="{f(cx + x * s - 14 * s)}" cy="{f(cy + y * s - 14 * s)}" r="{f(r * s * 0.6)}" fill="#fffdf4" opacity=".9"/>')
    return f'<g filter="url(#rough)">{"".join(o)}</g>'


# ── the hero scene ──────────────────────────────────────────────────────────
def hero():
    W, H = 1600, 720
    rng = random.Random(7)
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">', DEFS]
    s.append('''<defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#78bde9"/><stop offset=".45" stop-color="#b9e0f4"/><stop offset=".72" stop-color="#e6f1ee"/><stop offset="1" stop-color="#f7efd8"/>
      </linearGradient>
      <radialGradient id="sun" cx="0.06" cy="0.02" r="0.6"><stop offset="0" stop-color="#fffbe9" stop-opacity="1"/><stop offset=".35" stop-color="#fff3cf" stop-opacity=".55"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>
      <linearGradient id="deck" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6a46e"/><stop offset="1" stop-color="#b47a47"/></linearGradient>
      <linearGradient id="wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f6ead2"/><stop offset="1" stop-color="#e3cfac"/></linearGradient>
      <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8f6f6" stop-opacity=".9"/><stop offset="1" stop-color="#a9d3d8" stop-opacity=".7"/></linearGradient>
    </defs>''')
    # sky, sun, brushwork
    s.append(rect(0, 0, W, H, 'url(#sky)'))
    s.append(rect(0, 0, W, H, 'url(#sun)'))
    s.append(rect(0, 0, W, 470, '#fff', 1, extra='filter="url(#brush)"'))
    # clouds: big ones right, small ones left (kept away from the text)
    s.append(cloud(980, 92, 1.25))
    s.append(cloud(1330, 150, 0.9))
    s.append(cloud(640, 210, 0.45))
    s.append(cloud(80, 300, 0.4))

    # far skyline: hazy, gardens on the roofs, two turbines
    far = []
    x = -20
    while x < W:
        w = rng.uniform(50, 110)
        hgt = rng.uniform(70, 150) if x < 760 else rng.uniform(110, 230)
        top = 440 - hgt
        far.append(rect(x, top, w, hgt + 40, '#b5cfdc'))
        far.append(rect(x, top, w * 0.35, hgt + 40, '#c9dde5'))
        far.append(foliage(rng, x + w / 2, top + 2, w * 0.48, 7, int(w / 5), [('#bcd6bc', '#a3c3a6')], (5, 9)))
        x += w + rng.uniform(4, 18)
    for tx, ty in [(300, 300), (1460, 210)]:
        far.append(rect(tx - 2, ty, 4, 140, '#c3d7e0'))
        for a in (0, 120, 240):
            r = math.radians(a + 20)
            far.append(path(f'M{tx} {ty} L{f(tx + math.cos(r) * 46)} {f(ty + math.sin(r) * 46)}', stroke='#c3d7e0', sw=4))
    s.append(f'<g filter="url(#rough2)" opacity=".95">{"".join(far)}</g>')

    # mid skyline: warmer, closer, terraced with green, windows catching light
    mid = []
    x = -10
    while x < W:
        w = rng.uniform(80, 150)
        hgt = rng.uniform(60, 120) if x < 760 else rng.uniform(120, 250)
        top = 470 - hgt
        mid.append(rect(x, top, w, hgt + 40, '#9fbccb'))
        mid.append(rect(x, top, w * 0.4, hgt + 40, '#e5d9c2'))  # sunlit left faces
        for wy in range(int(top + 14), 470, 18):
            for wx in range(int(x + w * 0.5), int(x + w - 10), 16):
                mid.append(rect(wx, wy, 8, 9, '#86a5b6', 0.8))
        mid.append(foliage(rng, x + w / 2, top - 2, w * 0.5, 10, int(w / 6), GREENS[1:], (6, 11)))
        if rng.random() < 0.4:  # a vertical garden down the shaded face
            mid.append(foliage(rng, x + w * 0.82, top + hgt * 0.45, 10, hgt * 0.4, 14, GREENS[1:], (5, 9)))
        x += w + rng.uniform(10, 30)
    s.append(f'<g filter="url(#rough2)">{"".join(mid)}</g>')
    s.append(rect(0, 380, W, 120, '#f2ecd8', 0.28, extra='filter="url(#softer)"'))  # morning haze at the horizon

    # trees along the far edge of the roof
    s.append(f'<g filter="url(#rough)">{foliage(rng, 260, 470, 160, 30, 120, GREENS)}{foliage(rng, 1000, 468, 120, 24, 80, GREENS)}</g>')

    # the roof: parapet, then a warm plank deck
    s.append(f'<g filter="url(#rough2)">{rect(0, 478, W, 30, "url(#wall)")}{rect(0, 474, W, 8, "#fbf3e2")}{rect(0, 506, W, 4, "#c9b28c")}</g>')
    deck = [rect(0, 510, W, H - 510, 'url(#deck)')]
    y, hgt = 510, 10
    i = 0
    while y < H:
        deck.append(rect(0, y, W, 1.6, '#8f5e36', 0.45))
        off = rng.uniform(0, 200)
        for jx in range(int(off) - 200, W, 260 + i * 30):
            deck.append(rect(jx, y, 1.6, hgt, '#8f5e36', 0.35))
        y += hgt
        hgt *= 1.22
        i += 1
    s.append(f'<g filter="url(#rough2)">{"".join(deck)}</g>')

    # planters on the deck with herbs and tomatoes
    pl = []
    for px, pw in [(40, 210), (560, 150)]:
        pl.append(rect(px, 530, pw, 54, '#a06a3e', rx=4))
        pl.append(rect(px, 530, pw * 0.4, 54, '#c08550', rx=4))
        pl.append(foliage(rng, px + pw / 2, 520, pw * 0.55, 26, int(pw / 2.2), GREENS))
    for cx_, cy_ in [(80, 512), (150, 520), (205, 506), (600, 512)]:
        pl.append(f'<circle cx="{cx_}" cy="{cy_}" r="7" fill="#e5533a"/><circle cx="{cx_ - 2}" cy="{cy_ - 2}" r="2.5" fill="#ffb8a6"/>')
    s.append(f'<g filter="url(#rough2)">{"".join(pl)}</g>')

    # pergola on the right, wrapped in vine
    pg = []
    for px in (1090, 1560):
        pg.append(rect(px, 150, 22, 470, '#a8723f'))
        pg.append(rect(px, 150, 8, 470, '#d19a5e'))
    pg.append(rect(1050, 142, 560, 20, '#b07a45'))
    pg.append(rect(1050, 142, 560, 6, '#dba66b'))
    for sx in range(1070, 1610, 46):
        pg.append(rect(sx, 128, 12, 22, '#93602f'))
    s.append(f'<g filter="url(#rough2)">{"".join(pg)}</g>')
    vine = foliage(rng, 1330, 140, 300, 26, 260, GREENS, (12, 22))
    for vx in (1110, 1200, 1470, 1560):
        vine += foliage(rng, vx, 220, 18, 80, 40, GREENS, (9, 15))
    s.append(f'<g filter="url(#rough)">{vine}</g>')

    # string lights: from the pergola, sagging across to a pole on the parapet
    def catenary(x1, y1, x2, y2, sag, n):
        pts = []
        for k in range(n + 1):
            t = k / n
            pts.append((x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t)))
        return pts
    lights = [rect(836, 270, 7, 240, '#7b5a3c'), rect(836, 270, 3, 240, '#a98058')]
    for (x1, y1, x2, y2, sag) in [(1092, 180, 840, 276, 70), (1560, 178, 1112, 182, 60)]:
        pts = catenary(x1, y1, x2, y2, sag, 40)
        lights.append(path('M' + ' L'.join(f'{f(a)} {f(b)}' for a, b in pts), stroke='#4a4238', sw=1.6, op=0.8))
        for a, b in pts[2:-1:4]:
            lights.append(f'<circle cx="{f(a)}" cy="{f(b + 9)}" r="9" fill="#ffe9a8" opacity=".55" filter="url(#glow)"/>')
            lights.append(rect(a - 1.5, b, 3, 4, '#4a4238'))
            lights.append(ellipse(a, b + 9, 4.2, 5.5, '#fff4c9'))
    s.append(''.join(lights))

    # sticky-note board on an easel: the one accent, coral, plus paper
    eb = [path('M880 620 L905 330 M1010 620 L985 330 M945 640 L945 340', stroke='#8a5a35', sw=7)]
    eb.append(rect(872, 330, 146, 150, '#d9b98a', rx=4))
    eb.append(rect(878, 336, 134, 138, '#e8d2a8', rx=2))
    notes = []
    for r_ in range(3):
        for c_ in range(3):
            if (r_, c_) == (2, 2):
                continue
            col = [CORAL, '#fbf7ee', '#ffb59f'][(r_ + c_ * 2) % 3]
            nx, ny = 886 + c_ * 42 + rng.uniform(-3, 3), 344 + r_ * 42 + rng.uniform(-3, 3)
            notes.append(f'<g transform="rotate({f(rng.uniform(-6, 6))} {f(nx + 17)} {f(ny + 17)})">{rect(nx + 2, ny + 3, 34, 34, "#7a5232", 0.25)}{rect(nx, ny, 34, 34, col)}{rect(nx + 6, ny + 11, 20, 2.5, "#3a3a35", 0.35)}{rect(nx + 6, ny + 18, 14, 2.5, "#3a3a35", 0.35)}</g>')
    eb.append(''.join(notes))
    s.append(f'<g filter="url(#rough2)">{"".join(eb)}</g>')

    # drafting table: tilted board, a wireframe pinned on it, an arm lamp
    dt = []
    dt.append(path('M1110 470 L1160 640 M1290 455 L1250 640 M1130 560 L1270 552', stroke='#8a5a35', sw=9))
    dt.append(path('M1110 470 L1160 640', stroke='#c18a52', sw=3))
    dt.append(poly([(1060, 410), (1300, 360), (1330, 455), (1085, 495)], '#b57d47'))
    dt.append(poly([(1060, 410), (1300, 360), (1303, 370), (1064, 420)], '#e0ab70'))
    dt.append(poly([(1088, 412), (1282, 374), (1304, 446), (1104, 482)], '#fdf9ef'))
    for k in range(4):  # the wireframe: boxes and lines in blue pencil
        y0 = 392 + k * 18
        dt.append(path(f'M{1112 + k * 3} {y0 + 20} L{1200 + k * 3} {y0 + 3}', stroke='#5b8cff', sw=2, op=0.7))
    dt.append(poly([(1214, 384), (1270, 373), (1280, 405), (1224, 416)], 'none', extra='stroke="#5b8cff" stroke-width="2" stroke-opacity=".7"'))
    dt.append(poly([(1226, 424), (1286, 412), (1293, 436), (1233, 448)], CORAL, 0.85))
    dt.append(path('M1296 362 L1340 300 L1318 262', stroke='#3f5f52', sw=5))
    dt.append(poly([(1296, 248), (1340, 262), (1326, 292), (1288, 276)], '#4f7a68'))
    dt.append(f'<circle cx="1306" cy="282" r="22" fill="#fff1bf" opacity=".6" filter="url(#glow)"/>')
    # stool
    dt.append(path('M1020 560 L1004 650 M1070 560 L1088 650', stroke='#8a5a35', sw=7))
    dt.append(ellipse(1045, 556, 42, 11, '#b07a45'))
    dt.append(ellipse(1038, 552, 30, 6, '#d8a468'))
    s.append(f'<g filter="url(#rough2)">{"".join(dt)}</g>')

    # the robot helper, sorting project cards into a crate
    rb = []
    rb.append(ellipse(1420, 652, 70, 12, '#5d3d22', 0.3))
    rb.append(rect(1452, 586, 120, 60, '#a06a3e', rx=4))
    rb.append(rect(1452, 586, 40, 60, '#c48a52', rx=4))
    for k, col in enumerate(['#fbf7ee', '#fbf7ee', CORAL, '#fbf7ee']):
        rb.append(f'<g transform="rotate({-4 + k * 3} {1468 + k * 24} 590)">{rect(1462 + k * 24, 556, 22, 34, col)}{rect(1462 + k * 24, 556, 22, 6, "#3a3a35", .2)}</g>')
    rb.append(f'<circle cx="1378" cy="638" r="11" fill="#4c5652"/><circle cx="1428" cy="638" r="11" fill="#4c5652"/>')
    rb.append(rect(1360, 570, 86, 66, '#dfeae6', rx=24))
    rb.append(rect(1360, 570, 40, 66, '#f6fbf9', rx=22))
    rb.append(rect(1366, 520, 74, 56, '#e8f1ee', rx=26))
    rb.append(rect(1366, 520, 34, 56, '#fbfefd', rx=24))
    rb.append(rect(1376, 534, 56, 26, '#24312e', rx=13))
    rb.append(ellipse(1394, 547, 5, 6, '#9ff3e1'))
    rb.append(ellipse(1416, 547, 5, 6, '#9ff3e1'))
    rb.append(path('M1404 520 L1404 500', stroke='#4c5652', sw=3))
    rb.append(f'<circle cx="1404" cy="497" r="10" fill="{CORAL}" opacity=".45" filter="url(#glow)"/><circle cx="1404" cy="497" r="5" fill="{CORAL}"/>')
    rb.append(path('M1440 590 Q1462 580 1470 562', stroke='#c3d4cf', sw=9))
    rb.append(f'<g transform="rotate(-14 1478 548)">{rect(1466, 532, 24, 34, "#fbf7ee")}{rect(1466, 532, 24, 6, CORAL)}</g>')
    s.append(f'<g filter="url(#rough2)">{"".join(rb)}</g>')

    # dappled leaf shadow under the pergola, with warm light breaking through
    shade = poly([(1120, 512), (1610, 512), (1610, H), (1190, H)], '#2a4d3c', 0.34)
    blots = ''.join(ellipse(rng.uniform(1000, 1180), rng.uniform(520, H), rng.uniform(20, 50), rng.uniform(8, 18), '#1f4638', 0.18) for _ in range(10))
    s.append(f'<g filter="url(#soft)">{shade}{blots}</g>')
    spots = []
    for _ in range(34):
        x_, y_ = rng.uniform(1200, 1600), rng.uniform(560, H)
        spots.append(ellipse(x_, y_, rng.uniform(5, 13), rng.uniform(2.5, 5), '#f3cf8c', 0.6))
    for _ in range(7):  # a few on the drawing paper
        spots.append(ellipse(rng.uniform(1120, 1280), rng.uniform(395, 460), rng.uniform(3, 7), rng.uniform(2, 4), '#2f5a45', 0.14))
    s.append(f'<g filter="url(#rough2)">{"".join(spots)}</g>')

    # big leaves in the foreground corners, out of focus a touch
    fg = foliage(rng, 1610, 712, 70, 40, 34, GREENS[1:], (36, 60)) + foliage(rng, 20, 700, 110, 60, 40, GREENS[1:], (36, 60))
    s.append(f'<g filter="url(#rough)">{fg}</g>')

    # soft outline pass: a darker rim on the main forms
    s.append(f'<g fill="none" stroke="{INK}" stroke-width="1.4" opacity=".28" filter="url(#rough2)">'
             f'<rect x="1360" y="520" width="80" height="116" rx="26"/><polygon points="1060,410 1300,360 1330,455 1085,495"/>'
             f'<rect x="872" y="330" width="146" height="150" rx="4"/></g>')
    # warm wash from the sun, then grain over everything
    s.append(rect(0, 0, W, H, '#ffd98a', 0.06))
    s.append(rect(0, 0, W, H, '#000', 1, extra='filter="url(#grain)"'))
    s.append('</svg>')
    return '\n'.join(s)


# ── icons ───────────────────────────────────────────────────────────────────
def icon(body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">{DEFS}'
            f'<g filter="url(#paintgrain)">{body}</g></svg>')


def dapple(rng, cx, cy, r, n=7):
    return ''.join(ellipse(cx + rng.uniform(-r, r), cy + rng.uniform(-r, r), rng.uniform(3, 7), rng.uniform(2, 5), '#2f5a45', 0.16) for _ in range(n))


def icons():
    rng = random.Random(3)
    out = {}
    # Home: a rooftop doorway, door ajar onto sky, vine over the lintel
    out['home'] = icon(
        rect(18, 20, 84, 86, '#e9d6b4', rx=6) + rect(18, 20, 30, 86, '#f8ecd4', rx=6)
        + rect(36, 38, 48, 68, '#a8dcf0') + rect(36, 70, 48, 36, '#cde9d8')
        + poly([(36, 38), (60, 44), (60, 106), (36, 106)], '#5e9c72') + poly([(36, 38), (44, 40), (44, 106), (36, 106)], '#7fbf8c')
        + f'<circle cx="55" cy="74" r="2.6" fill="{CORAL}"/>'
        + rect(30, 32, 60, 7, '#b07a45') + rect(30, 32, 60, 3, '#dba66b')
        + foliage(rng, 64, 30, 34, 9, 26, GREENS, (6, 10))
        + rect(12, 104, 96, 8, '#c08550', rx=2)
        + path('M18 20 h84 v86 h-84z', stroke=INK, sw=1.2, op=0.3))
    # Labs: a glass flask with a sprout growing out of it
    out['labs'] = icon(
        ellipse(60, 104, 34, 6, '#5d3d22', 0.18)
        + path('M48 22 L48 52 L24 96 Q22 104 30 104 L90 104 Q98 104 96 96 L72 52 L72 22 Z', fill='#e4f4f3', op=0.9)
        + path('M33 82 L87 82 L96 96 Q98 104 90 104 L30 104 Q22 104 24 96 Z', fill='#8fd3c0', op=0.9)
        + path('M48 22 L48 52 L24 96', stroke='#ffffff', sw=4, op=0.85)
        + path('M48 22 L48 52 L24 96 Q22 104 30 104 L90 104 Q98 104 96 96 L72 52 L72 22', stroke=INK, sw=1.3, op=0.35)
        + rect(44, 16, 32, 8, '#b07a45', rx=3)
        + path('M60 84 C60 60 58 40 62 14', stroke='#4e9a4f', sw=3)
        + leaf(61, 30, 20, -150, '#a7dc7c', '#4e9a4f') + leaf(62, 22, 18, -30, '#a7dc7c', '#4e9a4f')
        + f'<circle cx="74" cy="92" r="3" fill="{CORAL}" opacity=".8"/><circle cx="46" cy="94" r="2" fill="#fff"/>')
    # About: a sketchbook with a pencil across it
    out['about'] = icon(
        ellipse(60, 104, 40, 6, '#5d3d22', 0.18)
        + poly([(22, 30), (92, 22), (100, 96), (30, 104)], '#5e9c72') + poly([(22, 30), (36, 28), (44, 102), (30, 104)], '#7fbf8c')
        + poly([(30, 34), (90, 27), (96, 92), (36, 99)], '#fdf9ef')
        + path('M44 70 Q52 48 66 56 Q78 62 70 78 Q60 90 50 82', stroke='#3a3a35', sw=1.6, op=0.55)
        + path('M58 60 q2 2 4 0 M56 70 q5 4 10 -1', stroke='#3a3a35', sw=1.4, op=0.5)
        + dapple(rng, 64, 64, 26)
        + f'<g transform="rotate(-34 64 80)">{rect(28, 76, 72, 9, "#E8A317")}{rect(28, 76, 72, 3, "#f8cf6a")}{rect(92, 76, 9, 9, CORAL)}{poly([(28, 76), (28, 85), (16, 80.5)], "#f1d9b4")}{poly([(20, 78.5), (20, 82.5), (16, 80.5)], "#3a3a35")}</g>')
    # Writing: an open notebook, leaf shadow falling across its pages
    out['writing'] = icon(
        ellipse(60, 100, 46, 7, '#5d3d22', 0.18)
        + path('M60 40 Q38 30 14 36 L14 92 Q38 86 60 96 Z', fill='#fdf9ef') + path('M60 40 Q82 30 106 36 L106 92 Q82 86 60 96 Z', fill='#f1e7d2')
        + path('M14 92 Q38 86 60 96 Q82 86 106 92 L106 98 Q82 92 60 102 Q38 92 14 98Z', fill='#b07a45')
        + ''.join(path(f'M22 {48 + k * 9} Q38 {44 + k * 9} 52 {50 + k * 9}', stroke='#7a8d9a', sw=1.3, op=0.55) for k in range(5))
        + ''.join(path(f'M68 {50 + k * 9} Q82 {44 + k * 9} 98 {48 + k * 9}', stroke='#7a8d9a', sw=1.3, op=0.45) for k in range(4))
        + path('M60 40 L60 96', stroke=INK, sw=1, op=0.3)
        + f'<g opacity=".9">{leaf(70, 58, 26, 20, "#2f5a45", "#2f5a45").replace("opacity=\"1\"", "opacity=\".14\"").replace("opacity=\"0.9\"", "opacity=\".14\"")}{leaf(84, 66, 20, 70, "#2f5a45", "#2f5a45").replace("opacity=\"1\"", "opacity=\".14\"").replace("opacity=\"0.9\"", "opacity=\".14\"")}</g>'
        + ellipse(36, 58, 9, 6, '#fff6d0', 0.6) + ellipse(88, 76, 6, 4, '#fff6d0', 0.6)
        + rect(98, 30, 6, 24, CORAL))
    # Resume: a rolled document tied with string
    out['resume'] = icon(
        ellipse(60, 100, 44, 7, '#5d3d22', 0.18)
        + f'<g transform="rotate(-18 60 64)">'
        + rect(18, 48, 84, 32, '#f1e4c8', rx=16) + rect(18, 48, 84, 12, '#fdf9ef', rx=6)
        + ellipse(102, 64, 9, 16, '#e3d1ab') + ellipse(102, 64, 4, 8, '#c9b48b')
        + rect(56, 47, 7, 34, CORAL) + rect(56, 47, 3, 34, '#ff9d85')
        + path('M60 81 Q52 92 46 96 M60 81 Q68 92 76 94', stroke=CORAL, sw=3)
        + path('M18 64 a16 16 0 0 1 16 -16 h68 M18 64 a16 16 0 0 0 16 16 h68', stroke=INK, sw=1.2, op=0.3)
        + '</g>' + dapple(rng, 52, 60, 22, 5))
    # Bank of New York card: a work folder with a growth chart on its page, coral tab
    out['work'] = icon(
        ellipse(60, 104, 42, 6, '#5d3d22', 0.18)
        + poly([(18, 30), (52, 30), (58, 38), (102, 38), (102, 100), (18, 100)], '#b07a45')
        + rect(26, 24, 66, 70, '#fdf9ef', rx=3) + rect(26, 24, 20, 70, '#fffdf6', rx=3)
        + rect(78, 20, 12, 16, CORAL, rx=2) + rect(78, 20, 5, 16, '#ff9d85', rx=2)
        + rect(34, 62, 9, 16, '#7cc36a') + rect(48, 52, 9, 26, '#4e9a4f') + rect(62, 42, 9, 36, '#5b8cff', 0.8)
        + path('M34 54 L50 45 L64 36 L82 28', stroke=CORAL, sw=2.4)
        + ''.join(path(f'M34 {34 + k * 6} h{30 - k * 6}', stroke='#7a8d9a', sw=1.3, op=0.5) for k in range(3))
        + poly([(14, 78), (98, 78), (104, 102), (18, 102)], '#c98d55') + poly([(14, 78), (40, 78), (44, 102), (18, 102)], '#dfa66a')
        + leaf(90, 80, 16, -120, '#a7dc7c', '#4e9a4f') + leaf(94, 82, 13, -60, '#a7dc7c', '#4e9a4f')
        + dapple(rng, 60, 78, 22, 5)
        + path('M14 78 L98 78 L104 102 L18 102 Z', stroke=INK, sw=1.2, op=0.3))
    return out


with open(os.path.join(OUT, 'hero.svg'), 'w') as fh:
    fh.write(hero())
for name, svg in icons().items():
    with open(os.path.join(OUT, f'icon-{name}.svg'), 'w') as fh:
        fh.write(svg)
print('wrote', sorted(os.listdir(OUT)))
