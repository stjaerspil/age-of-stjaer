"""
Kattecafé og kat i endelig stil (fase 6i), fra designudkastet.
Kaldes fra endelig.py. Katten har anker (0, 0) under maven, er vendt mod højre og har staa, gaa-0..3 og slaa-0..1
(slaa er en kat, der strækker sig og spinder; katten slås ikke). Caféen har anker i det øverste hjørne af første tern.
"""
from art import C, INK, P, box, door, heart, polyn, pyramid, window, poly
from endelig import f1, path, line
from endelig_bygninger import skygge as byg_skygge, trappesten
from endelig_dyr import TRIN4, HOP, oeje, skygge

ORANGE, ORANGE_D, ORANGE_L = "#ffb35c", "#e88a2e", "#ffd49a"
ROSA, ROSA_D = C["pink"], C["pinkD"]


def pote(x, y, s, farve=ROSA_D):
    o = f'<g transform="translate({f1(x)},{f1(y)}) scale({s})"><ellipse cx="0" cy="5" rx="8" ry="6.5" fill="{farve}"/>'
    for (dx, dy) in [(-9, -5), (-3, -10), (4, -10), (10, -5)]:
        o += f'<circle cx="{dx}" cy="{dy}" r="3.8" fill="{farve}"/>'
    return o + "</g>"


def kop(x, y):
    o = f'<path d="M{f1(x - 6)},{f1(y - 8)} h12 l-1.5,8 h-9 Z" fill="#ffffff" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>'
    o += f'<path d="M{f1(x + 6)},{f1(y - 6)} q4,0 3,3 q-1,2 -4,2" fill="none" stroke="{INK}" stroke-width="1.6"/>'
    return o + path(f"M{f1(x - 2)},{f1(y - 11)} q2,-3 0,-6 M{f1(x + 2)},{f1(y - 11)} q2,-3 0,-6", "none", "#ffffff", 1.6, 'opacity="0.8"')


# ------------------------------------------------------------------ kattecaféen (2 x 2)

def b_kattecafe():
    o = byg_skygge(0.04, 0.04, 2, 2, 0.15)
    # terrasse med fliser foran
    o += polyn([P(0.08, 1.55), P(1.92, 1.55), P(1.92, 1.96), P(0.08, 1.96)], "#f6e2c6", f'stroke="{INK}" stroke-width="1.6"')
    for i in range(1, 6):
        o += line(P(0.08 + i * 0.31, 1.55), P(0.08 + i * 0.31, 1.96), "#e3c9a4", 1.4)
    x0, y0, w, d = 0.22, 0.22, 1.56, 1.33
    x1, y1 = x0 + w, y0 + d
    o += box(x0 - 0.04, y0 - 0.04, w + 0.08, d + 0.08, 0, 0.1, C["stoneM"], C["stone"], C["stoneM"], 2)
    o += box(x0, y0, w, d, 0.1, 1.0, "#ffd0e2", ROSA, "#f08cb4")
    o += trappesten(x0, y1, 0.3 * w, 0.3)
    o += door(x0, y1, 0.1, "left", 0.3, 0.6, C["woodD"], at=0.3 * w)
    o += window(x0, y1, 0.35, "left", at=0.95, w=0.5, h=0.38)
    o += window(x1, y0, 0.35, "right", at=0.65, w=0.5, h=0.38)
    # en kat sover i vinduet
    a = P(x0 + 0.95, y1, 0.37)
    o += f'<ellipse cx="{f1(a[0])}" cy="{f1(a[1] - 4)}" rx="9" ry="5" fill="{ORANGE}" stroke="{INK}" stroke-width="1.6"/>'
    o += f'<circle cx="{f1(a[0] + 7)}" cy="{f1(a[1] - 7)}" r="4.5" fill="{ORANGE}" stroke="{INK}" stroke-width="1.6"/>'
    o += path(f"M{f1(a[0] + 5)},{f1(a[1] - 7)} q1.5,1 3,0", "none", INK, 1.2)
    # markise i rødt og hvidt
    n = 5
    for i in range(n):
        a0 = x0 + i * w / n
        col = "#ffffff" if i % 2 == 0 else C["red"]
        o += poly([P(a0, y1, 0.98), P(a0 + w / n, y1, 0.98), P(a0 + w / n, y1 + 0.2, 0.8), P(a0, y1 + 0.2, 0.8)], col, 1.8)
    # tag som et kattehoved med ører
    o += pyramid(x0 - 0.1, y0 - 0.1, w + 0.2, d + 0.2, 1.1, 0.8, ORANGE, ORANGE_D)
    for (gx, gy) in [(x0 + 0.35, y1 - 0.15), (x1 - 0.15, y0 + 0.35)]:
        a = P(gx, gy, 1.37)
        o += f'<path d="M{f1(a[0] - 11)},{f1(a[1] + 5)} L{f1(a[0] - 4)},{f1(a[1] - 20)} L{f1(a[0] + 9)},{f1(a[1] + 3)} Z" fill="{ORANGE}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
        o += f'<path d="M{f1(a[0] - 6)},{f1(a[1] + 1)} L{f1(a[0] - 3)},{f1(a[1] - 11)} L{f1(a[0] + 3)},{f1(a[1])} Z" fill="{ROSA}"/>'
    # striber på taget
    t = P(x0 + w / 2, y0 + d / 2, 1.9)
    o += path(f"M{f1(t[0] - 16)},{f1(t[1] + 18)} q6,-4 10,2 M{f1(t[0] + 6)},{f1(t[1] + 20)} q6,-4 10,2", "none", ORANGE_D, 3)
    # skilt med pote
    s = P(x1, y0 + d / 2, 0.72)
    o += f'<circle cx="{f1(s[0])}" cy="{f1(s[1] - 8)}" r="12" fill="#ffffff" stroke="{INK}" stroke-width="2.2"/>'
    o += pote(s[0], s[1] - 7, 0.55)
    # bord med kopper og en kat på terrassen
    b = P(1.45, 1.86)
    o += f'<ellipse cx="{f1(b[0])}" cy="{f1(b[1] - 12)}" rx="12" ry="5" fill="#ffffff" stroke="{INK}" stroke-width="1.8"/>'
    o += line((b[0], b[1] - 8), (b[0], b[1]), INK, 2.4)
    o += kop(b[0] - 3, b[1] - 13)
    k = P(0.95, 1.92)
    o += f'<g transform="translate({f1(k[0])},{f1(k[1])}) scale(0.55)">{u_kat()}</g>'
    o += heart(k[0] + 10, k[1] - 34, 0.45)
    return o


