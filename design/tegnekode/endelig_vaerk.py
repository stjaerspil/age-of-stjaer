"""
Kanontårn, værksted og katapult i endelig stil (fase 6h), fra version 1.
Kaldes fra endelig.py. Figurer: anker (0, 0) mellem fødderne (her midt mellem hjulene), vendt mod højre,
med staa, gaa-0..3 og slaa-0..1. Bygninger: anker i det øverste hjørne af første tern.
"""
import math

from art import C, INK, P, box, cyl, gable, polyn, flag
from endelig import f1, path, line
from endelig_bygninger import skygge as byg_skygge, planker_venstre, planker_hoejre, doer_venstre, trappesten, vindue_hoejre, tagsten
from endelig_dyr import skygge

JERN, JERN_D = "#5b6270", "#3a3f4a"
BALLON = "#5ab0ff"


def kanonkugle(x, y, r=6):
    o = f'<circle cx="{f1(x)}" cy="{f1(y)}" r="{r}" fill="{JERN_D}" stroke="{INK}" stroke-width="1.8"/>'
    return o + f'<circle cx="{f1(x - r * 0.35)}" cy="{f1(y - r * 0.35)}" r="{f1(r * 0.3)}" fill="#ffffff" opacity="0.5"/>'


def vandballon(x, y, r=7):
    o = f'<ellipse cx="{f1(x)}" cy="{f1(y)}" rx="{r}" ry="{f1(r * 1.1)}" fill="{BALLON}" stroke="{INK}" stroke-width="1.8"/>'
    o += f'<path d="M{f1(x - 2)},{f1(y + r * 1.1)} l2,3 l2,-3" fill="{BALLON}" stroke="{INK}" stroke-width="1.4" stroke-linejoin="round"/>'
    return o + f'<ellipse cx="{f1(x - r * 0.35)}" cy="{f1(y - r * 0.45)}" rx="{f1(r * 0.25)}" ry="{f1(r * 0.35)}" fill="#ffffff" opacity="0.7"/>'


# ------------------------------------------------------------------ kanontårnet (1 x 1): lavt og tykt med en stor kanon

def b_kanontaarn(team="blue"):
    col, colD = C[team], C[team + "D"]
    cx, cy = 0.5, 0.5
    sx, sy = P(cx, cy)
    o = f'<ellipse cx="{f1(sx)}" cy="{f1(sy + 3)}" rx="34" ry="16" fill="#000" opacity="0.18"/>'
    # flaget står bagerst
    fp = P(cx, cy, 0.12 + 0.95 + 0.2)
    o += flag(fp[0] - 16, fp[1] - 8, col, 30)
    o += cyl(cx, cy, 0.46, 0, 0.12, C["stoneM"], C["stone"], C["stoneD"], 2.2)
    h = 0.95
    o += cyl(cx, cy, 0.42, 0.12, h, C["stone"], C["stoneM"], C["stoneM"])
    rx = 0.42 * 45.25
    for k in range(1, 4):
        yv = sy - 0.12 * ZH_ - k * h * ZH_ / 4 + 9
        off = 5 if k % 2 else -5
        o += f'<path d="M{f1(sx - rx * 0.7 + off)},{f1(yv)} h{f1(rx * 0.45)} M{f1(sx + rx * 0.1 + off)},{f1(yv + 2.5)} h{f1(rx * 0.45)}" stroke="{C["stoneD"]}" stroke-width="1.6" stroke-linecap="round"/>'
    d0 = P(cx, cy, 0.12)
    o += f'<path d="M{f1(d0[0] - 7)},{f1(d0[1] + 14)} v-13 q7,-9 14,0 v13 Z" fill="{C["woodD"]}" stroke="{INK}" stroke-width="2"/>'
    # bånd i holdets farve
    zt = 0.12 + h
    o += cyl(cx, cy, 0.48, zt, 0.2, col, col, colD, 2.2)
    tx, ty = P(cx, cy, zt + 0.2)
    # kanonen på sin lavet, skråt op mod højre
    lx, ly = tx - 2, ty - 12
    o += f'<rect x="{f1(lx - 14)}" y="{f1(ly - 4)}" width="28" height="10" rx="3" fill="{C["wood"]}" stroke="{INK}" stroke-width="2"/>'
    o += f'<g transform="translate({f1(lx)},{f1(ly - 6)}) rotate(-24)">'
    o += f'<rect x="-14" y="-9" width="40" height="18" rx="8" fill="{JERN}" stroke="{INK}" stroke-width="2.4"/>'
    o += f'<rect x="22" y="-11" width="8" height="22" rx="3" fill="{JERN_D}" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<ellipse cx="30" cy="0" rx="2.6" ry="7" fill="{INK}"/>'
    o += f'<rect x="-6" y="-9" width="5" height="18" fill="{col}" stroke="{INK}" stroke-width="1.6"/>'
    o += path("M-8,-5 h22", "none", "#ffffff", 2.4, 'opacity="0.35"')
    o += "</g>"
    o += f'<circle cx="{f1(lx - 4)}" cy="{f1(ly + 4)}" r="6" fill="{C["woodM"]}" stroke="{INK}" stroke-width="2"/>'
    for i in range(5):
        t = math.pi * (0.1 + 0.2 * i)
        px, py = tx - 0.48 * 45.25 * math.cos(t), ty + 0.48 * 22.6 * math.sin(t)
        o += f'<rect x="{f1(px - 4.5)}" y="{f1(py - 9)}" width="9" height="10" rx="1.5" fill="{C["stone"]}" stroke="{INK}" stroke-width="1.8"/>'
    # stak af kugler og en vandballon ved foden
    p = P(0.15, 0.95)
    for dx, dy in ((-5, 0), (5, 0), (0, -8)):
        o += kanonkugle(p[0] + dx, p[1] - 6 + dy, 5)
    p = P(0.95, 0.2)
    o += vandballon(p[0] + 4, p[1] - 9, 6)
    return o


