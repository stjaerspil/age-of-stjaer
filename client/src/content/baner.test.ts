/** De indbyggede baner tjekkes ved hvert byg (npm run build kører denne test). */
import { describe, expect, it } from 'vitest';
import { laesTiled, MAKS_BANE_TEGN } from '../core/bane';
import { validerBane } from '../core/validering';
import { INDBYGGEDE_BANER } from './baner';
import { katalog } from './index';

describe('Indbyggede baner', () => {
  it('der er mindst én bane af hver banetype', () => {
    const typer = new Set(Object.values(INDBYGGEDE_BANER).map((json) => laesTiled(json).bane?.banetype));
    for (const navn of katalog.banetyper.keys()) expect(typer, navn).toContain(navn);
  });

  it.each(Object.entries(INDBYGGEDE_BANER))('%s kan spilles', (navn, json) => {
    expect(navn).toMatch(/^[a-z0-9-]+$/);
    expect(JSON.stringify(json).length).toBeLessThan(MAKS_BANE_TEGN);
    const laest = laesTiled(json);
    expect(laest.fejl).toBeUndefined();
    expect(validerBane(laest.bane!, katalog)).toEqual([]);
  });
});
