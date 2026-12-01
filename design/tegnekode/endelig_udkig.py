"""
Udkigstårnet i endelig stil (fase 6l), fra designudkastet: et højt tårn af træ på fire ben, med en platform,
en guldklokke og et spidst tag med flag i holdets farve. Kaldes fra endelig.py. Anker i det øverste hjørne af ternet.
"""
from art import C, INK, P, box, pyramid, flag
from endelig import f1, path, line

BEN_TOP = 2.6


def ben(x0, y0, z0, x1, y1, z1, farve=None):
    a, b = P(x0, y0, z0), P(x1, y1, z1)
    o = line(a, b, INK, 8)
    return o + line(a, b, farve or C["wood"], 4.5)


def klokke(x, y, s=1.0):
    o = f'<g transform="translate({f1(x)},{f1(y)}) scale({s})">'
    o += line((0, -20), (0, -15), INK, 3)
    o += f'<path d="M-10,0 q0,-17 10,-17 q10,0 10,17 q2,1 2,3 h-24 q0,-2 2,-3 Z" fill="{C["gold"]}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
    o += path("M-5,-6 q0,-6 4,-8", "none", "#ffffff", 2.2, 'opacity="0.6"')
    o += f'<circle cx="0" cy="5" r="3.2" fill="{INK}"/>'
    return o + "</g>"


def b_udkigstaarn(team="blue"):
    col = C[team]
    cx, cy = 0.5, 0.5
    sx, sy = P(cx, cy)
    o = f'<ellipse cx="{f1(sx)}" cy="{f1(sy + 3)}" rx="32" ry="15" fill="#000" opacity="0.18"/>'
    hjoerner = [(0.15, 0.15), (0.85, 0.15), (0.15, 0.85), (0.85, 0.85)]
    top = lambda dx, dy: (0.5 + (dx - 0.5) * 0.6, 0.5 + (dy - 0.5) * 0.6)
    # de bageste ben først, så krydsene, så de forreste ben
    for (dx, dy) in hjoerner[:2]:
        o += ben(dx, dy, 0, *top(dx, dy), BEN_TOP, C["woodM"])
    o += ben(0.15, 0.85, 0.5, 0.85, 0.85, 1.6, C["woodM"]) + ben(0.85, 0.85, 0.5, 0.15, 0.85, 1.6, C["woodM"])
    o += ben(0.85, 0.15, 0.5, 0.85, 0.85, 1.6, C["woodM"]) + ben(0.85, 0.85, 0.5, 0.85, 0.15, 1.6, C["woodM"])
    for (dx, dy) in hjoerner[2:]:
        o += ben(dx, dy, 0, *top(dx, dy), BEN_TOP)
    # platformen med rækværk
    o += box(0.12, 0.12, 0.76, 0.76, BEN_TOP, 0.22, C["wood"], C["wood"], C["woodM"])
    # stolper og rækværk foran klokken
    for (gx, gy) in [(0.14, 0.86), (0.86, 0.86), (0.86, 0.14)]:
        o += line(P(gx, gy, BEN_TOP + 0.22), P(gx, gy, BEN_TOP + 1.3), INK, 4)
        o += line(P(gx, gy, BEN_TOP + 0.22), P(gx, gy, BEN_TOP + 1.3), C["woodM"], 2)
    for (a, b) in [((0.14, 0.86), (0.86, 0.86)), ((0.86, 0.86), (0.86, 0.14))]:
        o += line(P(*a, BEN_TOP + 0.6), P(*b, BEN_TOP + 0.6), INK, 5) + line(P(*a, BEN_TOP + 0.6), P(*b, BEN_TOP + 0.6), C["wood"], 2.6)
    # klokken hænger under taget, foran rækværket, så den kan ses
    kx, ky = P(cx, cy, BEN_TOP + 0.75)
    o += line((kx, ky - 30), (kx, ky - 12), INK, 3)
    o += klokke(kx, ky + 4, 1.35)
    # taget og flaget i holdets farve
    o += pyramid(0.06, 0.06, 0.88, 0.88, BEN_TOP + 1.3, 0.7, col, C[team + "D"])
    fx, fy = P(cx, cy, BEN_TOP + 2.05)
    o += flag(round(fx, 1), round(fy, 1), col, 22)
    # lydbølger fra klokken
    o += path(f"M{f1(kx + 24)},{f1(ky - 14)} q6,8 0,16 M{f1(kx + 30)},{f1(ky - 18)} q9,12 0,24", "none", INK, 1.8, 'opacity="0.55"')
    return o


def tegn(skriv):
    vb = (-46, -170, 92, 210)
    skriv("bygninger/udkigstaarn", "udkigstaarn", b_udkigstaarn("blue"), vb)
    skriv("bygninger/udkigstaarn", "udkigstaarn-fjende", b_udkigstaarn("red"), vb)
