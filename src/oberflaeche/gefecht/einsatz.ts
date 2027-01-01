import type { Ergebnis, Gefechtsauftrag, Schlacht } from '../../schlachtsicht';

/** Was im Menü und auf den Blättern anders heißt, wenn das Gefecht zählt */
export interface Einsatzworte {
  zurueck: string; /** Bevor es losgeht */ zurueckFolge: string; /** Neben dem Knopf, mit dem es losgeht */ los: string;
  general: string; generalFolge: string; generalSicher: string; abbrechen: string; abbrechenFolge: string; abbrechenSicher: string;
  /** Bericht. {m} und {s} sind Minuten und Sekunden */ akte: string; karte: string; folge(gewonnen: boolean): string; fehler: string;
}
/**
 * Ein Gefecht, an dem etwas hängt, heute nur der Feldzug. Ohne Einsatz ist es das Manöver aus dem Menü.
 * Wer den Einsatz gibt, erfährt Anfang, Stand und Ende und nimmt den Spieler danach wieder auf. Das Gefecht selbst weiß nichts von ihm.
 */
export interface Einsatz {
  readonly auftrag: Gefechtsauftrag; readonly worte: Einsatzworte;
  /** Jetzt geht es los. Sagt er Nein, beginnt es nicht */
  beginne(): Ergebnis;
  /** Wie es gerade steht, alle halbe Minute und immer, wenn die Seite verschwindet */
  melde(k: Schlacht): void;
  /** Es ist vorbei, oder der Spieler geht. Kommt genau einmal */
  schliesse(k: Schlacht): void;
  /** Das Gefecht ist abgeräumt. `hinweis` sagt, was schiefging, sonst leer */
  zurueck(hinweis: string): void;
}
