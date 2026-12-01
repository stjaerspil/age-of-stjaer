"""
Dinorede og dinosaurer i endelig stil (fase 6d): dinorede, triceratops, T-rex og flyveøgle.
Kaldes fra endelig.py. Figurerne har anker (0, 0) midt mellem fødderne og er tegnet vendt mod højre.
Hver figur har staa, gaa-0..3 og slaa-0..1. Dinoreden har anker i det øverste hjørne af sit første tern.
"""
import math

from art import C, INK, P, eyes, star
from endelig import f1, path

# hvilke ben der løftes i gangens fire trin: (forreste par, bagerste par) som (venstre, højre)
TRIN4 = [(0, 0, 0, 0), (3, 0, 0, 3), (0, 0, 0, 0), (0, 3, 3, 0)]
HOP = [0, -1.6, 0, -1.6]


def skygge(rx):
    return f'<ellipse cx="0" cy="1" rx="{rx}" ry="{f1(rx * 0.36)}" fill="#000" opacity="0.22"/>'


def fart_streger(x, y):
    return path(f"M{x},{y} q7,4 9,11 M{x - 2},{y + 8} q5,2 7,7", "none", "#ffffff", 2.4)


def oeje(x, y, r=4.6):
    return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" stroke="{INK}" stroke-width="1.7"/>'
            f'<circle cx="{f1(x + r * 0.3)}" cy="{f1(y + 0.4)}" r="{f1(r * 0.52)}" fill="{INK}"/>'
            f'<circle cx="{f1(x + r * 0.5)}" cy="{f1(y - 0.8)}" r="{f1(r * 0.2)}" fill="#fff"/>')


def sadel(x, y, w, team):
    """En lille sadel i holdets farve med en guldstjerne, så man kan se, hvis dyret er."""
    o = path(f"M{x - w / 2},{y} Q{x},{y - 7} {x + w / 2},{y} L{x + w / 2 - 2},{y + 8} Q{x},{y + 4} {x - w / 2 + 2},{y + 8} Z", C[team])
    o += star(x, y + 1.5, 3.6, C["gold"], 1.2)
    return o


def drej(x, y, a, indhold):
    return f'<g transform="rotate({f1(a)} {f1(x)} {f1(y)})">{indhold}</g>'


# ------------------------------------------------------------------ triceratops

def u_triceratops(team="blue", g=None, slag=None):
    b, bD, bL = "#ffab4a", "#e08525", "#ffd08a"
    loeft = TRIN4[g] if g is not None else (0, 0, 0, 0)
    bob = HOP[g] if g is not None else 0
    hoved_a = 0
    if slag == 0:
        hoved_a, bob = -14, -1  # trækker hovedet tilbage
    elif slag == 1:
        hoved_a, bob = 16, 1  # stanger med hornene
    o = skygge(30)
    # de bagerste ben (mørkere) og de forreste
    for lx, l in ((-16, loeft[3]), (12, loeft[1])):
        o += f'<rect x="{lx - 5}" y="{-15 - l}" width="10" height="14" rx="4" fill="{bD}" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<g transform="translate(0,{bob})">'
    # halen
    o += path("M-24,-22 Q-40,-20 -46,-11 Q-32,-11 -22,-14 Z", b)
    # kroppen med rygplader og pletter
    for px in (-14, -4, 6):
        o += path(f"M{px - 5},-38 l5,-8 l5,8 Z", bD, INK, 1.8)
    o += f'<ellipse cx="-2" cy="-24" rx="27" ry="16" fill="{b}" stroke="{INK}" stroke-width="2.5"/>'
    o += path("M-24,-18 Q-2,-6 22,-18 Q12,-10 -2,-9 Q-16,-10 -24,-18 Z", bL, None)
    for (sx, sy, r) in ((-16, -28, 3), (-8, -33, 2.4), (8, -30, 2.8)):
        o += f'<circle cx="{sx}" cy="{sy}" r="{r}" fill="{bD}" opacity="0.8"/>'
    o += sadel(-4, -38, 20, team)
    # hovedet: krave, horn og næb, drejet om halsen
    h = path("M14,-46 Q36,-58 42,-34 Q36,-14 16,-18 Z", "#ff7a5a")
    for (fx, fy) in ((24, -48), (34, -45), (37, -33), (22, -40)):
        h += f'<circle cx="{fx}" cy="{fy}" r="2.6" fill="#ffd0a0"/>'
    h += path("M20,-28 Q24,-42 38,-36 Q52,-30 50,-20 Q42,-12 26,-14 Z", b)
    h += path("M36,-38 l15,-14 l-8,17 Z M27,-41 l5,-18 l3,16 Z", "#fff6e0", INK, 2)
    h += path("M48,-24 l8,-4 l-6,8 Z", "#fff6e0", INK, 1.8)
    h += oeje(37, -28)
    h += path("M40,-18 q4,2 8,-1", "none", INK, 1.8)
    h += f'<circle cx="30" cy="-22" r="2.4" fill="#ff9a8a" opacity="0.7"/>'
    o += drej(18, -24, hoved_a, h)
    # de forreste ben foran kroppen
    o += "</g>"
    for lx, l in ((-10, loeft[2]), (18, loeft[0])):
        o += f'<rect x="{lx - 5}" y="{-15 - l}" width="10" height="14" rx="4" fill="{b}" stroke="{INK}" stroke-width="2.2"/>'
        o += path(f"M{lx - 4},{-2 - l} h8", "none", "#fff6e0", 2)
    if slag == 1:
        o += fart_streger(56, -38)
    return o


