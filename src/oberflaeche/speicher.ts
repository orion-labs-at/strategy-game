import type { Ergebnis, Spiel } from '../schnittstelle';

export const PLAETZE = ['auto', '1', '2', '3'] as const;
export type Platz = (typeof PLAETZE)[number];

export interface Eintrag {
  spieldatum: string;
  /** Fehlt bei Ständen aus Etappe 2 */
  staat?: string;
  einwohner: number;
  startwert: number;
  /** Echte Uhrzeit des Speicherns als Zahl */
  gespeichert: number;
}

/** Passt auf `window.localStorage`. Tests reichen eine eigene Ablage herein. */
export type Ablage = Pick<Storage, 'getItem' | 'setItem'>;

const name = (p: Platz) => `eiserne-jahre:stand:${p}`;

/** Gibt einen Fehlertext zurück oder null, wenn alles geklappt hat. */
export function speichere(platz: Platz, spiel: Spiel, ablage?: Ablage): string | null {
  const l = spiel.lage(), kopf: Eintrag = { spieldatum: l.zeit.datum, staat: l.staat.name, einwohner: Math.floor(l.staat.einwohner), startwert: l.startwert, gespeichert: Date.now() };
  try {
    (ablage ?? localStorage).setItem(name(platz), JSON.stringify({ kopf, stand: spiel.speichern() }));
    return null;
  } catch {
    return 'Speichern hat nicht geklappt. Der Browser erlaubt es nicht oder sein Speicher ist voll.';
  }
}

export function eintrag(platz: Platz, ablage?: Ablage): Eintrag | null {
  try {
    const kopf = JSON.parse((ablage ?? localStorage).getItem(name(platz)) ?? 'null')?.kopf;
    return kopf && typeof kopf.gespeichert === 'number' ? kopf : null;
  } catch {
    return null;
  }
}

/** Lädt in das laufende Spiel. Schlägt es fehl, läuft die bisherige Partie weiter. */
export function lade(platz: Platz, spiel: Spiel, ablage?: Ablage): Ergebnis {
  let stand: string;
  try {
    const roh = (ablage ?? localStorage).getItem(name(platz));
    if (!roh) return { ok: false, grund: 'Dieser Speicherplatz ist leer.' };
    stand = JSON.parse(roh).stand;
  } catch {
    return { ok: false, grund: 'Der Spielstand ist beschädigt und lässt sich nicht lesen.' };
  }
  return spiel.laden(stand);
}

export const neuesterPlatz = (): Platz | null =>
  PLAETZE.map(p => ({ p, e: eintrag(p) })).filter(x => x.e).sort((a, b) => b.e!.gespeichert - a.e!.gespeichert)[0]?.p ?? null;
