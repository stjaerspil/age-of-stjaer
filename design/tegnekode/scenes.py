import math, random, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from art import *

OUT = sys.argv[1] if len(sys.argv) > 1 else "out"
os.makedirs(OUT, exist_ok=True)

TERR = {
    "g": (C["grass"], C["grass2"]), "f": (C["forest"], C["forest2"]), "w": (C["water"], C["water2"]),
    "s": (C["sand"], C["sand2"]), "r": (C["rock"], C["rock2"]), "l": (C["lava"], C["lava2"]),
    "n": (C["snow"], C["snow2"]), "j": (C["jungle"], C["jungle2"]), "d": ("#d9b07a", "#cfa56e"), "b": (C["water"], C["water2"]),
}


def ground(grid, grid_lines=True, edge=True, ghosts=None):
    n = len(grid)
    o = []
    # kant under kortet (som en spilleplade)
    if edge:
        dep = 0.6
        o.append(poly([P(0, n), P(n, n), P(n, n, -dep), P(0, n, -dep)], "#9b6a3c"))
        o.append(poly([P(n, 0), P(n, n), P(n, n, -dep), P(n, 0, -dep)], "#7a4f2a"))
        o.append(poly([P(0, n), P(n, n), P(n, n, -0.2), P(0, n, -0.2)], C["grass2"]))
        o.append(poly([P(n, 0), P(n, n), P(n, n, -0.2), P(n, 0, -0.2)], "#6fae45"))
    for j in range(n):
        for i in range(n):
            t = grid[j][i]
            a, b = TERR[t]
            col = a if (i + j) % 2 == 0 else b
            q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]
            o.append(polyn(q, col, f'stroke="{col}" stroke-width="0.8"'))
    if grid_lines:
        gl = []
        for k in range(n + 1):
            a, b = P(k, 0), P(k, n)
            gl.append(f"M{a[0]:.1f},{a[1]:.1f}L{b[0]:.1f},{b[1]:.1f}")
            a, b = P(0, k), P(n, k)
            gl.append(f"M{a[0]:.1f},{a[1]:.1f}L{b[0]:.1f},{b[1]:.1f}")
        o.append(f'<path d="{"".join(gl)}" stroke="#ffffff" stroke-opacity="0.13" stroke-width="1.2" fill="none"/>')
    # vandkanter og bølger
    for j in range(n):
        for i in range(n):
            if grid[j][i] in "wb":
                for (di, dj, e) in [(0, -1, (P(i, j), P(i + 1, j))), (-1, 0, (P(i, j), P(i, j + 1))), (1, 0, (P(i + 1, j), P(i + 1, j + 1))), (0, 1, (P(i, j + 1), P(i + 1, j + 1)))]:
                    ii, jj = i + di, j + dj
                    if 0 <= ii < n and 0 <= jj < n and grid[jj][ii] not in "wb":
                        o.append(f'<line x1="{e[0][0]:.1f}" y1="{e[0][1]:.1f}" x2="{e[1][0]:.1f}" y2="{e[1][1]:.1f}" stroke="#e9f8ff" stroke-width="4" stroke-linecap="round"/>')
                if (i * 7 + j * 3) % 4 == 0:
                    cx, cy = P(i + 0.5, j + 0.5)
                    o.append(f'<path d="M{cx-9:.1f},{cy:.1f} q4.5,-4 9,0 q4.5,4 9,0" stroke="#bfeaff" stroke-width="2.4" fill="none" stroke-linecap="round"/>')
            if grid[j][i] == "l" and (i * 5 + j) % 3 == 0:
                cx, cy = P(i + 0.5, j + 0.5)
                o.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="4" fill="#ffd23f"/>')
    return "".join(o)


def bridge(i0, j, length):
    # bro langs x over vandet ved række j
    o = poly([P(i0, j + 0.15, 0.12), P(i0 + length, j + 0.15, 0.12), P(i0 + length, j + 0.85, 0.12), P(i0, j + 0.85, 0.12)], C["wood"])
    for k in range(int(length * 4)):
        a, b = P(i0 + k * 0.25, j + 0.15, 0.12), P(i0 + k * 0.25, j + 0.85, 0.12)
        o += f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{C["woodM"]}" stroke-width="1.6"/>'
    o += box(i0, j + 0.78, length, 0.07, 0.12, 0.25, C["woodM"], C["woodM"], C["woodD"], 2)
    return o


def ghost_tiles(tiles, ok=True):
    col = "#3ddc5a" if ok else "#ff4a3d"
    o = ""
    for (i, j) in tiles:
        q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]
        o += polyn(q, col, f'fill-opacity="0.45" stroke="{col}" stroke-width="3"')
    return o