# ------------------------------------------------------------------ T-rex

def u_trex(team="blue", g=None, slag=None):
    gr, grD, mave = "#6cc24a", "#4a9a35", "#d9f5b8"
    loeft = [(0, 0), (4, 0), (0, 0), (0, 4)][g] if g is not None else (0, 0)
    bob = HOP[g] if g is not None else 0
    hoved_a, gab = 0, 0
    if slag == 0:
        hoved_a, gab, bob = -12, 16, -1.5  # brøler med åben mund
    elif slag == 1:
        hoved_a, gab, bob = 18, 5, 1  # bider
    o = skygge(30)
    # benet bagved
    o += f'<g transform="translate(-6,{-loeft[0]})">'
    o += f'<rect x="-6" y="-20" width="12" height="20" rx="4.5" fill="{grD}" stroke="{INK}" stroke-width="2.4"/>'
    o += path("M-7,-1 h14 l3,1 h-20 Z", "#fff6e0", INK, 1.4) + "</g>"
    o += f'<g transform="translate(0,{bob})">'
    # halen
    o += path("M-12,-34 Q-44,-34 -56,-14 Q-38,-20 -12,-18 Z", gr)
    for (px, py) in ((-20, -38), (-30, -35), (-40, -30)):
        o += path(f"M{px},{py} l-4,-7 l7,3 Z", "#ff8a3c", INK, 1.6)
    # kroppen
    o += f'<ellipse cx="0" cy="-32" rx="20" ry="19" fill="{gr}" stroke="{INK}" stroke-width="2.5"/>'
    o += f'<ellipse cx="6" cy="-27" rx="10" ry="13" fill="{mave}"/>'
    for (sx, sy) in ((-12, -40), (-6, -46), (-14, -30)):
        o += f'<circle cx="{sx}" cy="{sy}" r="2.6" fill="{grD}" opacity="0.8"/>'
    o += sadel(-4, -50, 18, team)
    # de små arme
    o += path("M14,-30 q8,0 8,6 M14,-26 q6,2 5,6", "none", INK, 2.6)
    o += path("M14,-30 q8,0 8,6 M14,-26 q6,2 5,6", "none", gr, 1.4)
    # hovedet med underkæbe, der kan åbnes
    h = path("M8,-38 Q4,-72 22,-74 L44,-70 Q52,-66 48,-58 L28,-56 Q20,-52 14,-34 Z", gr)
    jaw = path("M26,-58 L46,-58 Q46,-50 38,-49 Q30,-48 24,-52 Z", gr)
    for tx in (32, 37, 42):
        jaw += path(f"M{tx},-58 l2,-4 l2,4 Z", "#fff", INK, 1)
    if gab:
        jaw += path("M26,-57 L45,-57", "none", "#d9455a", 3)
    h += drej(26, -57, gab, jaw)
    for tx in (31, 36, 41):
        h += path(f"M{tx},-58 l2,4 l2,-4 Z", "#fff", INK, 1)
    h += oeje(26, -64, 5.4)
    h += path("M20,-71 l11,2", "none", INK, 2.4)
    h += f'<circle cx="45" cy="-65" r="1.4" fill="{INK}"/>'
    o += drej(12, -40, hoved_a, h)
    o += "</g>"
    # benet foran
    o += f'<g transform="translate(8,{-loeft[1]})">'
    o += f'<rect x="-6" y="-20" width="12" height="20" rx="4.5" fill="{gr}" stroke="{INK}" stroke-width="2.4"/>'
    o += path("M-7,-1 h14 l3,1 h-20 Z", "#fff6e0", INK, 1.4) + "</g>"
    if slag == 0:
        # brølet
        o += path("M58,-80 q6,4 6,12 M62,-90 q10,8 10,22", "none", "#ffffff", 2.6)
    elif slag == 1:
        o += fart_streger(56, -44)
    return o


