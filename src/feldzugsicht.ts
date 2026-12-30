/**
 * Alles, was Bild und Bedienung über den Krieg auf der Karte wissen. Hier wird nur gelesen, keine Abfrage verändert die Partie.
 * Über den Gegner steht hier nie mehr, als eigene Leute sehen: nur Orte neben eigenen, nur geschätzte Zahlen, nie ein Marsch in seinem Hinterland.
 *
 * Die Oberfläche fragt über `spiel.krieg` (siehe `kriegssicht` ganz unten) und handelt mit `{ art: 'krieg', befehl }`. Jeder Knopf bringt seinen fertigen Befehl mit.
 */
import type { Partie } from './logik';
import type { Abschnitt, Feldzugbefehl, Frageart, Richtlinie, Waffe } from './logik/feldzug';
import type { Kurs } from './logik/krieg';
import type { Abgabe, Mitreden } from './werte/kabinett';

export type { Abschnitt, Feldzugbefehl, Frageart, Kurs, Richtlinie, Waffe };

/** Felder der Heimatkarte, Mitte des Felds ist die ganze Zahl */
export type Punkt = readonly [number, number];
export type Wer = 'wir' | 'die';
export type Urteil = 'gelingt' | 'eng' | 'scheitert';

/* ---------- Fürs Bild ---------- */

export interface Ortsansicht {
  nr: number; id: string; name: string; ort: Punkt; wer: Wer; umkaempft: boolean; stadt: boolean; haupt: boolean; lager: boolean;
  /** 0 bis 100, nur wenn gekämpft wird */
  fortschritt: number;
  /** Wer dort angreift */
  greiftAn: Wer | null; sturm: boolean;
}
/** Eine Gruppe je Ort, Seite und Richtung. Nie ein Schild je Verband. */
export interface Gruppe {
  /** Kleinste Verbandsnummer darin, bleibt beim Marsch gleich. Beim Gegner eine eigene Zahl ab 1000, die nichts verrät */
  nr: number; wer: Wer; ort: number;
  /** Wie viele Verbände. Beim Gegner geschätzt, `genau` sagt, ob aufgeklärt */
  zahl: number; genau: boolean;
  /** Beim Gegner leer, solange er nicht aufgeklärt ist */
  arten: readonly Waffe[];
  /** 0 bis 1, beim Gegner null */
  staerke: number | null; moral: number | null;
  tut: 'steht' | 'greiftAn' | 'marschiert';
  /** Nachbarort, zu dem es geht oder den sie angreift */
  nach: number | null;
  /** 0 bis 1 auf der Strecke dorthin */
  unterwegs: number;
  /** Kein Weg zu einem eigenen Lager */
  kessel: boolean;
  /** Beim Gegner immer leer */
  verbaende: readonly number[];
}
export interface Nachschubweg { von: number; nach: number; wer: Wer; /** 0 bis 1, ab 1 staut es sich. Beim Gegner immer 0,5, denn wie viel dort fährt, weiß niemand */ last: number }
export interface Kriegsbildlage {
  /** Ändert sich nur, wenn sich Besitz, Kämpfe, Wege oder Pfeile ändern, und steigt dabei. Erst dann baut das Bild Linie und Bänder neu */
  stand: number;
  /** Linien zwischen den Seiten, der Gegner liegt in Laufrichtung links. Null bis vier Linien */
  linien: readonly (readonly Punkt[])[];
  /** Nur in diesem Fenster gibt es Krieg: x0, y0, x1, y1 */
  fenster: readonly [number, number, number, number];
  orte: readonly Ortsansicht[]; gruppen: readonly Gruppe[]; wege: readonly Nachschubweg[];
  /** Pfeile auf dem Land: laufende Angriffe, der offene Vorschlag, der gezeigte Plan */
  pfeile: readonly { wer: Wer; orte: readonly number[]; art: 'angriff' | 'vorschlag' | 'plan' }[];
  /** Fähnchen auf dem Ort, den der General nehmen soll */
  auftrag: number | null;
  /** 0 Frieden im Streit, 1 Krieg, 2 Waffen schweigen */
  zustand: 0 | 1 | 2;
  mahnmal: Punkt | null;
}
export interface Kriegsauftrag { lage: Kriegsbildlage; /** Ort unter dem Zeiger oder -1 */ schwebt: number; wahl: number; /** Ausgewählte Verbände bei „Ich selbst“ */ verbaende: readonly number[]; ruhig: boolean }
export function kriegsbild(_p: Partie, _zeigtPlan?: string | null): Kriegsbildlage | null { return null; }
/** Ort in Reichweite von 0,9 Feldern um dieses Feld oder -1 */
export function ortBei(_p: Partie, _feld: number): number { return -1; }

/* ---------- Für die Bedienung ---------- */

export interface Faktor { text: string; /** „1,3-fach“ */ mal: string; hilft: Wer }
export interface Angriffsvorschau {
  ort: number; name: string; urteil: Urteil;
  /** Eigene Kraft und seine Schätzung */
  wir: number; die: readonly [number, number];
  /** Höchstens drei, der stärkste zuerst */
  faktoren: readonly Faktor[];
  /** Tage, bis genug Leute da sind, und Monate, bis der Ort wohl fällt, null wenn nie */
  sammeln: number; dauer: number | null;
  /** Genau ein Rat oder leer */
  rat: string;
  /** Warum es gar nicht geht, sonst null */
  geht: string | null;
}
/** Ohne `mit`: was der General dafür zusammenzieht. Mit `mit`: genau diese Verbände */
export function vorschau(_p: Partie, ort: number, _mit?: readonly number[]): Angriffsvorschau { return { ort, name: '', urteil: 'scheitert', wir: 0, die: [0, 0], faktoren: [], sammeln: 0, dauer: null, rat: '', geht: 'Hier ist kein Krieg.' }; }