class Scene:
    def __init__(self):
        self.items = []

    def add(self, depth, s):
        self.items.append((depth, len(self.items), s))

    def render(self):
        return "".join(s for _, _, s in sorted(self.items))


def tile_c(i, j):
    return P(i + 0.5, j + 0.5)


# ------------------------------------------------------------------ hovedkort: skoven

def forest_map(n=28, seed=3):
    rnd = random.Random(seed)
    g = [["g"] * n for _ in range(n)]
    river = {}
    for j in range(n):
        c = 16 + round(1.6 * math.sin(j / 3.6))
        river[j] = c
        g[j][c] = "w"
        g[j][c + 1] = "w"
    for j in range(n):
        for i in range(n):
            if g[j][i] == "w":
                continue
            edge = min(i, j) <= 2 or (i >= 23)
            if edge and rnd.random() < 0.85:
                g[j][i] = "f"
            if 3 <= i <= 8 and 17 <= j <= 22 and rnd.random() < 0.8:
                g[j][i] = "f"
            if 20 <= i <= 24 and 16 <= j <= 21 and rnd.random() < 0.7:
                g[j][i] = "f"
    # sti
    for i in range(7, river[10]):
        g[10][i] = "d"
    for i in range(river[10] + 2, 21):
        g[10][i] = "d"
    for j in range(5, 10):
        g[j][21] = "d"
    return g, river


def populate_forest(sc, g, n, rnd, skip=set()):
    for j in range(n):
        for i in range(n):
            if g[j][i] == "f" and (i, j) not in skip:
                cx, cy = tile_c(i, j)
                k = rnd.random()
                ox, oy = rnd.uniform(-6, 6), rnd.uniform(-3, 3)
                if k < 0.45:
                    sc.add(i + j + 0.5, tree_pine(cx + ox, cy + 6 + oy, rnd.uniform(0.95, 1.15)))
                else:
                    sc.add(i + j + 0.5, tree_round(cx + ox, cy + 6 + oy, rnd.uniform(0.9, 1.1), rnd.choice([0, 0, 1, 2])))
            elif g[j][i] == "r" and (i, j) not in skip and rnd.random() < 0.6:
                cx, cy = tile_c(i, j)
                sc.add(i + j + 0.5, f'<path d="M{cx-26:.1f},{cy+8:.1f} L{cx-8:.1f},{cy-30:.1f} L{cx+4:.1f},{cy-14:.1f} L{cx+12:.1f},{cy-24:.1f} L{cx+28:.1f},{cy+8:.1f} Z" fill="#a39d92" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M{cx-8:.1f},{cy-30:.1f} L{cx-15:.1f},{cy-16:.1f} L{cx-3:.1f},{cy-19:.1f} Z" fill="#fff" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>')
            elif g[j][i] == "g":
                r = rnd.random()
                cx, cy = tile_c(i, j)
                if r < 0.06:
                    sc.add(i + j + 0.4, bush(cx + rnd.uniform(-10, 10), cy + 4, 1, rnd.random() < 0.5))
                elif r < 0.16:
                    sc.add(i + j + 0.1, flower(cx + rnd.uniform(-14, 14), cy + rnd.uniform(-4, 4), rnd.choice(["#ffffff", "#ff8fb8", "#ffe14d", "#b48cff"])))


