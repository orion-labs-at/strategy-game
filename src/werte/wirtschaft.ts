import type { Ware } from './waren';

/** Was jeder Staat zu Beginn besitzt. Gilt für Spieler und Bots gleich. */
export const START = {
  geld: 260,
  einwohner: 34,
  vorrat: { holz: 45, stein: 32, nahrung: 40, erz: 6, oel: 6, stahl: 4, gueter: 0 } satisfies Record<Ware, number>,
};

export const TRAEGER = {
  /** Felder pro Sekunde */
  tempo: 1.1,
  /** So viel trägt ein Träger auf einmal zur Baustelle. */
  lastBau: 4,
  /** Abstand in Sekunden, in dem ein Lager Träger zu derselben Baustelle losschickt. */
  abstandBau: 1.25,
};

export const BETRIEB = {
  /** Fertige Ware für so viele Arbeitsgänge passt in den Betrieb, dann steht er still. */
  ausgangGaenge: 2,
  /** Rohstoffe für so viele Arbeitsgänge hält ein Werk vor. */
  eingangGaenge: 2,
};

export const VOLK = {
  /** Anteil der Einwohner, der arbeiten kann */
  arbeitsfaehig: 0.62,
  /** Nahrung je Einwohner und Monat */
  nahrung: 0.1,
  /** Güter, die ein Einwohner im Monat kauft, wenn welche da sind */
  gueter: 0.05,
  /** Geld, das der Staat je verkauftem Gut einnimmt */
  gueterPreis: 2.5,
  /** Zuzug im Monat: fester Teil plus Anteil der Einwohner */
  zuzugFest: 0.5,
  zuzugAnteil: 0.035,
  /** Ab diesem Hunger (0 bis 1) zieht niemand mehr zu, stattdessen wandern Leute ab. */
  hungerSchwelle: 0.3,
  abwanderung: 0.03,
  /** Unter diese Zahl fällt kein Staat. */
  mindestens: 8,
  /** So stark bremst voller Hunger die Arbeit. */
  hungerBremse: 0.5,
};

export const HAUSHALT = {
  steuersatz: 0.3,
  /** Steuerkraft je besetzter Stelle und je Einwohner */
  jeArbeiter: 1.3,
  jeEinwohner: 0.2,
  /** Unterhalt je Einwohner und je Gebäude */
  unterhaltEinwohner: 0.05,
  unterhaltGebaeude: 0.25,
};

/**
 * Damit sich niemand festbaut: Unter diesen Grenzen kommt im Monat etwas Holz und Geld dazu.
 * Das reicht nach einer Pleite für den nächsten Holzfäller und gilt für alle Staaten gleich.
 */
export const NOTHILFE = { holzUnter: 6, holz: 1, geldUnter: 12, geld: 1 };

export const ABRISS = {
  /** Anteil der Kosten, der bei einem Abriss zurückkommt */
  erstattung: 0.5,
};
