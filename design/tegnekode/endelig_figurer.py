"""
Figurerne i endelig stil (fase 6): ridder, fjenderidder, bueskytte og trold.
Kaldes fra endelig.py. Anker (0, 0) midt mellem fødderne, tegnet vendt mod højre.
Hver figur har staa, gaa-0..3 (gang) og slaa-0..1 (slag eller skud).
"""
from art import C, INK, eyes, star
from endelig import f1, path, arm, ben

# gangens fire trin: hop, løft af venstre og højre fod, armenes sving
GANG = [(0, 0, 0, 18), (-1.6, 0, 3, 0), (0, 0, 0, -18), (-1.6, 3, 0, 0)]


def gang(g):
    if g is None:
        return 0.0, 0.0, 0.0, 0
    return GANG[g]


METAL, METAL_M, METAL_D = "#d7dce5", "#b9c0cc", "#9aa3b2"


def skjold(x, y, farve, kant=C["gold"], moerk=False):
    o = f'<g transform="translate({f1(x)},{f1(y)})">'
    o += path("M-9,-12 L9,-12 L9,0 Q9,9 0,13 Q-9,9 -9,0 Z", farve, INK, 2.4)
    o += path("M-6,-9 L6,-9 L6,0 Q6,6 0,9", "none", "#ffffff", 1.6, 'opacity="0.35"')
    if moerk:
        o += path("M-5,-4 l5,-5 l5,5 l-5,9 Z", "#3a2a30", INK, 1.4)
    else:
        o += star(0, -1, 5.5, kant, 1.4)
    return o + "</g>"


SVAERD = (
    f'<rect x="-2.4" y="-30" width="4.8" height="26" rx="1.2" fill="#eef2f7" stroke="{INK}" stroke-width="1.8"/>'
    f'<path d="M0,-28 v20" stroke="#c4ccd8" stroke-width="1.2"/>'
    f'<rect x="-6.5" y="-5" width="13" height="4" rx="2" fill="{C["gold"]}" stroke="{INK}" stroke-width="1.5"/>'
    f'<rect x="-1.6" y="-1.5" width="3.2" height="6" fill="{C["woodD"]}" stroke="{INK}" stroke-width="1"/>'
)

KOELLE = (
    f'<path d="M-3,6 L-5,-26 Q0,-38 7,-27 L4,6 Z" fill="{C["woodM"]}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
    f'<path d="M-1,-30 q3,-2 5,1" stroke="#b97a42" stroke-width="2" fill="none" stroke-linecap="round"/>'
    f'<circle cx="-2" cy="-20" r="1.7" fill="{INK}"/><circle cx="3" cy="-14" r="1.7" fill="{INK}"/><circle cx="-1" cy="-8" r="1.5" fill="{INK}"/>'
)


def fart_streger(x, y):
    return path(f"M{x},{y} q7,4 9,11 M{x - 2},{y + 8} q5,2 7,7", "none", "#ffffff", 2.4)


# ------------------------------------------------------------------ ridderen (og fjendens ridder)

