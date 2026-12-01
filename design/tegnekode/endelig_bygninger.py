"""
Bygningerne i endelig stil (fase 6): hus, mølle, kaserne, tårn, mur, voldgrav og fjendeport.
Kaldes fra endelig.py. Anker (0, 0) er det øverste hjørne af bygningens første tern, som P(0, 0) i art.py.
"""
import math

from art import C, INK, P, ZH, box, cone, cyl, flag, gable, poly, polyn, pyramid, door, window, star
from endelig import f1, line, path, murfuger_venstre, murfuger_hoejre, taarn

# Retningerne på kortet, set på skærmen: nv = kol - 1, no = raek - 1, so = kol + 1, sv = raek + 1.
RETNINGER = ("nv", "no", "so", "sv")


def skygge(x, y, w, d, op=0.16):
    return polyn([P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)], "#000", f'opacity="{op}"')


def firkant(a, b, c, d, fill, sw=2.2):
    return poly([a, b, c, d], fill, sw)


def roeg(x, y):
    """En lille røgsky over en skorsten."""
    o = ""
    for i, (dx, dy, r) in enumerate([(0, 0, 3.5), (4, -7, 4.5), (1, -15, 5.5)]):
        o += f'<circle cx="{f1(x + dx)}" cy="{f1(y + dy)}" r="{r}" fill="#f4f4f4" stroke="#8a8078" stroke-width="1.4" opacity="{1 - i * 0.12:.2f}"/>'
    return o


def tagsten(x, y, w, d, z, rh, raekker, col):
    """Rækker af tagsten (linjer parallelt med kippen) på den forreste tagflade af gable()."""
    o = ""
    for i in range(1, raekker):
        t = i / raekker
        yy = y + d - t * d / 2
        zz = z + t * rh
        o += line(P(x + 0.03, yy, zz), P(x + w - 0.03, yy, zz), col, 1.6)
    # små lodrette fuger, forskudt række for række
    for i in range(raekker):
        t0, t1 = i / raekker, (i + 1) / raekker
        n = int(w / 0.16)
        for k in range(n):
            gx = x + (k + (0.5 if i % 2 else 0.0) + 0.5) * w / n
            if gx > x + w - 0.04:
                continue
            a = P(gx, y + d - t0 * d / 2, z + t0 * rh)
            b = P(gx, y + d - t1 * d / 2, z + t1 * rh)
            o += line(a, b, col, 1.2, 0.7)
    return o


def planker_venstre(x0, x1, y, z0, z1, col, n=5):
    """Vandrette planker på en flade, der vender ned til venstre."""
    o = ""
    for i in range(1, n):
        z = z0 + (z1 - z0) * i / n
        o += line(P(x0 + 0.02, y, z), P(x1 - 0.02, y, z), col, 1.4)
    return o


def planker_hoejre(y0, y1, x, z0, z1, col, n=5):
    o = ""
    for i in range(1, n):
        z = z0 + (z1 - z0) * i / n
        o += line(P(x, y0 + 0.02, z), P(x, y1 - 0.02, z), col, 1.4)
    return o


def vindue_venstre(gx, gy, z, at, w=0.2, h=0.26, glas="#9fe0ff", karm=None):
    """Et vindue med sprosser og en lys stribe på en flade, der vender ned til venstre."""
    karm = karm or C["woodD"]
    a, b = P(gx + at - w / 2, gy, z), P(gx + at + w / 2, gy, z)
    c, d = P(gx + at + w / 2, gy, z + h), P(gx + at - w / 2, gy, z + h)
    o = poly([a, b, c, d], glas, 2)
    m1, m2 = P(gx + at, gy, z), P(gx + at, gy, z + h)
    o += line(m1, m2, karm, 1.6)
    o += line(P(gx + at - w / 2, gy, z + h / 2), P(gx + at + w / 2, gy, z + h / 2), karm, 1.6)
    o += line(P(gx + at - w * 0.35, gy, z + h * 0.62), P(gx + at - w * 0.12, gy, z + h * 0.88), "#ffffff", 1.6, 0.7)
    return o


def vindue_hoejre(gx, gy, z, at, w=0.2, h=0.26, glas="#9fe0ff", karm=None):
    karm = karm or C["woodD"]
    a, b = P(gx, gy + at - w / 2, z), P(gx, gy + at + w / 2, z)
    c, d = P(gx, gy + at + w / 2, z + h), P(gx, gy + at - w / 2, z + h)
    o = poly([a, b, c, d], glas, 2)
    o += line(P(gx, gy + at, z), P(gx, gy + at, z + h), karm, 1.6)
    o += line(P(gx, gy + at - w / 2, z + h / 2), P(gx, gy + at + w / 2, z + h / 2), karm, 1.6)
    return o


def blomsterkasse_hoejre(gx, gy, z, at, w=0.24):
    o = box(gx, gy + at - w / 2, 0.05, w, z - 0.07, 0.07, C["woodM"], C["wood"], C["woodM"], 1.6)
    for i, farve in enumerate(["#ff5a7a", "#ffe14d", "#ff5a7a"]):
        p = P(gx + 0.03, gy + at - w / 2 + (i + 0.5) * w / 3, z + 0.02)
        o += f'<circle cx="{f1(p[0])}" cy="{f1(p[1] - 1)}" r="2.6" fill="{farve}" stroke="{INK}" stroke-width="1.2"/>'
    return o


