"""
Midlertidig grafik til fase 4 (touch-menu og byggeri), tegnet med designudkastets tegnekode.
Den endelige grafik tegnes af endelig.py (fase 5 og 6) og ligger i indholdets mapper. Menuens knapper bruger
stadig disse tegninger. Når alt har sin endelige tegning, flyttes knapperne over, og så slettes dette script
og mappen client/public/midlertidig.

    python3 design/tegnekode/midlertidig.py client/public/midlertidig

Bygninger tegnes med ankeret (0, 0) i det øverste hjørne af bygningens første tern (som P(0, 0)).
Figurer tegnes med ankeret (0, 0) ved fødderne. Ikonerne er designets ikoner (64 x 64).
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from art import *  # noqa: F401,F403

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)


def write(name, w, h, body, vb):
    with open(os.path.join(OUT, name + ".svg"), "w") as f:
        f.write(svg(w, h, body, vb))


# ---------- figurer (anker ved fødderne)
units = {
    "arbejder": lambda: u_worker(0, 0, 1, carry="axe"),
    "arbejder-trae": lambda: u_worker(0, 0, 1, carry="wood"),
    "arbejder-guld": lambda: u_worker(0, 0, 1, carry="gold"),
    "ridder": lambda: u_knight(0, 0, 1),
    "bueskytte": lambda: u_archer(0, 0, 1),
    "fjenderidder": lambda: u_knight(0, 0, 1, team="red", flip=True),
    "trold": lambda: u_troll(0, 0, 1, flip=True),
}
for k, f in units.items():
    write("fig-" + k, 124, 128, f(), "-62 -108 124 128")


# ---------- bygninger (anker i det øverste hjørne af første tern)
def voldgrav():
    o = poly([P(0, 0), P(1, 0), P(1, 1), P(0, 1)], "#9b6a3c", 2.5)
    o += poly([P(0.15, 0.15), P(0.85, 0.15), P(0.85, 0.85), P(0.15, 0.85)], "#3fa3d9", 2)
    a, b = P(0.35, 0.45), P(0.6, 0.5)
    o += f'<path d="M{a[0]:.1f},{a[1]:.1f} q4,-3 8,0 t8,0" fill="none" stroke="#bfe8ff" stroke-width="2" stroke-linecap="round"/>'
    o += f'<path d="M{b[0]:.1f},{b[1]:.1f} q4,-3 8,0" fill="none" stroke="#bfe8ff" stroke-width="2" stroke-linecap="round"/>'
    return o


buildings = {
    # navn: (tern i spillet, tern i tegningen, tegning)
    "borg": (2, 3, lambda: b_castle(0, 0)),
    "fjendeborg": (2, 3, lambda: b_castle(0, 0, team="red")),
    "hus": (1, 1, lambda: b_house(0, 0)),
    "moelle": (2, 2, lambda: b_mill(0, 0)),
    "taarn": (1, 1, lambda: b_tower(0, 0)),
    "taarn-fjende": (1, 1, lambda: b_tower(0, 0, team="red")),
    "kaserne": (2, 2, lambda: b_barracks(0, 0)),
    "fjendeport": (2, 2, lambda: b_enemy_gate(0, 0)),
    "mur-x": (1, 1, lambda: b_wall(0, 0, "x")),
    "mur-y": (1, 1, lambda: b_wall(0, 0, "y")),
    "voldgrav": (1, 1, voldgrav),
}
for k, (n, tegnet, f) in buildings.items():
    pad, top = 18, 150
    s = n / tegnet
    w = n * 64 + 2 * pad
    body = f'<g transform="scale({s:.4f})">{f()}</g>' if s != 1 else f()
    write("byg-" + k, w, n * 32 + top + 20, body, f"{-n*32-pad} {-top} {w} {n*32+top+20}")

# ---------- ikoner: designets egne, uden indlejrede metadata
ART = os.path.join(os.path.dirname(__file__), "..", "udkast", "art")
for navn in ["trae", "guld", "alle", "pause", "play", "hurtig", "langsom", "skrald", "tilbage", "byg", "ok", "nej",
             "stjerne", "stjerne-tom", "hjem", "vaelt", "holdstand", "sandkasse", "ansigt1"]:
    s = open(os.path.join(ART, f"ico-{navn}.svg"), encoding="utf-8").read()
    s = re.sub(r"<metadata>.*?</metadata>", "", s, flags=re.S)
    s = s.replace(' xmlns:c2pa="http://c2pa.org/manifest"', "")
    with open(os.path.join(OUT, f"ico-{navn}.svg"), "w", encoding="utf-8") as f:
        f.write(s)
