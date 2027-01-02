/** Abwägung für Bots und für den Berater des Spielers. Beide denken mit derselben Funktion, siehe src/logik/rat.ts. */
export const RAT = {
  /** Unter so vielen Monaten Vorrat wird eine Ware zum Notfall */
  notMonate: 5,
  /** Baumaterial, das immer da sein soll */
  baulager: { holz: 34, stein: 34, stahl: 14 } as Partial<Record<string, number>>,
  /** Was Baustellen eines kleinen Staates im Monat verbrauchen. Wächst mit den Einwohnern. */
  baubedarf: { holz: 1.6, stein: 1.8, stahl: 0.6 } as Partial<Record<string, number>>,
  /** So viel mehr zählt Baumaterial, wenn das Lager fast leer ist */
  knappesMaterial: 1.8,
  /** Ab so wenigen freien Feldern im eigenen Gebiet lohnt sich neues Land, unter dem zweiten Wert eilt es. */
  landKnapp: 70, landFastVoll: 35,
  /** Mit so viel Geld in der Kasse rechnet der Rat mit doppelt so viel Baumaterial */
  vielGeld: 800,
  /** Ein Vorhaben, das fast so gut ist wie das beste, wird vorgezogen, wenn es bezahlbar ist. */
  fastSoGut: 0.55,
  /** So viel Geld soll übrig bleiben, bevor der Berater auch Nebensachen vorschlägt */
  polster: 120,
  /** Was weniger als so viel Gewinn je 100 Geld im Monat bringt, wird gar nicht erst vorgeschlagen. */
  mindestens: 0.5,
  /** So viele Vorhaben startet ein Bot höchstens in einem Monat */
  jeMonat: 2,
  /** Monate Verbrauch, die Handelsregeln auf Lager halten */
  lagerMonate: 4,
  /** Gewicht der Gesetze, die zum Charakter eines Staates passen, und Zustimmung, ab der er sich daran wagt */
  gesinnung: 5, gesinnungAb: 53,
  /** So viel Geld je Einwohner soll im Monat übrig bleiben. Darunter werden Gesetze gespart und Steuern erhöht. */
  polsterJeKopf: 0.12,
  /** Alle so viele Monate sucht ein Bot nach Vertragspartnern */
  vertragAlle: 5,
};
/** Wie ein Bot die Folgen einer Antwort gegeneinander abwägt: Geld zählt bei leerer Kasse mehr, die Stimmung bei wenig Zustimmung. */
export const ANTWORTWERT = { kasseLeerUnter: 20, geldKnapp: 1.6, geldSonst: 0.7, unmutUnter: 48, laune: 5, launeSonst: 2.4, aufDauer: 0.7, ansehen: 0.9, tempo: 9, beziehung: 0.5, suchende: 0.2 };
/** Neutraler Charakter für den Berater des Spielers */
export const NEUTRAL = { strasse: 1, bahn: 1, hafen: 1, schule: 1, kraftwerk: 1, reserve: 2, schmerz: 2, gesetze: {} };

/** Wer etwas als Erster auf der Welt schafft, erntet Ansehen. */
export const REKORDE = {
  bahn: { text: 'baut die erste Bahnstrecke der Welt', ansehen: 5 },
  hafen: { text: 'eröffnet den ersten Hochseehafen der Welt', ansehen: 5 },
  wasser: { text: 'nimmt das erste große Wasserkraftwerk der Welt in Betrieb', ansehen: 6 },
  stufe3: { text: 'führt als Erster eine Region ins Industriezeitalter', ansehen: 6 },
  stufe4: { text: 'hat die erste Wohlstandsregion der Welt', ansehen: 10 },
  stufe5: { text: 'erreicht als Erster die Spitzentechnik', ansehen: 16 },
} as const;
export type Rekord = keyof typeof REKORDE;
