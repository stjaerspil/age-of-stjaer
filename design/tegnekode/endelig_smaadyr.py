"""
Pindsvin og pingvin i endelig stil (fase 6j), fra designudkastet. Laves i dyrehulen.
Kaldes fra endelig.py. Anker (0, 0) under figuren, vendt mod højre, med staa, gaa-0..3 og slaa-0..1.
Pindsvinet ruller sig sammen til en pigget kugle, når det går. Pingvinen glider på maven, når den går.
"""
import math

from art import C, INK
from endelig import f1, path
from endelig_dyr import oeje, skygge, fart_streger

BRUN, BRUN_D, BRUN_L = "#8d6038", "#5c3a1c", "#f3d2a8"
SORT, SORT_L = "#2f3b52", "#465674"
GUL = "#ffb02e"


# ------------------------------------------------------------------ pindsvinet

def pigge(cx, cy, r, n, start, slut, laengde=9, drej=0.0):
    """En pigget kant: n pigge fra vinkel start til slut (radianer) rundt om (cx, cy)."""
    d = ""
    for i in range(n + 1):
        a = start + (slut - start) * i / n + drej
        a2 = a + (slut - start) / n / 2
        if i == 0:
            d += f"M{f1(cx + r * math.cos(a))},{f1(cy + r * math.sin(a))} "
        else:
            d += f"L{f1(cx + r * math.cos(a))},{f1(cy + r * math.sin(a))} "
        if i < n:
            d += f"L{f1(cx + (r + laengde) * math.cos(a2))},{f1(cy + (r + laengde) * math.sin(a2))} "
    return d


def u_pindsvin(team="blue", g=None, slag=None):
    o = skygge(20)
    if g is not None or slag is not None:
        # sammenrullet kugle, der drejer
        a = (g if g is not None else slag * 2) * math.pi / 4
        o += f'<g transform="translate(0,{-15 if slag is None else -17})">'
        o += f'<path d="{pigge(0, 0, 12, 14, 0, 2 * math.pi, 7, a)} Z" fill="{BRUN}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
        o += f'<circle cx="0" cy="0" r="10" fill="{BRUN_D}"/>'
        o += path(f"M{f1(-6 * math.cos(a))},{f1(-6 * math.sin(a))} Q0,0 {f1(6 * math.sin(a))},{f1(-6 * math.cos(a))}", "none", BRUN, 2.4)
        o += f'<circle cx="{f1(7 * math.cos(a + 0.8))}" cy="{f1(7 * math.sin(a + 0.8))}" r="2.4" fill="{INK}"/>'
        # tørklædet i holdets farve ruller med rundt
        o += f'<circle cx="{f1(6 * math.cos(a + 2.6))}" cy="{f1(6 * math.sin(a + 2.6))}" r="3.6" fill="{C[team]}" stroke="{INK}" stroke-width="1.4"/>'
        o += "</g>"
        o += fart_streger(-26, -22) if g is not None else ""
        if slag == 1:
            o += path("M14,-30 l6,-5 M18,-20 l8,0 M14,-10 l6,4", "none", INK, 2)
        return o
    # står og kigger frem
    o += f'<rect x="-11" y="-6" width="6" height="6" rx="2" fill="{BRUN_D}" stroke="{INK}" stroke-width="1.6"/>'
    o += f'<rect x="4" y="-6" width="6" height="6" rx="2" fill="{BRUN_D}" stroke="{INK}" stroke-width="1.6"/>'
    o += f'<path d="M-18,-3 {pigge(-2, -10, 13, 10, math.pi * 0.95, math.pi * 2.1, 9)} L14,-3 Z" fill="{BRUN}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
    o += path("M-12,-14 l-4,-6 M-4,-18 l-2,-7 M4,-18 l2,-7", "none", BRUN_D, 1.6)
    o += f'<path d="M6,-18 Q22,-20 27,-7 Q21,-1 6,-2 Z" fill="{BRUN_L}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
    o += f'<circle cx="27" cy="-7" r="3" fill="{INK}"/>'
    o += oeje(15, -11, 3.6)
    o += f'<circle cx="19" cy="-5" r="2.2" fill="#ffb0a8" opacity="0.8"/>'
    # tørklæde i holdets farve
    o += path("M7,-16 Q10,-8 8,-1", "none", INK, 6) + path("M7,-16 Q10,-8 8,-1", "none", C[team], 3.6)
    return o


