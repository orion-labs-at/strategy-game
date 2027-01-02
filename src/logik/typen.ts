import type { GebaeudeTyp } from '../werte/gebaeude';
import type { Duellfrage, Vorwurfsart } from '../werte/gegnertexte';
import type { Anteile, Gesetz, Gruppe, Oppositionspartei, Partei, Versprechen } from '../werte/politik';
import type { Anzeigenart } from '../werte/anzeigen';
import type { Anlass, Blatt } from '../werte/presse';
import type { Ausgabenart, Steuer } from '../werte/steuern';
import type { Rekord } from '../werte/bots';
import type { Ereignisart, Lagewert } from '../werte/ereignisse';
import type { Figur } from '../werte/figuren';
import type { Stadtstil } from '../werte/innenstadt';
import type { Abgabe, Amt, Aufgabe, MinisterNr, Mitreden, Richtlinie, Treuegrund } from '../werte/kabinett';
import type { Vereinsart } from '../werte/scherz';
import type { Schnapsidee } from '../werte/schnapsideen';
import type { Briefart } from '../werte/leserbriefe';
import type { Kraftwerksart, Projekt } from '../werte/regionen';
import type { Mengen, Ware } from '../werte/waren';
import type { Thema } from '../werte/themen';
import type { Hilfsart } from '../werte/wirtschaft';
import type { Flagge, Offen, Staerken } from '../werte/welt';
import type { Amtsthema, Redner, Wehrform, Werk } from '../werte/amtszeit';
import type { Urteilstitel } from '../werte/urteile';
import type { Zielart } from '../werte/ziele';
import type { Krieg, Kriegsbefehl } from './krieg';

/**
 * Der ganze Spielstand ist reines JSON: keine Klassen, keine Funktionen, keine Verweise.
 * So lässt er sich speichern, vergleichen und wiederholen.
 */
/** `land` ist Westdeutschland allein auf echter Karte, `europa` der Testlauf mit acht Staaten. */
export type Umfang = 'land' | 'europa';

export interface Partie {
  version: number;
  umfang: Umfang;
  /** Startwert, mit dem die Partie begonnen hat */
  startwert: number;
  /** Laufender Zustand des Zufallsgenerators */
  zufall: number;
  /** Zahl der gerechneten Schritte. Daraus ergibt sich die Spielzeit. */
  takt: number;
  /** Letzte vergebene Nummer für Gebäude, Träger und Meldungen */
  nummer: number;
  /** Steigt bei jeder Änderung an Wegen, Gebäuden oder Gebiet. */
  kartenstand: number;
  gelaende: number[];
  rohstoff: number[];
  /** Bezirk je Feld, zählt in `bezirke` des Besitzers. -1 = Ausland */
  bezirk: number[];
  /** Besitzer je Feld, -1 = niemand */
  besitz: number[];
  /** Gebäudenummer je Feld, 0 = frei */
  bebaut: number[];
  /** 1 = hier verläuft ein Weg, auf einem Flussfeld eine Brücke */
  weg: number[];
  /** Felder der Landstraßen zwischen den Städten. Sie bleiben, auch wenn kein Betrieb sie braucht. */
  strasse: number[];
  staaten: Staat[];
  gebaeude: Record<number, Gebaeude>;
  traeger: Record<number, Traeger>;
  meldungen: Meldung[];
  /** Gesetzt, sobald der Spieler sein Amt verloren hat. Dann steht die Zeit still. */
  ende: Ende | null;
  /** Freies Spiel: Wahlen und Umsturz beenden die Partie nicht mehr. */
  frei: boolean;
  /** Geschichte dieser Partie aus Sicht des Spielers, das Älteste zuerst */
  chronik: Chronikeintrag[];
  /** Stand am ersten Tag */
  anfang: Bestand;
  /** Felder unter dem großen Werk, der Kaserne oder dem Sportplatz, aufsteigend. Dort baut niemand. Fehlt, solange es keine gibt. */
  belegt?: number[];
  /** Eine Region je Eintrag in REGIONEN. Leer im Umfang `land`. */
  regionen: Region[];
  markt: Record<Ware, Markt>;
  /** Alles, was im letzten Monat über Grenzen ging */
  stroeme: Warenstrom[];
  /** Beziehung je Staatenpaar, zeilenweise, -100 bis 100 */
  beziehungen: number[];
  vertraege: Vertrag[];
  /** Angebote der Bots an den Spieler */
  angebote: Angebot[];
  /** Angekündigte oder laufende Weltlage auf dem Markt, Nummer in WELTLAGEN. Sie wirkt erst ab dem Monat `ab`. */
  weltlage: { nr: number; ab: number; bis: number } | null;
  /** Frühestens in diesem Monat beginnt die nächste. */
  weltlageAb: number;
  /** Nummern aller bisherigen, die letzte zuletzt. Fehlt vor der ersten. */
  weltlagenBisher?: number[];
  /** Wer etwas als Erster auf der Welt geschafft hat */
  rekorde: Partial<Record<Rekord, number>>;
  /** Der Krieg auf der Karte, nur in `land`. Fehlt, solange nichts war */
  krieg?: Krieg;
}

