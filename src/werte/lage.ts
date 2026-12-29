/** Schwellen der fünf Ampeln und Maße der Lageabfragen. Darunter steht „Achtung“ oder „Schlecht“. */
export const AMPEL = {
  geld: { /** So viele Monate reicht die Kasse bei diesem Verlust */ achtung: 6, schlecht: 2, leer: 15 },
  stimmung: { achtung: 52, schlecht: 47 },
  versorgung: { achtung: 4, schlecht: 1.5 },
  arbeit: { achtung: 0.05, schlecht: 0.12, /** Anteil besetzter Stellen */ leute: 0.9 },
  strom: { /** Reserve in Anteilen des Bedarfs */ achtung: 0.08, schlecht: 0.9 },
};
export const AMPELNAMEN = { geld: 'Geld', stimmung: 'Stimmung', versorgung: 'Versorgung', arbeit: 'Arbeit', strom: 'Strom' } as const;
export type Kernwert = keyof typeof AMPELNAMEN;
export type Wertfrage = Kernwert | 'preise';

/** Was gegen eine Ausgabe oder einen Engpass hilft, für Dinge, die in THEMEN nicht vorkommen */
export const HILFT = {
  steuern: 'Mehr Menschen in Arbeit und mehr laufende Betriebe bringen mehr Steuern.',
  verwaltung: 'Sie wächst mit den Einwohnern. Dagegen hilft nur, dass mehr von ihnen Arbeit haben.',
  gebaeude: 'Jedes Gebäude kostet Unterhalt. Reiß ab, was niemand mehr braucht.',
  gesetze: 'Im Parlament eine günstigere Stufe beschließen.',
  raten: 'Das läuft von selbst aus. Der letzte Monat steht in der Zeitleiste.',
  handel: 'Weniger einkaufen und mehr selbst herstellen.',
  strom: 'Ein Kraftwerk bauen und genug Kohle bereithalten.',
  brennstoff: 'Dem Kraftwerk fehlt Kohle: eine Zeche bauen oder Kohle kaufen.',
  nahrung: 'Mehr Höfe, Mühlen und Bäckereien, oder Nahrung im Handel kaufen.',
  kohle: 'Eine Zeche bauen oder Kohle kaufen.',
  wartet: 'Mehr {ware} erzeugen oder kaufen, dann läuft der Betrieb wieder.',
  teuer: 'Aus dem Lager leben, bis der Preis fällt, oder selbst herstellen.',
  billig: 'Mit dem Verkauf warten, bis der Preis steigt.',
  zufriedene: 'Weiter so.',
} as const;

export const LAGE = {
  /** So viele Monate blickt die Zeitleiste voraus */
  zeitleiste: 12,
  /** So viele Zeilen nennt eine Warum-Frage höchstens, und ab dieser Wirkung in Punkten zählt eine Ursache */
  zeilen: 9, stimmungAb: 0.3,
  /** Fäden beim Beenden */
  faeden: { von: 3, bis: 5 },
  /** Ab dieser Abweichung vom üblichen Preis ist er eine Erwähnung wert */
  preisAb: 0.04,
};
