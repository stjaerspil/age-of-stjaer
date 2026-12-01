"""
Midlertidig grafik, tegnet med designudkastets tegnekode. Den endelige grafik tegnes af endelig.py og ligger i
indholdets mapper. Her laves kun reserven til nyt indhold, der endnu ikke er tegnet (et hus, en kaserne og en ridder
til hvert hold), og menuens ikoner (designets egne) til client/public/ikoner.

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
    "ridder": lambda: u_knight(0, 0, 1),
    "fjenderidder": lambda: u_knight(0, 0, 1, team="red", flip=True),
}
for k, f in units.items():
    write("fig-" + k, 124, 128, f(), "-62 -108 124 128")


# ---------- bygninger (anker i det øverste hjørne af første tern)
buildings = {
    # navn: (tern i spillet, tern i tegningen, tegning)
    "hus": (1, 1, lambda: b_house(0, 0)),
    "kaserne": (2, 2, lambda: b_barracks(0, 0)),
}
for k, (n, tegnet, f) in buildings.items():
    pad, top = 18, 150
    s = n / tegnet
    w = n * 64 + 2 * pad
    body = f'<g transform="scale({s:.4f})">{f()}</g>' if s != 1 else f()
    write("byg-" + k, w, n * 32 + top + 20, body, f"{-n*32-pad} {-top} {w} {n*32+top+20}")

# ---------- ikoner: designets egne, uden indlejrede metadata
ART = os.path.join(os.path.dirname(__file__), "..", "udkast", "art")
IKONER = os.path.join(os.path.dirname(__file__), "..", "..", "client", "public", "ikoner")
for navn in ["trae", "guld", "alle", "pause", "play", "hurtig", "langsom", "skrald", "tilbage", "byg", "ok", "nej",
             "stjerne", "stjerne-tom", "hjem", "vaelt", "holdstand", "sandkasse", "ansigt1", "laas"]:
    s = open(os.path.join(ART, f"ico-{navn}.svg"), encoding="utf-8").read()
    s = re.sub(r"<metadata>.*?</metadata>", "", s, flags=re.S)
    s = s.replace(' xmlns:c2pa="http://c2pa.org/manifest"', "")
    with open(os.path.join(IKONER, f"ico-{navn}.svg"), "w", encoding="utf-8") as f:
        f.write(s)
