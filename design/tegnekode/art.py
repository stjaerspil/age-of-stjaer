# Age Of Stjær: tegnestil-udkast. Flade farver, mørk kontur, isometrisk ternkort (64 x 32).
import math, random

INK = "#2b2420"
TW, TH, ZH = 64, 32, 34  # tern bredde, højde, px pr. højdeenhed
C = dict(
    grass="#8fd15c", grass2="#84c853", forest="#6cb44a", forest2="#63aa43",
    water="#4fb6ea", water2="#3fa3d9", sand="#f2d98e", sand2="#e8cc7c",
    lava="#ff7a2e", lava2="#f0612a", rock="#b9b3a7", rock2="#aba496",
    snow="#f4f8fb", snow2="#e4eef5", jungle="#4fae5a", jungle2="#45a252",
    dirt="#b07a47", dirt2="#8d5e34",
    blue="#3b8cff", blueD="#1f5fc0", red="#ff5a4d", redD="#b8322a",
    stone="#dcd7cd", stoneM="#bdb6a9", stoneD="#958d80",
    wood="#b0733f", woodM="#94592c", woodD="#6f3f1d",
    plaster="#fbefd6", plasterM="#ecd9b4",
    roof="#e2683f", roofD="#b84a28",
    leaf="#4fa83c", leafL="#6cc44f", leafD="#2f7f2a", pine="#2f8a4a", pineL="#41a55c",
    gold="#ffcf33", goldD="#e0a31a", skin="#ffd9ae", skinD="#e9b98a",
    purple="#8c5ad8", purpleD="#5f37a8", pink="#ff9fc4", pinkD="#e06f9c",
)


def P(gx, gy, gz=0.0):
    return ((gx - gy) * TW / 2, (gx + gy) * TH / 2 - gz * ZH)


def pts(*ps):
    return " ".join(f"{x:.1f},{y:.1f}" for x, y in ps)


def poly(points, fill, sw=2.5, extra=""):
    return f'<polygon points="{pts(*points)}" fill="{fill}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round" {extra}/>'


def polyn(points, fill, extra=""):
    return f'<polygon points="{pts(*points)}" fill="{fill}" {extra}/>'


def box(x, y, w, d, z, h, top, left, right, sw=2.5):
    o = []
    o.append(poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], left, sw))
    o.append(poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], right, sw))
    o.append(poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], top, sw))
    return "".join(o)


def gable(x, y, w, d, z, rh, slope, slopeD, end):
    # kip langs x
    o = []
    o.append(poly([P(x, y, z), P(x + w, y, z), P(x + w, y + d / 2, z + rh), P(x, y + d / 2, z + rh)], slopeD))
    o.append(poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d / 2, z + rh), P(x, y + d / 2, z + rh)], slope))
    o.append(poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d / 2, z + rh)], end))
    return "".join(o)


def pyramid(x, y, w, d, z, rh, light, dark):
    a = P(x + w / 2, y + d / 2, z + rh)
    return poly([P(x, y + d, z), P(x + w, y + d, z), a], light) + poly([P(x + w, y, z), P(x + w, y + d, z), a], dark)


def cyl(cx, cy, r, z, h, side, top, sideD=None, sw=2.5):
    # cylinder, centrum i ternkoordinater
    sx, sy = P(cx, cy, z)
    rx, ry = r * 45.25, r * 22.6
    ht = h * ZH
    o = []
    o.append(f'<path d="M{sx-rx:.1f},{sy:.1f} A{rx:.1f},{ry:.1f} 0 0 0 {sx+rx:.1f},{sy:.1f} L{sx+rx:.1f},{sy-ht:.1f} L{sx-rx:.1f},{sy-ht:.1f} Z" fill="{side}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"/>')
    if sideD:
        o.append(f'<path d="M{sx+rx*0.25:.1f},{sy+ry*0.97:.1f} A{rx:.1f},{ry:.1f} 0 0 0 {sx+rx-1.5:.1f},{sy:.1f} L{sx+rx-1.5:.1f},{sy-ht:.1f} L{sx+rx*0.25:.1f},{sy-ht+ry*0.97:.1f} Z" fill="{sideD}" opacity="0.9"/>')
    o.append(f'<ellipse cx="{sx:.1f}" cy="{sy-ht:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{top}" stroke="{INK}" stroke-width="{sw}"/>')
    return "".join(o)


def cone(cx, cy, r, z, h, col, colD):
    sx, sy = P(cx, cy, z)
    rx, ry = r * 45.25, r * 22.6
    ax, ay = sx, sy - h * ZH
    o = f'<path d="M{sx-rx:.1f},{sy:.1f} A{rx:.1f},{ry:.1f} 0 0 0 {sx+rx:.1f},{sy:.1f} L{ax:.1f},{ay:.1f} Z" fill="{col}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
    o += f'<path d="M{sx+rx*0.2:.1f},{sy+ry*0.98:.1f} A{rx:.1f},{ry:.1f} 0 0 0 {sx+rx-1.5:.1f},{sy:.1f} L{ax:.1f},{ay+3:.1f} Z" fill="{colD}"/>'
    o += f'<path d="M{sx-rx:.1f},{sy:.1f} A{rx:.1f},{ry:.1f} 0 0 0 {sx+rx:.1f},{sy:.1f} L{ax:.1f},{ay:.1f} Z" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
    return o


def flag(x, y, col, h=26, flip=1):
    return (f'<line x1="{x}" y1="{y}" x2="{x}" y2="{y-h}" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>'
            f'<path d="M{x},{y-h} q{8*flip},-3 {16*flip},2 q-{3*flip},5 0,9 q-{8*flip},-4 -{16*flip},-1 Z" fill="{col}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>')


def crenels_cyl(cx, cy, r, z, col):
    # små tinder rundt om toppen (forrest)
    o = ""
    for a in [200, 235, 270, 305, 340]:
        t = math.radians(a)
        gx, gy = cx + r * 0.95 * math.cos(t) * 0.7071 - r * 0.95 * math.sin(t) * 0.7071, cy + r * 0.95 * math.cos(t) * 0.7071 + r * 0.95 * math.sin(t) * 0.7071
    sx, sy = P(cx, cy, z)
    rx, ry = r * 45.25, r * 22.6
    for i in range(5):
        t = math.pi * (0.12 + 0.19 * i)
        px, py = sx - rx * math.cos(t), sy + ry * math.sin(t)
        o += f'<rect x="{px-4:.1f}" y="{py-9:.1f}" width="8" height="9" rx="1.5" fill="{col}" stroke="{INK}" stroke-width="2"/>'
    return o


def door(gx, gy, z, side="left", w=0.3, h=0.55, col=None, at=0.5):
    col = col or C["woodD"]
    if side == "left":  # flade ved gy = gy (konstant), varierer gx
        a, b = P(gx + at - w / 2, gy, z), P(gx + at + w / 2, gy, z)
        c, d = P(gx + at + w / 2, gy, z + h), P(gx + at - w / 2, gy, z + h)
    else:  # flade ved gx konstant
        a, b = P(gx, gy + at - w / 2, z), P(gx, gy + at + w / 2, z)
        c, d = P(gx, gy + at + w / 2, z + h), P(gx, gy + at - w / 2, z + h)
    mx, my = (c[0] + d[0]) / 2, (c[1] + d[1]) / 2 - 7
    return f'<path d="M{a[0]:.1f},{a[1]:.1f} L{b[0]:.1f},{b[1]:.1f} L{c[0]:.1f},{c[1]:.1f} Q{mx:.1f},{my:.1f} {d[0]:.1f},{d[1]:.1f} Z" fill="{col}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'


def window(gx, gy, z, side="left", at=0.5, w=0.22, h=0.3, col="#9fe0ff"):
    if side == "left":
        q = [P(gx + at - w / 2, gy, z), P(gx + at + w / 2, gy, z), P(gx + at + w / 2, gy, z + h), P(gx + at - w / 2, gy, z + h)]
    else:
        q = [P(gx, gy + at - w / 2, z), P(gx, gy + at + w / 2, z), P(gx, gy + at + w / 2, z + h), P(gx, gy + at - w / 2, z + h)]
    return poly(q, col, 2)


def shadow_tile(x, y, w, d, op=0.18):
    return polyn([P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)], "#000", f'opacity="{op}"')