def u_ridder(team="blue", g=None, slag=None, fjende=False):
    t, tD = C[team], C[team + "D"]
    bob, lv, hv, sv = gang(g)
    if slag is not None:
        bob = [-1, 1][slag]
    metal, metalM = (METAL, METAL_M) if not fjende else ("#a9a2b4", "#8a8296")
    o = '<ellipse cx="0" cy="1" rx="15" ry="5.6" fill="#000" opacity="0.22"/>'
    o += ben(-4.5, lv, metalM, "#5b5148") + ben(4.5, hv, metalM, "#5b5148")
    o += f'<g transform="translate(0,{bob})">'
    # skjoldarmen bagved
    o += arm(-10, -29, 14 + sv * 0.5, metalM, haand=metalM)
    o += skjold(-15, -20 + (2 if slag == 1 else 0), t if not fjende else C["red"], moerk=fjende)
    # kroppen: brynje og våbenkjortel i holdets farve
    o += path("M-13,-10 L-11,-31 Q0,-35 11,-31 L13,-10 Q0,-7 -13,-10 Z", metal)
    o += path("M-10,-28 L10,-28 L11,-11 Q0,-8 -11,-11 Z", t)
    o += path("M11,-11 L10,-28 L6,-28 L7,-10 Q9,-10 11,-11 Z", tD, None)
    o += path("M-10,-28 L10,-28 L11,-11 Q0,-8 -11,-11 Z", "none")
    o += f'<rect x="-12" y="-17" width="24" height="4" fill="{C["woodD"]}" stroke="{INK}" stroke-width="1.4"/>'
    o += f'<rect x="-2.4" y="-17.6" width="4.8" height="5.2" rx="1" fill="{C["gold"]}" stroke="{INK}" stroke-width="1.3"/>'
    if not fjende:
        o += star(0, -22, 4, C["gold"], 1.2)
    # hjelmen med visir og fjerbusk
    o += path("M-13,-38 Q-13,-59 0,-59 Q13,-59 13,-38 L13,-33 L-13,-33 Z", metal)
    o += path("M6,-57 Q13,-53 13,-38 L13,-33 L8,-33 Z", metalM, None)
    o += path("M-13,-38 Q-13,-59 0,-59 Q13,-59 13,-38 L13,-33 L-13,-33 Z", "none")
    o += f'<rect x="-9" y="-48" width="20" height="9" rx="3" fill="{C["skin"]}" stroke="{INK}" stroke-width="1.8"/>'
    if fjende:
        # sure øjenbryn og horn
        o += eyes(2, -43.5, 3.1, 4.2, 1.2)
        o += path("M-4,-49 l5,2.4 M8,-49 l-5,2.4", "none", INK, 2.2)
        o += path("M-12,-50 q-10,-6 -9,-16 q4,7 11,9 Z", "#f3e6c8", INK, 2)
        o += path("M12,-50 q10,-6 9,-16 q-4,7 -11,9 Z", "#f3e6c8", INK, 2)
    else:
        o += eyes(2, -43.5, 3.1, 4.2, 1.2)
        o += path("M0,-59 q4,-13 15,-11 q-3,7 -11,13 Z", t, INK, 2)
        o += path("M3,-62 q4,-5 9,-6", "none", "#ffffff", 1.6, 'opacity="0.5"')
    o += path("M-11,-39 h24", "none", metalM, 1.6)
    # sværdarmen
    if slag is not None:
        a, tv = [(-160, 170), (-55, 120)][slag]
        o += arm(10, -29, a, metalM, haand=metalM, vaerktoej=SVAERD, t=tv)
        if slag == 1:
            o += fart_streger(30, -30)
    else:
        o += arm(10, -29, -14 - sv, metalM, haand=metalM, vaerktoej=SVAERD, t=60 + sv)
    return o + "</g>"


# ------------------------------------------------------------------ bueskytten

def bue(spaendt):
    """Buen, holdt lodret i hånden (0, 0). Streng og pil, når den er spændt."""
    o = path("M0,-24 Q12,0 0,24", "none", INK, 5.4)
    o += path("M0,-24 Q12,0 0,24", "none", C["woodM"], 3)
    if spaendt:
        o += path("M0,-24 L-14,0 L0,24", "none", INK, 1.2)
        o += path("M-14,0 L14,0", "none", C["woodD"], 2.2)
        o += path("M14,0 l-5,-3 l0,6 Z", "#cfd6e0", INK, 1.2)
        o += path("M-14,0 l-4,-3 M-14,0 l-4,3", "none", C["red"], 2)
    else:
        o += path("M0,-24 L0,24", "none", INK, 1.2)
    return o


