import { CHRONIK } from '../werte/chronik';
import { ereigniswerte, type Ereignisart } from '../werte/ereignisse';
import { SPIELER } from '../werte/staaten';
import { satz, zitat } from '../werte/themen';
import { anzahl, gebaeudeVon, monat } from './kennzahlen';
import { strom } from './strom';
import { STAEDTE, stadtBei } from './szenario';
import type { Bestand, Chronikeintrag, Partie, Staat } from './typen';

/** Schreibt etwas ins Geschichtsbuch der Partie. Nur der Spieler hat eines. */
export function notiere(p: Partie, s: Staat, text: string, art: Chronikeintrag['art'], bezirk = -1, ton: Chronikeintrag['ton'] = 'beides', mehr: Pick<Chronikeintrag, 'anlass' | 'was' | 'wer'> = {}): void {
  if (s.nr !== SPIELER) return;
  p.chronik.push({ nr: ++p.nummer, monat: monat(p), text, art, bezirk, wichtig: art === 'wende' || art === 'entscheidung', ton, ...mehr });
  if (p.chronik.length <= CHRONIK.hoechstens) return;
  const weg = p.chronik.findIndex(x => !x.wichtig);
  p.chronik.splice(Math.max(0, weg), 1);
}

/** Die letzte Antwort auf diese Akte, so wie sie in den Einträgen steht, und ihr Monat. null, wenn dort nichts davon steht */
export function letzteAntwort(eintraege: readonly Chronikeintrag[], art: Ereignisart): { nr: number; monat: number } | null {
  const { titel, wahlen } = ereigniswerte(art), letzte = eintraege.filter(x => x.art === 'entscheidung' && x.text.startsWith(satz(titel))).at(-1), nr = letzte ? wahlen.findIndex(w => letzte.text.endsWith(`${zitat(w.name)}.`)) : -1;
  return nr < 0 ? null : { nr, monat: letzte!.monat };
}

/** Zahlen von heute für den Vergleich mit dem ersten Tag. Reine Abfrage. */
export function bestand(p: Partie, s: Staat): Bestand {
  const wohnungen = [0, 0, 0], ruinen = p.umfang === 'land' ? STAEDTE.map(() => 0) : [], { nahrung, kohle, gueter } = s.vorrat;
  for (const g of gebaeudeVon(p, s.nr)) if (g.typ === 'wohnhaus' && !g.bau) wohnungen[(g.stufe ?? 1) - 1]++; else if (g.typ === 'ruine' && ruinen.length) ruinen[STAEDTE.findIndex(x => x.name === stadtBei(p, g.feld))]++;
  return {
    monat: monat(p), truemmer: anzahl(p, s.nr, 'ruine'), ruinen, wohnungen, einwohner: Math.round(s.einwohner), suchende: Math.floor(s.bezirke.reduce((n, b) => n + b.suchende, 0)),
    nahrung, kohle, gueter, strom: strom(p, s.nr).erzeugt, zustimmung: s.politik.zustimmung,
  };
}
