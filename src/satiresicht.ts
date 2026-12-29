/**
 * Satireteil der Schnittstelle: Anzeigen, Radio und Plakate. Alles nur Zierde.
 * Hier wird nur gelesen. Keine dieser Abfragen verändert die Partie oder verbraucht Zufall. Ob gerade gescherzt werden darf, sagt allein `darfScherzen`.
 */
import { darfScherzen, imWahlkampf, inNot, monat, radioart, rauchbezirk, streikbezirk, waehleAus, type Ausgabe, type Partie, type Staat } from './logik';
import { anzeigenwerte, PLAKATE, RUBRIKEN, type Rubrik } from './werte/anzeigen';
import { PARTEIEN, PARTEILISTE, type Partei } from './werte/politik';
import { BLAETTER, type Blatt } from './werte/presse';
import { RADIO_NOT, radiowerte, SENDUNGEN } from './werte/radio';
import { SPIELER } from './werte/staaten';
import { bezirksworte, fuelle } from './werte/themen';

/** `kopf` nennt Firma, Ware und Ort oder die Rubrik. */
export interface Anzeigentext { rubrik: Rubrik; kopf: string; text: string; /** In dieser Zeitung steht sie */ blatt: Blatt }
export interface Plakat { partei: Partei; name: string; farbe: string; text: string }
export interface Satire {
  /** Unterhaltung im Radio dieses Monats. null heißt Tanzmusik. Eine Nachricht des Rundfunks geht vor. */
  radio: { name: string; text: string } | null;
  /** Anzeige je Ausgabe, nach deren Nummer */
  anzeigen: Readonly<Record<number, Anzeigentext>>;
  /** Nur im Wahlkampf, dann alle vier */
  plakate: readonly Plakat[];
}
/** So sieht es aus, wenn der Schalter „Satire“ aus ist. Die Partie bleibt dieselbe. */
export const OHNE_SATIRE: Satire = { radio: null, anzeigen: {}, plakate: [] };

function radio(p: Partie, s: Staat, darf: boolean): Satire['radio'] {
  if (inNot(s)) return { name: BLAETTER.rundfunk.name, text: RADIO_NOT };
  const art = darf ? radioart(p, s) : null;
  if (!art) return null;
  const { sendung, text, wann } = radiowerte(art), { name, folge = 0 } = SENDUNGEN[sendung], wo = wann?.streik ? streikbezirk(p, s) : rauchbezirk(p, s);
  return { name: name ?? BLAETTER.rundfunk.name, text: fuelle(text, { n: folge + monat(p), im: bezirksworte(s.bezirke[wo]?.name).im }) };
}

/** Eine Anzeige steht in einer Zeitung, nicht im Rundfunk und nicht auf dem Flugblatt. Welche es ist, steht mit der Ausgabe fest. */
function anzeige(p: Partie, a: Ausgabe): Anzeigentext | null {
  const w = a.anzeige && anzeigenwerte(a.anzeige), blaetter: Blatt[] = a.texte.map(t => t.blatt).filter(b => b !== 'rundfunk' && b !== 'flugblatt');
  return w && blaetter.length ? { rubrik: w.rubrik, kopf: w.von ?? RUBRIKEN[w.rubrik], text: w.text, blatt: w.blatt && blaetter.includes(w.blatt) ? w.blatt : waehleAus(blaetter, p.startwert, a.nr, 44) } : null;
}

export function satire(p: Partie): Satire {
  const s = p.staaten[SPIELER], darf = darfScherzen(p, s);
  if (p.umfang !== 'land') return OHNE_SATIRE;
  return {
    radio: radio(p, s, darf),
    // Was gedruckt ist, bleibt gedruckt: Alte Ausgaben behalten ihre Anzeige auch in schweren Zeiten.
    anzeigen: Object.fromEntries(s.politik.zeitung.flatMap(a => { const t = anzeige(p, a); return t ? [[a.nr, t]] : []; })),
    plakate: darf && imWahlkampf(p, s) ? PARTEILISTE.map(partei => ({ partei, name: PARTEIEN[partei].name, farbe: PARTEIEN[partei].farbe, text: PLAKATE[partei] })) : [],
  };
}
