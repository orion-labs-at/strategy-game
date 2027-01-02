/** Alle Zahlen des Feldzugs. Karte, Aufstellung und Pläne stehen in `feldzugkarte`, Sätze in `feldzugtexte`. Wer eine Zahl ändert, misst neu: `FELDZUG=voll npm test -- feldzugwerte`. */
import type { Boden, Eigenheit, Seite, Streckenart, Waffe } from './feldzugkarte';

/** Ein Monat hat so viele Schritte wie in der Partie. Nachschub und Generäle rechnen alle acht, der Verwalter um vier versetzt. */
export const ZEIT = { schritte: 96, tage: 30, denkt: 8, woche: 24 } as const;
/** Monate und Geld aus REGELN.md 4. `material`: Waffen und Stahl zusammen. `bedarf`: Nachschub im Monat. `marsch`: so viel schneller auf Straße und Weg */
export const WAFFEN: Readonly<Record<Waffe, { angriff: number; abwehr: number; monate: number; geld: number; material: number; sold: number; bedarf: number; marsch: number }>> = {
  infanterie: { angriff: 4, abwehr: 6, monate: 3, geld: 20, material: 2, sold: 3, bedarf: 1, marsch: 1 },
  artillerie: { angriff: 7, abwehr: 2, monate: 5, geld: 50, material: 6, sold: 4, bedarf: 1.5, marsch: 1 },
  panzer: { angriff: 9, abwehr: 5, monate: 6, geld: 90, material: 9, sold: 6, bedarf: 2, marsch: 1.5 },
};
export const WAFFENLISTE = Object.keys(WAFFEN) as Waffe[];
/** Tage je Strecke, was im Monat darüber geht (Verbände) und was sie an Reichweite kostet */
export const STRECKEN: Readonly<Record<Streckenart, { tage: number; traegt: number; kostet: number }>> = { schiene: { tage: 5, traegt: 10, kostet: 1 }, strasse: { tage: 10, traegt: 4, kostet: 2 }, weg: { tage: 16, traegt: 1.5, kostet: 3 } };
/** Von Dezember bis Februar dauert jeder Marsch abseits der Schiene so viel länger. */
export const WINTER = { monate: [11, 0, 1], langsamer: 1.25, /** Ohne Angabe beginnt ein Feldzug im September */ beginn: 8 };
/** `wert` nur für den Verteidiger, und nur der höchste zählt. `zaeh`: so viel länger dauert es */
export const BODEN: Readonly<Record<Boden, { wert: number; zaeh: number; panzer: number }>> = { flach: { wert: 1, zaeh: 1, panzer: 1 }, wald: { wert: 1.3, zaeh: 1.1, panzer: 0.75 }, gebirge: { wert: 1.6, zaeh: 1.2, panzer: 0.5 }, stadt: { wert: 1.4, zaeh: 1.5, panzer: 0.5 } };
export const KAMPF = {
  /** Eingegraben nach zwei Monaten Ruhe */
  stellung: 1.4, stellungMonate: 2,
  /** Artillerie nimmt der Deckung so viel */
  artillerie: 0.2, fluss: 0.6, /** Abwehr, wenn aus zwei Orten zugleich angegriffen wird */ zange: 0.8,
  /** Höchstens so viele Verbände zählen je Ausgangsort und in der Abwehr */
  jeOrt: 3, wehrt: 4,
  /** Verlust im Monat in Prozent bei gleicher Kraft, und wie weit das Verhältnis zählt */
  verlust: 9, spanne: 2.2, angreifer: 1.2, sturm: 1.35,
  /** Vormarsch im Monat = tempo × (Verhältnis − schwelle) ÷ zaeh */
  tempo: 0.7, schwelle: 0.75, hoechstens: 2.5,
  /** Nach so viel Monaten ohne `schritt` mehr Fortschritt bricht der Angriff ab */
  geduld: 1.1, schritt: 8, /** Ab so viel Monaten Mangel lag es am Nachschub */ trocken: 1,
  /** Prozent Verlust beim Rückzug aus dem Feuer. Unter `zerschlagen` ist ein Verband keiner mehr */
  rueckzug: 5, zerschlagen: 22, /** Wer mitten im Kampf davonläuft, verliert so viel Prozent */ flucht: 20,
  /** Wachen und Polizei in einem Ort ohne Truppen, je Punkt Wert, und im besetzten Ort */
  wache: 0.9, fremd: 0.5,
  koennen: 0.03, erfahrung: { jeStaerke: 0.25, hoechstens: 0.3 },
  /** Tote unter Einwohnern in Tausend je Punkt Ortswert und Monat Kampf, beim Sturm so viel mehr */
  zivil: 0.12, zivilSturm: 4,
};
/** Selbst geführte Stadtschlacht: So weit zählen ihre Verluste. Wer gewinnt, hat die Stadt. Möglich ist sie zwischen `von` und `bis` */
export const STADTSCHLACHT = {
  anteil: 0.4, von: 20, bis: 85,
  /** So viele Angreifer trägt der Stadtplan, und so viele wehren sich, wie sonst auch */ hoechstens: { infanterie: 4, panzer: 1, artillerie: 1 }, wehr: 4,
  /** Wachen und Polizei des Orts. Auf der Karte zählen sie fast so viel wie ein Verband ohne Deckung, hier sitzen sie in Häusern. Damit gewinnt der General etwa so oft, wie die Stadt auch ohne Gefecht fiele */ wache: { name: 'Zollwache', staerke: 35 },
  /** Was ein Verband mitbringt: nie weniger Stärke als `mindestens`. Die Moral zählt halb, denn im Gefecht läuft man schneller davon, und nie unter `mut`. Wer schon viel erlebt hat, bleibt länger stehen */
  mindestens: 20, moral: 0.5, erfahrung: 40, mut: 35,
};
/** Punkte im Monat oder je Ereignis. Im Kessel zählt, ob wenigstens die Hälfte ankommt, sonst drückt es ab `knapp` */
export const MORAL = { start: 50, knapp: 0.6, halb: 0.5, boden: 10, sieg: 8, niederlage: 8, jeZehn: 5, abbruch: 6, gehalten: 3, mangel: 6, kessel: 8, belagert: 4, hungrig: 4, ruhe: 4, ruheBis: 50, weicht: 30, ergibt: 20, unwillig: 2, ohneSold: 3 };
export const NACHSCHUB = {
  imKampf: 3, /** Wer kämpft, verbraucht Munition: Mangel wächst schneller */ hunger: 2,
  /** Bis hierher reicht es voll, danach je Punkt so viel weniger */
  weit: 4, jePunkt: 0.12, mindestens: 0.4, erholt: 1.5, /** Ab so viel gilt er als versorgt */ genug: 0.9,
  /** So viele Monate ist eine eroberte Bahn nur eine Straße */
  flicken: 1, /** Was in einem Nachschublager Platz hat, das nach einem Sieg entsteht */ lager: 6, /** Punkte Stärke im Monat, die im Kessel verloren gehen, wenn gar nichts mehr da ist */ verhungert: 8, /** So viel füllt sich im Monat aus der Heimat nach */ fuellt: 4, erobert: 0.4,
};
/** Ersatz im Monat in Punkten Stärke, Rekruten und Material für 100 Punkte, und was sich davon höchstens aufhebt */
export const ERSATZ = { jeMonat: 20, rekruten: 1, material: 2, speicher: { material: 40, rekruten: 4 }, /** Eilig ausgebildet: halbe Zeit, so stark */ schnell: { zeit: 0.5, staerke: 60 }, kasernen: 2 };
/** Schätzfehler je Ort, nach dem Aufklären und bei der ganzen Armee, auf beiden Seiten gleich. Aufklären gilt `dauer` Monate. `wille`: auf so viele Punkte genau kennt man den Kriegswillen drüben */
export const SICHT = { fehler: 0.25, genau: 0.08, gesamt: 0.1, wille: 5, dauer: 1.5, geld: 5 };
export const WILLE = {
  start: [70, 68] as readonly [number, number], /** Je so viel Punkte Zustimmung über 50 einer mehr, höchstens */ zustimmung: { je: 4, hoechstens: 5 },
  jeMonat: 1.6, spaeter: 0.2, /** je Prozent der Armee, das verloren geht */ verlust: 0.45, ortVerloren: 1.1, ortGenommen: 0.7, haupt: 12, gefangen: 2, gescheitert: 1.5, ruestung: 4, /** Den Frieden ausschlagen, zu dem der General rät */ weiter: 8,
  /** Unter 50 und unter 25 kommen so viele Rekruten. Ab 10 greift niemand mehr an, und jeden Monat geht so viel Prozent heim */
  unmut: 50, drang: 25, ende: 10, rekruten: { unmut: 0.7, drang: 0.2 }, heim: 8,
};
/** Was den Kriegswillen bewegt und was am Tisch zählt. Texte dazu stehen in `feldzugtexte.ts` */
export type Willegrund = 'dauer' | 'verluste' | 'gefangene' | 'orte' | 'hauptort' | 'genommen' | 'gescheitert' | 'ruestung' | 'weiter';
export type Druckgrund = 'land' | 'seinland' | 'gefangene' | 'wille' | 'hauptort';
export interface Zufuhr { geld: number; material: number; rekruten: number }
/** Kriegskasse des Spielers im Monat: sparsam, normal, alles. Der Verwalter hat immer dasselbe. */
export const KASSEN: readonly [Zufuhr, Zufuhr, Zufuhr] = [{ geld: 30, material: 3, rekruten: 0.5 }, { geld: 60, material: 6, rekruten: 1 }, { geld: 90, material: 9, rekruten: 1.4 }];
export const SEINE_KASSE: Zufuhr = { geld: 45, material: 5, rekruten: 0.8 };
/** Was „Alles für die Front“ mehr bringt, auf beiden Seiten */
export const RUESTUNG: Zufuhr = { geld: 30, material: 3, rekruten: 0.4 };
/** Was beim ersten Schuss da ist. Verlorenes Land kostet bis zu diesem Anteil der Zufuhr */
export const VORRAT: readonly [Zufuhr, Zufuhr] = [{ geld: 200, material: 14, rekruten: 1.5 }, { geld: 160, material: 14, rekruten: 1.5 }], LANDANTEIL = 0.6;
/** Beim ersten Schuss sind alle schon so viele Monate eingegraben. Zwei Verbände je Seite stehen je nach Startwert einen Ort weiter. */
export const START = { steht: [1, 1.5] as readonly [number, number], verschoben: 2, koennen: 3 };

