import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from art import *
from scenes import ground, tile_c

OUT = sys.argv[1]


def write(name, w, h, body, vb):
    with open(os.path.join(OUT, name), "w") as f:
        f.write(svg(w, h, body, vb))


# figurer: tegnes ved (0,0) i 2x skala
units = {
    "arbejder": lambda: u_worker(0, 0, 1, carry="wood"),
    "ridder": lambda: u_knight(0, 0, 1),
    "bueskytte": lambda: u_archer(0, 0, 1),
    "troldmand": lambda: u_wizard(0, 0, 1),
    "trex": lambda: u_trex(0, 0, 1),
    "triceratops": lambda: u_tricera(0, 0, 1),
    "flyveoegle": lambda: u_ptero(0, 0, 1),
    "enhjoerning": lambda: u_unicorn(0, 0, 1),
    "pindsvin": lambda: u_hedgehog(0, 0, 1.3),
    "pingvin": lambda: u_penguin(0, 0, 1.3),
    "kat": lambda: u_cat(0, 0, 1.3),
    "kanin": lambda: u_bunny(0, 0, 1.2),
    "aesel": lambda: u_donkey(0, 0, 1.1),
    "trold": lambda: u_troll(0, 0, 1, flip=True),
    "kaempetrold": lambda: u_troll(0, 0, 1.35, flip=True, boss=True),
    "fjenderidder": lambda: u_knight(0, 0, 1, team="red", flip=True),
}
for k, f in units.items():
    write(f"fig-{k}.svg", 240, 240, f(), "-62 -108 124 128")

buildings = {
    "borg": (3, lambda: b_castle(0, 0)),
    "hus": (1, lambda: b_house(0, 0)),
    "moelle": (2, lambda: b_mill(0, 0)),
    "taarn": (1, lambda: b_tower(0, 0)),
    "mur": (2, lambda: b_wall(0, 0, "x") + b_wall(1, 0, "x", gate=True)),
    "kaserne": (2, lambda: b_barracks(0, 0)),
    "troldmandstaarn": (1, lambda: b_wizard(0, 0)),
    "kattecafe": (2, lambda: b_catcafe(0, 0)),
    "dinorede": (2, lambda: b_nest(0, 0)),
    "markedsplads": (2, lambda: b_market(0, 0)),
    "bistade": (1, lambda: b_hive(0, 0)),
    "dyrehospital": (2, lambda: b_hospital(0, 0)),
    "udkigstaarn": (1, lambda: b_lookout(0, 0)),
    "trampolin": (1, lambda: b_trampoline(0, 0)),
    "fjendeport": (2, lambda: b_enemy_gate(0, 0)),
}
for k, (n, f) in buildings.items():
    pad = 18
    tiles = "".join(polyn([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], C["grass"] if (i + j) % 2 == 0 else C["grass2"]) for i in range(n) for j in range(n))
    base = poly([P(0, 0), P(n, 0), P(n, n), P(0, n)], "none", 2)
    edge = poly([P(0, n), P(n, n), P(n, n, -0.25), P(0, n, -0.25)], "#9b6a3c", 2) + poly([P(n, 0), P(n, n), P(n, n, -0.25), P(n, 0, -0.25)], "#7a4f2a", 2)
    top = {1: 150, 2: 150, 3: 150}[n]
    w = n * 64 + 2 * pad
    vb = f"{-n*32-pad} {-top} {w} {n*32+top+20}"
    hgt = n * 32 + top + 20
    write(f"byg-{k}.svg", w * 2, hgt * 2, edge + tiles + base + f(), vb)

# ------------------------------------------------------------------ ikoner (64x64, kontur)
I = {}
I["trae"] = f'<g transform="translate(32,36)">' + "".join(
    f'<rect x="{dx-17}" y="{dy-7}" width="34" height="14" rx="7" fill="{C["wood"]}" stroke="{INK}" stroke-width="3"/><circle cx="{dx+12}" cy="{dy}" r="6" fill="#e8c08a" stroke="{INK}" stroke-width="2.5"/><circle cx="{dx+12}" cy="{dy}" r="2" fill="{C["woodM"]}"/>'
    for dx, dy in [(-8, 8), (10, 8), (1, -6)]) + "</g>"
