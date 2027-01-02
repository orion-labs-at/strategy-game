import { KARTENBREITE as N } from '../werte/karte';

export const FELDER = N * N;
export const spalte = (feld: number): number => feld % N;
export const zeile = (feld: number): number => Math.floor(feld / N);
export const feldAuf = (x: number, y: number): number => y * N + x;
export const aufKarte = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < N && y < N;
export const klemme = (wert: number, von: number, bis: number): number => Math.min(bis, Math.max(von, wert));
/** Ein Wert je Eintrag einer Liste */
export const je = <K extends string, W>(liste: readonly K[], f: (k: K) => W): Record<K, W> => Object.fromEntries(liste.map(k => [k, f(k)])) as Record<K, W>;

// Math.sqrt ist überall gleich genau, Math.hypot nicht. Das zählt für wiederholbare Partien.
export const laenge = (dx: number, dy: number): number => Math.sqrt(dx * dx + dy * dy);
export const abstand = (a: number, b: number): number => laenge(spalte(a) - spalte(b), zeile(a) - zeile(b));

/** Ruft `f` für jedes Feld im Umkreis auf, das Mittelfeld eingeschlossen. */
export function umkreis(mitte: number, radius: number, f: (feld: number, entfernung: number) => void): void {
  const x = spalte(mitte), y = zeile(mitte), r = Math.ceil(radius);
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy <= radius * radius + 0.5 && aufKarte(x + dx, y + dy)) f(feldAuf(x + dx, y + dy), laenge(dx, dy));
    }
  }
}

export const NACHBARN = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
