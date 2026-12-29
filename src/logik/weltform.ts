import { REGIONEN, WELTFORM } from '../werte/welt';

/**
 * Form der Weltkarte: ein Raster, in dem jede Zelle zu einer Region oder zum Meer gehört.
 * Daraus ergeben sich Nachbarn und Küsten. Die Welt ist in jeder Partie dieselbe, deshalb steht sie nicht im Spielstand.
 * Gerechnet wird nur mit Grundrechenarten, damit jeder Browser dieselbe Karte bekommt.
 */
export interface Weltform {
  breite: number;
  hoehe: number;
  /** Region je Rasterzelle, zeilenweise. -1 = Meer, -2 = See */
  zellen: Int16Array;
  /** Nachbarregionen über Land */
  nachbarn: number[][];
  kueste: boolean[];
}

function rausch(x: number, y: number, saat: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(saat, 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Weiches Rauschen von -1 bis 1 */
function welle(x: number, y: number, saat: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const o = rausch(i, j, saat) * (1 - a) + rausch(i + 1, j, saat) * a, n = rausch(i, j + 1, saat) * (1 - a) + rausch(i + 1, j + 1, saat) * a;
  return (o * (1 - b) + n * b) * 2 - 1;
}
const gebrochen = (x: number, y: number, saat: number): number => welle(x, y, saat) * 0.62 + welle(x * 2.3, y * 2.3, saat + 1) * 0.28 + welle(x * 5.1, y * 5.1, saat + 2) * 0.16;

/* ---------- Seewege ---------- */

export interface Seeweg { laenge: number; /** Punkte in Karteneinheiten */ punkte: [number, number][] }
const PORT = new Map<number, Map<number, Seeweg>>();

/** Kürzeste Seewege von einer Küstenregion zu allen anderen, um Land herum. Einmal gerechnet, dann gemerkt. */
export function seewege(von: number): Map<number, Seeweg> {
  const da = PORT.get(von);
  if (da) return da;
  const { zellen, breite, hoehe, kueste } = weltform(), f = WELTFORM.feinheit, b = breite / f, h = Math.floor(hoehe / f), ziele = new Map<number, Seeweg>();
  PORT.set(von, ziele);
  if (!kueste[von]) return ziele;
  const nass = (i: number) => zellen[Math.floor(i / b) * f * breite + (i % b) * f] === -1;
  const start = ankerplatz(von), weit = new Int32Array(b * h).fill(1 << 30), her = new Int32Array(b * h).fill(-1), eimer: number[][] = [[start]];
  weit[start] = 0;
  // Schritte kosten 5 gerade und 7 schräg. Fächer nach Kosten ersetzen eine Warteschlange.
  for (let k = 0; k < eimer.length; k++) for (const i of eimer[k] ?? []) {
    if (weit[i] !== k) continue;
    const x = i % b, y = (i - x) / b;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy, j = ny * b + nx, neu = k + (dx && dy ? 7 : 5);
      if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= b || ny >= h || neu >= weit[j] || !nass(j)) continue;
      weit[j] = neu; her[j] = i; (eimer[neu] ??= []).push(j);
    }
  }
  REGIONEN.forEach((_, nach) => {
    if (nach === von || !kueste[nach]) return;
    let i = ankerplatz(nach);
    if (weit[i] >= 1 << 30) return;
    const laenge = weit[i] / 5, punkte: [number, number][] = [];
    for (; i >= 0; i = her[i]) punkte.push([i % b, Math.floor(i / b)]);
    ziele.set(nach, { laenge, punkte: punkte.reverse() });
  });
  return ziele;
}

const ANKER = new Map<number, number>();
/** Meereszelle vor der Küste, die der Mitte der Region am nächsten liegt */
function ankerplatz(region: number): number {
  const da = ANKER.get(region);
  if (da !== undefined) return da;
  const { zellen, breite, hoehe } = weltform(), f = WELTFORM.feinheit, b = breite / f, h = Math.floor(hoehe / f), { x, y } = REGIONEN[region];
  let best = 0, nah = 1e9;
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < b - 1; i++) {
    const d = (i - x) * (i - x) + (j - y) * (j - y), z = j * f * breite + i * f;
    if (d >= nah || zellen[z] !== -1 || ![z - f, z + f, z - f * breite, z + f * breite].some(k => zellen[k] === region)) continue;
    // Buchten ohne Verbindung zum Meer zählen nicht: Wenigstens ein Nachbar muss auch nass sein.
    if (![z - f, z + f, z - f * breite, z + f * breite].some(k => zellen[k] === -1)) continue;
    nah = d; best = j * b + i;
  }
  ANKER.set(region, best);
  return best;
}

let fertig: Weltform | null = null;

