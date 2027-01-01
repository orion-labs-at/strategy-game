import type { Hausart, Punkt, Schmuckart, Stadtansicht, Stadtbild } from '../../schlachtsicht';
import { streu } from '../relief';
import { glaette } from './uferlinie';

/** Ein Feld der Regeln in Einheiten des Bildes. Die Stadt ist damit 34 breit, wie ein großes Modell auf dem Kartentisch. */
export const FELD = 34 / 60;
/** So tief ist ein Mietshaus. Es ragt ein wenig über sein Feld hinaus, sonst wirken die Straßen zu breit. */
export const TIEF = FELD + 0.06;
/** Vorn steht es so weit in die Straße */
const VOR = 0.035;

const sanft = (t: number): number => { const a = Math.min(1, Math.max(0, t)); return a * a * (3 - 2 * a); };

/**
 * Der Stadtplan im Bild. Die Regeln rechnen in einem geraden Raster, das Bild verbiegt es ein wenig, damit die Stadt nicht nach Reißbrett aussieht.
 * Felder haben ihre Mitte auf ganzen Zahlen. „Flach“ ist das gerade Raster in Einheiten des Bildes, „gebogen“ das, was man sieht.
 */
export class Grundriss {
  readonly B: number; readonly T: number;
  /** Nur in der Kleinstadt: um so viel rückt jede Ecke des Rasters, damit Ufer fließen statt zu stufen */
  private readonly versatz: Float32Array | null;
  constructor(readonly stadt: Stadtansicht, readonly krumm: number, land = false) { this.B = stadt.breite * FELD; this.T = stadt.hoehe * FELD; this.versatz = land ? glaette(stadt) : null; }

  private rueckt(u: number, v: number): [number, number] {
    const t = this.versatz; if (!t) return [0, 0];
    const { breite: b, hoehe: h } = this.stadt, x = Math.min(b, Math.max(0, u)), y = Math.min(h, Math.max(0, v)), i = Math.min(b - 1, Math.floor(x)), j = Math.min(h - 1, Math.floor(y)), s = x - i, r = y - j, n = b + 1;
    const wert = (k: number): number => (t[(j * n + i) * 2 + k] * (1 - s) + t[(j * n + i + 1) * 2 + k] * s) * (1 - r) + (t[((j + 1) * n + i) * 2 + k] * (1 - s) + t[((j + 1) * n + i + 1) * 2 + k] * s) * r;
    return [wert(0) * FELD, wert(1) * FELD];
  }
  /** Flach nach gebogen. Am Rand der Karte bleibt alles gerade. */
  biege(X: number, Z: number): [number, number] {
    const u = X / FELD, v = Z / FELD, { breite, hoehe } = this.stadt, k = this.krumm * FELD;
    const ru = sanft(Math.min(u, breite - u) / 5), rv = sanft(Math.min(v, hoehe - v) / 5);
    if (this.versatz) { const [a, b] = this.rueckt(u, v); X += a; Z += b; }
    return [X + k * 0.5 * ru * Math.sin(v * 0.31 + 0.9 * Math.sin(u * 0.13) + 0.6), Z + k * 0.86 * rv * Math.sin(u * 0.21 + 0.7) * (0.78 + 0.22 * Math.sin(v * 0.3 + 1))];
  }
  /** Feld nach Bild */
  lege(x: number, y: number): [number, number] { return this.biege((x + 0.5) * FELD, (y + 0.5) * FELD); }
  /** Bild nach Feld, die Umkehrung von `lege`, mit Bruchteilen */
  feld(X: number, Z: number): [number, number] {
    let a = X, b = Z;
    for (let i = 0; i < 6; i++) { const [x, z] = this.biege(a, b); a += X - x; b += Z - z; }
    return [a / FELD - 0.5, b / FELD - 0.5];
  }
  /** Wie weit sich das Raster hier dreht, für alles, was in sich gerade bleibt */
  dreh(x: number, y: number): number { const [a, b] = this.lege(x - 1, y), [c, d] = this.lege(x + 1, y); return -Math.atan2(d - b, c - a); }
  zeichen(x: number, y: number): string { return x < 0 || y < 0 || x >= this.stadt.breite || y >= this.stadt.hoehe ? '' : this.stadt.zeilen[y][x]; }
  nummer(x: number, y: number): number { const a = Math.round(x), b = Math.round(y); return a < 0 || b < 0 || a >= this.stadt.breite || b >= this.stadt.hoehe ? -1 : b * this.stadt.breite + a; }
}

