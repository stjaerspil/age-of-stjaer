"""
De nye landskaber i endelig stil (fase 7): sne og is, vulkanen, junglen, øen og floden.
Kaldes fra endelig.py. Hvert landskab bygger på skoven: det, et landskab ikke selv tegner, låner det fra skoven
(se `grundlag` i client/src/content/landskaber/<navn>/index.ts). Navnene er de samme som skovens, så spillet
sætter dem på de samme steder: jord-<terræn>-0/1, kyst-n/o/s/v, fyr, trae-0..2, busk, busk-baer, blomst-0..3,
tot-0..2, bjerg, guld, boelge, sten og lava-boble. Anker i ternets midte.
"""
import math

from art import C, INK
from endelig import f1, jord, line, path

TERN = (-35, -18, 70, 36)


def skygge(rx, ry, y=2, op=0.2):
    return f'<ellipse cx="0" cy="{y}" rx="{rx}" ry="{ry}" fill="#000" opacity="{op}"/>'


def kant(k, s=1.0):
    a, b = {"n": ((0, -16), (32, 0)), "o": ((32, 0), (0, 16)), "s": ((0, 16), (-32, 0)), "v": ((-32, 0), (0, -16))}[k]
    return (a[0] * s, a[1] * s), (b[0] * s, b[1] * s)


def kyst_farve(k, farve, lys, bredde=4):
    a, b = kant(k)
    a2, b2 = kant(k, 0.92)
    return line(a, b, farve, bredde) + line(a2, b2, lys, 1.4, 0.6)


def kyst_sand(k):
    """Øens strand: et bredt bånd af sand inde på vandet langs kysten, med skum yderst."""
    a, b = kant(k)
    a2, b2 = kant(k, 0.62)
    pts = f"{f1(a[0])},{f1(a[1])} {f1(b[0])},{f1(b[1])} {f1(b2[0])},{f1(b2[1])} {f1(a2[0])},{f1(a2[1])}"
    o = f'<polygon points="{pts}" fill="{C["sand"]}"/>'
    a3, b3 = kant(k, 0.8)
    o += line(a3, b3, C["sand2"], 2.2, 0.9)
    o += line(a2, b2, "#ffffff", 2.2, 0.85)
    return o


# ------------------------------------------------------------------ træer

def gran(sne=False, moerk=False, skala=1.0):
    """En gran. Med sne ligger der hvide puder på hvert lag."""
    farve, lys, skyg = ("#2c5e45", "#3d7a58", "#21483a") if moerk else (C["pine"], C["pineL"], "#26763d")
    o = skygge(18 * skala, 7 * skala)
    o += f'<g transform="scale({skala})">'
    o += f'<rect x="-4" y="-12" width="8" height="14" rx="1.5" fill="{C["woodM"]}" stroke="{INK}" stroke-width="2.4"/>'
    for (w, y0, h) in [(22, -10, 26), (18, -26, 24), (13, -42, 24)]:
        lag = f"M{-w},{y0} L0,{y0 - h} L{w},{y0} Q0,{y0 + 5} {-w},{y0} Z"
        o += path(lag, farve, None)
        o += path(f"M0,{y0 - h} L{w},{y0} Q{w * 0.5},{y0 + 3.5} 0,{y0 + 2.5} Z", skyg, None)
        o += path(f"M{f1(-w * 0.55)},{y0 - 3} L-2,{y0 - h + 6}", "none", lys, 3)
        if sne:
            # sne på grenene: en bølget pude langs lagets underkant og en hætte i toppen
            o += path(f"M{-w + 2},{y0 - 1} Q{f1(-w * 0.6)},{y0 - 6} {f1(-w * 0.3)},{y0 - 2} Q0,{y0 - 7} {f1(w * 0.3)},{y0 - 2} "
                      f"Q{f1(w * 0.6)},{y0 - 6} {w - 2},{y0 - 1} Q0,{y0 + 4} {-w + 2},{y0 - 1} Z", "#ffffff", INK, 1.4)
            o += path(f"M{f1(-w * 0.28)},{f1(y0 - h * 0.72)} L0,{y0 - h} L{f1(w * 0.28)},{f1(y0 - h * 0.72)} Q0,{f1(y0 - h * 0.62)} {f1(-w * 0.28)},{f1(y0 - h * 0.72)} Z", "#ffffff", None)
        o += path(lag, "none")
    return o + "</g>"


