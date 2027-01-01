import { BufferAttribute, type BufferGeometry } from 'three';
import type { Punkt, Rechteck, Stadtbild } from '../../schlachtsicht';
import { Modell } from '../modell';
import { rausch, streu } from '../relief';
import { leinwand, TIEFE, TISCH, WASSER } from './grund';
import { FELD, TANNEN, uferkanten, type Grundriss } from './stadtbild';

/* Der Boden einer Kleinstadt: Wiesen statt Pflaster, Böschungen statt Kaimauern und rundherum Hügel mit Wald. Für die Großstadt steht dasselbe in `grund.ts`. */
const WIESE = ['#93a55d', '#9bab63', '#8a9c56', '#a3ad68'], ACKER = ['#b7a566', '#a89a5c', '#c0ad72', '#9c9a56', '#aab069'], WEG = '#b29c71', WEG_RAND = '#9f9a63', STRASSE = '#938a7a', BORD = '#b5aa92', WALDBODEN = '#6f8147';
const LAUB = ['#7f9c4a', '#8ba650', '#6f9145', '#a0a452'];
const drin = (l: readonly (Rechteck | readonly [...Rechteck, string])[], x: number, y: number): boolean => l.some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]);
const sanft = (t: number): number => { const a = Math.min(1, Math.max(0, t)); return a * a * (3 - 2 * a); };