/* ---------- Häuser ---------- */

/** 0 schaut nach Süden, 1 nach Osten, 2 nach Norden, 3 nach Westen */
export type Richtung = 0 | 1 | 2 | 3;
export const RICHTUNG: readonly Punkt[] = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export type Haustyp = 'erker' | 'laden' | 'schlicht' | 'ecke' | 'eckturm' | 'hinter';
/** In der Kleinstadt: Giebel zur Straße, Traufe zur Straße, zwei schmale Giebel nebeneinander, Eckhaus, Bauernhaus, Scheune, Anbau im Hof */
export type Kleintyp = 'giebel' | 'traufe' | 'doppel' | 'eckgiebel' | 'bauernhaus' | 'scheune' | 'anbau';
/** Ein Stück Mietshaus. `u`, `v` ist die Mitte der Straßenseite oder die äußere Ecke, in Feldern vom Kartenrand. Alle Stücke eines Hauses fallen zusammen. */
export interface Hausteil { haus: number; typ: Haustyp | Kleintyp; /** Fachwerk statt Putz, nur in der Kleinstadt */ fach?: boolean; breit: 1 | 2; u: number; v: number; dreh: Richtung; hoch: number; putz: string; dach: string; felder: readonly number[] }
export interface Bau { haus: number; art: Hausart; /** Mitte in Feldern vom Kartenrand */ u: number; v: number; breit: number; tief: number; /** Straßenseite */ dreh: Richtung; felder: readonly number[] }
export interface Baum { x: number; y: number; gross: number; laub: string; /** Fällt dieses Haus, wird er kahl */ haus: number; tanne?: boolean }
export interface Stadtteile { haeuser: Hausteil[]; bauten: Bau[]; baeume: Baum[]; laternen: Punkt[]; schmuck: { art: Schmuckart; x: number; y: number; dreh: number }[] }

const WOHNHAUS = 'ha', HAUS = 'habfk', LAUB = ['#7f9c4a', '#8ba650', '#6f9145', '#a0a452', '#c08a3c'];
export const TANNEN: readonly string[] = ['#5f7f4a', '#55743f', '#6a8850', '#4d6b3d', '#74904f'];
const waehle = <T>(l: readonly T[], n: number): T => l[Math.min(l.length - 1, Math.floor(n * l.length))];