/** Eigenheiten: wartet auf diese Aussicht, so schnell, so verlustreich, stößt bis zu so viel Monaten Mangel weiter */
export const EIGEN: Readonly<Record<Eigenheit, { mut: number; tempo: number; verlust: number; mangel: number; /** schickt vorher Späher */ klaert?: true; /** bildet eilig aus */ schnell?: true }>> = {
  gruendlich: { mut: 1.25, tempo: 1, verlust: 1, mangel: 0.6, klaert: true }, draufgaenger: { mut: 1.1, tempo: 1.25, verlust: 1.2, mangel: 1.5, schnell: true }, vorsichtig: { mut: 1.4, tempo: 0.8, verlust: 0.85, mangel: 0.3 },
};
/** Wie ein General denkt, auf beiden Seiten gleich */
export const GENERAL = {
  /** So viel der geschätzten Drohung decken Wachen, wo gekämpft wird mehr. Ab dieser Moral taugt einer dafür, höchstens so viele Tage weit weg */
  wache: { anteil: 0.42, imKampf: 0.8, /** Mit dem Auftrag, diesen Ort zu halten */ halten: 1.1, /** So viel Abwehr steht in einem Ort, den er am Tisch behalten will, auch wenn niemand droht */ ziel: 4, mindestens: 3, moral: 32, tage: 30, panzer: 8 },
  /** Wer zum Stoß mitgeht, und wer dann losschlägt */
  stoss: { moral: 35, staerke: 45 }, bereit: { moral: 38, staerke: 40, verbaende: 2 },
  /** Unter dieser Aussicht hört er auf, außer kurz vor dem Ziel. Eine Stadt, die so weit gefallen ist, räumt er */
  abbruch: 0.8, fastDa: 60, raeumt: 55,
  /** Die Aussicht, auf die er wartet, sinkt nach `ab` Monaten. Nach `wechsel` nimmt er das nächste Ziel. Kommt noch jemand, muss sie um `eile` höher sein */
  warten: { ab: 0.6, jeMonat: 0.2, mindestens: 1.02, wechsel: 1.9, eile: 1.3 },
  /** Unterlegen und ohne Auftrag greift er nur an, wo es sicher ist. Ohne diese Zeile ist Abgeben dumm. */
  halten: { unter: 0.97, mut: 2.2 },
  leer: { aussicht: 1.2, drohung: 8 }, spaeher: 40, /** Ist der Plan durch: So viel mehr zählt eigenes Land */ heimat: 1.5, /** Der beste Stoß nach Lage: Punkte für eigenes Land und für einen laufenden Angriff, die Aussicht zählt bis zwei */ lage: { heimat: 2, laeuft: 4, hoechstens: 2 }, nachwuchs: { rekruten: 1.3, geld: 160, rohre: 3 }, /** So viele Tage weit holt er Leute zusammen */ sammelt: 14, stau: 6,
};
export const RICHTLINIENLISTE = ['zivilisten', 'truppen', 'schnell'] as const;
export type Richtlinie = (typeof RICHTLINIENLISTE)[number];
/** Höchstens zwei zugleich. `mut` kommt zur Aussicht, auf die er wartet, `abbruch` zu der, unter der er aufhört */
export const RICHTLINIE: Readonly<Record<Richtlinie, { mut: number; abbruch: number }>> = { zivilisten: { mut: 0, abbruch: 0 }, truppen: { mut: 0.1, abbruch: 0.1 }, schnell: { mut: -0.1, abbruch: 0 } }, RICHTLINIEN_HOECHSTENS = 2;
/** „Frag mich“: Nach so vielen Wochen tut er es, „Warte“ gilt so viele. „Ich selbst“: So lange ohne Befehl, dann hält er die Linie. */
export const FUEHRUNG = { frist: 1, warte: 3, sicherung: 3 };

