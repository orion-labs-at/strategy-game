import { Modell } from '../modell';
import { FELD, TIEF, type Haustyp } from './stadtbild';

/* Marken im Merkmal `licht`: unter 1 Fenster, GLUT glüht, PUTZ und DACH nehmen die Farbe des einzelnen Hauses an. */
export const GLUT = 2, PUTZ = 3, DACH = 4;
export type Stufe = 0 | 1 | 2;
export type P = [number, number, number];
export const GLAS = '#55707a', RAHMEN = '#f3ead6', SCHUTT = '#a08f7c', HELL = '#b9ab96', ZIEGEL = '#9a5a44', INNEN = '#7d6a55', RUSS = '#3b342d', HOLZ = '#5f4529', KUPFER = '#6d9c8a';
const EG = 0.2, ETAGE = 0.165;

const putz = (m: Modell, f: () => void): Modell => m.leuchtend(PUTZ, f);
const dach = (m: Modell, f: () => void): Modell => m.leuchtend(DACH, f);
export const etagen = (typ: Haustyp): number => typ === 'schlicht' ? 3 : typ === 'hinter' ? 2 : 4;
export const wandhoehe = (typ: Haustyp): number => EG + ETAGE * etagen(typ);

/** Straßenseite eines Mietshauses: Sockel, Gesims, gerahmte Fenster. Vorn ist +z. */
function front(m: Modell, l: number, r: number, z: number, e: number, achsen: number, laden: number, leer = 0): void {
  const b = r - l, h = EG + ETAGE * e, von = l + b / achsen / 2, bis = r - b / achsen / 2, wb = Math.min(0.105, b / achsen * 0.46);
  putz(m, () => {
    m.quader((l + r) / 2, h, z + 0.012, b, 0.03, 0.05, '#fffaf0').quader((l + r) / 2, EG - 0.012, z + 0.006, b, 0.02, 0.022, '#fbf3e2');
    m.flaeche([l, 0, z + 0.008], [r, 0, z + 0.008], [r, EG - 0.01, z + 0.008], [l, EG - 0.01, z + 0.008], '#cfc4b2');
  });
  for (let k = 0; k < e; k++) m.fenster(0, z, von, bis, achsen, EG + 0.036 + k * ETAGE, wb, k ? 0.092 : 0.1, leer && (k * 3 + achsen) % 2 ? RUSS : GLAS, RAHMEN);
  for (let i = 0; i < achsen; i++) {
    const x = achsen === 1 ? (l + r) / 2 : von + (bis - von) * i / (achsen - 1);
    if (i === laden) m.quader(x, 0, z + 0.008, wb * 1.25, 0.155, 0.012, '#5a4230');
    else m.quader(x, 0.045, z + 0.006, wb * 1.5, 0.105, 0.012, leer ? RUSS : '#4a5f66');
  }
}
/** Satteldach ohne Überstand zur Seite, damit eine Zeile dicht schließt. `loch` lässt ein Stück offen und zeigt Sparren. */
function sattel(m: Modell, l: number, r: number, h: number, hoch: number, loch = false): void {
  const v = 0.045, n = -TIEF - 0.02, f = -TIEF / 2, o = h + hoch, b = r - l;
  const seite = (z: number, a: number, c: number, u: number, oo: number): void => {
    const y = (t: number): number => h + 0.03 + hoch * t, zz = (t: number): number => z + (f - z) * t;
    if (z > f) m.flaeche([a, y(u), zz(u)], [c, y(u), zz(u)], [c, y(oo), zz(oo)], [a, y(oo), zz(oo)], '#ffffff'); else m.flaeche([c, y(u), zz(u)], [a, y(u), zz(u)], [a, y(oo), zz(oo)], [c, y(oo), zz(oo)], '#ffffff');
  };
  dach(m, () => {
    if (!loch) { seite(v, l, r, 0, 1); seite(n, l, r, 0, 1); }
    else {
      seite(n, l, l + b * 0.3, 0, 1); seite(n, l + b * 0.3, r, 0, 0.55);
      seite(v, l, l + b * 0.22, 0, 1); seite(v, l + b * 0.22, l + b * 0.5, 0, 0.35); seite(v, l + b * 0.5, l + b * 0.78, 0, 0.18); seite(v, l + b * 0.78, r, 0, 0.8);
    }
    m.quader((l + r) / 2, h, v - 0.012, b, 0.034, 0.026, '#d8d2c6');
  });
  putz(m, () => { for (const [x, s] of [[l, -1], [r, 1]] as const) { const p: P = [x, h, -0.001], q: P = [x, h, -TIEF], t: P = [x, o, f]; if (s > 0) m.dreieck(p, q, t, '#d9cfbd'); else m.dreieck(q, p, t, '#d9cfbd'); } });
  if (loch) { const k = Math.max(4, Math.round(b / 0.16)); m.quader((l + r) / 2, h - 0.02, f, b * 0.98, 0.02, TIEF * 0.9, RUSS); for (let i = 1; i < k; i++) { const x = l + b * i / k; m.balken([x, h + 0.02, v - 0.03], [x, o, f], 0.02, HOLZ).balken([x, h + 0.02, n + 0.03], [x, o, f], 0.02, HOLZ); } }
}
function koerper(m: Modell, l: number, r: number, h: number, t = TIEF): void {
  putz(m, () => {
    m.flaeche([l, 0, 0], [r, 0, 0], [r, h, 0], [l, h, 0], '#ffffff').flaeche([r, 0, -t], [l, 0, -t], [l, h, -t], [r, h, -t], '#cfc6b6');
    m.flaeche([r, 0, 0], [r, 0, -t], [r, h, -t], [r, h, 0], '#e4dccd').flaeche([l, 0, -t], [l, 0, 0], [l, h, 0], [l, h, -t], '#e4dccd');
  });
}
export const schutt = (m: Modell, x: number, z: number, r: number, h: number, n = 5): void => { m.klumpen(x, -0.02, z, r, h, SCHUTT, n).klumpen(x + r * 0.7, -0.01, z + r * 0.45, r * 0.55, h * 0.6, HELL, 5).quader(x - r * 0.6, 0, z + r * 0.5, 0.07, 0.04, 0.05, ZIEGEL); };