# ------------------------------------------------------------------ flyveøgle

def vinge(side, slag, farve):
    """En vinge fra skulderen. slag: -1 oppe, 0 midt, 1 nede. side 1 = den forreste."""
    spids = {-1: (-16, -34), 0: (-46, -16), 1: (-38, 18)}[slag]
    bag = {-1: (-30, -8), 0: (-34, 2), 1: (-22, 16)}[slag]
    sx, sy = spids
    bx, by = bag
    d = f"M-2,-4 Q{f1(sx * 0.4)},{f1(sy * 0.7 - 10)} {sx},{sy} Q{f1(bx - 2)},{f1(by - 6)} {bx},{by} Q-10,0 -2,6 Z"
    return f'<g transform="scale({side},1)">' + path(d, farve) + "</g>"


def u_flyveoegle(team="blue", g=None, slag=None):
    c, cD, cL = "#4fc0c8", "#2f9aa2", "#bdf0f2"
    vinger = [0, -1, 0, 1]
    v = vinger[g] if g is not None else 0
    hoejde = -58 + ([0, -3, 0, 3][g] if g is not None else 0)
    hld = 0
    if slag == 0:
        v, hld, hoejde = -1, -18, -62  # svinger op
    elif slag == 1:
        v, hld, hoejde = 1, 24, -50  # styrtdykker og hakker
    o = f'<ellipse cx="0" cy="1" rx="20" ry="6.5" fill="#000" opacity="0.14"/>'
    o += f'<g transform="translate(0,{hoejde}) rotate({hld})">'
    # den bagerste vinge, kroppen og den forreste vinge (set lidt fra siden)
    o += vinge(-1, v, cD)
    o += path("M-6,4 Q-22,10 -30,4", "none", INK, 2.6)
    o += f'<ellipse cx="0" cy="2" rx="12" ry="9" fill="{c}" stroke="{INK}" stroke-width="2.4"/>'
    o += f'<ellipse cx="2" cy="5" rx="7" ry="4.5" fill="{cL}"/>'
    o += path("M-4,10 l-2,6 M3,10 l1,6", "none", INK, 2.2)
    o += sadel(-2, -7, 14, team)
    # hovedet med lang top og næb
    o += path("M8,-4 Q10,-16 20,-14 L42,-8 L20,-2 Q12,2 8,-4 Z", c)
    o += path("M16,-14 L4,-26 L22,-15 Z", C[team], INK, 1.8)
    o += path("M24,-8 L40,-8", "none", INK, 1.4)
    o += oeje(17, -9, 3.6)
    o += vinge(1, v, c)
    o += "</g>"
    if slag == 1:
        o += fart_streger(36, -46)
    return o


# ------------------------------------------------------------------ dinoreden (2 x 2)