def birk_sne():
    """En nøgen birk med sne på grenene."""
    o = skygge(16, 6)
    o += path("M-4,3 L-3,-46 L3,-46 L4,3 Z", "#f3f0e8", INK, 2.2)
    for y in (-8, -18, -30, -40):
        o += path(f"M-3,{y} h3 M1,{y + 4} h2", "none", INK, 1.6)
    for (x0, y0, x1, y1) in [(-2, -30, -18, -48), (2, -24, 17, -42), (-2, -40, -10, -58), (2, -38, 9, -60), (-2, -18, -14, -28)]:
        o += path(f"M{x0},{y0} Q{(x0 + x1) / 2},{y1 + 6} {x1},{y1}", "none", INK, 2.8)
        o += path(f"M{x0},{y0} Q{(x0 + x1) / 2},{y1 + 6} {x1},{y1}", "none", "#8d6a4c", 1.4)
        o += f'<ellipse cx="{f1(x1 * 0.85)}" cy="{f1(y1 + 2)}" rx="4" ry="2" fill="#ffffff" stroke="{INK}" stroke-width="1.1"/>'
    return o


def doedt_trae(v):
    """Vulkanens træer: mørke stammer med få, brændte blade. De giver stadig træ."""
    blad = ["#9a7a3a", "#b0673a", "#7d8a3a"][v]
    o = skygge(18, 7)
    o += path("M-6,3 Q-3,-4 -4,-14 L-5,-30 L4,-30 L4,-14 Q4,-4 7,3 Z", "#5a3c26")
    o += path("M-4,-24 Q-12,-32 -20,-34 M3,-22 Q12,-30 18,-40 M0,-30 Q-2,-42 -6,-52 M1,-30 Q6,-42 10,-50", "none", INK, 4.2)
    o += path("M-4,-24 Q-12,-32 -20,-34 M3,-22 Q12,-30 18,-40 M0,-30 Q-2,-42 -6,-52 M1,-30 Q6,-42 10,-50", "none", "#6a4a30", 2.2)
    for (x, y, r) in [(-19, -36, 7), (17, -42, 8), (-6, -54, 7), (10, -52, 6), (0, -42, 7)]:
        o += f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{f1(r * 0.75)}" fill="{blad}" stroke="{INK}" stroke-width="1.8"/>'
    o += path("M-2,-12 v6 M1,-22 v5", "none", "#3c2817", 1.5)
    return o


def palme(boej=1):
    """En palme med en buet stamme og store blade (øen og junglen)."""
    o = skygge(16, 6)
    top = (10 * boej, -54)
    o += path(f"M-5,3 Q{4 * boej},-24 {top[0] - 3},{top[1]} L{top[0] + 3},{top[1] + 1} Q{8 * boej},-24 5,3 Z", "#b88a4e")
    for i in range(6):
        y = -6 - i * 8
        x = 0.3 * boej * (abs(y) ** 1.05) * 0.18
        o += path(f"M{f1(x - 4)},{y} q4,2 8,0", "none", "#7a5a30", 1.4)
    tx, ty = top
    for (dx, dy, kx, ky) in [(-28, 8, -14, -8), (28, 10, 14, -6), (-22, -10, -12, -16), (22, -12, 12, -18), (-6, 18, -6, 4), (8, 16, 8, 4)]:
        d = f"M{tx},{ty} Q{tx + kx},{ty + ky} {tx + dx},{ty + dy} Q{tx + kx * 0.6},{ty + ky * 0.3 + 4} {tx},{ty} Z"
        o += path(d, "#3f9a36", INK, 2)
        o += path(f"M{tx},{ty} Q{tx + kx},{ty + ky} {tx + dx},{ty + dy}", "none", "#6cc44f", 1.4)
    for (x, y) in [(tx - 3, ty + 3), (tx + 3, ty + 4), (tx, ty + 6)]:
        o += f'<circle cx="{x}" cy="{y}" r="3" fill="#7a5530" stroke="{INK}" stroke-width="1.3"/>'
    return o