/** Welches Haus der Kleinstadt an die Stelle eines Mietshauses tritt */
function kleintyp(typ: Haustyp, bauart: 'hof' | 'gasse' | 'miete', breit: 1 | 2, r: number): Kleintyp {
  if (typ === 'hinter') return 'anbau';
  if (bauart === 'hof') return typ === 'ecke' || breit === 1 ? r < 0.5 ? 'eckgiebel' : 'giebel' : r < 0.6 ? 'bauernhaus' : 'scheune';
  if (typ === 'ecke' || typ === 'eckturm') return 'eckgiebel';
  return breit === 1 ? r < 0.7 ? 'giebel' : 'traufe' : bauart === 'miete' ? r < 0.72 ? 'traufe' : 'giebel' : r < 0.45 ? 'doppel' : r < 0.75 ? 'giebel' : 'traufe';
}
/** Macht aus dem Plan der Regeln eine Stadt. Reine Daten, gleicher Plan gibt gleiche Stadt. */
export function stadtteile(g: Grundriss, bild: Stadtbild, ids: readonly string[], natur = 1): Stadtteile {
  const { stadt } = g, istHaus = (x: number, y: number): boolean => HAUS.includes(g.zeichen(x, y) || '-');
  /** Eine Lücke im Häuserring, die in den Hof führt. Dort steht keine Straßenseite. */
  const istTor = (x: number, y: number): boolean => g.zeichen(x, y) === '.' && [0, 1].some(d => { const [a, b] = RICHTUNG[d], [c, e] = RICHTUNG[1 - d]; return istHaus(x + a, y + b) && istHaus(x - a, y - b) && [g.zeichen(x + c, y + e), g.zeichen(x - c, y - e)].includes(':'); });
  const istStrasse = (x: number, y: number): boolean => !istHaus(x, y) && g.zeichen(x, y) !== ':' && !istTor(x, y);
  const viertelVon = new Map<number, number>(); stadt.viertel.forEach(v => v.felder.forEach(f => viertelVon.set(f, v.nr)));
  const haeuser: Hausteil[] = [], bauten: Bau[] = [];
  for (const h of stadt.haeuser) {
    const id = ids[h.viertel] ?? ids[0], stil = bild.viertel[id];
    const eigen = bild.hausarten.find(([, x, y]) => x === h.x && y === h.y);
    if (eigen || !WOHNHAUS.includes(h.zeichen)) {
      const [art, , , fest] = eigen ?? ['schuppen' as const];
      const seiten = ([0, 2, 1, 3] as Richtung[]).filter(d => { const [a, b] = RICHTUNG[d], x = h.x + (a > 0 ? h.breit : a < 0 ? -1 : Math.floor(h.breit / 2)), y = h.y + (b > 0 ? h.tief : b < 0 ? -1 : Math.floor(h.tief / 2)); return istStrasse(x, y); });
      bauten.push({ haus: h.nr, art, u: h.x + h.breit / 2, v: h.y + h.tief / 2, breit: h.breit, tief: h.tief, dreh: (fest ?? seiten[0] ?? 0) as Richtung, felder: h.felder });
      continue;
    }
    const r = (n: number): number => streu(h.nr, 7, n), putz = waehle(stil.putz, r(2)), dach = waehle(stil.daecher, r(3)), hoch = stil.hoch * (0.93 + 0.15 * r(1));
    const reihen: { f: number; x: number; y: number; dreh: Richtung }[] = [], klein = bild.land?.viertel[id], fach = !!klein && r(6) < klein.fachwerk;
    const neu = (typ: Haustyp, breit: 1 | 2, u: number, v: number, dreh: Richtung, felder: number[]): void => { haeuser.push({ haus: h.nr, typ, breit, u, v, dreh, hoch: typ === 'hinter' ? hoch * (0.7 + 0.25 * r(5)) : hoch, putz, dach, felder, ...klein && { typ: kleintyp(typ, klein.bauart, breit, r(9 + felder.length)), fach } }); };
    for (const f of h.felder) {
      const x = f % stadt.breite, y = Math.floor(f / stadt.breite), strasse = RICHTUNG.map(([a, b]) => istStrasse(x + a, y + b)), hof = RICHTUNG.map(([a, b]) => !istHaus(x + a, y + b));
      const ecke = ([0, 1, 2, 3] as Richtung[]).find(d => strasse[d] && strasse[(d + 1) % 4]);
      if (ecke !== undefined) { const [a, b] = RICHTUNG[ecke], [c, e] = RICHTUNG[(ecke + 1) % 4]; neu(r(4) < stil.tuerme ? 'eckturm' : 'ecke', 1, x + 0.5 + (a + c) * (0.5 + VOR / FELD), y + 0.5 + (b + e) * (0.5 + VOR / FELD), ecke, [f]); continue; }
      const vorn = strasse.indexOf(true), dreh = vorn >= 0 ? vorn : hof.indexOf(true);
      if (dreh < 0) neu('hinter', 1, x + 0.5, y + 1, 0, [f]); else reihen.push({ f, x, y, dreh: dreh as Richtung });
    }
    const typ = (n: number): Haustyp => id === 'vorstadt' ? (r(n) > 0.62 ? 'erker' : 'schlicht') : r(n) > 0.5 ? 'erker' : 'laden';
    const setze = (l: typeof reihen, n: number): void => { const [a, b] = RICHTUNG[l[0].dreh], q = l.length; neu(typ(n), q as 1 | 2, l.reduce((s, c) => s + c.x, 0) / q + 0.5 + a * (0.5 + VOR / FELD), l.reduce((s, c) => s + c.y, 0) / q + 0.5 + b * (0.5 + VOR / FELD), l[0].dreh, l.map(c => c.f)); };
    const [p, q] = reihen;
    if (reihen.length === 2 && p.dreh === q.dreh && (p.dreh % 2 ? p.x === q.x : p.y === q.y)) setze(reihen, 8); else reihen.forEach((c, i) => setze([c], 8 + i));
  }

  /* Bäume: Alleen, Parks und Höfe. Auf niedriger Stufe weniger davon. */
  const baeume: Baum[] = [], laternen: Punkt[] = [], { land } = bild;
  const pflanze = (x: number, y: number, gross: number, i: number, tanne = false): void => {
    if (streu(i, 5, 71) > natur || bild.schmuck.some(([, a, b]) => Math.hypot(a - x, b - y) < 1.7) || istHaus(Math.round(x), Math.round(y)) || '~=rt'.includes(g.zeichen(Math.round(x), Math.round(y)) || '~')) return;
    const nah = stadt.haeuser.map(h => ({ nr: h.nr, d: Math.hypot(h.x + h.breit / 2 - 0.5 - x, h.y + h.tief / 2 - 0.5 - y) })).sort((a, b) => a.d - b.d)[0];
    baeume.push({ x, y, gross: gross * (0.85 + streu(i, 3, 70) * 0.4), laub: waehle(tanne ? TANNEN : LAUB, streu(i, 9, 72)), haus: nah && nah.d < 2.4 ? nah.nr : -1, ...tanne && { tanne } });
  };
  let nr = 0;
  for (const [von, bis, abstand] of bild.alleen) {
    const L = Math.hypot(bis[0] - von[0], bis[1] - von[1]), n = Math.floor(L / abstand);
    for (let i = 0; i <= n; i++) { const p = (k: number): Punkt => [von[0] + (bis[0] - von[0]) * k / n, von[1] + (bis[1] - von[1]) * k / n], a = p(i); pflanze(a[0], a[1], 0.78, nr++); if (!land && i % 2 && i < n) laternen.push(p(i + 0.5)); }
  }
  stadt.zeilen.forEach((zeile, y) => [...zeile].forEach((z, x) => {
    if (z !== ':') return;
    if (land) {
      const wald = land.wald.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1), vorn = land.viertel[ids[viertelVon.get(y * stadt.breite + x) ?? 0]];
      for (let i = 0; i < (wald ? 3 : 1); i++) if (streu(x, y, 40 + i) < (wald ? 0.8 : vorn.baeume)) pflanze(x + (streu(x, y, 50 + i) - 0.5) * 0.95, y + (streu(x, y, 60 + i) - 0.5) * 0.95, wald ? 1.15 : 0.95, x * 977 + y * 31 + i * 7, wald && streu(x, y, 80 + i) < 0.72);
      return;
    }
    // Enge Höfe bekommen einzelne Bäume, Parks und Wiesen dichte Gruppen mit Wegen dazwischen.
    const offen = [-2, 2].filter(d => g.zeichen(x + d, y) === ':').length + [-2, 2].filter(d => g.zeichen(x, y + d) === ':').length, park = offen > 2 || !istHaus(x, y - 1) && !istHaus(x, y - 2) && !istHaus(x - 1, y) && !istHaus(x + 1, y);
    const dichte = park ? (Math.abs((x * 0.8 + y) % 6 - 3) < 0.7 ? 0 : 0.85) : 0.34;
    for (let i = 0; i < (park ? 2 : 1); i++) if (streu(x, y, 40 + i) < dichte) pflanze(x + (streu(x, y, 50 + i) - 0.5) * 0.8, y + (streu(x, y, 60 + i) - 0.5) * 0.8, park ? 1.05 : 0.95, x * 977 + y * 31 + i);
  }));
  return { haeuser, bauten, baeume, laternen, schmuck: bild.schmuck.map(([art, x, y, d = 0]) => ({ art, x, y, dreh: d })) };
}