export interface Region {
  /** -1 = Grenzen geschlossen */
  staat: number;
  /** Entwicklungsstufe 1 bis 5. Die Hauptstadtregion bleibt auf 1, sie wächst Haus für Haus. */
  stufe: number;
  /** 0 = Feldweg, 1 = Straße, 2 = Bahn */
  verkehr: number;
  hafen: boolean;
  schule: boolean;
  kraftwerke: Kraftwerksart[];
  bau: { was: Projekt; seit: number; fertig: number } | null;
}

/** Weltmarkt einer Ware. In `land` sind `angebot` und `nachfrage` das, was der Spieler zuletzt im Mittel verkauft und gekauft hat. */
export interface Markt { preis: number; vorher: number; angebot: number; nachfrage: number; /** Preise der letzten Monate, der jetzige zuletzt */ verlauf: number[] }

/** Ein Partner von -1 steht für Zwischenhändler aus den übrigen Staaten. */
export interface Warenstrom { von: number; an: number; ware: Ware; menge: number; preis: number }

/** `von` liefert, `an` zahlt Preis und Fracht. */
export interface Vertrag {
  nr: number; von: number; an: number; ware: Ware; menge: number; preis: number; bis: number;
  /** Monate in Folge, in denen weniger als die Hälfte ankam */
  flaute: number;
}
export interface Angebot { nr: number; von: number; an: number; ware: Ware; menge: number; preis: number; bis: number; grund: string }

/** kaufen: füllt das Lager bis zur Schwelle. verkaufen: gibt ab, was darüber liegt. `preis` ist die Schmerzgrenze als Vielfaches des üblichen Preises. */
export interface Handelsregel { art: 'kaufen' | 'verkaufen'; schwelle: number; preis: number }

export interface Profil { land: Offen; name: string; farbe: string; flagge: Flagge; fuehrung: string; staerken: Staerken }

/** Heimatregion eines Bots: gezählte Gebäude statt einer Karte */
export interface Kern {
  haeuser: Record<GebaeudeTyp, number>;
  bau: { typ: GebaeudeTyp; fertig: number }[];
  /** Durchschnittliche Stufe der Wohnhäuser, 1 bis 3, und gute (über 0) oder schlechte Monate in Folge */
  stufe: number;
  guete: number;
}

export interface Bezirk {
  name: string;
  einwohner: number;
  /** Menschen ohne eigene Wohnung. Sie arbeiten noch nicht und ziehen ein, sobald etwas frei wird. */
  suchende: number;
  /** Wie sich das Volk hier auf die Gruppen verteilt, zusammen 1 */
  anteile: Anteile;
  /** 0 bis 100 je Gruppe */
  stimmung: Record<Gruppe, number>;
  gruende: Record<Gruppe, Grund[]>;
  /** Schnitt der Gruppen nach ihren Anteilen */
  zustimmung: number;
  /** Dieselbe Zahl vor dem letzten Monatswechsel */
  vormonat: number;
  /** Eindruck neuer Häuser und geräumter Trümmer. Verblasst von Monat zu Monat. */
  aufbau: number;
  /** Einmalige Anlässe, die noch nachwirken: Besuche, Steuern, Entscheidungen */
  nachhall: Nachhall[];
  /** Angekündigt bis `ab`, dann wird bis `bis` gestreikt. */
  streik: { gruppe: Gruppe; ab: number; bis: number } | null;
  /** Bis zu diesem Monat ist nach einem Streik oder einer Einigung Ruhe. */
  streikAb: number;
  /** Angestauter Ärger je Gruppe. Bei `STREIK.geduld` wird ein Streik angekündigt. Fehlt, solange alles ruhig war. */
  zorn?: Partial<Record<Gruppe, number>>;
  /** Ab diesem Monat lohnt sich hier wieder ein Besuch. */
  besuchAb: number;
}
export interface Nachhall {
  text: string; wert: Partial<Record<Gruppe, number>>;
  /** Deine Antwort auf ein Ereignis. Daran erinnern sich die Leute länger als an einen Besuch. */
  antwort?: true;
  /** Von der Gegenseite, solange ihr Wahlkampf läuft. Vorwürfe verklingen nicht, sie werden jeden Monat neu gesetzt. */
  gegner?: 'vorwurf' | 'rede';
  /** Worum es geht. Fehlt bei allem, was ein Ereignis ist. */
  thema?: Thema;
}

/** Was ein Bot vorhat und warum. Steht so auch im Dossier. */
export interface Plan { text: string; grund: string; seit: number }

export interface Ende {
  art: 'abgewaehlt' | 'gestuerzt';
  monat: number;
  text: string;
  /** Was am meisten geschadet hat, das Schlimmste zuerst */
  gruende: Grund[];
}