# ------------------------------------------------------------------ katten

def u_kat(g=None, slag=None, farve=ORANGE, farveD=ORANGE_D):
    loeft = TRIN4[g] if g is not None else (0, 0, 0, 0)
    bob = HOP[g] if g is not None else 0
    hale = [0, 6, 0, -6][g] if g is not None else 0
    strak = slag is not None
    o = skygge(20)
    for lx, l in ((-10, loeft[3]), (8, loeft[1])):
        o += f'<rect x="{lx - 3}" y="{-11 - l}" width="6" height="11" rx="3" fill="{farveD}" stroke="{INK}" stroke-width="2"/>'
    o += f'<g transform="translate(0,{bob})">'
    # halen, der svajer
    if slag == 1:
        o += path("M-16,-14 q-14,-8 -8,-30 q3,-4 6,0", "none", INK, 7) + path("M-16,-14 q-14,-8 -8,-30 q3,-4 6,0", "none", farve, 4)
    else:
        o += path(f"M-16,-14 q-14,{f1(-4 + hale)} -10,{f1(-24 + hale)}", "none", INK, 7)
        o += path(f"M-16,-14 q-14,{f1(-4 + hale)} -10,{f1(-24 + hale)}", "none", farve, 4)
    # kroppen; strækker den sig, er bagen højt og forenden nede
    krop_a = -10 if slag == 0 else 0
    o += f'<g transform="rotate({krop_a} 0 -12)">'
    o += f'<ellipse cx="0" cy="-14" rx="18" ry="10" fill="{farve}" stroke="{INK}" stroke-width="2.2"/>'
    o += path("M-6,-23 q2,6 0,10 M2,-24 q2,6 0,10", "none", farveD, 2.4)
    o += f'<ellipse cx="4" cy="-8" rx="9" ry="3.5" fill="{ORANGE_L}"/>'
    o += "</g>"
    # hovedet
    hy = -26 if not strak else -20
    o += f'<circle cx="16" cy="{hy}" r="11" fill="{farve}" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<path d="M8,{hy - 6} L8,{hy - 18} L15,{hy - 10} M18,{hy - 10} L25,{hy - 17} L25,{hy - 5}" fill="{farve}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
    o += f'<path d="M10,{hy - 9} L10,{hy - 14} L13,{hy - 10} Z M23,{hy - 10} L23,{hy - 14} L20,{hy - 10} Z" fill="{ROSA}"/>'
    if slag == 1:
        # spinder med lukkede øjne
        o += path(f"M11,{hy - 2} q2,-2 4,0 M18,{hy - 2} q2,-2 4,0", "none", INK, 1.8)
    else:
        o += oeje(13, hy - 2, 3) + oeje(20, hy - 2, 3)
    o += f'<path d="M18,{hy + 2} l2,0 l-1,1.6 Z" fill="{ROSA_D}" stroke="{INK}" stroke-width="1"/>'
    o += path(f"M17,{hy + 4} q2,2 3,0 q1,2 3,0", "none", INK, 1.3)
    o += path(f"M26,{hy + 2} l7,-1 M26,{hy + 4} l7,1", "none", INK, 1.1)
    o += "</g>"
    for lx, l in ((-6, loeft[2]), (12, loeft[0])):
        o += f'<rect x="{lx - 3}" y="{-11 - l}" width="6" height="11" rx="3" fill="{farve}" stroke="{INK}" stroke-width="2"/>'
        o += f'<ellipse cx="{lx + 1}" cy="{-1 - l}" rx="4" ry="2" fill="#ffffff" stroke="{INK}" stroke-width="1.4"/>'
    if slag == 1:
        o += heart(30, -44, 0.45)
    return o


def tegn(skriv):
    skriv("bygninger/kattecafe", "kattecafe", b_kattecafe(), (-74, -118, 148, 192))
    vb = (-40, -60, 84, 72)
    m = "figurer/kat"
    skriv(m, "staa", u_kat(), vb)
    for i in range(4):
        skriv(m, f"gaa-{i}", u_kat(g=i), vb)
    for i in range(2):
        skriv(m, f"slaa-{i}", u_kat(slag=i), vb)
