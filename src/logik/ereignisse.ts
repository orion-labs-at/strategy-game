import { EREIGNISLISTE, EREIGNISREGEL, ereigniswerte, type Ereignisart, type Folgen, type Wahl } from '../werte/ereignisse';
import { GRUPPEN, GRUPPENLISTE } from '../werte/politik';
import { GRUNDPREIS } from '../werte/handel';
import type { Mengen } from '../werte/waren';
import { aendereBeziehung, vertraegeVon, weltstaaten } from './handel';
import { anzahl, eintraege, monat } from './kennzahlen';
import { melde } from './meldungen';
import { schnitt } from './politik';
import { fehltDafuer, regionenVon } from './regionen';
import type { Ergebnis, Partie, Staat } from './typen';
import { klemme } from './felder';
import { zufall } from './zufall';

function trifftZu(p: Partie, s: Staat, art: Ereignisart): boolean {
  switch (ereigniswerte(art).wenn) {
    case 'industrie': return anzahl(p, s.nr, 'stahlwerk') + anzahl(p, s.nr, 'fabrik') >= 2;
    case 'mine': return anzahl(p, s.nr, 'erzmine') > 0;
    case 'hafen': return regionenVon(p, s.nr).some(i => p.regionen[i].hafen);
    case 'reich': return s.geld > 250;
    case 'arm': return s.geld < 60;
    case 'unruhig': return s.politik.zustimmung < 46;
    case 'handel': return s.vormonat.handel !== 0 || vertraegeVon(p, s.nr).length > 0;
    case 'gross': return s.einwohner > 80;
    default: return true;
  }
}

/** Was eine Wahl kostet, als Menge und Geld. Gutschriften zählen nicht. */
function preis(f: Folgen): { kosten: Mengen; geld: number } {
  return { kosten: Object.fromEntries(eintraege(f.vorrat ?? {}).filter(([, n]) => n < 0).map(([w, n]) => [w, -n])), geld: Math.max(0, -(f.geld ?? 0)) };
}
/** Warum eine Wahl nicht geht, oder null */
export function wahlProblem(s: Staat, wahl: Wahl): string | null {
  const { kosten, geld } = preis(wahl.folgen);
  return fehltDafuer(s, kosten, geld);
}

function wirke(p: Partie, s: Staat, f: Folgen, titel: string): void {
  s.geld = Math.max(0, s.geld + (f.geld ?? 0));
  for (const [w, n] of eintraege(f.vorrat ?? {})) {
    const um = Math.max(-s.vorrat[w], n);
    s.vorrat[w] += um;
    if (um > 0) s.buch.zu[w] += um; else s.buch.ab[w] -= um;
  }
  for (const g of GRUPPENLISTE) if (f.stimmung?.[g]) s.politik.stimmung[g] = klemme(s.politik.stimmung[g] + f.stimmung[g]!, 0, 100);
  s.politik.zustimmung = schnitt(s.politik.stimmung);
  s.ansehen += f.ansehen ?? 0;
  if (f.tempo) s.sonder.push({ mehr: f.tempo.mehr, bis: monat(p) + f.tempo.monate, text: titel });
  if (f.beziehung) for (const x of weltstaaten(p)) aendereBeziehung(p, s.nr, x.nr, f.beziehung);
}

export function entscheide(p: Partie, s: Staat, nr: number): Ergebnis {
  if (!s.ereignis) return { ok: false, grund: 'Es gibt nichts zu entscheiden.' };
  const w = ereigniswerte(s.ereignis.art), wahl = w.wahlen[nr];
  if (!wahl) return { ok: false, grund: 'Diese Möglichkeit gibt es nicht.' };
  const problem = wahlProblem(s, wahl);
  if (problem) return { ok: false, grund: problem };
  beende(p, s, wahl);
  return { ok: true };
}

function beende(p: Partie, s: Staat, wahl: Wahl): void {
  const w = ereigniswerte(s.ereignis!.art);
  s.erlebt.push(s.ereignis!.art);
  if (s.erlebt.length > 6) s.erlebt.shift();
  s.ereignis = null;
  s.ereignisAb = monat(p) + EREIGNISREGEL.von + Math.floor(zufall(p) * (EREIGNISREGEL.bis - EREIGNISREGEL.von + 1));
  wirke(p, s, wahl.folgen, w.titel);
}

/** Neues Ereignis oder Ablauf der Bedenkzeit */
export function ereignisMonat(p: Partie, s: Staat): void {
  const m = monat(p);
  s.sonder = s.sonder.filter(x => x.bis > m);
  if (s.ereignis) {
    if (m < s.ereignis.bis) return;
    const w = ereigniswerte(s.ereignis.art);
    melde(p, s.nr, `${w.titel}: Du hast nicht entschieden. Es gilt „${w.wahlen[0].name}“.`, 'warnung');
    beende(p, s, w.wahlen[0]);
    return;
  }
  if (m < s.ereignisAb) return;
  const passend = EREIGNISLISTE.filter(e => !s.erlebt.includes(e) && trifftZu(p, s, e));
  if (!passend.length) return;
  s.ereignis = { art: passend[Math.floor(zufall(p) * passend.length)], bis: m + EREIGNISREGEL.bedenkzeit };
  melde(p, s.nr, `${ereigniswerte(s.ereignis.art).titel}. Deine Entscheidung ist gefragt.`, 'warnung');
}

/** Wie gut eine Wahl für einen Bot aussieht. Leere Kassen und schlechte Stimmung verschieben das Gewicht. */
export function wahlwert(s: Staat, wahl: Wahl, reserve: number): number {
  const f = wahl.folgen, knapp = s.geld < reserve * 20 ? 1.6 : 0.7, unmut = s.politik.zustimmung < 48 ? 5 : 2.4;
  return (f.geld ?? 0) * knapp / 10 + eintraege(f.vorrat ?? {}).reduce((n, [w, m]) => n + m * GRUNDPREIS[w] / 10, 0)
    + GRUPPENLISTE.reduce((n, g) => n + (f.stimmung?.[g] ?? 0) * GRUPPEN[g].anteil, 0) * unmut + (f.ansehen ?? 0) * 0.9 + (f.tempo ? f.tempo.mehr * f.tempo.monate * 9 : 0) + (f.beziehung ?? 0) * 0.5;
}
