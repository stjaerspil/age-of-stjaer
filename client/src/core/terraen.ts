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

export const TERRAEN_REGLER: Record<Terraen, TerraenRegler> = {
  graes: { gaa: true, byg: true },
  skov: { gaa: false, byg: false, ressource: 'trae', maengde: 60 },
  vand: { gaa: false, byg: false },
  vadested: { gaa: true, byg: false },
  bjerg: { gaa: false, byg: false },
  guld: { gaa: false, byg: false, ressource: 'guld', maengde: 400 },
  lava: { gaa: false, byg: false },
};
