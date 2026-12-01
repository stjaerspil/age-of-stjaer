"""
Kæmpetrolden i endelig stil (fase 6m): fjendens boss, fra designudkastet. En trold i halvanden gange størrelse,
med mørkere hud, en guldkrone og en kæde af sten om halsen. Kaldes fra endelig.py.
Anker (0, 0) mellem fødderne, vendt mod højre, med staa, gaa-0..3 og slaa-0..1.
"""
from art import C, INK
from endelig import f1
from endelig_figurer import u_trold, gang

S = 1.5
HUD, HUD_D = "#6f9a5a", "#4f7440"


def krone(x, y):
    o = f'<path d="M{f1(x - 13)},{f1(y)} l-2,-15 l8,7 l7,-12 l7,12 l8,-7 l-2,15 Z" fill="{C["gold"]}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
    for dx, farve in ((-7, C["red"]), (0, C["blue"]), (7, C["red"])):
        o += f'<circle cx="{f1(x + dx)}" cy="{f1(y - 5)}" r="2.2" fill="{farve}" stroke="{INK}" stroke-width="1"/>'
    return o


def u_kaempetrold(g=None, slag=None):
    o = f'<g transform="scale({S})">{u_trold(g=g, slag=slag, hud=HUD, hudD=HUD_D)}'
    bob = gang(g)[0]
    if slag is not None:
        bob = [-1.5, 1.5][slag]
    # kronen sidder på hovedet og hopper med; en kæde af sten om halsen
    o += f'<g transform="translate(0,{bob})">{krone(2, -68)}'
    for i, dx in enumerate((-10, -5, 0, 5, 10)):
        o += f'<circle cx="{dx + 1}" cy="{-41 + abs(dx) * 0.25}" r="2.6" fill="{C["stone"]}" stroke="{INK}" stroke-width="1.2"/>'
    o += "</g></g>"
    return o


def tegn(skriv):
    vb = (-88, -150, 186, 158)
    m = "figurer/kaempetrold"
    skriv(m, "staa", u_kaempetrold(), vb)
    for i in range(4):
        skriv(m, f"gaa-{i}", u_kaempetrold(g=i), vb)
    for i in range(2):
        skriv(m, f"slaa-{i}", u_kaempetrold(slag=i), vb)