export interface Generalsicht { id: string; name: string; satz: string; plan: string; miene: 'ruhig' | 'froh' | 'schlecht' }
export interface Abschnittsicht {
  nr: Abschnitt; name: string; stufe: Abgabe;
  /** Ein Wort */
  lage: 'hält' | 'greift an' | 'Kampf' | 'weicht' | 'eingekesselt' | 'ruhig';
  /** Verbände. Seine sind geschätzt */
  wir: number; die: number; satz: string;
  vorschlag: { ort: number; name: string; urteil: Urteil; nochTage: number } | null;
}
export interface Willensicht { wert: number; richtung: -1 | 0 | 1; wort: string; /** Beim Gegner leer */ gruende: readonly { text: string; wert: number }[] }
export interface Kriegsleiste {
  monat: number; ziele: readonly { id: string; name: string; offen: boolean }[];
  /** Seiner ist auf Fünfer geschätzt */
  wir: Willensicht; die: Willensicht;
  /** In vollen Verbänden */
  staerke: number; seine: readonly [number, number];
  /** Menschen, auf Hundert gerundet */
  gefallen: number; seineGefallen: number; zivil: number;
  /** Kosten im Monat. `leute` in Menschen */
  kasse: 0 | 1 | 2; kosten: { geld: number; stahl: number; gueter: number; leute: number };
  auftrag: { ort: number; name: string; satz: string } | null;
  general: Generalsicht; abschnitte: readonly [Abschnittsicht, Abschnittsicht, Abschnittsicht]; richtlinien: readonly { id: Richtlinie; name: string; an: boolean }[];
  /** Darf jetzt am Tisch etwas unterschrieben werden? Dann leuchtet der Knopf */
  tischRuft: boolean;
}
/** null, solange kein Schuss fällt */
export function kriegsleiste(_p: Partie): Kriegsleiste | null { return null; }

export type Kriegsbefehl = Extract<import('./logik').Aktion, { art: 'krieg' }>['befehl'];
export interface Kriegsfrage {
  id: Frageart | 'zwischenland' | 'mobil' | 'ultimatum'; kopf: string; text: string; ort: number | null;
  /** Antwort, zu der `ratVon` rät, oder null */
  rat: number | null; ratVon: string;
  wahl: readonly { id: string; name: string; folge: string; befehl: Feldzugbefehl | Kriegsbefehl; plan?: string }[];
  /** Nur Kriegsrat. Die gewählten gehören als `ziele` in den Befehl, ohne sie gilt die Vorgabe */
  ziele?: readonly { id: string; name: string; preis: number; vorgabe: boolean }[];
}
export function kriegsfrage(_p: Partie): Kriegsfrage | null { return null; }
/** Hält diese Frage bei diesem Regler die Uhr an? */
export function haeltAn(_p: Partie, _mitreden: Mitreden): boolean { return false; }
/** 1 normal, 3 gestreckt */
export function kriegstempo(_p: Partie): 1 | 3 { return 1; }

export interface Tischsicht {
  deine: readonly { id: string; name: string; preis: number; geht: boolean }[]; seine: readonly { id: string; name: string; geht: boolean }[];
  /** −1 bis 1, über 0 neigt sie sich zu dir */
  waage: number; gruende: readonly { text: string; wert: number }[];
  /** Was `unterschreiben` jetzt bringt. `ziele` sind Namen, `rat`: Der General würde unterschreiben */
  angebot: { was: 'sieg' | 'teilerfolg' | 'niederlage' | 'waffenstillstand'; ziele: readonly string[]; rat: boolean } | null;
  erSagt: string; unterWaage: string;
}
export function tisch(_p: Partie): Tischsicht | null { return null; }

export interface Bilanzsicht {
  titel: string; satz: string; gefallen: number; seine: number; zivil: number; monate: number; kosten: number; vertrag: readonly string[]; gruende: readonly string[]; general: { id: string; satz: string };
  /** Halter je Monat, für den Rückblick auf der Karte */
  verlauf: readonly (readonly Wer[])[];
  /** Noch nicht weggelegt. `{ art: 'gelesen' }` legt sie weg */
  neu?: boolean;
}
export function bilanz(_p: Partie): Bilanzsicht | null { return null; }

export interface Streitsicht { groll: number; gruende: readonly { text: string; wert: number }[]; kurs: Kurs; stufe: 'ruhe' | 'spannung' | 'mobil' | 'ultimatum'; wir: number; die: readonly [number, number]; kosten: number; satz: string }
export function streit(_p: Partie): Streitsicht | null { return null; }

export interface Kriegsmeldung { schluessel: string; ort: number | null; text: string; schwer: boolean }
/** Neu seit diesem Takt der Partie, neueste zuerst, höchstens vier */
export function funk(_p: Partie, _seit: number): Kriegsmeldung[] { return []; }

/** So bekommt die Oberfläche den Krieg in die Hand, ohne die Partie selbst zu sehen: `spiel.krieg.leiste()`. */
export const kriegssicht = (p: () => Partie) => ({
  bild: (zeigtPlan?: string | null) => kriegsbild(p(), zeigtPlan), ortBei: (feld: number) => ortBei(p(), feld), vorschau: (ort: number, mit?: readonly number[]) => vorschau(p(), ort, mit),
  leiste: () => kriegsleiste(p()), frage: () => kriegsfrage(p()), haeltAn: (mitreden: Mitreden) => haeltAn(p(), mitreden), tempo: () => kriegstempo(p()),
  tisch: () => tisch(p()), bilanz: () => bilanz(p()), streit: () => streit(p()), funk: (seit: number) => funk(p(), seit),
});
export type Kriegssicht = ReturnType<typeof kriegssicht>;
