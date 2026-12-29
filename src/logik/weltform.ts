import { EUROPA } from '../werte/europa';
import { REGIONEN, WELTREGEL } from '../werte/welt';

/**
 * Form der Weltkarte: ein Raster, in dem jede Zelle zu einer Region oder zum Wasser gehört.
 * Daraus ergeben sich Nachbarn und Küsten. Die Welt ist in jeder Partie dieselbe, deshalb steht sie nicht im Spielstand.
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

/* ---------- Seewege ---------- */

export interface Seeweg { laenge: number; /** Punkte in Karteneinheiten */ punkte: [number, number][] }
const PORT = new Map<number, Map<number, Seeweg>>();

/** Kürzeste Seewege von einer Küstenregion zu allen anderen, um Land herum. Einmal gerechnet, dann gemerkt. */
export function seewege(von: number): Map<number, Seeweg> {
  const da = PORT.get(von);
  if (da) return da;
  const { zellen, breite, hoehe, kueste } = weltform(), f = EUROPA.feinheit, b = breite / f, h = Math.floor(hoehe / f), ziele = new Map<number, Seeweg>();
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
  const { zellen, breite, hoehe } = weltform(), f = EUROPA.feinheit, b = breite / f, h = Math.floor(hoehe / f), { x, y } = REGIONEN[region];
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
  const breite = EUROPA.breite * EUROPA.feinheit, hoehe = EUROPA.hoehe * EUROPA.feinheit, zellen = new Int16Array(breite * hoehe), n = REGIONEN.length;
  // Im Raster zählen die Regionen in der Reihenfolge von `orte`, im Spiel in der von REGIONEN.
  const nummer = [-2, -1, ...Object.keys(EUROPA.orte).map(o => REGIONEN.findIndex(r => r.name === o))];
  let i = 0;
  for (const [, wert, laenge] of EUROPA.zellen.matchAll(/([A-Z]{2})([0-9a-z]+)/g)) {
    const bis = i + parseInt(laenge, 36);
    zellen.fill(nummer[(wert.charCodeAt(0) - 65) * 26 + wert.charCodeAt(1) - 65], i, bis);
    i = bis;
  }

  const kanten = Array.from({ length: n }, () => new Map<number, number>()), meer = new Array<number>(n).fill(0);
  const paar = (a: number, b: number) => {
    if (a === b) return;
    if (a >= 0 && b >= 0) { kanten[a].set(b, (kanten[a].get(b) ?? 0) + 1); kanten[b].set(a, (kanten[b].get(a) ?? 0) + 1); }
    else if (a >= 0 && b === -1) meer[a]++;
    else if (b >= 0 && a === -1) meer[b]++;
  };
  for (let y = 0; y < hoehe - 1; y++) for (let x = 0; x < breite - 1; x++) { const j = y * breite + x; paar(zellen[j], zellen[j + 1]); paar(zellen[j], zellen[j + breite]); }
  return fertig = {
    breite, hoehe, zellen, kueste: meer.map(m => m >= WELTREGEL.kuesteAb),
    nachbarn: kanten.map(k => [...k].filter(([, l]) => l >= WELTREGEL.nachbarAb).map(([b]) => b).sort((a, b) => a - b)),
  };
}
