import type { Partie } from './typen';

/** Nächste Zufallszahl von 0 bis unter 1. Der Zustand liegt im Spielstand, nicht im Programm. */
export function zufall(p: Pick<Partie, 'zufall'>): number {
  p.zufall = (p.zufall + 0x6d2b79f5) | 0;
  let t = p.zufall;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Fester Wurf von 0 bis unter 1 aus ganzen Zahlen. Verbraucht keinen Zufall: Gleiche Zahlen, gleiches Ergebnis, auch in reinen Abfragen. */
export function wuerfel(...zahlen: number[]): number {
  let t = 0x9e3779b9;
  for (const n of zahlen) {
    t = Math.imul(t ^ (n | 0), 0x85ebca6b);
    t ^= t >>> 13;
    t = Math.imul(t, 0xc2b2ae35);
    t ^= t >>> 16;
  }
  return (t >>> 0) / 4294967296;
}
export const waehleAus = <T>(liste: readonly T[], ...zahlen: number[]): T => liste[Math.floor(wuerfel(...zahlen) * liste.length)];
