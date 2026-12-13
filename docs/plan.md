# Age Of Stjær: plan for byggeriet

Status: **godkendt af Martin 30. november 2026.** Martins afgørelser samme dag er skrevet ind i teksten herunder og står samlet i afsnit 13. Portalens API for spil står i [portal-api.md](portal-api.md).

## 1. Kort fortalt

Age Of Stjær er version 2 af Borgvogterne: et dansk strategispil i browseren for børn på 7-8 år, som ikke kan læse. Navnet er et ordspil på Age of Empires, som spillet er inspireret af.

Det nye i forhold til version 1:

- Ren touch. Spillet skal kunne spilles på en iPad uden mus og tastatur.
- Landskabet ses skråt oppefra (isometrisk, 45 grader), stadig på et ternkort.
- Mere detaljeret grafik på landskab, bygninger, mennesker og dyr.
- Stort kort med god plads til at bygge.
- Flere seje bygninger og figurer: riddere, dinosaurer og nuttede dyr i én blanding.
- En baneeditor, hvor børnene selv tegner baner, som gemmes i portalen.
- Koden er modulær, så et nyt dyr eller en ny bygning kan tilføjes uden at røre resten.

Spillet bygges af Claude i små PR'er med en fast løkke af byg, test, review og deploy, og det kører på Coolify.

## 2. Faste rammer

| Emne | Værdi |
|---|---|
| Navn | Age Of Stjær |
| Repo | `stjaerspil/age-of-stjaer` (oprettet, tomt) |
| Portal | https://stjaerspillet.dk/. Man trykker på Skoven og lander i Age Of Stjær |
| Adresse | https://aos.stjaerspillet.dk (spilnavn `aos` i portalen) |
| Hosting | En lille .NET 10-app på Coolify, der leverer spillet. Deploy ved merge til `main` |
| Målgruppe | Børn på 7-8 år, som ikke kan læse |
| Sprog | Dansk, men næsten uden tekst: ikoner, tal og tale |
| Enheder | iPad i liggende format først. Skal også virke med mus på PC |
| Pris | 100 % gratis. Kun gratis og open source pakker og biblioteker |
| Uden login | Hele spillet kan spilles, inklusive alle godkendte baner |
| Med login | Man kan tegne og gemme egne baner |
| Login | Ejes af portalen. Spillet bygger ikke sit eget login |
| Reklamer, køb, sporing, chat | Ingen af delene |

## 3. Sådan spilles det

Grundspillet er det samme som i version 1: arbejdere henter træ og guld, man bygger en by med mure og tårne, laver soldater og dyr, og forsvarer sin borg.

Jeg foreslår to slags baner:

- **Vælt borgen.** Som i version 1: en eller to fjender har deres egen borg, og man vinder, når de er væltet.
- **Hold stand.** Fjender kommer i bølger fra en eller flere fjendeporte. Man vinder ved at overleve alle bølger. Den type er nem at tegne i editoren, fordi barnet kun skal placere sin borg og en fjendeport.

Derudover en **sandkasse** uden fjender, hvor man bare bygger.

### Touch

- Tryk på en figur eller bygning for at vælge den. Tryk på jorden for at sende den valgte derhen. Tryk på en fjende for at angribe.
- Træk med én finger flytter kortet. Knib med to fingre zoomer.
- Byggeri: tryk på en bygning i menuen, tryk på jorden. Grøn skygge betyder plads, rød betyder ingen plads. Mure og voldgrave trækkes med fingeren, og imens flyttes kortet med to fingre.
- Flere soldater vælges med en ALLE-knap, ikke ved at trække en firkant. (Gruppeknapperne er fjernet, afsnit 13, 3. december.)
- Ingen funktioner kræver hover, højreklik eller tastatur. Alle knapper er store nok til en barnefinger (mindst ca. 64 punkter).
- Safaris egne bevægelser (dobbelttryk-zoom, træk for at genindlæse) slås fra inde i spillet. Lyd starter efter første tryk, som iPad kræver.
- Spillet kan lægges på hjemmeskærmen og åbner i fuld skærm.

