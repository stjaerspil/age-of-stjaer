# Fælles baner (fase 10)

Børnenes baner fra editoren deles gennem portalens indholdslager (`/api/v1/indhold`, type `bane`). Der er ingen egen database og ingen nye endpoints i portalen: alt, spillet bruger, findes i [portal-api.md](portal-api.md).

## Sådan deler et barn en bane

1. Tegn en bane i editoren (penslen) og tryk GEM (disketten). Banen ligger nu på iPad'en under ansigtet på startskærmen.
2. Tryk på banen under ansigtet. Der kommer tre knapper på kortet: pensel (ret), en grøn sky med en pil op (DEL) og skraldespanden.
3. Tryk DEL. Er barnet ikke logget ind, går spillet til portalens login (SMS-kode til en voksens mobil, og vælg barnets figur). Bagefter kommer barnet tilbage til spillet, og banen deles af sig selv.
4. Banen får et gult timeglas: den venter på godkendelse. Kun barnet selv (og admin) kan se den.
5. Når banen er godkendt, får den et grønt flueben, og alle kan spille den under fanen med de tre hjelme (alle), også uden login. Afvises den, får den et rødt kryds.

Baner, et barn har lavet uden login, flyttes over til barnets profil, første gang det logger ind på den iPad.

## Sådan godkender Martin

- Godkendelsen sker i portalen: https://stjaerspillet.dk/admin (log ind som din egen voksenprofil). Hver delt bane giver en SMS fra portalen.
- Titlen er figurerne, barnet har valgt (fx "Enhjørning, Ridder, T-rex"), og forhåndsbilledet er spillets eget kort over banen.
- Vil du prøve en bane først: åbn https://aos.stjaerspillet.dk som din voksenprofil. Under fanen med de tre hjelme ser du også de ventende baner (gult timeglas), og du kan spille dem.
- Afvis kun baner, der ødelægger oplevelsen for andre børn. Spillet tjekker selv hver bane, før den startes, og starter aldrig en ødelagt bane.

## Teknik

- `data` er `{ "version": 1, "tiled": <banens Tiled-JSON> }`. Billedet er en PNG under 200 KB.
- En rettelse er altid en ny bane (intet `PUT`). Retter et barn en fælles bane, bliver den barnets egen, nye bane.
- Hvilke af barnets baner der er delt, huskes pr. profil i `localStorage` (`aos:<profil>:delte-baner`). Status hentes fra portalen.
- En bane, der skal deles efter login, huskes i `aos:del-efter-login` i højst et kvarter.
- Logik uden browser: `client/src/core/faellesbaner.ts`. Kald til portalen: `client/src/portal.ts`. Browsertest med en falsk portal: `client/e2e/faelles.test.mjs`.
- Portalens liste giver kun de 100 nyeste. Bliver der flere fælles baner end det, skal portalen have paginering.
