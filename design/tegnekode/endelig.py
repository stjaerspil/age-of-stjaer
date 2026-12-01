"""
Den endelige grafik (fase 5 og frem), tegnet med designudkastets stil og hjælpere fra art.py, men med flere detaljer.

    python3 design/tegnekode/endelig.py

Skriver SVG-filer ind i indholdets mapper, fx client/src/content/bygninger/borg/grafik/borg.svg.
Spillet samler dem til ét billedark, når det starter (client/src/render/billedark.ts).

Fast regel for alle filer: viewBox'ens (0, 0) er ankeret, altså det punkt, der lægges på kortet:
- bygninger: det øverste hjørne af bygningens første tern (som P(0, 0) i art.py),
- figurer: midt mellem fødderne,
- landskab: ternets midte (jord, kyst, pynt).
Tegningerne er i designets pixel (et tern er 64 x 32). Spillet tegner dem selv i den opløsning, skærmen skal bruge.
"""
import math, os, sys

sys.path.insert(0, os.path.dirname(__file__))
from art import (C, INK, P, ZH, box, cone, cyl, eyes, flag, poly, polyn, pyramid, svg, door, window)  # noqa: E402

ROD = os.path.normpath(os.path.join(os.path.dirname(__file__), "..", "..", "client", "src", "content"))


def skriv(mappe, navn, body, vb):
    """vb = (venstre, top, bredde, hoejde) i designets pixel omkring ankeret."""
    sti = os.path.join(ROD, mappe, "grafik")
    os.makedirs(sti, exist_ok=True)
    l, t, w, h = vb
    with open(os.path.join(sti, navn + ".svg"), "w", encoding="utf-8") as f:
        f.write(svg(w, h, body, f"{l} {t} {w} {h}") + "\n")


def f1(v):
    return f"{v:.1f}"


def path(d, fill="none", stroke=INK, sw=2.4, extra=""):
    s = f' stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round"' if stroke else ""
    return f'<path d="{d}" fill="{fill}"{s} {extra}/>'


def line(a, b, col, sw=2.0, op=1.0):
    return f'<line x1="{f1(a[0])}" y1="{f1(a[1])}" x2="{f1(b[0])}" y2="{f1(b[1])}" stroke="{col}" stroke-width="{sw}" stroke-linecap="round" opacity="{op}"/>'


# ================================================================== bygninger

def murfuger_venstre(x0, x1, y, z0, z1, col, raekker=3):
    """Stenfuger på en flade, der vender ned til venstre (y konstant)."""
    o = ""
    hz = (z1 - z0) / raekker
    for i in range(1, raekker):
        z = z0 + i * hz
        a, b = P(x0 + 0.03, y, z), P(x1 - 0.03, y, z)
        o += line(a, b, col, 1.6)
    for i in range(raekker):
        z = z0 + (i + 0.5) * hz
        step = 0.22
        start = x0 + (0.11 if i % 2 else 0.22)
        x = start
        while x < x1 - 0.06:
            o += line(P(x, y, z - hz * 0.45), P(x, y, z + hz * 0.45), col, 1.6)
            x += step
    return o


def murfuger_hoejre(y0, y1, x, z0, z1, col, raekker=3):
    """Stenfuger på en flade, der vender ned til højre (x konstant)."""
    o = ""
    hz = (z1 - z0) / raekker
    for i in range(1, raekker):
        z = z0 + i * hz
        o += line(P(x, y0 + 0.03, z), P(x, y1 - 0.03, z), col, 1.6)
    for i in range(raekker):
        z = z0 + (i + 0.5) * hz
        y = y0 + (0.11 if i % 2 else 0.22)
        while y < y1 - 0.06:
            o += line(P(x, y, z - hz * 0.45), P(x, y, z + hz * 0.45), col, 1.6)
            y += 0.22
    return o


def tinder_venstre(x0, x1, y, z, d=0.1):
    o = ""
    n = int((x1 - x0) / 0.2)
    for i in range(n):
        t = x0 + 0.04 + i * (x1 - x0 - 0.08) / n
        o += box(t, y - d, 0.1, d, z, 0.13, C["stone"], C["stone"], C["stoneM"], 1.8)
    return o