def scene_forest(ghosts=False):
    n = 28
    g, river = forest_map(n)
    rnd = random.Random(11)
    sc = Scene()
    body_ground = ground(g)
    occupied = set()

    def place(i, j, w, h, s, extra=0.0):
        for a in range(i, i + w):
            for b in range(j, j + h):
                occupied.add((a, b))
                if g[b][a] == "f":
                    g[b][a] = "g"
        sc.add(i + w + j + h - 1 + extra, s)

    place(6, 6, 3, 3, b_castle(6, 6))
    place(10, 4, 1, 1, b_house(10, 4))
    place(11, 6, 1, 1, b_house(11, 6, "#d9534f", "#a83a35"))
    place(4, 11, 1, 1, b_house(4, 11))
    place(3, 6, 2, 2, b_mill(3, 6))
    place(10, 11, 2, 2, b_barracks(10, 11))
    place(13, 7, 1, 1, b_tower(13, 7))
    place(13, 13, 1, 1, b_tower(13, 13))
    place(7, 13, 1, 1, b_wizard(7, 13))
    place(10, 15, 2, 2, b_catcafe(10, 15))
    # mur langs floden med port ved stien
    for j in range(8, 13):
        if j == 10:
            place(14, j, 1, 1, b_wall(14, j, "y", gate=True))
        else:
            place(14, j, 1, 1, b_wall(14, j, "y"))
    # bro
    sc.add(river[10] + 10 + 0.2, bridge(river[10], 10, 2))
    # fjendens port
    place(22, 6, 2, 2, b_enemy_gate(22, 6))
    # guld
    for (i, j) in [(4, 15), (5, 16), (19, 13)]:
        occupied.add((i, j))
        cx, cy = tile_c(i, j)
        sc.add(i + j + 1, gold_rocks(cx, cy + 6))
    occupied.add((9, 9))
    sc.add(19, log_pile(*[v + d for v, d in zip(tile_c(9, 9), (0, 6))]))
    populate_forest(sc, g, n, rnd, occupied)

    # figurer
    def unit(i, j, fn, *a, **k):
        cx, cy = P(i, j)
        sc.add(i + j + 0.2, fn(cx, cy, *a, **k))
        return cx, cy

    unit(5.6, 4.3, u_worker, 1, carry="axe")
    unit(3.5, 3.4, u_worker, 1, carry="axe", flip=True)
    unit(9.4, 9.9, u_worker, 1, carry="wood")
    unit(6.0, 16.8, u_worker, 1, carry="gold", flip=True)
    unit(5.0, 14.9, u_worker, 1, carry="axe")
    unit(10.0, 8.0, u_tricera, 0.9)
    unit(8.2, 11.0, u_trex, 1.0, flip=False)
    unit(12.4, 9.3, u_unicorn, 0.85, flip=True)
    unit(9.3, 13.6, u_hedgehog, 0.9)
    unit(8.4, 14.6, u_wizard, 0.95)
    unit(6.5, 10.8, u_archer, 1)
    # valgt gruppe riddere ved porten
    for (i, j) in [(12.7, 10.0), (12.2, 10.6), (13.1, 10.8), (12.6, 11.4)]:
        cx, cy = P(i, j)
        sc.add(i + j + 0.15, sel_ring(cx, cy, 17))
        sc.add(i + j + 0.2, u_knight(cx, cy, 0.95))
        sc.add(i + j + 0.25, hp_bar(cx, cy - 66, 1.0))
    # flyveøgle
    cx, cy = P(11.5, 12.5)
    sc.add(60, u_ptero(cx, cy - 40, 0.9))
    # fjender på vej over floden
    for (i, j, boss) in [(20.2, 9.6, False), (19.4, 10.4, False), (20.8, 10.9, True), (21.3, 8.5, False)]:
        cx, cy = P(i, j)
        sc.add(i + j + 0.2, u_troll(cx, cy, 1.15 if boss else 0.85, flip=True, boss=boss))
        sc.add(i + j + 0.25, hp_bar(cx, cy - (92 if boss else 70), 0.7, "#ff5a4d"))
    for (i, j) in [(21.2, 11.8)]:
        cx, cy = P(i, j)
        sc.add(i + j + 0.2, u_knight(cx, cy, 0.95, team="red", flip=True))
    # pil fra tårnet mod troldene
    a = P(13.5, 7.5, 2.5)
    o_arrow = f'<path d="M{a[0]+20:.1f},{a[1]+10:.1f} q160,-60 300,30" stroke="#fff" stroke-width="2.5" stroke-dasharray="6 8" fill="none" opacity="0.8"/>'
    sc.add(80, o_arrow)
    if ghosts:
        pass
    return body_ground + sc.render(), g


# ------------------------------------------------------------------ byggeskærm: tættere zoom med spøgelser

