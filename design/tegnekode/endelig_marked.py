"""
Markedspladsen i endelig stil (fase 6n), fra designudkastet: tre boder med stribede markiser og varer, og et æsel
med kurve. Æslet tegnes også alene (aesel-0 og aesel-1), til æselkaravanen, der kommer forbi med gaver.
Kaldes fra endelig.py. Markedspladsen har anker i det øverste hjørne af første tern (2 x 2), æslet mellem fødderne.
"""
from art import C, INK, P, box, poly, polyn, u_donkey
from endelig import f1
from endelig_bygninger import skygge as byg_skygge


def bod(bx, by, farve):
    o = box(bx + 0.05, by + 0.1, 0.65, 0.55, 0, 0.35, C["wood"], C["wood"], C["woodM"], 2)
    a = P(bx + 0.35, by + 0.4, 0.35)
    # varer: æbler, guld og et brød
    o += f'<circle cx="{f1(a[0] - 9)}" cy="{f1(a[1] - 3)}" r="5" fill="#ff6b5a" stroke="{INK}" stroke-width="1.6"/>'
    o += f'<circle cx="{f1(a[0] + 1)}" cy="{f1(a[1] - 1)}" r="5" fill="{C["gold"]}" stroke="{INK}" stroke-width="1.6"/>'
    o += f'<ellipse cx="{f1(a[0] + 11)}" cy="{f1(a[1] + 2)}" rx="6" ry="4" fill="#e0a45a" stroke="{INK}" stroke-width="1.6"/>'
    for px, py in [(0.08, 0.12), (0.68, 0.12), (0.08, 0.62), (0.68, 0.62)]:
        p0, p1 = P(bx + px, by + py, 0.35), P(bx + px, by + py, 0.85)
        o += f'<line x1="{f1(p0[0])}" y1="{f1(p0[1])}" x2="{f1(p1[0])}" y2="{f1(p1[1])}" stroke="{INK}" stroke-width="2.5"/>'
    for i in range(3):
        col = "#ffffff" if i % 2 else farve
        o += poly([P(bx, by + i * 0.25, 0.85), P(bx + 0.8, by + i * 0.25, 0.85), P(bx + 0.8, by + (i + 1) * 0.25, 0.81), P(bx, by + (i + 1) * 0.25, 0.81)], col, 1.8)
    o += poly([P(bx, by + 0.75, 0.81), P(bx + 0.8, by + 0.75, 0.81), P(bx + 0.8, by + 0.75, 0.68), P(bx, by + 0.75, 0.68)], farve, 1.8)
    return o


def b_markedsplads():
    o = byg_skygge(0.04, 0.04, 2, 2, 0.12)
    o += polyn([P(0.1, 0.1), P(1.9, 0.1), P(1.9, 1.9), P(0.1, 1.9)], "#e8d3a8", f'stroke="{INK}" stroke-width="2"')
    # brosten
    for (gx, gy) in ((1.3, 1.2), (1.6, 1.5), (1.2, 1.7), (0.5, 1.75), (1.75, 1.0)):
        p = P(gx, gy)
        o += f'<ellipse cx="{f1(p[0])}" cy="{f1(p[1])}" rx="6" ry="3" fill="#d6bd8c" stroke="#b89c6a" stroke-width="1.2"/>'
    for (sx0, sy0, c) in [(0.2, 0.2, C["red"]), (1.05, 0.2, C["blue"]), (0.2, 1.05, C["gold"])]:
        o += bod(sx0, sy0, c)
    a = P(1.5, 1.5)
    o += u_donkey(a[0], a[1] + 6, 0.8)
    return o


def tegn(skriv):
    skriv("bygninger/markedsplads", "markedsplads", b_markedsplads(), (-74, -118, 148, 192))
    vb = (-30, -62, 70, 70)
    skriv("bygninger/markedsplads", "aesel-0", u_donkey(0, 0, 1), vb)
    skriv("bygninger/markedsplads", "aesel-1", f'<g transform="translate(0,-2)">{u_donkey(0, 0, 1)}</g>', vb)
