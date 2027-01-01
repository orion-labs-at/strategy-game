/** Schwellen der fünf Ampeln und Maße der Lageabfragen. Darunter steht „Achtung“ oder „Schlecht“. */
export const AMPEL = {
  geld: { /** So viele Monate reicht die Kasse bei diesem Verlust */ achtung: 6, schlecht: 2, leer: 15 },
  stimmung: { achtung: 52, schlecht: 47 },
  /** So viele Monate nach dem laufenden reicht der Vorrat noch: bis dahin wird es eng, bis dahin brennt es. Gilt für Ampel, Beraterin und Warnungen. */
  versorgung: { achtung: 4, schlecht: 1, /** Weniger Nahrung im Lager als für diesen Teil eines Monats: Eine einzige verspätete Fuhre reicht dann für Hunger. */ polster: 0.45 },
  arbeit: { achtung: 0.05, schlecht: 0.12, /** Anteil besetzter Stellen */ leute: 0.9 },
  strom: { /** Reserve in Anteilen des Bedarfs */ achtung: 0.08, schlecht: 0.9 },
};
/** Weiter schaut keine Vorausrechnung. Was so lange reicht, reicht „lange“. */
export const WEIT = 24;
/** Ab Juli zählt die Kohle für den nächsten Winter mit, für Ampel, Beraterin und Warnung zugleich. Eine neue Zeche braucht etwas Vorlauf. */
export const WINTER_ZAEHLT_AB = 6;
export const AMPELNAMEN = { geld: 'Geld', stimmung: 'Stimmung', versorgung: 'Versorgung', arbeit: 'Arbeit', strom: 'Strom' } as const;
export type Kernwert = keyof typeof AMPELNAMEN;
export type Wertfrage = Kernwert | 'preise';

/** So heißt der Grund in der Stimmung und bei der Beraterin. */
export const STROMAUSFALL = 'Der Strom fällt aus';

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
  verkauf: 'Im Handel weniger davon verkaufen.',
  wartet: 'Mehr {ware} erzeugen oder kaufen, dann läuft der Betrieb wieder.',
  teuer: 'Aus dem Lager leben, bis der Preis fällt, oder selbst herstellen.',
  billig: 'Mit dem Verkauf warten, bis der Preis steigt.',
  zufriedene: 'Weiter so.',
  geduld: 'Die Stimmung folgt den Gründen erst nach und nach. Das kommt von selbst.',
  personal: 'Dem Kraftwerk {wo} fehlen Leute. Dort helfen neue Wohnhäuser, auch wenn die Läden noch leer sind.',
  imBau: 'Das nächste Kraftwerk ist schon im Bau. Bis dahin arbeiten Gruben und Werke langsamer.',
} as const;

export const LAGE = {
  /** So viele Monate blickt die Zeitleiste voraus */
  zeitleiste: 12,
  /** So viele Zeilen nennt eine Warum-Frage höchstens, und ab dieser Wirkung in Punkten zählt eine Ursache */
  zeilen: 9, stimmungAb: 0.3, /** So viele Gründe aus „Alles Übrige“ stehen einzeln darin. */ uebrige: 4,
  /** Wahlabend: höchstens so viele Wendepunkte, mindestens so viele Monate auseinander, und so viele Punkte muss sich danach etwas bewegt haben */
  wendepunkte: 4, wendeAbstand: 3, wendeAb: 1,
  /** Fäden beim Beenden */
  faeden: { von: 3, bis: 5 },
  /** Ab dieser Abweichung vom üblichen Preis ist er eine Erwähnung wert */
  preisAb: 0.04,
};

/**
 * Ab wann ein Messwert der Lage voll zählt, siehe logik/lagewerte.ts. Eine Zahl: So viel davon ist 1.
 * `von` und `bis`: Dazwischen steigt er von 0 auf 1.
 */
export const LAGESKALA = {
  zechen: 5, gruben: 6, werke: 6, schlote: 9, hoefe: 14, /** Einwohner je Hof, die noch gut versorgt sind */ einwohnerJeHof: 45,
  /** Anteil der Menschen ohne Wohnung */ wohnungsnot: 0.25, truemmer: 40, arbeitslos: { von: 0.1, bis: 0.1 + 1 / 3 },
  /** So viele Monate Vorrat gelten als sicher */ nahrungMonate: 2.5, kohleMonate: 4, /** In `land`: Was für den Winter fehlt, in Monaten Heizen */ winterMonate: 1.5,
  /** Preis über dem üblichen, dazu die Verbrauchsteuer über der üblichen */ brotpreis: 0.5, verbrauchsteuer: 20, strom: 0.25,
  kasseVoll: { von: 200, bis: 700 }, kasseLeer: 100, /** Schritte einer Steuer über dem Üblichen */ steuerschritte: 4,
  /** Punkte Zustimmung */ aerger: { von: 54, bis: 38 }, aergerImLand: { von: 52, bis: 38 }, zuversicht: { von: 46, bis: 60 },
  handel: 25, einwohner: 160, aufbau: 2,
  /** Wetter: Unter `trocken` wird der Sommer dürr, über `nass` verregnet, und so oft wird ein Winter streng. */ wetter: { trocken: 0.38, nass: 0.68, frost: 0.45 },
};