# ------------------------------------------------------------------ pingvinen

def u_pingvin(team="blue", g=None, slag=None):
    o = skygge(16 if g is None else 22)
    if g is not None:
        # glider på maven, vendt mod højre
        bob = [0, -1, 0, -1][g]
        o += f'<g transform="translate(0,{bob})">'
        o += f'<ellipse cx="0" cy="-9" rx="22" ry="10" fill="{SORT}" stroke="{INK}" stroke-width="2.4"/>'
        o += f'<ellipse cx="2" cy="-5" rx="16" ry="5" fill="#ffffff"/>'
        o += path(f"M-22,-8 l-8,{-3 + g % 2 * 2} M-22,-6 l-8,{3 - g % 2 * 2}", "none", GUL, 4)
        o += f'<circle cx="20" cy="-14" r="8.5" fill="{SORT}" stroke="{INK}" stroke-width="2.2"/>'
        o += f'<circle cx="23" cy="-13" r="4.5" fill="#ffffff"/>'
        o += oeje(23, -15, 2.8)
        o += f'<path d="M27,-12 L35,-11 L27,-8 Z" fill="{GUL}" stroke="{INK}" stroke-width="1.4" stroke-linejoin="round"/>'
        o += f'<path d="M-4,-17 q6,-8 12,-2" fill="{SORT_L}" stroke="{INK}" stroke-width="2"/>'
        o += path("M14,-24 q6,-4 12,0", "none", C[team], 3.5)
        o += "</g>"
        o += path("M-34,-2 h10 M-38,-8 h8", "none", "#ffffff", 2.4)
        return o
    hoved = 0
    if slag == 0:
        hoved = -8
    elif slag == 1:
        hoved = 14
    o += path("M-8,0 h7 M2,0 h7", "none", GUL, 4.4)
    o += f'<ellipse cx="0" cy="-20" rx="13" ry="20" fill="{SORT}" stroke="{INK}" stroke-width="2.4"/>'
    o += f'<ellipse cx="2" cy="-16" rx="8.5" ry="14" fill="#ffffff"/>'
    vinge = -20 if slag is None else 30
    o += f'<g transform="rotate({vinge} -11 -24)"><path d="M-11,-26 q-8,6 -6,16 q5,-3 7,-10 Z" fill="{SORT_L}" stroke="{INK}" stroke-width="2"/></g>'
    o += f'<g transform="rotate({hoved} 4 -30)">'
    o += oeje(1, -31, 3.2) + oeje(8, -31, 3.2)
    o += f'<path d="M6,-27 L15,-25 L6,-22 Z" fill="{GUL}" stroke="{INK}" stroke-width="1.4" stroke-linejoin="round"/>'
    o += f'<circle cx="-3" cy="-25" r="2.2" fill="#ffb0c8" opacity="0.8"/>'
    o += "</g>"
    # en lille hue i holdets farve
    o += path("M-9,-37 q9,-7 18,0", "none", C[team], 4)
    o += f'<circle cx="0" cy="-42" r="3" fill="#ffffff" stroke="{INK}" stroke-width="1.4"/>'
    if slag == 1:
        o += path("M18,-30 l6,-3 M18,-24 l7,0", "none", INK, 1.8)
    return o


def tegn(skriv):
    for navn, f, vb in [
        ("pindsvin", u_pindsvin, (-40, -50, 80, 60)),
        ("pingvin", u_pingvin, (-42, -52, 84, 62)),
    ]:
        m = "figurer/" + navn
        skriv(m, "staa", f(), vb)
        for i in range(4):
            skriv(m, f"gaa-{i}", f(g=i), vb)
        for i in range(2):
            skriv(m, f"slaa-{i}", f(slag=i), vb)
