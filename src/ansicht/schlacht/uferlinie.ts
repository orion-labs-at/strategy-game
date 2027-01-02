import type { Stadtansicht } from '../../schlachtsicht';

const NASS = '~=';
/** So oft wird die Linie nachgezogen, und so weit darf eine Ecke dabei höchstens rücken, in Feldern */
const ZUEGE = 14, HOECHSTENS = 0.85;
/** Anteil, mit dem das Land hinter dem Ufer nachgibt, von Ecke zu Ecke */
const GIBT_NACH = 0.55;

/**
 * Der Stadtplan kennt nur ganze Felder, schräge Ufer laufen darin in Stufen. Diese Rechnung zieht die Uferlinie glatt und sagt je Ecke des Rasters, um wie viel sie rückt (x, y abwechselnd, in Feldern).
 * Was am Ufer steht, rückt mit. An der Brücke bleibt alles, wo es ist, und am Kartenrand gleitet das Ufer nur den Rand entlang.
 */
export function glaette(stadt: Pick<Stadtansicht, 'zeilen' | 'breite' | 'hoehe'>): Float32Array {
  const { zeilen, breite: b, hoehe: h } = stadt, n = b + 1, aus = new Float32Array(n * (h + 1) * 2), z = (x: number, y: number): string => zeilen[Math.min(h - 1, Math.max(0, y))][Math.min(b - 1, Math.max(0, x))], nass = (x: number, y: number): boolean => NASS.includes(z(x, y));
  const nachbarn = new Map<number, number[]>(), fest = new Set<number>(), verbinde = (p: number, q: number): void => { for (const [a, c] of [[p, q], [q, p]]) { const l = nachbarn.get(a); if (l) l.push(c); else nachbarn.set(a, [c]); } };
  for (let y = 0; y <= h; y++) for (let x = 0; x <= b; x++) {
    const p = y * n + x;
    if (x < b && y > 0 && y < h && nass(x, y - 1) !== nass(x, y)) verbinde(p, p + 1);
    if (y < h && x > 0 && x < b && nass(x - 1, y) !== nass(x, y)) verbinde(p, p + n);
    for (let j = -2; j <= 1; j++) for (let i = -2; i <= 1; i++) if (z(x + i, y + j) === '=') fest.add(p);
  }
  for (let zug = 0; zug < ZUEGE; zug++) {
    const alt = aus.slice();
    for (const [p, l] of nachbarn) {
      if (fest.has(p) || l.length !== 2 && l.length !== 1) continue;
      const x = p % n, y = Math.floor(p / n), rand = x === 0 || x === b || y === 0 || y === h;
      for (const k of [0, 1] as const) {
        /* Am Rand hat eine Ecke nur einen Nachbarn. Sie folgt ihm, aber nur den Rand entlang. */
        if (rand && (k === 0 ? x === 0 || x === b : y === 0 || y === h)) continue;
        const hier = k ? y : x, mitte = l.reduce((s, q) => s + (k ? Math.floor(q / n) : q % n) + alt[q * 2 + k], 0) / l.length;
        aus[p * 2 + k] = Math.max(-HOECHSTENS, Math.min(HOECHSTENS, (alt[p * 2 + k] + mitte - hier) / 2));
      }
    }
  }
  /* Dahinter gibt das Land nach, mit jeder Ecke weniger. Sonst klappten die Felder am Ufer um. */
  let schon = new Set(nachbarn.keys());
  for (let ring = 0; ring < 4; ring++) {
    const dazu = new Map<number, [number, number]>();
    for (let y = 0; y <= h; y++) for (let x = 0; x <= b; x++) {
      const p = y * n + x; if (schon.has(p) || fest.has(p)) continue;
      const um = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([i, j]) => x + i >= 0 && x + i <= b && y + j >= 0 && y + j <= h).map(([i, j]) => p + i + j * n).filter(q => schon.has(q)); if (!um.length) continue;
      dazu.set(p, [0, 1].map(k => (k === 0 ? x === 0 || x === b : y === 0 || y === h) ? 0 : um.reduce((s, q) => s + aus[q * 2 + k], 0) / um.length * GIBT_NACH) as [number, number]);
    }
    for (const [p, w] of dazu) { aus[p * 2] = w[0]; aus[p * 2 + 1] = w[1]; }
    schon = new Set([...schon, ...dazu.keys()]);
  }
  return aus;
}