def doer_venstre(gx, gy, z, at, w, h, col):
    """En dør med bue, planker, beslag og håndtag på en flade, der vender ned til venstre."""
    o = door(gx, gy, z, "left", w, h, col, at=at)
    for t in (-0.3, 0.0, 0.3):
        o += line(P(gx + at + t * w * 0.9, gy, z + 0.02), P(gx + at + t * w * 0.9, gy, z + h * 0.92), "#55331a", 1.2, 0.8)
    for zz in (0.25, 0.65):
        o += line(P(gx + at - w * 0.45, gy, z + h * zz), P(gx + at + w * 0.45, gy, z + h * zz), "#5b5148", 1.8)
    p = P(gx + at + w * 0.28, gy, z + h * 0.45)
    o += f'<circle cx="{f1(p[0])}" cy="{f1(p[1])}" r="1.8" fill="{C["gold"]}" stroke="{INK}" stroke-width="1"/>'
    return o


def trappesten(gx, gy, at, w):
    a, b = P(gx + at - w / 2 - 0.03, gy), P(gx + at + w / 2 + 0.03, gy)
    c, d = P(gx + at + w / 2 + 0.03, gy + 0.1), P(gx + at - w / 2 - 0.03, gy + 0.1)
    return poly([a, b, c, d], C["stone"], 1.8)


def busk_lille(x, y, s=1.0, baer=False):
    o = f'<g transform="translate({f1(x)},{f1(y)}) scale({s})">'
    form = "M-10,0 C-13,-7 -6,-13 0,-10 C5,-14 13,-8 10,0 Z"
    o += path(form, C["leafD"], None)
    o += path("M-8,-3 C-9,-8 -4,-11 0,-8 C3,-11 7,-9 7,-6", "none", "#3f9a36", 3)
    o += path(form, "none", INK, 2)
    if baer:
        o += f'<circle cx="-4" cy="-6" r="2" fill="#e84a8a"/><circle cx="4" cy="-4" r="2" fill="#e84a8a"/>'
    return o + "</g>"


# ------------------------------------------------------------------ huset (1 x 1)

def b_hus():
    o = skygge(0.04, 0.06, 1, 1)
    x0, y0, w, d = 0.1, 0.16, 0.8, 0.68
    x1, y1 = x0 + w, y0 + d
    # stensokkel
    o += box(x0 - 0.03, y0 - 0.03, w + 0.06, d + 0.06, 0, 0.09, C["stoneM"], C["stone"], C["stoneM"], 2)
    z0, z1 = 0.09, 0.82
    # pudsede vægge
    o += box(x0, y0, w, d, z0, z1 - z0, C["plaster"], C["plaster"], C["plasterM"])
    # bindingsværk: stolper, løsholt og skråbånd på begge synlige flader
    bj = C["woodM"]
    for t in (0.0, 0.34, 0.66, 1.0):
        o += line(P(x0 + w * t, y1, z0), P(x0 + w * t, y1, z1), bj, 3)
    o += line(P(x0, y1, z0 + 0.36), P(x0 + w * 0.34, y1, z0 + 0.36), bj, 2.6)
    o += line(P(x0 + w * 0.66, y1, z0 + 0.36), P(x1, y1, z0 + 0.36), bj, 2.6)
    o += line(P(x0, y1, z1 - 0.02), P(x1, y1, z1 - 0.02), bj, 3)
    o += line(P(x0 + w * 0.66, y1, z0 + 0.36), P(x1, y1, z1 - 0.04), bj, 2.4)
    for t in (0.0, 0.5, 1.0):
        o += line(P(x1, y0 + d * t, z0), P(x1, y0 + d * t, z1), bj, 3)
    o += line(P(x1, y0, z0 + 0.36), P(x1, y1, z0 + 0.36), bj, 2.6)
    o += line(P(x1, y0, z1 - 0.02), P(x1, y1, z1 - 0.02), bj, 3)
    # dør med trappesten, og vinduer
    o += trappesten(x0, y1, 0.5 * w, 0.2)
    o += doer_venstre(x0, y1, z0, 0.5 * w, 0.2, 0.44, C["woodD"])
    o += vindue_venstre(x0, y1, z0 + 0.38, 0.84 * w, 0.14, 0.18)
    o += vindue_hoejre(x1, y0, z0 + 0.12, 0.25 * d, 0.18, 0.2)
    o += blomsterkasse_hoejre(x1, y0, z0 + 0.12, 0.25 * d, 0.2)
    o += vindue_hoejre(x1, y0, z0 + 0.12, 0.75 * d, 0.18, 0.2)
    # skorsten bagved taget, med røg
    o += box(x0 + 0.1, y0 + 0.12, 0.14, 0.14, z1, 0.62, C["stoneM"], C["stone"], C["stoneD"], 2)
    o += box(x0 + 0.08, y0 + 0.1, 0.18, 0.18, z1 + 0.62, 0.06, C["stoneD"], C["stoneM"], C["stoneD"], 1.8)
    top = P(x0 + 0.17, y0 + 0.19, z1 + 0.7)
    o += roeg(top[0], top[1] - 6)
    # taget med tagsten og lys kant
    gx, gy, gw, gd, rh = x0 - 0.05, y0 - 0.05, w + 0.1, d + 0.1, 0.5
    o += gable(gx, gy, gw, gd, z1, rh, C["roof"], C["roofD"], C["plasterM"])
    o += tagsten(gx, gy, gw, gd, z1, rh, 4, C["roofD"])
    o += line(P(gx + 0.02, gy + gd / 2, z1 + rh), P(gx + gw - 0.02, gy + gd / 2, z1 + rh), "#ffffff", 2, 0.35)
    # gavlens bjælke og et lille rundt vindue
    a, b = P(gx + gw, gy + 0.04, z1), P(gx + gw, gy + gd - 0.04, z1)
    o += line(a, b, bj, 3)
    c = P(gx + gw, gy + gd / 2, z1 + 0.2)
    o += f'<ellipse cx="{f1(c[0])}" cy="{f1(c[1])}" rx="4" ry="5" fill="#ffe58a" stroke="{INK}" stroke-width="1.8"/>'
    # en lille busk ved hjørnet
    b = P(x0 - 0.02, y1 + 0.08)
    o += busk_lille(b[0] - 2, b[1], 0.9, True)
    return o


