/**
 * Baggrundsmusikken (client/musik, CC0, se docs/musik.md) og dens knap i topbjælken.
 *
 * - Musikken går gennem lydspillerens Web Audio, så styrken kan sættes (også på iPad, hvor <audio>.volume ikke virker).
 *   Filen streames af et <audio>-element, så et langt stykke ikke skal pakkes ud i hukommelsen.
 * - Den starter først ved et tryk (iPad), spiller stykkerne efter hinanden og dæmpes, mens talen siger et ord.
 * - Knappen 🎵 slår kun musikken fra. Højttaleren i topbjælken slår al lyd fra, også musikken.
 * - Valget huskes pr. profil (core/musik.ts). Når siden er skjult (appskift), holder musikken pause.
 */
import { gemMusik, hentMusik, MUSIK_STYRKE, MUSIK_UNDER_TALE, naesteStykke, SPILLELISTE } from '../core/musik';
import type { KeyValueStore } from '../core/profil';
import { lydspiller } from './lydspiller';

const FILER: Record<string, string> = Object.fromEntries(
  Object.entries(import.meta.glob<string>('../../musik/*.mp3', { eager: true, query: '?no-inline', import: 'default' })).map(([sti, url]) => [
    sti.split('/').at(-1)!.replace(/\.mp3$/, ''),
    url,
  ]),
);

class Musik {
  private lager: KeyValueStore | null = null;
  private spiller: () => string | null = () => null;
  private lyd: HTMLAudioElement | null = null;
  private styrke: GainNode | null = null;
  private nr = 0;
  private knap: HTMLButtonElement | null = null;
  private dykTil = 0;

  /** Kobl musikken til profilens lager og lyt efter tryk (iPad giver først lyd efter et tryk). */
  start(lager: KeyValueStore, spiller: () => string | null): void {
    this.lager = lager;
    this.spiller = spiller;
    const vaek = () => this.opdater();
    window.addEventListener('pointerdown', vaek, true);
    window.addEventListener('touchend', vaek, true);
    document.addEventListener('visibilitychange', vaek);
    lydspiller.vedTale = (sek) => this.dyk(sek);
    this.visKnap();
  }

  /** Skal musikken spille lige nu? */
  get taendt(): boolean {
    return !!this.lager && hentMusik(this.lager, this.spiller());
  }

  get spillerNu(): boolean {
    return !!this.lyd && !this.lyd.paused;
  }

  /** Start eller stop musikken efter knappen, højttaleren og om siden kan ses. */
  opdater(): void {
    this.visKnap();
    const skal = this.taendt && !lydspiller.slukket && document.visibilityState !== 'hidden';
    if (!skal) {
      this.lyd?.pause();
      return;
    }
    const c = lydspiller.vaek();
    if (!c) return;
    if (!this.lyd) {
      const a = new Audio();
      a.preload = 'auto';
      a.addEventListener('playing', () => this.visKnap());
      a.addEventListener('pause', () => this.visKnap());
      a.addEventListener('ended', () => {
        this.nr = naesteStykke(this.nr);
        this.saetStykke();
        void a.play().catch(() => undefined);
      });
      try {
        const src = c.createMediaElementSource(a);
        this.styrke = c.createGain();
        this.styrke.gain.value = MUSIK_STYRKE;
        src.connect(this.styrke).connect(lydspiller.udgang!);
      } catch {
        a.volume = MUSIK_STYRKE * 0.8;
      }
      this.lyd = a;
      this.saetStykke();
    }
    if (this.lyd.paused) void this.lyd.play().catch(() => undefined);
  }

  private saetStykke(): void {
    const url = FILER[SPILLELISTE[this.nr]];
    if (this.lyd && url) this.lyd.src = url;
  }

  /** Dæmp musikken, mens talen siger et ord (sek lang), og skru langsomt op igen bagefter. */
  private dyk(sek: number): void {
    const g = this.styrke;
    const c = g?.context;
    if (!g || !c) return;
    const nu = c.currentTime;
    this.dykTil = Math.max(this.dykTil, nu + sek);
    g.gain.cancelScheduledValues(nu);
    g.gain.setValueAtTime(g.gain.value, nu);
    g.gain.linearRampToValueAtTime(MUSIK_UNDER_TALE, nu + 0.15);
    g.gain.setValueAtTime(MUSIK_UNDER_TALE, this.dykTil);
    g.gain.linearRampToValueAtTime(MUSIK_STYRKE, this.dykTil + 0.8);
  }

  /** Knappen 🎵 i topbjælken, ved siden af højttaleren. */
  lavKnap(top: HTMLElement): void {
    if (this.knap) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sj-btn aos-musik';
    b.dataset.testid = 'musik';
    b.setAttribute('aria-label', 'Musik');
    const ikon = document.createElement('span');
    ikon.setAttribute('aria-hidden', 'true');
    ikon.textContent = '🎵';
    b.append(ikon);
    b.addEventListener('click', () => {
      if (this.lager) gemMusik(this.lager, this.spiller(), !this.taendt);
      lydspiller.spil('tryk');
      this.opdater();
    });
    const lydKnap = top.querySelector('[data-testid="sound"]');
    if (lydKnap) lydKnap.after(b);
    else top.append(b);
    // Højttaleren slår også musikken fra og til.
    lydKnap?.addEventListener('click', () => this.opdater());
    this.knap = b;
    this.visKnap();
  }

  private visKnap(): void {
    const til = this.taendt && !lydspiller.slukket;
    this.knap?.setAttribute('aria-pressed', til ? 'true' : 'false');
    document.body.dataset.musik = til ? (this.spillerNu ? 'spiller' : 'til') : 'fra';
  }
}

export const musik = new Musik();