def scene_build():
    n = 28
    g, river = forest_map(n)
    rnd = random.Random(11)
    sc = Scene()
    occupied = set()

    def place(i, j, w, h, s):
        for a in range(i, i + w):
            for b in range(j, j + h):
                occupied.add((a, b))
                if g[b][a] == "f":
                    g[b][a] = "g"
        sc.add(i + w + j + h - 1, s)

    place(6, 6, 3, 3, b_castle(6, 6))
    place(10, 4, 1, 1, b_house(10, 4))
    place(11, 6, 1, 1, b_house(11, 6, "#d9534f", "#a83a35"))
    place(3, 6, 2, 2, b_mill(3, 6))
    place(13, 7, 1, 1, b_tower(13, 7))
    place(4, 11, 1, 1, b_house(4, 11))
    for j in range(8, 10):
        place(14, j, 1, 1, b_wall(14, j, "y"))
    for (i, j) in [(4, 15), (5, 16)]:
        occupied.add((i, j))
        cx, cy = tile_c(i, j)
        sc.add(i + j + 1, gold_rocks(cx, cy + 6))
    # grøn: kattecafé på plads, rød: forkert sted (oven i floden)
    for t in [(9, 11), (10, 11), (9, 12), (10, 12)]:
        occupied.add(t)
    gr = ground(g)
    ghost_ok = ghost_tiles([(9, 11), (10, 11), (9, 12), (10, 12)], True)
    ghost_bad = ghost_tiles([(17, 5), (18, 5), (17, 6), (18, 6)], False)
    # mur der trækkes (stiplet række)
    wall_ghost = ghost_tiles([(14, 10), (14, 11), (14, 12), (14, 13)], True)
    populate_forest(sc, g, n, rnd, occupied | {(17, 5), (18, 5), (17, 6), (18, 6)})
    sc.add(21.5, f'<g opacity="0.6">{b_catcafe(9, 11)}</g>')
    sc.add(23.5, f'<g opacity="0.55">{b_catcafe(17, 5)}</g>')
    for j in range(10, 14):
        sc.add(14 + j + 0.5, f'<g opacity="0.6">{b_wall(14, j, "y")}</g>')
    # finger der trækker muren
    fx, fy = P(14.5, 13.6)
    sc.add(90, hand(fx + 10, fy + 10, 1.1))
    # arbejder valgt
    cx, cy = P(9.0, 8.6)
    sc.add(17.4, sel_ring(cx, cy, 17) + u_worker(cx, cy, 1.05, carry="axe"))
    return gr + ghost_ok + ghost_bad + wall_ghost + sc.render()


def hand(x, y, s=1, rot=-20):
    # pegende barnehånd (guide og træk)
    return (f'<g transform="translate({x:.1f},{y:.1f}) rotate({rot}) scale({s})">'
            f'<path d="M-4,0 L-4,-34 Q-4,-42 3,-42 Q10,-42 10,-34 L10,-14 Q14,-20 20,-16 Q26,-20 30,-14 Q36,-16 38,-8 L36,18 Q32,34 14,34 L4,34 Q-8,30 -14,16 L-22,2 Q-26,-6 -18,-8 Q-12,-8 -4,0 Z" fill="#ffe2c2" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
            f'<path d="M10,-14 L10,0 M20,-16 L21,0 M30,-14 L30,2" stroke="{INK}" stroke-width="2" stroke-linecap="round"/>'
            f'<circle cx="3" cy="-50" r="8" fill="none" stroke="#fff" stroke-width="3" opacity="0.9"/><circle cx="3" cy="-50" r="16" fill="none" stroke="#fff" stroke-width="2.5" opacity="0.5"/></g>')


# ------------------------------------------------------------------ små baner til banelisten