def bregne(x, y, s=1.0, flip=1):
    o = f'<g transform="translate({f1(x)},{f1(y)}) scale({f1(s * flip)},{f1(s)})">'
    for a in (-60, -30, 0, 28, 55):
        r = math.radians(a - 90)
        ex, ey = 26 * math.cos(r), 26 * math.sin(r)
        o += path(f"M0,0 Q{f1(ex * 0.4 - 4)},{f1(ey * 0.6)} {f1(ex)},{f1(ey)}", "none", INK, 6)
        o += path(f"M0,0 Q{f1(ex * 0.4 - 4)},{f1(ey * 0.6)} {f1(ex)},{f1(ey)}", "none", C["leafL"], 3.6)
        for t in (0.35, 0.55, 0.75):
            px, py = ex * t, ey * t
            o += f'<ellipse cx="{f1(px)}" cy="{f1(py)}" rx="5" ry="2.4" fill="{C["leaf"]}" stroke="{INK}" stroke-width="1.2" transform="rotate({a} {f1(px)} {f1(py)})"/>'
    return o + "</g>"


def palme(x, y):
    o = f'<g transform="translate({f1(x)},{f1(y)})">'
    o += path("M-4,0 Q-8,-40 4,-78 L10,-77 Q2,-40 6,0 Z", C["woodM"])
    for k in range(5):
        o += path(f"M{-6 + k * 0.5},{-14 - k * 13} l10,-2", "none", C["woodD"], 1.6)
    for (ex, ey) in ((-34, -66), (-26, -96), (8, -104), (36, -92), (40, -68)):
        o += path(f"M7,-80 Q{f1((ex + 7) / 2)},{f1(ey - 16)} {ex},{ey} Q{f1((ex + 7) / 2)},{f1(ey - 4)} 7,-78 Z", C["leafL"])
        o += path(f"M7,-80 Q{f1((ex + 7) / 2)},{f1(ey - 11)} {ex},{ey}", "none", C["leafD"], 1.6)
    o += f'<circle cx="4" cy="-78" r="4" fill="#8a5a2c" stroke="{INK}" stroke-width="1.6"/><circle cx="11" cy="-77" r="4" fill="#8a5a2c" stroke="{INK}" stroke-width="1.6"/>'
    return o + "</g>"


def aeg(x, y, farve, prik, s=1.0, revne=False, unge=None):
    o = f'<g transform="translate({f1(x)},{f1(y)}) scale({s})">'
    o += f'<ellipse cx="0" cy="-13" rx="10.5" ry="13.5" fill="{farve}" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<circle cx="-3" cy="-17" r="2.4" fill="{prik}"/><circle cx="4" cy="-10" r="2" fill="{prik}"/><circle cx="-4" cy="-6" r="1.6" fill="{prik}"/>'
    o += path("M-5,-22 q3,-4 7,-3", "none", "#ffffff", 2, 'opacity="0.7"')
    if revne:
        o += path("M-9,-15 l4,-3 l3,4 l4,-4 l3,3 l4,-2", "none", INK, 1.8)
    if unge:
        # en lille dino kigger op af ægget
        o += f'<ellipse cx="0" cy="-26" rx="8" ry="7" fill="{unge}" stroke="{INK}" stroke-width="2"/>'
        o += oeje(2, -28, 2.6)
        o += path("M4,-23 q2,1 4,-1", "none", INK, 1.4)
        o += path("M-10,-17 l4,-4 l3,4 l4,-4 l3,4 l4,-4 l3,4 Z", farve, INK, 1.8)
    return o + "</g>"


