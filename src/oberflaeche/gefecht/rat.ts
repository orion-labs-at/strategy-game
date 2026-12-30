import { anlaesse, BEFEHLSTEXTE, besprechung, DAUER, sprengungIn, zeitleiste, type Anlass, type Marke, type Punkt, type Verbandsansicht } from '../../schlachtsicht';
import type { Gefechtslauf } from './lauf';
import { DECKUNG, HALTUNG, LISTE, RAT, TUT, type Zeile } from './texte';

/** Setzt {v}, {g}, {b} und {n} ein */
export const setzeEin = (z: Zeile, werte: Record<string, string | number>): Zeile => z.map(t => t.replace(/\{(\w+)\}/g, (_, k: string) => String(werte[k] ?? ''))) as unknown as Zeile;
export const generalname = (l: Gefechtslauf): string => besprechung(l.k, l.wir).general;

/** So viele Sekunden lang geht es vor allem um den ersten Befehl. Danach zählt, wo jemand gebraucht wird. */
const ERSTE_SCHRITTE = 45;

export interface Leitzeile { zeile: Zeile; /** Dorthin führt der Knopf daneben */ anlass?: Anlass; eilt?: boolean; /** Der Knopf daneben führt den nächsten Schritt des Plans aus */ plan?: boolean }
/** Hier läuft etwas schief, das geht vor den Plan. */
const DRINGEND: readonly Anlass['art'][] = ['umgangen', 'matt', 'offen', 'steckt'];
/** Die eine Zeile, die sagt, was als Nächstes zu tun ist. null, wenn es gerade nichts zu sagen gibt */
export function leitzeile(l: Gefechtslauf): Leitzeile | null {
  const leute = l.gewaehlte(), eins = leute.length === 1 ? leute[0] : null, v = eins?.name ?? 'ihnen';
  if (l.marke >= 0 && l.phase === 'aufstellung') return { zeile: RAT.tasten };
  if (l.phase === 'aufstellung') return { zeile: l.barrikade >= 0 ? RAT.zieheBarrikade : eins ? setzeEin(eins.art === 'artillerie' ? RAT.zieheRohre : RAT.ziehe, { v }) : RAT.planmaessig };
  if (l.phase !== 'gefecht') return null;
  const n = sprengungIn(l.k), g = generalname(l);
  if (n !== null) return { zeile: n > 1 ? setzeEin(RAT.sprengung, { n: Math.ceil(n) }) : RAT.gleich, eilt: true };
  if (l.befehl) return { zeile: l.marke >= 0 ? RAT.tasten : setzeEin(l.tastatur ? RAT.zielenTasten : RAT.zielen, { b: BEFEHLSTEXTE[l.befehl][0] }) };
  const anlass = anlaesse(l.k, l.wir)[0], neu = l.sekunden < ERSTE_SCHRITTE, schritt = l.naechstes(), plan: Leitzeile | null = schritt && { zeile: setzeEin(RAT.plan, { b: schritt.text }), plan: schritt.befehle.length > 0 };
  if (!l.befohlen && !l.general && (neu || !anlass)) {
    const rohre = leute.every(x => x.art === 'artillerie');
    if (leute.length) return { zeile: setzeEin(l.tastatur ? RAT.zugTasten : rohre ? RAT.zugRohre : RAT.zug, { v, b: BEFEHLSTEXTE[rohre ? 'unterstuetzen' : 'vorruecken'][0], g: rohre ? 'F' : 'V' }) };
    if (!l.wir) return plan ?? { zeile: RAT.waehle };
    // Bereit stehen sie nur, solange noch keiner kämpft.
    if (!anlass && l.eigene().every(x => !x.feuertAuf && (x.haltung === 'steht' || x.haltung === 'kniet'))) return { zeile: RAT.warte };
  }
  if (l.general) return leute.length || l.ansage === null ? null : { zeile: l.ansage ? setzeEin(RAT.ansage, { g, b: l.ansage }) : setzeEin(RAT.general, { g }) };
  if (plan && !(anlass && DRINGEND.includes(anlass.art))) return plan;
  return anlass ? { zeile: [anlass.text, ''], anlass } : null;
}

