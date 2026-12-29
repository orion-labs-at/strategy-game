import type { Uebersicht } from '../schnittstelle';
import { ton } from './farben';
import { zieheUmriss, type Gebiete } from './grenzen';

/** 0 schlecht, 1 mittel, 2 gut. Ab `MEHRHEIT` würde ein Bezirk dich wählen. */
export type Laune = 0 | 1 | 2;
const MEHRHEIT = 50, KIPPE = 42;
export const laune = (prozent: number): Laune => prozent >= MEHRHEIT ? 2 : prozent >= KIPPE ? 1 : 0;
export const LAUNEN = ['unzufrieden', 'gespalten', 'zufrieden'] as const;

const SKALA: [number, [number, number, number]][] = [[24, [150, 38, 34]], [38, [196, 78, 48]], [47, [232, 190, 84]], [54, [196, 200, 96]], [62, [98, 158, 92]], [78, [38, 116, 92]]];
/** Rot über Gelb nach Grün. Rot ist dunkel, Gelb hell und Grün bläulich, damit man es auch ohne Rot-Grün-Sehen trennt. */
export function launenfarbe(prozent: number): string {
  const i = Math.max(1, SKALA.findIndex(([p]) => prozent < p) < 0 ? SKALA.length - 1 : SKALA.findIndex(([p]) => prozent < p));
  const [[a, von], [b, bis]] = [SKALA[i - 1], SKALA[i]], t = Math.min(1, Math.max(0, (prozent - a) / (b - a)));
  return `rgb(${von.map((v, k) => Math.round(v + (bis[k] - v) * t)).join(',')})`;
}

/** Malt alle Bezirke flächig. Schräge Striche heißen unzufrieden, Punkte gespalten, eine glatte Fläche zufrieden. */
export function maleStimmung(c: CanvasRenderingContext2D, gebiete: Gebiete, bezirke: Uebersicht['staat']['bezirke'], px: (v: number) => number, feld: number): void {
  const groesse = c.canvas.width;
  bezirke.forEach((b, nr) => {
    const ringe = gebiete.umrisse.get(nr);
    if (!ringe) return;
    const flaeche = zieheUmriss(ringe, px), farbe = launenfarbe(b.zustimmung), art = laune(b.zustimmung);
    c.fillStyle = farbe;
    c.fill(flaeche, 'evenodd');
    if (art === 2) return;
    c.save();
    c.clip(flaeche, 'evenodd');
    if (art === 0) {
      c.strokeStyle = ton(farbe, -0.42); c.lineWidth = feld * 0.2;
      c.beginPath();
      for (let x = -groesse; x < groesse; x += feld * 0.95) { c.moveTo(x, 0); c.lineTo(x + groesse, groesse); }
      c.stroke();
    } else {
      c.fillStyle = ton(farbe, -0.4);
      c.beginPath();
      for (let j = 0, y = feld / 2; y < groesse; y += feld * 0.8, j++) for (let x = (j % 2) * feld * 0.6; x < groesse; x += feld * 1.2) { c.moveTo(x + feld * 0.13, y); c.arc(x, y, feld * 0.13, 0, 7); }
      c.fill();
    }
    c.restore();
  });
}

/** Gesicht als Zeichen neben der Zahl, Mitte bei 0, Halbmesser r */
export function zeichneGesicht(c: CanvasRenderingContext2D, art: Laune, r: number, farbe: string): void {
  c.save();
  c.fillStyle = farbe; c.strokeStyle = '#1b2624'; c.lineWidth = r * 0.17; c.lineCap = 'round';
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke();
  c.fillStyle = '#1b2624';
  for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * 0.36, -r * 0.22, r * 0.14, 0, 7); c.fill(); }
  c.beginPath();
  if (art === 2) c.arc(0, r * 0.02, r * 0.52, Math.PI * 0.18, Math.PI * 0.82);
  else if (art === 1) { c.moveTo(-r * 0.42, r * 0.38); c.lineTo(r * 0.42, r * 0.38); } else c.arc(0, r * 0.86, r * 0.52, Math.PI * 1.2, Math.PI * 1.8);
  c.stroke();
  c.restore();
}