/** Wand einer Ruine mit offenen Fenstern. `hoch` nennt je Achse, wie viele Geschosse noch stehen, dazwischen bricht die Kante schräg ab. */
export function ruinenwand(m: Modell, p: P, q: P, hoch: readonly number[], { dick = 0.06, wand = '', eg = EG, etage = ETAGE } = {}): void {
  const dx = q[0] - p[0], dz = q[2] - p[2], L = Math.hypot(dx, dz), w = Math.atan2(-dz, dx), n = hoch.length, a = L / n, y = (g: number): number => g <= 1 ? eg * g : eg + etage * (g - 1), d = dick / 2;
  const male = (f: () => void): void => { if (wand) f(); else putz(m, f); }, hell = wand || '#dccfbb', dunkel = wand || '#c8baa4';
  m.bei(p[0], 0, p[2], w, () => hoch.forEach((g, i) => {
    const x = a * i, voll = Math.floor(g), li = y(i ? Math.max(voll, (g + hoch[i - 1]) / 2) : g), re = y(i < n - 1 ? Math.max(voll, (g + hoch[i + 1]) / 2) : g * 0.92);
    male(() => {
      for (let e = 0; e < voll; e++) {
        const u = y(e), o = y(e + 1), s = u + (e ? 0.05 : 0.035), t = o - 0.034, f = e % 2 ? dunkel : hell;
        // Ein Rahmen um das leere Fenster, vorn und hinten, dazu die Laibung. Volle Quader hätten doppelt so viele Flächen, die nie jemand sieht.
        const l0 = x + a * 0.3, r0 = x + a * 0.7, rahmen: [number, number, number, number][] = [[x, u, l0, o], [r0, u, x + a, o], [l0, u, r0, s], [l0, t, r0, o]];
        for (const [i0, j0, i1, j1] of rahmen) m.flaeche([i0, j0, d], [i1, j0, d], [i1, j1, d], [i0, j1, d], f).flaeche([i1, j0, -d], [i0, j0, -d], [i0, j1, -d], [i1, j1, -d], f);
        m.flaeche([l0, s, d], [l0, s, -d], [l0, t, -d], [l0, t, d], dunkel).flaeche([r0, s, -d], [r0, s, d], [r0, t, d], [r0, t, -d], dunkel).flaeche([l0, s, d], [r0, s, d], [r0, s, -d], [l0, s, -d], hell);
      }
      // Bruchkante: schräg zu den Nachbarn, oben sieht man den Ziegel
      const u = y(voll), A: P = [x, u, d], B: P = [x + a, u, d], C: P = [x + a, re, d], D: P = [x, li, d], M: P = [x + a * 0.55, Math.max(u, y(g)), d], h = (v: P): P => [v[0], v[1], -d];
      for (const [k, l2, o] of [[A, M, D], [A, B, M], [B, C, M]] as [P, P, P][]) { m.dreieck(k, l2, o, hell); m.dreieck(h(l2), h(k), h(o), dunkel); }
    });
    const u = y(voll), D: P = [x, li, d], M: P = [x + a * 0.55, Math.max(u, y(g)), d], C: P = [x + a, re, d];
    for (const [k, l2] of [[D, M], [M, C]] as [P, P][]) m.flaeche(k, l2, [l2[0], l2[1], -d], [k[0], k[1], -d], wand ? '#c08a6c' : ZIEGEL);
    if (g > 1.6) m.quader(x + a / 2, y(voll) - 0.045, d + 0.002, a * 0.44, 0.05, 0.004, RUSS);
  }));
}