# ------------------------------------------------------------------ bygninger (i ternkoordinater, hjørne x,y)

def b_house(x, y, roof=None, roofD=None):
    roof, roofD = roof or C["roof"], roofD or C["roofD"]
    o = shadow_tile(x + 0.05, y + 0.05, 1, 1, 0.15)
    o += box(x + 0.15, y + 0.2, 0.7, 0.6, 0, 0.75, C["plaster"], C["plaster"], C["plasterM"])
    # bindingsværk
    for t in [0.33, 0.66]:
        a, b = P(x + 0.15 + 0.7 * t, y + 0.8, 0), P(x + 0.15 + 0.7 * t, y + 0.8, 0.75)
        o += f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{C["woodM"]}" stroke-width="3"/>'
    o += door(x + 0.15, y + 0.8, 0, "left", 0.2, 0.42, at=0.5)
    o += window(x + 0.85, y + 0.2, 0.3, "right", at=0.3)
    # skorsten
    o += box(x + 0.25, y + 0.3, 0.14, 0.14, 0.9, 0.55, C["stoneM"], C["stone"], C["stoneD"], 2)
    o += gable(x + 0.08, y + 0.12, 0.84, 0.76, 0.75, 0.55, roof, roofD, C["plasterM"])
    return o


def b_tower(x, y, col=None, colD=None, team="blue"):
    col = col or C[team]
    colD = colD or C[team + "D"]
    cx, cy = x + 0.5, y + 0.5
    o = f'<ellipse cx="{P(cx,cy)[0]:.1f}" cy="{P(cx,cy)[1]+2:.1f}" rx="34" ry="16" fill="#000" opacity="0.18"/>'
    o += cyl(cx, cy, 0.36, 0, 1.9, C["stone"], C["stoneM"], C["stoneM"])
    # stenfuger
    sx, sy = P(cx, cy, 0)
    for k, yy in enumerate([0.5, 1.0, 1.5]):
        yv = sy - yy * ZH + 6
        o += f'<path d="M{sx-12+(k%2)*8:.1f},{yv:.1f} h8 M{sx+4+(k%2)*6:.1f},{yv+4:.1f} h8" stroke="{C["stoneD"]}" stroke-width="2" stroke-linecap="round"/>'
    # skydeskår
    o += f'<rect x="{sx-3:.1f}" y="{sy-1.3*ZH:.1f}" width="6" height="14" rx="3" fill="{INK}"/>'
    o += cyl(cx, cy, 0.44, 1.9, 0.25, C["stoneM"], C["stone"], C["stoneD"])
    o += cone(cx, cy, 0.46, 2.15, 1.2, col, colD)
    ax, ay = P(cx, cy, 3.35)
    o += flag(ax, ay + 2, col, 22)
    return o


def b_castle(x, y, team="blue"):
    col, colD = C[team], C[team + "D"]
    o = shadow_tile(x - 0.1, y - 0.1, 3.3, 3.3, 0.16)
    # mure
    o += box(x + 0.3, y + 0.3, 2.4, 2.4, 0, 0.9, C["stoneM"], C["stone"], C["stoneM"])
    # gårdsplads
    o += polyn([P(x + 0.45, y + 0.45, 0.9), P(x + 2.55, y + 0.45, 0.9), P(x + 2.55, y + 2.55, 0.9), P(x + 0.45, y + 2.55, 0.9)], C["stoneD"])
    # tinder på forreste mure
    for i in range(8):
        t = 0.45 + i * 0.28
        o += box(x + t, y + 2.55, 0.14, 0.15, 0.9, 0.18, C["stone"], C["stone"], C["stoneM"], 1.8)
        o += box(x + 2.55, y + t, 0.15, 0.14, 0.9, 0.18, C["stone"], C["stone"], C["stoneM"], 1.8)
    # hovedtårn (keep)
    o += box(x + 0.95, y + 0.95, 1.1, 1.1, 0.9, 1.3, C["stone"], C["stone"], C["stoneM"])
    o += window(x + 0.95, y + 2.05, 1.5, "left", 0.5, 0.25, 0.35, "#ffe58a")
    o += window(x + 2.05, y + 0.95, 1.5, "right", 0.5, 0.25, 0.35, "#ffe58a")
    o += pyramid(x + 0.85, y + 0.85, 1.3, 1.3, 2.2, 1.1, col, colD)
    ax, ay = P(x + 1.5, y + 1.5, 3.3)
    o += flag(ax, ay + 2, col, 30)
    # port
    o += door(x + 0.3, y + 2.7, 0, "left", 0.7, 0.75, at=1.2)
    a = P(x + 1.15, y + 2.7, 0.05)
    o += f'<path d="M{a[0]-4:.1f},{a[1]-14:.1f} l14,7 M{a[0]-4:.1f},{a[1]-6:.1f} l14,7" stroke="{C["wood"]}" stroke-width="2"/>'
    # hjørnetårne
    for (tx, ty) in [(x + 0.3, y + 0.3), (x + 2.7, y + 0.3), (x + 0.3, y + 2.7), (x + 2.7, y + 2.7)]:
        o += cyl(tx, ty, 0.33, 0, 1.45, C["stone"], C["stoneM"], C["stoneM"])
        o += cone(tx, ty, 0.4, 1.45, 0.95, col, colD)
    return o


def b_mill(x, y):
    o = shadow_tile(x, y, 2, 2, 0.15)
    o += cyl(x + 1, y + 1, 0.62, 0, 1.8, C["plaster"], C["plasterM"], C["plasterM"])
    o += door(x + 1 - 0.1, y + 1.6, 0, "left", 0.3, 0.6, at=0.1)
    o += cone(x + 1, y + 1, 0.72, 1.8, 1.0, C["roof"], C["roofD"])
    hx, hy = P(x + 1.45, y + 1.45, 2.05)
    o += f'<g transform="translate({hx:.1f},{hy:.1f}) rotate(18)">'
    for a in [0, 90, 180, 270]:
        o += f'<g transform="rotate({a})"><rect x="-4" y="-62" width="8" height="58" fill="{C["woodM"]}" stroke="{INK}" stroke-width="2"/><rect x="4" y="-60" width="16" height="44" fill="#fff8e8" stroke="{INK}" stroke-width="2"/><path d="M4,-46 h16 M4,-31 h16" stroke="{C["plasterM"]}" stroke-width="2"/></g>'
    o += f'<circle r="7" fill="{C["woodD"]}" stroke="{INK}" stroke-width="2.5"/></g>'
    return o


def b_wall(x, y, along="y", gate=False, team="blue"):
    o = ""
    if along == "y":
        o += box(x + 0.3, y, 0.4, 1, 0, 0.75, C["stone"], C["stone"], C["stoneM"])
        if gate:
            o += door(x + 0.7, y, 0, "right", 0.6, 0.62, C["woodM"], 0.5)
        for t in [0.05, 0.4, 0.75]:
            o += box(x + 0.3, y + t, 0.4, 0.2, 0.75, 0.2, C["stone"], C["stone"], C["stoneM"], 1.8)
        if gate:
            a = P(x + 0.7, y + 0.5, 1.05)
            o += flag(a[0], a[1], C[team], 18)
    else:
        o += box(x, y + 0.3, 1, 0.4, 0, 0.75, C["stone"], C["stone"], C["stoneM"])
        if gate:
            o += door(x, y + 0.7, 0, "left", 0.6, 0.62, C["woodM"], 0.5)
        for t in [0.05, 0.4, 0.75]:
            o += box(x + t, y + 0.3, 0.2, 0.4, 0.75, 0.2, C["stone"], C["stone"], C["stoneM"], 1.8)
    return o


