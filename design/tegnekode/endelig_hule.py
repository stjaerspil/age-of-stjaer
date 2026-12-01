"""
Dyrehulen og dens dyr fra version 1 i endelig stil (fase 6f): dyrehule, elefant på rulleskøjter, drage, abe og ørn.
Kaldes fra endelig.py. Figurerne har anker (0, 0) mellem fødderne og er vendt mod højre, med staa, gaa-0..3 og slaa-0..1.
Dyrehulen har anker i det øverste hjørne af sit første tern.
"""
import math

from art import C, INK, P, polyn, star
from endelig import f1, path
from endelig_dyr import TRIN4, HOP, oeje, sadel, skygge, fart_streger, drej

GUL = C["gold"]


# ------------------------------------------------------------------ elefanten på rulleskøjter

def rulleskoejte(x, y):
    o = path(f"M{x - 7},{y - 6} h14 q3,0 3,3 v3 h-20 v-3 q0,-3 3,-3 Z", "#ff8a3c", INK, 2)
    for wx in (x - 4, x + 5):
        o += f'<circle cx="{wx}" cy="{y + 2}" r="3.4" fill="{GUL}" stroke="{INK}" stroke-width="1.8"/>'
    return o


def u_elefant(team="blue", g=None, slag=None):
    gr, grD, grL = "#a9afbd", "#8d93a3", "#c3c8d3"
    # på rulleskøjter løfter den ikke benene, den glider og læner sig frem
    laen = [0, 4, 0, -2][g] if g is not None else 0
    bob = [0, -1, 0, -1][g] if g is not None else 0
    snabel = 0
    if slag == 0:
        snabel, bob = -40, -1.5  # løfter snablen
    elif slag == 1:
        snabel, bob, laen = 15, 0.5, 6  # sprøjter vand
    o = skygge(34)
    o += f'<g transform="rotate({laen} 0 -6) translate(0,{bob})">'
    # halen
    o += path("M-30,-34 q-8,6 -9,16", "none", INK, 5) + path("M-30,-34 q-8,6 -9,16", "none", gr, 2.6)
    # benene med rulleskøjter, bagerste mørkere
    for lx, f in ((-22, grD), (14, grD)):
        o += f'<rect x="{lx - 6}" y="-26" width="12" height="20" rx="5" fill="{f}" stroke="{INK}" stroke-width="2.4"/>'
        o += rulleskoejte(lx, -2)
    # kroppen med tæppe
    o += f'<ellipse cx="-2" cy="-36" rx="32" ry="22" fill="{gr}" stroke="{INK}" stroke-width="2.6"/>'
    o += path("M-28,-26 Q-2,-14 26,-26", "none", grL, 3)
    o += path("M-20,-56 L14,-56 Q18,-56 18,-50 L16,-30 Q-2,-24 -20,-30 Q-22,-42 -20,-56 Z", C[team])
    o += path("M-18,-34 Q-2,-28 16,-34", "none", GUL, 3)
    o += star(-2, -44, 5, GUL, 1.4)
    for lx in (-14, 20):
        o += f'<rect x="{lx - 6}" y="-26" width="12" height="20" rx="5" fill="{gr}" stroke="{INK}" stroke-width="2.4"/>'
        o += rulleskoejte(lx, -2)
    # hovedet, øret og snablen
    o += f'<circle cx="30" cy="-46" r="18" fill="{gr}" stroke="{INK}" stroke-width="2.6"/>'
    o += f'<ellipse cx="18" cy="-46" rx="11" ry="15" fill="{grD}" stroke="{INK}" stroke-width="2.4"/>'
    o += f'<ellipse cx="18" cy="-46" rx="6" ry="9" fill="#ffb7c2" opacity="0.8"/>'
    s = path("M40,-40 Q50,-30 48,-16 Q47,-8 54,-6", "none", INK, 12) + path("M40,-40 Q50,-30 48,-16 Q47,-8 54,-6", "none", gr, 7.6)
    s += path("M44,-28 h6 M44,-21 h6", "none", grD, 1.6)
    o += drej(40, -40, snabel, s)
    o += path("M38,-34 l14,1 l-11,7 Z", "#ffffff", INK, 2)
    o += oeje(34, -52, 5.2)
    o += path("M24,-66 l10,0 l-5,8 Z", C[team], INK, 2)
    o += "</g>"
    if slag == 1:
        # en vandsprøjt fra snablen
        for (dx, dy, r) in ((62, -12, 3), (70, -16, 2.6), (77, -11, 2.2), (69, -7, 2.2)):
            o += f'<circle cx="{dx}" cy="{dy}" r="{r}" fill="#9fe0ff" stroke="{INK}" stroke-width="1.2"/>'
    elif slag == 0:
        o += fart_streger(64, -78)
    return o


