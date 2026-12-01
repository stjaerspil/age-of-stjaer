# Sådan tilføjer du et dyr eller en bygning

Skrevet til Claude. Alt indhold ligger i `client/src/content/` med én mappe pr. ting, og det findes automatisk.
Ligger mappen der, er tingen med i spillet. Andre filer skal ikke rettes.

```
client/src/content/
  bygninger/<navn>/index.ts   data for en bygning (BygningsData)
  figurer/<navn>/index.ts     data for en figur (FigurData)
  evner/<navn>/index.ts       en byggeklods, som bygninger og figurer sættes sammen af (Evne)
  landskaber/<navn>/index.ts  et landskab og dets terræn (Landskab)
  banetyper/<navn>/index.ts   en banetype: fjendens plan og hvornår man vinder (Banetype)
client/levels/<navn>.json     indbyggede baner i Tiled-format
```

Regler:

- Mappens navn er tingens navn, med små bogstaver, tal og bindestreg (ingen æ, ø, å). Gemte spil og baner henviser
  til ting ved navn, så et navn må aldrig ændres, når det først er brugt.
- Typerne står i `client/src/core/indhold.ts`. Kernen (`client/src/core/`) må ikke importere indhold, Phaser eller DOM.
- Grafikken ligger i mappens `grafik/` (se nedenfor).
- Lyden vælges med `lyd: '<navn>'` i dataene, fx `lyd: 'broel'`. Navnene står i `client/src/ui/lyde.ts`, og en ny lyd er en ny opskrift dér. Uden `lyd` lyder en ny figur som `klar` og en ny bygning som `bygget`.
- Talen er en lydfil med tingens navn i `client/tale/` (se [tale.md](tale.md)).

## En ny figur

`client/src/content/figurer/pindsvin/index.ts`:

```ts
import type { FigurData } from '../../../core/indhold';

/** Pindsvinet ruller igennem fjender. */
const pindsvin: FigurData = {
  navn: 'pindsvin',
  liv: 90,
  fart: 2.4, // tern pr. sekund
  pris: { trae: 10, guld: 60 },
  traeningstid: 9, // sekunder
  syn: 6, // tern (valgfri)
  evner: { slaar: { skade: 10, pause: 0.7 } },
};
export default pindsvin;
```

Tilføj så navnet til en bygnings `laver`-evne, fx `laver: { figurer: ['ridder', 'bueskytte', 'pindsvin'] }`.
Den fælles test kræver, at hver figur laves af mindst én bygning.

## En ny bygning

`client/src/content/bygninger/udkigstaarn/index.ts`:

```ts
import type { BygningsData } from '../../../core/indhold';

/** Udkigstårnet ser langt og skyder lidt. */
const udkigstaarn: BygningsData = {
  navn: 'udkigstaarn',
  stoerrelse: 1, // 1x1 eller 2x2 tern
  liv: 300, // 0 betyder, at den ikke kan væltes
  pris: { trae: 60, guld: 20 },
  byggetid: 10, // sekunder for én arbejder
  kanBygges: true, // vises i byggemenuen
  // staarPaa: ['graes'], // valgfri: de tern, den må stå på
  evner: { skyder: { skade: 5, raekkevidde: 8, pause: 1.5 } },
};
export default udkigstaarn;
```

## Grafik

Hver ting har sine vektortegninger (SVG) i `grafik/` i sin mappe. De tegnes med `design/tegnekode/endelig.py`
(Python, kun standardbiblioteket) i designudkastets stil og med hjælperne fra `art.py`:

```
python3 design/tegnekode/endelig.py
```

Scriptet skriver filerne, og de lægges i git sammen med koden. Spillet finder dem selv: Vite samler dem ind, når
spillet bygges, og når spillet starter, tegnes de alle på billedark i fire gange designets pixel, så de er skarpe
ved største zoom på en iPad. Fast regel: viewBox'ens (0, 0) er ankeret, det punkt der lægges på kortet.

| Slags | Filer i `grafik/` | Anker (0, 0) |
|---|---|---|
| bygning | `<navn>.svg`, og gerne `<navn>-fjende.svg` (fjendens udgave). Det, der trækkes (mur, voldgrav), har også `<navn>-<naboer>.svg` | øverste hjørne af bygningens første tern (som `P(0, 0)` i art.py) |
| figur | `staa`, `gaa-0..3`, og gerne `arbejd-0..1`, `slaa-0..1`, `trae-staa`, `trae-gaa-0..3`, `guld-...` | midt mellem fødderne, tegnet vendt mod højre |
| landskab | `jord-<terræn>-0` og `-1` for alt sit terræn, og pynt: `trae-0..2`, `fyr`, `busk`, `bjerg`, `guld`, `kyst-n/o/s/v`, `tot-0..2`, ... | ternets midte |