export const FRAGEN = {
  /** Ohne Frieden höchstens so viele je Krieg und nie zwei in diesem Abstand, in Monaten. Frieden höchstens alle zwei Monate oder wenn sich das Angebot ändert */
  hoechstens: 6, abstand: 0.75, frieden: 2, umsonst: 2, /** So lange wartet eine Frage, dann gilt der Rat */ frist: 1,
  stadt: { von: 20, bis: 60, mal: 2, abzug: 1.5, muede: 55, langsam: 1.2 }, reserven: { ab: 1.5, unter: 0.85 }, nachstoss: { bis: 0.3, wert: 4, mal: 2, matt: 0.6 },
  nachsetzen: { mut: -0.3, tempo: 1.4, monate: 1.2 }, sichern: 0.5,
};
export const FRIEDEN = {
  /** Vorher redet niemand */ ab: 3,
  /** Alle Ziele: unter `mild` und müder. Einige: unter `WILLE.drang` und um mehr als `vorsprung` müder */ mild: 40, vorsprung: 6, /** Beide darunter: Waffenstillstand */ matt: 32, /** Ab diesem eigenen Willen rät der General bei einem Teilerfolg zum Weiterkämpfen */ genug: 45,
  land: 2.2, gefangen: 3, haupt: 25, wille: 0.55, muede: 0.35, /** Ein Ziel kostet mehr, wenn man den Ort nicht hält */ fern: 18, hoechstens: 3, /** Erst ab diesem Preis aller Ziele zusammen heißt es Sieg */ voll: 25, /** Können beide nicht mehr, gibt nach, wer am Tisch um so viel weniger in der Hand hat */ klar: 20,
};
export interface Kriegsziel { id: string; seite: Seite; preis: number; ort?: string; vorgabe?: true }
export const KRIEGSZIELE: readonly Kriegsziel[] = [
  { id: 'frei', seite: 0, preis: 15, vorgabe: true }, { id: 'dreiwasser', seite: 0, preis: 15, ort: 'dreiwasser', vorgabe: true }, { id: 'sperre', seite: 0, preis: 10, ort: 'sperre' }, { id: 'aufloesung', seite: 0, preis: 32, ort: 'burg', vorgabe: true },
  { id: 'zollrecht', seite: 1, preis: 15, vorgabe: true }, { id: 'landau', seite: 1, preis: 12, ort: 'landau', vorgabe: true }, { id: 'straubing', seite: 1, preis: 15, ort: 'straubing', vorgabe: true }, { id: 'schwandorf', seite: 1, preis: 12, ort: 'schwandorf' },
];
/** Verhältnis der Kräfte, ab dem es wohl gelingt oder eng wird. Gemessen fallen in drei Monaten drei von vier, die Hälfte und ein Viertel, denn er schickt Verstärkung. */
export const URTEIL = { gelingt: 2, eng: 1 };
/** Ob ein eigener Ort hält. Wo niemand angreift, hält er. Gemessen fällt unter Angriff bis `eng` einer von acht, bis `faellt` jeder dritte, danach die Hälfte. Ab dem Verhältnis `sicher` fällt keiner. */
export const HALTURTEIL = { eng: 50, faellt: 85, sicher: 2 };
/** Ein voller Verband in Menschen. Von verlorener Stärke ist ein Fünftel gefallen, der Rest nach drei Monaten daheim. */
export const MENSCHEN = { /** Für so viele steht ein Einwohner im Aufbauspiel */ einwohner: 100_000, verband: 10_000, gefallen: 0.2, /** Seine Gefallenen zählt im Krieg niemand genau */ runden: 100, seine: 500, /** Ab so vielen Gefallenen sagt Polterauer, dass er zu schnell war */ viele: 8000 };
/** Drei Material sind ein Stahl und fünf Güter. */
export const MATERIAL = { je: 3, stahl: 1, gueter: 5 };
/** So viel langsamer läuft die Uhr, solange der Spieler im Krieg etwas zu führen hat */
export const KRIEGSTEMPO = 3;
/** So viele Meldungen behält ein Feldzug */
export const GEDAECHTNIS = 60;
/** Der mitgelieferte Stand hinter „Feldzug 1954“. Im Startmenü sind alle Startwerte größer als null, deshalb ist eine Partie mit diesem immer dieser Feldzug. `monat` 56 ist der September 1954. */
export const FELDZUGSTAND = { startwert: -1954, monat: 56, kabinett: { wirtschaft: 'vahrenkamp', finanzen: 'oelkers', inneres: 'reuschling' } } as const;
