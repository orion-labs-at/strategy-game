/** Die Gegenkandidatur vor jeder Wahl. Alle Zeiten sind Monate bis zur Wahl. */
export const GEGNER = {
  /** 0 = aus, 0.6 = zurückhaltend, 1 = normal, 1.4 = kämpferisch. Vervielfacht jede Wirkung. Eine Oberfläche dafür kommt mit den Spieleinstellungen (Kapitel 49). */
  staerke: 1,
  geruecht: 15, antritt: 12, duell: 2,
  /** Später tritt niemand mehr an. Ein alter Spielstand mit sieben Monaten bis zur Wahl bekommt am nächsten Monatswechsel gerade noch einen Gegner. */
  spaetestens: 6,
  /** In diesen Monaten vor der Wahl wird geredet. */
  reden: [5, 4, 3, 1],
  /** Höchstens so viele Vorwürfe, festgelegt beim Antritt */
  vorwuerfe: 3,
  /** So viele Landespunkte kommen je Vorwurf und Redemonat dazu, das erste Mal bei `reden[0]`. */
  jeMonat: 0.3,
  /** Die eigene Gruppe trifft es so viel stärker. */
  eigene: 2,
  /** Zugegebene Vorwürfe wirken noch so stark. */
  zugegeben: 0.5,
  /** Eine Sorge wird zum Vorwurf, wenn sie die Gruppe so viele Punkte kostet und die Zahl mindestens so groß ist. */
  sorgeAb: 1.5, zahlAb: 3,
  /** Ab der zweiten Amtszeit: Findet die Figur nichts, sucht sie im ganzen Land. So stark zählt eine Sorge dann, und so oft verliert jemand gegen dich, bevor die Partei jemand anderen schickt. */
  imLand: 0.7, aufgabe: 2,
  /** Bei einem Drittel der alten Zahl ist eine Sorge erledigt, bei der Hälfte hast du im Radio einen Beleg. */
  geloest: 1 / 3, beleg: 1 / 2,
  /** Eine Steuer ist ein Thema, wenn sie so viele Punkte über dem Üblichen liegt. */
  steuerAb: 10,
  /** Schnapsideen ab diesem Preis. Vergessen, wenn wieder so viel in der Kasse liegt oder nach so vielen Monaten */
  schnapsAb: 34, schnapsKasse: 150, schnapsMonate: 12,
  /** So lange darf ein Erlebnis zurückliegen, damit jemand als Zeuge auftritt. */
  zeugeMonate: 12,
  /** So viele Monate muss die Nahrung nach der Vorausrechnung noch reichen, damit der Hunger erledigt ist, und für so viele Wintermonate muss Kohle im Lager liegen. */
  vorrat: 2,
  /** Eine Rede vor vollem Platz: Punkte im Bezirk bei der eigenen Gruppe und Anteil bei den anderen. Tiefer als `boden` drückt sie niemanden. */
  rede: 8, andere: 0.5, boden: 35,
  /** Hast du das Versprechen selbst beschlossen, wirken Reden so stark. */
  uebernommen: 0.5,
  /** Notbremse: Mehr Landespunkte können Reden und Vorwürfe zusammen nicht kosten. */
  deckel: 6,
  /**
   * Radioduell: Fragen und wie viele Runden einer Seite zum Sieg reichen, dann Punkte im ganzen Land. `preis` zahlt für einen Beleg die Gruppe `andere`, und `ausweichen` freut sie.
   * `land` bewegt alle drei Gruppen, sobald das Duell entschieden ist, für dich nach oben und für die Gegenseite nach unten. `geprueft` kommt je Flunkern einen Monat später dazu.
   */
  studio: { runden: 3, sieg: 2, beleg: 2, preis: -2, ausweichen: 2, zugeben: 1, dick: 3, land: 2, geprueft: -4, /** Wie laut der Saal für dich klatscht, 0 bis 100 */ beifall: { anfang: 40, beleg: 75, ausweichen: 10, zu: 30, dick: 100 } },
  /** Monate Widerstand im Parlament, wenn du im Radio geflunkert und trotzdem gewonnen hast */
  groll: 6,
} as const;

/** Missstände, die man zählen kann. Sie werden zum Vorwurf, wenn sie die Gruppe der Figur genug kosten, und schrumpfen mit, wenn du etwas tust. */
export const SORGEN = ['wohnungsnot', 'arbeitslos', 'truemmer', 'hoefe', 'werkstoff'] as const;
export type Sorge = (typeof SORGEN)[number];
/** Darüber wird im Radio nicht geflunkert. */
export const OHNE_FLUNKERN: readonly string[] = ['hunger', 'kaelte', 'krieg', 'zoll'];