# ------------------------------------------------------------------ dragen

def dragevinge(slag, farve):
    tip = {-1: (-28, -36), 0: (-40, -28), 1: (-36, 4)}[slag]
    tx, ty = tip
    d = (f"M4,-4 Q{f1(tx * 0.4)},{f1(ty * 0.9)} {tx},{ty} "
         f"Q{f1(tx * 0.75)},{f1(ty * 0.5 + 4)} {f1(tx * 0.9 + 4)},{f1(ty * 0.4 + 8)} "
         f"Q{f1(tx * 0.5)},{f1(ty * 0.25 + 6)} {f1(tx * 0.55 + 2)},{f1(ty * 0.1 + 12)} Q-6,6 4,6 Z")
    return path(d, farve)


def u_drage(team="blue", g=None, slag=None):
    krop, kropD, mave = "#a77bff", "#7f55d6", "#ffe9a8"
    v = [0, -1, 0, 1][g] if g is not None else 0
    hoejde = -46 + ([0, -3, 0, 3][g] if g is not None else 0)
    hoved_a = 0
    if slag == 0:
        v, hoved_a, hoejde = -1, -14, -50  # trækker vejret
    elif slag == 1:
        v, hoved_a, hoejde = 1, 10, -44  # spyr ild
    o = '<ellipse cx="0" cy="1" rx="24" ry="7.5" fill="#000" opacity="0.14"/>'
    o += f'<g transform="translate(0,{hoejde})">'
    o += f'<g transform="translate(-4,-6) scale(-0.8,1)">' + dragevinge(v, C[team + "D"]) + "</g>"
    # halen med pil
    o += path("M-14,4 Q-34,8 -40,-6", "none", INK, 9) + path("M-14,4 Q-34,8 -40,-6", "none", krop, 5)
    o += path("M-40,-6 l-6,-8 l10,2 Z", "#ff8a3c", INK, 1.8)
    # kroppen og benene
    o += f'<ellipse cx="0" cy="2" rx="20" ry="13" fill="{krop}" stroke="{INK}" stroke-width="2.5"/>'
    o += f'<ellipse cx="3" cy="7" rx="12" ry="6" fill="{mave}"/>'
    for (px, py) in ((-12, -9), (-4, -12), (4, -12)):
        o += path(f"M{px - 3},{py + 2} l3,-6 l3,6 Z", "#ff8a3c", INK, 1.4)
    for lx in (-6, 8):
        o += f'<rect x="{lx - 3.5}" y="10" width="7" height="9" rx="3" fill="{kropD}" stroke="{INK}" stroke-width="2"/>'
    o += sadel(-2, -12, 14, team)
    # hovedet med horn
    h = path("M14,-8 Q16,-24 28,-24 Q38,-24 42,-16 L50,-14 Q52,-6 44,-4 L30,-2 Q20,0 14,-8 Z", krop)
    h += path("M22,-22 l-4,-12 l9,9 Z M30,-24 l2,-13 l5,12 Z", GUL, INK, 1.8)
    h += f'<circle cx="47" cy="-12" r="1.4" fill="{INK}"/>'
    h += oeje(30, -15, 4.6)
    if slag == 1:
        h += path("M44,-6 l8,2", "none", INK, 2)
    o += drej(18, -6, hoved_a, h)
    o += f'<g transform="translate(2,-6)">' + dragevinge(v, C[team]) + "</g>"
    o += "</g>"
    if slag == 1:
        # ild
        fy = hoejde - 8
        o += path(f"M50,{fy} Q64,{fy - 10} 82,{fy - 2} Q70,{fy + 2} 84,{fy + 10} Q66,{fy + 10} 50,{fy + 4} Z", "#ff8a3c")
        o += path(f"M54,{fy + 1} Q64,{fy - 4} 74,{fy + 2} Q64,{fy + 6} 54,{fy + 3} Z", "#ffe14d", None)
    return o


