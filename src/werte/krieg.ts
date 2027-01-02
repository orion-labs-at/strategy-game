/** Alles vom ersten Zoll bis zu den Jahren nach dem Krieg, soweit es das Land trifft. Die Zahlen des Feldzugs selbst stehen in `feldzug.ts`, die Sätze in `streittexte.ts`. */

/** Der Streit um die Depots im Wald. Er beginnt, sobald es eine eigene Armee gibt. */
export const STREIT = {
  /** So viele Monate nach dem Ja zur Armee liegt das erste Blatt da. */
  nach: 2, /** Ohne Antwort wird nach so vielen Monaten geredet. */ antwort: 3,
  /** Groll am ersten Tag, was er im Monat bewegt und was es kostet: Fordern treibt ihn hoch, Reden hält ihn, Zahlen senkt ihn. */
  start: 35, /** Wer so viele Monate am Stück redet, einigt sich mit ihm: kein Zoll mehr, aber auch keine Depots. */ einigung: 18,
  kurse: { fordern: { groll: 5, geld: 0 }, reden: { groll: 0, geld: 3 }, zahlen: { groll: -5, geld: 6 } },
  /** Jede neue Division ärgert ihn einmal. */
  division: 7,
  /** Ab hier heißt es „Gespannt“, das ist nur Anzeige. Ab `mobil` ruft er seine Leute, aber nur, wenn du forderst und mindestens eine Division hast. */
  spannung: 45, mobil: 65,
  /** Seine Verbände im Frieden und am Ende der Mobilmachung, jeden Monat einer mehr */
  seine: 7, hoechstens: 10, monate: 3,
  /** Hast du während der Mobilmachung so viel mehr Verbände, als er zusammenbringt, gibt er nach. Reservisten zählen mit. */
  uebermacht: 1.25,
  /** So lange liegt das Ultimatum auf dem Tisch. */
  frist: 1,
  /** Reservisten: zwei Verbände mehr. Ruft sie der General von sich aus, bleibt `bleibt` in der Kasse. */
  reserve: { geld: 40, stimmung: -2, verbaende: 2 as const, bleibt: 20 },
  /** So kurz vor einer Wahl macht er nicht mobil. Er wartet ab, wer gewinnt. */
  vorDerWahl: 16,
  /** So viele Monate nach Vertrag, Einigung, Waffenstillstand oder Niederlage beginnt es wieder. Nach einem Sieg oder einer Übergabe nie. */
  wieder: 48,
};

/** Was nach dem Ende jeden Monat fließt und wie lange, dazu Punkte Stimmung am Tag der Unterschrift. Unter 0 zahlt er. */
export const ZOLL = {
  nachgeben: { geld: 6, monate: 24, stimmung: -2 },
  ultimatum: { geld: 6, monate: 48, stimmung: -4 },
  niederlage: { geld: 6, monate: 48, stimmung: 0 },
  teilerfolg: { geld: -5, monate: 48, stimmung: 0 },
  sieg: { geld: -10, monate: 48, stimmung: 0 },
};

/** Was Sparsam, Normal und Alles im Monat aus der eigenen Kasse nehmen. Den Rest und die Waffen stellen die Westmächte. `reserve` bleibt immer daheim, wie bei den großen Werken. */
export const KRIEGSGELD = { stufen: [8, 16, 24] as const, reserve: 20 };

export const HEIMAT = {
  /** Punkte Stimmung, solange geschossen wird, und was im Bezirk der Front dazukommt */
  krieg: -3, front: -3, bezirk: 'Bayern',
  /** So weit zählen Wünsche nach dem ersten Wahlsieg noch, solange geschossen wird. */
  wuensche: 0.5,
  /** So viele Monate Krieg rechnet die Vorhersage zur Wahl noch mit. */
  absehbar: 6,
  /** Betriebe und Häuser im Umkreis von so vielen Feldern um einen umkämpften oder verlorenen Ort stehen still. */
  umkreis: 3,
  /** So viele Häuser werden dort zu Trümmern, wenn ein Ort fällt oder ein Angriff abgewehrt ist. */
  haeuser: { genommen: 3, abgewehrt: 1 },
  /** Nach so vielen Monaten sind die Verwundeten daheim, und so viele Menschen suchen dann im Bezirk der Front eine Wohnung. */
  verwundete: 3, suchende: 5,
  /** Ein Jahr danach stehen viele am Stein bei Dreiwasser. */
  gedenken: 12, /** Halmstätt nach dem Ende: So viele Monate später schreibt er, und so viele später besucht ihn die Zeitung. */ brief: 6, besuch: 16,
  /** Punkte Stimmung nach dem Ende. Sie gelten bis zum nächsten Wahltag, höchstens so viele Monate. */
  danach: { sieg: 4, teilerfolg: 3, waffenstillstand: 1, niederlage: -4, uebergabe: 2, zollvertrag: 2, einigung: 2 }, monate: 36,
};
export type Kriegsausgang = keyof typeof HEIMAT.danach;
