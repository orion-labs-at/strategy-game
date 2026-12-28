export interface Kamera {
  x: number;
  y: number;
  zoom: number;
}

export const ZOOM_MIN = 0.35;
export const ZOOM_MAX = 2.4;

export function begrenzeZoom(zoom: number): number {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom));
}

/** Verschiebt die Kamera so, dass der Punkt unter dem Zeiger liegen bleibt. */
export function zoomeAuf(kamera: Kamera, bildX: number, bildY: number, mitteX: number, mitteY: number, faktor: number): void {
  const vorher = kamera.zoom;
  const nachher = begrenzeZoom(vorher * faktor);
  if (nachher === vorher) return;
  const weltX = (bildX - mitteX) / vorher + kamera.x;
  const weltY = (bildY - mitteY) / vorher + kamera.y;
  kamera.zoom = nachher;
  kamera.x = weltX - (bildX - mitteX) / nachher;
  kamera.y = weltY - (bildY - mitteY) / nachher;
}