def tinder_hoejre(y0, y1, x, z, d=0.1):
    o = ""
    n = int((y1 - y0) / 0.2)
    for i in range(n):
        t = y0 + 0.04 + i * (y1 - y0 - 0.08) / n
        o += box(x - d, t, d, 0.1, z, 0.13, C["stone"], C["stone"], C["stoneM"], 1.8)
    return o


def taarn(cx, cy, r, h, col, colD, flagfarve=None):
    o = cyl(cx, cy, r, 0, h, C["stone"], C["stoneM"], C["stoneM"])
    sx, sy = P(cx, cy, 0)
    rx = r * 45.25
    # stenfuger i rækker
    for k in range(1, 4):
        yv = sy - k * h * ZH / 4 + r * 10
        off = 4 if k % 2 else -3
        o += f'<path d="M{f1(sx - rx * 0.55 + off)},{f1(yv)} h{f1(rx * 0.35)} M{f1(sx + rx * 0.1 + off)},{f1(yv + 2)} h{f1(rx * 0.35)}" stroke="{C["stoneD"]}" stroke-width="1.6" stroke-linecap="round"/>'
    # skydeskår
    o += f'<rect x="{f1(sx - 2.5)}" y="{f1(sy - h * ZH * 0.62)}" width="5" height="10" rx="2.5" fill="{INK}"/>'
    # kant og tag
    o += cyl(cx, cy, r * 1.18, h, 0.16, C["stoneM"], C["stone"], C["stoneD"], 2.2)
    o += cone(cx, cy, r * 1.28, h + 0.16, 0.85, col, colD)
    # en lys stribe på taget
    a, b = P(cx, cy, h + 0.16), P(cx, cy, h + 1.0)
    o += line((a[0] - rx * 0.55, a[1] + 2), (b[0] - 1, b[1] + 6), "#ffffff", 2.4, 0.35)
    if flagfarve:
        o += flag(b[0], b[1] + 2, flagfarve, 20)
    return o