export interface Staat {
  nr: number;
  sitz: number;
  geld: number;
  vorrat: Record<Ware, number>;
  /** Summe der Bezirke. Nur `zaehleVolk` in bezirke.ts schreibt sie. */
  einwohner: number;
  bezirke: Bezirk[];
  /** 0 = alle satt, 1 = Hungersnot */
  hunger: number;
  /** 0 = alle Wohnungen warm, 1 = niemand kann heizen */
  kaelte: number;
  /** Was das Volk im laufenden Monat schon gegessen und verheizt hat. Nur in `land`, dort leeren sich die Lager Tag für Tag. */
  schon: { nahrung: number; kohle: number };
  /** Monat der letzten Warnung vor leeren Lagern, damit sie sich nicht ständig wiederholt */
  gewarnt: Partial<Record<Ware | 'geld', number>>;
  /** Zu- und Abgänge im laufenden Monat */
  buch: Buch;
  /** Abgeschlossener letzter Monat, für die Anzeige */
  vormonat: Buch;
  politik: Politik;
  /** Steuersätze in Prozent */
  steuern: Record<Steuer, number>;
  /** Monat, ab dem sich eine Steuer wieder ändern lässt */
  steuerAb: Record<Steuer, number>;
  profil: Profil;
  /** null: Die Heimatregion steht Haus für Haus auf der Karte. */
  kern: Kern | null;
  regeln: Partial<Record<Ware, Handelsregel>>;
  /** Monat, in dem du zuletzt zwischen Kaufen, Verkaufen und Nichtstun gewechselt hast. So lange hält die Beraterin still. */
  regelSeit: Partial<Record<Ware, number>>;
  ansehen: number;
  /** Geglättete Wirtschaftskraft und ihr Verlauf je Monat */
  kraft: number;
  verlauf: number[];
  /** Gemeldeter Platz in der Rangliste */
  rang: number;
  ziel: { was: Zielart; seit: number; bis: number; stand: number } | null;
  /** Ab diesem Monat darf ein neues Ziel gewählt werden */
  zielAb: number;
  /** Das letzte Ziel, geschafft oder nicht. In `land` steht es nicht gleich wieder zur Wahl. */
  zielZuletzt: Zielart | null;
  /** Zählt über die ganze Partie, damit sich Ziele messen lassen */
  zaehler: { ausfuhr: number; gueter: number; stufen: number; /** Geräumte Trümmer */ geraeumt: number };
  ereignis: Vorfall & { bis: number } | null;
  /** Angekündigt, aber noch nicht da: `ab` ist der Monat, in dem es so weit ist. */
  naht: Vorfall & { ab: number } | null;
  /** Frühester Monat für das nächste Ereignis */
  ereignisAb: number;
  /** Wie weit jedes Ereignis gereift ist. Bei 100 ist es reif. */
  reife: Partial<Record<Ereignisart, number>>;
  /** Nachgeschichten früherer Antworten */
  nachspiel: { art: Ereignisart; ab: number; bezirk: number }[];
  /** Was über Monate weiterwirkt: Raten, Zuschüsse und Haltungen. Gilt von `ab` bis vor `bis`. */
  nachwirkung: { text: string; ab: number; bis: number; geld: number; stimmung: Partial<Record<Gruppe, number>>; /** Vom großen Werk, nicht aus einer Akte */ werk?: Werk }[];
  /** Schnapsideen in der Reihenfolge, in der du sie erlassen hast. Nur die letzte kann noch laufen. Fehlt vor der ersten. */
  schnaps?: Schnapslauf[];
  /** Vereine in der Reihenfolge ihrer Gründung, jeder höchstens einmal je Partie. Fehlt vor dem ersten. */
  vereine?: Vereinslauf[];
  /** Wer bei der Wahl gegen dich antritt. Nur in `land`, fehlt vor dem ersten Antritt und im freien Spiel. */
  gegner?: Gegenlauf;
  /** Deine Minister. Nur in `land`, fehlt vor dem ersten Befehl dazu und in alten Ständen. */
  kabinett?: Kabinett;
  /** Ab dem ersten Wahlsieg. Nur in `land`, fehlt in alten Ständen bis zum nächsten Monatswechsel und im freien Spiel. */
  amtszeit?: Amtszeit;
  /** Große Werke, höchstens drei. Nur das letzte kann noch im Bau sein. */
  werke?: Grosswerk[];
  /** Die eigene Armee, ab dem Ja */
  wehr?: Wehr;
  /** Der Sportplatz auf dem Feld, das für eine Kaserne vermessen war, links oben. Nur im freien Spiel, davor steht das Feld in `amtszeit`. */
  sportplatz?: number;
  /** Eine Seite im Geschichtsbuch je Amtszeit, die älteste zuerst */
  urteile?: Urteil[];
  /** Was sich die Figuren gemerkt haben, das Älteste zuerst */
  gedaechtnis: Partial<Record<Figur, Erlebnis[]>>;
  /** Leserbrief, der auf eine Antwort wartet, und der Monat, ab dem der nächste kommt */
  brief: { art: Briefart; bezirk: number; nr: number; bis: number } | null;
  briefAb: number;
  /** Befristete Änderungen am Arbeitstempo */
  sonder: { mehr: number; bis: number; text: string; werk?: Werk }[];
  /** Anteil an Kohle und Öl, den die Kraftwerke außerhalb der Karte zuletzt bekommen haben */
  brennstoff: number;
  plan: Plan | null;
  taten: { monat: number; text: string }[];
  /** Ab diesem Monat schlägt der Bot dem Spieler wieder einen Vertrag vor */
  angebotAb: number;
  /** Letzte Nothilfe je Art: wann, wie viel und wann zuletzt gemeldet */
  hilfe: Partial<Record<Hilfsart, { monat: number; menge: number; gemeldet: number; /** Monate in Folge */ folge: number }>>;
}

