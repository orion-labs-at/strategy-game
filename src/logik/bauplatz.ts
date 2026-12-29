import { gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { GELAENDE, ROHSTOFF } from '../werte/karte';
import { TRAEGER } from '../werte/wirtschaft';
import { ertragAuf, FOERDERER, neuland, pruefeBau, standortProblem } from './bauen';
import { abstand, FELDER, umkreis } from './felder';
import { anzahl, gebaeudeVon } from './kennzahlen';
import type { Partie } from './typen';

let merk: { schluessel: string; felder: Map<GebaeudeTyp, number> } | null = null;

/** Bester Bauplatz auf der Heimatkarte oder -1. Hoher Ertrag und kurze Wege zählen, Kosten nicht. */
export function besterPlatz(p: Partie, staat: number, typ: GebaeudeTyp): number {
  const schluessel = `${p.startwert}/${p.kartenstand}/${staat}/${Object.keys(p.gebaeude).length}`;
  if (merk?.schluessel !== schluessel) merk = { schluessel, felder: new Map() };
  let feld = merk.felder.get(typ);
  if (feld === undefined) merk.felder.set(typ, feld = sucheplatz(p, staat, typ));
  return feld;
}

function sucheplatz(p: Partie, staat: number, typ: GebaeudeTyp): number {
  const lager = gebaeudeVon(p, staat).filter(g => !g.bau && gebaeudeWerte(g.typ).lager).map(g => g.feld), gut: { feld: number; wert: number }[] = [], ziele = typ === 'vorposten' ? vorkommenVon(p, staat) : [];
  if (!lager.length) return -1;
  const weite = typ === 'lagerhaus' ? betriebsliste(p, staat) : [];
  for (let f = 0; f < FELDER; f++) {
    if (p.besitz[f] !== staat || standortProblem(p, staat, typ, f)) continue;
    const weg = lager.reduce((n, l) => Math.min(n, abstand(l, f)), 99);
    gut.push({ feld: f, wert: typ === 'vorposten' ? landwert(p, f, ziele) : typ === 'lagerhaus' ? lagernutzen(p, weite, f) : leistung(typ, ertragAuf(p, typ, f), weg) * 20 - weg * 0.3 - nutzland(p, typ, f) });
  }
  gut.sort((a, b) => b.wert - a.wert || a.feld - b.feld);
  if (typ === 'vorposten') {
    // Am besten ist ein Vorposten, hinter dem sich eine fehlende Ware wirklich fördern lässt.
    const gesucht = (['oel', 'erz'] as const).filter(w => !anzahl(p, staat, FOERDERER[w]));
    for (const { feld } of gesucht.length ? gut.slice(0, 5) : []) if (neuland(p, staat, 'vorposten', feld).vorkommen.some(v => v.erreichbar && gesucht.includes(v.ware)) && pruefeBau(p, staat, typ, feld).pfad) return feld;
  }
  // Der Weg wird nur für die besten Plätze gesucht, das ist der teure Teil.
  return gut.slice(0, 150).find(x => pruefeBau(p, staat, typ, x.feld).pfad)?.feld ?? -1;
}

/** Wege sind im Schnitt um diesen Faktor länger als die Luftlinie. */
const UMWEG = 1.2;
/** Anteil der vollen Leistung: Ein Betrieb steht still, solange sein Träger unterwegs ist. */
function leistung(typ: GebaeudeTyp, ertrag: number, weg: number): number {
  const dauer = gebaeudeWerte(typ).betrieb?.dauer;
  return dauer ? Math.min(ertrag, dauer / Math.max(1, 2 * weg * UMWEG / TRAEGER.tempo)) : ertrag;
}
const betriebsliste = (p: Partie, staat: number): Weit[] => gebaeudeVon(p, staat).filter(g => gebaeudeWerte(g.typ).betrieb)
  .map(g => ({ feld: g.feld, typ: g.typ, ertrag: g.ertrag, jetzt: leistung(g.typ, g.ertrag, (g.pfad.length - 1) / UMWEG) }));
interface Weit { feld: number; typ: GebaeudeTyp; ertrag: number; jetzt: number }
/** Betriebe, die ein Lagerhaus auf diesem Feld zusätzlich ergibt */
const lagernutzen = (p: Partie, betriebe: Weit[], feld: number): number => p.weg[feld] ? 0 : betriebe.reduce((n, b) => n + Math.max(0, leistung(b.typ, b.ertrag, abstand(b.feld, feld)) - b.jetzt), 0);

/** Wie viele Betriebe an Leistung ein Lagerhaus am besten Platz bringt */
export function lagerhausGewinn(p: Partie, staat: number): number {
  const feld = besterPlatz(p, staat, 'lagerhaus');
  return feld < 0 ? 0 : lagernutzen(p, betriebsliste(p, staat), feld);
}

/** Neue Gebäude sollen kein Land belegen, das Höfe, Holzfäller oder Gruben brauchen. */
function nutzland(p: Partie, typ: GebaeudeTyp, feld: number): number {
  const braucht = !!gebaeudeWerte(typ).standort;
  let n = 0;
  umkreis(feld, 2, f => {
    if (p.gebaeude[p.bebaut[f]]?.typ === 'bauernhof') n += 1;
    if (braucht) return;
    if (p.rohstoff[f]) n += 1.5; else if (p.gelaende[f] === GELAENDE.wald) n += 0.15;
  });
  return n;
}

/** Wert eines Vorpostens: neues Land, vor allem mit Vorkommen, die noch fehlen, oder wenigstens näher dran */
function landwert(p: Partie, feld: number, ziele: number[]): number {
  let wert = 0;
  umkreis(feld, 5, (f, d) => {
    if (p.besitz[f] >= 0 || p.gelaende[f] === GELAENDE.wasser) return;
    wert += p.gelaende[f] === GELAENDE.gebirge ? 0.7 : 0.5;
    if (p.rohstoff[f] && d <= 4.5) wert += ziele.includes(f) ? 30 : 8;
  });
  return wert - ziele.reduce((n, z) => Math.min(n, abstand(z, feld)), 30) * 4;
}

/** Freie Felder mit Erz oder Öl, die dem Staat noch ganz fehlen */
function vorkommenVon(p: Partie, staat: number): number[] {
  const gesucht = [ROHSTOFF.oel, ROHSTOFF.erz].filter(r => !anzahl(p, staat, FOERDERER[r === ROHSTOFF.oel ? 'oel' : 'erz'])), felder: number[] = [];
  for (let f = 0; f < FELDER; f++) if (p.besitz[f] < 0 && gesucht.some(r => r === p.rohstoff[f])) felder.push(f);
  return felder;
}
