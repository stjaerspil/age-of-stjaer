import { describe, expect, it } from 'vitest';
import { Gester, Kamera } from './kamera';
import { screenToTileF, tileToScreen } from './iso';

function nyt(zoom = 1) {
  const k = new Kamera({ kortStoerrelse: 96, minZoom: 0.25, maxZoom: 2, zoom });
  k.visning(1000, 800);
  return k;
}

describe('Kamera', () => {
  it('starter midt på kortet', () => {
    const k = nyt();
    const t = screenToTileF(k.x, k.y);
    expect(t.col).toBeCloseTo(47.5);
    expect(t.row).toBeCloseTo(47.5);
  });

  it('regner frem og tilbage mellem skærm og verden', () => {
    const k = nyt(1.5);
    const w = k.tilVerden(123, 456);
    const s = k.tilSkaerm(w.x, w.y);
    expect(s.x).toBeCloseTo(123);
    expect(s.y).toBeCloseTo(456);
  });

  it('trækker kortet med fingeren', () => {
    const k = nyt(2);
    const foer = k.tilVerden(500, 400);
    k.flyt(100, -40);
    const efter = k.tilSkaerm(foer.x, foer.y);
    expect(efter.x).toBeCloseTo(600);
    expect(efter.y).toBeCloseTo(360);
  });

  it('zoomer omkring et punkt og holder det fast', () => {
    const k = nyt();
    const w = k.tilVerden(200, 300);
    k.zoomOmkring(200, 300, 1.5);
    expect(k.zoom).toBeCloseTo(1.5);
    const s = k.tilSkaerm(w.x, w.y);
    expect(s.x).toBeCloseTo(200);
    expect(s.y).toBeCloseTo(300);
  });

  it('holder zoom inden for grænserne', () => {
    const k = nyt();
    k.zoomOmkring(500, 400, 100);
    expect(k.zoom).toBe(2);
    k.zoomOmkring(500, 400, 0.0001);
    expect(k.zoom).toBe(0.25);
  });

  it('lader ikke skærmens midte forlade kortet', () => {
    const k = nyt();
    k.flyt(1e6, 1e6);
    const t = screenToTileF(k.x, k.y);
    expect(t.col).toBeGreaterThanOrEqual(-0.5 - 1e-9);
    expect(t.row).toBeGreaterThanOrEqual(-0.5 - 1e-9);
    k.flyt(-1e7, -1e7);
    const u = screenToTileF(k.x, k.y);
    expect(u.col).toBeLessThanOrEqual(95.5 + 1e-9);
    expect(u.row).toBeLessThanOrEqual(95.5 + 1e-9);
  });

  it('knib flytter og zoomer på samme tid', () => {
    const k = nyt();
    const w = k.tilVerden(400, 400);
    k.knib({ x: 400, y: 400 }, { x: 450, y: 380 }, 1.25);
    expect(k.zoom).toBeCloseTo(1.25);
    const s = k.tilSkaerm(w.x, w.y);
    expect(s.x).toBeCloseTo(450);
    expect(s.y).toBeCloseTo(380);
  });

  it('glider efter et sving og går i stå', () => {
    const k = nyt();
    const x0 = k.x;
    k.glid(-1000, 0);
    expect(k.glider).toBe(true);
    let n = 0;
    while (k.opdater(1 / 60) && n < 1000) n++;
    expect(k.glider).toBe(false);
    expect(k.x).toBeGreaterThan(x0 + 100);
    expect(n).toBeLessThan(200); // under 3-4 sekunder
  });

  it('udsnittet passer til skærmen og zoom', () => {
    const k = nyt(2);
    const u = k.udsnit();
    expect(u.hoejre - u.venstre).toBeCloseTo(500);
    expect(u.bund - u.top).toBeCloseTo(400);
  });
});

describe('Gester', () => {
  function nye() {
    const k = nyt();
    return { k, g: new Gester(k, 10) };
  }

  it('et kort tryk er et tryk og flytter ikke kortet', () => {
    const { k, g } = nye();
    const x = k.x;
    g.ned(1, 300, 300, 0);
    g.flyt(1, 304, 303, 50);
    expect(g.op(1, 304, 303, 120)).toEqual({ tryk: { x: 304, y: 303 } });
    expect(k.x).toBe(x);
  });

  it('træk med én finger flytter kortet præcis med fingeren og er ikke et tryk', () => {
    const { k, g } = nye();
    const w = k.tilVerden(300, 300);
    g.ned(1, 300, 300, 0);
    g.flyt(1, 320, 300, 16);
    g.flyt(1, 400, 350, 32);
    const s = k.tilSkaerm(w.x, w.y);
    expect(s.x).toBeCloseTo(400);
    expect(s.y).toBeCloseTo(350);
    expect(g.op(1, 400, 350, 500)).toBeNull();
    expect(k.glider).toBe(false); // holdt stille før slip: intet glid
  });

  it('et hurtigt sving får kortet til at glide', () => {
    const { k, g } = nye();
    g.ned(1, 300, 300, 0);
    for (let i = 1; i <= 5; i++) g.flyt(1, 300 + i * 30, 300, i * 16);
    g.op(1, 450, 300, 90);
    expect(k.glider).toBe(true);
  });

  it('knib med to fingre zoomer og er ikke et tryk', () => {
    const { k, g } = nye();
    g.ned(1, 400, 400, 0);
    g.ned(2, 600, 400, 5);
    g.flyt(2, 700, 400, 20); // afstand 200 -> 300
    expect(k.zoom).toBeCloseTo(1.5);
    expect(g.op(2, 700, 400, 40)).toBeNull();
    expect(g.op(1, 400, 400, 60)).toBeNull();
    expect(k.glider).toBe(false);
  });

  it('den sidste finger efter et knib trækker videre uden at hoppe', () => {
    const { k, g } = nye();
    g.ned(1, 400, 400, 0);
    g.ned(2, 600, 400, 5);
    g.op(2, 600, 400, 30);
    const w = k.tilVerden(400, 400);
    g.flyt(1, 430, 400, 50);
    const s = k.tilSkaerm(w.x, w.y);
    expect(s.x).toBeCloseTo(430);
  });

  it('musehjulet zoomer omkring musen', () => {
    const { k, g } = nye();
    const w = k.tilVerden(100, 100);
    g.hjul(100, 100, -100);
    expect(k.zoom).toBeGreaterThan(1);
    const s = k.tilSkaerm(w.x, w.y);
    expect(s.x).toBeCloseTo(100);
  });

  it('en finger, der forsvinder, giver hverken tryk eller glid', () => {
    const { k, g } = nye();
    g.ned(1, 300, 300, 0);
    g.annuller(1);
    expect(g.op(1, 300, 300, 10)).toBeNull();
    expect(k.glider).toBe(false);
    expect(g.antalFingre).toBe(0);
  });

  it('flytter tern fra skærm til kort', () => {
    const k = nyt();
    const p = tileToScreen(10, 20);
    k.centrer(p.x, p.y);
    const w = k.tilVerden(500, 400);
    const t = screenToTileF(w.x, w.y);
    expect(t.col).toBeCloseTo(10);
    expect(t.row).toBeCloseTo(20);
  });
});
