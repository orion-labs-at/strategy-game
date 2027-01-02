/**
 * Vereinsteil der Schnittstelle: das Register im Blatt Volk und was neben Briefen und Akten eines Vereins steht.
 * Hier wird nur gelesen. Gerechnet und gewachsen wird in logik/vereine.ts.
 */
import { buendnisVon, darfScherzen, datum, gegnerVon, groesse, hoehepunktVon, imStreit, lagewerte, laufende, registerzeilen, zulauf, type Partie, type Staat, type Vereinslauf } from './logik';
import { anzeigenwerte } from './werte/anzeigen';
import { ereigniswerte, LAGEWERTE, type Ereignisart, type Lagewert } from './werte/ereignisse';
import { briefwerte, type Briefart } from './werte/leserbriefe';
import type { Vereinsart } from './werte/scherz';
import { SPIELER } from './werte/staaten';
import { zitat } from './werte/themen';
import { REGISTER, VEREINE, VEREINSREGEL, WORTFUEHRER } from './werte/vereine';

export interface Registerzeile {
  /** null: ein kleiner Verein, der nur im Register steht */
  art: Vereinsart | null;
  name: string; ort: string | null;
  /** „ein voller Saal“. null, wenn er nicht mehr wächst oder nie gewachsen ist */
  groesse: string | null;
  /** Veränderung seit dem Vormonat. null im Monat der Gründung und danach, wenn er fertig ist */
  trend: number | null;
  /** Warum er wächst oder was aus ihm geworden ist */
  text: string;
  zusatz: string | null;
  /** Er wächst oder schrumpft noch. */
  wach: boolean;
}
export interface Vereinsregister { erklaert: string; zeilen: Registerzeile[]; /** Vereine aus früheren Wahlperioden */ frueher: string[]; /** Letzte Zeile, nur solange gescherzt werden darf */ regierung: { name: string; text: string } | null }

const akte = (art: Ereignisart, da: number): string => `${zitat(ereigniswerte(art).titel)}, ${datum(da)}`;
const wort = (k: Lagewert): string => LAGEWERTE[k];

function zeile(s: Staat, v: Vereinslauf, lage: Record<Lagewert, number>, darf: boolean): Registerzeile {
  const { name, zusatz } = VEREINE[v.art], { grund } = zulauf(v.art, lage), wach = v.ende === undefined, streit = imStreit(s, v) ? `Wut auf ${VEREINE[gegnerVon(v.art)].wen}` : null;
  const zulauftext = grund.length ? `Grund: ${[...grund.map(wort), ...(streit ? [streit] : [])].join(', ')}.` : streit ? `Einziger Grund: ${streit}.` : v.stand > v.vormonat ? REGISTER.ohneAnlassNoch : REGISTER.ohneAnlass;
  return {
    art: v.art, name, ort: WORTFUEHRER[v.art].stadt, wach, groesse: wach ? groesse(v.stand).name : null, trend: wach && v.stand !== v.vormonat ? v.stand - v.vormonat : null, zusatz: darf && wach && zusatz || null,
    text: v.ende === 'schlaeft' ? REGISTER.schlaeft : v.ende === 'gross' ? `Der große Tag: ${akte(hoehepunktVon(v.art), v.da!)}.` : v.ende ? `Einig mit dem Gegner: ${akte(buendnisVon(v.art), v.da!)}.` : zulauftext,
  };
}

/** null, wenn es nichts zu zeigen gibt */
export function vereinsregister(p: Partie): Vereinsregister | null {
  const s = p.staaten[SPIELER], alle = s.vereine ?? [], letzter = alle.at(-1), darf = darfScherzen(p, s);
  if (p.umfang !== 'land' || !letzter && !darf) return null;
  const jetzt = letzter ? alle.filter(v => v === letzter || v.art === gegnerVon(letzter.art)) : [], lage = lagewerte(p, s);
  const klein = letzter ? [] : registerzeilen(p).map((a): Registerzeile => { const [name, ...rest] = anzeigenwerte(a).text.split('. '); return { art: null, name, ort: null, groesse: null, trend: null, text: rest.join('. '), zusatz: null, wach: false }; });
  return { erklaert: REGISTER.erklaert, zeilen: [...jetzt.map(v => zeile(s, v, lage, darf)), ...klein], frueher: alle.filter(v => !jetzt.includes(v)).map(v => VEREINE[v.art].name), regierung: darf ? REGISTER.regierung : null };
}

/** Wer hinter einem Vereinsbrief steht und was aus deiner Antwort werden kann. null auch, wenn der Verein inzwischen fertig ist: Dann ändert deine Antwort an ihm nichts mehr. */
export interface Vereinspost { name: string; /** „einen vollen Saal“, so viel füllt er */ groesse: string; spruch: string | null; danach: string }
export function vereinspost(s: Staat, brief: Briefart): Vereinspost | null {
  const art = briefwerte(brief).verein, v = art && laufende(s).find(x => x.art === art);
  if (!art || !v) return null;
  const { name, spruch = null } = VEREINE[art], gegner = laufende(s).find(x => x !== v), titel = (e: Ereignisart): string => `${zitat(ereigniswerte(e).titel)}.`, zusammen = titel(buendnisVon(art));
  const voll = (x: Vereinslauf | undefined): boolean => !!x && x.stand >= VEREINSREGEL.gross;
  const danach = voll(gegner) ? voll(v) ? `Beide Gegner füllen schon einen Marktplatz. Bleibt es dabei, verbünden sie sich: ${zusammen}` : `Der Gegner füllt schon einen Marktplatz. Schafft das auch dieser Verein, verbünden sich beide: ${zusammen} Sonst kommt: ${titel(hoehepunktVon(gegner!.art))}`
    : `${voll(v) ? 'Bleibt der Verein so groß' : 'Füllt der Verein erst einen ganzen Marktplatz'}, landet eine Akte auf deinem Tisch: ${titel(hoehepunktVon(art))}${gegner ? ` Wird auch der Gegner so groß, verbünden sich beide: ${zusammen}` : ''}`;
  return { name, groesse: groesse(v.stand).wen, spruch, danach };
}

/** Warum eine Vereinsakte gerade jetzt kommt, sonst null */
export function vereinsursache(art: Ereignisart): string | null {
  const { verein } = ereigniswerte(art);
  if (!verein) return null;
  const [a, b] = verein.map(v => VEREINE[v]);
  return b ? `Warum jetzt: ${a.wer} und ${b.wer.charAt(0).toLowerCase()}${b.wer.slice(1)} füllen inzwischen je einen Marktplatz und haben sich verbündet.` : `Warum jetzt: ${a.wer} ${a.mehrere ? 'füllen' : 'füllt'} inzwischen einen Marktplatz.`;
}
