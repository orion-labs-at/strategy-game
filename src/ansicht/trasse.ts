import { GELAENDE, ROHSTOFF, type Karte } from '../schnittstelle';
import type { Punkt } from './kamera';
import { BRUECKENHOEHE, type Relief } from './relief';
import { SCHRITT, strassen } from './strecken';

/* Wo die Autobahn liegt. Sie folgt der alten Straße in weiten Bögen, weicht Häusern aus und steigt über Gleise und Wasser. Nur Bild: Die Regeln kennen keinen einzigen Punkt davon. */

/** So hoch liegt die Fahrbahn über dem Damm, und so weit rechts der Mitte rollt es auf den beiden Spuren. */
export const DECKE = 0.05, SPUR = { innen: 0.082, aussen: 0.184 } as const;
/** Halbe Breite des Damms ohne Böschung */
export const DAMM = 0.27;
/** So weit vor den Städten hört sie auf, so weit bleibt ihre Mitte von jeder Hauswand weg */
const ANFANG = 2, ENDE = 1.9, LUFT = 0.37, HAUS = 0.45;
/** Oberkante der Züge über dem Boden. Darüber beginnt die Brücke. */
const ZUGHOEHE = 0.33;
/** Wie steil eine Rampe je Stützpunkt steigt */
const RAMPE = 0.055;

export interface Trasse {
  /** Stützpunkte in Fahrtrichtung, je SCHRITT auseinander */
  punkte: readonly Punkt[];
  /** Einheitsvektor nach rechts */
  quer: readonly (readonly [number, number])[];
  /** Oberkante des Damms und tiefster Boden darunter */
  h: readonly number[]; boden: readonly number[];
  /** Hier trägt eine Brücke statt eines Damms. */
  frei: readonly boolean[];
}
/** Felder neben der Strecke, auf denen etwas steht: die Raststätte (-1 ohne Platz) und die Rampen der Überführung, erst die beiden Felder neben der Fahrbahn, dann ihre Ausläufer und die Mitte */
export interface Platz { rast: number; bruecke: readonly number[] }

const richtung = (p: readonly Punkt[], i: number): readonly [number, number] => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [-(b.y - a.y) / l, (b.x - a.x) / l]; };

/** Höhen zu einem Weg. `mindestens` sagt, wie hoch der Damm an einem Stützpunkt mindestens liegen muss, damit etwas darunter durchpasst. */
export function trassiere(punkte: readonly Punkt[], hoehe: (x: number, y: number) => number, mindestens: (p: Punkt) => number = () => -Infinity): Trasse {
  const n = punkte.length, quer = punkte.map((_, i) => richtung(punkte, i)), unter = punkte.map((p, i) => [-DAMM, 0, DAMM].map(s => hoehe(p.x + quer[i][0] * s, p.y + quer[i][1] * s)));
  const roh = unter.map(h => Math.max(...h)), hoch = punkte.map(mindestens), mittel = (w: readonly number[], um: number) => w.map((_, i) => { let s = 0, z = 0; for (let k = Math.max(0, i - um); k <= Math.min(n - 1, i + um); k++) { s += w[k]; z++; } return s / z; });
  const lang = mittel(roh, 3).map((h, i) => Math.max(h, roh[i], ...hoch.map((w, k) => w - Math.max(0, Math.abs(i - k) - 1) * RAMPE)));
  // An beiden Enden läuft der Damm auf die alte Straße aus. Liegt kurz davor eine Brücke, wird die Rampe so steil wie nötig.
  const steil = [0, n - 1].map(e => Math.max(RAMPE, ...hoch.map((w, k) => (w - roh[e]) / Math.abs(k - e)).filter(Number.isFinite)));
  const aus = (i: number) => Math.min(roh[0] + i * steil[0], roh[n - 1] + (n - 1 - i) * steil[1]) - Math.max(0, 1 - Math.min(i, n - 1 - i) / 3) * 0.038, h = mittel(lang, 2).map((w, i) => Math.max(Math.min(w, aus(i)), roh[i] - 0.038 * +(i < 3 || i > n - 4), hoch[i])), boden = unter.map(w => Math.min(...w));
  return { punkte, quer, h, boden, frei: h.map((w, i) => w - boden[i] > 0.2) };
}

/** Weiche Linie auf gleich weit entfernte Punkte gebracht */
function verteile(p: readonly Punkt[]): Punkt[] {
  const neu = [p[0]];
  let rest = SCHRITT;
  for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b.x - a.x, b.y - a.y); let s = rest; for (; s <= l; s += SCHRITT) neu.push({ x: a.x + (b.x - a.x) * s / l, y: a.y + (b.y - a.y) * s / l }); rest = s - l; }
  return neu;
}