def b_wizard(x, y):
    cx, cy = x + 0.5, y + 0.5
    o = f'<ellipse cx="{P(cx,cy)[0]:.1f}" cy="{P(cx,cy)[1]+2:.1f}" rx="34" ry="16" fill="#000" opacity="0.18"/>'
    o += cyl(cx, cy, 0.34, 0, 2.5, "#c9b8f0", "#b3a0e6", "#a690e0")
    sx, sy = P(cx, cy, 0)
    o += f'<rect x="{sx-4:.1f}" y="{sy-1.9*ZH:.1f}" width="8" height="14" rx="4" fill="#ffe58a" stroke="{INK}" stroke-width="2"/>'
    o += door(cx - 0.05, cy + 0.33, 0, "left", 0.28, 0.5, C["purpleD"], at=0.1)
    o += cyl(cx, cy, 0.42, 2.5, 0.18, C["purple"], C["purple"], C["purpleD"])
    o += cone(cx, cy, 0.46, 2.68, 1.6, C["purple"], C["purpleD"])
    # stjerner på taget
    for (dx, dy) in [(-8, -30), (6, -52), (-2, -14)]:
        ax, ay = P(cx, cy, 2.68)
        o += star(ax + dx, ay + dy, 4.5, C["gold"], 1.5)
    ax, ay = P(cx, cy, 4.3)
    o += f'<polygon points="{pts((ax,ay-18),(ax+8,ay-6),(ax,ay+4),(ax-8,ay-6))}" fill="#8ff0ff" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
    o += f'<path d="M{ax-14},{ay-20} l-6,-4 M{ax+14},{ay-20} l6,-4 M{ax},{ay-26} v-7" stroke="#8ff0ff" stroke-width="3" stroke-linecap="round"/>'
    return o


def star(cx, cy, r, fill, sw=2.0):
    p = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        p.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return f'<polygon points="{pts(*p)}" fill="{fill}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"/>'


def b_catcafe(x, y):
    o = shadow_tile(x, y, 2, 2, 0.15)
    o += box(x + 0.2, y + 0.25, 1.6, 1.5, 0, 0.95, C["pink"], "#ffc0d8", C["pinkD"])
    o += door(x + 0.2, y + 1.75, 0, "left", 0.3, 0.55, C["woodD"], at=0.4)
    o += window(x + 0.2, y + 1.75, 0.3, "left", at=1.1, w=0.45, h=0.4)
    o += window(x + 1.8, y + 0.25, 0.3, "right", at=0.75, w=0.5, h=0.4)
    # markise
    for i in range(5):
        a0 = x + 0.2 + i * 0.32
        col = "#fff" if i % 2 == 0 else C["red"]
        o += poly([P(a0, y + 1.75, 0.95), P(a0 + 0.32, y + 1.75, 0.95), P(a0 + 0.32, y + 2.0, 0.72), P(a0, y + 2.0, 0.72)], col, 1.8)
    o += pyramid(x + 0.1, y + 0.15, 1.8, 1.7, 0.95, 0.8, "#ffb35c", "#e88a2e")
    # katteører på taget
    for (gx, gy) in [(x + 0.55, y + 1.45), (x + 1.45, y + 0.55)]:
        a = P(gx, gy, 1.2)
        o += f'<path d="M{a[0]-10:.1f},{a[1]+4:.1f} L{a[0]-4:.1f},{a[1]-18:.1f} L{a[0]+8:.1f},{a[1]+2:.1f} Z" fill="#ffb35c" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
        o += f'<path d="M{a[0]-6:.1f},{a[1]+1:.1f} L{a[0]-3:.1f},{a[1]-10:.1f} L{a[0]+3:.1f},{a[1]:.1f} Z" fill="{C["pink"]}"/>'
    # skilt med pote
    a = P(x + 1.0, y + 1.75, 1.05)
    o += f'<circle cx="{a[0]:.1f}" cy="{a[1]-6:.1f}" r="12" fill="#fff" stroke="{INK}" stroke-width="2.2"/>'
    o += paw(a[0], a[1] - 5, 0.55)
    # kat ved døren
    o += u_cat(P(x + 0.5, y + 2.25)[0], P(x + 0.5, y + 2.25)[1], 0.6)
    return o


def paw(x, y, s):
    o = f'<g transform="translate({x:.1f},{y:.1f}) scale({s})"><ellipse cx="0" cy="5" rx="8" ry="6.5" fill="{C["pinkD"]}"/>'
    for (dx, dy) in [(-9, -5), (-3, -10), (4, -10), (10, -5)]:
        o += f'<circle cx="{dx}" cy="{dy}" r="3.8" fill="{C["pinkD"]}"/>'
    return o + "</g>"


def b_nest(x, y):
    cx, cy = x + 1, y + 1
    sx, sy = P(cx, cy)
    o = f'<ellipse cx="{sx:.1f}" cy="{sy+4:.1f}" rx="70" ry="34" fill="#000" opacity="0.15"/>'
    o += f'<ellipse cx="{sx:.1f}" cy="{sy:.1f}" rx="66" ry="32" fill="#d9b25c" stroke="{INK}" stroke-width="2.5"/>'
    o += f'<ellipse cx="{sx:.1f}" cy="{sy-4:.1f}" rx="48" ry="21" fill="#a87c32" stroke="{INK}" stroke-width="2"/>'
    for i in range(14):
        a = i / 14 * math.tau
        x1, y1 = sx + 58 * math.cos(a), sy + 27 * math.sin(a)
        o += f'<path d="M{x1:.1f},{y1:.1f} l{8*math.cos(a+1):.1f},{6*math.sin(a+1):.1f}" stroke="#f0d28a" stroke-width="3" stroke-linecap="round"/>'
    for (dx, dy, c) in [(-18, -14, "#c9f2a8"), (6, -20, "#ffe0a0"), (22, -8, "#bfe3ff"), (-4, -2, "#ffd0e0")]:
        o += f'<ellipse cx="{sx+dx:.1f}" cy="{sy+dy:.1f}" rx="11" ry="14" fill="{c}" stroke="{INK}" stroke-width="2.2"/>'
        o += f'<circle cx="{sx+dx-3:.1f}" cy="{sy+dy-4:.1f}" r="2.5" fill="{C["leafD"]}"/><circle cx="{sx+dx+4:.1f}" cy="{sy+dy+3:.1f}" r="2" fill="{C["leafD"]}"/>'
    # revne i det ene æg
    o += f'<path d="M{sx+12:.1f},{sy-8:.1f} l4,-4 l3,4 l4,-4" stroke="{INK}" stroke-width="1.8" fill="none"/>'
    return o


def b_market(x, y):
    o = shadow_tile(x, y, 2, 2, 0.12)
    o += polyn([P(x + 0.1, y + 0.1), P(x + 1.9, y + 0.1), P(x + 1.9, y + 1.9), P(x + 0.1, y + 1.9)], "#e8d3a8", f'stroke="{INK}" stroke-width="2"')
    for (sx0, sy0, c) in [(0.2, 0.2, C["red"]), (1.05, 0.2, C["blue"]), (0.2, 1.05, C["gold"])]:
        bx, by = x + sx0, y + sy0
        o += box(bx + 0.05, by + 0.1, 0.65, 0.55, 0, 0.35, C["wood"], C["wood"], C["woodM"], 2)
        # varer
        a = P(bx + 0.35, by + 0.4, 0.35)
        o += f'<circle cx="{a[0]-8:.1f}" cy="{a[1]-3:.1f}" r="5" fill="#ff6b5a" stroke="{INK}" stroke-width="1.6"/><circle cx="{a[0]+3:.1f}" cy="{a[1]-1:.1f}" r="5" fill="{C["gold"]}" stroke="{INK}" stroke-width="1.6"/>'
        for px, py in [(0.08, 0.12), (0.68, 0.12), (0.08, 0.62), (0.68, 0.62)]:
            p0, p1 = P(bx + px, by + py, 0.35), P(bx + px, by + py, 0.85)
            o += f'<line x1="{p0[0]:.1f}" y1="{p0[1]:.1f}" x2="{p1[0]:.1f}" y2="{p1[1]:.1f}" stroke="{INK}" stroke-width="2.5"/>'
        for i in range(3):
            col = "#fff" if i % 2 else c
            o += poly([P(bx, by + i * 0.25, 0.85), P(bx + 0.8, by + i * 0.25, 0.85), P(bx + 0.8, by + (i + 1) * 0.25, 0.85 - 0.04), P(bx, by + (i + 1) * 0.25, 0.85 - 0.04)], col, 1.8)
        o += poly([P(bx, by + 0.75, 0.81), P(bx + 0.8, by + 0.75, 0.81), P(bx + 0.8, by + 0.75, 0.68), P(bx, by + 0.75, 0.68)], c, 1.8)
    # æsel med kurve
    a = P(x + 1.5, y + 1.5)
    o += u_donkey(a[0], a[1] + 6, 0.8)
    return o


