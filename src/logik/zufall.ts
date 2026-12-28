import type { Partie } from './typen';

/** Nächste Zufallszahl von 0 bis unter 1. Der Zustand liegt im Spielstand, nicht im Programm. */
export function zufall(p: Pick<Partie, 'zufall'>): number {
  p.zufall = (p.zufall + 0x6d2b79f5) | 0;
  let t = p.zufall;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
