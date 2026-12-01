"""
Troldmandstårn, troldmand, dyrehospital og enhjørning i endelig stil (fase 6e).
Kaldes fra endelig.py. Figurer: anker (0, 0) mellem fødderne, vendt mod højre, med staa, gaa-0..3 og slaa-0..1.
Bygninger: anker i det øverste hjørne af første tern.
"""
from art import C, INK, P, ZH, box, cone, cyl, door, gable, heart, polyn, star, u_bunny, window, eyes
from endelig import f1, path, line, arm, ben
from endelig_dyr import TRIN4, HOP, oeje, sadel, skygge, fart_streger

GANG = [(0, 0, 0, 18), (-1.6, 0, 3, 0), (0, 0, 0, -18), (-1.6, 3, 0, 0)]
LILLA, LILLA_D, LILLA_L = C["purple"], C["purpleD"], "#c9b8f0"
KRYSTAL = "#8ff0ff"


def krystal(x, y, s=1.0, glimt=True):
    o = f'<g transform="translate({f1(x)},{f1(y)}) scale({s})">'
    o += f'<polygon points="0,-18 8,-6 0,4 -8,-6" fill="{KRYSTAL}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
    o += path("M-3,-9 L0,-14", "none", "#ffffff", 2)
    if glimt:
        o += path("M-14,-20 l-6,-4 M14,-20 l6,-4 M0,-26 v-7", "none", KRYSTAL, 3)
    return o + "</g>"


# ------------------------------------------------------------------ troldmandstårnet (1 x 1)

def b_troldmandstaarn():
    cx, cy = 0.5, 0.5
    o = polyn([P(0.04, 0.06), P(1.04, 0.06), P(1.04, 1.06), P(0.04, 1.06)], "#000", 'opacity="0.16"')
    # stensokkel
    o += box(0.12, 0.12, 0.76, 0.76, 0, 0.14, C["stoneM"], C["stone"], C["stoneD"], 2)
    o += cyl(cx, cy, 0.34, 0.14, 2.4, LILLA_L, "#b3a0e6", "#a690e0")
    # stenrækker på tårnet
    for k in range(1, 6):
        z = 0.14 + k * 0.4
        a, b = P(cx - 0.24, cy + 0.24, z), P(cx + 0.24, cy - 0.24, z)
        o += f'<path d="M{f1(a[0])},{f1(a[1])} Q{f1((a[0] + b[0]) / 2)},{f1((a[1] + b[1]) / 2 + 11)} {f1(b[0])},{f1(b[1])}" fill="none" stroke="#9a86d6" stroke-width="1.6"/>'
    # vinduer med lys
    for z in (1.2, 1.95):
        sx, sy = P(cx + 0.06, cy + 0.3, z)
        o += f'<rect x="{f1(sx - 4)}" y="{f1(sy - 14)}" width="8" height="14" rx="4" fill="#ffe58a" stroke="{INK}" stroke-width="2"/>'
    o += door(cx - 0.05, cy + 0.33, 0.14, "left", 0.28, 0.5, LILLA_D, at=0.1)
    # krans og spidst tag med stjerner
    o += cyl(cx, cy, 0.42, 2.54, 0.18, LILLA, LILLA, LILLA_D)
    o += cone(cx, cy, 0.46, 2.72, 1.6, LILLA, LILLA_D)
    ax, ay = P(cx, cy, 2.72)
    for (dx, dy, r) in ((-9, -28, 4.5), (6, -50, 4), (-1, -12, 4.5), (9, -20, 3)):
        o += star(ax + dx, ay + dy, r, C["gold"], 1.5)
    tx, ty = P(cx, cy, 4.32)
    o += krystal(tx, ty - 2)
    # en bog og en gryde ved døren
    b = P(0.2, 1.0)
    o += f'<ellipse cx="{f1(b[0] + 2)}" cy="{f1(b[1] - 6)}" rx="9" ry="5" fill="#4a3f5c" stroke="{INK}" stroke-width="2"/>'
    o += f'<ellipse cx="{f1(b[0] + 2)}" cy="{f1(b[1] - 9)}" rx="7" ry="2.6" fill="#7dfc9a" stroke="{INK}" stroke-width="1.4"/>'
    o += f'<circle cx="{f1(b[0] + 4)}" cy="{f1(b[1] - 15)}" r="2.2" fill="#7dfc9a" opacity="0.8"/>'
    return o


# ------------------------------------------------------------------ dyrehospitalet (2 x 2)