ZH_ = 34


# ------------------------------------------------------------------ værkstedet (2 x 2): tømrerværksted med savklinge og tandhjul

def tandhjul(x, y, r, farve):
    o = ""
    for i in range(8):
        a = i * 45
        o += f'<rect x="{f1(x - 3)}" y="{f1(y - r - 4)}" width="6" height="8" rx="1.5" fill="{farve}" stroke="{INK}" stroke-width="1.6" transform="rotate({a} {f1(x)} {f1(y)})"/>'
    o += f'<circle cx="{f1(x)}" cy="{f1(y)}" r="{r}" fill="{farve}" stroke="{INK}" stroke-width="2"/>'
    return o + f'<circle cx="{f1(x)}" cy="{f1(y)}" r="{f1(r * 0.38)}" fill="{INK}"/>'


def b_vaerksted(team="blue"):
    col, colD = C[team], C[team + "D"]
    o = byg_skygge(0.04, 0.04, 2, 2, 0.15)
    o += polyn([P(0.08, 1.32), P(1.92, 1.32), P(1.92, 1.95), P(0.08, 1.95)], "#d9c193", f'stroke="{INK}" stroke-width="1.6"')
    x0, y0, w, d = 0.22, 0.2, 1.5, 1.12
    x1, y1 = x0 + w, y0 + d
    o += box(x0 - 0.04, y0 - 0.04, w + 0.08, d + 0.08, 0, 0.1, C["stoneM"], C["stone"], C["stoneM"], 2)
    z0, z1 = 0.1, 0.88
    o += box(x0, y0, w, d, z0, z1 - z0, C["plaster"], C["plaster"], C["plasterM"])
    o += planker_venstre(x0, x1, y1, z0, z0 + 0.25, C["woodM"], 6)
    for t in (0.0, 0.5, 1.0):
        o += line(P(x0 + w * t, y1, z0), P(x0 + w * t, y1, z1), C["woodD"], 4)
    o += line(P(x1, y0, z0), P(x1, y0, z1), C["woodD"], 4)
    o += line(P(x0, y1, z1 - 0.05), P(x1, y1, z1 - 0.05), C["woodD"], 4)
    # stor port, åben, så man ser ind
    o += trappesten(x0, y1, 0.62 * w, 0.5)
    o += doer_venstre(x0, y1, z0, 0.62 * w, 0.5, 0.6, "#3d2a1c")
    o += vindue_hoejre(x1, y0, z0 + 0.3, 0.45 * d, 0.24, 0.24)
    # tag med skorsten
    gx, gy, gw, gd, rh = x0 - 0.06, y0 - 0.06, w + 0.12, d + 0.12, 0.5
    o += box(x0 + 0.25, y0 + 0.15, 0.2, 0.2, z1, rh + 0.35, C["stoneM"], C["stone"], C["stoneD"], 2)
    o += gable(gx, gy, gw, gd, z1, rh, C["roof"], C["roofD"], C["wood"])
    o += tagsten(gx, gy, gw, gd, z1, rh, 4, C["roofD"])
    r = P(x0 + 0.35, y0 + 0.25, z1 + rh + 0.4)
    o += f'<circle cx="{f1(r[0] + 3)}" cy="{f1(r[1] - 10)}" r="5" fill="#ffffff" opacity="0.7"/><circle cx="{f1(r[0] + 9)}" cy="{f1(r[1] - 20)}" r="6.5" fill="#ffffff" opacity="0.55"/>'
    # tandhjul på gavlen og et skilt i holdets farve
    s = P(gx + gw, gy + gd / 2, z1 + 0.2)
    o += tandhjul(s[0], s[1] - 2, 9, C["goldD"])
    sk = P(x0 + 0.15, y1, z1 - 0.1)
    o += f'<path d="M{f1(sk[0] - 4)},{f1(sk[1] - 12)} h14 v14 h-14 Z" fill="{col}" stroke="{INK}" stroke-width="2"/>'
    o += path(f"M{f1(sk[0] - 1)},{f1(sk[1] - 2)} l8,-8 M{f1(sk[0] + 7)},{f1(sk[1] - 2)} l-8,-8", "none", "#ffffff", 2)
    # træstammer og et hjul, der venter, på pladsen
    p = P(1.55, 1.7)
    for i in range(3):
        yy = p[1] - 4 - i * 0 + (i == 2) * -8
        xx = p[0] - 16 + i * 10 + (i == 2) * -5
        o += f'<rect x="{f1(xx - 12)}" y="{f1(yy - 5)}" width="22" height="10" rx="5" fill="{C["wood"]}" stroke="{INK}" stroke-width="1.8"/>'
        o += f'<circle cx="{f1(xx + 10)}" cy="{f1(yy)}" r="5" fill="#e0b27a" stroke="{INK}" stroke-width="1.6"/>'
    p = P(0.35, 1.72)
    o += hjul(p[0], p[1] - 10, 10, 0)
    return o