def b_hive(x, y):
    cx, cy = x + 0.5, y + 0.5
    sx, sy = P(cx, cy)
    o = f'<ellipse cx="{sx:.1f}" cy="{sy+2:.1f}" rx="28" ry="13" fill="#000" opacity="0.18"/>'
    o += f'<rect x="{sx-20}" y="{sy-8}" width="40" height="10" rx="3" fill="{C["woodM"]}" stroke="{INK}" stroke-width="2.2"/>'
    for i, (w, yy) in enumerate([(34, -14), (30, -24), (24, -33), (16, -41)]):
        o += f'<rect x="{sx-w:.1f}" y="{sy+yy-6:.1f}" width="{2*w}" height="13" rx="6.5" fill="{C["gold"] if i%2==0 else C["goldD"]}" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<ellipse cx="{sx}" cy="{sy-14}" rx="6" ry="5" fill="{INK}"/>'
    for (dx, dy) in [(28, -48), (40, -36), (-34, -44)]:
        o += bee(sx + dx, sy + dy)
    return o


def bee(x, y, s=1):
    return (f'<g transform="translate({x:.1f},{y:.1f}) scale({s})"><ellipse cx="-3" cy="-6" rx="4" ry="6" fill="#fff" stroke="{INK}" stroke-width="1.4" opacity="0.95"/><ellipse cx="3" cy="-6" rx="4" ry="6" fill="#fff" stroke="{INK}" stroke-width="1.4"/>'
            f'<ellipse rx="7" ry="5" fill="{C["gold"]}" stroke="{INK}" stroke-width="1.8"/><path d="M-1,-4.5 v9 M3,-4 v8" stroke="{INK}" stroke-width="2"/><circle cx="-4" cy="-1" r="1.3" fill="{INK}"/></g>')


def b_hospital(x, y):
    o = shadow_tile(x, y, 2, 2, 0.15)
    o += box(x + 0.25, y + 0.25, 1.5, 1.5, 0, 0.95, "#ffffff", "#ffffff", "#e3ecf2")
    o += door(x + 0.25, y + 1.75, 0, "left", 0.35, 0.6, "#7fd0a0", at=0.75)
    o += window(x + 1.75, y + 0.25, 0.35, "right", at=0.45)
    o += window(x + 1.75, y + 0.25, 0.35, "right", at=1.05)
    o += gable(x + 0.15, y + 0.15, 1.7, 1.7, 0.95, 0.75, "#7fd0a0", "#4fae7c", "#e3ecf2")
    # hjerte-skilt
    a = P(x + 1.75, y + 1.0, 1.25)
    o += f'<circle cx="{a[0]:.1f}" cy="{a[1]:.1f}" r="14" fill="#fff" stroke="{INK}" stroke-width="2.2"/>'
    o += heart(a[0], a[1] + 1, 0.75)
    b = P(x + 0.7, y + 2.3)
    o += u_bunny(b[0], b[1], 0.75)
    return o


def heart(x, y, s, col="#ff5a7a"):
    return f'<path transform="translate({x:.1f},{y:.1f}) scale({s})" d="M0,10 C-14,0 -14,-12 -6,-12 C-2,-12 0,-8 0,-6 C0,-8 2,-12 6,-12 C14,-12 14,0 0,10 Z" fill="{col}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'


def b_lookout(x, y):
    cx, cy = x + 0.5, y + 0.5
    o = f'<ellipse cx="{P(cx,cy)[0]:.1f}" cy="{P(cx,cy)[1]+2:.1f}" rx="30" ry="14" fill="#000" opacity="0.18"/>'
    for (dx, dy) in [(0.2, 0.2), (0.8, 0.2), (0.2, 0.8), (0.8, 0.8)]:
        a, b = P(x + dx, y + dy, 0), P(x + 0.5 + (dx - 0.5) * 0.55, y + 0.5 + (dy - 0.5) * 0.55, 2.6)
        o += f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{INK}" stroke-width="7" stroke-linecap="round"/><line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{C["wood"]}" stroke-width="3.5" stroke-linecap="round"/>'
    a, b = P(x + 0.2, y + 0.8, 1.2), P(x + 0.8, y + 0.8, 1.6)
    o += f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{C["woodM"]}" stroke-width="3"/>'
    o += box(x + 0.15, y + 0.15, 0.7, 0.7, 2.6, 0.3, C["wood"], C["wood"], C["woodM"])
    sx, sy = P(cx, cy, 3.0)
    o += f'<path d="M{sx-9:.1f},{sy-2:.1f} q0,-16 9,-16 q9,0 9,16 Z" fill="{C["gold"]}" stroke="{INK}" stroke-width="2.2"/><circle cx="{sx:.1f}" cy="{sy+1:.1f}" r="3" fill="{INK}"/>'
    o += pyramid(x + 0.1, y + 0.1, 0.8, 0.8, 3.45, 0.6, C["roof"], C["roofD"])
    for (gx, gy) in [(x + 0.1, y + 0.9), (x + 0.9, y + 0.9), (x + 0.9, y + 0.1)]:
        a, b = P(gx, gy, 2.9), P(gx, gy, 3.45)
        o += f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{INK}" stroke-width="3"/>'
    return o


def b_trampoline(x, y):
    sx, sy = P(x + 0.5, y + 0.5)
    o = f'<ellipse cx="{sx}" cy="{sy+3}" rx="32" ry="15" fill="#000" opacity="0.18"/>'
    for dx in [-22, 22, -10, 10]:
        o += f'<line x1="{sx+dx}" y1="{sy-10}" x2="{sx+dx*1.05:.1f}" y2="{sy+4+abs(dx)/6:.1f}" stroke="{INK}" stroke-width="3.5"/>'
    o += f'<ellipse cx="{sx}" cy="{sy-12}" rx="32" ry="15" fill="{C["blue"]}" stroke="{INK}" stroke-width="2.5"/>'
    o += f'<ellipse cx="{sx}" cy="{sy-12}" rx="24" ry="10.5" fill="{INK}" opacity="0.85"/>'
    o += u_monkey(sx + 2, sy - 46, 0.6)
    o += f'<path d="M{sx-16},{sy-30} q-4,-8 -1,-14 M{sx+20},{sy-30} q4,-8 1,-14" stroke="{INK}" stroke-width="2" fill="none" stroke-linecap="round"/>'
    return o


