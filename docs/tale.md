# Tale: de danske ord

Spillet siger, hvad en ting er, første gang barnet trykker på den i en bane (en bygning i byggemenuen, en figur eller bygning på kortet, en figur i bygningens strimmel). Forsiden siger kortets navn, banens side siger målet (banetypen) og modstanderens sværhed, og slutkortet siger "vundet" eller "tabt". Albummet siger figurens navn, hver gang man trykker på den.

Talen er små lydfiler i `client/tale/`, én fil pr. ord, med filnavnet herunder (`trex.mp3`). Spillet finder filerne selv, når det bygges. Mangler en fil, er der bare stille. En test afviser filer med et navn, spillet ikke kender.

- Format: `.mp3` eller `.m4a` (virker i Safari på iPad). Mono, 22-44 kHz, helst under 30 KB pr. ord.
- Klip stilhed før og efter ordet væk, så ordet kommer med det samme.
- Ordene er indtalt af en dansk stemme, som Martin har skaffet (1. december 2026), og klippet af Claude ved pauserne. Lydstyrken er gjort ens (loudnorm, -16 LUFS).
- Et nyt ord: indtal det, og læg filen her med tingens navn. Nye optagelser bør have samme stemme.

## Ordene

| Fil | Siges |
|---|---|
| `let` | let |
| `normal` | normal |
| `svaer` | svær |
| `sandkasse` | sandkasse |
| `vaelt-borgen` | vælt borgen |
| `hold-stand` | hold stand |
| `fortsaet` | fortsæt |
| `album` | album |
| `vundet` | du vandt |
| `tabt` | øv, prøv igen |
| `eventyr` | eventyr (forsiden, 13/12-2026: mangler optagelse) |
| `mine-baner` | mine baner (mangler optagelse) |
| `alles-baner` | alles baner (mangler optagelse) |

### Baneeditoren

| Fil | Siges |
|---|---|
| `graes` | græs |
| `skov` | skov |
| `vand` | vand |
| `vadested` | vadested |
| `bjerg` | bjerg |
| `guld` | guld |
| `lava` | lava |
| `lille` | lille |
| `mellem` | mellem |
| `stor` | stor |
| `skoven` | skoven |
| `flod` | floden |
| `vulkan` | vulkanen |
| `sne` | sne og is |
| `jungle` | junglen |
| `oe` | øen |

### Bygninger

| Fil | Siges |
|---|---|
| `borg` | borg |
| `hus` | hus |
| `mur` | mur |
| `voldgrav` | voldgrav |
| `taarn` | tårn |
| `kaserne` | kaserne |
| `moelle` | mølle |
| `markedsplads` | markedsplads |
| `vaerksted` | værksted |
| `kanontaarn` | kanontårn |
| `udkigstaarn` | udkigstårn |
| `troldmandstaarn` | troldmandstårn |
| `dyrehospital` | dyrehospital |
| `dyrehule` | dyrehule |
| `dinorede` | dinorede |
| `kattecafe` | kattecafé |
| `bistade` | bistade |
| `trampolin` | trampolin |
| `havn` | havn |
| `fjendeborg` | fjendens borg |
| `fjendeport` | fjendens port |

### Figurer

| Fil | Siges |
|---|---|
| `arbejder` | arbejder |
| `ridder` | ridder |
| `bueskytte` | bueskytte |
| `katapult` | katapult |
| `troldmand` | troldmand |
| `enhjoerning` | enhjørning |
| `elefant` | elefant |
| `drage` | drage |
| `oern` | ørn |
| `abe` | abe |
| `kat` | kat |
| `pindsvin` | pindsvin |
| `pingvin` | pingvin |
| `trex` | T-rex |
| `triceratops` | triceratops (tri-ce-ra-tops) |
| `flyveoegle` | flyveøgle |
| `jordhaj` | jordhaj |
| `lavabamse` | lavabamse |
| `hangarskib` | hangarskib |
| `trold` | trold |
| `fjenderidder` | fjendens ridder |
| `kaempetrold` | kæmpetrold |

Kommer der en ny bygning eller figur, er ordet dens mappenavn.