/** Der Boden als ein Bild im geraden Raster, ein Feld ist 1 breit */
export function landboden(g: Grundriss, bild: Stadtbild, ids: readonly string[], punkte: number): HTMLCanvasElement {
  const { stadt } = g, land = bild.land!, b = stadt.breite, h = stadt.hoehe, [l, c] = leinwand(b * punkte, h * punkte); c.scale(punkte, punkte); c.lineCap = c.lineJoin = 'round';
  const alle = (f: (z: string, x: number, y: number) => void): void => stadt.zeilen.forEach((zeile, y) => [...zeile].forEach((z, x) => f(z, x, y))), haus = (x: number, y: number): boolean => 'habfk'.includes(g.zeichen(x, y) || '-');
  const viertel = new Map<number, string>(); stadt.viertel.forEach(v => v.felder.forEach(f => viertel.set(f, ids[v.nr])));
  const linie = (p: readonly Punkt[], w: number, f: string): void => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x + 0.5, y + 0.5)); c.stroke(); };
  const fleck = (x: number, y: number, r: number, f: string): void => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, r, r * 0.8, x + y, 0, 7); c.fill(); };
  // Erst überall Wiese, dann je Viertel sein Boden, mit ausgefransten Rändern
  c.fillStyle = WIESE[0]; c.fillRect(0, 0, b, h); for (let i = 0; i < b * h * 1.6; i++) fleck(streu(i, 1, 21) * b, streu(i, 2, 21) * h, 0.5 + streu(i, 3, 21) * 1.2, `${WIESE[i % 4]}66`);
  alle((z, x, y) => { const id = viertel.get(y * b + x); if (!id || z === ':' || id === 'wiesengrund') return; c.fillStyle = bild.viertel[id].pflaster; c.fillRect(x - 0.02, y - 0.02, 1.04, 1.04); for (let i = 0; i < 3; i++) fleck(x + streu(x, y, 30 + i), y + streu(y, x, 30 + i), 0.45 + 0.3 * streu(x, y, 33 + i), bild.viertel[id].pflaster); });
  // Äcker und Weiden zwischen den Höfen: schmale Streifen, jeder in seiner Farbe
  for (const [x0, y0, x1, y1] of [[8, 5, 10.6, 9.6], [23, 5, 26.6, 9], [32.6, 5, 37, 9.4], [30, 5.4, 34, 8.8], [41, 5, 42.2, 9.6], [52, 5, 54, 9.6], [41, 0, 46, 0.9], [22, 0, 30, 0.9], [8, 0, 18, 0.9], [28, 1, 29.8, 3.9]] as const) {
    const n = Math.max(2, Math.round((x1 - x0) / 0.9)); for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * i / n, w = (x1 - x0) / n; c.fillStyle = ACKER[Math.floor(streu(i, x0, 7) * 5)]; c.fillRect(x, y0, w, y1 - y0); c.strokeStyle = 'rgba(96,92,46,0.35)'; c.lineWidth = 0.035; for (let y = y0 + 0.1; y < y1; y += 0.16) { c.beginPath(); c.moveTo(x + 0.04, y); c.lineTo(x + w - 0.04, y); c.stroke(); } }
  }
  // Waldboden
  for (const [x0, y0, x1, y1] of land.wald) for (let i = 0; i < (x1 - x0 + 1) * (y1 - y0 + 1) * 5; i++) fleck(x0 + streu(i, x0, 41) * (x1 - x0 + 1), y0 + streu(i, y0, 42) * (y1 - y0 + 1), 0.4 + 0.5 * streu(i, 3, 43), i % 3 ? `${WALDBODEN}99` : 'rgba(86,98,52,0.5)');
  // Befestigte Plätze, dann Wege und Straßen
  for (const [x0, y0, x1, y1, f] of land.plaetze) { c.fillStyle = f; c.beginPath(); c.roundRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0.5); c.fill(); }
  for (const s of bild.strassen) if (s.weg) { linie(s.punkte, s.breit + 0.34, `${WEG_RAND}cc`); linie(s.punkte, s.breit, WEG); for (const d of [-0.15, 0.15]) { const quer = Math.abs(s.punkte[0][0] - s.punkte[s.punkte.length - 1][0]) < Math.abs(s.punkte[0][1] - s.punkte[s.punkte.length - 1][1]); linie(s.punkte.map(([x, y]): Punkt => quer ? [x + d, y] : [x, y + d]), 0.09, 'rgba(112,92,58,0.45)'); } linie(s.punkte, 0.07, 'rgba(146,158,88,0.6)'); }
  for (const s of bild.strassen) if (!s.weg) linie(s.punkte, s.breit + 0.2, BORD); for (const s of bild.strassen) if (!s.weg) linie(s.punkte, s.breit, STRASSE);
  // Um jedes Haus ein Streifen: am Hof getretene Erde, in der Stadt Platten
  for (const [um, art] of [[0.3, 0], [0.22, 1]] as const) alle((_, x, y) => { if (!haus(x, y)) return; const hof = viertel.get(y * b + x) === 'wiesengrund'; c.fillStyle = hof ? art ? '#b3a278' : '#a39a68' : art ? '#bdb199' : '#9f9682'; c.beginPath(); c.roundRect(x - um, y - um, 1 + 2 * um, 1 + 2 * um, um); c.fill(); });
  // Höfe und Gärten: Gras und Beete
  alle((z, x, y) => {
    if (z !== ':' || ![[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].filter(([i, j]) => haus(x + i, y + j)).length) return;
    const um = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([i, j]) => haus(x + i, y + j)).length; if (!um) return;
    fleck(x + 0.5, y + 0.5, 0.52, '#98a660'); if (streu(x, y, 90) < 0.42) for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#7c8f45' : '#8b6f4a'; c.fillRect(x + 0.16, y + 0.16 + i * 0.17, 0.68, 0.1); }
  });
  alle((z, x, y) => { if ('bfk'.includes(z)) { c.fillStyle = '#9a907b'; c.fillRect(x, y, 1.01, 1.01); } });
  // Kopfsteinpflaster und Körnung
  for (let i = 0; i < b * h * 16; i++) { const x = streu(i, 1, 1) * b, y = streu(i, 2, 2) * h, k = 0.045 + streu(i, 3, 3) * 0.09; c.fillStyle = streu(i, 4, 4) > 0.5 ? 'rgba(255,246,216,0.13)' : 'rgba(54,52,30,0.12)'; c.fillRect(x, y, k, k * 0.7); }
  // Gleise: Schotter, Schwellen, Schienen
  stadt.zeilen.forEach((zeile, y) => { const a = zeile.indexOf('+'), e = zeile.lastIndexOf('+') + 1; if (a < 0) return; c.fillStyle = '#8d8571'; c.fillRect(a, y + 0.04, e - a, 0.92); c.fillStyle = '#7d7466'; c.fillRect(a, y + 0.14, e - a, 0.72); c.fillStyle = '#5b4a3a'; for (let x = a + 0.05; x < e; x += 0.23) c.fillRect(x, y + 0.24, 0.1, 0.52); for (const d of [0.37, 0.63]) { c.fillStyle = '#4c443a'; c.fillRect(a, y + d - 0.01, e - a, 0.06); c.fillStyle = '#cfcdc6'; c.fillRect(a, y + d - 0.02, e - a, 0.035); } });
  // Nasser Saum am Ufer
  for (const { a, b: e } of uferkanten(g)) if (!drin(land.kai, Math.floor(a[0]), Math.floor(a[1]))) { c.strokeStyle = 'rgba(122,112,70,0.55)'; c.lineWidth = 0.34; c.beginPath(); c.moveTo(...a); c.lineTo(...e); c.stroke(); }
  for (let i = 0; i < 300; i++) { const x = streu(i, 5, 1) * b, y = streu(i, 6, 2) * h, r = 1 + streu(i, 7, 3) * 3.4, v = c.createRadialGradient(x, y, 0, x, y, r), f = streu(i, 8, 4) > 0.5 ? '255,244,205' : '60,62,36'; v.addColorStop(0, `rgba(${f},0.1)`); v.addColorStop(1, `rgba(${f},0)`); c.fillStyle = v; c.fillRect(x - r, y - r, r * 2, r * 2); }
  return l;
}

