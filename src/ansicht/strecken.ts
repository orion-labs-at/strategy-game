import { GELAENDE, type Karte, type Uebersicht } from '../schnittstelle';
import { runde } from './grenzen';
import type { Punkt } from './kamera';
import { BRUECKENHOEHE } from './relief';

/* Wege, auf denen Verkehr rollt. Nur Bild: Hier entsteht nichts, was das Spiel wissen müsste. */

/** Abstand der Stützpunkte einer Strecke in Feldern */
export const SCHRITT = 0.2;
/** Weiche Linie mit gleich weit entfernten Punkten. `felder` ist der Weg, aus dem sie entstand. */
export interface Strecke { punkte: Punkt[]; laenge: number; felder: readonly number[] }

export function strecke(felder: readonly number[], n: number, ruhe = 1): Strecke {
  let p: Punkt[] = felder.map(f => ({ x: f % n, y: Math.floor(f / n) }));
  for (let k = 0; k < ruhe; k++) p = p.map((q, i) => i && i < p.length - 1 ? { x: (p[i - 1].x + q.x * 2 + p[i + 1].x) / 4, y: (p[i - 1].y + q.y * 2 + p[i + 1].y) / 4 } : q);
  p = runde(p, false, 2);
  const punkte: Punkt[] = [p[0]];
  let rest = SCHRITT;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], l = Math.hypot(b.x - a.x, b.y - a.y);
    let s = rest;
    for (; s <= l; s += SCHRITT) punkte.push({ x: a.x + (b.x - a.x) * s / l, y: a.y + (b.y - a.y) * s / l });
    rest = s - l;
  }
  return { punkte, laenge: (punkte.length - 1) * SCHRITT, felder };
}

const NACHBARN = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/** Billigster Weg von Feld zu Feld. `kosten` unendlich heißt gesperrt. */
export function sucheWeg(n: number, von: number, ziel: (f: number) => boolean, kosten: (f: number) => number): number[] | null {
  const wert = new Float64Array(n * n).fill(Infinity), her = new Int32Array(n * n).fill(-1), halde: [number, number][] = [[0, von]];
  wert[von] = 0;
  const runter = (i: number) => { for (;;) { let k = i * 2 + 1; if (k >= halde.length) return; if (k + 1 < halde.length && halde[k + 1][0] < halde[k][0]) k++; if (halde[i][0] <= halde[k][0]) return; [halde[i], halde[k]] = [halde[k], halde[i]]; i = k; } };
  while (halde.length) {
    const [w, f] = halde[0], letzte = halde.pop()!;
    if (halde.length) { halde[0] = letzte; runter(0); }
    if (w > wert[f]) continue;
    if (ziel(f) && f !== von) { const weg = [f]; for (let k = her[f]; k >= 0; k = her[k]) weg.push(k); return weg.reverse(); }
    const x = f % n, y = Math.floor(f / n);
    for (const [dx, dy] of NACHBARN) {
      const a = x + dx, b = y + dy, z = b * n + a;
      if (a < 0 || b < 0 || a >= n || b >= n) continue;
      const neu = w + kosten(z) * (dx && dy ? 1.42 : 1);
      if (neu >= wert[z]) continue;
      wert[z] = neu; her[z] = f;
      halde.push([neu, z]);
      for (let i = halde.length - 1; i > 0;) { const o = (i - 1) >> 1; if (halde[o][0] <= halde[i][0]) break; [halde[o], halde[i]] = [halde[i], halde[o]]; i = o; }
    }
  }
  return null;
}

/** Landstraßen zwischen Städten, die direkt aneinander anschließen */
export function strassen(karte: Karte): Strecke[] {
  const n = karte.breite, auf = new Set(karte.strasse), stadt = new Map(karte.staedte.map((s, i) => [s.feld, i])), alle: Strecke[] = [];
  karte.staedte.forEach((s, i) => {
    for (const [feld, k] of stadt) {
      if (k <= i) continue;
      // Andere Städte sperren den Weg, denn dort biegt der Verkehr ab.
      const weg = sucheWeg(n, s.feld, f => f === feld, f => auf.has(f) || f === feld ? 1 : Infinity);
      const vorbei = weg?.some(f => karte.staedte.some((t, j) => j !== i && j !== k && Math.abs(t.x - f % n) < 2 && Math.abs(t.y - Math.floor(f / n)) < 2));
      if (weg && weg.length > 3 && !vorbei) alle.push(strecke(weg, n, 0));
    }
  });
  return alle;
}

/** Hauptstrecken der Bahn als Folge von Städten */
export const LINIEN = [
  ['Hamburg', 'Bremen', 'Essen', 'Köln', 'Bonn', 'Frankfurt', 'Stuttgart', 'München'],
  ['Hamburg', 'Hannover', 'Frankfurt', 'Nürnberg', 'München'],
  ['Essen', 'Hannover'],
] as const;

