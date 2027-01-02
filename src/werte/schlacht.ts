/*
 * Stadtschlacht: alle Zahlen und die Form der Daten. Regeln stehen in `logik/schlacht/`, Städte in `schlachtstadt.ts`, Texte in `schlachttexte.ts`.
 * Grundwerte, Viertelwerte und Moral kommen aus docs/REGELN.md 4 und 5 und docs/MILITAER.md 6 und 7. Alles andere ist gemessen, siehe docs/REGELN.md, „Stadtschlacht“.
 */
import { SCHRITT_SEKUNDEN } from './zeit';

/** 0 greift an, 1 verteidigt */
export type Seite = 0 | 1;
export type Truppenart = 'infanterie' | 'panzer' | 'artillerie';
export type Befehlsart = 'vorruecken' | 'halten' | 'umgehen' | 'unterstuetzen' | 'zurueck';
/** Feld im Stadtplan: Spalte und Zeile */
export type Punkt = readonly [number, number];

/* ---------- Form einer Stadt ---------- */

export interface Viertel {
  id: string; name: string;
  /** Wert für den, der es hält, aus MILITAER.md 6 */
  wert: number;
  /** Panzer haben hier volle Kraft */
  offen?: boolean;
  /** Wie dicht hier gewohnt wird, nur für die Zahl der Opfer */
  dichte: number;
  /** Rechtecke [x0, y0, x1, y1]. Spätere gehen vor. */
  flaechen: readonly (readonly [number, number, number, number])[];
}
/** Ein Verband zu Beginn. Im Stadtplan steht er auf seinem Platz. Wer ohne Platz kommt, nimmt den nächsten freien für seine Waffe. */
export interface Truppe { art: Truppenart; name: string; x: number; y: number; staerke?: number; moral?: number }
export type Ankunft = Omit<Truppe, 'x' | 'y'> & Partial<Pick<Truppe, 'x' | 'y'>>;
/** Eine markierte Straßenstelle, an der eine Barrikade stehen darf. Sie reicht über die ganze Straße. */
export interface Stelle { name: string; felder: readonly Punkt[] }
export interface Seitenplan {
  /** Viertel, in denen aufgestellt wird, und Viertel, die ihr zu Beginn gehören */
  zone: readonly string[]; haelt: readonly string[];
  /** Kartenrand, zu dem geflohen wird, und das Viertel, über das Nachschub kommt */
  rand: 'nord' | 'sued'; nachschub: string;
  truppen: readonly Truppe[]; barrikaden: number;
  /** Wohin die Artillerie nachzieht, wenn sie von hinten nichts mehr trifft */
  geschuetz?: readonly string[];
}
/** Ein Trupp im Plan des Generals. Er geht seine Etappen der Reihe nach ab. */
export interface Truppplan {
  etappen: readonly string[]; infanterie: number; panzer?: number;
  /** Hält jede Etappe, bis der Druck zu groß wird, statt sie zu nehmen */
  halten?: boolean;
  /** Geht dorthin, wo es am meisten drückt */
  reserve?: boolean;
  /** Bleibt bis zur Hälfte am Posten */
  wache?: boolean;
  /** Führt über die Brücke */
  bruecke?: boolean;
}
export interface Schlachtplan {
  seite: Seite; name: string;
  /** Diesen Plan schlägt der General vor, wenn der Spieler diese Seite führt. Sonst entscheidet der Startwert. */
  vorschlag?: boolean;
  /** Drei Schritte für die Lagebesprechung: Überschrift und Satz. {uhu} ist die Artillerie, {panzer} der Panzer. `ohneRohre` gilt für eine Seite ohne Artillerie */
  schritte: readonly (readonly [string, string])[]; ohneRohre?: readonly (readonly [string, string])[];
  trupps: readonly Truppplan[];
  /** Nummern der Stellen, an denen Barrikaden stehen */
  barrikaden?: readonly number[];
}
/** Lagebesprechung für eine Seite. `kurz` steht auf dem Knopf, mit dem man die Seite wählt. `ohneZug` steht statt `text` da, wenn die Stadt abgeschnitten ist */
export interface Besprechung { titel: string; text: string; ohneZug?: string; merke: string; kurz: string }
export interface Stadtplan {
  name: string; zeilen: readonly string[]; viertel: readonly Viertel[]; orte: Readonly<Record<string, Punkt>>; stellen: readonly Stelle[];
  /** Orte auf den Wegen der Angriffspläne in Worten: wohin es geht, worauf geschossen wird und wohin es für den geht, der schon über die Brücke ist */
  wohin: Readonly<Record<string, readonly [string, string, string?]>>;
  /** Viertel, das der Angreifer nehmen muss. Sein Name ist weiblich, denn die Sätze sagen „die“ und „sie“. Dazu der Ort in seiner Mitte und wie es dort heißt: „am Dom“ */
  ziel: string; kern: string; amKern: string;
  funkturm: string;
  /** Die Brücke: das Ufer, von dem der Angreifer kommt, und der Kopf drüben. Führt auch ein Landweg hinüber, sagt `jenseits`, welche Viertel drüben liegen. Sonst zählt, welches Ufer näher ist. `sonst`: wo es langgeht, wenn sie weg ist */
  bruecke?: { ufer: string; kopf: string; sonst: string; jenseits?: readonly string[] };
  /** Wo der Zug mit Verstärkung hält und wer damit kommt */
  gleis: { viertel: string; ort: string; truppe: string };
  seiten: readonly [Seitenplan, Seitenplan]; besprechung: readonly [Besprechung, Besprechung]; plaene: Readonly<Record<string, Schlachtplan>>;
}