# ------------------------------------------------------------------ tårnet (1 x 1)

def b_taarn(team="blue"):
    col, colD = C[team], C[team + "D"]
    cx, cy = 0.5, 0.5
    sx, sy = P(cx, cy)
    o = f'<ellipse cx="{f1(sx)}" cy="{f1(sy + 3)}" rx="30" ry="14" fill="#000" opacity="0.18"/>'
    # stensokkel
    o += cyl(cx, cy, 0.4, 0, 0.12, C["stoneM"], C["stone"], C["stoneD"], 2.2)
    h = 1.55
    o += cyl(cx, cy, 0.33, 0.12, h, C["stone"], C["stoneM"], C["stoneM"])
    rx = 0.33 * 45.25
    for k in range(1, 6):
        yv = sy - 0.12 * ZH - k * h * ZH / 6 + 8
        off = 4 if k % 2 else -4
        o += f'<path d="M{f1(sx - rx * 0.7 + off)},{f1(yv)} h{f1(rx * 0.4)} M{f1(sx + rx * 0.05 + off)},{f1(yv + 2.5)} h{f1(rx * 0.45)}" stroke="{C["stoneD"]}" stroke-width="1.6" stroke-linecap="round"/>'
    # dør og skydeskår
    d0 = P(cx, cy, 0.12)
    o += f'<path d="M{f1(d0[0] - 6)},{f1(d0[1] + 12)} v-14 q6,-8 12,0 v14 Z" fill="{C["woodD"]}" stroke="{INK}" stroke-width="2"/>'
    o += line((d0[0], d0[1] + 12), (d0[0], d0[1] - 6), "#55331a", 1.2)
    for (dz, dx) in [(0.85, -4), (1.3, 5)]:
        p = P(cx, cy, dz)
        o += f'<rect x="{f1(p[0] + dx - 2.5)}" y="{f1(p[1])}" width="5" height="11" rx="2.5" fill="{INK}"/>'
    # udkragning og tinder
    zt = 0.12 + h
    o += cyl(cx, cy, 0.41, zt, 0.16, C["stoneM"], C["stone"], C["stoneD"], 2.2)
    tx, ty = P(cx, cy, zt + 0.16)
    for i in range(5):
        t = math.pi * (0.1 + 0.2 * i)
        px, py = tx - 0.41 * 45.25 * math.cos(t), ty + 0.41 * 22.6 * math.sin(t)
        o += f'<rect x="{f1(px - 4)}" y="{f1(py - 8)}" width="8" height="9" rx="1.5" fill="{C["stone"]}" stroke="{INK}" stroke-width="1.8"/>'
    # spidst tag i holdets farve med en lys stribe og flag
    o += cone(cx, cy, 0.44, zt + 0.22, 1.05, col, colD)
    a, b = P(cx, cy, zt + 0.22), P(cx, cy, zt + 1.27)
    o += line((a[0] - 0.44 * 45.25 * 0.55, a[1] + 2), (b[0] - 1, b[1] + 6), "#ffffff", 2.4, 0.35)
    o += flag(b[0], b[1] + 2, col, 20)
    # pile i et lille stativ ved foden
    p = P(0.2, 0.9)
    o += f'<rect x="{f1(p[0] - 4)}" y="{f1(p[1] - 12)}" width="8" height="12" rx="2" fill="{C["woodM"]}" stroke="{INK}" stroke-width="1.8"/>'
    o += f'<path d="M{f1(p[0] - 2)},{f1(p[1] - 12)} l-2,-7 M{f1(p[0] + 2)},{f1(p[1] - 12)} l1,-8" stroke="{INK}" stroke-width="1.6" stroke-linecap="round"/>'
    o += f'<path d="M{f1(p[0] - 4)},{f1(p[1] - 19)} l-1,-3 l3,1 Z M{f1(p[0] + 3)},{f1(p[1] - 20)} l0,-3 l2,2 Z" fill="{C["red"]}" stroke="{INK}" stroke-width="1"/>'
    return o