def u_bueskytte(team="blue", g=None, slag=None):
    t, tD = C[team], C[team + "D"]
    bob, lv, hv, sv = gang(g)
    kjortel, kjortelD = "#7fb24a", "#5f9134"
    o = '<ellipse cx="0" cy="1" rx="14" ry="5.3" fill="#000" opacity="0.22"/>'
    o += ben(-4.5, lv, "#6b8f3a", "#5a3418") + ben(4.5, hv, "#6b8f3a", "#5a3418")
    o += f'<g transform="translate(0,{bob})">'
    # koggeret på ryggen med røde fjer
    o += '<g transform="translate(-11,-30) rotate(-20)">'
    o += f'<rect x="-4" y="-10" width="8" height="22" rx="2.5" fill="{C["woodM"]}" stroke="{INK}" stroke-width="1.8"/>'
    o += path("M-2,-10 l-1,-6 M2,-10 l1,-7", "none", C["red"], 3)
    o += "</g>"
    # den bagerste arm
    if slag == 0:
        o += arm(-8, -29, -80, kjortelD)  # trækker strengen
    else:
        o += arm(-10, -29, 12 + sv, kjortelD)
    # kroppen
    o += path("M-12,-10 L-10,-30 Q0,-34 10,-30 L12,-10 Q0,-7 -12,-10 Z", kjortel)
    o += path("M12,-10 L10,-30 Q6,-32 3,-33 L5,-9 Q9,-9 12,-10 Z", kjortelD, None)
    o += path("M-12,-10 L-10,-30 Q0,-34 10,-30 L12,-10 Q0,-7 -12,-10 Z", "none")
    o += path("M-10,-29 L10,-14", "none", C["woodD"], 3)
    o += f'<rect x="-12" y="-17" width="24" height="4" fill="{C["woodD"]}" stroke="{INK}" stroke-width="1.4"/>'
    # hovedet med hætte i holdets farve
    o += f'<circle cx="0" cy="-42" r="11.5" fill="{C["skin"]}" stroke="{INK}" stroke-width="2.4"/>'
    o += eyes(2, -41.5, 3.6, 4.3, 1.2)
    o += f'<path d="M-1,-35 q3,2.2 6,0" stroke="{INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
    o += f'<circle cx="-7" cy="-37" r="2.2" fill="#ff9a8a" opacity="0.7"/>'
    o += path("M-14,-39 Q-15,-61 0,-62 Q14,-61 14,-41 Q10,-53 0,-53 Q-10,-53 -14,-39 Z", t)
    o += path("M-14,-39 Q-18,-30 -12,-26 L-10,-31 Z", tD)
    o += path("M-6,-58 Q0,-61 6,-59", "none", "#ffffff", 2, 'opacity="0.45"')
    o += path("M0,-62 q-8,-2 -14,4", "none", INK, 2)
    # den forreste arm med buen
    if slag == 0:
        o += '<g transform="translate(20,-31)">' + bue(True) + "</g>"
        o += arm(10, -29, -95, kjortel)
    elif slag == 1:
        o += '<g transform="translate(20,-31)">' + bue(False) + "</g>"
        o += arm(10, -29, -95, kjortel)
        o += path("M34,-34 h8 M34,-28 h6", "none", "#ffffff", 2.4)
    else:
        o += f'<g transform="translate({f1(18 - sv * 0.15)},-27) scale(0.8)">' + bue(False) + "</g>"
        o += arm(10, -29, -62 - sv * 0.4, kjortel)
    return o + "</g>"


# ------------------------------------------------------------------ trolden

