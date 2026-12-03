# Age Of Stjær

Version 2 af Borgvogterne: et dansk strategispil i browseren for børn på 7-8 år, som ikke kan læse. Byg en by,
lav riddere, dyr og dinosaurer, og forsvar borgen. Ren touch på iPad, landskabet set skråt oppefra, og en
baneeditor, hvor børnene tegner deres egne baner.

Live: https://aos.stjaerspillet.dk (Skoven på kortet på [stjaerspillet.dk](https://stjaerspillet.dk)).
Planen står i [docs/plan.md](docs/plan.md) og portalens API i [docs/portal-api.md](docs/portal-api.md).

## Opbygning

```
client/               TypeScript + Vite + Phaser 4
  src/core/           spillogik uden grafik og uden browser. Har unit tests (vitest).
  src/render/         visningen i Phaser (isometrisk, tern 64 x 32)
  src/portal.ts       broen til portalen: SDK, topbjælke og hvem der spiller
  public/shared/      fælles topbjælke og lyd, kopieret 1:1 fra stjaerspil/mini-games/shared (commit 0bd1662)
  e2e/                browsertests med touch i iPad- og telefonstørrelse (Playwright)
src/AgeOfStjaer.Web/  .NET 10 minimal API: leverer klienten, sætter CSP og har /healthz
tests/                værtens integrationstests (xUnit v3)
design/               godkendt tegnestil, tavler og tegnekode. Forlæg til grafikken i fase 5
tools/licenstjek.mjs  afviser pakker og images, der ikke er gratis og open source
docs/                 planen og portalens API
```

Der er ingen database og intet eget login. Login, profiler og børnenes baner ligger i portalen og hentes fra
browseren med portalens SDK. Fremskridt ligger i `localStorage` pr. profil.

## Kør lokalt

Kræver Node 22 og .NET 10 SDK (eller bare Docker).

```bash
cd client
npm ci
npm run dev        # http://localhost:5173 (portalen svarer ikke på localhost; spillet kører videre uden login)
npm test           # unit tests
npm run build      # typetjek + produktion til client/dist

cd ..
dotnet test        # værtens integrationstests
node tools/licenstjek.mjs
```

Som i produktion:

```bash
docker build -t age-of-stjaer .
docker run --rm -p 8080:8080 age-of-stjaer      # http://localhost:8080 og /healthz
cd client && npm run e2e                         # hele browsertesten mod http://127.0.0.1:8080 (BASE_URL), CI: hver nat
cd client && npm run e2e:roeg                    # røgtesten (e2e/roeg/, få minutter), CI: hver PR
```

## Drift

- Coolify: build pack Dockerfile, port 8080, health check `/healthz`, domæne `https://aos.stjaerspillet.dk`.
- Merge til `main` deployer af sig selv.
- Spillet har ingen hemmeligheder. Får det nogensinde brug for en, ligger den kun som miljøvariabel i Coolify.
- Værten logger aldrig cookies eller request-headers: portalens login-cookie sendes også hertil.
