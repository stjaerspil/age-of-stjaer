# Baggrundsmusik

Spillet spiller fire stykker efter hinanden (`client/musik/`): skiftevis et CC0-stykke og et, vi selv har lavet
med Stable Audio. Martin valgte CC0-stykkerne 2/12-2026 blandt 11 lytteprøver og Stable Audio-stykkerne (bud B og C)
8/12-2026.

| Fil | Original titel | Komponist (OpenGameArt-bruger) | Licens | Kilde |
|---|---|---|---|---|
| `den-smukke-skov.mp3` | Beautiful Forest [Orchestra] | nene | CC0 | https://opengameart.org/content/beautiful-forest-orchestra |
| `riget.mp3` | Riget (harpe, lut, fløjte, horn, 4 min) | lavet til spillet med Stable Audio 3 | Stable Audio (egen) | Stability AI's API |
| `paa-opdagelse.mp3` | Medieval: Exploration | RandomMind | CC0 | https://opengameart.org/content/medieval-exploration |
| `haeren.mp3` | Hæren (march med trommer og horn, 4 min) | lavet til spillet med Stable Audio 3 | Stable Audio (egen) | Stability AI's API |

**CC0** (public domain): fri brug, også i et offentligt repo, ingen krav om kreditering.

**Stable Audio:** musik lavet med Stability AI's API må ifølge deres FAQ bruges kommercielt, så længe den ikke krænker
andres ophavsret (https://stability.ai/terms-of-service). Modellen er trænet på licenseret musik. Det er vores eget
output, ikke CC0; ingen krav om kreditering. Stykkerne laves uden for repoet (API-nøglen ligger kun i miljøet, aldrig
her). Opskrifterne (Stable Audio 3, 240 s; begge slutter med: "Original orchestral and folk instrumental background
music for a calm medieval city-building and strategy game for children. No vocals, major or modal key, steady and
warm, not scary, loopable feeling."):

- `riget.mp3`: "Ancient kingdom theme mixing village and army: harp and lute ostinato, warm horns, a solo flute
  melody, frame drums, rising from calm building to a heroic chorus of strings, around 90 BPM."
- `haeren.mp3`: "Proud marching theme for a small medieval army: snare and field drums, French horns and low strings,
  a noble brass melody, determined but friendly, moderate tempo around 100 BPM, epic but gentle."

Filerne er lagt på -27 LUFS (talen ligger på ca. -18) og gemt som MP3, 64 kb/s stereo:

```sh
ffmpeg -i original -af loudnorm=I=-27:TP=-3:LRA=11 -ar 44100 -ac 2 -b:a 64k client/musik/<navn>.mp3
```

- Rækkefølgen står i `SPILLELISTE` i `client/src/core/musik.ts`. Styrken sættes med `MUSIK_STYRKE` og `MUSIK_UNDER_TALE` samme sted.
- Knappen 🎵 i topbjælken slår kun musikken fra. Valget gemmes pr. profil (`aos:<profil>:musik`). Højttaleren slår al lyd fra, også musikken.
- Musikken starter ved første tryk (iPad), dæmpes mens talen siger et ord, og holder pause, når appen ikke ses.
- Nye stykker: kun CC0 eller vores egne fra Stable Audio, og skriv dem i tabellen her.
