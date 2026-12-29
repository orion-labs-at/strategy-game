import type { Ware } from './waren';

/** Die Beraterin in `land`. Sie schlägt nur vor, entscheiden muss der Spieler. */
export const BERATERIN = { name: 'Elsbeth Wiegand', amt: 'Staatssekretärin für Wiederaufbau' } as const;

/**
 * Wie die Beraterin in `land` abwägt. Jeder Vorschlag bekommt Punkte für seinen Nutzen, geteilt durch die Wurzel seines Aufwands.
 * `punkt` ist der Nutzen, den ein Prozentpunkt Zustimmung im ganzen Land wert ist.
 */
export const LANDRAT = {
  punkt: 5,
  /** Jeder Vorschlag kostet auch Aufmerksamkeit. Unter so viel Geld zählt der Preis voll. */
  muehe: 14, knappUnter: 130,
  /** So viele Vorschläge liegen höchstens auf dem Tisch. */
  hoechstens: 3,
  /** Darunter schweigt sie. */
  mindestens: 0.28,
  /** Baumaterial im Lager: darunter eilt es, darunter wird es knapp */
  bauEilt: 10, bauKnapp: 26,
  /** Was die Baustellen im Monat brauchen */
  baubedarf: { holz: 13, stein: 8, stahl: 1 } as Partial<Record<Ware, number>>,
  /** Monate Vorrat an Nahrung: darunter Not, darunter Sorge */
  brotNot: 3, brotSorge: 7,
  /** So viel mehr als gegessen wird, soll gebacken werden */
  brotPuffer: 1.05,
  /** Volle Kasse: Ab so viel Geld denkt sie an Gesetze und niedrigere Steuern. Leere Kasse: darunter an höhere. */
  reich: 170, arm: 25,
  /** So viel soll im Monat zum Bauen bleiben, nachdem ein Gesetz bezahlt oder eine Steuer gesenkt ist. */
  baugeld: 40,
  /** Anteil, mit dem ein Haus auch dann zählt, wenn die Wohnungsnot kaum noch schlimmer werden kann */
  trotzdem: 0.6,
  /** Besuche lohnen sich erst kurz vor der Wahl, denn die Freude verfliegt. */
  besuchAb: 3,
} as const;
