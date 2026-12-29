import type { BezirkAnsicht } from '../../schnittstelle';

/** Der Bezirk, um den es sich zuerst zu kümmern lohnt: laufender Streik, drohender Streik, dann das Problem dort, wo die Stimmung am schlechtesten ist */
export function draengendster<T extends Pick<BezirkAnsicht, 'streik' | 'problem' | 'zustimmung'>>(bezirke: readonly T[]): T | null {
  const klagen = bezirke.filter(b => b.problem).sort((a, b) => a.zustimmung - b.zustimmung);
  return bezirke.find(b => b.streik?.in === 0) ?? bezirke.find(b => b.streik) ?? klagen[0] ?? null;
}
