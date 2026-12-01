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
- Grafik kommer i fase 5 og lyd i fase 8. Så får hver mappe også en tegning og en lyd, og den fælles test tjekker dem.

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
