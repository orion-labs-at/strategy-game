/* Nachschub: Was in den Lagern liegt, fährt über eigenes Land zu den Truppen. */
import { NACHSCHUB, WAFFEN, ZEIT } from '../../werte/feldzug';
import { klemme } from '../felder';
import { kaempft, netz, streckenwert, truppe, wege, zwischen } from './stand';
import type { Feldzug, Seite } from './typen';

/** Je Ort, ob er über eigenes Land mit einer eigenen Quelle verbunden ist. Wer das nicht ist, sitzt im Kessel. */
export function verbunden(f: Feldzug, s: Seite): boolean[] {
  const { karte, an } = netz(f), da = karte.orte.map((o, i) => f.halter[i] === s && !!o.quelle && o.heimat === s), offen = da.flatMap((x, i) => x ? [i] : []);
  while (offen.length) for (const { ort: b } of an[offen.pop()!]) if (!da[b] && f.halter[b] === s) { da[b] = true; offen.push(b); }
  return da;
}

/** Verteilt, was da ist. Wer nah am Lager steht, bekommt zuerst. Jede Strecke trägt nur so viel im Monat, der Rest steht im Stau. Mit `takte` 0 wird nur gerechnet, was ankäme. */
export function versorge(f: Feldzug, s: Seite, takte = 0): void {
  const { karte: { orte, strecken }, nr } = netz(f), gut = strecken.map((_, i) => streckenwert(f, i)), frei = gut.map(g => g.traegt), monat = (takte || ZEIT.denkt) / ZEIT.schritte;
  const vorrat = orte.map((o, i) => f.halter[i] === s && f.depot[i] ? f.lager[i] / monat + (o.heimat === s ? o.quelle ?? 0 : 0) : 0);
  const zu = (von: number): ReturnType<typeof wege> => wege(f, s, von, i => frei[i] > 0.01 ? gut[i].kostet : null);
  /** Holt aus dem nächsten Lager, notfalls aus dem übernächsten */
  const hole = (von: number, menge: number): { kam: number; weit: number } => {
    let kam = 0, weit = 0;
    for (let versuch = 0; versuch < 4 && menge - kam > 0.01; versuch++) {
      const { d, her } = zu(von); let q = -1;
      orte.forEach((_, i) => { if (vorrat[i] > 0.01 && d[i] < Infinity && (q < 0 || d[i] < d[q])) q = i; });
      if (q < 0) break;
      const weg: number[] = []; for (let a = q; a !== von; a = her[a]) weg.push(zwischen(f, a, her[a]));
      const x = Math.min(menge - kam, vorrat[q], ...weg.map(i => frei[i]));
      for (const i of weg) frei[i] -= x;
      vorrat[q] -= x; kam += x; weit = Math.max(weit, d[q]);
    }
    return { kam, weit };
  };
  const leute = truppe(f, s), weite = new Map<number, number>();
  for (const v of leute) if (!weite.has(v.ort)) { const { d } = zu(v.ort); weite.set(v.ort, Math.min(...orte.map((_, i) => vorrat[i] > 0 ? d[i] : Infinity))); }
  for (const v of leute.sort((a, b) => weite.get(a.ort)! - weite.get(b.ort)! || a.nr - b.nr)) {
    const kampf = kaempft(f, v), braucht = WAFFEN[v.art].bedarf * v.staerke / 100 * (kampf ? NACHSCHUB.imKampf : 1), vor = v.greift >= 0 ? zwischen(f, v.ort, v.greift) : -1;
    const { kam, weit } = hole(v.ort, vor >= 0 ? Math.min(braucht, frei[vor]) : braucht);
    /* Wer angreift, holt alles noch über die Straße, auf der er vorgeht. */
    if (vor >= 0) frei[vor] -= kam;
    v.versorgt = braucht ? kam / braucht * klemme(1 - NACHSCHUB.jePunkt * Math.max(0, weit - NACHSCHUB.weit), NACHSCHUB.mindestens, 1) : 1;
    if (takte) v.mangel = klemme(v.mangel + (v.versorgt > NACHSCHUB.genug ? -NACHSCHUB.erholt : (1 - v.versorgt) * (kampf ? NACHSCHUB.hunger : 1)) * monat, 0, 4);
  }
  if (takte) for (let i = 0; i < orte.length; i++) if (f.halter[i] === s && f.depot[i]) {
    f.lager[i] = klemme(vorrat[i] * monat, 0, f.depot[i]);
    /* Lager ohne eigene Quelle füllen sich aus der Heimat, soweit die Strecke frei ist. */
    if (!orte[i].quelle && f.lager[i] < f.depot[i]) f.lager[i] = Math.min(f.depot[i], f.lager[i] + hole(i, Math.min(NACHSCHUB.fuellt, (f.depot[i] - f.lager[i]) / monat)).kam * monat);
  }
  strecken.forEach((x, i) => { if (f.halter[nr[x.von]] === s && f.halter[nr[x.nach]] === s || frei[i] < gut[i].traegt) f.last[i] = 1 - frei[i] / gut[i].traegt; });
}