def b_dyrehospital():
    x = y = 0
    o = polyn([P(0.04, 0.04), P(2.04, 0.04), P(2.04, 2.04), P(0.04, 2.04)], "#000", 'opacity="0.15"')
    # have med græs og sti
    o += polyn([P(0.1, 1.78), P(1.9, 1.78), P(1.9, 1.98), P(0.1, 1.98)], "#d9c193", f'stroke="{INK}" stroke-width="1.4"')
    o += box(0.22, 0.22, 1.56, 1.56, 0, 0.1, C["stoneM"], C["stone"], C["stoneM"], 2)
    o += box(0.25, 0.25, 1.5, 1.5, 0.1, 0.9, "#ffffff", "#ffffff", "#e3ecf2")
    # grøn stribe langs væggene
    o += line(P(0.25, 1.75, 0.45), P(1.75, 1.75, 0.45), "#7fd0a0", 4)
    o += line(P(1.75, 0.25, 0.45), P(1.75, 1.75, 0.45), "#4fae7c", 4)
    o += door(0.25, 1.75, 0.1, "left", 0.35, 0.55, "#7fd0a0", at=0.75)
    o += window(0.25, 1.75, 0.45, "left", at=0.3)
    o += window(1.75, 0.25, 0.4, "right", at=0.45)
    o += window(1.75, 0.25, 0.4, "right", at=1.05)
    o += gable(0.15, 0.15, 1.7, 1.7, 1.0, 0.75, "#7fd0a0", "#4fae7c", "#e3ecf2")
    # skilt med hjerte og plaster
    a = P(1.75, 1.0, 1.32)
    o += f'<circle cx="{f1(a[0])}" cy="{f1(a[1])}" r="15" fill="#fff" stroke="{INK}" stroke-width="2.4"/>'
    o += heart(a[0], a[1] + 1, 0.8)
    o += f'<rect x="{f1(a[0] - 6)}" y="{f1(a[1] - 4)}" width="12" height="5" rx="2" fill="#ffe0b0" stroke="{INK}" stroke-width="1.2" transform="rotate(-30 {f1(a[0])} {f1(a[1] - 2)})"/>'
    # kaninen med førstehjælpstaske
    b = P(0.72, 2.22)
    o += u_bunny(b[0], b[1], 0.75)
    t = (b[0] + 12, b[1] - 8)
    o += f'<rect x="{f1(t[0] - 6)}" y="{f1(t[1] - 5)}" width="12" height="9" rx="2" fill="#ff5a6a" stroke="{INK}" stroke-width="1.6"/>'
    o += path(f"M{f1(t[0])},{f1(t[1] - 3)} v5 M{f1(t[0] - 2.5)},{f1(t[1] - 0.5)} h5", "none", "#ffffff", 1.8)
    return o


# ------------------------------------------------------------------ troldmanden

def u_troldmand(g=None, slag=None):
    bob, lv, hv, sv = GANG[g] if g is not None else (0, 0, 0, 0)
    if slag is not None:
        bob = [-1, 0][slag]
    o = '<ellipse cx="0" cy="1" rx="14" ry="5.3" fill="#000" opacity="0.22"/>'
    o += ben(-4.5, lv, LILLA_D, "#5a3418") + ben(4.5, hv, LILLA_D, "#5a3418")
    o += f'<g transform="translate(0,{bob})">'
    o += arm(-10, -29, 12 + sv, LILLA_D)
    # kappen med stjerner
    o += path("M-15,-4 L-10,-32 Q0,-36 10,-32 L15,-4 Q0,0 -15,-4 Z", LILLA)
    o += path("M15,-4 L10,-32 Q6,-34 4,-34 L7,-2 Q12,-3 15,-4 Z", LILLA_D, None)
    o += path("M-15,-4 L-10,-32 Q0,-36 10,-32 L15,-4 Q0,0 -15,-4 Z", "none")
    o += star(-5, -14, 4, C["gold"], 1.3) + star(5, -22, 3.2, C["gold"], 1.2)
    # hovedet med langt hvidt skæg
    o += f'<circle cx="0" cy="-42" r="11.5" fill="{C["skin"]}" stroke="{INK}" stroke-width="2.4"/>'
    o += path("M-10,-38 Q-11,-18 1,-15 Q11,-19 10,-38 Q0,-34 -10,-38 Z", "#ffffff", INK, 2)
    o += path("M-4,-30 q4,3 8,0 M-2,-24 q3,2 6,0", "none", "#d8dde6", 1.4)
    o += eyes(1, -44, 3.4, 4.3, 1.2)
    o += f'<circle cx="2" cy="-38.5" r="2.4" fill="#ffb59a" stroke="{INK}" stroke-width="1.2"/>'
    # hatten
    o += path("M-16,-50 L16,-50 Q10,-54 5,-80 Q-2,-62 -16,-50 Z", LILLA)
    o += f'<rect x="-17" y="-53" width="34" height="6" rx="3" fill="{LILLA_D}" stroke="{INK}" stroke-width="2"/>'
    o += star(4, -63, 4, C["gold"], 1.3)
    # staven med krystal
    STAV = (f'<rect x="-2.2" y="-34" width="4.4" height="48" rx="2" fill="{C["woodM"]}" stroke="{INK}" stroke-width="1.8"/>'
            + krystal(0, -34, 0.9, glimt=slag == 1))
    if slag is None:
        o += arm(10, -29, -12 - sv * 0.5, LILLA, vaerktoej=STAV, t=12 + sv * 0.5)
    else:
        a = [-130, -95][slag]
        o += arm(10, -29, a, LILLA, vaerktoej=STAV, t=[100, 95][slag])
        if slag == 1:
            # et lyn farer ud af staven
            o += path("M36,-50 l8,4 l-5,3 l10,5", "none", INK, 5)
            o += path("M36,-50 l8,4 l-5,3 l10,5", "none", "#ffe14d", 3)
    return o + "</g>"