/** Feldkanten zwischen Wasser und Land als gerade Stücke in Feldern vom Kartenrand. Das Land liegt jeweils links von a nach b. */
export function uferkanten(g: Grundriss): { a: Punkt; b: Punkt; land: Punkt }[] {
  const nass = (x: number, y: number): boolean => '~='.includes(g.zeichen(x, y) || '-'), liste: { a: Punkt; b: Punkt; land: Punkt }[] = [];
  g.stadt.zeilen.forEach((zeile, y) => [...zeile].forEach((_, x) => {
    if (!nass(x, y)) return;
    for (const [dx, dy] of RICHTUNG) if (g.zeichen(x + dx, y + dy) && !nass(x + dx, y + dy)) {
      const mx = x + 0.5 + dx / 2, my = y + 0.5 + dy / 2;
      liste.push({ a: [mx - Math.abs(dy) / 2, my - Math.abs(dx) / 2], b: [mx + Math.abs(dy) / 2, my + Math.abs(dx) / 2], land: [dx, dy] });
    }
  }));
  return liste;
}
/** Lage und Richtung der Barrikade auf jedem Feld einer Stelle: quer zur Straße, von Hauswand zu Hauswand */
export function barrikadenplatz(g: Grundriss, felder: readonly Punkt[]): { x: number; y: number; quer: boolean }[] {
  const zu = (x: number, y: number): boolean => 'habfk~'.includes(g.zeichen(x, y) || '~'), [a, b] = [felder[0], felder[felder.length - 1]];
  const quer = felder.length > 1 ? a[1] === b[1] : zu(a[0] - 1, a[1]) && zu(a[0] + 1, a[1]) || !zu(a[0], a[1] - 1) && !zu(a[0], a[1] + 1);
  return felder.map(([x, y]) => ({ x, y, quer }));
}

