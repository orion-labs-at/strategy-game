import type { WESTDEUTSCHLAND_1950 } from './szenarien';

/* Was man nebenbei findet: Tafeln an den Rathäusern, Zettel am Regierungssitz und Sätze der Staatssekretärin. Reine Verzierung, alle Ämter sind erfunden. */

/** Eine Tafel je Stadt. Sie steht in der Auskunft zum Rathaus. */
export const TAFELN = {
  Hamburg: 'Schifffahrtsamt, Abteilung Schlagloch. Zuständig ab 40 Zentimeter Tiefe und drei Enten.',
  Bremen: 'Hier steht ein halbes Klavier. Bitte nur die hohen Lieder.',
  Hannover: 'Hier geht jemand ans Telefon. Niemand weiß, warum.',
  Essen: 'Messstelle für Lärm, Unterausschuss Posaune. Das zweite Messgerät hat gekündigt.',
  Köln: 'Ein Bauzaun, eingeweiht von drei Ministern. Dahinter ist nichts.',
  Bonn: 'Ausstellungsraum Schnauf. Zu sehen ist ein Lenkrad. Bitte nicht hupen.',
  Frankfurt: 'Statistisches Amt, Abteilung Runde Zahlen. Macht aus 49,6 ungefähr die Hälfte. Bei Wahlen darf es nicht mitzählen.',
  Stuttgart: 'Zwei Herren stehen vor einer offenen Tür. Jeder lässt dem anderen den Vortritt, seit 1948.',
  Nürnberg: 'Vermessungsamt für Gemüse. Gegründet nach dem Vorfall mit den 61 Zentimetern.',
  München: 'Staatliche Stelle für Zuversicht. Geöffnet, sobald es besser wird.',
} as const satisfies Record<keyof typeof WESTDEUTSCHLAND_1950.staedte, string>;

/** Zettel am Regierungssitz, einer je Halbjahr und in dieser Reihenfolge. Danach bleibt das Brett leer. */
export const BEKANNTMACHUNGEN: readonly { text: string; /** Nur wenn in der Hauptstadt keine Trümmer mehr liegen */ geraeumt?: true }[] = [
  { text: 'Das Schlagloch gilt als Gewässer. Angeln nur mit Schein.' },
  // Zweites Halbjahr 1950: Bis zum März ist es noch ein ganzer Winter.
  { text: 'Zur Kohleersparnis bleibt das Heizungsamt bis März geschlossen.' },
  { text: 'Parkbank frisch gestrichen. Zur Prüfung nahm der Amtsleiter Platz. Er ist noch dort.' },
  { text: 'Betreten der Trümmer verboten. Die Trümmer sind weg. Das Verbot bleibt.', geraeumt: true },
];

/** Was der Staatssekretärin in der Pause herausrutscht: zum Amtsantritt, irgendwann dazwischen und vor der ersten Wahl. Jeder Satz kommt einmal je Partie. */
export const SPRUECHE = {
  antritt: 'Die Akten sind da. Der Schreibtisch auch. Jetzt fehlt nur noch jemand, der schuld ist.',
  dazwischen: [
    'Alle warten auf dich. Also wie immer.',
    'Ich habe keine Meinung. Ich habe eine Tabelle.',
    'Ein Ausschuss löst kein Problem. Er gibt ihm nur ein Büro.',
  ],
  wahlkampf: 'Wer vor der Wahl die Steuern senkt, will gewählt werden. Wer sie danach erhöht, ist es.',
} as const;