def b_dinorede(team="blue"):
    o = f'<ellipse cx="0" cy="36" rx="66" ry="32" fill="#000" opacity="0.15"/>'
    # en sandet plet, som reden ligger i
    o += f'<path d="M{f1(P(0.1, 0.2)[0])},{f1(P(0.1, 0.2)[1])} ' + " ".join(
        f"L{f1(P(a, b)[0])},{f1(P(a, b)[1])}" for a, b in ((1.0, 0.05), (1.9, 0.15), (1.95, 1.0), (1.85, 1.9), (1.0, 1.95), (0.15, 1.85), (0.05, 1.0))
    ) + f' Z" fill="{C["sand"]}" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>'
    for (a, b) in ((0.4, 1.6), (1.6, 0.4), (1.5, 1.7)):
        p = P(a, b)
        o += f'<ellipse cx="{f1(p[0])}" cy="{f1(p[1])}" rx="5" ry="2.4" fill="{C["sand2"]}"/>'
    # palme og bregne bagved
    p = P(0.35, 0.3)
    o += f'<g transform="translate({f1(p[0])},{f1(p[1] + 4)}) scale(0.82)">' + palme(0, 0) + "</g>"
    p = P(1.45, 0.25)
    o += bregne(p[0], p[1] + 6, 0.9)
    # sten
    p = P(1.75, 0.95)
    o += path(f"M{f1(p[0] - 12)},{f1(p[1] + 4)} Q{f1(p[0] - 12)},{f1(p[1] - 12)} {f1(p[0])},{f1(p[1] - 13)} Q{f1(p[0] + 13)},{f1(p[1] - 10)} {f1(p[0] + 12)},{f1(p[1] + 4)} Z", C["rock"])
    o += path(f"M{f1(p[0] - 6)},{f1(p[1] - 8)} q5,-3 10,0", "none", "#ffffff", 1.8, 'opacity="0.6"')
    # selve reden: en tyk krans af grene og strå
    cx, cy = P(1.0, 1.05)
    o += f'<ellipse cx="{f1(cx)}" cy="{f1(cy)}" rx="44" ry="22" fill="#c99a48" stroke="{INK}" stroke-width="2.5"/>'
    o += f'<ellipse cx="{f1(cx)}" cy="{f1(cy - 4)}" rx="32" ry="14" fill="#8a6326" stroke="{INK}" stroke-width="2"/>'
    for i in range(18):
        a = i / 18 * math.tau
        x1, y1 = cx + 38 * math.cos(a), cy + 18 * math.sin(a)
        o += path(f"M{f1(x1)},{f1(y1)} l{f1(9 * math.cos(a + 1.1))},{f1(6 * math.sin(a + 1.1))}", "none", "#f0d28a", 2.6)
    # æggene: et af dem er ved at klække
    o += aeg(cx - 18, cy - 4, "#c9f2a8", C["leafD"])
    o += aeg(cx + 2, cy - 10, "#ffe0a0", "#e08525", revne=True)
    o += aeg(cx + 20, cy - 2, "#bfe3ff", "#3b8cff", unge="#6cc24a")
    o += aeg(cx - 2, cy + 6, "#ffd0e0", "#e06f9c", 0.95)
    # forreste del af kransen, så æggene ligger i reden
    o += path(f"M{f1(cx - 41)},{f1(cy + 4)} Q{f1(cx)},{f1(cy + 26)} {f1(cx + 41)},{f1(cy + 4)} Q{f1(cx + 44)},{f1(cy + 12)} {f1(cx + 34)},{f1(cy + 17)} Q{f1(cx)},{f1(cy + 28)} {f1(cx - 34)},{f1(cy + 17)} Q{f1(cx - 44)},{f1(cy + 12)} {f1(cx - 41)},{f1(cy + 4)} Z", "#c99a48")
    for i in range(7):
        x = cx - 32 + i * 10
        o += path(f"M{f1(x)},{f1(cy + 15 + (3 if i % 2 else 0))} l8,-4", "none", "#f0d28a", 2.4)
    # et lille flag i holdets farve, stukket ned i reden
    fp = P(1.55, 0.55)
    o += path(f"M{f1(fp[0])},{f1(fp[1])} v-34", "none", INK, 2.6)
    o += path(f"M{f1(fp[0])},{f1(fp[1] - 34)} l18,6 l-18,6 Z", C[team], INK, 2)
    o += bregne(P(0.25, 1.75)[0], P(0.25, 1.75)[1] + 2, 0.7, -1)
    return o


def tegn(skriv):
    skriv("bygninger/dinorede", "dinorede", b_dinorede("blue"), (-74, -118, 148, 192))
    for navn, f, vb in [
        ("triceratops", u_triceratops, (-56, -72, 124, 84)),
        ("trex", u_trex, (-64, -98, 140, 110)),
        ("flyveoegle", u_flyveoegle, (-56, -112, 112, 120)),
    ]:
        m = "figurer/" + navn
        skriv(m, "staa", f(), vb)
        for i in range(4):
            skriv(m, f"gaa-{i}", f(g=i), vb)
        for i in range(2):
            skriv(m, f"slaa-{i}", f(slag=i), vb)