/** Ein Ereignis an einem Ort. `bezirk` -1 = das ganze Land, `ort` steht beim Absender, `weil` nennt die stärksten Gründe. */
export interface Vorfall { art: Ereignisart; bezirk: number; ort: string; weil: Lagewert[] }
/** Ein Verein von der Gründung bis zu seinem großen Tag. `stand` läuft von -30 bis 100, ab 60 füllt er einen Marktplatz. `vormonat` ist der Stand davor. */
export interface Vereinslauf {
  art: Vereinsart;
  seit: number;
  stand: number;
  vormonat: number;
  /** Monat, in dem er geschrieben hat */
  brief?: number;
  /** Wie es ausging: eine eigene Akte, ein Bündnis mit dem Gegner oder gar nichts. Danach ändert er sich nicht mehr. */
  ende?: 'gross' | 'buendnis' | 'schlaeft';
  /** Monat, in dem seine Akte auf dem Tisch lag, der Bezirk dazu, -1 = im ganzen Land, und die Nummer deiner Antwort */
  da?: number;
  bezirk?: number;
  wahl?: number;
}
/** Eine erlassene Schnapsidee. Sie läuft, bis ihr Nachspiel beantwortet ist. */
export interface Schnapslauf {
  was: Schnapsidee;
  seit: number;
  /** Monat, in dem das Nachspiel auf dem Tisch lag, welches es wurde und in welchem Bezirk, -1 = im ganzen Land */
  da?: number;
  nach?: Ereignisart;
  bezirk?: number;
  /** Monat und Nummer deiner Antwort darauf */
  ende?: number;
  wahl?: number;
}
export interface Erlebnis { art: Ereignisart; wahl: number; monat: number; /** Die Bedenkzeit lief ab, du hast nie geantwortet. */ verpasst?: true; /** Ein Minister hat geantwortet, nicht du. */ amt?: Amt }

export interface Vorwurf {
  art: Vorwurfsart;
  /** Versprechen, Steuer, Figur oder Schnapsidee, um die es geht */
  was?: Versprechen | Steuer | Figur | Schnapsidee;
  /** Monat, in dem es geschah, und die Zahl am Tag des Antritts */
  war: number; damals: number;
  /** Monat, in dem er erledigt war. Das bleibt so, auch wenn das Problem wiederkommt. */
  weg?: number;
  /** Im Radio zugegeben. Seitdem wirkt er nur noch halb. */
  zu?: true;
}
/** Eine Rede im Monat `monat`. `leer`: Du warst im Monat davor da. `beantwortet`: Du bist danach hingefahren. */
export interface Station { bezirk: number; monat: number; leer?: true; beantwortet?: true }
/** Dein Auftritt im Radio. Fragen und Belege stehen fest, sobald du das Studio betrittst. `antworten`: 0 mit Beleg oder ausweichen, 1 zugeben, 2 dick auftragen */
export interface Duell { fragen: Duellfrage[]; belege: boolean[]; antworten: number[]; /** Zustimmung, als du das Studio betreten hast. Fehlt in älteren Ständen */ vorher?: number; /** Du hast die Staatssekretärin geschickt oder gar nicht geantwortet. */ vertreten?: true; /** Die Presse hat nachgerechnet. */ geprueft?: true }
/** Wer bei der Wahl im Monat `wahl` gegen dich antritt. Bleibt bis zum nächsten Antritt stehen. */
export interface Gegenlauf {
  wahl: number; partei: Oppositionspartei; seit: number;
  vorwuerfe: Vorwurf[];
  versprechen?: { gesetz: Gesetz; stufe: number };
  reise: Station[];
  /** Fehlt, bis du die Einladung beantwortest oder ihr Monat vorbei ist */
  duell?: Duell;
  /** Stimmung der drei Gruppen am Wahltag, der Maßstab für den nächsten Antritt */
  stimmung?: Record<Gruppe, number>;
  /** Mit deinem Sieg endete der Groll ihrer Partei */
  versoehnt?: true;
}

