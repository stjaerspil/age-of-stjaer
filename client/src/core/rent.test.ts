/** client/src/core må ikke kende Phaser, DOM, visningen eller indholdet. Så kan den køre og testes uden browser. */
import { describe, expect, it } from 'vitest';

const kilder = import.meta.glob<string>(['./*.ts', '!./*.test.ts', '!./testhjaelp.ts'], { query: '?raw', import: 'default', eager: true });

describe('core er ren spillogik', () => {
  it.each(Object.entries(kilder))('%s importerer ikke Phaser, visningen eller indholdet og bruger ikke DOM', (fil, raa) => {
    const kode = raa.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    const importer = [...kode.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]);
    for (const i of importer) expect(i, `${fil} importerer ${i}`).toMatch(/^\.\/[a-z]+$/);
    expect(kode).not.toMatch(/\b(window|document|import\.meta)\b|\bphaser\b/i);
  });

  it('har fundet kernens filer', () => {
    expect(Object.keys(kilder)).toContain('./verden.ts');
  });
});
