import { alsText, ausText, datum, monat, type Ladeergebnis, type Partie } from '../logik';
import { SPIELER } from '../werte/staaten';

export const PLAETZE = ['auto', '1', '2', '3'] as const;
export type Platz = (typeof PLAETZE)[number];

export interface Eintrag {
  spieldatum: string;
  einwohner: number;
  startwert: number;
  /** Echte Uhrzeit des Speicherns als Zahl */
  gespeichert: number;
}

const name = (p: Platz) => `eiserne-jahre:stand:${p}`;

/** Gibt einen Fehlertext zurück oder null, wenn alles geklappt hat. */
export function speichere(platz: Platz, p: Partie): string | null {
  const kopf: Eintrag = { spieldatum: datum(monat(p)), einwohner: Math.floor(p.staaten[SPIELER].einwohner), startwert: p.startwert, gespeichert: Date.now() };
  try {
    localStorage.setItem(name(platz), JSON.stringify({ kopf, stand: alsText(p) }));
    return null;
  } catch {
    return 'Speichern hat nicht geklappt. Der Browser erlaubt es nicht oder sein Speicher ist voll.';
  }
}

export function eintrag(platz: Platz): Eintrag | null {
  try {
    const kopf = JSON.parse(localStorage.getItem(name(platz)) ?? 'null')?.kopf;
    return kopf && typeof kopf.gespeichert === 'number' ? kopf : null;
  } catch {
    return null;
  }
}

export function lade(platz: Platz): Ladeergebnis {
  try {
    const roh = localStorage.getItem(name(platz));
    if (!roh) return { ok: false, grund: 'Dieser Speicherplatz ist leer.' };
    return ausText(JSON.parse(roh).stand);
  } catch {
    return { ok: false, grund: 'Der Spielstand ist beschädigt und lässt sich nicht lesen.' };
  }
}

export const neuesterPlatz = (): Platz | null =>
  PLAETZE.map(p => ({ p, e: eintrag(p) })).filter(x => x.e).sort((a, b) => b.e!.gespeichert - a.e!.gespeichert)[0]?.p ?? null;
