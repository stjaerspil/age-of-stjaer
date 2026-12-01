import { describe, expect, it } from 'vitest';
import { katalog } from '../content';
import { albumFigurer, hentAlbum, tilAlbum } from './album';
import { memoryStore, storageKey } from './profil';

describe('Samlealbummet', () => {
  it('har alle figurer, barnet kan lave, men ikke fjendens', () => {
    const a = albumFigurer(katalog);
    expect(a).toContain('arbejder');
    expect(a).toContain('ridder');
    expect(a).toContain('trex');
    expect(a).not.toContain('trold');
    expect(a).not.toContain('fjenderidder');
    expect(new Set(a).size).toBe(a.length);
    expect(a[0], 'den billigste først').toBe('arbejder');
  });

  it('en figur dukker op første gang, den er lavet, og huskes pr. profil', () => {
    const s = memoryStore();
    expect(tilAlbum(s, null, 'ridder', katalog)).toBe(true);
    expect(tilAlbum(s, null, 'ridder', katalog)).toBe(false);
    expect([...hentAlbum(s, null)]).toEqual(['ridder']);
    expect(hentAlbum(s, 'abc-123').size, 'en anden profil har sit eget album').toBe(0);
  });

  it('fjendens figurer og ukendte navne kommer ikke i albummet', () => {
    const s = memoryStore();
    expect(tilAlbum(s, null, 'trold', katalog)).toBe(false);
    expect(tilAlbum(s, null, 'findes-ikke', katalog)).toBe(false);
    expect(hentAlbum(s, null).size).toBe(0);
  });

  it('et ødelagt album giver et tomt album', () => {
    const s = memoryStore();
    s.setItem(storageKey(null, 'album'), '{ikke json');
    expect(hentAlbum(s, null).size).toBe(0);
    s.setItem(storageKey(null, 'album'), JSON.stringify(['ridder', 7, null, 'UGYLDIG']));
    expect([...hentAlbum(s, null)]).toEqual(['ridder']);
  });
});
