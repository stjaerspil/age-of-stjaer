"""
Jordhajen og lavabamsen i endelig stil (fase 6p), fra version 1. Laves i dyrehulen.
Kaldes fra endelig.py. Anker (0, 0) under figuren, vendt mod højre, med staa, gaa-0..3 og slaa-0..1.
Jordhajen svømmer under jorden: kun finnen stikker op af en jordbunke. Når den slår, springer den op med åben mund.
Lavabamsen er en bamse af mørk lavasten med glødende revner og små flammer på hovedet.
"""
from art import C, INK
from endelig import f1, path
from endelig_dyr import oeje, skygge

JORD, JORD_D, JORD_L = "#9a6a3e", "#6e4826", "#c08a55"
HAJ, HAJ_D, HAJ_L = "#7d93a8", "#5a6f84", "#dfe8ef"
STEN, STEN_D = "#5b3a33", "#3e2622"
GLOED, GLOED_L = "#ff7a1a", "#ffd23f"


# ------------------------------------------------------------------ jordhajen

def jordbunke(w=30, h=9):
    o = f'<path d="M{-w},0 Q{-w * 0.6},{-h} 0,{-h * 1.1} Q{w * 0.6},{-h} {w},0 Z" fill="{JORD}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
    for x, y in ((-14, -4), (6, -6), (16, -3)):
        o += f'<ellipse cx="{x}" cy="{y}" rx="3" ry="1.6" fill="{JORD_D}"/>'
    return o


def finne(x, y, s=1.0, team="blue"):
    o = f'<g transform="translate({f1(x)},{f1(y)}) scale({s})">'
    o += f'<path d="M-10,0 Q-6,-18 8,-28 Q4,-14 10,0 Z" fill="{HAJ}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
    o += path("M-4,-6 Q0,-16 6,-22", "none", HAJ_L, 2, 'opacity="0.7"')
    # et lille bånd i holdets farve, så man kan se, hvis hajen er
    o += f'<path d="M-8,-6 L9,-6 L9.5,-1 L-9,-1 Z" fill="{C[team]}" stroke="{INK}" stroke-width="1.4"/>'
    return o + "</g>"


def klumper(g):
    """Jordklumper, der flyver bag hajen, mens den svømmer."""
    o = ""
    for i, (dx, dy) in enumerate(((-30, -10), (-36, -4), (-26, -16))):
        k = (g + i) % 4
        o += f'<circle cx="{dx - k * 2}" cy="{dy - k * 1.5}" r="{2.6 - i * 0.4}" fill="{JORD_L}" stroke="{INK}" stroke-width="1.2"/>'
    return o


def u_jordhaj(team="blue", g=None, slag=None):
    o = skygge(26)
    if slag is not None:
        # springer op af jorden med åben (0) eller lukket (1) mund
        o += jordbunke(34, 8)
        aaben = slag == 0
        o += f'<g transform="translate(2,-6) rotate(-18)">'
        o += f'<path d="M-16,0 Q-18,-26 0,-36 Q16,-30 18,-12 L18,0 Z" fill="{HAJ}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
        o += f'<path d="M-10,0 Q-10,-14 4,-18 Q12,-14 12,0 Z" fill="{HAJ_L}"/>'
        if aaben:
            o += f'<path d="M2,-30 Q22,-38 30,-26 L10,-20 L30,-12 Q22,-2 4,-8 Z" fill="#c2405a" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
            for x in (12, 18, 24):
                o += f'<path d="M{x},-28 l2,5 l2,-5 Z M{x},-11 l2,-5 l2,5 Z" fill="#fff" stroke="{INK}" stroke-width="0.9"/>'
        else:
            o += path("M6,-20 Q16,-16 26,-20", "none", INK, 2.4)
            o += f'<circle cx="24" cy="-28" r="3" fill="#ffb0a8" opacity="0.8"/>'
        o += oeje(-2, -26, 4)
        o += f'<path d="M-12,-30 Q-20,-44 -6,-48 Q-6,-38 -2,-34 Z" fill="{HAJ_D}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
        o += "</g>"
        if not aaben:
            o += path("M30,-40 l6,-4 M32,-30 l8,0", "none", INK, 2)
        return o
    # under jorden: kun finnen og en jordbunke
    sving = [0, -3, 0, 3][g] if g is not None else 0
    o += jordbunke()
    o += finne(sving * 0.5, -6, 1, team)
    if g is not None:
        o += klumper(g)
        o += path("M22,-2 q6,-3 10,0", "none", JORD_D, 2)
    return o


# ------------------------------------------------------------------ lavabamsen