### Uden tekst

- Menuer er billeder. Priser er tal med et ikon for træ eller guld.
- En kort dansk stemme siger, hvad en ting er, når man trykker på den første gang.
- Ingen guide. Arbejderne ved borgen går selv i gang med træ og guld, og et tryk på en arbejder viser alt det, den kan bygge (afsnit 13, 3. december). Første bane har ro før det første angreb.
- Sværhedsgraderne LET, NORMAL og SVÆR vises som én, to og tre stjerner eller ansigter.
- Ingen blod. Fjender forsvinder med et puf.

## 4. Indhold

### Føres videre fra version 1

Borg, hus, mølle, borgmur med port, voldgrav med bro, kaserne, tårn, kanontårn med vandballon, værksted med katapult, dyrehule og havn med hangarskib. Figurerne arbejder, ridder, bueskytte, elefant på rulleskøjter, dinosaur, drage, jordhaj, ørn, abe og lavabamse. Opgradering i tre niveauer, fjern bygning, og gem spil med FORTSÆT.

### Nye bygninger (forslag)

| Bygning | Hvad den gør |
|---|---|
| Troldmandstårn | Fryser fjender til is et øjeblik, eller skyder lyn. Laver troldmænd |
| Markedsplads | Byt træ til guld og omvendt. En æselkaravane kommer forbi med gaver |
| Dinorede | Æg, der klækkes til triceratops (vælter mure), T-rex (stor og langsom, brøler) og flyveøgle |
| Smedje | Gør riddere og bueskytter stærkere, med synlig ny rustning |
| Stald | Riddere på ponyer, som er hurtige |
| Dyrehospital | Heler dyr og soldater i nærheden. En kanin med førstehjælpstaske løber ud til de sårede |
| Kattecafé | Katte, som fjender ikke kan lade være med at stoppe op og klappe |
| Bistade | En sværm af bier jager fjender væk fra et område |
| Udkigstårn | Viser et stort stykke af kortet, og ringer med klokken, når fjender nærmer sig |
| Trampolin | Skyder egne figurer hen over mure og vand |
| Skattekammer | Plads til mere guld, og en lille drage, der vogter det |

Børnene vælger, hvilke der kommer først. Listen er ikke lukket, og det er netop pointen med den modulære opbygning.

### Nye figurer og fjender (forslag)

- Egne: troldmand, ridder på pony, triceratops, T-rex, flyveøgle, enhjørning (heler med regnbue), pindsvin (ruller igennem fjender), pingvin (glider hurtigt på maven).
- Fjender: riddere, bueskytter, rambuk, trolde, en kæmpetrold som boss, og en fjendedrage på de svære baner.

### Landskaber og baner

Hovedlandskabet er **skoven**, fordi spillet ligger i Skoven på portalens kort. Derudover vulkan og flod fra version 1, og som nye forslag sne og is, jungle med dinosaurer og en ø-bane. Kortene bliver cirka dobbelt så store som de største i version 1: 96 x 96 tern som standard.

### Flere forbedringer (forslag)

- Stjerner pr. bane (en til tre), så der er noget at gå tilbage efter.
- Et samlealbum, hvor hvert dyr dukker op, første gang man har lavet det.
- En knap, der sætter farten ned eller op.
- Senere, ikke i denne plan: to spillere på samme iPad, og gemte spil, der følger brugeren mellem enheder.

## 5. Teknik

### Klient

- TypeScript med Vite og Phaser, som i version 1. Alle tre er gratis (MIT).
- **Spillogikken er adskilt fra grafikken.** Logikken kender kun ternkortet (1x1 og 2x2), ressourcer, figurer og regler, og kan køre og testes uden browser. Visningen tegner den samme verden isometrisk og sorterer efter dybde, så figurer går rigtigt bag om bygninger.
- Grafikken tegnes af Claude som vektortegninger i repoet og samles til billedark, når spillet bygges. Der hentes intet fra andre sider, og der bruges ingen købt eller lånt grafik. Stilen tager udgangspunkt i stilskitsen (flade farver, mørk kontur, tydelige former), men med flere detaljer.
- Lydeffekter laves i browseren som i version 1. Tale ligger som små lydfiler, se åbent punkt.
- Gemte spil, fremskridt, stjerner og album ligger i browserens localStorage pr. profil (`aos:<profil-id>:<navn>`, `gaest` uden login).