/* ---------- Zahlen ---------- */

export const SCHLACHT = {
  /** Fester Schritt wie im ganzen Spiel */
  schritt: SCHRITT_SEKUNDEN,
  /** Ein Gefecht zählt als ein Monat und dauert höchstens acht Minuten. */
  dauer: 480,
  /** Sicht in Feldern: frei, auf jemanden in Deckung, und wie viele Sekunden ein Schuss die Deckung verrät */
  sicht: 11, sichtDeckung: 4, verraten: 3,
  /** So viele Sekunden bleibt eine Stellung blass stehen, nachdem sie zuletzt gesehen wurde */
  erinnerung: 60,
  /** So viele Sekunden lang meldet niemand noch einmal Gegner im selben Viertel */
  erinnert: 90,
  /** So viele Felder Umweg ist der eigene Boden wert, wenn sich jemand zurückzieht */
  rueckzug: 20,
  /** Wer so dicht hinter eigenen Leuten hergeht, wird langsamer, damit niemand durch den anderen läuft */
  kolonne: 1.2, /** Wer so nah an einem sichtbaren Gegner ankommt und ihn nicht im Blick hat, geht noch bis zu einem Platz mit Sicht auf ihn */ anschluss: 5,
  /** So viele Sekunden bleiben Einschläge und Einstürze für das Bild in der Liste */
  spuren: 4,
  /** Sekunden zwischen zwei Salven eines Verbands, nur für Bild und Ton. Gerechnet wird in jedem Schritt. */
  salve: { infanterie: 1.5, panzer: 4, artillerie: 5 },
};
/** Angriff und Abwehr aus REGELN.md 4. Tempo in Feldern je Sekunde, Reichweite in Feldern, Leute je Punkt Stärke. */
export const TRUPPEN: Readonly<Record<Truppenart, { angriff: number; abwehr: number; tempo: number; weit: number; leute: number }>> = {
  infanterie: { angriff: 4, abwehr: 6, tempo: 0.6, weit: 6, leute: 6 },
  panzer: { angriff: 9, abwehr: 5, tempo: 0.85, weit: 7, leute: 2 },
  artillerie: { angriff: 7, abwehr: 2, tempo: 0.45, weit: 3, leute: 2 },
};
/**
 * Kosten eines Feldes je Zeichen im Plan, 0 heißt gesperrt. Panzer und Geschütze (`rad`) kommen weder durch Häuser noch durch Schutt.
 * `haus`: wie viel ein Treffer anrichtet, 1 beim Wohnhaus. `block`: größte Ausdehnung eines einzelnen Hauses in Feldern.
 */
