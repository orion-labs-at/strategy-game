import type { Abschnitt, Eigenheit, Generalsname, Seite, Waffe } from '../../werte/feldzugkarte';
import type { Richtlinie } from '../../werte/feldzug';
import type { Abgabe } from '../../werte/kabinett';

export type { Abschnitt, Richtlinie, Seite, Waffe };

export interface Verband {
  nr: number; seite: Seite; art: Waffe; name: string;
  /** Wo er steht, wohin er geht (Nummern der Orte) und wie weit er auf der nächsten Strecke ist, 0 bis 1 */
  ort: number; weg: number[]; unterwegs: number;
  staerke: number; moral: number; erfahrung: number;
  /** Monate ohne Nachschub, 0 bis 4, und was zuletzt ankam, 0 bis 1 */
  mangel: number; versorgt: number;
  /** Seit welchem Takt er steht. Daraus folgt das Eingraben */
  steht: number;
  /** Greift diesen Ort an, -1 keinen */
  greift: number;
  aus?: 'zerschlagen' | 'gefangen';
}
export interface Kampf { ort: number; von: Seite; seit: number; fortschritt: number; /** Höchster Stand und seit wann. Daran merkt er, dass es nicht weitergeht */ hoch: number; hochAb: number; /** Wie viele beim ersten Schuss dort standen */ dort?: number; sturm?: true }
export interface General { id: Generalsname; koennen: number; eigen: Eigenheit; plan: string; etappe: number; etappeAb: number }
export interface Mittel { geld: number; material: number; rekruten: number }
export type Was = 'genommen' | 'abgewehrt' | 'kessel' | 'ergeben' | 'zerschlagen' | 'geraeumt' | 'auftragFertig' | 'auftragVerbaut' | 'auftragSicher' | 'vorDerStadt' | 'gefechtGewonnen';
/** Woran ein Angriff gescheitert ist */
export type Warum = 'verstaerkung' | 'nachschub' | 'stellung' | 'kraft' | 'gefecht';
export interface Meldung { takt: number; was: Was; ort: number; /** Beim Genommenen, wer ihn hat, sonst, wen es trifft */ wer: Seite; nr?: number; /** Nur beim Abgewehrten */ warum?: Warum }
export interface Friede { sieger: Seite | -1; art: 'sieg' | 'teilerfolg' | 'waffenstillstand'; ziele: string[] }
/** Was eine Antwort beim General für eine Weile ändert */
export interface Laune { mut: number; tempo: number; ruht: boolean; bis: number }
export type Frageart = 'kriegsrat' | 'stadt' | 'nachstoss' | 'reserven' | 'frieden';
/** Das eine Gefecht, das man in diesem Krieg selbst führt. Ohne `sieger` läuft es noch, und `verlust` ist der letzte gemeldete Stand, je Seite 0 bis 1 */
export interface Gefecht { ort: number; ab: number; verlust: [number, number]; sieger?: Seite }
/** Eine beantwortete Frage. `war`: welches Angebot auf dem Tisch lag. `rat`: Der General hat selbst entschieden. */
export interface Antwort { seite: Seite; id: Frageart; takt: number; wahl: string; war?: string; ort?: number; rat?: true }
/** Eine Frage, die auf den Spieler wartet, und seit wann */
export interface Offen { id: Frageart; ab: number; war?: string; ort?: number }

/** Ein Feldzug als reines JSON. Ändern dürfen ihn nur `befiehl`, `weise` und `laufe`. */
export interface Feldzug {
  karte: string; startwert: number; takt: number;
  /** Kalendermonat beim ersten Schritt, 0 ist Januar. Fehlt er, beginnt es im September */
  beginn?: number;
  /** Je Ort: wem er gehört, seit wann, was im Lager liegt und was hineinpasst */
  halter: Seite[]; halterAb: number[]; lager: number[]; depot: number[];
  verbaende: Verband[]; kaempfe: Kampf[];
  mittel: [Mittel, Mittel]; zufuhr: [Mittel, Mittel];
  ausbildung: { seite: Seite; art: Waffe; fertig: number; ort: number; schnell: boolean }[]; /** Das soll dein General als Nächstes ausbilden */ wunsch?: Waffe;
  /** Auslastung je Strecke, 0 bis über 1 */
  last: number[];
  wille: [number, number]; /** Kriegswille vor dem letzten Monatsende */ vormonat?: [number, number];
  generaele: [General, General]; ziele: [string[], string[]]; /** Am Tisch hast du etwas aufgegeben. Dann ist es nur noch ein Teilerfolg */ gestrichen?: true;
  /** Dein Auftrag an den General, Nummer des Orts oder -1. `halten`: Der Ort gehört dir, er soll ihn halten. `trupp`: Diese Verbände hat er dafür eingeteilt */
  auftrag: number; halten?: true; trupp?: number[];
  stufen: [Abgabe, Abgabe, Abgabe]; /** Takt des letzten eigenen Befehls je Abschnitt */ selbstAb: [number, number, number];
  /** Offener Vorschlag bei „Frag mich“. Nach einer Woche tut er es */
  vorschlag: { ort: number; ab: number; bis: number } | null; /** Orte, bei denen er bis zu diesem Takt wartet */ wartet: Record<number, number>;
  richtlinien: Richtlinie[];
  /** Bis zu welchem Takt eine Seite einen Ort genau kennt */
  bekannt: [number[], number[]];
  buch: { verlust: [number, number]; gefangen: [number, number]; aufgestellt: [number, number]; ausgaben: [number, number]; /** Tausend Menschen */ zivil: number; rueckwille: [Record<string, number>, Record<string, number>]; /** Je Monat, wem welcher Ort gehört. Für „Wie es dazu kam“ */ verlauf: Seite[][] };
  meldungen: Meldung[]; fragen: Antwort[]; offen?: Offen;
  laune: [Laune, Laune]; frieden?: Friede; gefecht?: Gefecht;
}

/** Alles, was Spieler, Helfer und Gegner im Krieg tun dürfen. Jede Art kostet und prüft für beide Seiten gleich. */
export type Feldzugbefehl =
  | { art: 'auftrag'; ort: number | null }
  | { art: 'antwort'; frage: Frageart; wahl: string; /** nur Kriegsrat */ ziele?: string[] }
  | { art: 'vorschlag'; wahl: 'ja' | 'warte' }
  | { art: 'stufe'; abschnitt: Abschnitt; stufe: Abgabe }
  | { art: 'richtlinie'; was: Richtlinie; an: boolean }
  | { art: 'marsch' | 'angriff'; verbaende: number[]; ziel: number }
  | { art: 'halt'; verbaende: number[] }
  | { art: 'ausbilden'; was: Waffe; ort: number; schnell?: boolean }
  | { art: 'aufklaeren'; ort: number }
  | { art: 'abblasen'; ort: number }
  | { art: 'wunsch'; was: Waffe | null }
  | { art: 'plan'; plan: string }
  | { art: 'streichen'; ziel: string }
  | { art: 'unterschreiben' }
  /** Ich führe selbst: Das Gefecht um diesen Ort beginnt. Zwischendurch der Stand, am Ende das Ergebnis */
  | { art: 'selbst'; ort: number } | { art: 'gefechtsstand'; verlust: [number, number] } | { art: 'schlacht'; ort: number; sieger: Seite; verlust: [number, number] };
/** Was auch der General auf beiden Seiten gibt */
export type Truppenbefehl = Extract<Feldzugbefehl, { art: 'marsch' | 'angriff' | 'halt' | 'ausbilden' | 'aufklaeren' }>;
export type Ergebnis = { ok: true } | { ok: false; grund: string };
