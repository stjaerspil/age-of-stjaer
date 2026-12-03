/**
 * Broen til Stjær Spillet (portalen). Spillet ligger på portalens domæne under /spil/aos/ (se docs/spil-regler.md i
 * stjaerspil/mini-games), så portalen hentes med sti fra roden. Login ejes af portalen, og dens SDK bruger cookien. Spillet har ikke sit eget login og skal altid kunne spilles uden,
 * også når portalen er nede eller langsom.
 */
/** Portalens hjælper `Stjaer`. Den finder selv spillets navn ud fra stien. */
const SDK = '/sdk/stjaer.js';

/** Portalens adresse (samme domæne som spillet). Billeder fra portalen må kun komme herfra. */
export const portalAdresse = (): string => window.Stjaer?.portal ?? location.origin;

export interface Player {
  id: string;
  avatar: string;
  avatarEmoji: string;
  avatarName: string;
  name: string | null;
  isAdult: boolean;
}

export interface Mig {
  loggedIn: boolean;
  player: Player | null;
  roles?: string[];
}

export const NO_PLAYER: Mig = { loggedIn: false, player: null, roles: [] };

declare global {
  interface Window {
    Stjaer?: {
      portal: string;
      mig(): Promise<Mig>;
      logInd(): void;
      skiftSpiller(): void;
      hent(type?: string): Promise<{ items: unknown[] }>;
      hentEn(id: string): Promise<{ data?: unknown }>;
      gem(type: string, title: string, data: unknown, preview?: string): Promise<unknown>;
    };
    StjaerUI?: { start(top: HTMLElement): Promise<Mig> };
    StjaerLyd?: { tryk(): void; plop(): void; rigtigt(): void; forkert(): void; sluk(off: boolean): void; erSlukket(): boolean };
  }
}

/** Hent portalens SDK. Er portalen nede eller langsom, går vi videre uden. */
function loadSdk(timeoutMs: number): Promise<void> {
  return new Promise((done) => {
    if (window.Stjaer) return done();
    const s = document.createElement('script');
    s.src = SDK;
    s.onload = s.onerror = () => done();
    window.setTimeout(done, timeoutMs);
    document.head.appendChild(s);
  });
}

/** Tegn den fælles topbjælke (hjem, lyd, spillerens figur eller log ind) og find ud af, hvem der spiller. */
export async function startTopBar(top: HTMLElement): Promise<Mig> {
  await loadSdk(3000);
  if (!window.StjaerUI) return NO_PLAYER;
  try {
    return await window.StjaerUI.start(top);
  } catch {
    return NO_PLAYER;
  }
}

// ---------- Fælles baner (fase 10): portalens indholdslager ----------

/** En fejl fra portalen med HTTP-status (0: ingen forbindelse eller ingen SDK). */
export class PortalFejl extends Error {
  constructor(readonly status: number) {
    super(`Portalen svarede ${status}`);
  }
}

function sdk(): NonNullable<Window['Stjaer']> {
  if (!window.Stjaer) throw new PortalFejl(0);
  return window.Stjaer;
}

async function kald<T>(f: () => Promise<T>): Promise<T> {
  try {
    return await f();
  } catch (e) {
    const status = (e as { status?: unknown })?.status;
    throw new PortalFejl(typeof status === 'number' ? status : 0);
  }
}

/** Banerne i portalen (godkendte fra alle og spillerens egne), som portalen sender dem. */
export function hentPortalBaner(type: string): Promise<unknown[]> {
  return kald(async () => (await sdk().hent(type)).items ?? []);
}

/** Én bane med data. */
export function hentPortalBane(id: string): Promise<unknown> {
  return kald(async () => (await sdk().hentEn(id)).data);
}

/** Gem en ny bane i portalen (den venter på godkendelse). Giver portalens svar. */
export function gemPortalBane(type: string, titel: string, data: unknown, billede: string): Promise<unknown> {
  return kald(() => sdk().gem(type, titel, data, billede));
}

/** Til portalens login (eller valg af spiller), og tilbage til spillet bagefter. */
export function logInd(mig: Mig): void {
  const s = window.Stjaer;
  if (!s) return;
  if (mig.loggedIn) s.skiftSpiller();
  else s.logInd();
}
