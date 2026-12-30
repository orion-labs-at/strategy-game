/** Alle Zahlen des Feldzugs. Karte, Aufstellung und Pläne stehen in `feldzugkarte`, Sätze in `feldzugtexte`. Wer eine Zahl ändert, misst neu: `FELDZUG=voll npm test -- feldzugwerte`. */
/** Ein Monat hat so viele Schritte wie in der Partie. Nachschub und Generäle rechnen alle acht, der Verwalter um vier versetzt. */
export const ZEIT = { schritte: 96, tage: 30, denkt: 8 } as const;
export const RICHTLINIENLISTE = ['zivilisten', 'truppen', 'schnell'] as const;
export type Richtlinie = (typeof RICHTLINIENLISTE)[number];