/** Der Weg von Hannover nach Frankfurt, ohne die Einfahrten. Leer, wenn keine Straße dorthin führt */
export function linie(karte: Karte): Punkt[] {
  const n = karte.breite, [von, nach] = ['Hannover', 'Frankfurt'].map(name => karte.staedte.find(s => s.name === name)), s = von && nach && strassen(karte).find(({ felder: f }) => [von.feld, nach.feld].every(x => x === f[0] || x === f.at(-1)));
  if (!s) return [];
  const weit = (p: Punkt, z: Punkt) => Math.hypot(p.x - z.x, p.y - z.y);
  let p = (s.felder[0] === von.feld ? s.punkte : [...s.punkte].reverse()).filter(q => weit(q, von) >= ANFANG && weit(q, nach) >= ENDE);
  const glaette = (q: readonly Punkt[]) => q.map((a, i) => i && i < q.length - 1 ? { x: (q[i - 1].x + a.x * 2 + q[i + 1].x) / 4, y: (q[i - 1].y + a.y * 2 + q[i + 1].y) / 4 } : a);
  // Kein Haus wird überrollt: Wo eines zu nah steht, rückt die Linie zur Seite.
  const weiche = ({ x, y }: Punkt): Punkt => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const a = Math.round(x) + dx, b = Math.round(y) + dy;
      if (!karte.bebaut[b * n + a]) continue;
      const rx = x - Math.min(a + HAUS, Math.max(a - HAUS, x)), ry = y - Math.min(b + HAUS, Math.max(b - HAUS, y)), l = Math.hypot(rx, ry);
      if (l > 0 && l < LUFT) { x += rx / l * (LUFT - l); y += ry / l * (LUFT - l); }
    }
    return { x, y };
  };
  for (let k = 0; k < 24; k++) p = glaette(p);
  for (let k = 0; k < 8; k++) p = glaette(p.map(weiche));
  return p.length > 12 ? verteile(p.map(weiche)) : [];
}

/** Stützpunkt, der diesem Ort am nächsten liegt */
export const naechster = (punkte: readonly Punkt[], x: number, y: number): number => { let best = 0, wert = Infinity; punkte.forEach((p, i) => { const w = Math.hypot(p.x - x, p.y - y); if (w < wert) { wert = w; best = i; } }); return best; };

/** Platz für Raststätte und Überführung, solange dort niemand baut. Was schon steht, bleibt stehen. */
export function plaetze(karte: Karte, weg: readonly Punkt[], bisher: Platz): Platz {
  const n = karte.breite, l = weg.length - 1, frei = (f: number) => karte.bezirk[f] >= 0 && (karte.gelaende[f] === GELAENDE.gras || karte.gelaende[f] === GELAENDE.wald) && karte.rohstoff[f] === ROHSTOFF.keiner && !karte.bebaut[f] && !karte.weg[f] && !karte.strasse.includes(f) && !karte.belegt.includes(f);
  const feld = (i: number, s: number) => { const p = weg[i], q = richtung(weg, i); return Math.round(p.y + q[1] * s) * n + Math.round(p.x + q[0] * s); };
  const beste = (um: number, probe: (i: number) => number[]): number[] => { for (let d = 0; d < l * 0.32; d++) for (const i of [Math.round(um * l) + d, Math.round(um * l) - d]) { const t = i > 6 && i < l - 6 ? probe(i) : []; if (t.length) return t; } return []; };
  const rast = bisher.rast >= 0 && frei(bisher.rast) ? bisher.rast : beste(0.52, i => [1, -1].map(s => feld(i, s)).filter(f => {
    // Genau gegenüber, damit die Einfahrt gerade liegt
    const q = richtung(weg, i), dx = f % n - weg[i].x, dy = Math.floor(f / n) - weg[i].y;
    return frei(f) && Math.abs(dx * q[1] - dy * q[0]) < 0.12 && Math.abs(dx * q[0] + dy * q[1]) > 0.9;
  }))[0] ?? -1;
  // Wo die Rampen auslaufen, stört nur, was im Weg steht: ein Haus, Wasser oder die Raststätte.
  const offen = (f: number) => !karte.bebaut[f] && f !== rast && (karte.gelaende[f] === GELAENDE.gras || karte.gelaende[f] === GELAENDE.wald);
  const steht = bisher.bruecke.length > 0 && bisher.bruecke.every((f, i) => i < 2 ? frei(f) && f !== rast : offen(f)), mitte = rast < 0 ? 0.55 * l : naechster(weg, rast % n, Math.floor(rast / n));
  return { rast, bruecke: steht ? bisher.bruecke : beste(mitte / l - 0.17, i => { const f = [feld(i, 1), feld(i, -1)], aus = [feld(i, 1.7), feld(i, -1.7), feld(i, 0)]; return Math.abs(i - mitte) > 7 && f.every(x => frei(x) && x !== rast) && aus.every(offen) ? [...f, ...aus] : []; }) };
}

/** Die ganze Autobahn auf der Karte. Über Gleise und Wasser führt sie auf Brücken. */
export function trasse(karte: Karte, relief: Relief, weg: readonly Punkt[], gleise: readonly (readonly Punkt[])[]): Trasse {
  const n = karte.breite, nah = (p: Punkt) => gleise.some(g => g.some(q => Math.hypot(q.x - p.x, q.y - p.y) < DAMM + 0.13)), kreuzt = weg.map(nah);
  // Quert die Bahn kurz hinter dem Anfang oder kurz vor dem Ende, ist dort für eine Rampe kein Platz.
  let von = 0, bis = weg.length;
  for (let i = 0; i < von + 8 && i < weg.length / 3; i++) if (kreuzt[i]) von = i + 2;
  for (let i = bis - 1; i > bis - 8 && i > weg.length * 2 / 3; i--) if (kreuzt[i]) bis = i - 1;
  const p = weg.slice(von, bis), t = trassiere(p, (x, y) => relief.gehhoehe(x, y), q => karte.gelaende[Math.round(q.y) * n + Math.round(q.x)] === GELAENDE.fluss ? BRUECKENHOEHE + 0.06 : nah(q) ? relief.hoehe(q.x, q.y) + ZUGHOEHE : -Infinity);
  const boden = p.map((q, i) => Math.min(t.boden[i], relief.hoehe(q.x, q.y)));
  return { ...t, boden, frei: t.h.map((w, i) => w - boden[i] > 0.2) };
}