# ------------------------------------------------------------------ møllen (2 x 2)

def vinge(a, col_sejl="#fff8e8"):
    """En møllevinge, drejet a grader om navet."""
    o = f'<g transform="rotate({a})">'
    o += f'<rect x="-3.5" y="-64" width="7" height="60" rx="2" fill="{C["woodM"]}" stroke="{INK}" stroke-width="2"/>'
    o += f'<rect x="3.5" y="-62" width="17" height="46" rx="2" fill="{col_sejl}" stroke="{INK}" stroke-width="2"/>'
    for yy in (-51, -40, -29):
        o += f'<line x1="3.5" y1="{yy}" x2="20.5" y2="{yy}" stroke="{C["woodM"]}" stroke-width="1.6"/>'
    o += f'<line x1="12" y1="-62" x2="12" y2="-16" stroke="{C["plasterM"]}" stroke-width="1.4"/>'
    return o + "</g>"


def melsaek(x, y, s=1.0):
    o = f'<g transform="translate({f1(x)},{f1(y)}) scale({s})">'
    o += path("M-8,0 Q-11,-12 -5,-16 L5,-16 Q11,-12 8,0 Q0,3 -8,0 Z", "#f3e6c8")
    o += path("M-5,-16 q5,-4 10,0", "none", "#c9b48a", 2)
    o += f'<path d="M-3,-8 l3,-3 l3,3 l-3,3 Z" fill="{C["gold"]}" stroke="{INK}" stroke-width="1"/>'
    return o + "</g>"


def b_moelle():
    o = skygge(0.05, 0.05, 2, 2, 0.14)
    # en lille grussti rundt om
    o += polyn([P(0.25, 0.25), P(1.75, 0.25), P(1.75, 1.75), P(0.25, 1.75)], "#d9c193", f'stroke="{INK}" stroke-width="1.6" opacity="0.9"')
    cx, cy = 1.0, 1.0
    # stensokkel og kroppen
    o += cyl(cx, cy, 0.66, 0, 0.22, C["stoneM"], C["stone"], C["stoneD"])
    sx, sy = P(cx, cy, 0)
    for (dx, dy) in [(-22, 6), (-6, 9), (12, 7), (26, 2)]:
        o += f'<path d="M{f1(sx + dx)},{f1(sy + dy - 5)} v-1" stroke="{C["stoneD"]}" stroke-width="1.6"/>'
    o += cyl(cx, cy, 0.56, 0.22, 1.55, C["plaster"], C["plasterM"], C["plasterM"])
    # dør og vinduer
    dp = P(cx, cy, 0.22)
    o += f'<path d="M{f1(dp[0] - 9)},{f1(dp[1] + 12)} v-22 q9,-10 18,0 v22 Z" fill="{C["woodD"]}" stroke="{INK}" stroke-width="2.2"/>'
    o += line((dp[0], dp[1] + 12), (dp[0], dp[1] - 14), "#55331a", 1.4)
    o += f'<circle cx="{f1(dp[0] + 5)}" cy="{f1(dp[1] - 1)}" r="1.6" fill="{C["gold"]}"/>'
    for (dz, dx) in [(1.05, -14), (1.25, 12)]:
        p = P(cx, cy, dz)
        o += f'<rect x="{f1(p[0] + dx - 5)}" y="{f1(p[1])}" width="10" height="12" rx="5" fill="#9fe0ff" stroke="{INK}" stroke-width="2"/>'
        o += line((p[0] + dx, p[1]), (p[0] + dx, p[1] + 12), C["woodD"], 1.4)
    # lister af træ
    for zz in (0.75, 1.3):
        a = P(cx, cy, zz)
        o += f'<path d="M{f1(a[0] - 0.56 * 45.25)},{f1(a[1])} A{f1(0.56 * 45.25)},{f1(0.56 * 22.6)} 0 0 0 {f1(a[0] + 0.56 * 45.25)},{f1(a[1])}" fill="none" stroke="{C["plasterM"]}" stroke-width="2"/>'
    # taget: rundt med spån og en lille kugle på toppen
    zt = 0.22 + 1.55
    o += cyl(cx, cy, 0.62, zt, 0.1, C["roofD"], C["roof"], C["roofD"], 2.2)
    o += cone(cx, cy, 0.64, zt + 0.1, 0.95, C["roof"], C["roofD"])
    ap = P(cx, cy, zt + 1.05)
    for k in (0.35, 0.65):
        a = P(cx, cy, zt + 0.1 + 0.95 * k)
        r = 0.64 * (1 - k)
        o += f'<path d="M{f1(a[0] - r * 45.25)},{f1(a[1])} A{f1(r * 45.25)},{f1(r * 22.6)} 0 0 0 {f1(a[0] + r * 45.25)},{f1(a[1])}" fill="none" stroke="{C["roofD"]}" stroke-width="1.8"/>'
    o += f'<circle cx="{f1(ap[0])}" cy="{f1(ap[1] - 2)}" r="4" fill="{C["gold"]}" stroke="{INK}" stroke-width="1.8"/>'
    # vingerne på navet, der stikker ud mod højre
    hx, hy = P(cx + 0.42, cy + 0.42, 1.72)
    o += f'<g transform="translate({f1(hx)},{f1(hy)}) rotate(45) scale(0.86)">'
    for a in (0, 90, 180, 270):
        o += vinge(a)
    o += f'<circle r="8" fill="{C["woodD"]}" stroke="{INK}" stroke-width="2.5"/><circle r="3" fill="{C["gold"]}"/>'
    o += "</g>"
    # melsække ved døren
    p = P(0.45, 1.78)
    o += melsaek(p[0] - 4, p[1] + 2, 0.9) + melsaek(p[0] + 8, p[1] + 6, 0.8)
    p = P(1.75, 1.55)
    o += busk_lille(p[0], p[1], 1.0, False)
    return o


