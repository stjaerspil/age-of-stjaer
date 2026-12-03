/**
 * En enkel spiller, der spiller en bane af sig selv. Bruges af testene til at spille en hel bane igennem
 * uden browser: arbejdere henter træ og guld, der bygges huse, kaserne og tårne, og soldaterne angriber
 * (vælt borgen) eller forsvarer borgen (hold stand).
 */
import { fjendtlige, SPILLER } from '../core/indhold';
import type { Bygning, Verden } from '../core/verden';

export interface BotValg {
  /** Så mange soldater, før de går til angreb (kun vælt borgen). 16 fra start: med 12 afgjorde tilfældet, om første bane blev vundet. */
  haer?: number;
  arbejdere?: number;
  taarne?: number;
}

export class Spillerbot {
  private ur = 0;
  private naesteSoldat = 0;

  constructor(
    private readonly v: Verden,
    private readonly valg: BotValg = {},
  ) {}

  /** Kaldes hvert trin. Bot'en tænker en gang i sekundet. */
  trin(dt: number): void {
    this.ur -= dt;
    if (this.ur > 0) return;
    this.ur = 1;
    const v = this.v;
    const borg = v.hjerter(SPILLER)[0];
    if (!borg) return;
    const mine = v.figurer.filter((f) => f.hold === SPILLER);
    const arbejdere = mine.filter((f) => v.egenskaber(f).samler);
    const soldater = mine.filter((f) => v.egenskaber(f).angreb);
    const bygninger = v.bygninger.filter((b) => b.hold === SPILLER);
    const har = (navn: string) => bygninger.filter((b) => b.navn === navn);
    const r = v.ressourcer(SPILLER);
    const cx = borg.kol + borg.s / 2;
    const cy = borg.raek + borg.s / 2;

    // Ledige arbejdere henter træ og guld (lige mange af hver).
    let trae = arbejdere.filter((f) => f.ordre.t !== 'hvil' && (f.last?.ressource === 'trae' || f.ur.samler === 0)).length;
    let guld = arbejdere.filter((f) => f.ordre.t !== 'hvil' && (f.last?.ressource === 'guld' || f.ur.samler === 1)).length;
    for (const f of arbejdere) {
      if (f.ordre.t !== 'hvil') continue;
      const slags = trae <= guld ? 'trae' : 'guld';
      const tern = v.findRessource(slags, cx, cy, 30) ?? v.findRessource(slags === 'trae' ? 'guld' : 'trae', cx, cy, 30);
      if (!tern) continue;
      v.saml([f.id], tern[0], tern[1]);
      if (slags === 'trae') trae++;
      else guld++;
    }

    // Flere arbejdere.
    if (arbejdere.length < (this.valg.arbejdere ?? 10) && borg.koe.length === 0) v.traen(borg.id, 'arbejder');

    // Huse, når der er ved at være fyldt.
    const bef = v.befolkning(SPILLER);
    const husIGang = har('hus').some((b) => !b.faerdig);
    if (bef.brugt >= bef.plads - 2 && !husIGang && bef.plads < 60) this.bygNaer('hus', borg);

    // Kaserne og tårne.
    const kaserner = har('kaserne');
    if (kaserner.length === 0) this.bygNaer('kaserne', borg);
    else if (kaserner.some((k) => k.faerdig) && har('taarn').length < (this.valg.taarne ?? 2) && r.trae >= 120) this.bygNaer('taarn', borg);

    // Soldater på skift, men først nok arbejdere.
    const nokArbejdere = arbejdere.length >= (this.valg.arbejdere ?? 10) || r.guld >= 110;
    for (const k of kaserner) {
      if (!k.faerdig || k.koe.length >= 2 || !nokArbejdere) continue;
      const navn = this.naesteSoldat % 3 === 2 ? 'bueskytte' : 'ridder';
      if (v.traen(k.id, navn) === 'ok') this.naesteSoldat++;
    }

    // Vælt borgen: når hæren er stor nok, går den til angreb på den nærmeste fjendeborg.
    if (v.banetype.navn === 'vaelt-borgen') {
      const maal = v.bygninger
        .filter((b) => fjendtlige(SPILLER, b.hold) && v.egenskaber(b).hjerte)
        .sort((a, b) => v.afstand({ x: cx, y: cy }, a) - v.afstand({ x: cx, y: cy }, b))[0];
      const klar = soldater.filter((f) => f.ordre.t === 'hvil');
      if (maal && (soldater.some((f) => f.ordre.t === 'angrib' && f.ur.ude) || soldater.length >= (this.valg.haer ?? 16))) {
        for (const f of klar) f.ur.ude = 1;
        v.angrib(
          klar.map((f) => f.id),
          maal.id,
        );
      }
    }
  }

  /** Byg tæt på borgen, med et tern fri rundt om, så vejene ikke lukkes. */
  private bygNaer(navn: string, borg: Bygning): boolean {
    const v = this.v;
    const d = v.katalog.bygninger.get(navn);
    if (!d || !v.kanBetale(SPILLER, d.pris)) return false;
    const s = d.stoerrelse;
    for (let ring = 3; ring <= 14; ring++) {
      for (let r = borg.raek - ring; r <= borg.raek + ring; r++) {
        for (let k = borg.kol - ring; k <= borg.kol + ring; k++) {
          if (Math.max(Math.abs(k - borg.kol), Math.abs(r - borg.raek)) !== ring) continue;
          if (!this.friRundtOm(k, r, s, navn)) continue;
          const svar = v.byg(SPILLER, navn, k, r);
          if (typeof svar === 'object') return true;
        }
      }
    }
    return false;
  }

  private friRundtOm(kol: number, raek: number, s: number, navn: string): boolean {
    const v = this.v;
    if (!v.kanPlacere(navn, kol, raek)) return false;
    for (let r = raek - 1; r <= raek + s; r++) {
      for (let k = kol - 1; k <= kol + s; k++) {
        if (!v.kort.indenfor(k, r) || v.bygningPaa(k, r)) return false;
        const t = v.kort.hent(k, r);
        if (t !== 'graes' && t !== 'vadested') return false;
      }
    }
    return true;
  }
}