/** Was seit dem ersten Wahlsieg gilt. Entsteht am Wahltag und bleibt über alle weiteren Siege. */
export interface Amtszeit {
  /** 2, 3, … */
  nr: number;
  /** Monat dieses Wahlsiegs und des ersten. In alten Ständen ist `erste` der Monat, in dem sie wieder geladen wurden. Daran hängen die Wünsche. */
  seit: number; erste: number;
  /** Fertige Wohnhäuser am Tag des ersten Sieges. Was danach dazukommt, hat einen Garten, siehe NEUBAU. Fehlt in alten Ständen bis zum ersten Monatswechsel. */
  haeuser?: number;
  /** Die großen Fragen, jede einmal je Partie. `ab`: Monat der Ankündigung, `wahl` und `da`: deine Antwort und ihr Monat */
  themen: { was: Amtsthema; ab: number; wahl?: number; da?: number }[];
  /** Weitere große Akten, die in dieser Amtszeit bei dir lagen */
  akten: number;
  /** Deine letzte Antwort je Akte. Verpasste zählen nicht. */
  antworten: Partial<Record<Ereignisart, number>>;
  /** Die höchste Stufe, die es von einem Gesetz je gab, und seit wann. `vorher`: was von der Freude über die Stufe davor noch übrig war */
  dank: Partial<Record<Gesetz, { stufe: number; seit: number; vorher?: number }>>;
  /** Das Versprechen der letzten Wahl, sein Messwert an dem Tag, an dem du es gabst, ob es am Wahltag gehalten war und wann es noch einmal geprüft wird */
  wort?: { was: Versprechen; stand: number; bis: number; hielt: boolean };
  /** Was du seit dieser Wahl versprochen und gehalten hast. Jedes gibt es je Amtszeit einmal. */
  gehalten?: Versprechen[];
  /** Teuerster offener Vorwurf der letzten Wahl */
  lehre?: { art: Vorwurfsart; was?: string };
  /** Vermessenes Feld bei Bremen, links oben. Daraus wird die Kaserne oder ein Sportplatz. */
  vermessen?: number;
  /** Wer gegen dich verloren hat, mit Wiederholung */
  geschlagen: Oppositionspartei[];
  /** Ab der dritten Amtszeit: Baustufen, Ziele und gehaltene Worte, vorher 0 */
  erfolge: number;
}
export interface Grosswerk {
  was: Werk; seit: number;
  /** Links oben, -1 bei der Autobahn */
  feld: number;
  /** Bezahlte Monatsraten, 0 bis 40, und ihre Summe in Geld */
  stand: number; bezahlt: number;
  /** Monat, in dem jede Stufe fertig wurde */
  stufen: number[];
  /** Monate in Folge ohne Baufortschritt */
  ruht: number;
  /** Du hast den Bau angehalten. */
  halt?: true;
  /** Monat der letzten Rate */
  fertig?: number;
  /** Wer das Band durchgeschnitten hat. Gesetzt heißt eingeweiht. */
  redner?: Redner;
}
export interface Wehr {
  /** Monat der Antwort und Zustimmung der Westmächte an diesem Tag, 0 bis 100 */
  ja: number; westen: number;
  form: Wehrform;
  /** 0 bis 3. Eine Division sind im Feldzug vier Verbände. */
  divisionen: number; soll: number;
  /** Monat der nächsten Aufstellung */
  naechster: number;
  /** Summe bisher, in Geld */
  ausgaben: number;
  /** Kaserne, links oben, -1 = kein Platz auf der Karte */
  feld: number;
  halt?: true;
}
/** Was über eine Amtszeit im Geschichtsbuch steht. `anteil` ist beim Sturz null, `bestand` sind die Zahlen am letzten Tag. */
export interface Urteil {
  nr: number; von: number; bis: number;
  titel: Urteilstitel;
  gruende: { text: string; monat: number; ton: 'gut' | 'schlecht' }[];
  ende: 'sieg' | 'abwahl' | 'sturz';
  anteil: number | null;
  bestand: Bestand;
}

/** Das Kabinett. Fehlt ein Amt in `stuehle`, ist der Stuhl leer, und du machst dort alles selbst. */
export interface Kabinett {
  mitreden: Mitreden;
  stuehle: Partial<Record<Amt, Minister>>;
  /** Monate, in denen eine Akte zu dir kam, die auf die Obergrenze zählt, höchstens 30 Monate zurück. `letzte` zählt jede. */
  akten: number[];
  letzte: number;
  /** Wem die angekündigte Akte gehört. `selbst`: Das hast du bestimmt und nicht die Regel. Eine offene Akte liegt immer bei dir. */
  akte: { art: Ereignisart; an: 'dir' | Amt; selbst?: true; verschoben?: true } | null;
  /** Alt oder neu: deine Antwort auf die Grundsatzfrage, der Monat, in dem sie zuerst anstand, und Städte, die du dir vorbehältst */
  staedte: { stil: Stadtstil | 'frei' | 'selbst' | null; seit?: number; behalten: string[] };
  /** Was deine Leute getan haben, das Neueste vorn */
  buch: Bucheintrag[];
  /** Monat des letzten Lageberichts */
  bericht: number;
  /** Monat der Sitzung zum Lohnstreit. Fehlt, solange es keine gab */
  sitzung?: number;
  /** Wer schon einmal hier saß. Er kommt vor der nächsten Wahl nicht wieder. */
  fort: { wer: MinisterNr; amt: Amt; monat: number; warum: 'entlassen' | 'ruecktritt' }[];
  /** Wer zuletzt was gebaut, gesetzt oder beschlossen hat, höchstens zwölf Monate zurück: `haus:12`, `steuer:lohn`, `handel:kohle`, `gesetz:rente`, `besuch` */
  hand: { was: string; wer: 'dir' | Amt; monat: number; /** Bei Steuern, Handelsregeln und Gesetzen: der Stand davor und danach. Nur was dahin zurückführt, wirft es um. */ von?: number; nach?: number }[];
}
export interface Auftrag { was: Aufgabe; seit: number; bis: number; /** Messwert am ersten Tag */ stand: number; /** So viele Vorhaben waren da schon getan. Von hier an gehört jedes zweite der Aufgabe. */ getan?: number; /** So viele davon haben ihr schon geholfen */ fuer?: number; /** Seit diesem Monat stimmt der Stand, der erst noch halten muss. */ voll?: number; bezirk?: number }
export interface Minister {
  wer: MinisterNr; seit: number; abgabe: Abgabe;
  /** 0 bis 100 */
  treue: number;
  /** Die letzten Gründe, der jüngste vorn */
  gruende: { monat: number; art: Treuegrund; text: string; wert: number }[];
  /** Angesparte Arbeitskraft und erledigte Vorhaben */
  kraft: number; getan: number;
  richtlinien: Richtlinie[];
  aufgabe: Auftrag | null;
  /** Ab wann die nächste Aufgabe geht und wann jede zuletzt zu Ende war */
  aufgabeAb: number; fertig: Partial<Record<Aufgabe, number>>;
  /** Nur bei „Frag mich“: was er vorhat, und bis wann er wartet */
  frage: { aktion: Aktion; text: string; grund: string; geld: number; bis: number; /** Bringt die Aufgabe voran */ hilft?: true } | null;
  /** Was du abgelehnt hast, und bis wann er nicht wieder fragt */
  nein: { was: string; bis: number }[];
  /** Monat des letzten Erfolgs, am Anfang der Tag der Ernennung */
  erfolg: number;
  /** Verlorene Sitzungen in Folge, Monate in Folge ohne bezahlbares Vorhaben, Monate, in denen du etwas umgeworfen hast */
  niederlagen: number; klamm: number; umgeworfen: number[];
  /** Monat der letzten Interna */
  interna?: number;
  /** Fehlt, solange die Bedingung offen ist. `satz`: der Steuersatz, auf den sie sich bezieht */
  bedingung?: 'gehalten' | 'gebrochen'; satz?: number;
  /** Das Geheimnis ist heraus. */
  bekannt?: true;
  /** Was im Notgroschen liegt */
  dose?: number;
}
export interface Bucheintrag {
  monat: number; amt: Amt; wer: MinisterNr;
  art: 'vorhaben' | 'akte' | 'aufgabe' | 'treue' | 'person' | 'stadt';
  text: string; grund?: string;
  /** -1 = kein Ort */
  feld: number; geld?: number;
  /** Bei Aufgaben, ob sie geschafft ist. Bei Akten, welche Antwort. `sechste`: Sie war ernst, aber du hattest schon genug auf dem Tisch. */
  gut?: boolean; akte?: { art: Ereignisart; wahl: number; sechste?: true };
}