### Baner

- Baner ligger i Tiled-format (JSON). Tiled er et gratis baneprogram, så de indbyggede baner kan tegnes og rettes uden for spillet, og børnenes editor gemmer i præcis samme format.
- Hver bane valideres automatisk: der er netop én egen borg, mindst én fjende, fjenderne kan nå borgen, der er træ og guld inden for rækkevidde, og 2x2-bygninger står på lovlige tern. De indbyggede baner valideres ved hvert byg.
- Spillet validerer enhver bane, når den indlæses, også børnenes baner fra portalen, og nægter at starte en ødelagt bane. Der er ingen validering på serveren.

### Vært og data

- En lille C# / .NET 10-app med minimal APIs, som kun leverer klienten som statiske filer og har `/healthz`. Ingen egen database og intet eget bane-API.
- Baner gemmes i portalens indholdslager (`/api/v1/indhold`, type `bane`) via portalens SDK `Stjaer` direkte fra browseren. Portalen står for login, synlighed og godkendelseskø.
- Værten sætter den Content-Security-Policy, portalens spec kræver, og logger aldrig cookies eller request-headers (portalens login-cookie sendes også til spillets vært).
- En egen database kommer kun på tale, hvis den senere viser sig klart bedre.
- Hemmeligheder ligger kun som miljøvariabler i Coolify, aldrig i repoet eller chatten. Lige nu har spillet ingen.

### Modulær opbygning

Det vigtigste krav til koden: det skal være nemt at tilføje et dyr eller en bygning.

- Hver bygning, figur og hvert landskab har sin egen mappe med fire ting: data (pris, liv, størrelse, hvor den må stå, hvad den kan), opførsel, grafik og lyd.
- Fælles evner er byggeklodser, som sættes sammen: skyder, heler, flyver, klatrer, svømmer, laver ressourcer, laver figurer, fryser, bærer. En ny figur er for det meste en ny kombination af evner og nye tegninger.
- Indhold opdages automatisk. Ligger mappen der, dukker tingen op i byggemenuen, i editoren og i albummet, uden at andre filer rettes.
- Én fælles test kører over alt indhold: har ikon, har lyd, har gyldig pris, kan placeres, og kan gemmes og indlæses igen.
- Gemte spil og baner henviser til ting ved navn, så gamle gemte spil overlever, når der kommer nyt indhold.
- I repoet ligger opskriften "Sådan tilføjer du et dyr eller en bygning", skrevet til Claude, med en færdig skabelon.

Mappestruktur i store træk:

```
client/src/core       spillogik uden grafik
client/src/content    en mappe pr. bygning, figur, landskab og evne
client/src/render     isometrisk visning
client/src/ui         touch-menu og ikoner
client/src/editor     baneeditoren
client/levels         indbyggede baner i Tiled-format
client/e2e            browsertests med touch i iPad- og telefonstørrelse
src/AgeOfStjaer.Web   .NET 10-værten
tests                 værtens integrationstests
design                godkendt tegnestil, tavler og tegnekode (forlæg til fase 5)
tools                 licenstjek
docs                  planen og opskrifterne
```

## 6. Portal og login

Portalen på stjaerspillet.dk ejer brugere og login: mobilnummer, pinkode på SMS via Inmobile, login i 6 måneder, fælles for alle spil. Inmobile-nøglen ligger i portalens Coolify-app og kommer aldrig i nærheden af spillet.

Sådan bruger spillet det (detaljer i [portal-api.md](portal-api.md)):

- Spillet henter portalens SDK fra `https://stjaerspillet.dk/sdk/stjaer.js` og viser den fælles topbjælke fra `stjaerspil/mini-games/shared` med hjem, lyd og figur eller Log ind.
- `Stjaer.mig()` giver profilens id, figur, eventuelt fornavn og rolle. Spillet kender aldrig mobilnummeret.
- Uden login virker alt undtagen at gemme egne baner. SMS-login er åbent for alle.
- Skoven på portalens kort peger på https://aos.stjaerspillet.dk.

