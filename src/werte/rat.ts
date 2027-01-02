import type { Ware } from './waren';

/** Die Beraterin in `land`. Sie schlägt nur vor, entscheiden muss der Spieler. */
export const BERATERIN = { name: 'Elsbeth Wiegand', amt: 'Staatssekretärin für Wiederaufbau' } as const;
/** Ohne eigenen Rat, solange es zum Wahlsieg nicht reicht */
export const SORGE = { titel: 'Das kostet uns {punkte}: „{was}“', bald: 'Das kostet uns bald {punkte}: „{was}“', wort: '{was}: sonst kostet es {punkte} bei allen',
  umsturz: 'Umsturz {wann}', umsturzText: 'Nur {n} von 100 sind noch für dich. Ab {ab} ist die Gefahr vorbei.{grund}', umsturzGrund: ' Am teuersten ist „{was}“. {hilft}',
  kasse: 'In der Kasse liegen {n} Geld.', selbst: 'Das kannst du selbst tun. {grund}', naechstes: 'Das kommt als Nächstes. {grund}', /** Damit nicht jeden Monat überraschend das nächste Glied fehlt */ kette: 'Satt wird das Land nur mit allen dreien: Bauernhof, Mühle und Bäckerei.', sparen: 'Spar noch ein wenig, sonst ist die Kasse danach leer.',
  /** Ein Gesetz auf dem Weg durchs Parlament */
  weg: {
    eine: 'fehlt {davor}eine Stimme', viele: 'fehlen {davor}{n} Stimmen', laeuft: 'Das Parlament stimmt {wann} ab. Es {stimmen}.', reicht: 'Das Parlament stimmt {wann} ab, und die Stimmen reichen.',
    redeBringt: 'Eine Rede im Rundfunk kostet {kosten} Geld und bringt {stimmen}.', rede: 'Im Rundfunk reden', zusage: '{partei} bringt {stimmen}, wenn du zusagst: {gesetz}. Dafür hast du dann {monate} Monate.', zusagen: '{partei} zusagen', keine: 'Mehr sind gerade nicht zu holen.',
    anderes: 'Erst stimmt das Parlament {wann} über „{name}“ ab. Danach geht es hier weiter.', ruht: 'Das Parlament hat vor Kurzem darüber abgestimmt. Der nächste Antrag geht {wann}.', zuSpaet: 'Bis zur Wahl kommt kein Gesetz mehr durchs Parlament.',
    heute: 'Für „{stufe}“ reichen heute die Stimmen.', fehlen: 'Für „{stufe}“ {stimmen}.', mitRede: 'Mit einer Rede im Rundfunk reicht es.', mitBeidem: 'Mit einer Rede im Rundfunk und einer Zusage an {partei} reicht es.', mitZusage: 'Mit einer Zusage an {partei} reicht es.',
    /** Ein anderes Gesetz kostet mehr, aber daran ist gerade nichts zu machen. */
    mehr: 'Mehr kostet „{was}“.', aberRuht: 'Das darf aber erst {wann} wieder ins Parlament.', aberZuSpaet: 'Bis zur Wahl kommt aber kein Gesetz mehr durchs Parlament.', aberAussichtslos: 'Dafür gibt es aber gerade keine Mehrheit.',
    aussichtslos: 'Für dieses Gesetz gibt es gerade keine Mehrheit. Auch mit einer Rede {stimmen}.',
  },
  hin: 'Zum Blatt Volk', wunsch: 'Zum Wunschzettel', steuern: 'Zu den Steuern', gesetze: 'Zu den Gesetzen', senken: '{name} auf {satz} % senken', schneller: 'Bis zur Wahl hilft eine niedrigere Steuer schneller: „{was}“ kostet uns {punkte}.', warum: 'Woran liegt es?', ruhig: 'Es läuft. Wenn mir etwas auffällt, melde ich mich.' } as const;

/** Der frühe Hinweis auf eine Abwahl: `monate` weit schaut sie voraus und sieht dabei alle `schritt` Monate neu nach den Ursachen, `luft` Punkte unter der Hälfte muss es dann sein, `wort` Monate vorher nennt sie ein Versprechen, das du gerade brichst. Ab `grundAb` Punkten ist ein Grund der Rede wert, und so viele Monate vor der Wahl geht ein Rückstand, auch ein absehbarer, allem anderen vor. Ab `bauschluss` Monaten davor rät sie nicht mehr zum Bauen: Ein Werk steht erst nach zwei. */
export const VORAUS = { monate: 12, schritt: 3, luft: 1, wort: 6, grundAb: 1, eilt: 12, bauschluss: 2 };
export const VORAUSTEXTE = {
  frueh: 'Wäre heute Wahl, würdest du verlieren. Es fehlen {n} Punkte.', fruehEins: 'Wäre heute Wahl, würdest du verlieren. Es fehlt ein Punkt.',
  heute: 'Wäre heute Wahl, hättest du {heute} %.', bleibt: 'Bleibt alles so, sind es {wo} rund {dann} %.', reicht: 'Bleibt alles so, reicht es {wo} mit rund {dann} %.', wahltag: 'am Wahltag', jahr: 'in einem Jahr',
  wort: 'Dein Wort „{titel}“ wird {wann} abgerechnet: gehalten sind es {wo} rund {halte} %, gebrochen {dann} %.', haelt: 'Hältst du dein Wort „{titel}“, sind es {wo} rund {dann} %.',
  sonst: 'Noch nicht erfüllt. {text} Sonst kostet es dich {n} Punkte bei allen.', bruch: 'Sonst kostet es dich {n} Punkte bei allen.',
};