# ------------------------------------------------------------------ kasernen (2 x 2)

def skydeskive(x, y):
    o = f'<line x1="{f1(x)}" y1="{f1(y)}" x2="{f1(x)}" y2="{f1(y - 20)}" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
    o += f'<line x1="{f1(x)}" y1="{f1(y)}" x2="{f1(x)}" y2="{f1(y - 20)}" stroke="{C["woodM"]}" stroke-width="2.5" stroke-linecap="round"/>'
    for r, farve in [(11, "#ffffff"), (7.5, C["red"]), (4, "#ffffff"), (1.6, C["red"])]:
        o += f'<ellipse cx="{f1(x)}" cy="{f1(y - 26)}" rx="{r}" ry="{r * 1.08:.1f}" fill="{farve}" stroke="{INK}" stroke-width="{1.8 if r > 2 else 0}"/>'
    o += f'<path d="M{f1(x + 14)},{f1(y - 34)} L{f1(x + 2)},{f1(y - 27)}" stroke="{INK}" stroke-width="1.8"/>'
    o += f'<path d="M{f1(x + 14)},{f1(y - 34)} l3,-3 m-3,3 l4,0" stroke="{C["red"]}" stroke-width="2" stroke-linecap="round"/>'
    return o


def vaabenstativ(x, y):
    o = f'<rect x="{f1(x - 12)}" y="{f1(y - 6)}" width="24" height="5" rx="2" fill="{C["woodM"]}" stroke="{INK}" stroke-width="1.8"/>'
    for i, dx in enumerate((-7, 0, 7)):
        if i == 1:
            o += f'<path d="M{f1(x + dx)},{f1(y - 4)} L{f1(x + dx)},{f1(y - 30)} l-4,-4 h8 l-4,4" fill="#cfd6e0" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>'
        else:
            o += f'<rect x="{f1(x + dx - 2)}" y="{f1(y - 30)}" width="4" height="27" rx="1" fill="#eef2f7" stroke="{INK}" stroke-width="1.6"/>'
            o += f'<rect x="{f1(x + dx - 5)}" y="{f1(y - 12)}" width="10" height="3.5" rx="1.5" fill="{C["gold"]}" stroke="{INK}" stroke-width="1.2"/>'
    o += f'<rect x="{f1(x - 14)}" y="{f1(y - 22)}" width="28" height="4" rx="2" fill="{C["wood"]}" stroke="{INK}" stroke-width="1.6"/>'
    return o


