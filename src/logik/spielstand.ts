import { GEBAEUDE } from '../werte/gebaeude';
import { STAATEN } from '../werte/staaten';
import { GESETZLISTE, gesetzwerte, GRUPPENLISTE, PARTEILISTE } from '../werte/politik';
import { WARENLISTE } from '../werte/waren';
import { FELDER } from './felder';
import { VERSION } from './partie';
import type { Partie, Politik } from './typen';

export const alsText = (p: Partie): string => JSON.stringify(p);

export type Ladeergebnis = { ok: true; partie: Partie } | { ok: false; grund: string };

/** Liest einen Spielstand und prüft ihn, bevor das Spiel damit weiterrechnet. */
export function ausText(text: string): Ladeergebnis {
  let roh: Partie;
  try {
    roh = JSON.parse(text);
  } catch {
    return { ok: false, grund: 'Der Spielstand ist beschädigt und lässt sich nicht lesen.' };
  }
  if (!roh || typeof roh !== 'object') return { ok: false, grund: 'Das ist kein Spielstand.' };
  if (roh.version !== VERSION) return { ok: false, grund: 'Der Spielstand stammt aus einer anderen Version des Spiels.' };
  return istHeil(roh) ? { ok: true, partie: roh } : { ok: false, grund: 'Der Spielstand ist unvollständig.' };
}

function istHeil(p: Partie): boolean {
  const zahl = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
  const karte = (a: unknown) => Array.isArray(a) && a.length === FELDER && a.every(zahl);
  const feld = (f: unknown) => zahl(f) && Number.isInteger(f) && f >= 0 && f < FELDER;
  const politikHeil = (q: Politik) => GRUPPENLISTE.every(g => zahl(q.stimmung[g]) && Array.isArray(q.gruende[g])) && PARTEILISTE.every(x => zahl(q.sitze[x]))
    && GESETZLISTE.every(g => !!gesetzwerte(g).stufen[q.gesetze[g]]) && [q.zustimmung, q.wahl, q.glaubwuerdig, q.streik].every(zahl) && Array.isArray(q.zeitung) && Array.isArray(q.zusagen) && q.verlauf.every(zahl);
  const pfad = (a: unknown) => Array.isArray(a) && a.every(feld);
  try {
    return [p.startwert, p.zufall, p.takt, p.nummer, p.kartenstand].every(zahl)
      && [p.gelaende, p.rohstoff, p.besitz, p.bebaut, p.weg].every(karte)
      && Array.isArray(p.meldungen)
      && p.staaten.length === STAATEN.length
      && p.staaten.every(s => zahl(s.geld) && zahl(s.einwohner) && zahl(s.hunger) && WARENLISTE.every(w => zahl(s.vorrat[w])) && !!p.gebaeude[s.sitz] && !!s.buch && !!s.vormonat && politikHeil(s.politik))
      && Object.values(p.gebaeude).every(g => g.typ in GEBAEUDE && feld(g.feld) && p.bebaut[g.feld] === g.nr && !!p.staaten[g.staat] && pfad(g.pfad))
      && Object.values(p.traeger).every(t => t.pfad.length > 0 && pfad(t.pfad) && zahl(t.pos) && Array.isArray(t.last) && !!p.staaten[t.staat]);
  } catch {
    return false;
  }
}