def revner(x, y, s=1.0):
    return path(f"M{x},{y} l{4 * s},{6 * s} l{-3 * s},{5 * s} l{4 * s},{6 * s}", "none", GLOED, 2.4)


def flamme(x, y, s=1.0):
    return (f'<path d="M{x},{y} q{-6 * s},{-8 * s} 0,{-16 * s} q{2 * s},{6 * s} {5 * s},{8 * s} q{2 * s},{5 * s} {-5 * s},{8 * s} Z" fill="{GLOED}" stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>'
            f'<path d="M{x},{y - 2 * s} q{-2 * s},{-4 * s} 0,{-8 * s} q{2 * s},{4 * s} 0,{8 * s} Z" fill="{GLOED_L}"/>')


def u_lavabamse(team="blue", g=None, slag=None):
    o = skygge(20)
    bob = [0, -1.5, 0, -1.5][g] if g is not None else 0
    ben = [(0, 0), (-3, 0), (0, 0), (0, -3)][g] if g is not None else (0, 0)
    # ben
    o += f'<ellipse cx="-8" cy="{-4 + ben[0]}" rx="6.5" ry="5" fill="{STEN}" stroke="{INK}" stroke-width="2"/>'
    o += f'<ellipse cx="8" cy="{-4 + ben[1]}" rx="6.5" ry="5" fill="{STEN}" stroke="{INK}" stroke-width="2"/>'
    o += f'<g transform="translate(0,{bob})">'
    # krop med glødende mave
    o += f'<ellipse cx="0" cy="-19" rx="15" ry="16" fill="{STEN}" stroke="{INK}" stroke-width="2.4"/>'
    o += f'<ellipse cx="2" cy="-16" rx="8.5" ry="9.5" fill="{GLOED}"/>'
    o += f'<ellipse cx="2" cy="-15" rx="5" ry="6" fill="{GLOED_L}"/>'
    o += revner(-11, -28, 0.8)
    # bagerste arm, og forreste arm, der slår
    o += f'<ellipse cx="-14" cy="-18" rx="5" ry="8" fill="{STEN_D}" stroke="{INK}" stroke-width="2"/>'
    if slag is None:
        o += f'<ellipse cx="14" cy="-17" rx="5" ry="8" fill="{STEN}" stroke="{INK}" stroke-width="2"/>'
    else:
        vinkel = -70 if slag == 0 else 40
        o += f'<g transform="rotate({vinkel} 12 -24)"><ellipse cx="12" cy="-14" rx="5" ry="9.5" fill="{STEN}" stroke="{INK}" stroke-width="2"/>'
        o += f'<circle cx="12" cy="-6" r="4" fill="{GLOED}" stroke="{INK}" stroke-width="1.4"/></g>'
        if slag == 1:
            o += flamme(30, -6, 0.9) + flamme(22, 0, 0.7)
            o += path("M30,-24 l7,-3 M31,-17 l8,0", "none", INK, 2)
    # hoved med ører, snude og flammer på toppen
    o += f'<circle cx="-8" cy="-48" r="5.5" fill="{STEN}" stroke="{INK}" stroke-width="2"/><circle cx="-8" cy="-48" r="2.6" fill="{GLOED}"/>'
    o += f'<circle cx="10" cy="-48" r="5.5" fill="{STEN}" stroke="{INK}" stroke-width="2"/><circle cx="10" cy="-48" r="2.6" fill="{GLOED}"/>'
    o += flamme(1, -50, 0.75)
    o += f'<circle cx="1" cy="-38" r="12" fill="{STEN}" stroke="{INK}" stroke-width="2.4"/>'
    o += f'<ellipse cx="7" cy="-34" rx="6" ry="4.5" fill="{GLOED_L}" stroke="{INK}" stroke-width="1.6"/>'
    o += f'<ellipse cx="9" cy="-36" rx="2.4" ry="1.7" fill="{INK}"/>'
    o += oeje(-1, -40, 3.4) + oeje(8, -41, 2.8)
    o += revner(-9, -44, 0.5)
    # tørklæde i holdets farve
    o += path("M-9,-28 Q1,-24 11,-28", "none", INK, 6) + path("M-9,-28 Q1,-24 11,-28", "none", C[team], 3.6)
    o += "</g>"
    return o


def tegn(skriv):
    for navn, f, vb in [
        ("jordhaj", u_jordhaj, (-44, -58, 92, 66)),
        ("lavabamse", u_lavabamse, (-36, -66, 76, 74)),
    ]:
        m = "figurer/" + navn
        skriv(m, "staa", f(), vb)
        for i in range(4):
            skriv(m, f"gaa-{i}", f(g=i), vb)
        for i in range(2):
            skriv(m, f"slaa-{i}", f(slag=i), vb)