def b_enemy_gate(x, y):
    o = shadow_tile(x, y, 2, 2, 0.18)
    o += box(x + 0.3, y + 0.2, 0.5, 1.6, 0, 1.6, "#7d6f86", "#9a8aa5", "#6d5f77")
    o += box(x + 1.3, y + 0.2, 0.5, 1.6, 0, 1.6, "#7d6f86", "#9a8aa5", "#6d5f77")
    o += box(x + 0.3, y + 0.2, 1.5, 0.5, 1.6, 0.45, "#7d6f86", "#9a8aa5", "#6d5f77")
    o += box(x + 0.3, y + 1.3, 1.5, 0.5, 1.6, 0.45, "#7d6f86", "#9a8aa5", "#6d5f77")
    # portal
    q = [P(x + 0.8, y + 1.8, 0), P(x + 1.3, y + 1.8, 0), P(x + 1.3, y + 1.8, 1.6), P(x + 0.8, y + 1.8, 1.6)]
    o += poly(q, "#3a1f4d", 2.5)
    c = ((q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2)
    o += f'<ellipse cx="{c[0]:.1f}" cy="{c[1]:.1f}" rx="9" ry="20" fill="#c35cff" opacity="0.7"/><ellipse cx="{c[0]:.1f}" cy="{c[1]:.1f}" rx="4" ry="11" fill="#f0c8ff" opacity="0.9"/>'
    for (gx, gy) in [(x + 0.55, y + 1.55), (x + 1.55, y + 1.55)]:
        a = P(gx, gy, 2.05)
        o += f'<path d="M{a[0]-7:.1f},{a[1]:.1f} l7,-14 l7,14 Z" fill="{C["red"]}" stroke="{INK}" stroke-width="2"/>'
    a = P(x + 1.05, y + 1.55, 2.05)
    o += flag(a[0], a[1], C["red"], 26)
    return o


def b_barracks(x, y):
    o = shadow_tile(x, y, 2, 2, 0.15)
    o += box(x + 0.2, y + 0.2, 1.6, 1.6, 0, 0.9, C["wood"], C["wood"], C["woodM"])
    for t in [0.4, 0.8, 1.2]:
        a, b = P(x + 0.2 + t, y + 1.8, 0), P(x + 0.2 + t, y + 1.8, 0.9)
        o += f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{C["woodD"]}" stroke-width="2"/>'
    o += door(x + 0.2, y + 1.8, 0, "left", 0.45, 0.65, C["woodD"], at=0.8)
    o += gable(x + 0.1, y + 0.1, 1.8, 1.8, 0.9, 0.75, C["blue"], C["blueD"], C["wood"])
    a = P(x + 1.8, y + 1.0, 0.45)
    o += f'<circle cx="{a[0]:.1f}" cy="{a[1]:.1f}" r="13" fill="{C["blue"]}" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<path d="M{a[0]-6:.1f},{a[1]+6:.1f} l12,-12 M{a[0]+6:.1f},{a[1]+6:.1f} l-12,-12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'
    return o


# ------------------------------------------------------------------ natur

def tree_round(x, y, s=1.0, v=0):
    cols = [(C["leaf"], C["leafL"], C["leafD"]), ("#5cb848", "#7cd25c", "#3a8a30"), ("#8cc63f", "#a8dc5c", "#5f9a28")][v % 3]
    o = f'<g transform="translate({x:.1f},{y:.1f}) scale({s})">'
    o += '<ellipse cx="0" cy="2" rx="20" ry="8" fill="#000" opacity="0.2"/>'
    o += f'<path d="M-5,2 L-4,-22 L4,-22 L5,2 Z" fill="{C["woodM"]}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    o += f'<path d="M-22,-26 C-30,-42 -18,-62 0,-62 C18,-62 30,-42 22,-26 C14,-16 -14,-16 -22,-26 Z" fill="{cols[0]}" stroke="{INK}" stroke-width="2.5"/>'
    o += f'<path d="M-14,-44 C-12,-54 -2,-57 6,-55" stroke="{cols[1]}" stroke-width="5" fill="none" stroke-linecap="round"/>'
    o += f'<path d="M4,-24 C12,-26 18,-30 20,-36" stroke="{cols[2]}" stroke-width="4" fill="none" stroke-linecap="round"/>'
    if v == 1:
        o += f'<circle cx="-8" cy="-36" r="3.5" fill="#ff5a4d" stroke="{INK}" stroke-width="1.5"/><circle cx="10" cy="-44" r="3.5" fill="#ff5a4d" stroke="{INK}" stroke-width="1.5"/>'
    return o + "</g>"


def tree_pine(x, y, s=1.0):
    o = f'<g transform="translate({x:.1f},{y:.1f}) scale({s})">'
    o += '<ellipse cx="0" cy="2" rx="17" ry="7" fill="#000" opacity="0.2"/>'
    o += f'<rect x="-4" y="-12" width="8" height="14" fill="{C["woodM"]}" stroke="{INK}" stroke-width="2.4"/>'
    for (w, y0, h) in [(22, -10, 26), (18, -26, 24), (13, -42, 24)]:
        o += f'<path d="M{-w},{y0} L0,{y0-h} L{w},{y0} Q0,{y0+5} {-w},{y0} Z" fill="{C["pine"]}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
        o += f'<path d="M{-w*0.5:.1f},{y0-3} L{-2},{y0-h+6}" stroke="{C["pineL"]}" stroke-width="3" stroke-linecap="round"/>'
    return o + "</g>"


def bush(x, y, s=1.0, berries=False):
    o = f'<g transform="translate({x:.1f},{y:.1f}) scale({s})"><ellipse cx="0" cy="1" rx="14" ry="5" fill="#000" opacity="0.18"/>'
    o += f'<path d="M-14,0 C-18,-10 -8,-18 0,-14 C6,-20 18,-12 14,0 Z" fill="{C["leafD"]}" stroke="{INK}" stroke-width="2.2"/>'
    if berries:
        o += f'<circle cx="-5" cy="-8" r="2.6" fill="#e84a8a"/><circle cx="5" cy="-6" r="2.6" fill="#e84a8a"/>'
    return o + "</g>"


def flower(x, y, c):
    return f'<g transform="translate({x:.1f},{y:.1f})"><circle r="2.6" cx="-2.5" fill="{c}"/><circle r="2.6" cx="2.5" fill="{c}"/><circle r="2.6" cy="-2.5" fill="{c}"/><circle r="2.6" cy="2.5" fill="{c}"/><circle r="1.7" fill="#ffe14d"/></g>'


def gold_rocks(x, y, s=1.0):
    o = f'<g transform="translate({x:.1f},{y:.1f}) scale({s})"><ellipse cx="0" cy="2" rx="26" ry="10" fill="#000" opacity="0.2"/>'
    o += f'<path d="M-24,2 L-20,-16 L-6,-26 L10,-22 L22,-8 L24,2 Z" fill="{C["rock"]}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
    o += f'<path d="M-6,-26 L-2,-8 L22,-8 M-2,-8 L-20,-16" stroke="{C["stoneD"]}" stroke-width="2" fill="none"/>'
    for (dx, dy, r) in [(-12, -10, 5), (6, -16, 4.5), (12, -4, 4), (-2, -2, 3.5)]:
        o += f'<path d="M{dx-r},{dy} L{dx},{dy-r} L{dx+r},{dy} L{dx},{dy+r*0.8} Z" fill="{C["gold"]}" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>'
    o += f'<path d="M14,-30 l2,-5 l2,5 l5,2 l-5,2 l-2,5 l-2,-5 l-5,-2 Z" fill="#fff"/>'
    return o + "</g>"


def log_pile(x, y):
    o = f'<g transform="translate({x:.1f},{y:.1f})"><ellipse cx="0" cy="2" rx="18" ry="6" fill="#000" opacity="0.18"/>'
    for (dx, dy) in [(-8, -4), (8, -4), (0, -13)]:
        o += f'<rect x="{dx-10}" y="{dy-5}" width="20" height="10" rx="5" fill="{C["wood"]}" stroke="{INK}" stroke-width="2"/><circle cx="{dx+8}" cy="{dy}" r="4.5" fill="#e8c08a" stroke="{INK}" stroke-width="1.8"/>'
    return o + "</g>"


# ------------------------------------------------------------------ figurer (fødder i 0,0, ca. 50 px høje ved s=1)

def eyes(cx, cy, r=4.6, gap=5.5, look=1.2):
    o = ""
    for dx in (-gap, gap):
        o += f'<circle cx="{cx+dx}" cy="{cy}" r="{r}" fill="#fff" stroke="{INK}" stroke-width="1.6"/><circle cx="{cx+dx+look}" cy="{cy+0.6}" r="{r*0.5}" fill="{INK}"/><circle cx="{cx+dx+look+0.8}" cy="{cy-0.8}" r="{r*0.18}" fill="#fff"/>'
    return o


def sh(rx=14):
    return f'<ellipse cx="0" cy="1" rx="{rx}" ry="{rx*0.38:.1f}" fill="#000" opacity="0.22"/>'


def g_open(x, y, s, flip=False):
    return f'<g transform="translate({x:.1f},{y:.1f}) scale({-s if flip else s},{s})">'


def legs(c1, c2=None, w=6, h=10, gap=4):
    c2 = c2 or c1
    return (f'<rect x="{-gap-w}" y="{-h}" width="{w}" height="{h}" rx="2.5" fill="{c1}" stroke="{INK}" stroke-width="2"/>'
            f'<rect x="{gap}" y="{-h}" width="{w}" height="{h}" rx="2.5" fill="{c2}" stroke="{INK}" stroke-width="2"/>')


def u_worker(x, y, s=1, team="blue", carry="wood", flip=False):
    t = C[team]
    o = g_open(x, y, s, flip) + sh()
    o += legs(C["woodD"])
    o += f'<path d="M-12,-10 L-10,-30 Q0,-34 10,-30 L12,-10 Z" fill="#c88a4a" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    o += f'<rect x="-12" y="-17" width="24" height="4" fill="{C["woodD"]}"/>'
    o += f'<circle cx="0" cy="-42" r="12" fill="{C["skin"]}" stroke="{INK}" stroke-width="2.4"/>'
    o += eyes(0, -42, 3.8, 4.5)
    o += f'<path d="M-3,-35 q3,2 6,0" stroke="{INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
    o += f'<circle cx="-8" cy="-37" r="2.2" fill="#ff9a8a" opacity="0.7"/><circle cx="8" cy="-37" r="2.2" fill="#ff9a8a" opacity="0.7"/>'
    o += f'<path d="M-13,-46 Q-12,-58 0,-58 Q12,-58 13,-46 Z" fill="{t}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/><rect x="-15" y="-48" width="30" height="5" rx="2.5" fill="{t}" stroke="{INK}" stroke-width="2"/>'
    if carry == "wood":
        o += f'<g transform="translate(14,-30) rotate(-20)"><rect x="-6" y="-6" width="24" height="10" rx="5" fill="{C["wood"]}" stroke="{INK}" stroke-width="2"/><circle cx="16" cy="-1" r="4" fill="#e8c08a" stroke="{INK}" stroke-width="1.6"/><rect x="-2" y="-15" width="24" height="10" rx="5" fill="{C["wood"]}" stroke="{INK}" stroke-width="2"/><circle cx="20" cy="-10" r="4" fill="#e8c08a" stroke="{INK}" stroke-width="1.6"/></g>'
    elif carry == "gold":
        o += f'<g transform="translate(14,-24)"><path d="M-6,0 Q-8,-14 4,-14 Q16,-14 14,0 Z" fill="#c8a06a" stroke="{INK}" stroke-width="2"/><path d="M-2,-12 l4,-6 l4,6 Z" fill="{C["gold"]}" stroke="{INK}" stroke-width="1.6"/></g>'
    elif carry == "axe":
        o += f'<g transform="translate(13,-24) rotate(25)"><rect x="-2" y="-22" width="4" height="26" rx="2" fill="{C["wood"]}" stroke="{INK}" stroke-width="1.8"/><path d="M2,-22 q12,2 10,12 q-6,-2 -10,-4 Z" fill="#cfd6e0" stroke="{INK}" stroke-width="1.8"/></g>'
    return o + "</g>"


def u_knight(x, y, s=1, team="blue", flip=False, pony=False):
    t, tD = C[team], C[team + "D"]
    o = g_open(x, y, s, flip) + sh(15)
    o += legs("#9aa3b2")
    o += f'<path d="M-13,-10 L-11,-31 Q0,-35 11,-31 L13,-10 Z" fill="#c7cdd8" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    o += f'<path d="M-11,-26 L11,-26 L12,-14 L-12,-14 Z" fill="{t}" stroke="{INK}" stroke-width="2"/>'
    # hjelm
    o += f'<path d="M-13,-38 Q-13,-58 0,-58 Q13,-58 13,-38 L13,-34 L-13,-34 Z" fill="#d7dce5" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    o += f'<rect x="-10" y="-47" width="20" height="8" rx="3" fill="{C["skin"]}" stroke="{INK}" stroke-width="1.8"/>'
    o += eyes(0, -43, 3.2, 4.2, 1)
    o += f'<path d="M0,-58 q4,-12 14,-10 q-4,6 -10,12 Z" fill="{t}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
    # skjold og sværd
    o += f'<path d="M-24,-30 L-8,-30 L-8,-18 Q-8,-8 -16,-5 Q-24,-8 -24,-18 Z" fill="{t}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    o += star(-16, -20, 5.5, C["gold"], 1.5)
    o += f'<g transform="translate(14,-22) rotate(-30)"><rect x="-2" y="-28" width="5" height="26" rx="1" fill="#eef2f7" stroke="{INK}" stroke-width="1.8"/><rect x="-6" y="-3" width="13" height="4" rx="2" fill="{C["gold"]}" stroke="{INK}" stroke-width="1.6"/><rect x="-1" y="0" width="3.5" height="7" fill="{C["woodD"]}"/></g>'
    return o + "</g>"


def u_archer(x, y, s=1, team="blue", flip=False):
    t = C[team]
    o = g_open(x, y, s, flip) + sh()
    o += legs("#6b8f3a")
    o += f'<path d="M-12,-10 L-10,-30 Q0,-34 10,-30 L12,-10 Z" fill="#7fb24a" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    o += f'<path d="M-10,-28 L10,-14" stroke="{C["woodD"]}" stroke-width="3"/>'
    o += f'<circle cx="0" cy="-42" r="11.5" fill="{C["skin"]}" stroke="{INK}" stroke-width="2.4"/>'
    o += eyes(0, -41, 3.6, 4.3)
    o += f'<path d="M-14,-40 Q-14,-60 0,-62 Q14,-60 14,-40 Q10,-52 0,-52 Q-10,-52 -14,-40 Z" fill="{t}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    o += f'<path d="M0,-62 q6,6 14,4" stroke="{INK}" stroke-width="2" fill="none"/>'
    o += f'<path d="M14,-46 Q30,-28 14,-8" stroke="{C["woodM"]}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M14,-46 Q30,-28 14,-8" stroke="{INK}" stroke-width="1" fill="none"/><line x1="14" y1="-46" x2="14" y2="-8" stroke="{INK}" stroke-width="1.2"/>'
    o += f'<rect x="-20" y="-38" width="7" height="18" rx="2" fill="{C["woodM"]}" stroke="{INK}" stroke-width="1.8" transform="rotate(-15 -16 -30)"/><path d="M-19,-40 l-2,-6 M-15,-41 l0,-6" stroke="{C["red"]}" stroke-width="3" stroke-linecap="round"/>'
    return o + "</g>"


def u_wizard(x, y, s=1, flip=False):
    o = g_open(x, y, s, flip) + sh()
    o += f'<path d="M-15,0 L-10,-32 Q0,-36 10,-32 L15,0 Z" fill="{C["purple"]}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    o += star(-5, -14, 4, C["gold"], 1.3) + star(6, -22, 3.2, C["gold"], 1.2)
    o += f'<circle cx="0" cy="-42" r="11.5" fill="{C["skin"]}" stroke="{INK}" stroke-width="2.4"/>'
    o += f'<path d="M-10,-38 Q-10,-20 0,-18 Q10,-20 10,-38 Q0,-34 -10,-38 Z" fill="#fff" stroke="{INK}" stroke-width="2"/>'
    o += eyes(0, -44, 3.4, 4.3)
    o += f'<path d="M-16,-50 L16,-50 Q10,-54 4,-80 Q-2,-62 -16,-50 Z" fill="{C["purple"]}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    o += f'<rect x="-17" y="-53" width="34" height="6" rx="3" fill="{C["purpleD"]}" stroke="{INK}" stroke-width="2"/>'
    o += star(4, -64, 4, C["gold"], 1.3)
    o += f'<rect x="16" y="-50" width="4.5" height="50" rx="2" fill="{C["woodM"]}" stroke="{INK}" stroke-width="1.8"/>'
    o += f'<polygon points="18,-66 25,-56 18,-46 11,-56" fill="#8ff0ff" stroke="{INK}" stroke-width="2"/>'
    o += f'<path d="M28,-62 l5,-3 M29,-52 l6,1 M18,-70 v-6" stroke="#8ff0ff" stroke-width="2.5" stroke-linecap="round"/>'
    return o + "</g>"


def u_trex(x, y, s=1, team="blue", flip=False):
    g, gD, belly = "#6cc24a", "#4a9a35", "#d9f5b8"
    o = g_open(x, y, s, flip) + sh(28)
    o += f'<path d="M-14,-30 Q-40,-30 -50,-14 Q-36,-20 -14,-16 Z" fill="{g}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
    o += f'<rect x="-14" y="-18" width="11" height="18" rx="4" fill="{gD}" stroke="{INK}" stroke-width="2.4"/><rect x="2" y="-18" width="11" height="18" rx="4" fill="{gD}" stroke="{INK}" stroke-width="2.4"/>'
    o += f'<path d="M-16,-2 h14 M0,-2 h16" stroke="#fff" stroke-width="2.5"/>'
    o += f'<ellipse cx="0" cy="-30" rx="20" ry="18" fill="{g}" stroke="{INK}" stroke-width="2.5"/>'
    o += f'<ellipse cx="5" cy="-26" rx="10" ry="12" fill="{belly}"/>'
    o += f'<path d="M-12,-46 L-8,-28 L10,-30 L8,-46 Z" fill="{C[team]}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
    for (px, py) in [(-18, -42), (-22, -32), (-14, -50)]:
        o += f'<path d="M{px},{py} l-6,-3 l3,6 Z" fill="#ff8a3c" stroke="{INK}" stroke-width="1.6"/>'
    o += f'<path d="M8,-36 Q4,-70 22,-72 L42,-68 Q50,-64 46,-56 L30,-54 L36,-48 Q34,-42 24,-44 Q14,-40 12,-30 Z" fill="{g}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
    o += f'<path d="M30,-54 L44,-56" stroke="{INK}" stroke-width="2"/>'
    for tx in [32, 37, 42]:
        o += f'<path d="M{tx},-56 l2,4 l2,-4 Z" fill="#fff" stroke="{INK}" stroke-width="1"/>'
    o += f'<circle cx="26" cy="-62" r="5.5" fill="#fff" stroke="{INK}" stroke-width="1.8"/><circle cx="28" cy="-62" r="2.8" fill="{INK}"/><circle cx="29" cy="-63" r="1" fill="#fff"/>'
    o += f'<circle cx="43" cy="-63" r="1.4" fill="{INK}"/>'
    o += f'<path d="M14,-36 q8,0 8,6 M14,-32 q6,2 5,6" stroke="{INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
    return o + "</g>"


def u_tricera(x, y, s=1, team="blue", flip=False):
    b, bD = "#ffab4a", "#e08525"
    o = g_open(x, y, s, flip) + sh(28)
    o += f'<path d="M-22,-24 Q-38,-22 -42,-14 Q-30,-14 -20,-16 Z" fill="{b}" stroke="{INK}" stroke-width="2.4"/>'
    for lx in [-20, -6, 6, 18]:
        o += f'<rect x="{lx-5}" y="-16" width="10" height="16" rx="4" fill="{bD}" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<ellipse cx="-2" cy="-26" rx="26" ry="16" fill="{b}" stroke="{INK}" stroke-width="2.5"/>'
    o += f'<path d="M-14,-40 Q-2,-46 10,-40 L8,-30 L-12,-30 Z" fill="{C[team]}" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<path d="M14,-48 Q34,-58 40,-36 Q34,-16 16,-20 Z" fill="#ff7a5a" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    for (fx, fy) in [(24, -48), (34, -44), (36, -32)]:
        o += f'<circle cx="{fx}" cy="{fy}" r="2.6" fill="#ffd0a0"/>'
    o += f'<path d="M20,-30 Q24,-44 38,-38 Q50,-32 48,-22 Q40,-14 26,-16 Z" fill="{b}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    o += f'<path d="M34,-40 l14,-14 l-8,16 Z M26,-42 l6,-18 l2,16 Z" fill="#fff6e0" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
    o += f'<path d="M46,-26 l8,-4 l-6,8 Z" fill="#fff6e0" stroke="{INK}" stroke-width="1.8"/>'
    o += f'<circle cx="36" cy="-30" r="4.6" fill="#fff" stroke="{INK}" stroke-width="1.6"/><circle cx="37.5" cy="-30" r="2.3" fill="{INK}"/>'
    o += f'<path d="M38,-20 q4,2 8,-1" stroke="{INK}" stroke-width="1.8" fill="none"/>'
    return o + "</g>"


def u_ptero(x, y, s=1, team="blue"):
    c, cD = "#4fc0c8", "#2f9aa2"
    o = f'<g transform="translate({x:.1f},{y:.1f}) scale({s})"><ellipse cx="0" cy="1" rx="22" ry="7" fill="#000" opacity="0.14"/><g transform="translate(0,-58)">'
    o += f'<path d="M-4,0 Q-24,-24 -50,-14 Q-36,-6 -30,4 Q-18,-2 -4,6 Z" fill="{c}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    o += f'<path d="M4,0 Q24,-24 50,-14 Q36,-6 30,4 Q18,-2 4,6 Z" fill="{cD}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    o += f'<ellipse cx="0" cy="2" rx="9" ry="12" fill="{c}" stroke="{INK}" stroke-width="2.4"/>'
    o += f'<path d="M-6,-8 Q0,-22 8,-14 L26,-10 L8,-4 Z" fill="{c}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
    o += f'<path d="M-2,-16 L-14,-24 L-2,-10 Z" fill="{C[team]}" stroke="{INK}" stroke-width="1.8"/>'
    o += f'<circle cx="4" cy="-12" r="3.4" fill="#fff" stroke="{INK}" stroke-width="1.4"/><circle cx="5" cy="-12" r="1.7" fill="{INK}"/>'
    return o + "</g></g>"


def u_unicorn(x, y, s=1, flip=False):
    o = g_open(x, y, s, flip) + sh(24)
    for lx in [-16, -6, 8, 18]:
        o += f'<rect x="{lx-4}" y="-18" width="8" height="18" rx="3" fill="#fff" stroke="{INK}" stroke-width="2.2"/><rect x="{lx-4}" y="-5" width="8" height="5" rx="2" fill="#c9a2ff"/>'
    o += f'<ellipse cx="0" cy="-26" rx="24" ry="13" fill="#fff" stroke="{INK}" stroke-width="2.5"/>'
    for i, cc in enumerate(["#ff6b6b", "#ffb84d", "#ffe14d", "#6fd46f", "#5ab0ff", "#b07aff"]):
        o += f'<path d="M-22,{-28+i*2.2:.1f} q-10,{4+i} -6,{16+i*1.5:.1f}" stroke="{cc}" stroke-width="3" fill="none" stroke-linecap="round"/>'
    o += f'<path d="M14,-32 Q16,-52 28,-56 Q40,-56 40,-46 Q38,-38 28,-40 Q24,-30 20,-22 Z" fill="#fff" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
    o += f'<path d="M28,-56 L32,-76 L35,-55 Z" fill="{C["gold"]}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
    for i, cc in enumerate(["#ff6b6b", "#ffe14d", "#5ab0ff", "#b07aff"]):
        o += f'<path d="M{24-i*2},{-56+i*4} q-8,4 -10,{10+i}" stroke="{cc}" stroke-width="3.2" fill="none" stroke-linecap="round"/>'
    o += f'<circle cx="31" cy="-48" r="4.2" fill="#fff" stroke="{INK}" stroke-width="1.5"/><circle cx="32.5" cy="-48" r="2.2" fill="{INK}"/><circle cx="35" cy="-43" r="2.4" fill="#ffb0c8"/>'
    return o + "</g>"


def u_hedgehog(x, y, s=1, flip=False):
    o = g_open(x, y, s, flip) + sh(16)
    sp = ""
    for i in range(9):
        a = math.pi * (1.05 + i * 0.11)
        sp += f'L{18*math.cos(a)-2:.1f},{-12+14*math.sin(a):.1f} L{26*math.cos(a+0.055)-2:.1f},{-12+22*math.sin(a+0.055):.1f} '
    o += f'<path d="M-18,0 {sp} L16,-14 L14,0 Z" fill="#8d6038" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
    o += f'<path d="M6,-16 Q22,-18 26,-6 Q20,0 6,0 Z" fill="#f3d2a8" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<circle cx="26" cy="-6" r="3" fill="{INK}"/><circle cx="15" cy="-10" r="3.2" fill="#fff" stroke="{INK}" stroke-width="1.3"/><circle cx="16" cy="-10" r="1.7" fill="{INK}"/>'
    o += f'<rect x="-8" y="-3" width="6" height="4" rx="2" fill="#5c3a1c"/><rect x="4" y="-3" width="6" height="4" rx="2" fill="#5c3a1c"/>'
    return o + "</g>"


def u_penguin(x, y, s=1):
    o = g_open(x, y, s) + sh(12)
    o += f'<ellipse cx="0" cy="-20" rx="13" ry="20" fill="#2f3b52" stroke="{INK}" stroke-width="2.4"/>'
    o += f'<ellipse cx="0" cy="-16" rx="8.5" ry="14" fill="#fff"/>'
    o += eyes(0, -30, 3, 3.8)
    o += f'<path d="M-3,-25 L3,-25 L0,-20 Z" fill="#ffb02e" stroke="{INK}" stroke-width="1.4"/>'
    o += f'<path d="M-12,-22 q-8,6 -6,14 M12,-22 q8,6 6,14" stroke="{INK}" stroke-width="2.2" fill="#2f3b52"/>'
    o += f'<path d="M-9,0 h7 M2,0 h7" stroke="#ffb02e" stroke-width="4" stroke-linecap="round"/>'
    o += f'<path d="M-10,-38 q10,-6 20,0" stroke="{C["blue"]}" stroke-width="4" fill="none" stroke-linecap="round"/>'
    return o + "</g>"


def u_troll(x, y, s=1, flip=False, boss=False):
    g, gD = "#8fae6a", "#6d8c4c"
    o = g_open(x, y, s, flip) + sh(20)
    o += legs(gD, gD, 9, 12, 3)
    o += f'<path d="M-20,-10 Q-24,-40 0,-44 Q24,-40 20,-10 Z" fill="{g}" stroke="{INK}" stroke-width="2.5"/>'
    o += f'<path d="M-20,-18 L20,-18 L18,-8 L-18,-8 Z" fill="{C["redD"]}" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<circle cx="0" cy="-50" r="14" fill="{g}" stroke="{INK}" stroke-width="2.5"/>'
    o += f'<path d="M-14,-56 l-8,-6 l6,10 Z M14,-56 l8,-6 l-6,10 Z" fill="{g}" stroke="{INK}" stroke-width="2"/>'
    o += f'<path d="M-9,-58 l7,3 M9,-58 l-7,3" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>'
    o += eyes(0, -52, 3.4, 4.6, 0.6)
    o += f'<ellipse cx="0" cy="-45" rx="5" ry="3.4" fill="{gD}" stroke="{INK}" stroke-width="1.5"/>'
    o += f'<path d="M-5,-40 q5,3 10,0" stroke="{INK}" stroke-width="1.8" fill="none"/><path d="M-4,-40 l1.5,-3 l1.5,3 Z M2,-40 l1.5,-3 l1.5,3 Z" fill="#fff"/>'
    o += f'<path d="M-14,-66 Q0,-74 14,-66 L12,-60 L-12,-60 Z" fill="{C["red"]}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>' if boss else ""
    o += f'<g transform="translate(20,-26) rotate(-35)"><path d="M-3,0 L-5,-30 Q0,-40 6,-30 L4,0 Z" fill="{C["woodM"]}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="-3" cy="-24" r="1.6" fill="{INK}"/><circle cx="3" cy="-18" r="1.6" fill="{INK}"/></g>'
    return o + "</g>"


def u_cat(x, y, s=1, col="#ffb35c"):
    o = g_open(x, y, s) + sh(12)
    o += f'<path d="M10,-6 q14,-2 10,-20" stroke="{INK}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M10,-6 q14,-2 10,-20" stroke="{col}" stroke-width="3" fill="none" stroke-linecap="round"/>'
    o += f'<ellipse cx="0" cy="-10" rx="12" ry="10" fill="{col}" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<circle cx="0" cy="-26" r="10" fill="{col}" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<path d="M-9,-30 L-8,-40 L-2,-34 M9,-30 L8,-40 L2,-34" fill="{col}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
    o += f'<circle cx="-4" cy="-27" r="2" fill="{INK}"/><circle cx="4" cy="-27" r="2" fill="{INK}"/><path d="M-2,-22 q2,2 4,0" stroke="{INK}" stroke-width="1.4" fill="none"/>'
    o += f'<path d="M-6,-14 q0,4 -2,6 M6,-14 q0,4 2,6" stroke="#e88a2e" stroke-width="2.2" fill="none"/>'
    return o + "</g>"


def u_bunny(x, y, s=1):
    o = g_open(x, y, s) + sh(12)
    o += f'<ellipse cx="0" cy="-12" rx="11" ry="12" fill="#fff" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<ellipse cx="-5" cy="-44" rx="4" ry="11" fill="#fff" stroke="{INK}" stroke-width="2"/><ellipse cx="5" cy="-44" rx="4" ry="11" fill="#fff" stroke="{INK}" stroke-width="2"/>'
    o += f'<circle cx="0" cy="-28" r="10" fill="#fff" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<circle cx="-3.5" cy="-29" r="1.8" fill="{INK}"/><circle cx="3.5" cy="-29" r="1.8" fill="{INK}"/><circle cx="0" cy="-25" r="1.6" fill="#ff8fb0"/>'
    o += f'<rect x="4" y="-18" width="14" height="11" rx="2" fill="{C["red"]}" stroke="{INK}" stroke-width="1.8"/>' + heart(11, -12.5, 0.28, "#fff")
    return o + "</g>"


def u_monkey(x, y, s=1):
    b = "#b07a47"
    o = g_open(x, y, s)
    o += f'<ellipse cx="0" cy="-12" rx="11" ry="12" fill="{b}" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<circle cx="-12" cy="-30" r="5" fill="#f3d2a8" stroke="{INK}" stroke-width="2"/><circle cx="12" cy="-30" r="5" fill="#f3d2a8" stroke="{INK}" stroke-width="2"/>'
    o += f'<circle cx="0" cy="-30" r="11" fill="{b}" stroke="{INK}" stroke-width="2.2"/><ellipse cx="0" cy="-27" rx="7.5" ry="6.5" fill="#f3d2a8"/>'
    o += eyes(0, -32, 2.8, 3.6, 0.3) + f'<path d="M-3,-24 q3,3 6,0" stroke="{INK}" stroke-width="1.5" fill="none"/>'
    o += f'<path d="M-10,-16 l-10,-14 M10,-16 l10,-14" stroke="{INK}" stroke-width="5" stroke-linecap="round"/><path d="M-10,-16 l-10,-14 M10,-16 l10,-14" stroke="{b}" stroke-width="2.5" stroke-linecap="round"/>'
    return o + "</g>"


def u_donkey(x, y, s=1):
    b, bD = "#a3a0a8", "#86838c"
    o = g_open(x, y, s) + sh(20)
    for lx in [-14, -5, 6, 15]:
        o += f'<rect x="{lx-3.5}" y="-14" width="7" height="14" rx="2.5" fill="{bD}" stroke="{INK}" stroke-width="2"/>'
    o += f'<ellipse cx="0" cy="-20" rx="20" ry="10" fill="{b}" stroke="{INK}" stroke-width="2.4"/>'
    o += f'<path d="M-12,-26 L-12,-14 L-2,-14 L-2,-26 Z M2,-26 L2,-14 L12,-14 L12,-26 Z" fill="#c88a4a" stroke="{INK}" stroke-width="2"/>'
    o += f'<circle cx="-7" cy="-28" r="4" fill="#ff6b5a" stroke="{INK}" stroke-width="1.4"/><circle cx="7" cy="-28" r="4" fill="{C["gold"]}" stroke="{INK}" stroke-width="1.4"/>'
    o += f'<path d="M14,-24 Q16,-40 26,-40 Q34,-38 32,-30 Q28,-26 22,-28 L18,-20 Z" fill="{b}" stroke="{INK}" stroke-width="2.3" stroke-linejoin="round"/>'
    o += f'<ellipse cx="20" cy="-48" rx="3.5" ry="9" fill="{b}" stroke="{INK}" stroke-width="2" transform="rotate(-15 20 -48)"/><ellipse cx="27" cy="-47" rx="3.5" ry="9" fill="{b}" stroke="{INK}" stroke-width="2" transform="rotate(15 27 -47)"/>'
    o += f'<circle cx="25" cy="-35" r="2.2" fill="{INK}"/>'
    return o + "</g>"


def sel_ring(x, y, r=18, col="#ffe14d"):
    return f'<ellipse cx="{x:.1f}" cy="{y+1:.1f}" rx="{r}" ry="{r*0.48:.1f}" fill="none" stroke="{INK}" stroke-width="6"/><ellipse cx="{x:.1f}" cy="{y+1:.1f}" rx="{r}" ry="{r*0.48:.1f}" fill="none" stroke="{col}" stroke-width="3.5"/>'


def hp_bar(x, y, frac, col="#57d163", w=30):
    return f'<rect x="{x-w/2:.1f}" y="{y:.1f}" width="{w}" height="6" rx="3" fill="{INK}"/><rect x="{x-w/2+1.5:.1f}" y="{y+1.5:.1f}" width="{(w-3)*frac:.1f}" height="3" rx="1.5" fill="{col}"/>'


def svg(w, h, body, vb=None):
    vb = vb or f"0 0 {w} {h}"
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{vb}">{body}</svg>'
