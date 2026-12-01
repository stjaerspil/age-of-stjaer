import { describe, expect, it } from 'vitest';
import { Kort, lavProevekort, STANDARD_STOERRELSE, tilfaeldig } from './kort';

describe('Kort', () => {
  it('har n x n tern og starter med græs', () => {
    const k = new Kort(5);
    expect(k.stoerrelse).toBe(5);
    expect(k.hent(4, 4)).toBe('graes');
    expect(k.optael().graes).toBe(25);
  });

  it('husker terræn pr. tern', () => {
    const k = new Kort(4);
    k.saet(1, 2, 'vand');
    expect(k.hent(1, 2)).toBe('vand');
    expect(k.hent(2, 1)).toBe('graes');
  });

  it('afviser tern uden for kortet og mærkelige størrelser', () => {
    const k = new Kort(4);
    expect(k.indenfor(4, 0)).toBe(false);
    expect(k.indenfor(-1, 0)).toBe(false);
    expect(k.indenfor(1.5, 0)).toBe(false);
    expect(() => k.hent(4, 0)).toThrow();
    expect(() => k.saet(0, -1, 'skov')).toThrow();
    expect(() => new Kort(0)).toThrow();
    expect(() => new Kort(2.5)).toThrow();
  });
});

describe('tilfaeldig', () => {
  it('giver samme tal for samme frø, og tal mellem 0 og 1', () => {
    const a = tilfaeldig(42);
    const b = tilfaeldig(42);
    for (let i = 0; i < 100; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe('lavProevekort', () => {
  const kort = lavProevekort();

  it('er 96 x 96 tern som standard', () => {
    expect(STANDARD_STOERRELSE).toBe(96);
    expect(kort.stoerrelse).toBe(96);
  });

  it('er det samme hver gang', () => {
    const igen = lavProevekort();
    for (let r = 0; r < 96; r++) for (let k = 0; k < 96; k++) expect(igen.hent(k, r)).toBe(kort.hent(k, r));
  });

  it('er en skov med græs, flod, vadesteder, bjerge og guld', () => {
    const t = kort.optael();
    const alle = 96 * 96;
    expect(t.graes / alle).toBeGreaterThan(0.3);
    expect(t.skov / alle).toBeGreaterThan(0.15);
    expect(t.vand).toBeGreaterThan(150);
    expect(t.vadested).toBeGreaterThan(0);
    expect(t.bjerg).toBeGreaterThan(10);
    expect(t.guld).toBeGreaterThan(5);
  });

  it('har en lysning midt på kortet', () => {
    expect(kort.hent(48, 48)).toBe('graes');
  });

  it('kan laves i andre størrelser', () => {
    expect(lavProevekort(24).stoerrelse).toBe(24);
    expect(() => lavProevekort(12)).not.toThrow();
  });
});
