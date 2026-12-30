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

/** Der letzte Monat der Bedenkzeit läuft. */
export const draengt = (e: Entscheidung): boolean => e.in !== null && e.in <= 1;
/** Was drängt, liegt vorn. Sonst bleibt die Reihenfolge. */
export const nachEile = (alle: readonly Entscheidung[]): Entscheidung[] => [...alle].sort((a, b) => Number(draengt(b)) - Number(draengt(a)));
/** Die Akte, die von selbst aufgeht: Die offene bleibt liegen, sonst kommt die eiligste. In der Ruhe nach „Später“ kommt nur, was sonst verfiele, etwa die Einladung ins Radio. */
export function vonSelbst(alle: readonly Entscheidung[], war: string | undefined, ruhe: boolean, frei: (e: Entscheidung) => boolean): Entscheidung | null {
  const geht = (e: Entscheidung): boolean => e.in !== null && frei(e) && (!ruhe || draengt(e) || e.schluessel === war);
  return alle.find(e => e.schluessel === war && geht(e)) ?? nachEile(alle).find(geht) ?? null;
}