# ------------------------------------------------------------------ enhjørningen

REGNBUE = ("#ff6b6b", "#ffb84d", "#ffe14d", "#6fd46f", "#5ab0ff", "#b07aff")


def u_enhjoerning(team="blue", g=None, slag=None):
    loeft = TRIN4[g] if g is not None else (0, 0, 0, 0)
    bob = HOP[g] if g is not None else 0
    hoved_a = 0
    if slag == 0:
        hoved_a, bob = -14, -1.5
    elif slag == 1:
        hoved_a, bob = 12, 0.5
    o = skygge(26)
    for lx, l in ((-14, loeft[3]), (10, loeft[1])):
        o += f'<rect x="{lx - 4}" y="{-19 - l}" width="8" height="18" rx="3" fill="#eef0ff" stroke="{INK}" stroke-width="2.2"/>'
        o += f'<rect x="{lx - 4}" y="{-6 - l}" width="8" height="5" rx="2" fill="#c9a2ff"/>'
    o += f'<g transform="translate(0,{bob})">'
    # halen i regnbuens farver
    for i, cc in enumerate(REGNBUE):
        o += path(f"M-22,{f1(-30 + i * 2.2)} q-12,{4 + i} -7,{f1(17 + i * 1.5)}", "none", cc, 3.2)
    o += f'<ellipse cx="0" cy="-27" rx="24" ry="13" fill="#ffffff" stroke="{INK}" stroke-width="2.5"/>'
    o += path("M-18,-20 Q0,-12 18,-20", "none", "#e3e6f6", 3)
    o += sadel(-3, -39, 16, team)
    # hovedet med horn og manke, drejet om halsen
    h = path("M12,-32 Q14,-54 28,-58 Q42,-58 42,-47 Q40,-38 29,-40 Q25,-30 21,-22 Z", "#ffffff")
    h += path("M28,-58 L33,-79 L36,-56 Z", C["gold"], INK, 2)
    h += path("M30,-64 l4,1 M31,-70 l3,1", "none", C["goldD"], 1.4)
    for i, cc in enumerate(("#ff6b6b", "#ffe14d", "#5ab0ff", "#b07aff")):
        h += path(f"M{24 - i * 2},{-57 + i * 4} q-9,4 -11,{10 + i}", "none", cc, 3.4)
    h += oeje(31, -49, 4.4)
    h += f'<circle cx="36" cy="-43" r="2.6" fill="#ffb0c8"/>'
    h += path("M38,-41 q2,1 3,-1", "none", INK, 1.4)
    o += drej_om(18, -30, hoved_a, h)
    o += "</g>"
    for lx, l in ((-8, loeft[2]), (16, loeft[0])):
        o += f'<rect x="{lx - 4}" y="{-19 - l}" width="8" height="18" rx="3" fill="#ffffff" stroke="{INK}" stroke-width="2.2"/>'
        o += f'<rect x="{lx - 4}" y="{-6 - l}" width="8" height="5" rx="2" fill="#c9a2ff"/>'
    if slag == 0:
        # regnbuen, der heler
        for i, cc in enumerate(REGNBUE):
            r = 30 - i * 3
            o += f'<path d="M{f1(30 - r)},-70 A{r},{r} 0 0 1 {f1(30 + r)},-70" fill="none" stroke="{cc}" stroke-width="3.2"/>'
    elif slag == 1:
        o += fart_streger(46, -60)
    return o


def drej_om(x, y, a, indhold):
    return f'<g transform="rotate({f1(a)} {f1(x)} {f1(y)})">{indhold}</g>'


def tegn(skriv):
    skriv("bygninger/troldmandstaarn", "troldmandstaarn", b_troldmandstaarn(), (-40, -186, 80, 224))
    skriv("bygninger/dyrehospital", "dyrehospital", b_dyrehospital(), (-74, -118, 148, 192))
    for navn, f, vb in [
        ("troldmand", u_troldmand, (-48, -108, 112, 114)),
        ("enhjoerning", u_enhjoerning, (-50, -104, 112, 114)),
    ]:
        m = "figurer/" + navn
        skriv(m, "staa", f(), vb)
        for i in range(4):
            skriv(m, f"gaa-{i}", f(g=i), vb)
        for i in range(2):
            skriv(m, f"slaa-{i}", f(slag=i), vb)