# ------------------------------------------------------------------ aben

def banan(x, y, a=0, s=1.0):
    o = f'<g transform="translate({f1(x)},{f1(y)}) rotate({a}) scale({s})">'
    o += path("M-8,-4 Q0,8 10,-6 Q2,2 -8,-4 Z", "#ffe14d", INK, 2)
    o += path("M-8,-4 l-2,-2 M10,-6 l1,-2", "none", "#6f3f1d", 2.2)
    return o + "</g>"


def u_abe(team="blue", g=None, slag=None):
    pels, ansigt = "#8a5a2b", "#f0c896"
    lv, hv = [(0, 0), (4, 0), (0, 0), (0, 4)][g] if g is not None else (0, 0)
    bob = HOP[g] * 1.5 if g is not None else 0
    o = skygge(15)
    for x, l in ((-5, lv), (5, hv)):
        o += f'<rect x="{x - 3.5}" y="{-11 - l}" width="7" height="10" rx="3.5" fill="{pels}" stroke="{INK}" stroke-width="2"/>'
        o += f'<ellipse cx="{x + 1.5}" cy="{-1.5 - l}" rx="5" ry="2.6" fill="{ansigt}" stroke="{INK}" stroke-width="1.8"/>'
    o += f'<g transform="translate(0,{bob})">'
    # den krøllede hale
    o += path("M-10,-14 Q-24,-14 -22,-28 Q-20,-36 -13,-32", "none", INK, 6.5) + path("M-10,-14 Q-24,-14 -22,-28 Q-20,-36 -13,-32", "none", pels, 3.2)
    o += f'<ellipse cx="0" cy="-20" rx="12" ry="12" fill="{pels}" stroke="{INK}" stroke-width="2.4"/>'
    o += f'<ellipse cx="1" cy="-17" rx="7" ry="7.5" fill="{ansigt}"/>'
    o += path("M-12,-27 L12,-27 L11,-22 L-11,-22 Z", C[team], INK, 1.8)
    # hovedet
    for x in (-13, 15):
        o += f'<circle cx="{x}" cy="-40" r="6.5" fill="{pels}" stroke="{INK}" stroke-width="2.2"/><circle cx="{x}" cy="-40" r="3.3" fill="{ansigt}"/>'
    o += f'<circle cx="1" cy="-41" r="13" fill="{pels}" stroke="{INK}" stroke-width="2.4"/>'
    o += f'<ellipse cx="3" cy="-38" rx="10" ry="8.5" fill="{ansigt}"/>'
    o += oeje(-1, -42, 3.4) + oeje(7, -42, 3.4)
    o += path("M0,-34 q4,3 8,0", "none", INK, 1.8)
    # armen med bananen
    if slag is None:
        o += path("M8,-22 L18,-20", "none", INK, 7) + path("M8,-22 L18,-20", "none", pels, 3.6)
        o += banan(23, -23, -30, 0.9)
    elif slag == 0:
        o += path("M-8,-24 L-18,-40", "none", INK, 7) + path("M-8,-24 L-18,-40", "none", pels, 3.6)
        o += banan(-20, -46, -60, 0.9)
    else:
        o += path("M8,-26 L22,-34", "none", INK, 7) + path("M8,-26 L22,-34", "none", pels, 3.6)
        o += banan(36, -42, 40, 0.9)
        o += fart_streger(24, -48)
    return o + "</g>"


# ------------------------------------------------------------------ ørnen

