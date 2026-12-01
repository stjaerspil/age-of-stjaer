"""
Bistadet i endelig stil (fase 6k), fra designudkastet: en halmkube på et lille bord, med bier og blomster.
Kaldes fra endelig.py. Anker i det øverste hjørne af ternet (1 x 1).
"""
from art import C, INK, P
from endelig import f1, path

HALM, HALM_D, HALM_L = "#f2c14e", "#d69a2a", "#ffe08a"


def bi(x, y, s=1.0, a=0):
    o = f'<g transform="translate({f1(x)},{f1(y)}) rotate({a}) scale({s})">'
    o += '<ellipse cx="-2" cy="-5" rx="4" ry="5" fill="#ffffff" stroke="#2b2420" stroke-width="1.2" opacity="0.9"/>'
    o += '<ellipse cx="3" cy="-5" rx="4" ry="5" fill="#ffffff" stroke="#2b2420" stroke-width="1.2" opacity="0.9"/>'
    o += f'<ellipse cx="0" cy="0" rx="6.5" ry="4.5" fill="#ffd23a" stroke="{INK}" stroke-width="1.6"/>'
    o += f'<path d="M-2,-4 v8 M2,-4 v8" stroke="{INK}" stroke-width="1.8"/>'
    o += f'<circle cx="6" cy="-1" r="1" fill="{INK}"/>'
    return o + "</g>"


def blomst(x, y, farve):
    o = ""
    for dx, dy in ((-3, 0), (3, 0), (0, -3), (0, 3)):
        o += f'<circle cx="{f1(x + dx)}" cy="{f1(y + dy)}" r="2.6" fill="{farve}" stroke="{INK}" stroke-width="0.9"/>'
    return o + f'<circle cx="{f1(x)}" cy="{f1(y)}" r="1.8" fill="#ffe14d"/>'


def b_bistade():
    cx, cy = 0.5, 0.5
    sx, sy = P(cx, cy)
    o = f'<ellipse cx="{f1(sx)}" cy="{f1(sy + 3)}" rx="28" ry="13" fill="#000" opacity="0.16"/>'
    # blomster i græsset rundt om
    for (gx, gy, farve) in ((0.15, 0.85, C["pink"]), (0.9, 0.75, "#b07aff"), (0.85, 0.2, "#ffffff"), (0.2, 0.3, C["pink"])):
        p = P(gx, gy)
        o += path(f"M{f1(p[0])},{f1(p[1])} v-6", "none", C["leafD"], 1.6) + blomst(p[0], p[1] - 7, farve)
    # et lille bord af træ
    o += f'<rect x="{f1(sx - 22)}" y="{f1(sy - 12)}" width="44" height="7" rx="2" fill="{C["wood"]}" stroke="{INK}" stroke-width="2"/>'
    o += f'<rect x="{f1(sx - 18)}" y="{f1(sy - 5)}" width="5" height="10" fill="{C["woodM"]}" stroke="{INK}" stroke-width="1.6"/>'
    o += f'<rect x="{f1(sx + 13)}" y="{f1(sy - 5)}" width="5" height="10" fill="{C["woodM"]}" stroke="{INK}" stroke-width="1.6"/>'
    # halmkuben: en kuppel med ringe
    by = sy - 12
    o += f'<path d="M{f1(sx - 20)},{f1(by)} Q{f1(sx - 22)},{f1(by - 40)} {f1(sx)},{f1(by - 44)} Q{f1(sx + 22)},{f1(by - 40)} {f1(sx + 20)},{f1(by)} Z" fill="{HALM}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    for i, (hw, hy) in enumerate(((19, -9), (18, -18), (16, -27), (12, -35))):
        o += path(f"M{f1(sx - hw)},{f1(by + hy)} Q{f1(sx)},{f1(by + hy + 5)} {f1(sx + hw)},{f1(by + hy)}", "none", HALM_D, 2)
    o += path(f"M{f1(sx - 8)},{f1(by - 38)} q4,-3 9,-2", "none", HALM_L, 2.4)
    # indgang og et skilt med en honningdråbe
    o += f'<path d="M{f1(sx - 6)},{f1(by)} q6,-9 12,0 Z" fill="{INK}"/>'
    o += f'<path d="M{f1(sx + 10)},{f1(by - 24)} q5,6 0,10 q-5,-4 0,-10 Z" fill="#ffb02e" stroke="{INK}" stroke-width="1.4"/>'
    # bierne svirrer rundt
    for (dx, dy, s, a) in ((-26, -46, 0.9, -10), (22, -58, 1.0, 15), (30, -30, 0.8, 0), (-14, -66, 0.75, 20)):
        o += bi(sx + dx, by + dy, s, a)
    o += path(f"M{f1(sx - 22)},{f1(by - 42)} q8,-10 16,-4 M{f1(sx + 16)},{f1(by - 54)} q-6,-10 -14,-6", "none", INK, 1.2, 'stroke-dasharray="2 3" opacity="0.6"')
    return o


def tegn(skriv):
    skriv("bygninger/bistade", "bistade", b_bistade(), (-40, -96, 80, 134))
