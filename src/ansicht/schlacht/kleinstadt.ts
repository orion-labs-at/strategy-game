import { Modell } from '../modell';
import { DACH, GLAS, HOLZ, PUTZ, ruinenwand, RUSS, SCHUTT, schutt, ZIEGEL, type P, type Stufe } from './haeuser';
import { FELD, TIEF, type Kleintyp } from './stadtbild';

/*
 * Häuser der Kleinstadt: niedrig, steile Dächer, oft Fachwerk. Aufgestellt werden sie wie die Mietshäuser: vorn ist +z bei 0, Ecken stehen mit ihrer äußeren Kante bei 0.
 * Balken sind flache Streifen auf der Wand. Echte Balken hätten sechsmal so viele Flächen, und aus dieser Entfernung sieht es niemand.
 */
const BALKEN = '#4b3525', BRETT = '#6b5138', BRETT_HELL = '#7d6146', LADEN = ['#4f6b52', '#7d3f30', '#4d6472'], RAHMEN = '#f6f0e0', SOCKEL = '#a89c88';
const EG = 0.2, OG = 0.155;
const putz = (m: Modell, f: () => void): Modell => m.leuchtend(PUTZ, f), dach = (m: Modell, f: () => void): Modell => m.leuchtend(DACH, f);
/** Geschosse über dem Erdgeschoss */
const OBEN: Readonly<Record<Kleintyp, number>> = { giebel: 1, traufe: 1, doppel: 2, eckgiebel: 1, bauernhaus: 0, scheune: 0, anbau: 0 };
const wandhoch = (typ: Kleintyp): number => typ === 'scheune' ? 0.34 : typ === 'bauernhaus' ? 0.25 : EG + OG * OBEN[typ];
/** So steil steht ein Giebel dieser Breite. Breite Häuser bekommen kein doppelt so hohes Dach. */
const firsthoch = (breit: number): number => Math.min(0.56, breit * 0.62);