# ------------------------------------------------------------------ katapulten

def hjul(x, y, r, a):
    o = f'<circle cx="{f1(x)}" cy="{f1(y)}" r="{r}" fill="{C["wood"]}" stroke="{INK}" stroke-width="2.4"/>'
    o += f'<g transform="rotate({f1(a)} {f1(x)} {f1(y)})">'
    o += path(f"M{f1(x - r + 2)},{f1(y)} H{f1(x + r - 2)} M{f1(x)},{f1(y - r + 2)} V{f1(y + r - 2)}", "none", C["woodD"], 2.4)
    o += "</g>"
    o += f'<circle cx="{f1(x)}" cy="{f1(y)}" r="{f1(r * 0.3)}" fill="{JERN}" stroke="{INK}" stroke-width="1.6"/>'
    return o


def u_katapult(team="blue", g=None, slag=None):
    col = C[team]
    # hjulene drejer, når den kører; armen er trukket ned (klar) eller slynget op (skud)
    a = [0, 22, 45, 67][g] if g is not None else 0
    bob = [0, -0.8, 0, -0.8][g] if g is not None else 0
    arm_a = -20  # trukket ned bagud
    if slag == 0:
        arm_a = -34
    elif slag == 1:
        arm_a = 62
    o = skygge(30)
    o += hjul(-16, -10, 9, a)
    o += f'<g transform="translate(0,{bob})">'
    # vognen
    o += f'<rect x="-30" y="-24" width="58" height="10" rx="3" fill="{C["wood"]}" stroke="{INK}" stroke-width="2.4"/>'
    o += path("M-24,-19 h46", "none", C["woodD"], 1.6)
    # stativet (A-form) med sit holdbånd
    o += path("M-6,-24 L2,-50 L10,-24", "none", INK, 7)
    o += path("M-6,-24 L2,-50 L10,-24", "none", C["woodM"], 4.4)
    o += f'<rect x="-3" y="-38" width="10" height="5" fill="{col}" stroke="{INK}" stroke-width="1.6"/>'
    # armen med skeen drejer om toppen af stativet
    o += f'<g transform="rotate({arm_a} 2 -48)">'
    o += f'<rect x="-34" y="-51.5" width="40" height="7" rx="3" fill="{C["woodM"]}" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<path d="M-44,-56 q8,10 14,0 Z" fill="{C["woodD"]}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
    if slag != 1:
        o += f'<circle cx="-37" cy="-58" r="6" fill="{C["rock"]}" stroke="{INK}" stroke-width="1.8"/>'
    o += "</g>"
    o += f'<circle cx="2" cy="-48" r="3.4" fill="{JERN}" stroke="{INK}" stroke-width="1.6"/>'
    # modvægt bag på vognen
    o += f'<rect x="12" y="-34" width="14" height="11" rx="2" fill="{C["stoneM"]}" stroke="{INK}" stroke-width="2"/>'
    o += path("M14,-30 h10", "none", C["stoneD"], 1.4)
    o += "</g>"
    o += hjul(14, -10, 9, a)
    if slag == 1:
        # stenen flyver af sted
        o += f'<circle cx="34" cy="-80" r="6" fill="{C["rock"]}" stroke="{INK}" stroke-width="1.8"/>'
        o += path("M18,-70 l-6,4 M22,-76 l-7,2 M24,-84 l-7,0", "none", INK, 1.6)
    return o


def tegn(skriv):
    skriv("bygninger/kanontaarn", "kanontaarn", b_kanontaarn("blue"), (-44, -110, 88, 148))
    skriv("bygninger/vaerksted", "vaerksted", b_vaerksted("blue"), (-74, -118, 148, 192))
    vb = (-48, -98, 96, 112)
    m = "figurer/katapult"
    skriv(m, "staa", u_katapult(), vb)
    for i in range(4):
        skriv(m, f"gaa-{i}", u_katapult(g=i), vb)
    for i in range(2):
        skriv(m, f"slaa-{i}", u_katapult(slag=i), vb)
