import type { BezirkAnsicht, Entscheidung } from '../../schnittstelle';

/** Der Bezirk, um den es sich zuerst zu kümmern lohnt: laufender Streik, drohender Streik, ein Bezirk, in dem es gärt, dann das Problem dort, wo die Stimmung am schlechtesten ist */
export function draengendster<T extends Pick<BezirkAnsicht, 'streik' | 'gaerung' | 'problem' | 'zustimmung'>>(bezirke: readonly T[]): T | null {
  const klagen = bezirke.filter(b => b.problem).sort((a, b) => a.zustimmung - b.zustimmung);
  return bezirke.find(b => b.streik?.in === 0) ?? bezirke.find(b => b.streik) ?? bezirke.find(b => b.gaerung) ?? klagen[0] ?? null;
}

/**
 * Was auf Antwort wartet. Während der Einführung kommen noch kein Ziel und keine Innenstadt dazu, das wäre zu viel auf einmal.
 * Von den Städten steht immer nur eine da, sonst läge der Tisch voll. Wer eine weglegt, bekommt die nächste gezeigt.
 */
export function wartend(alle: readonly Entscheidung[], fuehrtEin: boolean, meldetSich: (e: Entscheidung) => boolean): Entscheidung[] {
  const staedte = alle.filter(e => e.art === 'innenstadt'), stadt = staedte.find(meldetSich) ?? staedte[0];
  return alle.filter(e => e.art === 'innenstadt' ? e === stadt && !fuehrtEin : e.art !== 'ziel' || !fuehrtEin);
}