/** Ein Streifen auf der Wand von p nach q, `d` breit */
function strich(m: Modell, x0: number, y0: number, x1: number, y1: number, z: number, d: number, hex = BALKEN): void {
  const L = Math.hypot(x1 - x0, y1 - y0) || 1, a = -(y1 - y0) / L * d / 2, b = (x1 - x0) / L * d / 2;
  m.flaeche([x0 - a, y0 - b, z], [x1 - a, y1 - b, z], [x1 + a, y1 + b, z], [x0 + a, y0 + b, z], hex);
}
/** Gebälk eines Geschosses: Schwelle, Rähm, Ständer und in den äußeren Gefachen eine Strebe */
function gebaelk(m: Modell, l: number, r: number, u: number, o: number, z: number, n: number): void {
  strich(m, l, u + 0.011, r, u + 0.011, z, 0.026); strich(m, l, o - 0.011, r, o - 0.011, z, 0.024);
  for (let i = 0; i <= n; i++) { const x = l + 0.011 + (r - l - 0.022) * i / n; strich(m, x, u, x, o, z, 0.022); }
  const g = (r - l) / n; strich(m, l + 0.015, u + 0.02, l + g, o - 0.02, z, 0.018); strich(m, r - 0.015, u + 0.02, r - g, o - 0.02, z, 0.018);
}
/** Eine Hausseite, nach +z gesehen: Erdgeschoss mit Tür, darüber Fenster mit Läden oder Gebälk */
function front(m: Modell, l: number, r: number, z: number, oben: number, fach: boolean, { tuer = true, laden = 0, kaputt = false } = {}): void {
  const b = r - l, n = Math.max(2, Math.round(b / 0.15)), achsen = Math.max(1, Math.round(b / 0.3)), glas = kaputt ? RUSS : GLAS;
  m.flaeche([l, 0, z + 0.004], [r, 0, z + 0.004], [r, 0.035, z + 0.004], [l, 0.035, z + 0.004], SOCKEL);
  const mitte = (i: number): number => l + b * (i + 0.5) / achsen;
  for (let i = 0; i < achsen; i++) {
    if (tuer && i === Math.floor(achsen / 2)) m.flaeche([mitte(i) - 0.045, 0, z + 0.008], [mitte(i) + 0.045, 0, z + 0.008], [mitte(i) + 0.045, 0.15, z + 0.008], [mitte(i) - 0.045, 0.15, z + 0.008], BRETT);
    else m.fenster(0, z, mitte(i), mitte(i), 1, 0.07, 0.082, 0.085, glas, RAHMEN);
  }
  for (let e = 0; e < oben; e++) {
    const u = EG + OG * e;
    if (fach) gebaelk(m, l, r, u, u + OG, z + 0.005, n);
    for (let i = 0; i < achsen; i++) {
      m.fenster(0, z + 0.004, mitte(i), mitte(i), 1, u + 0.045, 0.07, 0.078, glas, RAHMEN);
      if (!fach && !kaputt) for (const s of [-1, 1]) { const x = mitte(i) + s * 0.062; m.flaeche([x - 0.018, u + 0.04, z + 0.007], [x + 0.018, u + 0.04, z + 0.007], [x + 0.018, u + 0.128, z + 0.007], [x - 0.018, u + 0.128, z + 0.007], LADEN[laden % 3]); }
    }
  }
}
function koerper(m: Modell, l: number, r: number, h: number, t = TIEF): void {
  putz(m, () => {
    m.flaeche([l, 0, 0], [r, 0, 0], [r, h, 0], [l, h, 0], '#ffffff').flaeche([r, 0, -t], [l, 0, -t], [l, h, -t], [r, h, -t], '#d3cabb');
    m.flaeche([r, 0, 0], [r, 0, -t], [r, h, -t], [r, h, 0], '#e8e0d2').flaeche([l, 0, -t], [l, 0, 0], [l, h, 0], [l, h, -t], '#e8e0d2');
  });
}
/** Dachfläche als Viereck. Mit `loch` bleibt in der Mitte ein Stück offen, darunter Sparren und Ruß. */
function dachflaeche(m: Modell, a: P, b: P, c: P, d: P, hex: string, loch: boolean): void {
  if (!loch) { dach(m, () => m.flaeche(a, b, c, d, hex)); return; }
  const p = (s: number, t: number): P => [0, 1, 2].map(k => (a[k] * (1 - s) + b[k] * s) * (1 - t) + (d[k] * (1 - s) + c[k] * s) * t) as P;
  dach(m, () => m.flaeche(p(0, 0), p(0.28, 0), p(0.22, 1), p(0, 1), hex).flaeche(p(0.28, 0), p(0.74, 0), p(0.7, 0.3), p(0.25, 0.22), hex).flaeche(p(0.74, 0), p(1, 0), p(1, 1), p(0.82, 1), hex));
  const tief = (q: P): P => [q[0], q[1] - 0.05, q[2]];
  m.flaeche(tief(p(0.2, 0.1)), tief(p(0.84, 0.1)), tief(p(0.84, 1)), tief(p(0.2, 1)), RUSS);
  for (const s of [0.36, 0.5, 0.64]) m.balken(p(s, 0.15), p(s, 0.97), 0.02, HOLZ);
}
/** Satteldach mit First in die Tiefe und Giebel nach vorn und hinten */
function giebeldach(m: Modell, l: number, r: number, h: number, hoch: number, fach: boolean, loch: boolean, t = TIEF, kaputt = loch): void {
  const x = (l + r) / 2, ue = 0.045, v = 0.05, n = -t - 0.02, o = h + hoch, s = hoch / ((r - l) / 2), u = h - ue * s;
  dachflaeche(m, [l - ue, u, n], [l - ue, u, v], [x, o, v], [x, o, n], '#f2ece6', loch); dachflaeche(m, [r + ue, u, v], [r + ue, u, n], [x, o, n], [x, o, v], '#ffffff', false);
  // Ortgang: das helle Brett am Giebel
  for (const [z, d] of [[v, 1], [n, -1]] as const) for (const e of [l - ue, r + ue]) { const a: P = [e, u, z], b: P = [x, o, z], k = (q: P): P => [q[0], q[1] - 0.035, q[2]]; if ((e < x) === (d > 0)) m.flaeche(k(a), k(b), b, a, '#e6dcc6'); else m.flaeche(k(b), k(a), a, b, '#e6dcc6'); }
  putz(m, () => { m.dreieck([l, h, 0], [r, h, 0], [x, o - 0.01, 0], '#ffffff'); m.dreieck([r, h, -t], [l, h, -t], [x, o - 0.01, -t], '#d3cabb'); });
  const b = r - l, y = (k: number): number => h + hoch * k;
  if (fach) {
    strich(m, l + 0.01, h + 0.01, r - 0.01, h + 0.01, 0.005, 0.024); strich(m, l + b * 0.24, y(0.48), r - b * 0.24, y(0.48), 0.005, 0.022);
    strich(m, x, y(0.48), x, y(0.95), 0.005, 0.02); for (const k of [-1, 1]) { strich(m, x + k * b * 0.14, h, x + k * b * 0.14, y(0.48), 0.005, 0.02); strich(m, x + k * b * 0.3, h + 0.01, x + k * b * 0.16, y(0.46), 0.005, 0.018); }
  }
  m.fenster(0, 0.006, x, x, 1, h + hoch * 0.14, Math.min(0.1, b * 0.14), hoch * 0.24, kaputt ? RUSS : GLAS, RAHMEN);
}
/** Satteldach mit First entlang der Straße und kleinen Gauben */
function traufdach(m: Modell, l: number, r: number, h: number, hoch: number, gauben: number, loch: boolean, t = TIEF): void {
  const ue = 0.05, v = ue, n = -t - ue, z = -t / 2, o = h + hoch, u = h - ue * hoch / (t / 2), L = l - 0.02, R = r + 0.02;
  dachflaeche(m, [L, u, v], [R, u, v], [R, o, z], [L, o, z], '#ffffff', loch); dachflaeche(m, [R, u, n], [L, u, n], [L, o, z], [R, o, z], '#eee6de', false);
  putz(m, () => { m.dreieck([r, h, 0], [r, h, -t], [r, o - 0.01, z], '#e8e0d2'); m.dreieck([l, h, -t], [l, h, 0], [l, o - 0.01, z], '#e8e0d2'); });
  m.flaeche([L, u - 0.02, v], [R, u - 0.02, v], [R, u, v], [L, u, v], '#e6dcc6');
  if (!loch) for (let i = 0; i < gauben; i++) {
    const x = l + (r - l) * (i + 0.5) / gauben, b = 0.13, y = h + hoch * 0.2, g = 0.1, vorn = -t * 0.1;
    putz(m, () => { m.flaeche([x - b / 2, y, vorn], [x + b / 2, y, vorn], [x + b / 2, y + g, vorn], [x - b / 2, y + g, vorn], '#ffffff'); m.dreieck([x - b / 2, y + g, vorn], [x + b / 2, y + g, vorn], [x, y + g + 0.07, vorn], '#ffffff'); });
    m.fenster(0, vorn, x, x, 1, y + 0.02, 0.06, 0.07, GLAS, RAHMEN);
    const tief = (yy: number): number => -(yy - h) / hoch * (t / 2); dach(m, () => { const a = y + g - 0.01, f = y + g + 0.085; m.flaeche([x - b / 2 - 0.02, a, vorn + 0.02], [x, f, vorn + 0.02], [x, f, tief(f)], [x - b / 2 - 0.02, a, tief(a)], '#f2ece6').flaeche([x, f, vorn + 0.02], [x + b / 2 + 0.02, a, vorn + 0.02], [x + b / 2 + 0.02, a, tief(a)], [x, f, tief(f)], '#ffffff'); });
  }
}
const schlot = (m: Modell, x: number, y: number, z: number): void => { m.quader(x, y, z, 0.075, 0.2, 0.075, ZIEGEL, RUSS); };

