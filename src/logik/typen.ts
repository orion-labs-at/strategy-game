import type { GebaeudeTyp } from '../werte/gebaeude';
import type { Mengen, Ware } from '../werte/waren';

/**
 * Der ganze Spielstand ist reines JSON: keine Klassen, keine Funktionen, keine Verweise.
 * So lässt er sich speichern, vergleichen und wiederholen.
 */
export interface Partie {
  version: number;
  /** Startwert, mit dem die Partie begonnen hat */
  startwert: number;
  /** Laufender Zustand des Zufallsgenerators */
  zufall: number;
  /** Zahl der gerechneten Schritte. Daraus ergibt sich die Spielzeit. */
  takt: number;
  /** Letzte vergebene Nummer für Gebäude, Träger und Meldungen */
  nummer: number;
  /** Steigt bei jeder Änderung an Wegen, Gebäuden oder Gebiet. */
  kartenstand: number;
  gelaende: number[];
  rohstoff: number[];
  /** Besitzer je Feld, -1 = niemand */
  besitz: number[];
  /** Gebäudenummer je Feld, 0 = frei */
  bebaut: number[];
  /** 1 = hier verläuft ein Weg */
  weg: number[];
  staaten: Staat[];
  gebaeude: Record<number, Gebaeude>;
  traeger: Record<number, Traeger>;
  meldungen: Meldung[];
}

export interface Staat {
  nr: number;
  /** Ruhende Staaten stehen auf der Karte, handeln und wirtschaften aber noch nicht. */
  ruht: boolean;
  sitz: number;
  geld: number;
  vorrat: Record<Ware, number>;
  einwohner: number;
  /** 0 = alle satt, 1 = Hungersnot */
  hunger: number;
  /** Zu- und Abgänge im laufenden Monat */
  buch: Buch;
  /** Abgeschlossener letzter Monat, für die Anzeige */
  vormonat: Buch;
}

export interface Buch {
  zu: Record<Ware, number>;
  ab: Record<Ware, number>;
  steuern: number;
  verkauf: number;
  unterhalt: number;
}

export interface Gebaeude {
  nr: number;
  staat: number;
  typ: GebaeudeTyp;
  feld: number;
  /** Vorhanden, solange gebaut wird. */
  bau: Baustelle | null;
  /** Weg vom Gebäude zum nächsten Lager, beide Enden eingeschlossen */
  pfad: number[];
  /** Ertrag des Standorts, 1 = 100 % */
  ertrag: number;
  /** Arbeitszeit am laufenden Arbeitsgang in Sekunden */
  arbeit: number;
  /** Rohstoffe für den laufenden Arbeitsgang sind verbraucht. */
  imGang: boolean;
  eingang: Mengen;
  ausgang: Mengen;
  /** Nummer des eigenen Trägers, wenn er unterwegs ist, sonst 0 */
  traeger: number;
}

export interface Baustelle {
  /** Bezahlt, liegt aber noch im Lager */
  offen: Ladung[];
  /** Schon angekommen */
  geliefert: number;
  gesamt: number;
  /** Sekunden bis zum nächsten Träger */
  warten: number;
  /** Geleistete Bauzeit in Sekunden */
  zeit: number;
}

export interface Ladung {
  ware: Ware;
  menge: number;
}

export interface Traeger {
  nr: number;
  staat: number;
  /** bau: bringt Material. betrieb: pendelt für einen Betrieb. rueckgabe: bringt Ware zurück ins Lager. */
  zweck: 'bau' | 'betrieb' | 'rueckgabe';
  /** Gebäude, für das er arbeitet */
  heim: number;
  /** Lager, von dem er kommt oder zu dem er geht */
  lager: number;
  zumLager: boolean;
  /** Felder in Gehrichtung */
  pfad: number[];
  /** Strecke auf dem Pfad in Feldern, 0 bis pfad.length - 1 */
  pos: number;
  last: Ladung[];
}

export interface Meldung {
  nr: number;
  monat: number;
  text: string;
  art: 'info' | 'gut' | 'warnung';
  staat: number;
  /** -1 = kein Ort */
  feld: number;
}

/** Alles, was ein Staat tun kann. Spieler und Bots nutzen genau diese Aktionen. */
export type Aktion =
  | { art: 'bauen'; typ: GebaeudeTyp; feld: number }
  | { art: 'abreissen'; gebaeude: number };

export type Ergebnis = { ok: true } | { ok: false; grund: string };
