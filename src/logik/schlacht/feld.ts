/*
 * Was am Stadtplan hängt: Felder, Häuser, freie Sicht. Ändert nichts.
 * Gerechnet wird nur mit + − × ÷ und Wurzel, damit jeder Rechner dasselbe Ergebnis bekommt.
 */
import { BODEN, SCHADEN, type Punkt, type Stadtplan, type Truppenart } from '../../werte/schlacht';
import { STAEDTE } from '../../werte/schlachtstadt';
import type { Schlacht } from './typen';

export type Ort = { x: number; y: number };
/** Ein Haus aus einem oder mehreren Feldern. `x`, `y` ist das Feld links oben. Schaden gilt immer für das ganze Haus. */
export interface Haus { nr: number; zeichen: string; viertel: number; x: number; y: number; breit: number; tief: number; felder: readonly number[] }
/** Alles, was sich aus dem Stadtplan ergibt und sich nie ändert. Liegt neben dem Spielstand, nicht darin. */
export interface Karte {
  plan: Stadtplan; breite: number; hoehe: number; felder: number; zeichen: string;
  /** Je Feld: Nummer des Viertels und des Hauses oder -1, Wegkosten zu Fuß und auf Rädern */
  viertel: Int8Array; haus: Int16Array; fuss: Float32Array; rad: Float32Array;
  haeuser: readonly Haus[];
  /** Je Feld: wie viele Felder im Umkreis von fünf man von hier sieht */
  weite: Uint8Array;
  /** Zufahrt zur Brücke: Hier liegt nie Schutt. */
  zufahrt: Uint8Array;
  /** Felder jeder Stelle für Barrikaden */
  stellen: readonly (readonly number[])[];
}
type MitStadt = Pick<Schlacht, 'stadt'>;
export type Gebaut = Pick<Schlacht, 'stadt' | 'haeuser' | 'schutt' | 'bruecke'>;

const karten = new Map<Stadtplan, Karte>();
export function karteVon(k: MitStadt): Karte {
  const plan = STAEDTE[k.stadt], da = karten.get(plan);
  if (da) return da;
  const breite = plan.zeilen[0].length, zeichen = plan.zeilen.join(''), felder = zeichen.length, viertel = new Int8Array(felder).fill(-1);
  plan.viertel.forEach((v, nr) => { for (const [x0, y0, x1, y1] of v.flaechen) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!'~='.includes(zeichen[y * breite + x])) viertel[y * breite + x] = nr; });
  const { haus, haeuser } = teileHaeuser(zeichen, breite, viertel);
  const m: Karte = {
    plan, breite, hoehe: felder / breite, felder, zeichen, viertel, haus, haeuser,
    fuss: Float32Array.from(zeichen, z => BODEN[z].fuss), rad: Float32Array.from(zeichen, z => BODEN[z].rad),
    weite: new Uint8Array(felder), zufahrt: new Uint8Array(felder), stellen: plan.stellen.map(s => s.felder.map(([x, y]) => y * breite + x)),
  };
  karten.set(plan, m);
  const heil: Gebaut = { stadt: k.stadt, haeuser: new Array<number>(haeuser.length).fill(0), schutt: [], bruecke: true };
  const stern = umkreisMuster(5.5).slice(1);
  for (let f = 0; f < felder; f++) {
    if (m.fuss[f]) for (const [dx, dy] of stern) { const n = nachbar(m, f, dx, dy); if (n >= 0 && freieSicht(heil, f, n)) m.weite[f]++; }
    if (zeichen[f] === '=') for (const n of umkreis(heil, f, SCHADEN.bruecke)) m.zufahrt[n] = 1;
  }
  return m;
}
/** Teilt die Blöcke im Plan in einzelne Häuser: von oben links, jedes so groß wie erlaubt, längs oder quer. */
function teileHaeuser(zeichen: string, breite: number, viertel: Int8Array): { haus: Int16Array; haeuser: Haus[] } {
  const haus = new Int16Array(zeichen.length).fill(-1), haeuser: Haus[] = [];
  for (let f = 0; f < zeichen.length; f++) {
    const block = BODEN[zeichen[f]].block;
    if (!block || haus[f] >= 0) continue;
    const x = f % breite, passt = (n: number): boolean => zeichen[n] === zeichen[f] && haus[n] < 0 && viertel[n] === viertel[f];
    const messe = (bmax: number, tmax: number): [number, number] => {
      let b = 1, t = 1;
      while (b < bmax && x + b < breite && passt(f + b)) b++;
      while (t < tmax && Array.from({ length: b }, (_, i) => f + t * breite + i).every(n => n < zeichen.length && passt(n))) t++;
      return [b, t];
    };
    const laengs = messe(block[0], block[1]), quer = messe(block[1], block[0]), [breit, tief] = quer[0] * quer[1] > laengs[0] * laengs[1] ? quer : laengs;
    const felder = Array.from({ length: breit * tief }, (_, i) => f + i % breit + Math.floor(i / breit) * breite);
    for (const n of felder) haus[n] = haeuser.length;
    haeuser.push({ nr: haeuser.length, zeichen: zeichen[f], viertel: viertel[f], x, y: Math.floor(f / breite), breit, tief, felder });
  }
  return { haus, haeuser };
}

