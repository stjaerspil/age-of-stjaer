/**
 * Baggrundsmusikken: om den spiller, gemmes pr. profil ("stjaer:aos:<profil>:musik"). Standard er tændt.
 * Musikken følger også højttaleren i topbjælken: er al lyd slukket, er musikken det også.
 * Ingen Phaser og intet DOM her.
 */
import { load, save, storageKey, type KeyValueStore } from './profil';

/** Musikstykkerne i den rækkefølge, de spilles (filnavn i client/musik uden endelse). Licenser i docs/musik.md. */
export const SPILLELISTE = ['den-smukke-skov', 'riget', 'paa-opdagelse', 'haeren'] as const;

/** Musikkens styrke i forhold til lydeffekter og tale (filerne er selv lagt på -27 LUFS, talen på ca. -18). */
export const MUSIK_STYRKE = 0.6;
/** Styrken, mens talen siger et ord, så ordet altid kan høres. */
export const MUSIK_UNDER_TALE = 0.2;

export const hentMusik = (store: KeyValueStore, spiller: string | null): boolean => load<unknown>(store, storageKey(spiller, 'musik'), true) !== false;

export const gemMusik = (store: KeyValueStore, spiller: string | null, taendt: boolean): boolean => save(store, storageKey(spiller, 'musik'), taendt);

/** Det næste stykke efter `nr` (spillelisten starter forfra). */
export const naesteStykke = (nr: number): number => (nr + 1) % SPILLELISTE.length;