/** So viele Felder um einen Verband gehören noch zum selben Kampf. */
const UMKREIS = 7;
/**
 * Wohin schaut, wer nur zuschaut: dorthin, wo die meisten kämpfen, sonst dorthin, wo die meisten marschieren. Von zwei gleichen zählt der nähere.
 * Die Artillerie steht weit hinten. Sie allein ist kein Kampf, dann zählt ihr Ziel.
 */
export function brennpunkt(alle: readonly Verbandsansicht[], mitte: Punkt): Punkt | null {
  const weit = (a: Punkt, b: Punkt): number => Math.hypot(a[0] - b[0], a[1] - b[1]), da = alle.filter(v => !v.gesehenVor && v.art !== 'artillerie' && v.haltung !== 'ergeben'), kampf = da.filter(v => v.feuertAuf || v.unterBeschuss), rohre = alle.find(v => v.deiner && v.art === 'artillerie' && v.feuertAuf);
  const dabei = kampf.some(v => v.deiner) ? kampf : rohre ? [] : da.filter(v => v.deiner && v.weg.length);
  const orte = dabei.filter(v => v.deiner).map(v => { const um = dabei.filter(x => weit(x.lage, v.lage) <= UMKREIS); return { wo: [0, 1].map(i => um.reduce((s, x) => s + x.lage[i], 0) / um.length) as unknown as Punkt, wert: um.length - weit(v.lage, mitte) / 40 }; });
  return orte.length ? orte.reduce((a, b) => b.wert > a.wert ? b : a).wo : rohre?.feuertAuf ?? null;
}
/** Zweite Zeile in der Liste der Verbände */
export function lagewort(v: Verbandsansicht, stellt = false): string {
  if (stellt) return DECKUNG[v.deckung];
  const wort = HALTUNG[v.haltung] ?? (v.abgeschnitten ? LISTE.abgeschnitten : v.befehl === 'unterstuetzen' ? v.feuertAuf ? TUT.unterstuetzen : LISTE.bereit : v.haltung === 'geht' && v.befehl ? TUT[v.befehl] : v.feuertAuf ? LISTE.kaempft : v.haltung === 'duckt' ? LISTE.duckt : TUT.halten);
  return v.vonDir ? `${wort}, ${LISTE.duFuehrst}` : wort;
}

export interface Zeitmarke extends Marke { /** Anteil der ganzen Dauer */ bei: number; /** Zu eng für die Schrift: nur das Zeichen, der Text kommt beim Darüberfahren */ knapp: boolean }
export const zeichenZu = (m: Pick<Marke, 'gut'>): string => m.gut === null ? '●' : m.gut ? '■' : '◆';
/** Marken der Zeitleiste ohne Beginn und Ende. `je`: Breite eines Buchstabens in Bildpunkten. Wer vor der nächsten Marke, der laufenden Uhr oder dem Ende keinen Platz hat, zeigt nur sein Zeichen. */
export function zeitmarken(l: Gefechtslauf, breite: number, je: number): Zeitmarke[] {
  const liste = zeitleiste(l.k, l.wir).filter(m => m.art !== 'beginn' && m.art !== 'ende'), x = (s: number): number => s / DAUER * breite, jetzt = x(l.sekunden), schluss = breite - 9 * je;
  let frei = 8 * je;
  return liste.map((m, i) => {
    const von = x(m.sekunde), bis = von + (m.text.length + 4) * je, naechste = liste[i + 1] ? x(liste[i + 1].sekunde) : Infinity;
    const knapp = von < frei || bis > naechste || bis > schluss || von < jetzt && bis > jetzt && jetzt - von > 2 * je;
    frei = von + (knapp ? 2 * je : bis - von);
    return { ...m, bei: m.sekunde / DAUER, knapp };
  });
}