I["guld"] = ("".join(f'<ellipse cx="{x}" cy="{y}" rx="15" ry="6" fill="{C["goldD"]}" stroke="{INK}" stroke-width="3"/><rect x="{x-15}" y="{y-6}" width="30" height="6" fill="{C["goldD"]}"/><path d="M{x-15},{y} v-6 M{x+15},{y} v-6" stroke="{INK}" stroke-width="3"/><ellipse cx="{x}" cy="{y-6}" rx="15" ry="6" fill="{C["gold"]}" stroke="{INK}" stroke-width="3"/>' for x, y in [(22, 54), (22, 46), (22, 38), (42, 54), (42, 46)])
             + f'<path d="M30,26 L38,12 L50,16 L54,28 L44,34 Z" fill="{C["gold"]}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><path d="M50,4 l1.5,-3 l1.5,3 l3,1.5 l-3,1.5 l-1.5,3 l-1.5,-3 l-3,-1.5 Z" fill="#fff"/>')
I["stjerne"] = star(32, 34, 26, C["gold"], 3.5)
I["stjerne-tom"] = star(32, 34, 26, "#e6e9ef", 3.5)
I["hjem"] = (f'<path d="M10,32 L32,12 L54,32" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
             f'<path d="M16,30 L16,54 L48,54 L48,30 L32,16 Z" fill="{C["plaster"]}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
             f'<path d="M8,34 L32,10 L56,34 L50,38 L32,20 L14,38 Z" fill="{C["roof"]}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
             f'<rect x="27" y="38" width="10" height="16" rx="3" fill="{C["woodM"]}" stroke="{INK}" stroke-width="2.5"/>')
I["lyd"] = (f'<path d="M10,26 L20,26 L32,14 L32,50 L20,38 L10,38 Z" fill="#fff" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>'
            f'<path d="M40,22 q8,10 0,20 M46,14 q14,18 0,36" fill="none" stroke="{INK}" stroke-width="3.5" stroke-linecap="round"/>')
I["pause"] = f'<rect x="16" y="12" width="11" height="40" rx="4" fill="#fff" stroke="{INK}" stroke-width="3.5"/><rect x="37" y="12" width="11" height="40" rx="4" fill="#fff" stroke="{INK}" stroke-width="3.5"/>'
I["play"] = f'<path d="M20,10 L52,32 L20,54 Z" fill="#fff" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>'
I["hurtig"] = (f'<g transform="translate(34,54) scale(0.9)"><ellipse cx="0" cy="-12" rx="18" ry="12" fill="#e8dcc8" stroke="{INK}" stroke-width="3"/>'
               f'<circle cx="16" cy="-24" r="9" fill="#e8dcc8" stroke="{INK}" stroke-width="3"/><ellipse cx="14" cy="-42" rx="4" ry="12" fill="#e8dcc8" stroke="{INK}" stroke-width="2.5" transform="rotate(-20 14 -42)"/>'
               f'<ellipse cx="22" cy="-41" rx="4" ry="11" fill="#e8dcc8" stroke="{INK}" stroke-width="2.5" transform="rotate(15 22 -41)"/><circle cx="19" cy="-25" r="2" fill="{INK}"/><circle cx="-18" cy="-14" r="5" fill="#fff" stroke="{INK}" stroke-width="2.5"/>'
               f'<path d="M-30,-22 h-8 M-28,-14 h-12 M-30,-6 h-8" stroke="{INK}" stroke-width="3" stroke-linecap="round"/></g>')
I["langsom"] = (f'<g transform="translate(32,50)"><path d="M-24,0 Q-26,-6 -18,-6 L20,-6 Q28,-6 26,0 Z" fill="#b5e08a" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
                f'<circle cx="-2" cy="-20" r="16" fill="#ffb35c" stroke="{INK}" stroke-width="3"/><path d="M-2,-20 m-8,0 a8,8 0 1 1 8,8 a4,4 0 1 1 -4,-4" fill="none" stroke="{INK}" stroke-width="2.5"/>'
                f'<path d="M18,-6 L22,-24 M24,-6 L28,-22" stroke="{INK}" stroke-width="2.5"/><circle cx="22" cy="-26" r="3" fill="{INK}"/><circle cx="28" cy="-24" r="3" fill="{INK}"/></g>')
helmet = lambda x, y, s: (f'<g transform="translate({x},{y}) scale({s})"><path d="M-13,6 Q-13,-16 0,-16 Q13,-16 13,6 Z" fill="#d7dce5" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
                          f'<rect x="-9" y="-6" width="18" height="6" rx="2" fill="{INK}"/><path d="M0,-16 q4,-10 12,-8 q-3,5 -8,10 Z" fill="{C["blue"]}" stroke="{INK}" stroke-width="2.2"/></g>')