def b_kaserne(team="blue"):
    col, colD = C[team], C[team + "D"]
    o = skygge(0.04, 0.04, 2, 2, 0.15)
    # gårdsplads af stampet jord
    o += polyn([P(0.08, 1.3), P(1.92, 1.3), P(1.92, 1.95), P(0.08, 1.95)], "#d9c193", f'stroke="{INK}" stroke-width="1.6"')
    x0, y0, w, d = 0.22, 0.2, 1.56, 1.1
    x1, y1 = x0 + w, y0 + d
    o += box(x0 - 0.04, y0 - 0.04, w + 0.08, d + 0.08, 0, 0.1, C["stoneM"], C["stone"], C["stoneM"], 2)
    z0, z1 = 0.1, 0.92
    o += box(x0, y0, w, d, z0, z1 - z0, C["wood"], C["wood"], C["woodM"])
    o += planker_venstre(x0, x1, y1, z0, z1, C["woodD"], 5)
    o += planker_hoejre(y0, y1, x1, z0, z1, "#5f3518", 5)
    # hjørnestolper
    for t in (0.0, 1.0):
        o += line(P(x0 + w * t, y1, z0), P(x0 + w * t, y1, z1), C["woodD"], 4)
    o += line(P(x1, y0, z0), P(x1, y0, z1), C["woodD"], 4)
    # dobbeltdør med jernbånd
    o += trappesten(x0, y1, 0.55 * w, 0.42)
    o += doer_venstre(x0, y1, z0, 0.55 * w, 0.42, 0.56, C["woodD"])
    a, b = P(x0 + 0.55 * w, y1, z0), P(x0 + 0.55 * w, y1, z0 + 0.5)
    o += line(a, b, INK, 1.6)
    # vinduer
    o += vindue_venstre(x0, y1, z0 + 0.3, 0.2 * w, 0.2, 0.22)
    o += vindue_venstre(x0, y1, z0 + 0.3, 0.86 * w, 0.2, 0.22)
    o += vindue_hoejre(x1, y0, z0 + 0.3, 0.3 * d, 0.2, 0.22)
    # tag i holdets farve
    gx, gy, gw, gd, rh = x0 - 0.06, y0 - 0.06, w + 0.12, d + 0.12, 0.55
    o += gable(gx, gy, gw, gd, z1, rh, col, colD, C["wood"])
    o += tagsten(gx, gy, gw, gd, z1, rh, 4, colD)
    o += line(P(gx + 0.03, gy + gd / 2, z1 + rh), P(gx + gw - 0.03, gy + gd / 2, z1 + rh), "#ffffff", 2.2, 0.35)
    # gavlens planker og et skjold med to sværd
    o += planker_hoejre(gy + 0.1, gy + gd - 0.1, gx + gw, z1, z1 + rh * 0.5, C["woodM"], 3)
    s = P(gx + gw, gy + gd / 2, z1 + 0.22)
    o += f'<path d="M{f1(s[0] - 10)},{f1(s[1] - 12)} h20 v8 q0,10 -10,14 q-10,-4 -10,-14 Z" fill="{col}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
    o += f'<path d="M{f1(s[0] - 6)},{f1(s[1] + 4)} l12,-12 M{f1(s[0] + 6)},{f1(s[1] + 4)} l-12,-12" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>'
    # flag på kippen
    fp = P(gx + gw * 0.25, gy + gd / 2, z1 + rh)
    o += flag(fp[0], fp[1] + 1, col, 22)
    # skydeskive og våbenstativ på gårdspladsen
    p = P(1.92, 0.95)
    o += skydeskive(p[0], p[1] + 4)
    p = P(0.22, 1.66)
    o += vaabenstativ(p[0], p[1] + 4)
    return o


# ------------------------------------------------------------------ muren (1 x 1, sætter sig sammen med naboerne)

MUR_H = 0.72
MUR_T = 0.36  # murens tykkelse


def murstykke(x, y, w, d, z0, h, langs):
    """Et stykke mur med stenfuger og tinder. langs = 'x' eller 'y'."""
    o = box(x, y, w, d, z0, h, C["stone"], C["stone"], C["stoneM"])
    o += murfuger_venstre(x, x + w, y + d, z0, z0 + h, C["stoneD"], 3) if w > 0.5 else ""
    o += murfuger_hoejre(y, y + d, x + w, z0, z0 + h, "#a69e90", 3) if d > 0.5 else ""
    # tinder ovenpå
    if langs == "x":
        n = max(1, round(w / 0.25))
        for i in range(n):
            t = x + (i + 0.5) * w / n - 0.06
            o += box(t, y, 0.12, d, z0 + h, 0.14, C["stone"], C["stone"], C["stoneM"], 1.8)
    else:
        n = max(1, round(d / 0.25))
        for i in range(n):
            t = y + (i + 0.5) * d / n - 0.06
            o += box(x, t, w, 0.12, z0 + h, 0.14, C["stone"], C["stone"], C["stoneM"], 1.8)
    return o


def mos(gx, gy, z):
    m = P(gx, gy, z)
    return f'<path d="M{f1(m[0] - 5)},{f1(m[1])} q3,-6 7,-3 q4,-3 6,3 Z" fill="{C["leaf"]}" stroke="{INK}" stroke-width="1.4"/>'


def b_mur(arme):
    """arme: de retninger (nv, no, so, sv), hvor der er mur på nabotern."""
    a0, a1 = 0.5 - MUR_T / 2, 0.5 + MUR_T / 2
    o = ""
    lige_x = set(arme) in ({"nv", "so"}, set())
    lige_y = set(arme) == {"no", "sv"}
    if lige_x:
        o += polyn([P(0, a0 - 0.06), P(1, a0 - 0.06), P(1, a1 + 0.1), P(0, a1 + 0.1)], "#000", 'opacity="0.14"')
        o += murstykke(0, a0, 1, MUR_T, 0, MUR_H, "x")
        o += mos(0.3, a1, 0.05)
        return o
    if lige_y:
        o += polyn([P(a0 - 0.06, 0), P(a1 + 0.1, 0), P(a1 + 0.1, 1), P(a0 - 0.06, 1)], "#000", 'opacity="0.14"')
        o += murstykke(a0, 0, MUR_T, 1, 0, MUR_H, "y")
        o += mos(a1, 0.7, 0.05)
        return o
    # et hjørne, en ende eller et kryds: en stolpe i midten, lidt højere end muren, og en arm mod hver nabo
    p0, p1 = 0.3, 0.7
    hp = MUR_H + 0.1
    o += polyn([P(p0 - 0.05, p0 - 0.05), P(p1 + 0.08, p0 - 0.05), P(p1 + 0.08, p1 + 0.08), P(p0 - 0.05, p1 + 0.08)], "#000", 'opacity="0.14"')
    if "nv" in arme:
        o += murstykke(0, a0, p0, MUR_T, 0, MUR_H, "x")
    if "no" in arme:
        o += murstykke(a0, 0, MUR_T, p0, 0, MUR_H, "y")
    o += box(p0, p0, p1 - p0, p1 - p0, 0, hp, C["stone"], C["stone"], C["stoneM"])
    o += murfuger_venstre(p0, p1, p1, 0, hp, C["stoneD"], 3)
    o += murfuger_hoejre(p0, p1, p1, 0, hp, "#a69e90", 3)
    for (gx, gy) in [(p0, p0), (p1 - 0.13, p0), (p0, p1 - 0.13), (p1 - 0.13, p1 - 0.13)]:
        o += box(gx, gy, 0.13, 0.13, hp, 0.14, C["stone"], C["stone"], C["stoneM"], 1.8)
    if "so" in arme:
        o += murstykke(p1, a0, 1 - p1, MUR_T, 0, MUR_H, "x")
    if "sv" in arme:
        o += murstykke(a0, p1, MUR_T, 1 - p1, 0, MUR_H, "y")
    o += mos(p0 + 0.1, p1, 0.04)
    return o