export function weltform(): Weltform {
  if (fertig) return fertig;
  const { feinheit, radius, unruhe, korn } = WELTFORM, breite = WELTFORM.breite * feinheit, hoehe = WELTFORM.hoehe * feinheit;
  const zellen = new Int16Array(breite * hoehe).fill(-1), naehe = new Float64Array(breite * hoehe).fill(1e9), n = REGIONEN.length;
  const verzug = new Float64Array(breite * hoehe * 2), kuestenlinie = new Float64Array(breite * hoehe);
  for (let y = 0; y < hoehe; y++) for (let x = 0; x < breite; x++) {
    const i = y * breite + x, wx = x / feinheit, wy = y / feinheit;
    verzug[i * 2] = wx + gebrochen(wx / korn, wy / korn, 11) * unruhe;
    verzug[i * 2 + 1] = wy + gebrochen(wx / korn, wy / korn, 29) * unruhe;
    kuestenlinie[i] = radius + gebrochen(wx / 4.5, wy / 4.5, 47) * 1.5;
  }
  const weit = Math.ceil((radius + unruhe + 3) * feinheit);
  REGIONEN.forEach((g, nr) => {
    const cx = Math.round(g.x * feinheit), cy = Math.round(g.y * feinheit);
    for (let y = Math.max(1, cy - weit); y <= Math.min(hoehe - 2, cy + weit); y++) for (let x = Math.max(1, cx - weit); x <= Math.min(breite - 2, cx + weit); x++) {
      const i = y * breite + x, dx = verzug[i * 2] - g.x, dy = verzug[i * 2 + 1] - g.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < kuestenlinie[i] && d < naehe[i]) { naehe[i] = d; zellen[i] = nr; }
    }
  });
  nurHauptstuecke(zellen, breite, hoehe, n);
  fuelleSeen(zellen, breite, hoehe);

  const kanten = Array.from({ length: n }, () => new Map<number, number>()), meer = new Array<number>(n).fill(0);
  const paar = (a: number, b: number) => {
    if (a === b) return;
    if (a >= 0 && b >= 0) { kanten[a].set(b, (kanten[a].get(b) ?? 0) + 1); kanten[b].set(a, (kanten[b].get(a) ?? 0) + 1); }
    else if (a >= 0 && b === -1) meer[a]++;
    else if (b >= 0 && a === -1) meer[b]++;
  };
  for (let y = 0; y < hoehe - 1; y++) for (let x = 0; x < breite - 1; x++) { const i = y * breite + x; paar(zellen[i], zellen[i + 1]); paar(zellen[i], zellen[i + breite]); }
  return fertig = {
    breite, hoehe, zellen, kueste: meer.map(m => m >= WELTFORM.kuesteAb),
    nachbarn: kanten.map(k => [...k].filter(([, l]) => l >= WELTFORM.nachbarAb).map(([b]) => b).sort((a, b) => a - b)),
  };
}

/** Flutet ab einer Zelle alle verbundenen Zellen mit gleichem Wert. */
function flute(zellen: Int16Array, breite: number, hoehe: number, start: number, gesehen: Uint8Array): number[] {
  const wert = zellen[start], stapel = [start], menge: number[] = [];
  gesehen[start] = 1;
  while (stapel.length) {
    const i = stapel.pop()!, x = i % breite, y = (i - x) / breite;
    menge.push(i);
    for (const [k, geht] of [[i - 1, x > 0], [i + 1, x < breite - 1], [i - breite, y > 0], [i + breite, y < hoehe - 1]] as const) {
      if (geht && !gesehen[k] && zellen[k] === wert) { gesehen[k] = 1; stapel.push(k); }
    }
  }
  return menge;
}

/** Jede Region behält nur ihr größtes Stück. Splitter fallen ans Meer oder an den Nachbarn. */
function nurHauptstuecke(zellen: Int16Array, breite: number, hoehe: number, n: number): void {
  const gesehen = new Uint8Array(zellen.length), stuecke: number[][][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < zellen.length; i++) if (zellen[i] >= 0 && !gesehen[i]) stuecke[zellen[i]].push(flute(zellen, breite, hoehe, i, gesehen));
  for (const s of stuecke) for (const splitter of s.sort((a, b) => b.length - a.length).slice(1)) {
    const rand = new Map<number, number>();
    for (const i of splitter) for (const k of [i - 1, i + 1, i - breite, i + breite]) if (zellen[k] !== zellen[i]) rand.set(zellen[k], (rand.get(zellen[k]) ?? 0) + 1);
    const neu = [...rand].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? -1;
    for (const i of splitter) zellen[i] = neu;
  }
}

/** Kleine Löcher schließen sich, größere werden Seen. Nur was mit dem Kartenrand verbunden ist, ist Meer. */
function fuelleSeen(zellen: Int16Array, breite: number, hoehe: number): void {
  const gesehen = new Uint8Array(zellen.length);
  flute(zellen, breite, hoehe, 0, gesehen);
  for (let i = 0; i < zellen.length; i++) {
    if (zellen[i] !== -1 || gesehen[i]) continue;
    const loch = flute(zellen, breite, hoehe, i, gesehen);
    if (loch.length > 40) { for (const k of loch) zellen[k] = -2; continue; }
    for (const k of loch) zellen[k] = zellen[k - 1];
  }
}