/** Gleisnetz: Abschnitte zum Malen und ganze Linien für die Züge */
export interface Gleisnetz { abschnitte: Map<string, { felder: number[]; bebaut: number }>; linien: Strecke[] }

/** Legt die Gleise um Häuser und um die Felder in `belegt` herum. Abschnitte von `alt` bleiben liegen, solange ihnen dort nichts Neues im Weg steht. */
export function gleisnetz(karte: Karte, alt?: Gleisnetz, belegt: readonly number[] = []): Gleisnetz {
  const n = karte.breite, voll = (f: number) => !!karte.bebaut[f] || belegt.includes(f), bebaut = (felder: readonly number[]) => felder.reduce((s, f) => s + (voll(f) ? 1 : 0), 0), liegt = new Set<number>(), stehen = new Set(karte.strasse);
  const abschnitte: Gleisnetz['abschnitte'] = new Map();
  // Der Bahnhof liegt am Stadtrand auf dem nächsten freien Feld.
  const bahnhof = new Map(karte.staedte.map(s => {
    let best = s.feld, wert = Infinity;
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
      const x = s.x + dx, y = s.y + dy, f = y * n + x;
      if (x < 0 || y < 0 || x >= n || y >= n || voll(f) || karte.weg[f] || karte.gelaende[f] === GELAENDE.wasser || karte.gelaende[f] === GELAENDE.fluss || karte.gelaende[f] === GELAENDE.gebirge) continue;
      const w = Math.hypot(dx, dy) + (dy < 0 ? 0.4 : 0) + (dx < 0 ? 0.1 : 0);
      if (w < wert) { wert = w; best = f; }
    }
    return [s.name, best];
  }));
  const kosten = (f: number): number => {
    const g = karte.gelaende[f];
    if (g === GELAENDE.wasser) return Infinity;
    return (liegt.has(f) ? 0.45 : 1) * ((g === GELAENDE.gebirge ? 14 : g === GELAENDE.fluss ? 7 : g === GELAENDE.wald ? 1.5 : 1) + (voll(f) ? 40 : 0) + (stehen.has(f) ? 2 : karte.weg[f] ? 1.2 : 0) + (karte.rohstoff[f] ? 1 : 0) + (karte.bezirk[f] < 0 ? 3 : 0));
  };
  const linien = LINIEN.map(linie => {
    const felder: number[] = [];
    for (let i = 1; i < linie.length; i++) {
      const name = `${linie[i - 1]}:${linie[i]}`, von = bahnhof.get(linie[i - 1]), nach = bahnhof.get(linie[i]);
      if (von === undefined || nach === undefined) return null;
      let a = alt?.abschnitte.get(name);
      if (a && (bebaut(a.felder) > a.bebaut || (felder.length && a.felder[0] !== felder[felder.length - 1]))) a = undefined;
      if (!a) { const start = felder[felder.length - 1] ?? von, weg = start === nach ? [nach] : sucheWeg(n, start, f => f === nach, kosten); if (!weg) return null; a = { felder: weg, bebaut: bebaut(weg) }; }
      abschnitte.set(name, a);
      for (const f of a.felder) liegt.add(f);
      felder.push(...a.felder.slice(felder.length ? 1 : 0));
    }
    return strecke(felder, n, 1);
  });
  return { abschnitte, linien: linien.filter(l => !!l) };
}

/** Unter dieser Höhe steht Wasser. */
const UFER = 0.06;

/** Höhe eines Gleises an jedem Stützpunkt. Über Wasser liegt es auf einer Brücke, davor und dahinter steigt es sanft an, sonst folgt es dem Boden. */
export function gleishoehe(punkte: readonly Punkt[], boden: (x: number, y: number) => number): Float32Array {
  const unter = punkte.map(p => boden(p.x, p.y)), mittel = (i: number, um: number, wert: (h: number) => number): number => { let a = 0, z = 0; for (let k = Math.max(0, i - um); k <= Math.min(unter.length - 1, i + um); k++) { a += wert(unter[k]); z++; } return a / z; };
  return Float32Array.from(unter, (h, i) => Math.max(h, unter.slice(Math.max(0, i - 5), i + 6).some(w => w < UFER) ? mittel(i, 4, w => w < UFER ? BRUECKENHOEHE + 0.05 : w) : Math.min(h + 0.05, mittel(i, 1, w => w))) + 0.02);
}