I["alle"] = helmet(16, 40, 0.85) + helmet(48, 40, 0.85) + helmet(32, 30, 1.0)
I["skrald"] = (f'<path d="M16,20 L48,20 L44,56 L20,56 Z" fill="#c7cdd8" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><path d="M26,28 L27,48 M32,28 V48 M38,28 L37,48" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>'
               f'<rect x="10" y="12" width="44" height="8" rx="3" fill="#dfe3ea" stroke="{INK}" stroke-width="3"/><rect x="26" y="6" width="12" height="6" rx="2" fill="#dfe3ea" stroke="{INK}" stroke-width="2.5"/>')
I["op"] = f'<path d="M32,8 L56,34 L42,34 L42,56 L22,56 L22,34 L8,34 Z" fill="#57d163" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>'
I["tilbage"] = f'<path d="M8,32 L32,8 L32,22 L56,22 L56,42 L32,42 L32,56 Z" fill="{C["blue"]}" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>'
I["gem"] = (f'<path d="M16,46 Q4,46 6,34 Q8,24 18,26 Q20,12 34,12 Q48,12 50,26 Q60,26 60,36 Q60,46 48,46 Z" fill="#fff" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>'
            f'<path d="M32,52 L32,28 M22,36 L32,26 L42,36" fill="none" stroke="{C["blue"]}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')
I["laas"] = (f'<path d="M20,28 V20 Q20,8 32,8 Q44,8 44,20 V28" fill="none" stroke="{INK}" stroke-width="5"/>'
             f'<rect x="12" y="28" width="40" height="28" rx="6" fill="{C["gold"]}" stroke="{INK}" stroke-width="3.5"/><circle cx="32" cy="40" r="4" fill="{INK}"/><rect x="30" y="40" width="4" height="9" fill="{INK}"/>')
I["noegle"] = (f'<circle cx="20" cy="32" r="12" fill="{C["gold"]}" stroke="{INK}" stroke-width="3.5"/><circle cx="20" cy="32" r="4" fill="#fff" stroke="{INK}" stroke-width="2.5"/>'
               f'<path d="M32,30 H56 V38 M48,30 V40" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')
I["pensel"] = (f'<path d="M44,8 L56,20 L30,46 L18,34 Z" fill="{C["wood"]}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
               f'<path d="M18,34 L30,46 Q24,58 8,58 Q8,42 18,34 Z" fill="{C["grass"]}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><path d="M22,38 L26,42" stroke="#c7cdd8" stroke-width="6"/>')
I["viskelaeder"] = (f'<path d="M8,40 L30,18 L54,42 L36,58 L22,58 Z" fill="{C["pink"]}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
                    f'<path d="M20,28 L44,52" stroke="{INK}" stroke-width="3"/><path d="M8,40 L20,28 L44,52 L36,58 L22,58 Z" fill="#fff" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>')
I["vaelt"] = (f'<g transform="translate(6,8)">' + f'<rect x="4" y="22" width="40" height="28" fill="{C["stone"]}" stroke="{INK}" stroke-width="3"/>'
              f'<path d="M4,22 v-8 h8 v8 M18,22 v-8 h8 v8 M32,22 v-8 h8 v8" fill="{C["stone"]}" stroke="{INK}" stroke-width="3"/>'
              f'<rect x="18" y="34" width="12" height="16" rx="5" fill="{C["woodD"]}" stroke="{INK}" stroke-width="2.5"/>' + flag(24, 14, C["red"], 14) +
              f'<path d="M40,30 l6,-4 M44,40 l8,0 M40,48 l6,5" stroke="{INK}" stroke-width="3" stroke-linecap="round"/></g>')
I["holdstand"] = (f'<path d="M32,6 L54,14 L54,30 Q54,48 32,58 Q10,48 10,30 L10,14 Z" fill="{C["blue"]}" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>' + star(32, 32, 12, C["gold"], 2.5))
I["sandkasse"] = (f'<path d="M14,26 L50,26 L46,56 L18,56 Z" fill="{C["red"]}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><path d="M14,26 Q32,10 50,26" fill="none" stroke="{INK}" stroke-width="3"/>'
                  f'<path d="M16,26 Q32,18 48,26 Z" fill="{C["sand"]}" stroke="{INK}" stroke-width="2.5"/>' + f'<path d="M52,6 L44,30" stroke="{C["woodM"]}" stroke-width="5" stroke-linecap="round"/><path d="M40,26 L50,30 L44,40 Z" fill="{C["blue"]}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>')