def b_borg(team="blue"):
    """Holdets borg, 2 x 2 tern. Tegnet til sin rigtige størrelse (designudkastet tegnede den på 3 x 3)."""
    col, colD = C[team], C[team + "D"]
    o = polyn([P(-0.05, -0.05), P(2.05, -0.05), P(2.05, 2.05), P(-0.05, 2.05)], "#000", 'opacity="0.16"')
    # lille stensokkel
    o += box(0.12, 0.12, 1.76, 1.76, 0, 0.06, C["stoneD"], C["stoneM"], C["stoneD"], 2)
    # bagerste tårn
    o += taarn(0.36, 0.36, 0.24, 1.15, col, colD)
    # ringmuren
    z0, z1 = 0.06, 0.78
    x0, x1 = 0.36, 1.64
    o += box(x0, x0, x1 - x0, x1 - x0, z0, z1 - z0, C["stoneM"], C["stone"], C["stoneM"])
    o += murfuger_venstre(x0, x1, x1, z0, z1, C["stoneD"])
    o += murfuger_hoejre(x0, x1, x1, z0, z1, "#a69e90")
    # gårdspladsen
    o += polyn([P(x0 + 0.1, x0 + 0.1, z1), P(x1 - 0.1, x0 + 0.1, z1), P(x1 - 0.1, x1 - 0.1, z1), P(x0 + 0.1, x1 - 0.1, z1)], C["stoneD"])
    # hovedtårnet
    k0, k1 = 0.68, 1.32
    o += box(k0, k0, k1 - k0, k1 - k0, z1, 0.95, C["stone"], C["stone"], C["stoneM"])
    o += murfuger_venstre(k0, k1, k1, z1, z1 + 0.95, C["stoneM"], 3)
    o += window(k0, k1, z1 + 0.42, "left", 0.32, 0.16, 0.3, "#ffe58a")
    o += window(k1, k0, z1 + 0.42, "right", 0.5, 0.16, 0.3, "#ffe58a")
    # banner på hovedtårnet
    a, b = P(k0 + 0.42, k1, z1 + 0.9), P(k0 + 0.58, k1, z1 + 0.9)
    c, d = P(k0 + 0.58, k1, z1 + 0.35), P(k0 + 0.42, k1, z1 + 0.35)
    mid = P(k0 + 0.5, k1, z1 + 0.45)
    o += path(f"M{f1(a[0])},{f1(a[1])} L{f1(b[0])},{f1(b[1])} L{f1(c[0])},{f1(c[1])} L{f1(mid[0])},{f1(mid[1])} L{f1(d[0])},{f1(d[1])} Z", col, INK, 2)
    s = P(k0 + 0.5, k1, z1 + 0.68)
    o += f'<path d="M{f1(s[0])},{f1(s[1] - 5)} l1.6,3.4 3.7,.4 -2.8,2.5 .8,3.6 -3.3,-1.9 -3.3,1.9 .8,-3.6 -2.8,-2.5 3.7,-.4 Z" fill="{C["gold"]}" stroke="{INK}" stroke-width="1.2"/>'
    o += pyramid(k0 - 0.08, k0 - 0.08, k1 - k0 + 0.16, k1 - k0 + 0.16, z1 + 0.95, 0.85, col, colD)
    top = P(1.0, 1.0, z1 + 0.95 + 0.85)
    o += line((top[0] - 18, top[1] + 22), (top[0] - 4, top[1] + 4), "#ffffff", 2.4, 0.35)
    o += flag(top[0], top[1] + 1, col, 26)
    # tinder på de forreste mure
    o += tinder_hoejre(x0 + 0.2, x1 - 0.2, x1, z1)
    o += tinder_venstre(x0 + 0.2, x1 - 0.2, x1 + 0.0, z1)
    # porten med bue, træplanker og gitter
    o += door(x0, x1, z0, "left", 0.36, 0.5, C["woodD"], at=0.62)
    for t in (0.52, 0.62, 0.72):
        o += line(P(x0 + t, x1, z0 + 0.02), P(x0 + t, x1, z0 + 0.44), C["woodM"], 1.6)
    for z in (0.18, 0.32):
        o += line(P(x0 + 0.46, x1, z0 + z), P(x0 + 0.78, x1, z0 + z), "#55331a", 1.4)
    # stier af sten foran porten
    for i, (gx, gy) in enumerate([(0.98, 1.84), (0.9, 1.97), (1.04, 2.0)]):
        sx, sy = P(gx, gy)
        o += f'<ellipse cx="{f1(sx)}" cy="{f1(sy)}" rx="5" ry="2.6" fill="{C["stone"]}" stroke="{INK}" stroke-width="1.4"/>'
    # de tre forreste tårne
    o += taarn(0.36, 1.64, 0.24, 1.15, col, colD, col)
    o += taarn(1.64, 0.36, 0.24, 1.15, col, colD, col)
    o += taarn(1.64, 1.64, 0.26, 1.25, col, colD)
    # mos og en lille busk ved muren
    m = P(1.64, 1.25, 0.12)
    o += f'<path d="M{f1(m[0] - 2)},{f1(m[1])} q4,-7 9,-2 q4,-2 6,3 Z" fill="{C["leaf"]}" stroke="{INK}" stroke-width="1.6"/>'
    m = P(0.55, 1.64, 0.1)
    o += f'<path d="M{f1(m[0] - 6)},{f1(m[1] + 2)} q2,-6 7,-4 q4,-3 6,3 Z" fill="{C["leafL"]}" stroke="{INK}" stroke-width="1.6"/>'
    return o


# ================================================================== figurer