def jungletrae(v):
    """Et stort jungletræ med en bred, mørk krone og lianer."""
    blad, lys, moerk = [("#3f9a4a", "#5cba5c", "#25703a"), ("#4aa83e", "#6cc44f", "#2c7a2c"), ("#2f8a52", "#4caa6a", "#1f6a3e")][v]
    o = skygge(24, 8)
    o += path("M-7,3 Q-5,-6 -5,-14 L-4,-28 L4,-28 L5,-14 Q5,-6 8,3 Z", "#7a5032")
    o += path("M-7,3 q-5,0 -8,2 M8,3 q5,0 8,2", "none", "#7a5032", 3)
    krone = "M-28,-30 C-36,-44 -22,-62 -6,-58 C2,-70 24,-66 26,-50 C36,-42 30,-26 18,-26 C8,-20 -16,-20 -28,-30 Z"
    o += path(krone, moerk)
    o += path("M-26,-33 C-32,-45 -20,-58 -6,-55 C2,-66 22,-62 23,-49 C31,-41 26,-30 16,-30 C6,-26 -14,-26 -26,-33 Z", blad, None)
    o += path("M-18,-46 C-16,-54 -8,-56 -2,-54 M6,-58 C12,-60 18,-58 20,-52", "none", lys, 4.5)
    o += path(krone, "none")
    # lianer
    for (x, y, l) in [(-16, -24, 14), (10, -24, 18), (20, -28, 10)]:
        o += path(f"M{x},{y} q-3,{l / 2} 0,{l}", "none", "#2c7a2c", 1.8)
        o += f'<ellipse cx="{x}" cy="{y + l}" rx="2.4" ry="1.6" fill="#6cc44f" stroke="{INK}" stroke-width="0.9"/>'
    if v == 1:
        for (x, y) in [(-12, -40), (12, -46), (2, -32)]:
            o += f'<circle cx="{x}" cy="{y}" r="3.4" fill="#ffcf33" stroke="{INK}" stroke-width="1.4"/>'
    if v == 2:
        for (x, y) in [(-14, -44), (14, -38)]:
            o += f'<path d="M{x},{y} l3,-3 l3,3 l-3,3 Z" fill="#ff5a8a" stroke="{INK}" stroke-width="1.1"/>'
    return o


# ------------------------------------------------------------------ buske, blomster og tot

def busk_farve(form_farve, lys, baer=None, sne=False):
    o = skygge(15, 5, 1, 0.18)
    form = "M-15,0 C-19,-10 -9,-19 -1,-14 C6,-21 19,-13 15,0 Z"
    o += path(form, form_farve, None)
    o += path("M-12,-4 C-14,-11 -7,-16 -1,-12 C3,-16 9,-14 10,-9", "none", lys, 4)
    o += path(form, "none", INK, 2.2)
    if sne:
        o += path("M-15,-6 C-14,-13 -7,-17 -1,-13 C5,-19 14,-14 15,-7 Q0,-9 -15,-6 Z", "#ffffff", INK, 1.3)
    if baer:
        for (x, y) in [(-6, -6), (5, -4), (9, -9)]:
            o += f'<circle cx="{x}" cy="{y}" r="2.6" fill="{baer}" stroke="{INK}" stroke-width="1"/>'
    return o


def bregne(blomst=None):
    """En bregne (junglens busk)."""
    o = skygge(15, 5, 1, 0.18)
    for (dx, dy, s) in [(-14, -8, -1), (14, -9, 1), (-8, -16, -1), (9, -17, 1), (0, -20, 0)]:
        d = f"M0,0 Q{dx * 0.4},{dy} {dx},{dy}"
        o += path(d, "none", INK, 5)
        o += path(d, "none", "#3f9a36", 3)
        for t in (0.35, 0.6, 0.85):
            x, y = dx * t, dy * t * 1.05
            o += path(f"M{f1(x)},{f1(y)} l{f1(-2 - s * 1.5)},-3 M{f1(x)},{f1(y)} l{f1(2 - s * 1.5)},-3", "none", "#6cc44f", 1.3)
    if blomst:
        for (x, y) in [(-6, -12), (7, -14)]:
            o += f'<circle cx="{x}" cy="{y}" r="3.2" fill="{blomst}" stroke="{INK}" stroke-width="1.1"/><circle cx="{x}" cy="{y}" r="1" fill="#ffe14d"/>'
    return o