/** Ein Eintrag im Geschichtsbuch der Partie. Wichtiges bleibt, wenn es voll ist. */
export interface Chronikeintrag { nr: number; monat: number; text: string; art: 'schlagzeile' | 'wende' | 'entscheidung' | 'verein'; bezirk: number; wichtig: boolean; /** Ob es die Stimmung hebt oder drückt. „keiner“ berichtet nur, etwa eine Umfrage. */ ton: 'gut' | 'schlecht' | 'beides' | 'keiner'; /** Welche Schlagzeile das war, und worum es ging: das Versprechen, „schwer“ bei großer Not oder „teil“ bei einem Frieden, der nicht alles brachte */ anlass?: Anlass; was?: Versprechen | 'schwer' | 'teil'; /** Diese Entscheidung traf ein Minister. */ wer?: MinisterNr }

/** Zahlen eines Tages, damit sich Januar 1950 mit heute vergleichen lässt */
export interface Bestand { monat: number; truemmer: number; /** Trümmerfelder je Stadt, wie in STAEDTE sortiert. Leer in `europa` */ ruinen: number[]; /** Wohnhäuser je Stufe */ wohnungen: number[]; einwohner: number; suchende: number; nahrung: number; kohle: number; gueter: number; strom: number; zustimmung: number }

/** [Ursache, Wirkung auf den Zielwert] */
export type Grund = [string, number];

export interface Politik {
  /** Landeswerte: Schnitt der Bezirke nach Einwohnern. Nur `fasseZusammen` in stimmung.ts schreibt sie. */
  stimmung: Record<Gruppe, number>;
  gruende: Record<Gruppe, Grund[]>;
  zustimmung: number;
  /** Zustimmung der letzten Monate, neueste zuletzt */
  verlauf: number[];
  /** Versorgung mit Gütern, 0 bis 1 */
  gueter: number;
  gesetze: Record<Gesetz, number>;
  /** Anteil der Kosten aller Gesetze, den die Kasse zuletzt bezahlen konnte, 0 bis 1. Was nicht bezahlt wird, wirkt nicht. */
  bezahlt: number;
  /** Geltende Stufe davor und Monat der Änderung, damit die Wirkung langsam anläuft */
  wechsel: Partial<Record<Gesetz, { von: number; seit: number }>>;
  /** Monat, bis zu dem ein Gesetz nicht erneut verhandelt wird */
  gesperrt: Partial<Record<Gesetz, number>>;
  sitze: Record<Partei, number>;
  antrag: Antrag | null;
  zusagen: { partei: Partei; gesetz: Gesetz; stufe: number; bis: number }[];
  /** Monat, bis zu dem eine Partei wegen gebrochener Zusagen grollt */
  groll: Partial<Record<Partei, number>>;
  redeAb: number;
  /** `stand` zählt, was beim Versprechen schon geschafft war. */
  versprechen: { was: Versprechen; bis: number; stand: number; /** Im Wahlkampf gegeben: Dann zählt es doppelt. */ wahl: boolean } | null;
  /** Dein abgerechnetes Wahlversprechen. Steht nur im Monat vor der Wahl da, am Wahlabend übernimmt es die Amtszeit. */
  wahlwort?: { was: Versprechen; stand: number; hielt: boolean };
  /** Monat der letzten Wahl, vor der du dich zu einem Versprechen geäußert hast */
  wahlrede: number;
  /** 0 bis 1. Wer Versprechen bricht, dem glaubt man weniger. */
  glaubwuerdig: number;
  /** Monat der nächsten Wahl */
  wahl: number;
  letzteWahl: Wahlergebnis | null;
  /** Ab diesem Monat kannst du wieder einen Bezirk besuchen. */
  besuchAb: number;
  /** Monate in Folge am Rand des Umsturzes */
  gefahr: number;
  zeitung: Ausgabe[];
  /**
   * Nächster Lagebericht, zuletzt behandelte Themen und wie oft jeder Anlass schon gedruckt wurde. In `zaehler` stehen außerdem `brief-…` (wie oft), `anzeige-…`, `welt-…` und `radio-…` (Monat, in dem die Zeile dran war), `zuletzt-…` (Monat einer Schlagzeile, die je Streit oder Krieg nur einmal kommt),
   * `ernst` (Monat der letzten Antwort auf ein ernstes Ereignis), `selbst`, `versaeumt` und `minister` (Akten, die du beantwortet oder liegen gelassen hast und die ein Minister beantwortet hat).
   */
  druck: { naechste: number; themen: Anlass[]; zaehler: Partial<Record<string, number>> };
}