/* ---------- Rund um den Stadtplan ---------- */

/** Zeichen des Plans, am Rand einfach geradeaus fortgesetzt: So laufen Fluss, Straße und Gleis hinaus. */
const weiter = (g: Grundriss, x: number, y: number): string => g.zeichen(Math.min(g.stadt.breite - 1, Math.max(0, x)), Math.min(g.stadt.hoehe - 1, Math.max(0, y)));
/** Wo eine Straße den Rand kreuzt, und wohin sie dort weiterläuft */
const ausfahrten = (g: Grundriss, bild: Stadtbild): { u: number; v: number; dx: number; dy: number; breit: number; weg: boolean }[] => {
  const { breite: b, hoehe: h } = g.stadt; return bild.strassen.flatMap(s => [s.punkte[0], s.punkte[s.punkte.length - 1]].flatMap(([x, y]) => { const dx = x < 0 ? -1 : x > b - 0.5 ? 1 : 0, dy = dx ? 0 : y < 0 ? -1 : y > h - 0.5 ? 1 : 0; return dx || dy ? [{ u: dx < 0 ? 0 : dx > 0 ? b : x + 0.5, v: dy < 0 ? 0 : dy > 0 ? h : y + 0.5, dx, dy, breit: s.breit, weg: !!s.weg }] : []; }));
};
/** Wie hoch das Land an dieser Ecke liegt, in Einheiten des Bildes. Im Stadtplan ist alles flach, an Wasser, Gleis und Straße bleibt ein Tal. */
export function landhoehe(g: Grundriss, bild: Stadtbild): (u: number, v: number) => number {
  const { breite: b, hoehe: h } = g.stadt, land = bild.land!, tief: Punkt[] = ausfahrten(g, bild).map(a => [a.u, a.v]);
  for (let x = 0; x < b; x++) for (const [y, v] of [[0, 0], [h - 1, h]]) if ('~+'.includes(g.zeichen(x, y))) tief.push([x + 0.5, v]); for (let y = 0; y < h; y++) for (const [x, u] of [[0, 0], [b - 1, b]]) if ('~+'.includes(g.zeichen(x, y))) tief.push([u, y + 0.5]);
  return (u, v) => {
    const cu = Math.min(b, Math.max(0, u)), cv = Math.min(h, Math.max(0, v)), weg = Math.hypot(u - cu, v - cv); if (!weg) return 0;
    const tal = tief.reduce((d, [x, y]) => Math.min(d, Math.hypot(x - cu, y - cv)), 99);
    return land.huegel * sanft(weg / (land.umland * 0.95)) * sanft((tal - 0.9) / 4) * (0.45 + 0.75 * rausch(u * 0.17, v * 0.17, 5));
  };
}
/** Hügel, Wald und was über den Rand hinausläuft, dazu die Schnittkante: Die Stadt liegt auch hier wie ein Planspiel auf dem Kartentisch. */
export function umland(g: Grundriss, bild: Stadtbild, dicht: number): BufferGeometry {
  const m = new Modell(), { breite: b, hoehe: h } = g.stadt, P = bild.land!.umland, hoch = landhoehe(g, bild), nass = (x: number, y: number): boolean => '~='.includes(weiter(g, x, y)), ort = (u: number, v: number, y = hoch(u, v)): [number, number, number] => { const [X, Z] = g.biege(u * FELD, v * FELD); return [X, y, Z]; };
  for (let y = -P; y < h + P; y++) for (let x = -P; x < b + P; x++) {
    if (x >= 0 && x < b && y >= 0 && y < h) continue;
    if (nass(x, y)) { m.flaeche([x * FELD, -TIEFE, (y + 1) * FELD], [(x + 1) * FELD, -TIEFE, (y + 1) * FELD], [(x + 1) * FELD, -TIEFE, y * FELD], [x * FELD, -TIEFE, y * FELD], '#4a6058'); continue; }
    const mitte = hoch(x + 0.5, y + 0.5), wald = mitte > 0.12 && streu(Math.floor(x / 3), Math.floor(y / 3), 61) < 0.86, f = wald ? streu(x, y, 62) < 0.5 ? '#61733f' : '#697b44' : mitte < 0.1 && streu(x >> 2, y >> 1, 63) < 0.22 ? ACKER[Math.floor(streu(x >> 2, y >> 1, 64) * 5)] : streu(x, y, 65) < 0.5 ? '#93a55d' : '#97a860';
    /* Die Diagonale läuft quer zum Hang, sonst sieht man das Raster. */
    const q = [ort(x, y + 1), ort(x + 1, y + 1), ort(x + 1, y), ort(x, y)]; if ((x + y) % 2) { m.dreieck(q[0], q[1], q[2], f); m.dreieck(q[0], q[2], q[3], f); } else { m.dreieck(q[1], q[2], q[3], f); m.dreieck(q[1], q[3], q[0], f); }
    if (!wald) { if (mitte > 0.02 && streu(x, y, 66) < 0.12 * dicht) baum(m, ort(x + 0.5, y + 0.5), x * 91 + y, false); continue; }
    for (let i = 0; i < 3; i++) if (streu(x, y, 67 + i) < 0.86 * dicht) { const u = x + 0.1 + 0.8 * streu(x, y, 70 + i), v = y + 0.1 + 0.8 * streu(y, x, 72 + i); baum(m, ort(u, v), x * 131 + y * 17 + i, streu(x, y, 74 + i) < 0.8); }
  }
  const band = (a: { u: number; v: number; dx: number; dy: number }, von: number, bis: number, y: number, f: string): void => { const p = (k: number, s: number): [number, number, number] => ort(a.u + a.dx * k + (a.dy ? s : 0), a.v + a.dy * k + (a.dx ? s : 0), y); const q = [p(0, von), p(P, von), p(P, bis), p(0, bis)] as const; if ((a.dx || -a.dy) > 0) m.flaeche(q[3], q[2], q[1], q[0], f); else m.flaeche(q[0], q[1], q[2], q[3], f); };
  for (const a of ausfahrten(g, bild)) { band(a, -a.breit / 2 - 0.1, a.breit / 2 + 0.1, 0.012, a.weg ? WEG_RAND : BORD); band(a, -a.breit / 2, a.breit / 2, 0.017, a.weg ? WEG : STRASSE); }
  for (let y = 0; y < h; y++) for (const [x, dx] of [[0, -1], [b - 1, 1]]) if (g.zeichen(x, y) === '+') { const a = { u: dx < 0 ? 0 : b, v: y + 0.5, dx, dy: 0 }; band(a, -0.46, 0.46, 0.012, '#857c6a'); for (let k = 0.1; k < P; k += 0.46) { const [X, Y, Z] = ort(a.u + dx * k, a.v, 0.015); m.quader(X, Y, Z, 0.08, 0.008, 0.3, '#5b4a3a'); } for (const d of [-0.13, 0.13]) band(a, d - 0.025, d + 0.025, 0.03, '#cfcdc6'); }
  // Schnittkante am äußeren Rand
  const s = ['#8b8a55', '#8a6c49', '#6d543a', '#554639'], tief = [0, -0.16, -0.6, -1.2, TISCH], rand = (n: number, zelle: (i: number) => Punkt, p: (i: number) => Punkt): void => { for (let i = 0; i < n; i++) { const wasser = nass(...zelle(i)), A = p(i), E = p(i + 1), ya = wasser ? -TIEFE : hoch(...A), ye = wasser ? -TIEFE : hoch(...E); for (let k = 0; k < 4; k++) { const oa = k ? Math.min(tief[k], ya) : ya, oe = k ? Math.min(tief[k], ye) : ye, u = tief[k + 1]; if (u >= oa && u >= oe) continue; m.flaeche(ort(...A, Math.min(u, oa)), ort(...E, Math.min(u, oe)), ort(...E, oe), ort(...A, oa), s[k]); } } }, W = b + 2 * P, H = h + 2 * P;
  rand(W, i => [i - P, h + P - 1], i => [i - P, h + P]); rand(H, i => [b + P - 1, h + P - 1 - i], i => [b + P, h + P - i]); rand(W, i => [b + P - 1 - i, -P], i => [b + P - i, -P]); rand(H, i => [-P, i - P], i => [-P, i - P]);
  const geo = m.geometrie(); geo.computeVertexNormals(); return geo;
}
function baum(m: Modell, [x, y, z]: [number, number, number], nr: number, spitz: boolean): void {
  const k = 0.85 + 0.5 * streu(nr, 3, 81), f = (spitz ? TANNEN : LAUB)[Math.floor(streu(nr, 5, 82) * (spitz ? 5 : 4))], w = streu(nr, 7, 83) * 2;
  m.bei(x, y - 0.03, z, w, () => m.mal(k, () => spitz ? m.rohr(0, 0.03, 0, 0.17, 0, 0.4, f, 5).rohr(0, 0.22, 0, 0.12, 0, 0.34, aufhellen(f), 5) : m.klumpen(0, 0.06, 0, 0.19, 0.36, f, 4)));
}
const aufhellen = (hex: string): string => `#${[1, 3, 5].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * 1.14)).toString(16).padStart(2, '0')).join('')}`;