def tropeblomst(farve):
    """En stor blomst med fem blade (hibiscus)."""
    o = '<path d="M0,0 q-1,4 0,7" stroke="#2c7a2c" stroke-width="1.8" fill="none"/>'
    for i in range(5):
        a = i * 2 * math.pi / 5 - math.pi / 2
        x, y = 3.2 * math.cos(a), 3.2 * math.sin(a) * 0.8
        o += f'<ellipse cx="{f1(x)}" cy="{f1(y)}" rx="2.8" ry="2.2" fill="{farve}" stroke="{INK}" stroke-width="0.7"/>'
    return o + '<circle r="1.4" fill="#ffe14d"/>'


def snebunke(v):
    """Små snebunker og iskrystaller (sneens blomster)."""
    if v == 3:
        o = ""
        for a in (0, 60, 120):
            o += f'<path d="M0,-5 L0,5" transform="rotate({a})" stroke="#9fd2ee" stroke-width="1.6" stroke-linecap="round"/>'
        return o + '<circle r="1.2" fill="#ffffff"/>'
    rx, ry = [(7, 3), (5, 2.4), (9, 3.4)][v]
    o = f'<ellipse cx="0" cy="1" rx="{rx}" ry="{ry}" fill="#000" opacity="0.08"/>'
    o += f'<path d="M{-rx},1 Q{-rx * 0.6},{-ry * 1.8} 0,{-ry * 1.4} Q{rx * 0.7},{-ry * 2} {rx},1 Z" fill="#ffffff" stroke="#c9dbe8" stroke-width="1.2"/>'
    return o


def smaasten(v):
    """Vulkanens blomster: små sorte sten og en glød."""
    if v == 3:
        return '<circle r="2.4" fill="#ffcf33"/><circle r="4" fill="#ff7a2e" opacity="0.35"/>'
    o = ""
    pts = [[(-3, 0, 3.4), (3, 1, 2.6)], [(0, 0, 3.8)], [(-4, 1, 2.6), (1, -1, 3), (5, 1, 2.2)]][v]
    for (x, y, r) in pts:
        o += f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{f1(r * 0.7)}" fill="#4a4440" stroke="{INK}" stroke-width="1"/>'
        o += f'<ellipse cx="{x - 0.8}" cy="{f1(y - r * 0.3)}" rx="{f1(r * 0.4)}" ry="{f1(r * 0.2)}" fill="#8a827a"/>'
    return o


def tot_farve(farve, v):
    d = [
        "M-6,0 q-1,-5 -3,-7 M-2,0 q0,-6 1,-9 M2,0 q1,-5 4,-7",
        "M-4,0 q-2,-4 -4,-5 M0,0 q0,-5 -1,-8 M4,0 q2,-3 5,-4",
        "M-3,0 q-1,-6 -4,-8 M1,0 q1,-4 3,-6",
    ][v]
    return path(d, "none", farve, 2.2)


def siv(v):
    """Floden: siv med dunhammere."""
    o = ""
    for (x, h) in [[(-4, 12), (1, 15), (5, 10)], [(-3, 14), (3, 11)], [(-5, 10), (0, 13), (4, 9), (7, 12)]][v]:
        o += path(f"M{x},0 q1,{-h / 2} 0,{-h}", "none", "#4a8a2c", 1.8)
    x, h = [(1, 15), (-3, 14), (0, 13)][v]
    o += f'<rect x="{x - 1.6}" y="{-h - 1}" width="3.2" height="6" rx="1.6" fill="#7a5030" stroke="{INK}" stroke-width="0.9"/>'
    return o


def aakande():
    """Floden: et åkandeblad med en blomst (bølgen på vandet)."""
    o = '<ellipse cx="0" cy="0" rx="8" ry="4" fill="#4fa83c" stroke="#2f7f2a" stroke-width="1.2"/>'
    o += '<path d="M0,0 L8,-1 L6,2 Z" fill="#4fb6ea"/>'
    o += '<circle cx="-2" cy="-1.5" r="2.2" fill="#ff9fc4" stroke="#e06f9c" stroke-width="0.8"/><circle cx="-2" cy="-1.5" r="0.8" fill="#ffe14d"/>'
    return o


# ------------------------------------------------------------------ bjerge og vand