## 7. Baneeditor og fælles baner

### Editoren

- Store billedknapper til at male græs, skov, vand, vadested, lava, bjerg og guld med fingeren.
- Placér egen borg og fjendeborg eller fjendeport. Vælg banetype og landskab med billeder.
- Tre størrelser: lille, mellem og stor.
- En PRØV-knap, så man kan spille sin bane med det samme.
- Editoren siger til med billeder, hvis banen ikke kan spilles, for eksempel hvis fjenden ikke kan nå borgen.
- Editoren kan bruges uden login. Banen ligger da kun på den iPad. Login kræves først, når den skal gemmes i portalen.

### Fælles baner og godkendelse

- En gemt bane er kun synlig for den, der har lavet den, indtil Martin har godkendt den. Derefter er den fælles for alle, også uden login.
- Martin godkender én bane ad gangen og kan prøve den først. En godkendt bane kan skjules igen.
- Baner har ingen fri tekst og ingen uploadede billeder. Spillet danner titlen ud fra de valgte ikoner og tegner selv forhåndsbilledet, som sendes med. Så kan der ikke komme upassende indhold ind ad den vej.
- Intet loft på antal baner, der venter på godkendelse.
- En rettelse gemmes altid som en ny bane. En godkendt bane rettes aldrig (intet `PUT`).
- Martin afviser blot baner, der ødelægger oplevelsen for andre børn. Godkendelsen sker i portalen.
- Baner må gerne fylde over 256 KB. Portalens grænser er hævet til 1 MB data og 1,5 MB pr. request.

## 8. Arbejdsgang

Alt arbejde går gennem små PR'er. For hver PR:

1. Acceptkrav skrives først i PR'en.
2. Byg, og skriv automatiske tests: spillogik uden browser, og værten med integrationstests.
3. Browsertest med touch i iPad-størrelse, med skærmbilleder lagt i PR'en.
4. Licenstjek, som afviser pakker, der ikke er gratis og open source.
5. Review af en frisk agent, som ikke har skrevet koden. Fund rettes, og trin 2 til 5 gentages, til alt er grønt.
6. Merge uden at vente på Martin, automatisk deploy på Coolify, og et tjek på det rigtige site.

To ting kan automatikken ikke: den tester i en efterlignet iPad, ikke i rigtig Safari, og den kan ikke mærke, om det er sjovt. Derfor er der tre steder, hvor Martin og børnene prøver på en rigtig iPad: efter fase 2 (kamera), fase 4 (menu og byggeri) og fase 5 (grafikstil).

## 9. Faser

Hver fase er en eller flere PR'er og ender med noget, der kan prøves på det rigtige site.

| # | Fase | Færdig, når |
|---|---|---|
| 1 | **Fundament.** Tomt projekt med klient, vært, tests, licenstjek, Dockerfile og deploy | Der er en live side på spillets adresse, og et merge til `main` deployer af sig selv |
| 2 | **Kort og kamera.** Stort isometrisk kort med træk og knib | 96 x 96 tern kører flydende i iPad-størrelse, og Martin har prøvet på en rigtig iPad |
| 3 | **Kernelogik.** Ressourcer, byggeri, figurer, stifinding, fjender i begge banetyper. Baner indlæses fra Tiled og valideres | En hel bane kan spilles igennem i en automatisk test uden browser |
| 4 | **Touch-menu.** Tekstfri menu, byggeri med fingeren, mure der trækkes, valg af flere | En bane kan spilles fra start til slut kun med fingre, med midlertidig grafik |
| 5 | **Grafikstil.** Én bygning, én figur og ét landskab (skoven) i endelig stil | Martin har godkendt stilen. Først derefter tegnes resten |
| 6 | **Indhold.** Bygninger, dyr, dinosaurer og fjender i små bidder, en PR pr. håndfuld | Alt fra version 1 er med, plus de nye ting børnene har valgt først |
| 7 | **Baner.** Indbyggede baner, sværhedsgrader, stjerner, rolig første bane, sandkasse, gem spil | Mindst 6 baner på tværs af landskaberne, og FORTSÆT virker |
| 8 | **Finpudsning.** Lyd, dansk tale, balance, album, hjemmeskærm | Et barn kan spille første bane uden hjælp fra en voksen |
| 9 | **Baneeditor.** Mal landskab, placér borg og fjende, prøv banen, gem lokalt i Tiled-format | Et barn kan tegne en bane og spille den på samme iPad |
| 10 | **Fælles baner.** Gem og hent baner i portalen, login via portalen, baneliste med små billeder. Testes live | Et barn logger ind, gemmer en bane, Martin godkender, og banen kan spilles af alle |

