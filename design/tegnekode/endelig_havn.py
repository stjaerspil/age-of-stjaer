"""
Havnen og hangarskibet i endelig stil (fase 6s), fra version 1.
Kaldes fra endelig.py. Havnen har anker i det øverste hjørne af første tern (2 x 2): en kaj af sten med planker,
et bådehus, en kran med en kasse, pullerter og et flag. Den skal ligge ved vandet.
Hangarskibet er en figur (anker under skibet, vendt mod højre) med staa, gaa-0..3 og slaa-0..1: et gråt skib med
flyvedæk, et lille tårn og to fly. Når det slår, letter et fly fra stævnen.
Det lille fly tegnes også alene (havn/fly), så spillet kan sende det hen over land mod fjenden.
"""
from art import C, INK, P, box, flag, poly, polyn
from endelig import f1, path
from endelig_bygninger import skygge as byg_skygge

SKIB, SKIB_D, SKIB_L = "#8e9aa8", "#66717f", "#c3ccd6"
DAEK, DAEK_D = "#5d6672", "#474e58"
SKUM = "#ffffff"


# ------------------------------------------------------------------ havnen

def pullert(gx, gy, z):
    x, y = P(gx, gy, z)
    return (f'<rect x="{f1(x - 3.5)}" y="{f1(y - 9)}" width="7" height="9" rx="2" fill="{INK}"/>'
            f'<ellipse cx="{f1(x)}" cy="{f1(y - 9)}" rx="4.5" ry="2.2" fill="#55504a" stroke="{INK}" stroke-width="1.4"/>')


def kran(gx, gy, z):
    """En kran af træ med en arm ud over vandet og en kasse i krogen."""
    fod = P(gx, gy, z)
    top = P(gx, gy, z + 2.1)
    arm = P(gx + 0.85, gy - 0.35, z + 2.1)
    o = f'<line x1="{f1(fod[0])}" y1="{f1(fod[1])}" x2="{f1(top[0])}" y2="{f1(top[1])}" stroke="{INK}" stroke-width="8" stroke-linecap="round"/>'
    o += f'<line x1="{f1(fod[0])}" y1="{f1(fod[1])}" x2="{f1(top[0])}" y2="{f1(top[1])}" stroke="{C["wood"]}" stroke-width="4.5" stroke-linecap="round"/>'
    o += f'<line x1="{f1(top[0])}" y1="{f1(top[1])}" x2="{f1(arm[0])}" y2="{f1(arm[1])}" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>'
    o += f'<line x1="{f1(top[0])}" y1="{f1(top[1])}" x2="{f1(arm[0])}" y2="{f1(arm[1])}" stroke="{C["woodM"]}" stroke-width="3.6" stroke-linecap="round"/>'
    # støttebjælke
    st = P(gx, gy, z + 1.3)
    mid = P(gx + 0.45, gy - 0.18, z + 2.1)
    o += f'<line x1="{f1(st[0])}" y1="{f1(st[1])}" x2="{f1(mid[0])}" y2="{f1(mid[1])}" stroke="{INK}" stroke-width="3"/>'
    # tov og kasse
    ky = arm[1] + 30
    o += f'<line x1="{f1(arm[0])}" y1="{f1(arm[1])}" x2="{f1(arm[0])}" y2="{f1(ky)}" stroke="{INK}" stroke-width="1.6"/>'
    o += f'<rect x="{f1(arm[0] - 8)}" y="{f1(ky)}" width="16" height="13" rx="1.5" fill="{C["wood"]}" stroke="{INK}" stroke-width="2"/>'
    o += path(f"M{f1(arm[0] - 8)},{f1(ky)} l16,13 M{f1(arm[0] + 8)},{f1(ky)} l-16,13", "none", C["woodD"], 1.6)
    return o


