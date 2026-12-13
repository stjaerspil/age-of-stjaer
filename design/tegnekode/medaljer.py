"""
Medaljerne på forsiden (13/12-2026): bronze (let), sølv (normal) og guld (svær), og en tom plads til en medalje,
man ikke har vundet endnu. Samme streg og stjerne som designets ikoner (64 x 64, blæk #2b2420).

Skriver ico-medalje-*.svg til client/public/ikoner. Kør: python3 design/tegnekode/medaljer.py
"""
import math
import os

INK = "#2b2420"
IKONER = os.path.join(os.path.dirname(__file__), "..", "..", "client", "public", "ikoner")

# navn: (flade, kant og stjerne, glans)
MEDALJER = {
    "bronze": ("#e0954f", "#9a5a25", "#f4c08e"),
    "solv": ("#dfe4ea", "#7f8b99", "#ffffff"),
    "guld": ("#ffcf33", "#c8901a", "#fff1a8"),
}


def stjerne(cx, cy, r, fill):
    p = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        p.append(f"{cx + rr * math.cos(a):.1f},{cy + rr * math.sin(a):.1f}")
    return f'<polygon points="{" ".join(p)}" fill="{fill}" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>'


def baand():
    # Rødt og blåt bånd, der krydser bag medaljen.
    return (
        f'<polygon points="18,3 30,3 37,26 27,30" fill="#e5484d" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
        f'<polygon points="46,3 34,3 27,26 37,30" fill="#3b82f6" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
    )


def medalje(flade, kant, glans):
    return (
        baand()
        + f'<circle cx="32" cy="41" r="19" fill="{flade}" stroke="{INK}" stroke-width="3.5"/>'
        + f'<circle cx="32" cy="41" r="13.5" fill="none" stroke="{kant}" stroke-width="2.5"/>'
        + f'<path d="M20 34 A14 14 0 0 1 30 26" fill="none" stroke="{glans}" stroke-width="3" stroke-linecap="round"/>'
        + stjerne(32, 41.5, 9, kant)
    )


def tom():
    # En stiplet ring: her kommer medaljen, når man vinder.
    return '<circle cx="32" cy="41" r="18" fill="#ffffff" fill-opacity="0.55" stroke="#9aa7b6" stroke-width="3.5" stroke-dasharray="6 5"/>'


def skriv(navn, krop):
    s = f'<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64">{krop}</svg>'
    with open(os.path.join(IKONER, f"ico-medalje-{navn}.svg"), "w", encoding="utf-8") as f:
        f.write(s)


for navn, farver in MEDALJER.items():
    skriv(navn, medalje(*farver))
skriv("tom", tom())
