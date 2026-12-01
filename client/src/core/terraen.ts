/**
 * Hvad hvert slags terræn betyder for spillet: hvem kan gå der, kan man bygge der, og giver det træ eller guld.
 * Ingen Phaser og intet DOM her.
 */
import type { Terraen } from './kort';

export type Ressource = 'trae' | 'guld';
export const RESSOURCER: readonly Ressource[] = ['trae', 'guld'];

export interface TerraenRegler {
  /** Figurer, der går, kan gå her. */
  gaa: boolean;
  /** Bygninger kan stå her (bygningen kan selv begrænse det yderligere). */
  byg: boolean;
  /** Ternet giver træ eller guld, til det er tomt. Så bliver det til græs. */
  ressource?: Ressource;
  /** Hvor meget et fuldt tern giver. */
  maengde?: number;
}

/** Kan et skib sejle her? Skibe sejler på vandet og over vadesteder. */
export const kanSejle = (t: Terraen): boolean => t === 'vand' || t === 'vadested';

/** Ligger der vand lige op ad bygningens sider (ikke hjørnerne)? Havnen skal, så skibene kan komme ud. */
export function vedVand(kort: { indenfor(k: number, r: number): boolean; hent(k: number, r: number): Terraen }, kol: number, raek: number, s: number): boolean {
  const vand = (k: number, r: number) => kort.indenfor(k, r) && kort.hent(k, r) === 'vand';
  for (let i = 0; i < s; i++) {
    if (vand(kol + i, raek - 1) || vand(kol + i, raek + s) || vand(kol - 1, raek + i) || vand(kol + s, raek + i)) return true;
  }
  return false;
}

export const TERRAEN_REGLER: Record<Terraen, TerraenRegler> = {
  graes: { gaa: true, byg: true },
  skov: { gaa: false, byg: false, ressource: 'trae', maengde: 60 },
  vand: { gaa: false, byg: false },
  vadested: { gaa: true, byg: false },
  bjerg: { gaa: false, byg: false },
  guld: { gaa: false, byg: false, ressource: 'guld', maengde: 400 },
  lava: { gaa: false, byg: false },
};