def bjerg_farve(lys, mellem, moerk, top="#ffffff", topstor=False, lavastribe=False, mos=False):
    o = skygge(34, 12, 4)
    o += '<g transform="scale(1.25,1.35)">'
    form = "M-26,8 L-8,-30 L4,-14 L12,-24 L28,8 Z"
    o += path(form, lys, None)
    o += path("M-8,-30 L-2,8 L28,8 L12,-24 L4,-14 Z", mellem, None)
    o += path("M12,-24 L10,8 L28,8 Z", moerk, None)
    if topstor:
        o += path("M-8,-30 L-18,-10 L-13,-13 L-9,-8 L-4,-14 L0,-10 L2,-17 Z", top, INK, 1.8)
        o += path("M12,-24 L6,-13 L10,-15 L13,-11 L17,-14 L18,-15 Z", top, INK, 1.6)
    elif top:
        o += path("M-8,-30 L-15,-16 L-11,-18 L-7,-14 L-3,-19 Z", top, INK, 1.8)
        o += path("M12,-24 L8,-17 L11,-18 L13,-15 L16,-17 Z", top, INK, 1.6)
    if lavastribe:
        o += path("M-8,-29 Q-10,-18 -6,-10 Q-9,-2 -6,7", "none", INK, 4)
        o += path("M-8,-29 Q-10,-18 -6,-10 Q-9,-2 -6,7", "none", C["lava"], 2.4)
        o += path("M12,-23 Q14,-12 11,-4", "none", INK, 3.4)
        o += path("M12,-23 Q14,-12 11,-4", "none", "#ffcf33", 1.8)
    if mos:
        o += path("M-22,6 Q-16,-2 -10,4 Q-4,-4 2,6 Z M14,6 Q18,0 24,6 Z", "#4fa83c", INK, 1.4)
    o += path("M-18,-2 l5,-3 M14,-4 l4,2", "none", "#00000040", 1.6)
    o += path(form, "none", INK, 2.2)
    return o + "</g>"


def isflager():
    """Sneens vadested: isflager på vandet."""
    o = ""
    for (x, y, rx) in [(-12, 2, 7), (2, -4, 6), (12, 3, 6)]:
        o += f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{f1(rx * 0.5)}" fill="#ffffff" stroke="#9fc6dd" stroke-width="1.4"/>'
    return o


def isrevne():
    return path("M-9,-1 l5,2 l4,-3 l6,2", "none", "#ffffff", 1.6)


def skum():
    return path("M-9,0 q4.5,-3 9,0 q4.5,3 9,0", "none", "#ffffff", 2.2)


def lavaboble():
    return ('<circle cx="0" cy="0" r="4.5" fill="#ffcf33" stroke="#e0a31a" stroke-width="1.2"/>'
            '<circle cx="-1.2" cy="-1.4" r="1.4" fill="#fff6c4"/>')


# ------------------------------------------------------------------ landskaberne