def arm(sx, sy, a, farve, haand=C["skin"], vaerktoej="", t=0):
    """En arm fra skulderen (sx, sy). a = 0 hænger lige ned. Værktøjet sidder i hånden, drejet t grader mere."""
    o = f'<g transform="translate({f1(sx)},{f1(sy)}) rotate({a})">'
    o += f'<rect x="-3.6" y="-2" width="7.2" height="15" rx="3.6" fill="{farve}" stroke="{INK}" stroke-width="2"/>'
    if vaerktoej:
        o += f'<g transform="translate(0,14) rotate({t})">{vaerktoej}</g>'
    o += f'<circle cx="0" cy="14" r="3.6" fill="{haand}" stroke="{INK}" stroke-width="1.8"/>'
    return o + "</g>"


OEKSE = (
    f'<rect x="-2" y="-24" width="4.2" height="30" rx="2" fill="{C["wood"]}" stroke="{INK}" stroke-width="1.8"/>'
    f'<path d="M2,-24 q13,1 11,13 q-6,-2 -11,-4 Z" fill="#cfd6e0" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>'
    f'<path d="M6,-20 q4,2 4,6" stroke="#ffffff" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
)


def ben(x, loeft, farve, stoevle):
    """Et ben med støvle. loeft løfter foden (i pixel)."""
    o = f'<rect x="{f1(x - 3.2)}" y="{f1(-13 - loeft)}" width="6.4" height="{f1(10)}" rx="2.5" fill="{farve}" stroke="{INK}" stroke-width="2"/>'
    o += f'<path d="M{f1(x - 4)},{f1(-1 - loeft)} q0,-5 4,-5 q4,0 5,3 q2,1 2,2 Z" fill="{stoevle}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
    return o