/* ---------- Ufer ---------- */

/** Böschungen aus Gras und Schilf, im Ort auch gemauert, dazu der Grund unter dem Wasser. Auch draußen vor dem Rand des Plans */
export function landufer(g: Grundriss, bild: Stadtbild): BufferGeometry {
  const m = new Modell(), { breite: b, hoehe: h } = g.stadt, { kai, umland: P } = bild.land!, kanten = weiteKanten(g, P), ort = (p: Punkt): Punkt => g.biege(p[0] * FELD, p[1] * FELD), schluessel = (p: Punkt): string => `${p[0]}:${p[1]}`;
  /* Je Ecke des Ufers zeigt ein Pfeil ins Wasser, gemittelt aus beiden Kanten. So schließt die Böschung ohne Lücke. */
  const pfeil = new Map<string, [number, number]>(), teile = kanten.map(k => { const A = ort(k.a), E = ort(k.b), L = Math.hypot(E[0] - A[0], E[1] - A[1]) || 1; let nx = -(E[1] - A[1]) / L, nz = (E[0] - A[0]) / L; if (nx * k.land[0] + nz * k.land[1] > 0) { nx = -nx; nz = -nz; } for (const p of [k.a, k.b]) { const n = pfeil.get(schluessel(p)) ?? [0, 0]; pfeil.set(schluessel(p), [n[0] + nx, n[1] + nz]); } return { ...k, A, E }; });
  const hinein = (p: Punkt, A: Punkt, weit: number): Punkt => { const [x, z] = pfeil.get(schluessel(p))!, L = Math.hypot(x, z) || 1; return [A[0] + x / L * weit, A[1] + z / L * weit]; };
  const streifen = (a: [Punkt, number], e: [Punkt, number], a2: [Punkt, number], e2: [Punkt, number], f: string): void => { const v = ([p, y]: [Punkt, number]): [number, number, number] => [p[0], y, p[1]], x1 = e[0][0] - a[0][0], z1 = e[0][1] - a[0][1], x2 = a2[0][0] - a[0][0], z2 = a2[0][1] - a[0][1]; if (z1 * x2 - x1 * z2 > 0) m.flaeche(v(a), v(e), v(e2), v(a2), f); else m.flaeche(v(e), v(a), v(a2), v(e2), f); };
  teile.forEach(({ a, b: e, A, E }, i) => {
    const innen = a[0] >= 0 && a[1] >= 0 && e[0] <= b && e[1] <= h;
    if (innen && drin(kai, Math.floor(Math.min(a[0], e[0])), Math.floor(Math.min(a[1], e[1])))) {
      const A1 = hinein(a, A, 0.05), E1 = hinein(e, E, 0.05), A0 = hinein(a, A, -0.1), E0 = hinein(e, E, -0.1); streifen([A0, 0.045], [E0, 0.045], [A1, 0.045], [E1, 0.045], '#cdc1a8'); streifen([A1, 0.045], [E1, 0.045], [hinein(a, A, 0.07), -TIEFE], [hinein(e, E, 0.07), -TIEFE], i % 2 ? '#a4967c' : '#9c8e74'); streifen([A0, 0.0], [E0, 0.0], [A0, 0.045], [E0, 0.045], '#b5a98f'); return;
    }
    const n = (p: Punkt): number => 0.13 + 0.07 * streu(Math.round(p[0] * 2), Math.round(p[1] * 2), 91), A1 = hinein(a, A, n(a)), E1 = hinein(e, E, n(e)), A2 = hinein(a, A, n(a) + 0.13), E2 = hinein(e, E, n(e) + 0.13);
    streifen([hinein(a, A, -0.06), 0.006], [hinein(e, E, -0.06), 0.006], [A1, -0.17], [E1, -0.17], i % 3 ? '#87944f' : '#7f8c4b'); streifen([A1, -0.17], [E1, -0.17], [A2, -0.36], [E2, -0.36], '#9a8a5f'); streifen([A2, -0.36], [E2, -0.36], [hinein(a, A, 0.6), -TIEFE], [hinein(e, E, 0.6), -TIEFE], '#5d6a58');
    if (streu(i, 4, 92) < 0.45) for (let k = 0; k < 3; k++) { const t = streu(i, k, 93), x = A1[0] + (E1[0] - A1[0]) * t, z = A1[1] + (E1[1] - A1[1]) * t, hoehe = 0.14 + 0.1 * streu(i, k, 94); m.bei(x, -0.24, z, i + k, () => { m.dreieck([-0.03, 0, 0], [0.03, 0, 0], [0.01, hoehe, 0.01], '#8f9a4e'); m.dreieck([0.03, 0, 0], [-0.03, 0, 0], [0.01, hoehe, 0.01], '#a3a65a'); m.dreieck([0, 0, -0.03], [0, 0, 0.03], [0, hoehe * 0.9, 0.02], '#99a354'); m.dreieck([0, 0, 0.03], [0, 0, -0.03], [0, hoehe * 0.9, 0.02], '#8a9449'); }); }
  });
  g.stadt.zeilen.forEach((zeile, z) => [...zeile].forEach((c, x) => { if (!'~='.includes(c)) return; const p = [[x, z + 1], [x + 1, z + 1], [x + 1, z], [x, z]].map(q => ort(q as unknown as Punkt)); m.flaeche([p[0][0], -TIEFE, p[0][1]], [p[1][0], -TIEFE, p[1][1]], [p[2][0], -TIEFE, p[2][1]], [p[3][0], -TIEFE, p[3][1]], '#4a6058'); }));
  const geo = m.geometrie(); geo.computeVertexNormals(); return geo;
}
/** Uferkanten wie im Plan, dazu die geraden Stücke draußen */
function weiteKanten(g: Grundriss, P: number): { a: Punkt; b: Punkt; land: Punkt }[] {
  const { breite: b, hoehe: h } = g.stadt, liste = uferkanten(g), nass = (x: number, y: number): boolean => '~='.includes(weiter(g, x, y));
  for (const [x, dx] of [[0, -1], [b - 1, 1]]) for (let y = 1; y < h; y++) if (nass(x, y) !== nass(x, y - 1)) for (let k = 0; k < P; k++) { const u = dx < 0 ? -k - 1 : b + k; liste.push({ a: [u, y], b: [u + 1, y], land: [0, nass(x, y) ? -1 : 1] }); }
  for (const [y, dy] of [[0, -1], [h - 1, 1]]) for (let x = 1; x < b; x++) if (nass(x, y) !== nass(x - 1, y)) for (let k = 0; k < P; k++) { const v = dy < 0 ? -k - 1 : h + k; liste.push({ a: [x, v], b: [x, v + 1], land: [nass(x, y) ? -1 : 1, 0] }); }
  return liste;
}
/** Hängt an die Wasserfläche des Plans die Stücke draußen an. Dort fließt es geradeaus weiter. */
export function weitesWasser(g: Grundriss, P: number, geo: BufferGeometry): BufferGeometry {
  const { breite: b, hoehe: h } = g.stadt, pos = [...geo.attributes.position.array], nah = [...geo.attributes.nah.array], n = 3, kanten = weiteKanten(g, P), zellen: Punkt[] = [];
  for (let y = -P; y < h + P; y++) for (let x = -P; x < b + P; x++) if ((x < 0 || x >= b || y < 0 || y >= h) && '~='.includes(weiter(g, x, y))) zellen.push([x, y]);
  const weit = (x: number, y: number): number => kanten.reduce((d, k) => Math.min(d, Math.hypot(x - Math.min(k.b[0], Math.max(k.a[0], x)), y - Math.min(k.b[1], Math.max(k.a[1], y)))), 9) * FELD;
  for (const [x, y] of zellen) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const [a, e] of [[0, 1], [1, 1], [1, 0], [0, 1], [1, 0], [0, 0]]) { const u = x + (i + a) / n, v = y + (j + e) / n, [X, Z] = g.biege(u * FELD, v * FELD); pos.push(X, WASSER, Z); nah.push(weit(u, v)); }
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('nah', new BufferAttribute(new Float32Array(nah), 1)); return geo;
}