# ------------------------------------------------------------------ voldgraven (1 x 1, sætter sig sammen med naboerne)

def b_voldgrav(arme):
    """Jordbanker med vand i midten og en kanal mod hver nabo med voldgrav. Ternet deles i 3 x 3 felter."""
    o = polyn([P(0, 0), P(1, 0), P(1, 1), P(0, 1)], "#b5834f")
    o += polyn([P(0.04, 0.04), P(0.96, 0.04), P(0.96, 0.96), P(0.04, 0.96)], "#9b6a3c")
    g = (0.0, 0.22, 0.78, 1.0)
    lige_x = set(arme) in ({"nv", "so"}, set())
    lige_y = set(arme) == {"no", "sv"}
    if lige_x:
        felter = {(0, 1), (1, 1), (2, 1)}
    elif lige_y:
        felter = {(1, 0), (1, 1), (1, 2)}
    else:
        felter = {(1, 1)}
        felter |= {f for r, f in [("nv", (0, 1)), ("so", (2, 1)), ("no", (1, 0)), ("sv", (1, 2))] if r in arme}

    def vand(i, j):
        # felter uden for ternet fortsætter hos naboen, når kanalen går derud
        if i < 0 or i > 2 or j < 0 or j > 2:
            return False
        return (i, j) in felter

    def kant(i, j, di, dj):
        """Er der vand på den anden side af kanten, eller går kanalen ud over ternets kant?"""
        ni, nj = i + di, j + dj
        if ni < 0 or ni > 2 or nj < 0 or nj > 2:
            return True
        return vand(ni, nj)

    dyb, mid, lys = "#6f4524", C["water2"], C["water"]
    for (i, j) in felter:
        o += polyn([P(g[i], g[j]), P(g[i + 1], g[j]), P(g[i + 1], g[j + 1]), P(g[i], g[j + 1])], dyb, f'stroke="{dyb}" stroke-width="1"')
    for (i, j) in felter:
        x0 = g[i] + (0 if kant(i, j, -1, 0) else 0.07)
        y0 = g[j] + (0 if kant(i, j, 0, -1) else 0.07)
        x1 = g[i + 1] - (0 if kant(i, j, 1, 0) else 0.02)
        y1 = g[j + 1] - (0 if kant(i, j, 0, 1) else 0.02)
        o += polyn([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], lys, f'stroke="{lys}" stroke-width="1"')
    # bølger og lysglimt
    c = P(0.5, 0.5)
    o += f'<path d="M{f1(c[0] - 10)},{f1(c[1])} q4,-3 8,0 t8,0" fill="none" stroke="#bfeaff" stroke-width="2" stroke-linecap="round"/>'
    o += f'<path d="M{f1(c[0] + 4)},{f1(c[1] + 6)} q3,-2 6,0" fill="none" stroke="#bfeaff" stroke-width="1.8" stroke-linecap="round"/>'
    # græstotter og en sten på bankerne (kun i hjørnerne, der aldrig er vand)
    for (gx, gy) in [(0.1, 0.1), (0.9, 0.12), (0.12, 0.88)]:
        p = P(gx, gy)
        o += f'<path d="M{f1(p[0] - 3)},{f1(p[1] + 1)} q-1,-4 -3,-5 M{f1(p[0])},{f1(p[1] + 1)} q0,-5 1,-7 M{f1(p[0] + 3)},{f1(p[1] + 1)} q1,-4 3,-5" stroke="#6fb446" stroke-width="2" fill="none" stroke-linecap="round"/>'
    p = P(0.88, 0.88)
    o += f'<ellipse cx="{f1(p[0])}" cy="{f1(p[1] - 1)}" rx="4" ry="2.6" fill="{C["stone"]}" stroke="{INK}" stroke-width="1.4"/>'
    return o


# ------------------------------------------------------------------ fjendeporten (2 x 2)

Y0, Y1 = 0.55, 1.45