/**
 * Wie die Beraterin in `land` abwägt. Jeder Vorschlag bekommt Punkte für seinen Nutzen, geteilt durch die Wurzel seines Aufwands.
 * `punkt` ist der Nutzen, den ein Prozentpunkt Zustimmung im ganzen Land wert ist.
 */
export const LANDRAT = {
  punkt: 5,
  /** Jeder Vorschlag kostet auch Aufmerksamkeit. Unter so viel Geld zählt der Preis voll. */
  muehe: 14, knappUnter: 130,
  /** So viele Vorschläge liegen höchstens auf dem Tisch. */
  hoechstens: 3,
  /** Darunter schweigt sie. */
  mindestens: 0.28,
  /** Baumaterial im Lager: darunter eilt es, darunter wird es knapp */
  bauEilt: 10, bauKnapp: 26,
  /** Was die Baustellen im Monat brauchen */
  baubedarf: { holz: 13, stein: 8, stahl: 1 } as Partial<Record<Ware, number>>,
  /** So viele Monate reicht die Nahrung aus eigener Kraft: bis dahin Not, bis dahin Sorge */
  brotNot: 2, brotSorge: 6,
  /** Punkte für volle Läden. Güter braucht das Volk ab diesem Monat, vorher gibt es Wichtigeres. */
  gueter: 9, gueterAb: 3,
  /** Nach dem ersten Wahlsieg wollen die Leute volle Läden. Unter `ziel` rät sie ab so viel Geld zum Einkauf von Gütern und von Stahl, auf den die Fabriken warten. Was ein Minister dafür bestellt, lässt `rest` in der Kasse. */
  laeden: { ziel: 0.62, ab: 90, rest: 50, stahl: 20, stark: 0.8, wert: 9 },
  /** Solange erst die Läden dran sind, zählt ein Wohnhaus für einen Minister ohne diese Aufgabe nur so viel. */
  erstLaeden: 0.15,
  /** So viele Monate lässt sie eine Handelsregel in Ruhe, bevor sie zum Gegenteil rät */
  regelruhe: 3,
  /** Bis zu diesem Vielfachen des üblichen Preises kauft sie ein, was dringend fehlt */
  notpreis: 1.5,
  /** Unter diesem Teil des üblichen Preises bleibt Öl lieber im Lager */
  oelpreis: 0.5,
  /** Ab so vielen Punkten Zustimmung nennt sie einen Grund für schlechte Stimmung, und so viel wichtiger wird je Punkt, was dagegen hilft */
  grundAb: 1, grundGewicht: 0.08,
  /** So viele Monate vor der Wahl rät sie nicht mehr zu höheren Steuern oder neuen Gesetzen */
  steuerruhe: 6,
  /** Was über `reich` in der Kasse liegt, soll in so vielen Monaten ausgegeben sein, vor der Wahl schneller */
  polster: 18,
  /** Volle Kasse: Ab so viel Geld denkt sie an Gesetze und niedrigere Steuern. Leere Kasse: darunter an höhere. */
  reich: 170, arm: 25,
  /** So viel soll im Monat zum Bauen bleiben, nachdem ein Gesetz bezahlt oder eine Steuer gesenkt ist. */
  baugeld: 40,
  /** Anteil, mit dem ein Haus auch dann zählt, wenn die Wohnungsnot kaum noch schlimmer werden kann */
  trotzdem: 0.6,
  /** Ein offenes Versprechen: so viel wichtiger wird, was es halten hilft, und ab so vielen Monaten vor der Abrechnung eilt es */
  wortGewicht: 2, wortEilt: 3,
  /** So viel mehr als nötig soll dann im Lager liegen. Bis zur Abrechnung wird weiter gegessen. */
  wortPuffer: 1.1,
  /** Steht ein Wunsch vom Wunschzettel in so vielen Monaten an und fehlt mehr als dieser Teil, zählt sein Bauvorschlag so viel mehr */
  wunsch: { voraus: 6, ab: 1 / 3, gewicht: 1.5 },
  /** Geht Nahrung oder Kohle zu Ende, kommt alles, was dagegen hilft, vor den Rest */
  notGewicht: { achtung: 1.5, schlecht: 3 },
  /** Besuche lohnen sich erst kurz vor der Wahl, denn die Freude verfliegt. Fünf Monate vorher ist die erste Rede der Gegenseite. */
  besuchAb: 5,
  /** Wo die Gegenseite diesen oder nächsten Monat redet, zählt ein Besuch so viel mehr. */
  stationGewicht: 1.6,
  /** So viel wichtiger wird, was einen offenen Vorwurf aus der Welt schafft. */
  gegnerGewicht: 1.5,
  /** Beschließt du das Versprechen der Gegenseite selbst, bringt das für jede Rede, die noch kommt, so viele Punkte Zustimmung im ganzen Land. */
  uebernahme: 0.3,
} as const;

/** Woran `besterPlatz` ein Feld misst. Leistung und Weg gelten für alle, der Rest nur, wenn ein Land mehrere Bezirke hat. */
export const PLATZWERT = {
  leistung: 20, jeFeldWeg: 0.3,
  /** Abzug für Engstellen, damit das Land dahinter erreichbar bleibt */
  engstelle: 4, engstelleVorposten: 12,
  /** Wohnhäuser: Anteil der Menschen ohne Dach, wie voll ein Haus sofort wird, und offene Stellen im Bezirk */
  ohneDach: 40, hausVoll: 3, offeneStelle: 0.3,
  /** Betriebe: Bezirke mit viel Arbeitslosigkeit */
  arbeitslos: 6,
  /** Mindestens so viel gilt ein Betrieb auch dort, wo Leute fehlen. */
  personalMindestens: 0.05,
  /** Für so viele Felder wird höchstens ein Weg gesucht. Das ist der teure Teil. */
  geprueft: 150,
};