/** Mietshaus in einer von drei Stufen: heil, beschädigt, Ruine. `breit` in Feldern, vorn liegt bei z = 0. Ecken stehen mit ihrer äußeren Kante bei 0. */
export function hausmodell(typ: Haustyp, breit: 1 | 2, stufe: Stufe): Modell {
  const m = new Modell(), turm = typ === 'eckturm', ecke = typ === 'ecke' || turm, b = ecke ? TIEF : breit * FELD, l = ecke ? -b : -b / 2, r = ecke ? 0 : b / 2, n = etagen(typ), h = wandhoehe(typ), achsen = 2 * breit;
  if (typ === 'hinter') return hinterhaus(m, l, r, h, stufe);
  if (stufe < 2) {
    koerper(m, l, r, h);
    front(m, l + (ecke ? 0 : 0.008), r - (ecke ? 0 : 0.008), 0, n, achsen, typ === 'schlicht' ? 0 : 1, stufe);
    if (ecke) m.bei(0, 0, 0, Math.PI / 2, () => front(m, 0, TIEF, 0, n, 2, -1, stufe));
    else for (let k = 0; k < n - 1; k++) m.fenster(2, TIEF, -r + 0.13, -l - 0.13, achsen, EG + 0.036 + ETAGE * k, 0.08, 0.09, GLAS, '');
    if (ecke) {
      if (!stufe) dach(m, () => { // Walm nach außen, zu den Nachbarn läuft der First weiter. Ein Zeltdach ließe deren Giebel stehen.
        const u = 0.055, k = h + 0.004, F = h + 0.24, w = -TIEF, H = -TIEF / 2, S: P = [H, F, H], A: P = [w, F, H], B: P = [H, F, w];
        m.flaeche([w, k, u], [u, k, u], S, A, '#ffffff').flaeche([u, k, u], [u, k, w], B, S, '#ffffff'); m.dreieck([w - u, k, w - u], A, S, '#ffffff'); m.dreieck([w - u, k, w - u], S, B, '#ffffff');
        for (const [a, b] of [[[w, k, u], [u, k, u]], [[u, k, u], [u, k, w]]] as [P, P][]) m.flaeche([a[0], h - 0.02, a[2]], [b[0], h - 0.02, b[2]], b, a, '#b9b0a4');
      }); else { // Eine Ecke des Dachs fehlt, darunter sieht man Ruß und Balken
        dach(m, () => { m.dreieck([l, h + 0.02, -TIEF], [l, h + 0.02, 0.03], [-TIEF / 2, h + 0.24, -TIEF / 2], '#ffffff'); m.dreieck([0.03, h + 0.02, -TIEF], [l, h + 0.02, -TIEF], [-TIEF / 2, h + 0.24, -TIEF / 2], '#ffffff'); m.quader(-TIEF / 2, h, -TIEF / 2, TIEF + 0.05, 0.022, TIEF + 0.05, '#d8d2c6'); });
        m.quader(-TIEF / 2, h + 0.022, -TIEF / 2, TIEF * 0.94, 0.006, TIEF * 0.94, RUSS); for (const [x, z] of [[0, 0], [-0.3, 0.02], [0.02, -0.3]]) m.balken([x, h + 0.03, z], [-TIEF / 2, h + 0.24, -TIEF / 2], 0.022, HOLZ);
      }
      if (!stufe) putz(m, () => { const F = h + 0.235, w = -TIEF, H = -TIEF / 2; m.dreieck([w, h, w], [w, h, 0], [w, F, H], '#efe6d6'); m.dreieck([0, h, w], [w, h, w], [H, F, w], '#efe6d6'); });
      if (turm) { putz(m, () => m.rohr(-0.03, EG, -0.03, 0.1, 0.1, h - EG + 0.09, '#fffaf0', 8, '')); if (!stufe) m.rohr(-0.03, h + 0.09, -0.03, 0.12, 0.075, 0.07, KUPFER, 8, '').rohr(-0.03, h + 0.16, -0.03, 0.075, 0, 0.13, KUPFER, 8); else m.rohr(-0.03, h + 0.09, -0.03, 0.1, 0.06, 0.04, RUSS, 8); }
    } else sattel(m, l, r, h, typ === 'schlicht' ? 0.19 : 0.23, stufe === 1);
    if (typ === 'erker' && !stufe) for (const x of breit > 1 ? [-0.28, 0.28] : [0]) {
      putz(m, () => m.quader(x, EG, 0.03, 0.26, ETAGE * 3 + 0.05, 0.07, '#fffaf0')); for (let k = 0; k < 3; k++) m.fenster(0, 0.065, x - 0.06, x + 0.06, 2, EG + 0.036 + ETAGE * k, 0.068, 0.1, GLAS, '');
      dach(m, () => m.helm(x, EG + ETAGE * 3 + 0.05, 0.03, 0.28, 0.07, '#ffffff', 0.09));
    }
    if (typ === 'laden') for (const x of breit > 1 ? [-0.25, 0.3] : [-0.02]) m.quader(x, 0.155, 0.055, 0.42, 0.02, 0.1, stufe ? '#6b5a48' : x > 0 ? '#4f7a6a' : '#b5503a');
    for (const x of ecke ? [-0.46, -0.2] : breit > 1 ? [l + 0.12, -0.05, r - 0.2] : [l + 0.14]) m.quader(x, h + 0.1, -TIEF / 2 - 0.1, 0.085, 0.2, 0.07, ZIEGEL, RUSS);
    if (stufe) { for (const [x, y] of ecke ? [[-0.42, h - 0.12], [-0.17, EG + ETAGE + 0.1]] : [[l + b * 0.24, h - 0.12], [r - b * 0.28, EG + ETAGE + 0.12]]) m.quader(x, y, 0.004, 0.17, 0.16, 0.006, RUSS).quader(x + 0.03, y + 0.06, 0.008, 0.08, 0.05, 0.004, ZIEGEL); schutt(m, ecke ? -0.2 : r - b * 0.3, 0.07, 0.1, 0.1); }
    return m;
  }
  // Ruine: Außenmauern in Zacken, hinten Reste der Decken, davor ein Schuttkegel, der in die Straße reicht
  const v = ecke ? [1.4, 2.7, 3.7] : breit > 1 ? typ === 'laden' ? [3.5, 2.6, 1.1, 0.8, 1.7] : typ === 'erker' ? [1.5, 0.8, 1.9, 3.1, 3.7] : [2.7, 3.1, 1.6, 0.9, 1.3] : typ === 'laden' ? [3.3, 2.2, 1.2] : [1.3, 2.3, 3.2], halb = Math.max(1, Math.round(v.length / 2));
  ruinenwand(m, [l, 0, -0.03], [r, 0, -0.03], v);
  ruinenwand(m, [r, 0, -TIEF + 0.03], [l, 0, -TIEF + 0.03], [...v].reverse().map(g => Math.min(n + 0.2, g + 0.7)));
  ruinenwand(m, [r - 0.03, 0, -0.03], [r - 0.03, 0, -TIEF + 0.03], [v[v.length - 1] * 0.95, Math.min(n, v[v.length - 1] + 0.5)]);
  ruinenwand(m, [l + 0.03, 0, -TIEF + 0.03], [l + 0.03, 0, -0.03], [Math.min(n, v[0] + 0.5), v[0] * 0.95]);
  const links = v[0] > v[v.length - 1], hohe = links ? l + b * 0.22 : r - b * 0.22, og = Math.floor(Math.max(v[0], v[v.length - 1])), tief = links ? r - b * 0.3 : l + b * 0.3;
  for (let e = 1; e < og; e++) m.quader(hohe, EG + ETAGE * (e - 1) - 0.015, -TIEF * 0.52, b * 0.36, 0.022, TIEF * 0.8, INNEN, '#8c775f');
  m.quader((l + r) / 2, 0, -TIEF / 2, b - 0.1, 0.05, TIEF - 0.1, '#8d7d69').klumpen(tief, -0.03, -TIEF * 0.45, 0.25 + 0.06 * breit, 0.27, SCHUTT, 7);
  if (halb > 1) m.klumpen((tief + hohe) / 2, -0.02, -TIEF * 0.55, 0.24, 0.18, HELL, 6);
  m.balken([hohe, 0.42, -TIEF * 0.6], [tief, 0.05, -0.08], 0.03, HOLZ).balken([tief - 0.1, 0.02, 0.1], [tief + 0.02, 0.36, -0.3], 0.026, RUSS);
  schutt(m, tief, 0.1, 0.17, 0.14, 6); return m;
}
/** Niedriger Bau im engen Hof eines Altstadtblocks */
function hinterhaus(m: Modell, l: number, r: number, h: number, stufe: Stufe): Modell {
  const t = FELD;
  if (stufe < 2) {
    koerper(m, l, r, h, t); dach(m, () => { if (stufe) m.quader(0, h, -t / 2, t, 0.02, t, '#8a8078'); else m.walmdach(0, h, -t / 2, t - 0.06, 0.1, t, '#ffffff', 0.03); });
    if (stufe) m.klumpen(0.05, h, -t / 2, 0.16, 0.07, RUSS, 6).balken([l + 0.1, h, -0.1], [r - 0.1, h + 0.12, -t + 0.12], 0.024, HOLZ); else m.quader(l + 0.14, h + 0.06, -t * 0.4, 0.07, 0.16, 0.07, ZIEGEL, RUSS);
    return m;
  }
  ruinenwand(m, [l + 0.03, 0, -0.03], [r - 0.03, 0, -0.03], [1.6, 0.8]); ruinenwand(m, [r - 0.03, 0, -t + 0.03], [l + 0.03, 0, -t + 0.03], [0.9, 2.1]);
  return m.quader(0, 0, -t / 2, t - 0.06, 0.05, t - 0.06, '#8d7d69').klumpen(0.04, -0.02, -t / 2, 0.24, 0.2, SCHUTT, 7);
}
/** Einfacher Körper, der nur den Schatten wirft. Ein ganzes Haus hätte dafür zwanzigmal so viele Flächen. */
export function hausschatten(typ: Haustyp, breit: 1 | 2, stufe: Stufe): Modell {
  const m = new Modell(), ecke = typ === 'ecke' || typ === 'eckturm', b = ecke ? TIEF : breit * FELD, mitte = ecke ? -b / 2 : 0, t = typ === 'hinter' ? FELD : TIEF, h = wandhoehe(typ), i = 0.03;
  if (stufe === 2) { for (const [z, k] of [[-0.03, 0.45], [-t + 0.03, 0.62]]) m.quader(mitte, 0, z, b - i, h * k, 0.05, '#000'); return m.quader(mitte + (typ === 'laden' ? -1 : 1) * (b / 2 - 0.05), 0, -t / 2, 0.05, h * 0.72, t - 0.08, '#000'); }
  m.quader(mitte, 0, -t / 2, b - i, h, t - i, '#000');
  if (stufe || typ === 'hinter') return m;
  if (ecke) m.helm(mitte, h, -t / 2, b, 0.22, '#000', t); else m.satteldach(mitte, h, -t / 2, b - i, typ === 'schlicht' ? 0.18 : 0.22, t, '#000', '#000', 0);
  return typ === 'eckturm' ? m.rohr(-0.03, h, -0.03, 0.1, 0.02, 0.28, '#000', 5) : m;
}