def b_havn():
    o = byg_skygge(0.04, 0.04, 2, 2, 0.12)
    # kajen: sten forneden, planker ovenpå
    o += box(0.05, 0.05, 1.9, 1.9, 0, 0.22, C["stone"], C["stoneM"], C["stoneD"], 2.2)
    for i in range(1, 6):
        a, b = P(0.05 + i * 0.317, 0.05, 0.22), P(0.05 + i * 0.317, 1.95, 0.22)
        o += f'<line x1="{f1(a[0])}" y1="{f1(a[1])}" x2="{f1(b[0])}" y2="{f1(b[1])}" stroke="{C["stoneD"]}" stroke-width="1.2"/>'
    o += polyn([P(1.0, 0.1, 0.22), P(1.9, 0.1, 0.22), P(1.9, 1.9, 0.22), P(1.0, 1.9, 0.22)], C["wood"], f'stroke="{INK}" stroke-width="1.8"')
    for i in range(1, 6):
        a, b = P(1.0 + i * 0.15, 0.1, 0.22), P(1.0 + i * 0.15, 1.9, 0.22)
        o += f'<line x1="{f1(a[0])}" y1="{f1(a[1])}" x2="{f1(b[0])}" y2="{f1(b[1])}" stroke="{C["woodM"]}" stroke-width="1.4"/>'
    # bådehuset med en stor port
    o += box(0.2, 0.2, 0.75, 1.0, 0.22, 0.75, C["plaster"], C["plasterM"], C["plaster"], 2.4)
    o += poly([P(0.2, 0.2, 0.97), P(0.95, 0.2, 0.97), P(0.95, 0.7, 1.45), P(0.2, 0.7, 1.45)], C["blueD"], 2.4)
    o += poly([P(0.2, 1.2, 0.97), P(0.95, 1.2, 0.97), P(0.95, 0.7, 1.45), P(0.2, 0.7, 1.45)], C["blue"], 2.4)
    o += poly([P(0.95, 0.2, 0.97), P(0.95, 1.2, 0.97), P(0.95, 0.7, 1.45)], C["plasterM"], 2.4)
    port = [P(0.95, 0.42, 0.22), P(0.95, 0.98, 0.22), P(0.95, 0.98, 0.82), P(0.95, 0.42, 0.82)]
    o += poly(port, C["woodM"], 2)
    a, b = P(0.95, 0.7, 0.22), P(0.95, 0.7, 0.82)
    o += f'<line x1="{f1(a[0])}" y1="{f1(a[1])}" x2="{f1(b[0])}" y2="{f1(b[1])}" stroke="{INK}" stroke-width="1.6"/>'
    # et anker på bådehusets gavl
    a = P(0.55, 1.2, 0.6)
    o += path(f"M{f1(a[0])},{f1(a[1] - 10)} l0,18 M{f1(a[0] - 7)},{f1(a[1] + 2)} q7,10 14,0 M{f1(a[0] - 5)},{f1(a[1] - 6)} l10,0", "none", INK, 2.4)
    # pullerter, tovrulle og kranen
    o += pullert(1.85, 0.4, 0.22) + pullert(1.85, 1.5, 0.22)
    r = P(1.3, 1.6, 0.22)
    o += f'<ellipse cx="{f1(r[0])}" cy="{f1(r[1] - 3)}" rx="9" ry="5" fill="#e8cf8f" stroke="{INK}" stroke-width="1.8"/><ellipse cx="{f1(r[0])}" cy="{f1(r[1] - 3)}" rx="4" ry="2.2" fill="none" stroke="#b89c5a" stroke-width="1.4"/>'
    o += kran(1.45, 0.55, 0.22)
    f = P(0.25, 1.75, 0.22)
    o += flag(round(f[0], 1), round(f[1], 1), C["blue"], 34)
    return o


# ------------------------------------------------------------------ det lille fly

def fly(x=0.0, y=0.0, s=1.0, propel=0):
    """Et lille fly set fra siden, vendt mod højre, midt på (x, y)."""
    o = f'<g transform="translate({f1(x)},{f1(y)}) scale({s})">'
    o += f'<path d="M-15,-2 L-19,-10 L-13,-9 L-9,-3 Z" fill="{C["blueD"]}" stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>'
    o += f'<path d="M-15,-3 Q-4,-8 10,-5 Q15,-3 14,1 Q4,4 -14,1 Z" fill="{C["blue"]}" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>'
    o += f'<path d="M0,-5 Q3,-10 7,-6 Z" fill="#bfe9ff" stroke="{INK}" stroke-width="1.3"/>'
    o += f'<path d="M-6,-1 L6,-1 L2,5 L-8,5 Z" fill="{SKUM}" stroke="{INK}" stroke-width="1.5" stroke-linejoin="round"/>'
    o += f'<circle cx="14.5" cy="-1" r="1.8" fill="{INK}"/>'
    if propel == 0:
        o += f'<ellipse cx="15.5" cy="-1" rx="1.4" ry="6" fill="#ddd" stroke="{INK}" stroke-width="1"/>'
    else:
        o += f'<ellipse cx="15.5" cy="-1" rx="1.2" ry="2.4" fill="#ddd" stroke="{INK}" stroke-width="1"/>'
    return o + "</g>"


