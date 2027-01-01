import { CHRONIK, UNVERGESSEN } from '../werte/chronik';
import { ereigniswerte, type Ereignisart } from '../werte/ereignisse';
import { SPIELER } from '../werte/staaten';
import { satz, zitat } from '../werte/themen';
import { URTEILSTEXTE } from '../werte/urteile';
import { anzahl, gebaeudeVon, monat } from './kennzahlen';
import { strom } from './strom';
import { STAEDTE, stadtBei } from './szenario';
import type { Bestand, Chronikeintrag, Partie, Staat } from './typen';

/** Schreibt etwas ins Geschichtsbuch der Partie. Nur der Spieler hat eines. */
export function notiere(p: Partie, s: Staat, text: string, art: Chronikeintrag['art'], bezirk = -1, ton: Chronikeintrag['ton'] = 'beides', mehr: Pick<Chronikeintrag, 'anlass' | 'was' | 'wer'> = {}): void {
  if (s.nr !== SPIELER) return;
  p.chronik.push({ nr: ++p.nummer, monat: monat(p), text, art, bezirk, wichtig: art === 'wende' || art === 'entscheidung', ton, ...mehr });
  if (p.chronik.length <= CHRONIK.hoechstens) return;
  // Nach dem ersten Sieg reicht das Buch über mehrere Amtszeiten: Erst geht, was Minister entschieden haben, dann das Älteste, und was ein Urteil belegt, zuletzt.
  const weg = !s.amtszeit ? p.chronik.findIndex(x => !x.wichtig) : [(x: Chronikeintrag) => !!x.wer && !istPaket(x), (x: Chronikeintrag) => !bleibt(x)].map(passt => p.chronik.findIndex(passt)).find(i => i >= 0) ?? 0;
  p.chronik.splice(Math.max(0, weg), 1);
}
/** Die Bilanz steht am Ende jeder Amtszeit und trennt sie von der nächsten. */
export const istBilanz = (x: Chronikeintrag): boolean => !x.anlass && x.text.startsWith(URTEILSTEXTE.bilanz.split('{')[0]);
/** Was zum Wiederaufbauprogramm gesagt wurde, von wem auch immer. Daran messen dich die Westmächte noch Jahre später. */
const istPaket = (x: Chronikeintrag): boolean => x.art === 'entscheidung' && x.text.startsWith(satz(ereigniswerte('wiederaufbau').titel));
/** Wahl, Versprechen, große Not, Krieg, Bauwerke und Bilanzen */
const bleibt = (x: Chronikeintrag): boolean => istBilanz(x) || istPaket(x) || (x.anlass ? UNVERGESSEN.includes(x.anlass) && (x.was === 'schwer' || x.anlass !== 'hunger' && x.anlass !== 'kaelte') : /^Baubeginn: |Das ist Stufe \d/.test(x.text));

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
