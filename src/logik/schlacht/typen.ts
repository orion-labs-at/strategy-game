import type { Ankunft, Befehlsart, Posten, Seite, Truppenart } from '../../werte/schlacht';

/** `kaempft` nimmt Befehle an, `weicht` geht von selbst zurück, `flieht` läuft zum Kartenrand. Die übrigen sind aus dem Gefecht. */
export type Zustand = 'kaempft' | 'weicht' | 'flieht' | 'geflohen' | 'ergeben' | 'aufgerieben';

export interface Verband {
  nr: number; seite: Seite; art: Truppenart; name: string;
  /** Lage in Feldern, vor dem letzten Schritt (`vor`) und jetzt. Blick als Richtung der Länge 1 */
  x: number; y: number; vor: [number, number]; blick: [number, number];
  /** Beides 0 bis 100. `anfang`: Stärke zu Beginn */
  staerke: number; moral: number; anfang: number;
  zustand: Zustand;
  /** `ziel`: Feld oder -1, `weg`: die Felder dorthin, `seit`: Takt des letzten neuen Befehls */
  befehl: Befehlsart; ziel: number; weg: number[]; seit: number;
  /** Takt, seit dem er steht. -1 in Bewegung */
  steht: number;
  /** Auf wen er schießt, -1 auf niemanden */
  feuert: number;
  /** Letzter Takt mit eigenem Schuss, mit erlittenem Verlust, mit Einschlag in der Nähe */
  schuss: number; getroffen: number; beschossen: number;
  /** So viele Salven hat die Artillerie geschossen. Fehlt vor der ersten */
  salven?: number;
  /** Abgeschnitten vom eigenen Kartenrand oder vom Nachschub */
  kessel: boolean;
  /** Sucht am Gegner gerade einen Platz neben den eigenen Leuten */
  eng?: boolean;
  /** Vom Spieler selbst geführt, auch wenn der General an ist */
  eigen: boolean;
  /** Kam mit dem Zug */
  entsatz?: boolean;
}
/** Was eine Seite von einem Gegner weiß: Lage und Stärke, als sie ihn zuletzt sah */
export interface Sichtung { nr: number; art: Truppenart; x: number; y: number; staerke: number; takt: number }
/** `stelle`: Nummer im Stadtplan. `bekannt`: Der Angreifer hat sie gesehen. */
export interface Barrikade { stelle: number; heil: number; bekannt: boolean }
/** Eine Granate in der Luft oder, bis kurz nach `takt`, ihr Einschlag */
export interface Granate { feld: number; takt: number; von: number; fertig?: boolean }
/** Haus, Barrikade oder Brücke, die gerade gefallen ist. Nur für Bild und Ton */
export interface Einsturz { was: 'haus' | 'barrikade' | 'bruecke'; nr: number; feld: number; takt: number }
/** `hilft`: Nummer des Trupps, dem er gerade zu Hilfe kommt. `gegen`: Gegner, gegen den er sich gerade richtet */
export interface Trupp { verbaende: number[]; etappe: number; seit: number; sturm: boolean; hilft?: number; gegen?: number }
/** `neu`: Er übernimmt gerade und liest beim nächsten Gedanken die Lage neu. */
export interface General { an: boolean; plan: string; trupps: Trupp[]; gewechselt: boolean; neu: boolean }
export type Wendeart = 'abzug' | 'sprengung' | 'entsatz' | 'keinZug';
/**
 * Der Wendepunkt. `frage`: `an` muss antworten. Führt dort ein Mensch, steht das Gefecht so lange.
 * `lauf`: Die Antwort `ja` steht und wirkt. Bei einer Sprengung fliegt die Brücke im Takt `bis` in die Luft.
 */
export interface Wende { art: Wendeart; takt: number; stand: 'frage' | 'lauf' | 'fertig'; an: Seite; seit: number; ja?: boolean; bis?: number }
export type Ende = 'ziel' | 'weicht' | 'zeit' | 'abzug' | 'aufgabe';
export interface Ausgang { sieger: Seite; durch: Ende }
export type Meldungsart =
  | 'genommen' | 'zurueckerobert' | 'aufgerieben' | 'ergeben' | 'geflohen' | 'flieht' | 'weicht' | 'wieder' | 'gesehen' | 'aufBruecke' | 'barrikade'
  | 'schwach' | 'schluss' | 'gewinnt' | 'entsatz' | 'keinZug' | 'kabel' | 'gesprengt' | 'angebot' | 'abzugNein';
/** `an` 2 heißt: an beide. `wer`: Seite, die das Viertel genommen hat */
export interface Meldung { takt: number; an: Seite | 2; was: Meldungsart; verband?: number; viertel?: number; wer?: Seite }
/** Was ein Gefecht in der Stadt hinterlässt. Das nächste kann damit beginnen. */
export interface Stadtstand { haeuser: number[]; schutt: number[]; bruecke: boolean; besitzer: Seite[] }

/** Ein Gefecht als reines JSON. Ändern dürfen es nur `befiehl` und `schritt`. */
export interface Schlacht {
  version: number; stadt: string; startwert: number; zufall: number; takt: number; phase: 'aufstellung' | 'gefecht' | 'ende';
  verbaende: Verband[]; barrikaden: Barrikade[]; granaten: Granate[]; einstuerze: Einsturz[];
  /** Schaden je Haus, 0 bis 100. Straßenfelder mit Schutt. */
  haeuser: number[]; schutt: number[]; bruecke: boolean;
  /** Die Stadt ist abgeschnitten. Dann kommt kein Zug, und niemand wartet darauf */
  ohneZug?: true;
  /** Wie der General heißt, der den Spieler berät. Fehlt er, ist es der aus den Texten */
  general?: string;
  /** Anteil des Angreifers je Viertel, 0 bis 100, und wem es gerade gehört */
  anteil: number[]; besitzer: Seite[];
  gesehen: [Sichtung[], Sichtung[]]; generaele: [General, General]; wende?: Wende;
  /** Tote unter den Bewohnern */
  opfer: number;
  /** Was die Regeln jeder Seite eingebracht haben, in Punkten Stärke */
  buch: [Partial<Record<Posten, number>>, Partial<Record<Posten, number>>];
  meldungen: Meldung[]; ausgang?: Ausgang;
}
/** Womit ein Gefecht beginnt. Was fehlt, kommt aus dem Stadtplan. */
export interface Gefechtsauftrag {
  startwert: number; stadt?: string;
  /** Diese Seite führt ein Mensch, ihr General wartet. Ohne Angabe führen beide Generäle. */
  selbst?: Seite;
  truppen?: readonly [(readonly Ankunft[])?, (readonly Ankunft[])?];
  ohneZug?: true; general?: string;
  /** Namen der Pläne. Ohne Angabe entscheidet der Startwert. */
  plaene?: readonly [string?, string?];
  /** Was das vorige Gefecht in der Stadt hinterlassen hat */
  stand?: Stadtstand;
}

export type Truppenbefehl = { art: Befehlsart; verbaende: readonly number[]; ziel?: number };
export type Befehl =
  | Truppenbefehl
  | { art: 'aufstellen'; verband: number; ziel: number } | { art: 'barrikade'; nr: number; stelle: number } | { art: 'plan'; plan?: string } | { art: 'los' }
  | { art: 'general'; an: boolean } | { art: 'antwort'; ja: boolean } | { art: 'aufgeben' };
export type Ergebnis = { ok: true } | { ok: false; grund: string };