Rækkefølgen er valgt, så det sværeste at lave om på kommer først: kameraet og touch-styringen prøves på en rigtig iPad, før der bygges indhold, og grafikstilen godkendes på tre tegninger, før der tegnes halvtreds.

Version 1 bliver liggende uændret på sine nuværende adresser, mens version 2 bygges.

## 10. Det gør Martin

- Godkender denne plan, eller retter i den.
- Svarer på de åbne punkter i afsnit 12.
- Prøver på en rigtig iPad efter fase 2, 4 og 5, gerne sammen med børnene.
- Godkender grafikstilen i fase 5.
- Godkender baner, når fase 10 er live.

## 11. Uden for denne plan

- Selve portalen og SMS-login (eget projekt).
- Flere spillere over nettet.
- Betaling, reklamer og sporing.
- Ændringer i version 1.

## 12. Åbne punkter

Status 30. november 2026: punkt 1, 5, 6, 7, 8 og 9 er afgjort (se afsnit 13). Punkt 2, 3 og 4 er stadig åbne.

1. **Subdomæne.** Jeg foreslår `skoven.stjaerspillet.dk`, så adressen passer til stedet på portalens kort. Findes der et wildcard i DNS for `*.stjaerspillet.dk`, eller skal navnet oprettes?
2. **Banetyper.** Er det i orden med både "vælt borgen" og "hold stand", eller skal der kun være den ene?
3. **Enheder.** Hvilken iPad spiller børnene på (model eller cirka alder)? Skal spillet også kunne spilles på en telefon?
4. **Tale.** Hvem lægger stemme til? Mit forslag er, at børnene eller Martin selv indtaler de korte ord, for det er gratis og sjovest. Alternativet er gratis talesyntese.
5. **Godkendelse pr. PR.** I version 1 blev PR'er merget uden at vente på dig. Skal det fortsætte, så du kun godkender planen, grafikstilen og iPad-prøverne?
6. **Lager.** SQLite i en fast mappe (anbefalet) eller PostgreSQL som portalen?
7. **Planen i repoet.** Skal denne fil også lægges i `docs/` i repoet, når den er godkendt?

Kan vente til før fase 10:

8. **Portalens login-API.** Hvordan spørger et spil, hvem der er logget ind? Det nemmeste er, at portalens repo kobles på dette projekt, eller at portalens tråd skriver vejledningen "Sådan kobler du et nyt spil på portalen".
9. **Godkendelseskøen.** Skal baner godkendes på en admin-side i portalen (som i det oprindelige portaloplæg) eller på en lille admin-side i spillet?

## 13. Martins afgørelser (30. november 2026)

Går forud for teksten ovenfor, hvor de to er uenige.