/* ---------- Wo Figuren stehen dürfen ---------- */

/** 1, wo eine Figur zu sehen wäre: Straße, Hof, Brücke und Trümmer. Häuser und Wasser sind 0. */
export function begehbar(g: Grundriss, haeuser: readonly (0 | 1 | 2)[], bruecke: boolean): Uint8Array {
  const frei = Uint8Array.from(g.stadt.zeilen.join(''), z => 'habfk~rt'.includes(z) || z === '=' && !bruecke ? 0 : 1);
  for (const h of g.stadt.haeuser) if (haeuser[h.nr] === 2) for (const f of h.felder) frei[f] = 1;
  return frei;
}
/** Schiebt einen Ort, der in einer Hauswand läge, an die nächste freie Stelle davor. */
export function rueckeFrei(breite: number, frei: Uint8Array, x: number, y: number, rand = 0.24): [number, number] {
  const a = Math.round(x), b = Math.round(y), hoehe = frei.length / breite;
  if (a >= 0 && b >= 0 && a < breite && b < hoehe && frei[b * breite + a]) return [x, y];
  let best: [number, number] = [x, y], weit = Infinity;
  for (let j = b - 3; j <= b + 3; j++) for (let i = a - 3; i <= a + 3; i++) {
    if (i < 0 || j < 0 || i >= breite || j >= hoehe || !frei[j * breite + i]) continue;
    const u = Math.min(i + 0.5 - rand, Math.max(i - 0.5 + rand, x)), v = Math.min(j + 0.5 - rand, Math.max(j - 0.5 + rand, y)), d = (u - x) ** 2 + (v - y) ** 2;
    if (d < weit) { weit = d; best = [u, v]; }
  }
  return best;
}