def mini_map(kind, n=12, seed=1):
    rnd = random.Random(seed)
    g = [["g"] * n for _ in range(n)]
    sc = Scene()
    base = {"skov": "g", "vulkan": "r", "flod": "g", "sne": "n", "jungle": "j", "oe": "w"}[kind]
    for j in range(n):
        for i in range(n):
            g[j][i] = base
    trees = []
    if kind == "skov":
        for j in range(n):
            for i in range(n):
                if (min(i, j) <= 1 or rnd.random() < 0.18):
                    trees.append((i, j, "mix"))
    if kind == "flod":
        for j in range(n):
            c = 5 + round(math.sin(j / 2))
            g[j][c] = g[j][c + 1] = "w"
        for j in range(n):
            for i in range(n):
                if g[j][i] == "g" and rnd.random() < 0.15:
                    trees.append((i, j, "round"))
    if kind == "vulkan":
        for j in range(n):
            for i in range(n):
                d = math.hypot(i - 8, j - 3)
                if d < 2.2:
                    g[j][i] = "l"
                elif rnd.random() < 0.3:
                    g[j][i] = "g" if rnd.random() < 0.5 else "r"
    if kind == "sne":
        for j in range(n):
            for i in range(n):
                if rnd.random() < 0.2:
                    trees.append((i, j, "pine"))
        for j in range(7, 10):
            for i in range(2, 6):
                g[j][i] = "w"
    if kind == "jungle":
        for j in range(n):
            for i in range(n):
                if rnd.random() < 0.3:
                    trees.append((i, j, "jung"))
    if kind == "oe":
        for j in range(n):
            for i in range(n):
                d = math.hypot(i - 5.5, j - 5.5)
                if d < 3.5:
                    g[j][i] = "g"
                elif d < 4.5:
                    g[j][i] = "s"
        trees += [(4, 4, "round"), (7, 5, "round"), (5, 7, "pine")]
    castle_at = {"skov": (3, 7), "flod": (2, 4), "vulkan": (2, 8), "sne": (7, 6), "jungle": (3, 3), "oe": (5, 4)}[kind]
    ci, cj = castle_at
    trees = [(i, j, k) for (i, j, k) in trees if not (ci - 1 <= i <= ci + 3 and cj - 1 <= j <= cj + 3) and g[j][i] not in "wl"]
    for (i, j, k) in trees:
        cx, cy = tile_c(i, j)
        if k == "pine" or (k == "mix" and rnd.random() < 0.5):
            sc.add(i + j, tree_pine(cx, cy + 6, 1.0))
        elif k == "jung":
            sc.add(i + j, tree_round(cx, cy + 6, 1.05, 2))
        else:
            sc.add(i + j, tree_round(cx, cy + 6, 1.0, rnd.choice([0, 1])))
    sc.add(ci + cj + 5, b_castle(ci, cj))
    if kind in ("skov", "flod", "jungle"):
        sc.add(9 + 1 + 2, b_enemy_gate(8, 1) if kind != "jungle" else b_castle(8, 7, "red"))
    elif kind == "vulkan":
        cx, cy = tile_c(8, 3)
        sc.add(20, u_trex(cx, cy + 10, 1.2, team="red", flip=True))
    elif kind == "sne":
        sc.add(11, b_castle(1, 1, "red"))
        cx, cy = tile_c(9, 9)
        sc.add(30, u_penguin(cx, cy, 1.4))
    elif kind == "oe":
        cx, cy = tile_c(9, 2)
        sc.add(9, b_house(9, 1))
    body = ground(g) + sc.render()
    return body, n


def scene_editor():
    n = 16
    g = [["g"] * n for _ in range(n)]
    for j in range(n):
        for i in range(n):
            if i <= 1 or j <= 1:
                g[j][i] = "f"
    for j in range(0, 11):
        c = 9 + round(math.sin(j / 2.2))
        g[j][c] = g[j][c + 1] = "w"
    g[6][9] = g[6][10] = "s"
    for (i, j) in [(13, 12), (14, 12), (13, 13), (14, 13), (12, 13), (14, 11), (15, 12), (15, 13)]:
        g[j][i] = "r"
    sc = Scene()
    rnd = random.Random(5)
    populate_forest(sc, g, n, rnd, set())
    sc.add(3 + 10 + 5, b_castle(3, 10))
    sc.add(13 + 2 + 3, b_enemy_gate(13, 2))
    for (i, j) in [(6, 4), (7, 13)]:
        cx, cy = tile_c(i, j)
        sc.add(i + j + 1, gold_rocks(cx, cy + 6))
    # ternet der males lige nu
    fx, fy = P(10.5, 11.6)
    hl = ghost_tiles([(9, 11), (10, 11)], True).replace("#3ddc5a", "#4fb6ea")
    sc.add(90, hand(fx + 6, fy + 18, 1.2, -10))
    # stiplet sti fra port til borg: fjenden kan nå borgen
    a, b, c2 = P(14, 4.2), P(10, 6.5), P(5, 11)
    sc.add(85, f'<path d="M{a[0]:.1f},{a[1]:.1f} Q{b[0]:.1f},{b[1]-40:.1f} {b[0]:.1f},{b[1]:.1f} T{c2[0]:.1f},{c2[1]:.1f}" stroke="#ffffff" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round" fill="none"/>')
    return ground(g) + hl + sc.render(), n


def write(name, w, h, body, vb):
    with open(os.path.join(OUT, name), "w") as f:
        f.write(svg(w, h, body, vb))


if __name__ == "__main__":
    body, _ = scene_forest()
    # udsnit: kamera over borgen og floden
    write("scene-skov.svg", 1194, 834, body, "-470 30 1040 726")
    write("scene-byg.svg", 1194, 834, scene_build(), "-440 120 955 667")
    eb, en = scene_editor()
    write("scene-editor.svg", 900, 600, eb, f"{-en*32-20} -110 {en*64+40} {en*32+150}")
    for k in ["skov", "flod", "vulkan", "sne", "jungle", "oe"]:
        b, n = mini_map(k)
        write(f"bane-{k}.svg", 420, 260, b, f"{-n*32-12} -95 {n*64+24} {n*32+125}")