Naboerne i et filnavn står i fast rækkefølge `nv`, `no`, `so`, `sv` (nabotern i kol - 1, raek - 1, kol + 1, raek + 1),
fx `mur-nv-sv.svg`. Den lige mur langs kol (og en mur uden naboer) er `mur.svg`. Se `bygningsFil` i
`client/src/render/billedark.ts`. Har en fjendtlig bygning ingen `-fjende`, farves den rødlig.

Landskabet ligger på det første billedark (`ark`), bygninger og figurer på de næste (`ark-1`, `ark-2`, ...), hver
højst 4096 x 4096. Der kommer selv flere ark til, når der tegnes mere.

Bygningerne tegnes i `design/tegnekode/endelig_bygninger.py`, figurerne i `endelig_figurer.py` og dinoreden med
dinosaurerne i `endelig_dyr.py`, troldmandstårn, dyrehospital, troldmand og enhjørning i `endelig_magi.py`,
dyrehulen med elefant, drage, abe og ørn i `endelig_hule.py`, værksted, katapult og kanontårn i `endelig_vaerk.py`, kattecaféen med katten i `endelig_katte.py`, pindsvin og pingvin i `endelig_smaadyr.py`, bistadet i `endelig_bier.py`, udkigstårnet i `endelig_udkig.py`, kæmpetrolden i `endelig_kaempe.py`, markedspladsen med æslet i `endelig_marked.py`, trampolinen i `endelig_trampolin.py`, jordhajen og lavabamsen i `endelig_jordhaj.py` port og vindebro i `endelig_port.py` og havnen med hangarskibet i `endelig_havn.py`. Opgraderede bygninger tegnes med guldstjerner (ingen egne tegninger).
`endelig.py` kalder dem alle.

Mangler en figur en tegning (fx `slaa`), bruges den nærmeste, der findes (se `figurFil` i `client/src/render/billedark.ts`).
Har en ting endnu ingen `grafik/`, bruges reserven i `client/public/midlertidig/` (hus, kaserne, ridder og fjenderidder).
Den fælles test (`client/src/render/billedark.test.ts`) tjekker navne, ankre og at tegningerne intet henter udefra.
Menuens knapper bruger de samme tegninger (`client/src/ui/billeder.ts`).

## Evnerne, der findes

| Evne | Tal | Hvad den gør |
|---|---|---|
| `slaar` | skade, pause, modBygning? | Nærkamp |
| `skyder` | skade, raekkevidde, pause, modBygning? | Skyder på afstand |
| `heler` | styrke, raekkevidde, pause | Heler den mest sårede af sine egne |
| `flyver` | | Flyver over terræn, mure og huse |
| `samler` | baerer, tid | Henter træ og guld |
| `bygger` | fart | Bygger bygninger |
| `lager` | | Arbejdere afleverer træ og guld her |
| `husly` | pladser | Plads til flere figurer |
| `laver` | figurer | Laver figurer |
| `laver-ressourcer` | trae, guld, hver | Giver træ og guld af sig selv |
| `hjerte` | | Holdets borg: vælter alle hjerter, har holdet tabt |

## En ny evne

En evne er et objekt af typen `Evne`. Den har `tjek()`, som afviser forkerte tal, og enten et tal, kernen spørger om
(`angreb`, `husly`, `samler`, ...), eller sin egen opførsel i `trin(verden, ting, tal, dt)`. Se `evner/heler/` som
eksempel på en evne med egen opførsel. Brug `ting.ur` til evnens egne ure, så de kommer med, når spillet gemmes.

## Tjek

```
cd client
npm test        # den fælles test over alt indhold, baner og en hel bane spillet igennem
npm run build   # typetjek og tjek af de indbyggede baner
```

## Baner

Banerne er Tiled-JSON. Formatet står øverst i `client/src/core/bane.ts`. De første baner laves af
`client/scripts/lav-baner.ts` (`npm run lav-baner`), og de kan også åbnes og rettes i Tiled.
Enhver bane valideres, når den indlæses (`aabnBane` i `client/src/core/validering.ts`), og en ødelagt bane startes ikke.
