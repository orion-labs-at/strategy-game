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

export interface Zeitmarke extends Marke { /** Anteil der ganzen Dauer */ bei: number; /** Der Text steht links vom Zeichen */ links: boolean; /** Zu eng für die Schrift: nur das Zeichen, der Text kommt beim Darüberfahren */ knapp: boolean }
export const zeichenZu = (m: Pick<Marke, 'gut'>): string => m.gut === null ? '●' : m.gut ? '■' : '◆';
/** Gegen Ende räumt „Ende 8:00“ den Platz für die laufende Uhr. */
export const zeigtEnde = (l: Gefechtslauf): boolean => l.phase === 'ende' ? l.sekunden < DAUER - 45 : DAUER - l.sekunden > 45;
/** Das gehört auf jeden Fall beschriftet: Viertel, Brücke und Zug. Der Rest nimmt, was frei bleibt. */
const WICHTIG: readonly string[] = ['genommen', 'zurueckerobert', 'gesprengt', 'entsatz'];
/** Marken der Zeitleiste ohne Beginn und Ende. `je`: Breite eines Buchstabens in Bildpunkten. Der Text steht rechts vom Zeichen, ist dort kein Platz, dann links, sonst fehlt er. */
export function zeitmarken(l: Gefechtslauf, breite: number, je: number): Zeitmarke[] {
  const liste = zeitleiste(l.k, l.wir).filter(m => m.art !== 'beginn' && m.art !== 'ende'), x = (m: Marke): number => m.sekunde / DAUER * breite, zeichen = 2 * je;
  const voll: [number, number][] = [[0, 8 * je], [zeigtEnde(l) ? breite - 9 * je : breite, Infinity], ...liste.map((m): [number, number] => [x(m), x(m) + zeichen])], frei = (von: number, bis: number): boolean => von >= 0 && voll.every(([a, b]) => bis <= a || von >= b);
  const aus = liste.map((m): Zeitmarke => ({ ...m, bei: m.sekunde / DAUER, links: false, knapp: true }));
  for (const m of [...aus.filter(m => WICHTIG.includes(m.art)), ...aus.filter(m => !WICHTIG.includes(m.art))]) {
    const von = x(m), L = (m.text.length + 4) * je, rechts: [number, number] = [von + zeichen, von + L], links: [number, number] = [von - L, von], platz = frei(...rechts) ? rechts : frei(...links) ? links : null;
    if (platz) { voll.push(platz); m.knapp = false; m.links = platz === links; }
  }
  return aus;
}
