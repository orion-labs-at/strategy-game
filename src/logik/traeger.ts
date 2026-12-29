import { BETRIEB, TRAEGER } from '../werte/wirtschaft';
import { gebaeudeWerte } from '../werte/gebaeude';
import { SCHRITT_SEKUNDEN } from '../werte/zeit';
import { eintraege } from './kennzahlen';
import type { Gebaeude, Ladung, Partie, Traeger } from './typen';
import { wegDurchsGelaende } from './wegsuche';

export function schickeTraeger(p: Partie, t: Omit<Traeger, 'nr' | 'pos'>): Traeger {
  const neu: Traeger = { nr: ++p.nummer, pos: 0, ...t };
  p.traeger[neu.nr] = neu;
  return neu;
}

const lagerBereit = (p: Partie, nr: number, staat: number): boolean => {
  const g = p.gebaeude[nr];
  return !!g && g.staat === staat && !g.bau && !!gebaeudeWerte(g.typ).lager;
};

/** Ein Schritt für einen Träger. Waren wechseln den Besitzer nur bei der Ankunft. */
export function traegerSchritt(p: Partie, t: Traeger): void {
  if (t.zumLager && !lagerBereit(p, t.lager, t.staat) && !leiteUm(p, t)) return;
  const ende = t.pfad.length - 1;
  t.pos = Math.min(ende, t.pos + TRAEGER.tempo * SCHRITT_SEKUNDEN);
  if (t.pos < ende) return;
  if (t.zumLager) amLager(p, t); else amZiel(p, t);
}

function amLager(p: Partie, t: Traeger): void {
  const s = p.staaten[t.staat], heim = p.gebaeude[t.heim];
  for (const l of t.last) {
    s.vorrat[l.ware] += l.menge;
    if (t.zweck !== 'betrieb') continue;
    s.buch.zu[l.ware] += l.menge;
    if (l.ware === 'gueter') s.zaehler.gueter += l.menge;
  }
  t.last = [];
  if (t.zweck !== 'betrieb' || !heim) {
    delete p.traeger[t.nr];
    return;
  }
  // Rohstoffe für den Betrieb gleich mitnehmen
  for (const [ware, menge] of bedarf(heim)) {
    const nimm = Math.min(menge, Math.floor(s.vorrat[ware]));
    if (nimm < 1) continue;
    s.vorrat[ware] -= nimm;
    s.buch.ab[ware] += nimm;
    t.last.push({ ware, menge: nimm });
  }
  const hier = t.pfad[t.pfad.length - 1];
  const direkt = heim.pfad[heim.pfad.length - 1] === hier;
  t.pfad = direkt ? [...heim.pfad].reverse() : wegDurchsGelaende(p, hier, f => f === heim.feld) ?? [hier, heim.feld];
  t.pos = 0;
  t.zumLager = false;
}

function amZiel(p: Partie, t: Traeger): void {
  const heim = p.gebaeude[t.heim];
  if (t.zweck === 'bau') {
    for (const l of t.last) heim.bau!.geliefert += l.menge;
    t.last = [];
    kehreUm(t);
    return;
  }
  for (const l of t.last) heim.eingang[l.ware] = (heim.eingang[l.ware] ?? 0) + l.menge;
  heim.traeger = 0;
  delete p.traeger[t.nr];
}

function kehreUm(t: Traeger): void {
  t.pos = t.pfad.length - 1 - t.pos;
  t.pfad = [...t.pfad].reverse();
  t.zumLager = !t.zumLager;
}

/** Das Ziel-Lager steht nicht mehr: vom nächsten Feld aus zum nächstgelegenen anderen Lager. */
function leiteUm(p: Partie, t: Traeger): boolean {
  const k = Math.ceil(t.pos), feld = t.pfad[k];
  const istZiel = (f: number) => lagerBereit(p, p.bebaut[f], t.staat);
  const weg = istZiel(feld) ? [feld] : wegDurchsGelaende(p, feld, istZiel);
  if (!weg) {
    // Kommt erst vor, wenn ein Staat kein Lager mehr hat. Dann gibt es auch niemanden mehr zu beliefern.
    delete p.traeger[t.nr];
    return false;
  }
  t.lager = p.bebaut[weg[weg.length - 1]];
  t.pfad = k ? [t.pfad[k - 1], ...weg] : weg;
  t.pos = k ? t.pos - (k - 1) : 0;
  return true;
}

/**
 * Ein Gebäude verschwindet: Seine Träger bringen ihre Last ins Lager zurück.
 * Gibt zurück, welches Baumaterial noch unterwegs zur Baustelle war.
 */
export function widerrufe(p: Partie, g: Gebaeude): Ladung[] {
  const unterwegs: Ladung[] = [];
  for (const t of Object.values(p.traeger)) {
    if (t.heim !== g.nr) continue;
    if (t.zweck === 'bau') unterwegs.push(...t.last);
    if (!t.zumLager) kehreUm(t);
    t.zweck = 'rueckgabe';
  }
  return unterwegs;
}

/** Rohstoffe, die ein Werk noch einlagern kann */
export function bedarf(g: Gebaeude): [Ladung['ware'], number][] {
  const eingang = gebaeudeWerte(g.typ).betrieb?.eingang ?? {};
  return eintraege(eingang)
    .map(([w, n]): [Ladung['ware'], number] => [w, n * BETRIEB.eingangGaenge - (g.eingang[w] ?? 0)])
    .filter(([w, n]) => n >= eingang[w]!);
}
