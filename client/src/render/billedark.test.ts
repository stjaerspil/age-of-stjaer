/**
 * Den endelige grafik i indholdets mapper (content/<slags>/<ting>/grafik/*.svg) følger reglerne,
 * så den kan samles på billedarket og lægges rigtigt på kortet.
 */
import { describe, expect, it } from 'vitest';
import { katalog } from '../content';
import { alleVektorer, figurFil, laesVektor } from './billedark';
import { TILE_H, TILE_W } from './iso';

const vektorer = alleVektorer();
const fra = (slags: string) => vektorer.filter((v) => v.navn.startsWith(slags + '/'));
const ting = (slags: string) => [...new Set(fra(slags).map((v) => v.navn.split('/')[1]))];

describe('Vektortegningerne', () => {
  it('der er endelig grafik til mindst én bygning, én figur og ét landskab (fase 5)', () => {
    expect(ting('bygninger').length).toBeGreaterThan(0);
    expect(ting('figurer').length).toBeGreaterThan(0);
    expect(ting('landskaber')).toContain('skoven');
  });

  it.each(vektorer.map((v) => [v.navn, v] as const))('%s er en ren tegning uden noget udefra', (_navn, v) => {
    expect(v.navn).toMatch(/^(bygninger|figurer|landskaber)\/[a-z0-9-]+\/[a-z0-9-]+$/);
    // Kun vektorer: ingen scripts, billeder, links, indlejret CSS eller noget, der hentes udefra (streng CSP).
    expect(v.svg).not.toMatch(/<script|<image|<foreignObject|<style|\shref=|xlink:|\sstyle=|url\(|https?:\/\/(?!www\.w3\.org\/2000\/svg)/i);
    expect(v.bredde).toBeLessThanOrEqual(400);
    expect(v.hoejde).toBeLessThanOrEqual(400);
  });

  it('afviser en tegning uden viewBox', () => {
    expect(() => laesVektor('x', '<svg width="10" height="10"></svg>')).toThrow(/viewBox/);
    expect(laesVektor('x', '<svg viewBox="-5 -10 20 30"></svg>')).toMatchObject({ venstre: -5, top: -10, bredde: 20, hoejde: 30 });
  });

  it.each(ting('bygninger'))('bygningen %s findes, hedder som sin mappe og dækker sin grund', (navn) => {
    const d = katalog.bygninger.get(navn);
    expect(d, `ukendt bygning ${navn}`).toBeDefined();
    const v = vektorer.find((x) => x.navn === `bygninger/${navn}/${navn}`);
    expect(v, `mangler grafik/${navn}.svg`).toBeDefined();
    // Ankeret er det øverste hjørne af første tern: grunden går fra -s*32 til s*32 i bredden og 0 til s*32 i højden.
    const s = d!.stoerrelse;
    expect(v!.venstre).toBeLessThanOrEqual((-s * TILE_W) / 2);
    expect(v!.venstre + v!.bredde).toBeGreaterThanOrEqual((s * TILE_W) / 2);
    expect(v!.top + v!.hoejde).toBeGreaterThanOrEqual(s * TILE_H);
  });

  it.each(ting('figurer'))('figuren %s findes og kan stå og gå', (navn) => {
    expect(katalog.figurer.get(navn), `ukendt figur ${navn}`).toBeDefined();
    const filer = new Set(fra('figurer').filter((v) => v.navn.split('/')[1] === navn).map((v) => v.navn.split('/')[2]));
    for (const f of ['staa', 'gaa-0', 'gaa-1', 'gaa-2', 'gaa-3']) expect(filer, `mangler ${f}.svg`).toContain(f);
    for (const f of filer) expect(f).toMatch(/^((trae|guld)-)?(staa|gaa-[0-3]|arbejd-[01]|slaa-[01])$/);
  });

  it.each(ting('landskaber'))('landskabet %s findes og har jord til alt sit terræn', (navn) => {
    const l = katalog.landskaber.get(navn);
    expect(l, `ukendt landskab ${navn}`).toBeDefined();
    const filer = new Set(fra('landskaber').filter((v) => v.navn.split('/')[1] === navn).map((v) => v.navn.split('/')[2]));
    for (const t of l!.terraen) {
      expect(filer).toContain(`jord-${t}-0`);
      expect(filer).toContain(`jord-${t}-1`);
    }
  });
});

describe('figurFil', () => {
  const alle = new Set(['staa', 'gaa-0', 'gaa-1', 'gaa-2', 'gaa-3', 'arbejd-0', 'arbejd-1', 'trae-staa', 'trae-gaa-2']);
  const findes = (f: string) => alle.has(f);

  it('vælger billedet i bevægelsen og går rundt', () => {
    expect(figurFil('gaa', 0, undefined, findes)).toBe('gaa-0');
    expect(figurFil('gaa', 7, undefined, findes)).toBe('gaa-3');
    expect(figurFil('arbejd', 3, undefined, findes)).toBe('arbejd-1');
    expect(figurFil('staa', 5, undefined, findes)).toBe('staa');
  });

  it('bruger den nærmeste tegning, der findes', () => {
    expect(figurFil('slaa', 0, undefined, findes)).toBe('arbejd-0');
    expect(figurFil('gaa', 2, 'trae', findes)).toBe('trae-gaa-2');
    expect(figurFil('gaa', 1, 'trae', findes)).toBe('trae-staa');
    expect(figurFil('gaa', 1, 'guld', findes)).toBe('staa');
    expect(figurFil('gaa', 1, undefined, () => false)).toBeUndefined();
  });
});