def u_arbejder(team="blue", gang=None, last=None, hug=None):
    """
    Arbejderen. gang = 0..3 er trinene, når han går. hug = 0 (øksen oppe) eller 1 (slaget).
    last = "trae" eller "guld", når han bærer noget hjem.
    """
    t, tD = C[team], C[team + "D"]
    tunika, tunikaD = "#c88a4a", "#a8703a"
    bob = 0.0
    lv = hv = 0.0  # løft af venstre og højre fod
    sv = 0  # armenes sving
    if gang is not None:
        bob = [0, -1.6, 0, -1.6][gang]
        lv = [0, 0, 0, 3][gang]
        hv = [0, 3, 0, 0][gang]
        sv = [18, 0, -18, 0][gang]
    if hug is not None:
        bob = [-1, 1][hug]
    o = '<ellipse cx="0" cy="1" rx="14" ry="5.3" fill="#000" opacity="0.22"/>'
    o += ben(-4.5, lv, C["woodD"], "#5a3418") + ben(4.5, hv, C["woodD"], "#5a3418")
    o += f'<g transform="translate(0,{bob})">'
    # venstre arm bagved
    if last == "trae":
        o += arm(-10, -28, 150, tunikaD)
    else:
        o += arm(-10, -28, 12 + sv, tunikaD)
    # kroppen: tunika med krave, bælte og en lap
    o += path("M-12,-10 L-10,-30 Q0,-34 10,-30 L12,-10 Q0,-7 -12,-10 Z", tunika)
    o += path("M12,-10 L10,-30 Q6,-32 3,-33 L5,-9 Q9,-9 12,-10 Z", tunikaD, None)
    o += path("M-12,-10 L-10,-30 Q0,-34 10,-30 L12,-10 Q0,-7 -12,-10 Z", "none")
    o += path("M-5,-32 L0,-25 L5,-32", "none", "#7a4e26", 1.8)
    o += f'<rect x="-12" y="-18" width="24" height="4.5" fill="{C["woodD"]}" stroke="{INK}" stroke-width="1.4"/>'
    o += f'<rect x="-2.6" y="-18.6" width="5.2" height="5.6" rx="1" fill="{C["gold"]}" stroke="{INK}" stroke-width="1.4"/>'
    o += f'<path d="M-9,-26 h5 v5 h-5 Z" fill="#d9a066" stroke="#7a4e26" stroke-width="1.2" stroke-dasharray="1.5 1.2"/>'
    # hovedet
    o += f'<circle cx="0" cy="-43" r="12" fill="{C["skin"]}" stroke="{INK}" stroke-width="2.4"/>'
    o += f'<path d="M-12,-42 q-2,-5 1,-8 M12,-42 q2,-5 -1,-8" stroke="#8a4f22" stroke-width="3" stroke-linecap="round" fill="none"/>'
    o += eyes(0, -43, 3.8, 4.5)
    o += f'<path d="M-3,-36 q3,2.4 6,0" stroke="{INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
    o += f'<circle cx="-8" cy="-38" r="2.3" fill="#ff9a8a" opacity="0.7"/><circle cx="8" cy="-38" r="2.3" fill="#ff9a8a" opacity="0.7"/>'
    # hue i holdets farve med en lys stribe
    o += path("M-13,-47 Q-12,-59 0,-59 Q12,-59 13,-47 Z", t)
    o += path("M-7,-55 Q-2,-58 4,-57", "none", "#ffffff", 2.2, 'opacity="0.45"')
    o += f'<rect x="-15" y="-49" width="30" height="5" rx="2.5" fill="{tD}" stroke="{INK}" stroke-width="2"/>'
    # højre arm og det, han har i hånden
    if last == "trae":
        o += '<g transform="translate(9,-35) rotate(-18)">'
        for (dx, dy) in [(-4, 0), (2, -9)]:
            o += f'<rect x="{dx - 9}" y="{dy - 5}" width="26" height="10" rx="5" fill="{C["wood"]}" stroke="{INK}" stroke-width="2"/>'
            o += f'<circle cx="{dx + 15}" cy="{dy}" r="4.4" fill="#e8c08a" stroke="{INK}" stroke-width="1.6"/><circle cx="{dx + 15}" cy="{dy}" r="1.6" fill="none" stroke="#b0733f" stroke-width="1"/>'
        o += "</g>"
        o += arm(10, -28, -160, tunika)
    elif last == "guld":
        o += '<g transform="translate(15,-30)">'
        o += path("M-8,4 Q-11,-14 3,-15 Q17,-14 14,4 Q3,8 -8,4 Z", "#c8a06a")
        o += path("M-2,-13 q5,-5 10,0", "none", "#8a6a3a", 2)
        for (gx, gy) in [(0, -14), (6, -16)]:
            o += f'<path d="M{gx - 3},{gy} l3,-5 l3,5 Z" fill="{C["gold"]}" stroke="{INK}" stroke-width="1.4"/>'
        o += "</g>"
        o += arm(10, -28, -40, tunika)
    elif hug is not None:
        a, tv = [(-165, 110), (-60, 150)][hug]
        o += arm(10, -28, a, tunika, vaerktoej=OEKSE, t=tv)
        if hug == 1:
            o += path("M30,-20 q6,4 8,10 M28,-12 q4,2 6,6", "none", "#ffffff", 2.4)
    else:
        o += arm(10, -28, -18 - sv, tunika, vaerktoej=OEKSE, t=30 + sv)
    return o + "</g>"


# ================================================================== landskabet skoven

def ternform(dx=0.0, dy=0.0, k=1.0):
    pts_ = [(0, -16 * k), (32 * k, 0), (0, 16 * k), (-32 * k, 0)]
    return " ".join(f"{f1(x + dx)},{f1(y + dy)}" for x, y in pts_)


def jord(farve):
    # rager 1 pixel ud over kanten, så der aldrig kommer sprækker mellem ternene
    o = f'<polygon points="0,-17 34,0 0,17 -34,0" fill="{farve}"/>'
    o += '<path d="M-32,0 L0,-16 L32,0" stroke="#ffffff" stroke-opacity="0.13" stroke-width="1.2" fill="none"/>'
    return o


def kyst(kant):
    a, b = {"n": ((0, -16), (32, 0)), "o": ((32, 0), (0, 16)), "s": ((0, 16), (-32, 0)), "v": ((-32, 0), (0, -16))}[kant]
    return line(a, b, "#e9f8ff", 4) + line((a[0] * 0.92, a[1] * 0.92), (b[0] * 0.92, b[1] * 0.92), "#ffffff", 1.4, 0.6)