/* ---------- Kartentisch ---------- */

/** Der Tisch unter dem Modell: eine Wanderkarte mit Höhenlinien, Wald, Fluss, Straßen und Bahn. Gemalt wird in Einheiten des Bildes, Ursprung ist die Ecke des Plans. */
export function landkarte(c: CanvasRenderingContext2D, g: Grundriss, bild: Stadtbild, [x0, z0, W, H]: readonly [number, number, number, number]): void {
  const { B, T } = g, { breite: b, hoehe: h } = g.stadt, X = x0 + W, Z = z0 + H, linie = (p: number[][], w: number, f: string): void => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); p.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](x, z)); c.stroke(); };
  c.lineJoin = c.lineCap = 'round'; c.fillStyle = '#bcb48a'; c.fillRect(x0, z0, W, H);
  const hoehe = (x: number, z: number): number => rausch(x * 0.085 + 9, z * 0.085 + 4, 3) + 0.5 * rausch(x * 0.2, z * 0.2, 7);
  // Wald als grüne Flächen mit kleinen Baumzeichen, darüber Höhenlinien
  for (let z = z0; z < Z; z += 0.5) for (let x = x0; x < X; x += 0.5) if (hoehe(x, z) > 0.78) { c.fillStyle = '#a3a670'; c.beginPath(); c.arc(x, z, 0.62, 0, 7); c.fill(); }
  for (let z = z0; z < Z; z += 1.1) for (let x = x0; x < X; x += 1.1) { const u = x + streu(x * 10, z * 10, 1) * 0.8, v = z + streu(x * 10, z * 10, 2) * 0.8; if (hoehe(u, v) < 0.86) continue; c.fillStyle = 'rgba(70,92,48,0.62)'; c.beginPath(); c.moveTo(u, v - 0.34); c.lineTo(u + 0.17, v + 0.12); c.lineTo(u - 0.17, v + 0.12); c.fill(); }
  c.strokeStyle = 'rgba(126,92,52,0.42)'; c.lineWidth = 0.05; for (let s = 0.35; s < 1.5; s += 0.13) hoehenlinie(c, hoehe, s, x0, z0, X, Z);
  // Was am Rand hinausläuft, läuft auf der Karte weiter
  const bogen = (u: number, v: number, dx: number, dy: number, w: number): number[][] => Array.from({ length: 30 }, (_, i) => { const k = (bild.land!.umland * FELD * 0.9) + i * 1.5, a = Math.sin(k / 7 + u + v) * w * Math.min(1, i / 6); return [u + dx * k + (dy ? a : 0), v + dy * k + (dx ? a : 0)]; });
  const fluss = (zellen: number[], dx: number, dy: number): void => { if (!zellen.length) return; const mitte = (zellen[0] + zellen[zellen.length - 1] + 1) / 2 * FELD, breit = zellen.length * FELD, p = bogen(dx ? dx < 0 ? 0 : B : mitte, dx ? mitte : dy < 0 ? 0 : T, dx, dy, 2.4); linie(p, breit + 0.3, '#5d8790'); linie(p, breit, '#8fadaa'); };
  const nass = (n: number, z: (i: number) => string): number[] => Array.from({ length: n }, (_, i) => i).filter(i => z(i) === '~'); fluss(nass(h, y => g.zeichen(b - 1, y)), 1, 0); fluss(nass(h, y => g.zeichen(0, y)), -1, 0); fluss(nass(b, x => g.zeichen(x, h - 1)), 0, 1);
  for (const a of ausfahrten(g, bild)) { const p = bogen(a.u * FELD, a.v * FELD, a.dx, a.dy, a.weg ? 1.2 : 1.8); linie(p, a.weg ? 0.14 : 0.4, '#8a6a44'); if (!a.weg) linie(p, 0.26, '#efe3bd'); }
  for (let y = 0; y < h; y++) if (g.zeichen(0, y) === '+') { const p = bogen(0, (y + 0.5) * FELD, -1, 0, 1.4); linie(p, 0.16, '#4d3d2e'); c.setLineDash([0.5, 0.5]); linie(p, 0.08, '#e9dfc0'); c.setLineDash([]); }
}
/** Linie gleicher Höhe, Zelle für Zelle */
function hoehenlinie(c: CanvasRenderingContext2D, f: (x: number, z: number) => number, s: number, x0: number, z0: number, x1: number, z1: number): void {
  const d = 0.8; c.beginPath();
  for (let z = z0; z < z1; z += d) for (let x = x0; x < x1; x += d) {
    const e = [[x, z], [x + d, z], [x + d, z + d], [x, z + d]].map(([a, b]) => [a, b, f(a, b) - s]), p: number[][] = []; for (let i = 0; i < 4; i++) { const [a, b] = [e[i], e[(i + 1) % 4]]; if (a[2] > 0 !== b[2] > 0) { const t = a[2] / (a[2] - b[2]); p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
    if (p.length >= 2) { c.moveTo(p[0][0], p[0][1]); c.lineTo(p[1][0], p[1][1]); }
  }
  c.stroke();
}