def u_trold(g=None, slag=None):
    hud, hudD = "#8fae6a", "#6d8c4c"
    bob, lv, hv, sv = gang(g)
    if slag is not None:
        bob = [-1.5, 1.5][slag]
    o = '<ellipse cx="0" cy="1" rx="21" ry="7.5" fill="#000" opacity="0.22"/>'
    # tykke ben med fødder
    for (x, l) in ((-7, lv), (7, hv)):
        o += f'<rect x="{x - 5.5}" y="{-15 - l}" width="11" height="14" rx="4" fill="{hudD}" stroke="{INK}" stroke-width="2.2"/>'
        o += f'<ellipse cx="{x + 2}" cy="{-1.5 - l}" rx="8" ry="3.6" fill="{hudD}" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<g transform="translate(0,{bob})">'
    # den bagerste arm
    o += f'<g transform="translate(-16,-36) rotate({16 + sv * 0.6})"><rect x="-5" y="-3" width="10" height="24" rx="5" fill="{hudD}" stroke="{INK}" stroke-width="2.2"/><circle cx="0" cy="22" r="5.5" fill="{hudD}" stroke="{INK}" stroke-width="2"/></g>'
    # stor mave og lændeklæde
    o += path("M-21,-12 Q-27,-46 0,-50 Q27,-46 21,-12 Q0,-6 -21,-12 Z", hud)
    o += path("M8,-48 Q26,-42 21,-12 Q14,-9 8,-9 Q16,-30 8,-48 Z", hudD, None)
    o += path("M-21,-12 Q-27,-46 0,-50 Q27,-46 21,-12 Q0,-6 -21,-12 Z", "none")
    o += path("M-8,-30 q8,6 16,0", "none", hudD, 2)
    o += path("M-21,-20 L21,-20 L19,-8 L10,-4 L6,-9 L-2,-4 L-6,-9 L-14,-4 L-19,-8 Z", "#a0683a")
    o += f'<rect x="-21" y="-23" width="42" height="5" rx="2" fill="{C["woodD"]}" stroke="{INK}" stroke-width="1.6"/>'
    # hovedet: store ører, næse og to små tænder
    o += f'<circle cx="2" cy="-57" r="14" fill="{hud}" stroke="{INK}" stroke-width="2.5"/>'
    o += path("M-11,-61 l-10,-7 l5,12 Z", hud, INK, 2)
    o += path("M15,-61 l9,-8 l-3,13 Z", hud, INK, 2)
    o += path("M-5,-66 l7,3 M13,-66 l-7,3", "none", INK, 2.8)
    o += eyes(4, -59, 3.4, 4.6, 0.8)
    o += f'<ellipse cx="7" cy="-52" rx="5.5" ry="3.6" fill="{hudD}" stroke="{INK}" stroke-width="1.5"/>'
    o += path("M-1,-46 q6,3 12,0", "none", INK, 1.8)
    o += '<path d="M0,-46 l1.5,-3 l1.5,3 Z M7,-46 l1.5,-3 l1.5,3 Z" fill="#ffffff"/>'
    o += path("M-6,-69 q4,-6 9,-2 q4,-5 8,1", "none", "#5a6e3e", 2.4)
    # armen med køllen
    a, tv = (-20 - sv * 0.6, 50 + sv * 0.6) if slag is None else [(-165, 175), (-45, 110)][slag]
    o += f'<g transform="translate(15,-36) rotate({a})"><rect x="-5" y="-3" width="10" height="22" rx="5" fill="{hud}" stroke="{INK}" stroke-width="2.2"/>'
    o += f'<g transform="translate(0,20) rotate({tv})">{KOELLE}</g>'
    o += f'<circle cx="0" cy="20" r="6" fill="{hud}" stroke="{INK}" stroke-width="2"/></g>'
    if slag == 1:
        o += fart_streger(40, -30)
    return o + "</g>"


def tegn(skriv):
    vbf = (-48, -82, 100, 88)
    for navn, f in [
        ("ridder", lambda **k: u_ridder("blue", **k)),
        ("fjenderidder", lambda **k: u_ridder("red", fjende=True, **k)),
        ("bueskytte", lambda **k: u_bueskytte("blue", **k)),
    ]:
        m = "figurer/" + navn
        skriv(m, "staa", f(), vbf)
        for i in range(4):
            skriv(m, f"gaa-{i}", f(g=i), vbf)
        for i in range(2):
            skriv(m, f"slaa-{i}", f(slag=i), vbf)
    vbt = (-58, -96, 124, 104)
    m = "figurer/trold"
    skriv(m, "staa", u_trold(), vbt)
    for i in range(4):
        skriv(m, f"gaa-{i}", u_trold(g=i), vbt)
    for i in range(2):
        skriv(m, f"slaa-{i}", u_trold(slag=i), vbt)
