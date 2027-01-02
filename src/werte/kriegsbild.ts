/** Zahlen zum Bild des Kriegs auf der Landkarte. Regeln stehen hier keine, die Lage kommt fertig aus `feldzugsicht.ts`. Wer hier etwas ändert, sieht es sich in `werkzeug/kriegsprobe.html` an. */

/** So viel darf der Krieg selbst zeichnen, Schatten mitgezählt. Ein Test rechnet es nach. Mit dem Land zusammen sollen es bei 1440 × 900 höchstens 190 Aufrufe und 820.000 Dreiecke sein, bei „einfach“ 110 und 430.000. */
export const KRIEGSANTEIL = { schoen: { aufrufe: 46, dreiecke: 170_000 }, mittel: { aufrufe: 46, dreiecke: 150_000 }, einfach: { aufrufe: 30, dreiecke: 80_000 } } as const;

export const KRIEGSBILD = {
  /** Figuren je Gruppe: so viele je Verband und höchstens so viele zusammen */
  jeVerband: { schoen: 2, mittel: 2, einfach: 1 }, hoechstens: 5,
  /** So viel Abstand halten zwei Figuren mindestens, in Feldern */
  luft: 0.3,
  /** Anteil an Rauch und Feuer */
  wirkung: { schoen: 0.7, mittel: 0.5, einfach: 0.3 },
  /** Sekunden, bis eine neue Linie, ein neuer Pfeil oder eine Figur angekommen ist */
  linie: 1.6, pfeil: 0.35, zug: 2.6,
  /** Abstand in Feldern, ab dem eine Figur nicht mehr gleitet, sondern gleich dort steht */
  sprung: 2.5,
  /** Halbe Breiten in Feldern */
  band: 0.1, pfeilbreite: 0.34,
  /** Abstand der Gräben auf der Linie und ihr Abstand zu ihr */
  graben: 0.98, vor: 0.42,
  /** Höchstens so viele Kämpfe beulen die Linie aus, und so viele Ringe liegen am Boden */
  beulen: 6, ringe: 10,
  /** Bis zu diesem Zustand stehen die Häuser der Orte im Wald: 0 Streit, 1 Krieg, 2 danach. Wer dort wohnt, zieht nicht weg, nur weil der Streit vorbei ist. */
  haeuserBis: 2,
  /** Alltag danach: Abstand der Wagen in Feldern, offen und bei geschlossener Schranke, und wie schnell sie fahren */
  handel: [2.6, 5], fahrt: 0.26,
} as const;

export const KRIEGSSCHILD = {
  /** So weit darf ein Schild höchstens ausweichen, in Bildpunkten. Sonst fällt es weg */
  umkreis: 40,
  /** Bildpunkte je Feld: ab hier mit Balken, ab hier mit Namen aller Orte, ab hier noch jeder Ort als Zeichen */
  voll: 33, namen: 21, zeichen: 11,
  /** Sekunden, die ein Schild wegbleibt, bevor es an einem neuen Platz auftaucht, und bis es ganz zu sehen ist */
  geduld: 0.25, blende: 0.18,
} as const;