/** Ein Halt an freier Strecke reicht so viele Stützpunkte vor und zurück, und so weit links und rechts ist Platz zum Stehen. */
const HALT = 6, BAHNSTEIG = 0.45;
/** `spur` sind die 2 × HALT + 1 Gleispunkte, der Halt in der Mitte. `winkel` ist die Richtung des Gleises. */
export type Halt = Punkt & { spur: readonly (Punkt & { winkel: number })[] };
/** Die Stelle am Gleis, die `zu` am nächsten liegt: auf festem Boden und ohne Häuser ringsum */
export function amGleis(gleise: readonly (readonly Punkt[])[], zu: Punkt, { breite, bebaut }: Pick<Karte, 'breite' | 'bebaut'>, boden: (x: number, y: number) => number): Halt | null {
  let best: Halt | null = null, wert = Infinity; const frei = (x: number, y: number): boolean => boden(x, y) > UFER && !bebaut[Math.round(y) * breite + Math.round(x)];
  for (const g of gleise) for (let i = HALT + 1; i < g.length - HALT - 1; i++) {
    const d = Math.hypot(g[i].x - zu.x, g[i].y - zu.y); if (d >= wert) continue;
    const spur = g.slice(i - HALT, i + HALT + 1).map((q, j) => { const v = g[i - HALT + j - 1], n = g[i - HALT + j + 1]; return { ...q, winkel: Math.atan2(n.x - v.x, n.y - v.y) }; });
    if (spur.every(({ x, y, winkel: w }) => [-BAHNSTEIG, 0, BAHNSTEIG].every(quer => frei(x + Math.cos(w) * quer, y - Math.sin(w) * quer)))) { wert = d; best = { ...g[i], spur }; }
  }
  return best;
}

/** Ein Stück Brücke von Stützpunkt zu Stützpunkt. `nackt`: Hier zweigt eine Linie von der Brücke einer anderen ab und braucht nur eine Fahrbahn. */
export interface Brueckenstueck { von: Punkt; nach: Punkt; h: readonly [number, number]; luft: number; pfeiler: boolean; nackt: boolean }
/** Überall, wo ein Gleis über dem Boden liegt, trägt es eine Brücke. Wo zwei Linien genau dieselbe nehmen, steht sie nur einmal. */
export function gleisbruecken(linien: readonly { punkte: readonly Punkt[]; h: Float32Array }[], boden: (x: number, y: number) => number): Brueckenstueck[] {
  const alle: Brueckenstueck[] = [];
  for (const { punkte: p, h } of linien) {
    const eigene: Brueckenstueck[] = [], luft = p.map((q, i) => h[i] - boden(q.x, q.y));
    for (let i = 1; i < p.length; i++) {
      if (Math.max(luft[i - 1], luft[i]) < 0.09) continue;
      const weit = Math.min(...alle.map(({ nach: q }) => Math.hypot(q.x - p[i].x, q.y - p[i].y)));
      if (weit > 0.03) eigene.push({ von: p[i - 1], nach: p[i], h: [h[i - 1], h[i]], luft: luft[i], pfeiler: i % 2 > 0 && luft[i] > 0.2, nackt: weit < 0.18 });
    }
    alle.push(...eigene);
  }
  return alle;
}

/** Schifffahrtsweg: vom westlichsten zum südlichsten Punkt des Flusses, der an der Hauptstadt vorbeifließt */
export function schiffsweg(karte: Karte): Strecke | null {
  const n = karte.breite, sitz = karte.staedte.find(s => s.sitz), nass = (f: number) => karte.gelaende[f] === GELAENDE.fluss;
  if (!sitz) return null;
  let start = -1;
  karte.gelaende.forEach((_, f) => { if (nass(f) && (start < 0 || Math.hypot(f % n - sitz.x, Math.floor(f / n) - sitz.y) < Math.hypot(start % n - sitz.x, Math.floor(start / n) - sitz.y))) start = f; });
  if (start < 0) return null;
  const da = new Set([start]);
  for (const f of da) for (const [dx, dy] of NACHBARN) { const x = f % n + dx, y = Math.floor(f / n) + dy, z = y * n + x; if (x >= 0 && y >= 0 && x < n && y < n && nass(z)) da.add(z); }
  const fluss = [...da], west = fluss.reduce((a, b) => b % n < a % n ? b : a), sued = fluss.reduce((a, b) => Math.floor(b / n) > Math.floor(a / n) ? b : a);
  const weg = west === sued ? null : sucheWeg(n, west, f => f === sued, f => nass(f) ? 1 : Infinity);
  return weg && weg.length > 8 ? strecke(weg, n, 1) : null;
}

export interface Verkehrsmenge { laster: number; zuege: number; kaehne: number }
/** Wie viel unterwegs ist: nach den Waren, die im letzten Monat bewegt wurden, und nach den Leuten bei der Arbeit */
export function verkehrsmenge({ vormonat, stellen, besetzung }: Uebersicht['staat']): Verkehrsmenge {
  const waren = [...Object.values(vormonat.zu), ...Object.values(vormonat.ab)].reduce((a, b) => a + Math.abs(b), 0), arbeit = stellen * besetzung;
  const zahl = (von: number, bis: number, w: number) => Math.max(von, Math.min(bis, Math.round(w)));
  return { laster: zahl(4, 60, arbeit / 14 + waren / 16), zuege: zahl(2, 9, 1.5 + arbeit / 160 + waren / 130), kaehne: zahl(1, 7, 1 + arbeit / 200 + waren / 150) };
}
