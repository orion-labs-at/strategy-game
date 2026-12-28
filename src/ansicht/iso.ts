/** Ein Feld ist so breit und halb so hoch. Die Küste mit den höchsten Koordinaten liegt unten. */
export const FELD_BREITE = 56;
export const FELD_HOEHE = 28;

export function zuBild(x: number, y: number): { sx: number; sy: number } {
  return {
    sx: (x - y) * (FELD_BREITE / 2),
    sy: (x + y) * (FELD_HOEHE / 2),
  };
}

/** Feld unter einem Punkt in Kartenkoordinaten, oder null außerhalb der Karte. */
export function zuFeld(sx: number, sy: number, breite: number): { x: number; y: number } | null {
  const fx = sy / FELD_HOEHE + sx / FELD_BREITE;
  const fy = sy / FELD_HOEHE - sx / FELD_BREITE;
  const x = Math.floor(fx);
  const y = Math.floor(fy);
  if (x < 0 || y < 0 || x >= breite || y >= breite) return null;
  return { x, y };
}