- Adresse: https://aos.stjaerspillet.dk, spilnavn `aos` i portalen. DNS er sat op for alle subdomæner.
- Hosting: en lille .NET 10-app (minimal APIs) på Coolify, som leverer klienten. Data holdes i portalen, ikke i egen database, medmindre en egen database er klart bedre.
- Portalen kan udvides med nye endpoints til spillets behov. Martin beder selv portalen om ændringerne.
- Banetitel dannes af spillet ud fra valgte ikoner. Spillet sender eget tegnet forhåndsbillede med.
- Intet loft på antal ventende baner. Martin afviser blot baner, der ødelægger oplevelsen for andre børn.
- Spillet validerer enhver bane ved indlæsning og nægter at starte en ødelagt. Ingen servervalidering.
- Rettelse af en bane gemmes altid som en ny bane.
- Fremskridt, stjerner og album i localStorage pr. profil.
- Fase 10 testes live. Baner må fylde over 256 KB (portalen tillader 1 MB data og 1,5 MB pr. request).
- SMS-login er åbent for alle.
- PR'er merges uden at vente på Martin. Han godkender planen, grafikstilen og iPad-prøverne.
- Planen ligger i `docs/plan.md`.
- Designudkastet er godkendt ("helt perfekt"). Tavlerne ligger på https://claude.ai/artifact/F31n5Jcb2nNasGQ9FEMBrt og tegnekoden i `design/`.

### 3. december 2026 (efter test med børn)

- Hånd-guiden på første bane er fjernet. Børnene kunne ikke finde ud af den.
- Arbejderne går selv i gang som i Borgvogterne: de tre fra start henter træ, guld og træ, en ny arbejder tager det, færrest henter, og efter et byggeri går arbejderen tilbage til sit arbejde.
- Et tryk på en arbejder åbner byggemenuen. Byg-knappen i hjørnet er der stadig som genvej.
- De tre huskebokse (gruppeknapper) er fjernet. Børnene forstod dem ikke. ALLE-knappen er der stadig.

### 13. december 2026: trappen i byggemenuen

Byggemenuen viste alle 20 bygninger fra start, og ingen kunne overskue det. Nu låses de op trin for trin (`client/src/core/trappe.ts`):

| Trin | Åbner når | Bygninger |
|---|---|---|
| 1 | fra start | hus, mur, kaserne, tårn |
| 2 | kasernen står | voldgrav, mølle, kanontårn, dyrehule |
| 3 | møllen står | bistade, udkigstårn, kattecafé, markedsplads |
| 4 | markedspladsen står | trampolin, dyrehospital, troldmandstårn, værksted |
| 5 | værkstedet står | havn, dinorede |

- Menuen viser de åbne bygninger og kun det næste trin, gråt med lås. Foran de låste står nøglebygningen. Nye knapper får en stjerne, til de er prøvet.
- Det åbnede bliver ved med at være åbent i resten af spillet. Trappen gælder i hvert spil for sig, også i sandkassen, børnenes egne baner og de fælles baner. Fjenden er ikke omfattet.
- Det, man kun har brug for én af, forsvinder fra menuen, mens man har det, og kommer igen, hvis det væltes: kaserne, markedsplads, værksted, troldmandstårn, dyrehule, dinorede, dyrehospital, kattecafé og havn (Martins liste). Resten kan bygges igen og igen.
- Trinene står i bygningernes egne filer (`kraever` og `kunEn`).

### 13. december 2026 (en mere overskuelig forside)

Børnene forstod hverken de 1-3 stjerner eller de forskellige slags baner. Martin sagde go 13/12 til et forslag med tre trin, der hver stiller ét spørgsmål:

- **Forsiden:** fem store billedkort: eventyret (spillets baner), byg frit (sandkassen, tegnet som en glad by med dyr og uden riddere), mine baner (et banekort med penslen), alles baner og albummet. FORTSÆT er en grøn play på eventyret.
- **Eventyret** er en sti, hvor banerne ligger i rækkefølge. Ridderen står ved den næste bane, og låste baner er grå med hængelås.
- **Banen:** billedet, målet som stort billede (den røde borg eller fjendeporten) og tre modstandere: én fjenderidder (let), to (normal), riddere med en kæmpetrold (svær). Et tryk på en modstander starter banen.
- Stjernerne er væk. Det, man har vundet, er medaljer: bronze (let), sølv (normal), guld (svær). De bygger på de gemte stjerner, så intet fremskridt går tabt.
- Ret, smid ud og del en egen bane ligger på banens side. Tilbage-pilen går ét trin tilbage (banen, listen, forsiden, bykortet).

