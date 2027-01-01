import { gebaeudeWerte } from '../werte/gebaeude';
import { innenstadtpreis } from '../werte/innenstadt';
import { ARBEITSWEG, VOLK, WOHNEN } from '../werte/wirtschaft';
import { abstand, klemme } from './felder';
import type { Gebaeude, Kern, Partie, Staat } from './typen';
import { soldaten } from './wehr';
import { arbeitsfaehig, monatsfaktor } from './zeit';

/* Menschen, Wohnungen und Arbeit je Bezirk. Bots und kleine Staaten haben genau einen. */

/** Nummer des Bezirks in der Liste des Staates, dem das Feld gehört */
export const bezirkVon = (p: Partie, feld: number): number => Math.max(0, p.bezirk[feld]);

/** Einzige Stelle, an der die Einwohnerzahl eines Staates nachgeführt wird */
export function zaehleVolk(s: Staat): void { s.einwohner = s.bezirke.reduce((n, b) => n + b.einwohner, 0); }

/* ---------- Wohnen ---------- */

type Wohnwert = 'wohnraum' | 'gueter' | 'einkauf' | 'strom';
export const hausstufe = (g: Pick<Gebaeude, 'stufe'>): (typeof WOHNEN.stufen)[number] => WOHNEN.stufen[(g.stufe ?? 1) - 1];
/** Eine neu gebaute Innenstadt hat zusätzliche Wohnungen, sobald sie fertig ist. */
export const raumVon = (g: Pick<Gebaeude, 'typ' | 'stufe' | 'name' | 'innenstadt'>): number => g.typ === 'wohnhaus' ? hausstufe(g).wohnraum : (gebaeudeWerte(g.typ).wohnraum ?? 0) + (g.innenstadt?.fertig ? innenstadtpreis(g.name!, g.innenstadt.stil).wohnraum : 0);
/** Durchschnitt über die Wohnhäuser eines Kerns. Zwischen zwei Stufen zählt der Anteil. */
export function kernwohnung(k: Kern, was: Wohnwert): number {
  const unten = Math.floor(k.stufe), a = WOHNEN.stufen[unten - 1][was], b = WOHNEN.stufen[Math.min(WOHNEN.stufen.length, unten + 1) - 1][was];
  return a + (b - a) * (k.stufe - unten);
}

/** Setzt den Durchschnitt und hält ihn frei von Rundungsresten. */
export function setzeStufe(k: Kern, stufe: number): void { k.stufe = klemme(Math.round(stufe * 1e6) / 1e6, 1, WOHNEN.stufen.length); }

/** Güter, die alle Einwohner zusammen haben wollen, oder Geld, das sie im Laden ausgeben, je nach Stufe ihrer Wohnungen */
export function jeWohnung(p: Partie, staat: number, was: 'gueter' | 'einkauf'): number {
  const s = p.staaten[staat], einfach = WOHNEN.stufen[0][was];
  if (s.kern) {
    const haeuser = s.kern.haeuser.wohnhaus * kernwohnung(s.kern, 'wohnraum'), rest = gebaeudeWerte('sitz').wohnraum!;
    return s.einwohner * (haeuser * kernwohnung(s.kern, was) + rest * einfach) / (haeuser + rest);
  }
  const raum = s.bezirke.map(() => 0), summe = s.bezirke.map(() => 0);
  for (const g of Object.values(p.gebaeude)) {
    const n = g.staat === staat && !g.bau ? raumVon(g) : 0, b = n ? bezirkVon(p, g.feld) : 0;
    raum[b] += n;
    summe[b] += n * (g.typ === 'wohnhaus' ? hausstufe(g)[was] : einfach);
  }
  return s.bezirke.reduce((n, b, i) => n + b.einwohner * (raum[i] ? summe[i] / raum[i] : einfach), 0);
}

/** Mittlere Stufe der Wohnhäuser, 1 bis 3. Ohne Wohnhaus 1. */
export function lebensstandard(p: Partie, staat: number): number {
  const s = p.staaten[staat];
  if (s.kern) return s.kern.stufe;
  const haeuser = Object.values(p.gebaeude).filter(g => g.staat === staat && g.typ === 'wohnhaus' && !g.bau);
  return haeuser.length ? haeuser.reduce((n, g) => n + (g.stufe ?? 1), 0) / haeuser.length : 1;
}

