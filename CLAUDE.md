# Age Of Stjær: regler for arbejdet

- Spillet ligger på `https://stjaerspillet.dk/spil/aos/`. Følg de fælles regler i stjaerspil/mini-games `docs/spil-regler.md`
  Undtagelse (Martin 3/12-2026): Vite bygger med `base: '/spil/aos/'`, så `/spil/aos` uden skråstreg også virker, og `public/sti.js` sender den videre til `/spil/aos/`.
  (portalen fra roden, lagernøgler `stjaer:aos:...`, intet manifest). De går forud for `docs/portal-api.md`.
- Læs [docs/plan.md](docs/plan.md) (afsnit 13 går forud for resten) og [docs/portal-api.md](docs/portal-api.md).
- Svar og skriv på dansk. Kode, tests og kommentarer på dansk, som i resten af repoet.
- Små PR'er. Hver PR: acceptkrav først, tests, browsertest med skærmbilleder, licenstjek, review, merge, tjek live.
  PR'er merges uden at vente på Martin, når CI er grøn.
- Kun gratis og open source pakker. `node tools/licenstjek.mjs` skal være grøn.
- Børnene kan ikke læse: ingen tekst i spillet, kun billeder, tal og tale. Knapper mindst 64 punkter.
- Alt skal kunne bruges med fingre alene: ingen hover, højreklik eller tastatur.
- `client/src/core/` må ikke importere Phaser eller DOM.
- Streng CSP fra værten: ingen inline scripts, ingen `style="..."`, intet hentet udefra ud over portalen.
- Værten må aldrig logge cookies eller request-headers.
- Ingen hemmeligheder i repoet eller chatten. Kun miljøvariabler i Coolify.
- `client/public/shared/` er en kopi fra stjaerspil/mini-games. Ret dér og kopiér hertil.
- `stjaerspil/borgvogterne` (version 1) må ikke ændres.