/** Ein Haus der Kleinstadt in einer von drei Stufen. `breit` in Feldern, `nr` mischt Kleinigkeiten wie die Farbe der Läden. */
export function kleinhaus(typ: Kleintyp, breit: 1 | 2, fach: boolean, stufe: Stufe, nr = 0): Modell {
  const m = new Modell(), ecke = typ === 'eckgiebel', b = ecke ? TIEF : breit * FELD - 0.014, l = ecke ? -b : -b / 2, r = ecke ? 0 : b / 2, h = wandhoch(typ), oben = OBEN[typ], loch = stufe === 1;
  if (typ === 'anbau') return anbau(m, stufe);
  if (stufe === 2) { ruine(m, l, r, typ, breit); return m; }
  koerper(m, l, r, h);
  if (typ === 'scheune') {
    // Bretterwand mit großem Tor, das Dach fast bis zum Boden
    for (const [s, von, bis, w] of [[0, l, r, 0], [1, 0, TIEF, r], [3, -TIEF, 0, -l]] as const) m.bei(0, 0, 0, s * Math.PI / 2, () => { m.flaeche([von, 0, w + 0.003], [bis, 0, w + 0.003], [bis, h, w + 0.003], [von, h, w + 0.003], BRETT_HELL); const n = Math.round((bis - von) / 0.09); for (let i = 1; i < n; i++) { const x = von + (bis - von) * i / n; strich(m, x, 0, x, h, w + 0.006, 0.008, BRETT); } });
    m.flaeche([-0.15, 0, 0.009], [0.15, 0, 0.009], [0.15, 0.27, 0.009], [-0.15, 0.27, 0.009], loch ? RUSS : BRETT); for (const x of [-0.15, 0, 0.15]) strich(m, x, 0, x, 0.27, 0.012, 0.014, '#d8ccb0'); strich(m, -0.15, 0.01, 0, 0.26, 0.012, 0.012, '#d8ccb0'); strich(m, 0.15, 0.01, 0, 0.26, 0.012, 0.012, '#d8ccb0');
    traufdach(m, l, r, h, 0.4, 0, loch);
  } else if (typ === 'giebel' || ecke) {
    front(m, l, r, 0, oben, fach, { laden: nr, kaputt: loch });
    if (ecke) m.bei(0, 0, 0, Math.PI / 2, () => front(m, 0, TIEF, 0, oben, fach, { tuer: false, laden: nr, kaputt: loch })); else m.bei(0, 0, -TIEF, Math.PI, () => front(m, l, r, 0, oben, false, { laden: nr, kaputt: loch }));
    giebeldach(m, l, r, h, firsthoch(b), fach, loch); if (!loch) schlot(m, (l + r) / 2 + b * 0.2, h + firsthoch(b) * 0.5, -TIEF * 0.66);
  } else if (typ === 'doppel') {
    // Zwei schmale Giebel Wand an Wand, der eine ein Stück höher
    for (const [x0, x1, k] of [[l, 0, 0], [0, r, 1]] as const) { front(m, x0, x1, 0, oben, fach !== (k === 1 && nr % 2 === 0), { laden: nr + k, kaputt: loch }); m.bei(0, k * 0.05, 0, 0, () => giebeldach(m, x0 + 0.01, x1 - 0.01, h, firsthoch(b / 2) * 1.2, fach, loch && !k, TIEF, loch)); }
    if (!loch) schlot(m, 0, h + 0.12, -TIEF * 0.5);
  } else {
    front(m, l, r, 0, oben, fach, { laden: nr, kaputt: loch }); m.bei(0, 0, -TIEF, Math.PI, () => front(m, l, r, 0, oben, false, { laden: nr, kaputt: loch }));
    if (fach && !oben) { gebaelk(m, l, r, 0.035, h, 0.003, 7); for (const s of [1, 3]) m.bei(0, 0, 0, s * Math.PI / 2, () => gebaelk(m, s === 1 ? 0 : -TIEF, s === 1 ? TIEF : 0, 0.035, h, r + 0.003, 4)); }
    traufdach(m, l, r, h, typ === 'bauernhaus' ? 0.44 : 0.33, typ === 'bauernhaus' ? 1 : breit > 1 ? 2 : 1, loch); if (!loch) schlot(m, r - 0.16, h + 0.2, -TIEF * 0.56);
  }
  if (loch) { m.flaeche([l + b * 0.1, h - 0.11, 0.011], [l + b * 0.34, h - 0.13, 0.011], [l + b * 0.31, h + 0.02, 0.011], [l + b * 0.14, h + 0.03, 0.011], RUSS); schutt(m, r - b * 0.3, 0.07, 0.09, 0.09); }
  return m;
}
/** Abgebrannt: Mauern vom Erdgeschoss, verkohlte Ständer, der Schornstein steht noch */
function ruine(m: Modell, l: number, r: number, typ: Kleintyp, breit: 1 | 2): void {
  const o = { eg: EG, etage: 0.12, dick: 0.05 }, b = r - l, vorn = breit > 1 ? [1.5, 0.7, 1.2, 0.5, 1.9] : [1.6, 0.6, 1.3], x = (l + r) / 2;
  ruinenwand(m, [l, 0, -0.03], [r, 0, -0.03], vorn, o); ruinenwand(m, [r, 0, -TIEF + 0.03], [l, 0, -TIEF + 0.03], [...vorn].reverse().map(g => Math.min(2, g + 0.3)), o);
  ruinenwand(m, [r - 0.03, 0, -0.03], [r - 0.03, 0, -TIEF + 0.03], [1.7, 1.1], o); ruinenwand(m, [l + 0.03, 0, -TIEF + 0.03], [l + 0.03, 0, -0.03], [0.9, 1.4], o);
  m.quader(x, 0, -TIEF / 2, b - 0.08, 0.04, TIEF - 0.08, '#857866').klumpen(x - b * 0.14, -0.02, -TIEF * 0.45, 0.2 + 0.05 * breit, 0.2, SCHUTT, 6).klumpen(x + b * 0.25, -0.02, -TIEF * 0.6, 0.15, 0.13, ZIEGEL, 5);
  if (typ !== 'scheune') m.quader(x + b * 0.16, 0, -TIEF * 0.55, 0.11, 0.62, 0.1, ZIEGEL, RUSS);
  for (const [a, z, h, k] of [[0.06, -0.06, 0.46, 0.05], [0.42, -0.05, 0.36, -0.04], [0.94, -TIEF + 0.07, 0.5, -0.05]] as const) m.balken([l + b * a, 0, z], [l + b * a + k, h, z - 0.03], 0.03, RUSS);
  m.balken([l + b * 0.08, 0.4, -0.08], [x + b * 0.1, 0.06, -TIEF * 0.5], 0.026, RUSS).balken([x - b * 0.2, 0.02, 0.12], [x + b * 0.05, 0.2, -0.16], 0.024, HOLZ);
  schutt(m, x - b * 0.18, 0.09, 0.13, 0.1, 5);
}
/** Schuppen im Hof, ein Feld groß */
function anbau(m: Modell, stufe: Stufe): Modell {
  const t = FELD, r = FELD / 2 - 0.03;
  if (stufe === 2) { ruinenwand(m, [-r, 0, -0.04], [r, 0, -0.04], [1.2, 0.5], { eg: 0.18, etage: 0.1 }); ruinenwand(m, [r, 0, -t + 0.04], [-r, 0, -t + 0.04], [0.6, 1.3], { eg: 0.18, etage: 0.1 }); return m.klumpen(0.03, -0.02, -t / 2, 0.2, 0.15, SCHUTT, 6).balken([-0.16, 0, -0.1], [0.05, 0.22, -0.3], 0.024, RUSS); }
  m.quader(0, 0, -t / 2, r * 2, 0.24, t - 0.06, BRETT_HELL).flaeche([-0.08, 0, -0.028], [0.08, 0, -0.028], [0.08, 0.18, -0.028], [-0.08, 0.18, -0.028], BRETT);
  dachflaeche(m, [-r - 0.03, 0.21, 0.01], [r + 0.03, 0.21, 0.01], [r + 0.03, 0.38, -t + 0.01], [-r - 0.03, 0.38, -t + 0.01], '#e6ddd2', stufe === 1);
  return m.flaeche([r, 0.24, -0.03], [r, 0.24, -t + 0.03], [r, 0.37, -t + 0.03], [r, 0.24, -0.03], BRETT).flaeche([-r, 0.24, -t + 0.03], [-r, 0.24, -0.03], [-r, 0.24, -0.03], [-r, 0.37, -t + 0.03], BRETT);
}
/** Einfacher Körper für den Schatten */
export function kleinschatten(typ: Kleintyp, breit: 1 | 2, stufe: Stufe): Modell {
  const m = new Modell(), ecke = typ === 'eckgiebel', b = ecke ? TIEF : breit * FELD, x = ecke ? -b / 2 : 0, t = typ === 'anbau' ? FELD : TIEF, h = typ === 'anbau' ? 0.28 : wandhoch(typ), s = '#000';
  if (stufe === 2) return m.quader(x, 0, -0.03, b - 0.05, h * 0.5, 0.05, s).quader(x, 0, -t + 0.03, b - 0.05, h * 0.6, 0.05, s);
  m.quader(x, 0, -t / 2, b - 0.03, h, t - 0.03, s);
  if (stufe || typ === 'anbau') return m;
  if (typ === 'giebel' || ecke) return m.bei(x, h, -t / 2, Math.PI / 2, () => m.satteldach(0, 0, 0, t, firsthoch(b), b - 0.02, s, s, 0));
  if (typ === 'doppel') { for (const k of [-1, 1]) m.bei(k * b / 4, h, -t / 2, Math.PI / 2, () => m.satteldach(0, 0, 0, t, firsthoch(b / 2) * 1.2, b / 2, s, s, 0)); return m; }
  return m.satteldach(x, h, -t / 2, b, typ === 'scheune' ? 0.4 : typ === 'bauernhaus' ? 0.44 : 0.33, t, s, s, 0);
}
/** Nadelbaum */
export const tanne = (): Modell => { const m = new Modell().rohr(0, 0, 0, 0.022, 0.02, 0.1, '#5a4330', 4, ''); return m.leuchtend(PUTZ, () => m.rohr(0, 0.08, 0, 0.16, 0.05, 0.2, '#dfe6da', 5, '').rohr(0, 0.22, 0, 0.125, 0.03, 0.19, '#eef2ea', 5, '').rohr(0, 0.36, 0, 0.09, 0, 0.2, '#ffffff', 5)); };
export const tannenschatten = (): Modell => new Modell().rohr(0, 0.05, 0, 0.15, 0, 0.5, '#000', 5);