/** Wie viele ohne Arbeit in Häusern wohnen, die nach dem ersten Wahlsieg fertig wurden. Sie leben vom eigenen Garten und kosten auf dem Amt nichts. Stehen Wohnungen leer, zählen entsprechend weniger. */
export function gaertner(p: Partie, s: Staat): number {
  const alt = s.amtszeit?.haeuser;
  if (alt === undefined) return 0;
  let neu = -alt, platz = 0, frei = 0;
  for (const g of Object.values(p.gebaeude)) if (g.staat === s.nr && g.typ === 'wohnhaus' && !g.bau) neu++;
  if (neu <= 0) return 0;
  for (const b of bezirkslage(p, s.nr)) { platz += b.wohnraum; frei += Math.max(0, b.kraefte - b.stellen); }
  return Math.min(neu * WOHNEN.stufen[0].wohnraum * Math.min(1, s.einwohner / Math.max(1, platz)), frei / arbeitsfaehig(p));
}
/** Nahrung, die das Volk im Monat aus dem Lager braucht */
export const essen = (p: Partie, s: Staat): number => (s.einwohner - gaertner(p, s)) * VOLK.nahrung * monatsfaktor(p);

/* ---------- Arbeit ---------- */

export interface Bezirkslage { wohnraum: number; stellen: number; kraefte: number; /** Anteil der besetzten Stellen, 0 bis 1 */ besetzung: number }

/** Arbeiter kommen aus dem eigenen Bezirk. Fehlen sie dort, hilft es nicht, dass anderswo welche frei sind. */
export function bezirkslage(p: Partie, staat: number): Bezirkslage[] {
  // Soldaten fehlen in jedem Bezirk gleich. Ohne Armee ist das genau 1.
  const s = p.staaten[staat], daheim = s.wehr ? 1 - klemme(soldaten(s) / Math.max(1, s.einwohner * arbeitsfaehig(p)), 0, 1) : 1, liste = s.bezirke.map((b): Bezirkslage => ({ wohnraum: 0, stellen: 0, kraefte: Math.floor(b.einwohner * arbeitsfaehig(p) * daheim), besetzung: 1 }));
  if (s.kern) {
    for (const [typ, n] of Object.entries(s.kern.haeuser) as [Gebaeude['typ'], number][]) {
      if (!n) continue;
      liste[0].stellen += n * gebaeudeWerte(typ).arbeiter;
      liste[0].wohnraum += n * (typ === 'wohnhaus' ? kernwohnung(s.kern, 'wohnraum') : raumVon({ typ }));
    }
  } else for (const g of Object.values(p.gebaeude)) {
    if (g.staat !== staat || g.bau) continue;
    const b = liste[bezirkVon(p, g.feld)];
    b.stellen += gebaeudeWerte(g.typ).arbeiter;
    b.wohnraum += raumVon(g);
  }
  for (const b of liste) if (b.stellen) b.besetzung = Math.min(1, b.kraefte / b.stellen);
  return liste;
}

/** Entfernungen ändern sich nur mit der Karte, werden aber in jedem Schritt gebraucht. */
const merk = new WeakMap<Partie, { stand: number; felder: Map<number, number> }>();

/** Felder vom Betrieb bis zum nächsten bewohnten Haus desselben Staates */
export function arbeitsweg(p: Partie, g: Pick<Gebaeude, 'feld' | 'staat'>): number {
  let m = merk.get(p);
  if (m?.stand !== p.kartenstand) merk.set(p, m = { stand: p.kartenstand, felder: new Map() });
  let n = m!.felder.get(g.feld);
  if (n === undefined) {
    n = Infinity;
    for (const h of Object.values(p.gebaeude)) if (h.staat === g.staat && !h.bau && raumVon(h)) n = Math.min(n, abstand(h.feld, g.feld));
    m!.felder.set(g.feld, n);
  }
  return n;
}
/** Anteil der vollen Leistung, der nach dem Weg zur Arbeit übrig bleibt */
export const wegtempo = (felder: number): number => Math.max(ARBEITSWEG.mindestens, 1 - Math.max(0, felder - ARBEITSWEG.voll) * ARBEITSWEG.jeFeld);