/** `anteil` und `bezirke` in Prozent der Stimmen für die Regierung */
export interface Wahlergebnis {
  monat: number; anteil: number; bezirke: number[]; gewonnen: boolean;
  /** Woraus sich der Anteil zusammensetzt. Grundwert, alle Gründe, `unterwegs` und `tag` ergeben zusammen genau `anteil`. */
  rechnung: { grundwert: number; gruende: Grund[]; /** Was sich noch nicht herumgesprochen hat oder noch nachwirkt */ unterwegs: number; /** Was die Wahlbeteiligung verschoben hat. Nur bei knappem Stand nicht 0 */ tag: number };
  /** Was dagegen hilft, wo es am meisten gekostet hat. null, wenn nichts gekostet hat */
  lehre: string | null;
}

export interface Antrag {
  gesetz: Gesetz;
  stufe: number;
  /** Monat der Abstimmung */
  am: number;
  rede: boolean;
  zusagen: Partei[];
}

export interface Ausgabe {
  nr: number;
  monat: number;
  anlass: string;
  art: Anlass | 'gesetz' | 'entscheidung';
  /** Schlechte Nachricht für die Regierung */
  schlecht: boolean;
  /** Bezirk, um den es geht, -1 = das ganze Land */
  bezirk: number;
  texte: { blatt: Blatt; text: string }[];
  /** Anzeige neben den Nachrichten, reine Verzierung. Fehlt in älteren Ständen und wo nichts zu lachen ist. */
  anzeige?: Anzeigenart;
}

export interface Buch {
  zu: Record<Ware, number>;
  ab: Record<Ware, number>;
  steuern: Record<Steuer, number>;
  /** Was der Staat an Gütern verdient */
  verkauf: number;
  ausgaben: Record<Ausgabenart, number>;
  /** Abgaben der Regionen */
  regionen: number;
  /** Einnahmen aus Ausfuhr minus Kosten der Einfuhr */
  handel: number;
  einfuhr: Record<Ware, number>;
  ausfuhr: Record<Ware, number>;
  /** Teil von `zu`, den niemand hergestellt hat: Spenden, Nothilfe und Waren aus Entscheidungen */
  fremd: Record<Ware, number>;
}

export interface Gebaeude {
  nr: number;
  staat: number;
  typ: GebaeudeTyp;
  feld: number;
  /** Vorhanden, solange gebaut wird. */
  bau: Baustelle | null;
  /** Weg vom Gebäude zum nächsten Lager, beide Enden eingeschlossen */
  pfad: number[];
  /** Ertrag des Standorts, 1 = 100 % */
  ertrag: number;
  /** Arbeitszeit am laufenden Arbeitsgang in Sekunden */
  arbeit: number;
  /** Rohstoffe für den laufenden Arbeitsgang sind verbraucht. */
  imGang: boolean;
  eingang: Mengen;
  ausgang: Mengen;
  /** Nummer des eigenen Trägers, wenn er unterwegs ist, sonst 0 */
  traeger: number;
  /** Eigener Name, etwa der einer Stadt */
  name?: string;
  /** Was beim Bau bezahlt wurde. Fehlt bei allem, was am ersten Tag schon stand. */
  bezahlt?: { geld: number; kosten: Mengen };
  /** Nur Wohnhäuser: Stufe 1 bis 3, siehe WOHNEN */
  stufe?: number;
  /** Nur Wohnhäuser: Über 0 gute Monate in Folge, unter 0 schlechte */
  guete?: number;
  /** Nur Regierungssitz und Rathäuser in `land`: alt oder neu aufgebaut. Fehlt, bis entschieden ist. `seit` und `bis` sind Monate. */
  innenstadt?: { stil: Stadtstil; seit: number; bis: number; fertig: boolean };
}

export interface Baustelle {
  /** Bezahlt, liegt aber noch im Lager */
  offen: Ladung[];
  /** Schon angekommen */
  geliefert: number;
  gesamt: number;
  /** Sekunden bis zum nächsten Träger */
  warten: number;
  /** Geleistete Bauzeit in Sekunden */
  zeit: number;
}

