import { GELAENDE, WEGKOSTEN } from '../werte/karte';
import { aufKarte, feldAuf, FELDER, NACHBARN, spalte, zeile } from './felder';
import type { Partie } from './typen';

interface Regeln {
  istZiel: (feld: number) => boolean;
  /** Darf das Feld betreten werden? Ziele werden nicht gefragt. */
  frei: (feld: number) => boolean;
  kosten: (feld: number) => number;
}

/** Günstigster Weg nach Dijkstra. Beide Enden sind im Ergebnis enthalten. */
export function suche(von: number, { istZiel, frei, kosten }: Regeln): number[] | null {
  const strecke = new Float64Array(FELDER).fill(Infinity);
  const vorher = new Int32Array(FELDER).fill(-1);
  const halde: [number, number][] = [[0, von]];
  strecke[von] = 0;

  while (halde.length) {
    const [d, feld] = nimm(halde);
    if (d > strecke[feld]) continue;
    if (feld !== von && istZiel(feld)) {
      const weg = [feld];
      for (let f = feld; f !== von;) weg.push(f = vorher[f]);
      return weg.reverse();
    }
    for (const [dx, dy] of NACHBARN) {
      const x = spalte(feld) + dx, y = zeile(feld) + dy;
      if (!aufKarte(x, y)) continue;
      const n = feldAuf(x, y);
      if (!istZiel(n) && !frei(n)) continue;
      const neu = d + kosten(n);
      if (neu < strecke[n]) {
        strecke[n] = neu;
        vorher[n] = feld;
        lege(halde, [neu, n]);
      }
    }
  }
  return null;
}

function lege(h: [number, number][], e: [number, number]): void {
  let i = h.length;
  h.push(e);
  while (i) {
    const eltern = (i - 1) >> 1;
    if (h[eltern][0] <= h[i][0]) break;
    [h[eltern], h[i]] = [h[i], h[eltern]];
    i = eltern;
  }
}

function nimm(h: [number, number][]): [number, number] {
  const oben = h[0], letzter = h.pop()!;
  if (h.length) {
    h[0] = letzter;
    for (let i = 0; ;) {
      let kind = 2 * i + 1;
      if (kind >= h.length) break;
      if (kind + 1 < h.length && h[kind + 1][0] < h[kind][0]) kind++;
      if (h[kind][0] >= h[i][0]) break;
      [h[kind], h[i]] = [h[i], h[kind]];
      i = kind;
    }
  }
  return oben;
}

/** Wege sind schnell, Brücken und Berge teuer. Gilt für alle, die zu Fuß unterwegs sind. */
export function feldkosten(p: Partie, feld: number): number {
  if (p.weg[feld]) return WEGKOSTEN.weg;
  switch (p.gelaende[feld]) {
    case GELAENDE.fluss: return WEGKOSTEN.bruecke;
    case GELAENDE.gebirge: return WEGKOSTEN.gebirge;
    case GELAENDE.wald: return WEGKOSTEN.wald;
    default: return WEGKOSTEN.offen;
  }
}

/** Quer durchs Gelände, für Träger ohne Weg und zur Prüfung der Landverbindung. */
export function wegDurchsGelaende(p: Partie, von: number, istZiel: (feld: number) => boolean): number[] | null {
  return suche(von, {
    istZiel,
    frei: f => p.gelaende[f] !== GELAENDE.wasser,
    kosten: f => feldkosten(p, f),
  });
}