def oernevinge(slag, farve):
    tip = {-1: (-22, -44), 0: (-50, -14), 1: (-40, 16)}[slag]
    tx, ty = tip
    o = path(f"M0,-4 Q{f1(tx * 0.5)},{f1(ty - 6)} {tx},{ty} L{f1(tx * 0.85)},{f1(ty * 0.6 + 6)} L{f1(tx * 0.95)},{f1(ty * 0.4 + 10)} "
             f"L{f1(tx * 0.7)},{f1(ty * 0.3 + 12)} L{f1(tx * 0.72)},{f1(ty * 0.15 + 16)} Q-8,10 0,8 Z", farve)
    o += path(f"M{f1(tx * 0.3)},{f1(ty * 0.3 + 2)} L{f1(tx * 0.62)},{f1(ty * 0.55 + 4)}", "none", "#55331a", 1.6)
    return o


def u_oern(team="blue", g=None, slag=None):
    brun, brunD = "#7a4a24", "#55331a"
    v = [0, -1, 0, 1][g] if g is not None else 0
    hoejde = -56 + ([0, -3, 0, 3][g] if g is not None else 0)
    hld = 0
    if slag == 0:
        v, hoejde, hld = -1, -60, -10
    elif slag == 1:
        v, hoejde, hld = 1, -40, 18  # styrtdykker med kløerne fremme
    o = '<ellipse cx="0" cy="1" rx="20" ry="6.5" fill="#000" opacity="0.14"/>'
    o += f'<g transform="translate(0,{hoejde}) rotate({hld})">'
    o += f'<g transform="scale(-0.85,1)">' + oernevinge(v, brunD) + "</g>"
    o += path("M-12,6 L-26,12 L-22,2 Z", "#ffffff", INK, 2)
    o += f'<ellipse cx="0" cy="2" rx="14" ry="11" fill="{brun}" stroke="{INK}" stroke-width="2.4"/>'
    o += sadel(-2, -9, 14, team)
    # kløerne
    for x in (-3, 5):
        o += path(f"M{x},10 v{6 + (5 if slag == 1 else 0)} l-3,3 M{x},{16 + (5 if slag == 1 else 0)} l3,3", "none", INK, 4)
        o += path(f"M{x},10 v{6 + (5 if slag == 1 else 0)}", "none", GUL, 2)
    # det hvide hoved og det gule næb
    o += f'<circle cx="14" cy="-8" r="10" fill="#ffffff" stroke="{INK}" stroke-width="2.4"/>'
    o += path("M21,-12 L34,-6 Q28,0 21,-3 Z", GUL, INK, 2)
    o += oeje(16, -10, 3.8)
    o += path("M8,-16 l12,3", "none", INK, 2.6)
    o += oernevinge(v, brun)
    o += "</g>"
    if slag == 1:
        o += fart_streger(34, -48)
    return o


# ------------------------------------------------------------------ dyrehulen (2 x 2)