export interface Ladung {
  ware: Ware;
  menge: number;
}

export interface Traeger {
  nr: number;
  staat: number;
  /** bau: bringt Material. betrieb: pendelt für einen Betrieb. rueckgabe: bringt Ware zurück ins Lager. */
  zweck: 'bau' | 'betrieb' | 'rueckgabe';
  /** Gebäude, für das er arbeitet */
  heim: number;
  /** Lager, von dem er kommt oder zu dem er geht */
  lager: number;
  zumLager: boolean;
  /** Felder in Gehrichtung */
  pfad: number[];
  /** Strecke auf dem Pfad in Feldern, 0 bis pfad.length - 1 */
  pos: number;
  last: Ladung[];
}

export interface Meldung {
  nr: number;
  monat: number;
  text: string;
  art: 'info' | 'gut' | 'warnung';
  staat: number;
  /** -1 = kein Ort */
  feld: number;
}

/** Alles, was ein Staat tun kann. Spieler und Bots nutzen genau diese Aktionen. */
export type Aktion =
  /** Alles rund um den Krieg auf der Karte, nur in `land` */
  | { art: 'krieg'; befehl: Kriegsbefehl }
  | { art: 'bauen'; typ: GebaeudeTyp; feld: number }
  | { art: 'abreissen'; gebaeude: number }
  /** Räumt alle Trümmer der Stadt, zu der dieses Trümmerfeld gehört, soweit das Geld reicht */
  | { art: 'raeumeStadt'; gebaeude: number }
  | { art: 'antrag'; gesetz: Gesetz; stufe: number }
  | { art: 'zurueckziehen' }
  /** Verspricht einer Partei für ihr Ja ein Gesetz, das sie will */
  | { art: 'zusage'; partei: Partei }
  | { art: 'rede' }
  /** `keines` heißt: Du gehst ohne Versprechen in die Wahl. */
  | { art: 'versprechen'; was: Versprechen | 'keines' }
  /** Neuer Satz in Prozent, gilt sofort */
  | { art: 'steuer'; was: Steuer; satz: number }
  /** Die Regierung fährt hin und hört zu. */
  | { art: 'besuch'; bezirk: number }
  /** Baut in der Heimatregion eines Staates ohne Karte */
  | { art: 'kernbau'; typ: GebaeudeTyp }
  | { art: 'projekt'; region: number; was: Projekt }
  /** null schaltet den Handel mit dieser Ware ab */
  | { art: 'handelsregel'; ware: Ware; regel: Handelsregel | null }
  /** Bietet einem Staat einen Liefervertrag an */
  | { art: 'vertrag'; mit: number; richtung: 'kaufen' | 'verkaufen'; ware: Ware; menge: number; preis: number }
  | { art: 'antworte'; angebot: number; ja: boolean }
  | { art: 'kuendige'; vertrag: number }
  | { art: 'staatsziel'; was: Zielart }
  | { art: 'entscheide'; wahl: number }
  /** Antwortet auf den offenen Leserbrief. null legt ihn weg. */
  | { art: 'leserbrief'; antwort: number | null }
  /** Erlässt eine Schnapsidee. Nur in `land` */
  | { art: 'schnapsidee'; was: Schnapsidee }
  /** Nur in `land`, einmal je Stadt und für immer */
  | { art: 'innenstadt'; stadt: string; stil: Stadtstil }
  /** Radioduell, nur in `land`. Runde 0 ist die Einladung: 0 schickt die Staatssekretärin, 1 geht hin. Danach Runde 1 bis 3 mit Antwort 0 bis 2 */
  | { art: 'duell'; runde: number; antwort: number }
  /* Das Kabinett, nur in `land` */
  | { art: 'ernenne'; amt: Amt; wer: MinisterNr }
  | { art: 'entlasse'; amt: Amt }
  | { art: 'abgabe'; amt: Amt; wie: Abgabe }
  | { art: 'richtlinie'; amt: Amt; was: Richtlinie; an: boolean }
  /** null nimmt die laufende Aufgabe zurück. `bezirk` nur bei Aufgaben mit Ort, sonst der, in dem es am schlechtesten steht */
  | { art: 'auftrag'; amt: Amt; was: Aufgabe | null; bezirk?: number }
  /** Antwort auf die Frage eines Ministers bei „Frag mich“ */
  | { art: 'ministerfrage'; amt: Amt; ja: boolean }
  /** Zieht die angekündigte Akte an dich oder überlässt die offene oder angekündigte dem Minister */
  | { art: 'akte'; an: 'dir' | 'minister' }
  /** Grundsatzfrage Alt oder neu, und einzelne Städte, die du dir vorbehältst */
  | { art: 'stadtfrage'; stil: Stadtstil | 'frei' | 'selbst' }
  | { art: 'stadtvorbehalt'; stadt: string; an: boolean }
  | { art: 'mitreden'; wie: Mitreden }
  /** Zweite Amtszeit: das große Werk beginnen, anhalten und einweihen, die eigene Armee aufstellen und anhalten */
  | { art: 'grosswerk'; was: Werk }
  | { art: 'werkHalt'; an: boolean }
  | { art: 'einweihung'; redner: Redner }
  | { art: 'armee'; form: Wehrform }
  | { art: 'wehrHalt'; an: boolean };

export type Ergebnis = { ok: true } | { ok: false; grund: string };
