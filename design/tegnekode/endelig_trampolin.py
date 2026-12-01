"""
Trampolinen i endelig stil (fase 6o), fra designudkastet: en rund trampolin med blå dug, en rød og hvid kant og
fjedre hele vejen rundt, på fire korte ben. Kaldes fra endelig.py. Anker i det øverste hjørne af ternet.
"""
import math

from art import C, INK, P
from endelig import f1, line

HOEJDE = 0.55
R_YDRE = 0.5
R_INDRE = 0.36
R_DUG = 0.3


def ring_pkt(cx, cy, r, z, n=28):
    """Punkter på en vandret cirkel på kortet (i tern) i højden z."""
    return [P(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n), z) for i in range(n)]


def pts(ps):
    return " ".join(f"{f1(x)},{f1(y)}" for x, y in ps)


def b_trampolin():
    cx, cy = 0.5, 0.5
    sx, sy = P(cx, cy)
    o = f'<ellipse cx="{f1(sx)}" cy="{f1(sy + 3)}" rx="38" ry="18" fill="#000" opacity="0.18"/>'
    # fire ben, de bageste først
    for v in (225, 315, 135, 45):
        a = math.radians(v)
        top = P(cx + 0.42 * math.cos(a), cy + 0.42 * math.sin(a), HOEJDE - 0.1)
        bund = P(cx + 0.46 * math.cos(a), cy + 0.46 * math.sin(a), 0)
        o += line(top, bund, INK, 7) + line(top, bund, "#6b7580", 3.5)
    # kantens side (et rødt bånd under kanten, kun den forreste halvdel ses)
    top = ring_pkt(cx, cy, R_YDRE, HOEJDE, 40)
    bund = ring_pkt(cx, cy, R_YDRE, HOEJDE - 0.16, 40)
    for i in range(40):
        j = (i + 1) % 40
        o += f'<polygon points="{pts([top[i], top[j], bund[j], bund[i]])}" fill="#c8453a" stroke="#c8453a" stroke-width="0.8"/>'
    o += f'<polygon points="{pts(bund)}" fill="none" stroke="{INK}" stroke-width="2.6"/>'
    # kanten: en tyk ring, og dugen indeni
    o += f'<polygon points="{pts(ring_pkt(cx, cy, R_YDRE, HOEJDE))}" fill="{C["red"]}" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>'
    ydre = ring_pkt(cx, cy, R_YDRE, HOEJDE, 16)
    indre = ring_pkt(cx, cy, R_INDRE, HOEJDE, 16)
    # hvide felter på kanten
    for i in range(0, 16, 2):
        j = (i + 1) % 16
        o += f'<polygon points="{pts([ydre[i], ydre[j], indre[j], indre[i]])}" fill="#ffffff"/>'
    o += f'<polygon points="{pts(ring_pkt(cx, cy, R_YDRE, HOEJDE))}" fill="none" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>'
    # fjedre fra kanten ind til dugen
    for i in range(16):
        a, b = ring_pkt(cx, cy, R_INDRE, HOEJDE, 16)[i], ring_pkt(cx, cy, R_DUG - 0.02, HOEJDE, 16)[i]
        o += line(a, b, "#9aa4ad", 2)
    o += f'<polygon points="{pts(ring_pkt(cx, cy, R_DUG, HOEJDE))}" fill="{C["blue"]}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
    # glans på dugen
    g = P(cx - 0.08, cy - 0.06, HOEJDE)
    o += f'<ellipse cx="{f1(g[0])}" cy="{f1(g[1])}" rx="11" ry="4" fill="#ffffff" opacity="0.45"/>'
    # små fartstreger over trampolinen, så den ligner noget man hopper på
    t = P(cx, cy, HOEJDE)
    for dx in (-14, 0, 14):
        o += line((t[0] + dx, t[1] - 18 - abs(dx) * 0.3), (t[0] + dx * 1.15, t[1] - 30 - abs(dx) * 0.3), INK, 2.4)
    return o


def tegn(skriv):
    skriv("bygninger/trampolin", "trampolin", b_trampolin(), (-46, -54, 92, 96))