def b_dyrehule(team="blue"):
    o = polyn([P(0.02, 0.04), P(2.04, 0.04), P(2.04, 2.04), P(0.02, 2.04)], "#000", 'opacity="0.16"')
    sten, stenD, stenL = "#9a8f84", "#7d7369", "#b4aa9e"
    # en jordplet foran hulen
    a, b, c, d = P(0.9, 1.4), P(1.95, 1.4), P(1.95, 1.98), P(0.9, 1.98)
    o += polyn([a, b, c, d], "#c9a06a", f'stroke="{INK}" stroke-width="1.6"')
    # klippen: store runde sten
    for (gx, gy, r) in ((0.45, 0.4, 44), (1.4, 0.35, 40), (0.9, 0.7, 52), (0.4, 1.3, 36), (1.6, 1.0, 36)):
        x, y = P(gx, gy)
        o += f'<circle cx="{f1(x)}" cy="{f1(y - 10)}" r="{r}" fill="{sten}" stroke="{INK}" stroke-width="2.6"/>'
    for (gx, gy, r) in ((0.45, 0.4, 44), (1.4, 0.35, 40), (0.9, 0.7, 52), (0.4, 1.3, 36), (1.6, 1.0, 36)):
        x, y = P(gx, gy)
        o += f'<circle cx="{f1(x)}" cy="{f1(y - 12)}" r="{r - 4}" fill="{sten}"/>'
        o += path(f"M{f1(x - r * 0.5)},{f1(y - 10 - r * 0.55)} q{f1(r * 0.3)},{f1(-r * 0.2)} {f1(r * 0.6)},{f1(-r * 0.05)}", "none", stenL, 3)
    # græs og mos på toppen
    for (gx, gy) in ((0.6, 0.3), (1.3, 0.3), (0.9, 0.55)):
        x, y = P(gx, gy)
        o += path(f"M{f1(x - 14)},{f1(y - 60)} q14,-12 28,0 q-14,6 -28,0 Z", C["leafL"], INK, 1.8)
    # hulens åbning med lysende øjne
    mx, my = P(1.55, 1.55)
    o += path(f"M{f1(mx - 34)},{f1(my)} Q{f1(mx - 34)},{f1(my - 52)} {f1(mx)},{f1(my - 54)} Q{f1(mx + 34)},{f1(my - 52)} {f1(mx + 34)},{f1(my)} Z", "#2b2b33", INK, 2.6)
    o += path(f"M{f1(mx - 28)},{f1(my)} Q{f1(mx - 28)},{f1(my - 44)} {f1(mx)},{f1(my - 46)}", "none", "#3b3b46", 4)
    for dx in (-10, 10):
        o += f'<circle cx="{f1(mx + dx)}" cy="{f1(my - 26)}" r="5" fill="#ffe14d"/><circle cx="{f1(mx + dx + 1)}" cy="{f1(my - 26)}" r="2" fill="{INK}"/>'
    # tænder af sten i holdets farve over åbningen
    o += path(f"M{f1(mx - 26)},{f1(my - 58)} h52 l-2,10 h-48 Z", C[team], INK, 2.2)
    for dx in (-18, -6, 6, 18):
        o += path(f"M{f1(mx + dx - 4)},{f1(my - 48)} l4,9 l4,-9 Z", "#ffffff", INK, 1.6)
    # et stort æg og kloridser
    ex, ey = P(1.95, 1.0)
    o += f'<ellipse cx="{f1(ex - 4)}" cy="{f1(ey - 12)}" rx="10" ry="13" fill="#ffffff" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<circle cx="{f1(ex - 7)}" cy="{f1(ey - 16)}" r="2.6" fill="#5cc24a"/><circle cx="{f1(ex - 1)}" cy="{f1(ey - 8)}" r="3" fill="#5cc24a"/>'
    kx, ky = P(0.25, 1.05)
    o += path(f"M{f1(kx - 10)},{f1(ky - 30)} l8,14 M{f1(kx - 2)},{f1(ky - 32)} l8,14 M{f1(kx + 6)},{f1(ky - 34)} l8,14", "none", stenD, 3)
    # flag
    fx, fy = P(0.35, 0.25)
    o += path(f"M{f1(fx)},{f1(fy - 50)} v-36", "none", INK, 2.6)
    o += path(f"M{f1(fx)},{f1(fy - 86)} l20,6 l-20,7 Z", C[team], INK, 2)
    return o


def tegn(skriv):
    skriv("bygninger/dyrehule", "dyrehule", b_dyrehule("blue"), (-80, -150, 160, 224))
    for navn, f, vb in [
        ("elefant", u_elefant, (-56, -96, 144, 104)),
        ("drage", u_drage, (-60, -110, 150, 116)),
        ("abe", u_abe, (-40, -66, 90, 72)),
        ("oern", u_oern, (-60, -116, 124, 122)),
    ]:
        m = "figurer/" + navn
        skriv(m, "staa", f(), vb)
        for i in range(4):
            skriv(m, f"gaa-{i}", f(g=i), vb)
        for i in range(2):
            skriv(m, f"slaa-{i}", f(slag=i), vb)