def rundt_trae(v):
    blad, lys, moerk = [(C["leaf"], C["leafL"], C["leafD"]), ("#5cb848", "#7cd25c", "#3a8a30"), ("#8cc63f", "#a8dc5c", "#5f9a28")][v]
    o = '<ellipse cx="0" cy="2" rx="21" ry="8" fill="#000" opacity="0.2"/>'
    # stamme med rødder og bark
    o += path("M-6,3 Q-4,-2 -4,-8 L-4,-24 L4,-24 L4,-8 Q4,-2 7,3 Q0,1 -6,3 Z", C["woodM"])
    o += path("M1,-20 v8 M-1,-9 v5", "none", C["woodD"], 1.6)
    # kronen: mørk underside, lys top og et par blade, der stikker ud
    krone = "M-22,-27 C-31,-42 -19,-63 0,-63 C19,-63 31,-42 22,-27 C14,-17 -14,-17 -22,-27 Z"
    o += path(krone, moerk)
    o += path("M-21,-31 C-28,-44 -17,-61 0,-61 C17,-61 27,-45 20,-33 C10,-28 -10,-27 -21,-31 Z", blad, None)
    o += path("M-15,-44 C-14,-53 -5,-57 3,-56", "none", lys, 5)
    o += path("M-6,-35 q4,-4 8,-1 M8,-46 q4,-4 8,0 M-16,-36 q3,-3 6,-1", "none", moerk, 1.8)
    o += path(krone, "none")
    if v == 1:
        for (x, y) in [(-9, -38), (10, -46), (2, -30)]:
            o += f'<circle cx="{x}" cy="{y}" r="3.6" fill="#ff5a4d" stroke="{INK}" stroke-width="1.5"/><circle cx="{x - 1}" cy="{y - 1.2}" r="1" fill="#fff" opacity="0.8"/>'
    return o


def fyr():
    o = '<ellipse cx="0" cy="2" rx="18" ry="7" fill="#000" opacity="0.2"/>'
    o += f'<rect x="-4" y="-12" width="8" height="14" rx="1.5" fill="{C["woodM"]}" stroke="{INK}" stroke-width="2.4"/>'
    for (w, y0, h) in [(22, -10, 26), (18, -26, 24), (13, -42, 24)]:
        lag = f"M{-w},{y0} L0,{y0 - h} L{w},{y0} Q0,{y0 + 5} {-w},{y0} Z"
        o += path(lag, C["pine"], None)
        o += path(f"M0,{y0 - h} L{w},{y0} Q{w * 0.5},{y0 + 3.5} 0,{y0 + 2.5} Z", "#26763d", None)
        o += path(f"M{f1(-w * 0.55)},{y0 - 3} L-2,{y0 - h + 6}", "none", C["pineL"], 3)
        o += path(lag, "none")
    return o


def busk(baer):
    o = '<ellipse cx="0" cy="1" rx="15" ry="5" fill="#000" opacity="0.18"/>'
    form = "M-15,0 C-19,-10 -9,-19 -1,-14 C6,-21 19,-13 15,0 Z"
    o += path(form, C["leafD"], None)
    o += path("M-12,-4 C-14,-11 -7,-16 -1,-12 C3,-16 9,-14 10,-9", "none", "#3f9a36", 4)
    o += path(form, "none", INK, 2.2)
    if baer:
        for (x, y) in [(-6, -8), (5, -6), (0, -12)]:
            o += f'<circle cx="{x}" cy="{y}" r="2.6" fill="#e84a8a" stroke="{INK}" stroke-width="1"/>'
    return o


def blomst(farve):
    o = '<path d="M0,0 q-1,4 0,7" stroke="#3f9a36" stroke-width="1.6" fill="none"/>'
    o += f'<path d="M0,5 q-4,-1 -5,-4 q3,0 5,3" fill="#3f9a36"/>'
    for (x, y) in [(-2.5, 0), (2.5, 0), (0, -2.5), (0, 2.5)]:
        o += f'<circle cx="{x}" cy="{y}" r="2.6" fill="{farve}"/>'
    return o + '<circle r="1.7" fill="#ffe14d"/>'