def b_fjendeport():
    sten, stenL, stenD = "#7d6f86", "#9a8aa5", "#5f526a"
    o = skygge(0.02, 0.02, 2, 2, 0.2)
    # mørk, sprukken jord omkring porten
    o += polyn([P(0.15, 0.15), P(1.85, 0.15), P(1.85, 1.85), P(0.15, 1.85)], "#6d5a4a", f'stroke="{INK}" stroke-width="1.8"')
    for (a, b) in [((0.3, 1.5), (0.7, 1.7)), ((1.4, 0.4), (1.7, 0.9)), ((1.2, 1.75), (1.5, 1.5))]:
        o += line(P(*a), P(*b), "#3a2a20", 1.8)
    # søjlerne
    h = 1.6
    for x in (0.3, 1.3):
        o += box(x, Y0, 0.42, Y1 - Y0, 0, h, sten, stenL, stenD)
        o += murfuger_venstre(x, x + 0.42, Y1, 0, h, stenD, 4)
        o += murfuger_hoejre(Y0, Y1, x + 0.42, 0, h, "#4d4258", 4)
    # portåbningen med et lilla, hvirvlende lys
    q = [P(0.72, Y1, 0), P(1.3, Y1, 0), P(1.3, Y1, 1.35), P(0.72, Y1, 1.35)]
    o += poly(q, "#2a1638", 2.5)
    c = ((q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2 + 2)
    o += f'<ellipse cx="{f1(c[0])}" cy="{f1(c[1])}" rx="12" ry="21" fill="#9b3cdc" opacity="0.85"/>'
    o += f'<ellipse cx="{f1(c[0])}" cy="{f1(c[1])}" rx="8" ry="15" fill="#c35cff"/>'
    o += f'<path d="M{f1(c[0])},{f1(c[1] - 10)} q8,4 2,10 q-6,6 -6,-2 q2,-4 5,-2" fill="none" stroke="#f0c8ff" stroke-width="2.4" stroke-linecap="round"/>'
    o += f'<ellipse cx="{f1(c[0])}" cy="{f1(c[1])}" rx="3" ry="6" fill="#ffffff" opacity="0.8"/>'
    # overliggeren med tinder
    o += box(0.3, Y0, 1.42, Y1 - Y0, h, 0.4, sten, stenL, stenD)
    o += murfuger_venstre(0.3, 1.72, Y1, h, h + 0.4, stenD, 2)
    for i in range(6):
        t = 0.34 + i * 0.235
        o += box(t, Y1 - 0.15, 0.13, 0.15, h + 0.4, 0.16, stenL, stenL, sten, 1.8)
    for i in range(3):
        t = Y0 + 0.04 + i * 0.26
        o += box(1.6, t, 0.12, 0.13, h + 0.4, 0.16, stenL, stenL, sten, 1.8)
    # lysende runer på søjlerne
    for (x, z) in [(0.51, 0.55), (0.51, 1.05), (1.51, 0.8)]:
        p = P(x, Y1, z)
        o += f'<path d="M{f1(p[0] - 3)},{f1(p[1] + 5)} l3,-10 l3,10 M{f1(p[0] - 2)},{f1(p[1])} h4" stroke="#e08aff" stroke-width="2" fill="none" stroke-linecap="round"/>'
    # røde pigge og et rødt flag
    for (gx, gy) in [(0.5, Y1 - 0.15), (1.5, Y1 - 0.15), (1.5, Y0 + 0.15)]:
        a = P(gx, gy, h + 0.56)
        o += f'<path d="M{f1(a[0] - 7)},{f1(a[1])} l7,-16 l7,16 Z" fill="{C["red"]}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
    a = P(1.0, 1.0, h + 0.4)
    o += flag(a[0], a[1], C["red"], 30)
    return o


def arme_navn(navn, arme):
    """Filnavnet for en mur eller voldgrav med naboer i `arme`. Den lige mur langs kol er selve navnet."""
    s = [r for r in RETNINGER if r in arme]
    if set(s) in ({"nv", "so"}, set()):
        return navn
    return navn + "-" + "-".join(s)


def alle_arme():
    """Alle 16 sæt af naboer."""
    for maske in range(16):
        yield [r for i, r in enumerate(RETNINGER) if maske & (1 << i)]


def tegn(skriv):
    vb1 = (-40, -118, 80, 156)
    vb2 = (-74, -150, 148, 224)
    skriv("bygninger/hus", "hus", b_hus(), (-40, -96, 80, 134))
    skriv("bygninger/taarn", "taarn", b_taarn("blue"), vb1)
    skriv("bygninger/taarn", "taarn-fjende", b_taarn("red"), vb1)
    skriv("bygninger/moelle", "moelle", b_moelle(), (-74, -150, 150, 224))
    skriv("bygninger/kaserne", "kaserne", b_kaserne("blue"), (-74, -118, 148, 192))
    skriv("bygninger/fjendeport", "fjendeport", b_fjendeport(), vb2)
    set_mur, set_grav = set(), set()
    for arme in alle_arme():
        n = arme_navn("mur", arme)
        if n not in set_mur:
            set_mur.add(n)
            skriv("bygninger/mur", n, b_mur(arme), (-36, -46, 72, 84))
        n = arme_navn("voldgrav", arme)
        if n not in set_grav:
            set_grav.add(n)
            skriv("bygninger/voldgrav", n, b_voldgrav(arme), (-36, -4, 72, 42))
