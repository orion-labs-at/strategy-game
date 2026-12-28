type RGB = [number, number, number];

/** Versteht `#rrggbb` und das eigene Ergebnis `rgb(r,g,b)`, damit sich Abstufungen verketten lassen. */
export const rgb = (farbe: string): RGB => {
  if (farbe.startsWith('rgb(')) return farbe.slice(4, -1).split(',').map(Number) as RGB;
  const n = parseInt(farbe.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const text = ([r, g, b]: RGB): string => `rgb(${r | 0},${g | 0},${b | 0})`;
const speicher = new Map<string, string>();

/** Hellt auf (anteil > 0) oder dunkelt ab (anteil < 0). */
export function ton(hex: string, anteil: number): string {
  const name = hex + anteil;
  let wert = speicher.get(name);
  if (!wert) {
    const ziel = anteil > 0 ? 255 : 0, a = Math.abs(anteil);
    speicher.set(name, wert = text(rgb(hex).map(k => k + (ziel - k) * a) as RGB));
  }
  return wert;
}

export const durchsichtig = (hex: string, alpha: number): string => `rgba(${rgb(hex).join(',')},${alpha})`;