def tot(v):
    """En lille græstot (flad pynt på græsset)."""
    farve = ["#6fb446", "#77bd4c", "#6aa842"][v]
    d = [
        "M-6,0 q-1,-5 -3,-7 M-2,0 q0,-6 1,-9 M2,0 q1,-5 4,-7",
        "M-4,0 q-2,-4 -4,-5 M0,0 q0,-5 -1,-8 M4,0 q2,-3 5,-4",
        "M-3,0 q-1,-6 -4,-8 M1,0 q1,-4 3,-6",
    ][v]
    return path(d, "none", farve, 2.2)


def bjerg():
    o = '<ellipse cx="0" cy="4" rx="34" ry="12" fill="#000" opacity="0.2"/>'
    o += '<g transform="scale(1.25,1.35)">'
    form = "M-26,8 L-8,-30 L4,-14 L12,-24 L28,8 Z"
    o += path(form, "#a39d92", None)
    o += path("M-8,-30 L-2,8 L28,8 L12,-24 L4,-14 Z", "#8e887d", None)
    o += path("M12,-24 L10,8 L28,8 Z", "#7d776d", None)
    o += path("M-8,-30 L-15,-16 L-11,-18 L-7,-14 L-3,-19 Z", "#ffffff", INK, 1.8)
    o += path("M12,-24 L8,-17 L11,-18 L13,-15 L16,-17 Z", "#ffffff", INK, 1.6)
    o += path("M-18,-2 l5,-3 M14,-4 l4,2", "none", "#6f6a61", 1.6)
    o += path(form, "none", INK, 2.2)
    return o + "</g>"


def guld():
    o = '<ellipse cx="0" cy="2" rx="27" ry="10" fill="#000" opacity="0.2"/>'
    form = "M-24,2 L-20,-16 L-6,-26 L10,-22 L22,-8 L24,2 Z"
    o += path(form, C["rock"], None)
    o += path("M-6,-26 L-2,-8 L22,-8 L24,2 L-24,2 L-20,-16 L-2,-8", "#a69f92", None)
    o += path("M-6,-26 L-2,-8 L22,-8 M-2,-8 L-20,-16", "none", C["stoneD"], 2)
    o += path(form, "none", INK, 2.5)
    for (dx, dy, r) in [(-12, -10, 5), (6, -16, 4.5), (12, -4, 4), (-2, -2, 3.5), (-17, -3, 3)]:
        o += path(f"M{dx - r},{dy} L{dx},{dy - r} L{dx + r},{dy} L{dx},{dy + r * 0.8} Z", C["gold"], INK, 1.8)
        o += path(f"M{dx - r * 0.4},{dy - r * 0.2} L{dx},{dy - r * 0.6}", "none", "#fff6c4", 1.4)
    o += '<path d="M14,-30 l2,-5 l2,5 l5,2 l-5,2 l-2,5 l-2,-5 l-5,-2 Z" fill="#ffffff"/>'
    o += '<path d="M-22,-22 l1.2,-3 l1.2,3 l3,1.2 l-3,1.2 l-1.2,3 l-1.2,-3 l-3,-1.2 Z" fill="#ffffff"/>'
    return o


def boelge():
    return path("M-9,0 q4.5,-4 9,0 q4.5,4 9,0", "none", "#bfeaff", 2.4)


def sten():
    o = ""
    for (x, y, r) in [(-12, 2, 5), (0, -3, 4.5), (11, 3, 5)]:
        o += f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{f1(r * 0.6)}" fill="{C["stone"]}" stroke="{INK}" stroke-width="1.6"/>'
        o += f'<ellipse cx="{x - 1}" cy="{f1(y - r * 0.2)}" rx="{f1(r * 0.45)}" ry="{f1(r * 0.2)}" fill="#ffffff" opacity="0.6"/>'
    return o