# ------------------------------------------------------------------ hangarskibet

def boelger(g):
    """Skum langs vandlinjen og ved stævnen. Med g bevæger det sig."""
    k = 0 if g is None else g
    o = f'<ellipse cx="0" cy="0" rx="62" ry="8" fill="{SKUM}" opacity="0.45"/>'
    for i, x in enumerate((-48, -24, 0, 24)):
        dx = ((k + i) % 4) * 2 - 3
        o += path(f"M{x + dx},2 q5,-4 10,0 q5,4 10,0", "none", SKUM, 2.2)
    if g is not None:
        o += path(f"M58,{-2 - k % 2} q6,-6 12,-2 M60,4 q8,-2 12,2", "none", SKUM, 2.4)
        o += path(f"M-66,{-1 + k % 2} q-5,-4 -9,0", "none", SKUM, 2)
    return o


def u_hangarskib(team="blue", g=None, slag=None):
    o = boelger(g)
    bob = [0, -1.5, 0, 1][g] if g is not None else 0
    o += f'<g transform="translate(0,{bob})">'
    # skroget med holdets stribe
    o += f'<path d="M-58,-22 L60,-22 Q68,-22 70,-28 L64,-4 Q60,0 52,0 L-50,0 Q-56,0 -58,-6 Z" fill="{SKIB}" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>'
    o += f'<path d="M-56,-9 L62,-9 L60,-4 Q58,-1 52,-1 L-50,-1 Q-55,-1 -56,-5 Z" fill="{SKIB_D}"/>'
    o += f'<path d="M-57,-16 L64,-16 L63,-12 L-57,-12 Z" fill="{C[team]}" stroke="{INK}" stroke-width="1.4"/>'
    for x in (-40, -20, 0, 20, 40):
        o += f'<circle cx="{x}" cy="-19" r="1.6" fill="{INK}"/>'
    # flyvedækket
    o += f'<path d="M-62,-22 L72,-28 L72,-32 L-62,-27 Z" fill="{DAEK}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    o += path("M-50,-25.5 L60,-30", "none", "#f4f1e8", 1.6, 'stroke-dasharray="7 6"')
    # tårnet med radar og et flag
    o += f'<path d="M14,-29 L34,-30 L33,-48 L16,-47 Z" fill="{SKIB_L}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
    o += f'<path d="M17,-42 L31,-42.5 L31,-38 L17,-37.5 Z" fill="#bfe9ff" stroke="{INK}" stroke-width="1.4"/>'
    o += f'<line x1="24" y1="-48" x2="24" y2="-56" stroke="{INK}" stroke-width="2"/>'
    o += f'<path d="M18,-57 Q24,-61 30,-57" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>'
    o += flag(28, -48, C[team], 22)
    # flyene på dækket. Når skibet slår, letter det forreste
    o += fly(-40, -31, 0.85, g % 2 if g is not None else 0)
    if slag is None:
        o += fly(-8, -32.5, 0.85)
    o += "</g>"
    if slag == 0:
        o += fly(56, -40, 0.95, 0)
        o += path("M30,-34 l12,-2 M32,-30 l10,-1", "none", SKUM, 2)
    elif slag == 1:
        o += fly(74, -58, 1.0, 1)
        o += path("M52,-44 l12,-6 M54,-38 l12,-5", "none", SKUM, 2)
    return o


def tegn(skriv):
    skriv("bygninger/havn", "havn", b_havn(), (-74, -110, 166, 182))
    skriv("bygninger/havn", "fly", fly(0, 0, 1.2, 0), (-28, -18, 56, 30))
    m = "figurer/hangarskib"
    vb = (-84, -76, 178, 90)
    skriv(m, "staa", u_hangarskib(), vb)
    for i in range(4):
        skriv(m, f"gaa-{i}", u_hangarskib(g=i), vb)
    for i in range(2):
        skriv(m, f"slaa-{i}", u_hangarskib(slag=i), vb)