I["album"] = (f'<rect x="10" y="8" width="44" height="50" rx="5" fill="{C["purple"]}" stroke="{INK}" stroke-width="3.5"/><rect x="10" y="8" width="10" height="50" rx="4" fill="{C["purpleD"]}" stroke="{INK}" stroke-width="3"/>'
              f'<circle cx="37" cy="32" r="12" fill="#fff" stroke="{INK}" stroke-width="2.5"/>' + paw(37, 33, 0.65))
I["prov"] = f'<path d="M20,10 L52,32 L20,54 Z" fill="#fff" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>'
I["ok"] = f'<path d="M10,34 L26,50 L54,16" fill="none" stroke="{INK}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="M10,34 L26,50 L54,16" fill="none" stroke="#57d163" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'
I["nej"] = f'<path d="M14,14 L50,50 M50,14 L14,50" fill="none" stroke="{INK}" stroke-width="12" stroke-linecap="round"/><path d="M14,14 L50,50 M50,14 L14,50" fill="none" stroke="#ff5a4d" stroke-width="6" stroke-linecap="round"/>'
I["byg"] = (f'<g transform="rotate(-35 32 32)"><rect x="29" y="22" width="7" height="38" rx="3" fill="{C["wood"]}" stroke="{INK}" stroke-width="3"/>'
            f'<rect x="14" y="8" width="36" height="16" rx="4" fill="#c7cdd8" stroke="{INK}" stroke-width="3"/></g>')
I["ansigt1"] = f'<circle cx="32" cy="32" r="26" fill="#9be07a" stroke="{INK}" stroke-width="3.5"/><circle cx="23" cy="27" r="4" fill="{INK}"/><circle cx="41" cy="27" r="4" fill="{INK}"/><path d="M20,38 Q32,50 44,38" fill="none" stroke="{INK}" stroke-width="3.5" stroke-linecap="round"/>'
I["kamera"] = (f'<circle cx="32" cy="32" r="22" fill="#fff" stroke="{INK}" stroke-width="3.5"/><path d="M32,14 V50 M14,32 H50" stroke="{INK}" stroke-width="3"/>'
               f'<path d="M32,6 l-6,8 h12 Z M32,58 l-6,-8 h12 Z M6,32 l8,-6 v12 Z M58,32 l-8,-6 v12 Z" fill="{INK}"/>')

for k, body in I.items():
    write(f"ico-{k}.svg", 128, 128, body, "0 0 64 64")

# terræn-knapper til editoren: et lille stykke landskab
TT = {
    "graes": ("g", None), "skov": ("f", "tree"), "vand": ("w", None), "vadested": ("s", None),
    "bjerg": ("r", "rock"), "lava": ("l", None), "guld": ("g", "gold"), "sne": ("n", "pine"),
}
for k, (t, obj) in TT.items():
    g = [[t] * 2 for _ in range(2)]
    body = ground(g, grid_lines=False)
    cx, cy = P(1, 1)
    if obj == "tree":
        body += tree_pine(cx - 18, cy + 2, 0.75) + tree_round(cx + 12, cy + 10, 0.8)
    if obj == "pine":
        body += tree_pine(cx, cy + 8, 0.9)
    if obj == "gold":
        body += gold_rocks(cx, cy + 8, 1.0)
    if obj == "rock":
        body += (f'<path d="M{cx-34},{cy+10} L{cx-12},{cy-38} L{cx+4},{cy-18} L{cx+14},{cy-30} L{cx+36},{cy+10} Z" fill="#a39d92" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
                 f'<path d="M{cx-12},{cy-38} L{cx-20},{cy-20} L{cx-6},{cy-24} Z M{cx+14},{cy-30} L{cx+8},{cy-18} L{cx+20},{cy-20} Z" fill="#fff" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>')
    write(f"terr-{k}.svg", 160, 128, body, "-70 -50 140 112")

# størrelser
for k, n in [("lille", 4), ("mellem", 6), ("stor", 8)]:
    g = [["g"] * n for _ in range(n)]
    s = 8 / n
    write(f"str-{k}.svg", 160, 112, f'<g transform="scale({ {4:0.32,6:0.43,8:0.55}[n] })">' + ground(g, grid_lines=True) + "</g>", f"{-140} -16 280 196")
print("ok")