def main():
    # ---------- bygninger: anker i øverste hjørne af første tern, 2 x 2 tern
    vb2 = (-74, -132, 148, 206)
    skriv("bygninger/borg", "borg", b_borg("blue"), vb2)
    skriv("bygninger/fjendeborg", "fjendeborg", b_borg("red"), vb2)
    # resten af bygningerne (fase 6)
    import endelig_bygninger
    endelig_bygninger.tegn(skriv)

    # ---------- figurer: anker ved fødderne
    vbf = (-46, -78, 92, 84)
    m = "figurer/arbejder"
    skriv(m, "staa", u_arbejder(), vbf)
    for i in range(4):
        skriv(m, f"gaa-{i}", u_arbejder(gang=i), vbf)
    for i in range(2):
        skriv(m, f"arbejd-{i}", u_arbejder(hug=i), vbf)
    for last in ("trae", "guld"):
        skriv(m, f"{last}-staa", u_arbejder(last=last), vbf)
        for i in range(4):
            skriv(m, f"{last}-gaa-{i}", u_arbejder(gang=i, last=last), vbf)

    # resten af figurerne (fase 6)
    import endelig_figurer
    endelig_figurer.tegn(skriv)
    import endelig_dyr
    endelig_dyr.tegn(skriv)
    import endelig_magi
    endelig_magi.tegn(skriv)
    import endelig_hule
    endelig_hule.tegn(skriv)
    import endelig_vaerk
    endelig_vaerk.tegn(skriv)
    import endelig_katte
    endelig_katte.tegn(skriv)
    import endelig_smaadyr
    endelig_smaadyr.tegn(skriv)
    import endelig_bier
    endelig_bier.tegn(skriv)
    import endelig_udkig
    endelig_udkig.tegn(skriv)
    import endelig_kaempe
    endelig_kaempe.tegn(skriv)
    import endelig_marked
    endelig_marked.tegn(skriv)
    import endelig_trampolin
    endelig_trampolin.tegn(skriv)
    import endelig_jordhaj
    endelig_jordhaj.tegn(skriv)
    import endelig_port
    endelig_port.tegn(skriv)
    import endelig_havn
    endelig_havn.tegn(skriv)

    # ---------- landskabet skoven: anker i ternets midte
    m = "landskaber/skoven"
    tern = (-35, -18, 70, 36)
    farver = {
        "graes": (C["grass"], C["grass2"]), "skov": (C["forest"], C["forest2"]), "vand": (C["water"], C["water2"]),
        "vadested": ("#86d0ee", "#7bc7e8"), "bjerg": (C["rock"], C["rock2"]), "guld": (C["grass"], C["grass2"]),
    }
    for t, (a, b) in farver.items():
        skriv(m, f"jord-{t}-0", jord(a), tern)
        skriv(m, f"jord-{t}-1", jord(b), tern)
    for k in "nosv":
        skriv(m, f"kyst-{k}", kyst(k), tern)
    for v in range(3):
        skriv(m, f"trae-{v}", rundt_trae(v), (-34, -68, 68, 80))
        skriv(m, f"tot-{v}", tot(v), (-12, -12, 24, 14))
    skriv(m, "fyr", fyr(), (-26, -78, 52, 90))
    skriv(m, "busk", busk(False), (-20, -24, 40, 32))
    skriv(m, "busk-baer", busk(True), (-20, -24, 40, 32))
    skriv(m, "bjerg", bjerg(), (-40, -46, 80, 64))
    skriv(m, "guld", guld(), (-30, -38, 60, 52))
    skriv(m, "boelge", boelge(), (-12, -6, 24, 12))
    skriv(m, "sten", sten(), (-20, -8, 40, 16))
    for i, f in enumerate(["#ffffff", "#ff8fb8", "#ffe14d", "#b48cff"]):
        skriv(m, f"blomst-{i}", blomst(f), (-7, -7, 14, 16))

    # ---------- de andre landskaber (fase 7) bygger på skoven
    import endelig_landskaber
    endelig_landskaber.tegn(skriv)


if __name__ == "__main__":
    main()
