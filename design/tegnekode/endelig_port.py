"""
Porten i muren og vindebroen over voldgraven i endelig stil (fase 6r), fra version 1.
Kaldes fra endelig.py. Anker i det øverste hjørne af ternet, som muren og voldgraven.
Hver findes i to retninger: x (muren går fra nv til so) og y (fra no til sv).
"""
from art import C, INK, P, box, polyn
from endelig import f1, line
from endelig_bygninger import MUR_H, MUR_T, murstykke, b_voldgrav

TRAE, TRAE_D, TRAE_L = "#a0693a", "#7a4c26", "#c58a55"


def b_port(langs):
    """En åben port: to korte murstykker, to stolper og en bjælke over en åben gennemgang."""
    a0 = 0.5 - MUR_T / 2
    hp = MUR_H + 0.15
    o = ""

    def xy(u, v):
        """u langs muren, v på tværs."""
        return (u, v) if langs == "x" else (v, u)

    def kasse(u, v, du, dv, z, h, top, venstre, hoejre, sw=2.5):
        x, y = xy(u, v)
        w, d = (du, dv) if langs == "x" else (dv, du)
        return box(x, y, w, d, z, h, top, venstre, hoejre, sw)

    skygge = [P(*xy(0, a0 - 0.06)), P(*xy(1, a0 - 0.06)), P(*xy(1, a0 + MUR_T + 0.1)), P(*xy(0, a0 + MUR_T + 0.1))]
    o += polyn(skygge, "#000", 'opacity="0.14"')
    # vejen gennem porten
    vej = [P(*xy(0.3, 0)), P(*xy(0.7, 0)), P(*xy(0.7, 1)), P(*xy(0.3, 1))]
    o += polyn(vej, "#d8b682", 'opacity="0.85"')
    # bageste murstykke og stolpe først
    x0, y0 = xy(0, a0)
    o += murstykke(x0, y0, *((0.18, MUR_T) if langs == "x" else (MUR_T, 0.18)), 0, MUR_H, langs)
    o += kasse(0.16, a0 - 0.04, 0.12, MUR_T + 0.08, 0, hp, C["stone"], C["stone"], C["stoneM"])
    o += kasse(0.72, a0 - 0.04, 0.12, MUR_T + 0.08, 0, hp, C["stone"], C["stone"], C["stoneM"])
    x1, y1 = xy(0.84, a0)
    o += murstykke(x1, y1, *((0.16, MUR_T) if langs == "x" else (MUR_T, 0.16)), 0, MUR_H, langs)
    # bjælken over porten, med et lille flag i holdets farve
    o += kasse(0.14, a0 + MUR_T / 2 - 0.08, 0.72, 0.16, hp, 0.16, TRAE_L, TRAE, TRAE_D, 2.2)
    m = P(*xy(0.5, a0 + MUR_T / 2), hp + 0.14)
    o += line(m, (m[0], m[1] - 16), INK, 2.4)
    o += f'<path d="M{f1(m[0])},{f1(m[1] - 16)} l11,3 l-11,4 Z" fill="{C["blue"]}" stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>'
    return o


def b_bro(langs):
    """Voldgraven med en vindebro af planker hen over vandet, på tværs af kanalen, og to kæder."""
    arme = ["nv", "so"] if langs == "x" else ["no", "sv"]
    o = b_voldgrav(arme)

    def xy(u, v):
        """u langs kanalen, v på tværs (broen går på tværs)."""
        return (u, v) if langs == "x" else (v, u)

    z = 0.12
    hoved = [P(*xy(0.28, -0.02), z), P(*xy(0.72, -0.02), z), P(*xy(0.72, 1.02), z), P(*xy(0.28, 1.02), z)]
    side = [P(*xy(0.28, 1.02), z), P(*xy(0.72, 1.02), z), P(*xy(0.72, 1.02), 0), P(*xy(0.28, 1.02), 0)] if langs == "x" else \
        [P(*xy(0.72, -0.02), z), P(*xy(0.72, 1.02), z), P(*xy(0.72, 1.02), 0), P(*xy(0.72, -0.02), 0)]
    o += polyn(side, TRAE_D, f'stroke="{INK}" stroke-width="2"')
    o += polyn(hoved, TRAE, f'stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"')
    for i in range(1, 7):
        v = -0.02 + i * 1.04 / 7
        o += line(P(*xy(0.28, v), z), P(*xy(0.72, v), z), TRAE_D, 1.8)
    # rækværk med kæder til begge sider
    for u in (0.28, 0.72):
        for v in (0.08, 0.92):
            a = P(*xy(u, v), z)
            o += line(a, (a[0], a[1] - 14), INK, 4.5) + line(a, (a[0], a[1] - 14), TRAE_L, 2.4)
        a = P(*xy(u, 0.08), z)
        b = P(*xy(u, 0.92), z)
        o += f'<path d="M{f1(a[0])},{f1(a[1] - 12)} Q{f1((a[0] + b[0]) / 2)},{f1((a[1] + b[1]) / 2 - 4)} {f1(b[0])},{f1(b[1] - 12)}" fill="none" stroke="#6b7580" stroke-width="2" stroke-dasharray="3 2"/>'
    return o


def tegn(skriv):
    for langs in ("x", "y"):
        skriv("bygninger/mur", f"mur-aaben-{langs}", b_port(langs), (-36, -58, 72, 96))
        skriv("bygninger/voldgrav", f"voldgrav-aaben-{langs}", b_bro(langs), (-36, -20, 72, 58))