def tegn(skriv):
    def landskab(navn, jordfarver, ting):
        m = f"landskaber/{navn}"
        for t, (a, b) in jordfarver.items():
            skriv(m, f"jord-{t}-0", jord(a), TERN)
            skriv(m, f"jord-{t}-1", jord(b), TERN)
        for fil, (body, vb) in ting.items():
            skriv(m, fil, body, vb)

    TRAE = (-34, -68, 68, 80)
    FYR = (-26, -78, 52, 90)
    BUSK = (-20, -24, 40, 32)
    BLOMST = (-10, -10, 20, 18)
    TOT = (-12, -12, 24, 14)
    BJERG = (-40, -46, 80, 64)

    # Sne og is: hvid jord, graner med sne og frosset vand.
    sne = {
        "fyr": (gran(sne=True), FYR),
        "trae-0": (gran(sne=True, skala=1.1), (-28, -84, 56, 96)),
        "trae-1": (birk_sne(), (-24, -66, 48, 74)),
        "trae-2": (gran(sne=True, moerk=True, skala=0.9), FYR),
        "busk": (busk_farve(C["leafD"], "#3f9a36", sne=True), BUSK),
        "busk-baer": (busk_farve(C["leafD"], "#3f9a36", baer="#e8402a", sne=True), BUSK),
        "bjerg": (bjerg_farve("#c9c4bb", "#b2aca0", "#9c968b", topstor=True), BJERG),
        "boelge": (isrevne(), (-12, -6, 24, 12)),
        "sten": (isflager(), (-20, -8, 40, 16)),
    }
    for k in "nosv":
        sne[f"kyst-{k}"] = (kyst_farve(k, "#ffffff", "#d7ecf7", 5), TERN)
    for v in range(4):
        sne[f"blomst-{v}"] = (snebunke(v), BLOMST)
    for v in range(3):
        sne[f"tot-{v}"] = (tot_farve(["#b8a072", "#a8925f", "#c4ae7e"][v], v), TOT)
    landskab("sne", {
        "graes": (C["snow"], C["snow2"]), "skov": ("#e8f0f6", "#dbe6ee"), "vand": ("#7fc8ec", "#6fbbe2"),
        "vadested": ("#b8e2f5", "#a9d8ef"), "guld": (C["snow"], C["snow2"]), "bjerg": ("#cfd6dc", "#c3cbd2"),
    }, sne)

    # Vulkanen: grå aske, brændte træer, mørke bjerge med lava og søer af lava.
    vul = {
        "fyr": (gran(moerk=True), FYR),
        "busk": (busk_farve("#6b6a3a", "#868446"), BUSK),
        "busk-baer": (busk_farve("#6b6a3a", "#868446", baer="#ff7a2e"), BUSK),
        "bjerg": (bjerg_farve("#6f6660", "#5c544f", "#4a433f", top="", lavastribe=True), BJERG),
        "lava-boble": (lavaboble(), (-6, -6, 12, 12)),
    }
    for v in range(3):
        vul[f"trae-{v}"] = (doedt_trae(v), TRAE)
        vul[f"tot-{v}"] = (tot_farve(["#8a8452", "#9a8a5a", "#7a7a4a"][v], v), TOT)
    for v in range(4):
        vul[f"blomst-{v}"] = (smaasten(v), BLOMST)
    landskab("vulkan", {
        "graes": ("#b4aa9a", "#aaa08f"), "skov": ("#9c9282", "#948a7a"), "guld": ("#b4aa9a", "#aaa08f"),
        "bjerg": ("#7d746c", "#736a62"), "lava": (C["lava"], C["lava2"]),
    }, vul)

    # Junglen: mørkegrøn jord, store træer med lianer, palmer, bregner og store blomster.
    jun = {
        "fyr": (palme(1), (-36, -72, 76, 84)),
        "busk": (bregne(), BUSK),
        "busk-baer": (bregne("#ff5a4d"), BUSK),
        "bjerg": (bjerg_farve("#a7a493", "#959282", "#837f70", top="", mos=True), BJERG),
    }
    for v in range(3):
        jun[f"trae-{v}"] = (jungletrae(v), (-40, -74, 80, 86))
        jun[f"tot-{v}"] = (tot_farve(["#3f9a36", "#4aa83e", "#2c7a2c"][v], v), TOT)
    for v, f in enumerate(["#ff5a4d", "#ff9a3c", "#ff6fae", "#b48cff"]):
        jun[f"blomst-{v}"] = (tropeblomst(f), BLOMST)
    landskab("jungle", {
        "graes": (C["jungle"], C["jungle2"]), "skov": ("#3f9a4c", "#389046"), "guld": (C["jungle"], C["jungle2"]),
        "vand": ("#3fb8c4", "#33a9b6"), "vadested": ("#7fd3d8", "#72c9cf"),
    }, jun)

    # Øen: som skoven, men med strand langs kysten, palmer og hvidt skum på havet.
    oe = {"fyr": (palme(1), (-36, -72, 76, 84)), "trae-2": (palme(-1), (-40, -72, 76, 84)), "boelge": (skum(), (-12, -6, 24, 12))}
    for k in "nosv":
        oe[f"kyst-{k}"] = (kyst_sand(k), TERN)
    landskab("oe", {"vand": ("#3fa3d9", "#3897cf")}, oe)

    # Floden: som skoven, men med siv på bredden og åkander på vandet.
    flod = {"boelge": (aakande(), (-10, -6, 20, 10))}
    for v in range(3):
        flod[f"tot-{v}"] = (siv(v), (-10, -20, 20, 22))
    landskab("flod", {}, flod)