export function nachbar(m: Pick<Karte, 'breite' | 'felder'>, f: number, dx: number, dy: number): number {
  const x = f % m.breite + dx, n = f + dx + dy * m.breite;
  return x < 0 || x >= m.breite || n < 0 || n >= m.felder ? -1 : n;
}
const muster = new Map<number, readonly Punkt[]>();
/** Versatz aller Felder im Umkreis, das nächste zuerst */
function umkreisMuster(r: number): readonly Punkt[] {
  let liste = muster.get(r);
  if (!liste) {
    const alle: [number, number][] = [], g = Math.floor(r);
    for (let dy = -g; dy <= g; dy++) for (let dx = -g; dx <= g; dx++) if (dx * dx + dy * dy <= r * r) alle.push([dx, dy]);
    muster.set(r, liste = alle.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1] || a[1] - b[1] || a[0] - b[0]));
  }
  return liste;
}
/** Felder im Umkreis eines Feldes, das nächste zuerst */
export function umkreis(k: MitStadt, f: number, r: number): number[] {
  const m = karteVon(k), liste: number[] = [];
  for (const [dx, dy] of umkreisMuster(r)) { const n = nachbar(m, f, dx, dy); if (n >= 0) liste.push(n); }
  return liste;
}

export const feldVon = (k: MitStadt, o: Ort): number => Math.round(o.y) * karteVon(k).breite + Math.round(o.x);
export const punkt = (k: MitStadt, f: number): [number, number] => { const b = karteVon(k).breite; return [f % b, Math.floor(f / b)]; };
export const ort = (k: MitStadt, name: string): number => { const m = karteVon(k), [x, y] = m.plan.orte[name]; return y * m.breite + x; };
export const weit = (a: Ort, b: Ort): number => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));
export const weitZu = (k: MitStadt, a: Ort, f: number): number => { const [x, y] = punkt(k, f); return Math.sqrt((a.x - x) * (a.x - x) + (a.y - y) * (a.y - y)); };
export const viertelVon = (k: MitStadt, f: number): number => karteVon(k).viertel[f] ?? -1;
export const viertelNr = (k: MitStadt, id: string): number => karteVon(k).plan.viertel.findIndex(v => v.id === id);
export const istRad = (v: { art: Truppenart }): boolean => v.art !== 'infanterie';
export const aufBruecke = (k: MitStadt, f: number): boolean => karteVon(k).zeichen[f] === '=';

export const liegtSchutt = (k: Gebaut, f: number): boolean => { const h = karteVon(k).haus[f]; return h >= 0 ? k.haeuser[h] >= SCHADEN.ruine : k.schutt.includes(f); };
/** Steht hier ein Haus, in dem man Stellung beziehen kann? */
export const istHaus = (k: Gebaut, f: number): boolean => { const m = karteVon(k), h = m.haus[f]; return h >= 0 && m.fuss[f] > 0 && k.haeuser[h] < SCHADEN.ruine; };
export const deckt = (k: Gebaut, f: number): boolean => istHaus(k, f) || liegtSchutt(k, f);

/** Gilt in beide Richtungen: Gezählt wird immer vom kleineren Feld aus. Das eigene Haus und das des anderen verdecken nichts. */
export function freieSicht(k: Gebaut, a: number, b: number): boolean {
  if (a > b) [a, b] = [b, a];
  const m = karteVon(k), { breite, haus } = m;
  let x = a % breite, y = Math.floor(a / breite);
  const zx = b % breite, zy = Math.floor(b / breite), dx = Math.abs(zx - x), dy = Math.abs(zy - y), sx = x < zx ? 1 : -1, sy = y < zy ? 1 : -1;
  for (let rest = dx - dy; ;) {
    const doppelt = 2 * rest;
    if (doppelt > -dy) { rest -= dy; x += sx; }
    if (doppelt < dx) { rest += dx; y += sy; }
    if (x === zx && y === zy) return true;
    const h = haus[y * breite + x];
    if (h >= 0 && k.haeuser[h] < SCHADEN.ruine) return false;
  }
}
