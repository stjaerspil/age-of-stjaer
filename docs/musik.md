# Baggrundsmusik

Spillet spiller to stykker efter hinanden (`client/musik/`). Martin valgte dem 2/12-2026 blandt 11 lytteprøver.
Begge har licensen **CC0** (public domain): fri brug, også i et offentligt repo, ingen krav om kreditering.

| Fil | Original titel | Komponist (OpenGameArt-bruger) | Kilde |
|---|---|---|---|
| `den-smukke-skov.mp3` | Beautiful Forest [Orchestra] | nene | https://opengameart.org/content/beautiful-forest-orchestra |
| `paa-opdagelse.mp3` | Medieval: Exploration | RandomMind | https://opengameart.org/content/medieval-exploration |

Filerne er lagt på -27 LUFS (talen ligger på ca. -18) og gemt som MP3, 64 kb/s stereo:

```sh
ffmpeg -i original -af loudnorm=I=-27:TP=-3:LRA=11 -ar 44100 -ac 2 -b:a 64k client/musik/<navn>.mp3
```

- Rækkefølgen står i `SPILLELISTE` i `client/src/core/musik.ts`. Styrken sættes med `MUSIK_STYRKE` og `MUSIK_UNDER_TALE` samme sted.
- Knappen 🎵 i topbjælken slår kun musikken fra. Valget gemmes pr. profil (`aos:<profil>:musik`). Højttaleren slår al lyd fra, også musikken.
- Musikken starter ved første tryk (iPad), dæmpes mens talen siger et ord, og holder pause, når appen ikke ses.
- Nye stykker: kun CC0, og skriv dem i tabellen her.