export const BODEN: Readonly<Record<string, { fuss: number; rad: number; haus?: number; block?: Punkt }>> = {
  '.': { fuss: 1, rad: 1 }, ':': { fuss: 1.2, rad: 1.4 }, '+': { fuss: 1.2, rad: 1.5 }, '=': { fuss: 1, rad: 1 }, '~': { fuss: 0, rad: 0 },
  h: { fuss: 3, rad: 0, haus: 1, block: [2, 1] }, a: { fuss: 3, rad: 0, haus: 1, block: [2, 1] },
  b: { fuss: 2.5, rad: 0, haus: 0.4, block: [3, 3] }, f: { fuss: 2.5, rad: 0, haus: 0.4, block: [3, 3] },
  k: { fuss: 0, rad: 0, haus: 0.15, block: [8, 4] }, t: { fuss: 0, rad: 0 }, r: { fuss: 0, rad: 0 },
};
/** Ab welchem Schaden ein Haus beschädigt und eine Ruine ist. Dom, Kirchen und Palast fallen nie. */
export const SCHADEN = { beschaedigt: 50, ruine: 100, wahrzeichen: 90, schuttpreis: 2, /** So nah an der Brücke liegt nie Schutt */ bruecke: 4, /** Opfer je Feld eines zerstörten Hauses, mal Dichte des Viertels */ bewohner: 3 };
export const KAMPF = {
  /** Verlust je Sekunde bei gleicher Kraft und voller Stärke, in Prozent des Verbands. `streuung` ist der einzige Zufall beim Schießen. */
  feuer: 0.6, streuung: 0.2,
  /** Bis `nah` volle Wirkung, danach fällt sie bis zur Reichweite auf `fernanteil` */
  nah: 3, fernanteil: 0.5, imLauf: 0.6, bruecke: 0.7, panzerInStadt: 0.5,
  /** Sekunden, bis eine Stellung zählt, und was Deckung bringt: im fremden Viertel, Schutt und Barrikade zusätzlich */
  stellungNach: 3, fremd: 0.15, schutt: 0.1, barrikade: 0.2,
  aufgerieben: 5, gedraenge: 1.25, /** Umkreis, in dem ein Verband niemanden vorbeilässt */ sperre: 3,
};
export const ARTILLERIE = {
  weit: 22, nah: 5, pause: 5, granaten: 3, flug: 1.5, bereit: 6, /** Streuung in Feldern, mit und ohne Beobachter */ streu: 1.6, blind: 3,
  wirkung: 0.9, gebaeude: 22, /** Senkt den Wert der Stellung, solange der Beschuss dauert */ druck: 0.5, druckDauer: 7, moral: 0.4,
  /** Näher als so viele Felder an eigene Leute wird nicht geschossen */ schutz: 3.5,
};
export const MORAL = {
  start: 50, /** Verteidiger auf eigenem Boden */ boden: 30, jePunkt: 0.5, viertel: 4, nachbar: 4, funkturm: 3, kessel: 0.2, ruhe: 0.4, ruheNach: 8, ruheBis: 50,
  weicht: 30, flieht: 20, wieder: 42, fluchtverlust: 0.2, /** Darunter gilt ein Verband als angeschlagen */ matt: 40,
};
export const VIERTELKAMPF = { tempo: 1.6, hoechstens: 3, wechsel: 60, /** Unter diesem Anteil seiner Infanterie weicht eine Seite */ weicht: 0.33, /** Ab hier warnt der Funk davor */ warnt: 0.5, /** Sekunden vor Schluss, in denen er sagt, worauf es ankommt */ schluss: 60, /** So viel Prozent eines Viertels muss jemand gewonnen haben, bevor die Anwohner es melden */ gewinnt: 15 };
/** `raeumen`: Sekunden, die Infanterie daneben braucht. `treffer`: was eine Granate wegnimmt, von 100 */
export const BARRIKADE = { kosten: 5, raeumen: 10, treffer: 50 };
export const WENDE = {
  /** Anteile der Gesamtdauer, in denen ein Wendepunkt entstehen kann */
  frueh: 0.3, ab: 0.6, halb: 0.6, bis: 0.75,
  /** Unter dieser mittleren Moral der Verteidiger kommt der freie Abzug ins Gespräch, wenn das Gleis oder so viel Prozent des Zielviertels verloren sind */
  moral: 48, fuss: 10, staerke: 80, keinZug: 5,
  /** Sekunden, nach denen ein General antwortet, und Vorwarnung vor der Sprengung */
  bedenkzeit: 3, vorlauf: 9, sprengverlust: 25, nachkommen: 1,
};
/** Der Plan für den, der selbst führt: So lange schießt die Artillerie vor jedem Schritt, und so nah an einem Ort sind die Leute angekommen. */
export const NACHPLAN = {
  feuer: 40, da: 8, /** Wer so matt ist, geht nicht mit */ moral: 30, /** Sekunden ohne Treffer, bevor es weitergeht */ ruhe: 6, /** Nach so vielen Sekunden geht es weiter, auch wenn noch jemand schießt */ lange: 80,
  /** So weit um den nächsten Ort zählen bekannte Gegner als Ziel */ umfeld: 13,
};
/** Schwellen des Generals. Er stürmt, wenn seine Kraft vor Ort die des Gegners mal `mut` übersteigt. */
export const GENERAL = {
  pause: 2, /** So weit um ein Ziel zählen die bekannten Gegner mit */ nachbarn: 6, /** So viel hält ein Gegner noch aus, auf den gerade Granaten fallen */ unterFeuer: 0.75, /** Ab so viel Übermacht gelingt ein Sturm meist, und darunter wird er eng */ gut: 1.9, eng: 1.4, /** Anteil des Trupps, der am Ort sein muss, bevor es weitergeht */ beisammen: 0.6, mit: 0.6, mut: 1.6, /** So viel wagt der Angreifer am Ende mehr */ eile: 1.3, mutAbwehr: 2, umkreis: 9, druck: 1.4, matt: 46, mattWehr: 36, erholt: 50, letzte: 70, stoss: 3, /** Ab so vielen Gegnern an einem Posten kommen die anderen zu Hilfe */ ballung: 3,
  /** Ab so viel Prozent des Zielviertels beim Gegner kommen alle zurück */ rettung: 25, /** Sekunden unter Granaten, nach denen einer das Haus wechselt */ duldet: 30,
  /** So viele Sekunden bleibt er mindestens bei einer Entscheidung */ treue: 45, /** So weit vom Posten wird im Sturm noch verfolgt, in Feldern */ verfolgt: 6, /** Sekunden, die er mindestens bei einem Sturm und die Geschütze bei einem Ziel bleiben */ beharrt: 20, /** Sekunden, in denen er einen laufenden Marsch nicht umlenkt */ bleibt: 6,
  /** Ab diesem Anteil der Gesamtdauer geht der Angreifer geradewegs auf das Ziel los */ eilig: 0.6, geduld: 75, vorbereitung: 22, /** Nach langem Warten genügt dieser Anteil von `mut`, und unter `abbruch` bricht er ab */ ungeduld: 0.65, abbruch: 0.6, /** So viel länger als der gerade Weg darf der eines Panzers sein */ umweg: 2.5, stau: 110,
};
export type Posten = 'stellung' | 'barrikade' | 'artillerie' | 'ueberzahl' | 'bruecke' | 'entsatz' | 'moral' | 'gefangene';
/**
 * So viel bringt ein Posten Angreifer und Verteidiger in einem durchschnittlichen Gefecht, in Punkten Stärke. Gemessen, General gegen General.
 * Den Ausschlag gibt, was davon am weitesten abweicht.
 */
export const UEBLICH: Readonly<Record<Posten, readonly [number, number]>> = {
  stellung: [3, 57], barrikade: [0, 0], artillerie: [134, 0], ueberzahl: [43, 44], bruecke: [0, 10], entsatz: [0, 11], moral: [2, 15], gefangene: [16, 0],
};
/** Gewicht der Gründe, die nicht im Buch stehen, in denselben Punkten. War am Ende niemand im Zielviertel, wiegt die Zeit `nieDort`-mal so viel. */
export const ANLASS = { zeit: 40, nieDort: 3, gesprengt: 45, keinZug: 35, /** Kam er bis zu diesem Anteil der Dauer ins Zielviertel, war es nicht zu spät */ frueh: 0.75, /** Ab so vielen Sekunden Feuer hat die Artillerie viel geschossen */ feuer: 80 };
