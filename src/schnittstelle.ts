/**
 * Einzige Verbindung zwischen Spiellogik und Ansicht.
 *
 * Die Ansicht liest `karte()` und `lage()`, schickt Befehle und meldet mit `vergehe()`,
 * wie viel echte Zeit vergangen ist. Den Spielstand selbst bekommt sie nie in die Hand.
 * Änderungen an dieser Datei brauchen die Zustimmung von Claude und Grok.
 */
import {
  nochDeine, abrissProblem, alsText, arbeitskraefte, ausText, darfScherzen, besetzung, besetzungsauskunft, betriebstempo, bezirkslage, datum, eintraege, fuehreAus, gebaeudeVon, hausstufe, haltungen, istErfuellt, lage as lageVon, lebensstandard,
  landflaeche, monat, gesetzfaktor, neuePartie, neuland, noetig, pruefeBau, raumVon, rundweg, schritt, sekundenProMonat, spalte, STAEDTE, standortProblem, stellen, umfeld, wegauskunft, wohnraum, wunsch, zeile, FELDER,
  ausgabensumme, besterPlatz, besuchProblem, offenesWort, buerger, besuchswirkung, dringendstes, erstLaeden, landesanteil, profilVon, saldo, steuereinnahme, steuerfolgen, steuerProblem, steuersumme, streikgefahr, umfrage, ursachen, versprechenProblem, vorschau, stromsorge, stromzustand, wahlversprechen, wahlstand, wortfolgen, versprechenStand, neuanfang, kommtAn, umsturzIn, baukosten, erstattung, biergaerten, rakete, riesenzwerg, hausstil, stadtgesicht, stadtlagen, stadtruinen,
  type Aktion, type Ausgabe, type Bauvorschau, type Besetzungsauskunft, type Bezirk, type Bezirkslage, type Buerger, type Ende, type Ergebnis, type Gebaeude, type Grund, type Haltung, type Ladung, type Lage, type Meldung, type Neuland, type Partie, type Profil, type Rakete, type Riesenzwerg, type Staat, type Stadtgesicht, type Traeger, type Umfeld, type Umfang, type Vorschau, type Vorschlag, type Urteil as Amtsurteil, type Wahlstand, type Wegauskunft, type Zustand,
} from './logik';
import { NEUBAU } from './werte/amtszeit';
import { BAUMENUE, gebaeudeWerte, type GebaeudeTyp } from './werte/gebaeude';
import { STADTSTILE, STILLISTE, type Stadtstil } from './werte/innenstadt';
import { KARTENBREITE } from './werte/karte';
import { LANDRAT, VORAUSTEXTE } from './werte/rat';
import { fuelle } from './werte/themen';
import {
  GESETZLISTE, gesetzwerte, GRUPPEN, GRUPPENLISTE, PARLAMENT, PARTEIEN, PARTEILISTE, VERSPRECHEN, VERSPRECHENLISTE, WAHL, WAHLVERSPRECHEN,
  BESUCH, type Gesetz, type Gruppe, type Partei, type Stufe, type Versprechen,
} from './werte/politik';
import { AUSGABEN, AUSGABENLISTE, STEUERLISTE, STEUERREGEL, steuerwerte, type Steuer } from './werte/steuern';
import { STROM } from './werte/regionen';
import type { Schnapsidee } from './werte/schnapsideen';
import { SPIELER } from './werte/staaten';
import { WAREN, WARENLISTE, type Mengen, type Ware } from './werte/waren';
import { WESTDEUTSCHLAND } from './werte/westdeutschland';
import { BETRIEB, NOTHILFE, TRAEGER, type Hilfsart } from './werte/wirtschaft';
import { AUTOSPEICHERN_KRIEG, AUTOSPEICHERN_MONATE, SCHRITT_SEKUNDEN, TEMPI } from './werte/zeit';
import {
  armeefrage, armeenachtrag, beratung, dossier, eigenerPlatz, entscheidungen, handelsansicht, heimat, landauswahl, landberatung, pruefeVertrag, regionsauskunft, stromlage, uebernimmHandelsrat, versprechensfolgen, schnapsansicht, stadtpost, vorschlaege, weltansicht, weltkarte, zahlDerStaaten, zielstand,
  type Armeefrage, type Beratung, type Dossier, type Entscheidung, type Folge, type Handelsansicht, type Regionsauskunft, type Schnapsansicht, type Stadtpost, type Vertragsentwurf, type Weltansicht, type Weltkarte, type Zielstand,
} from './weltsicht';

import { gegner, kundgebung, type Gegenkandidat, type Kundgebung } from './gegnersicht';
import { amtszeit, armeefeld, einweihung, urteile, wehr, werkangebot, werke, type Amtszeitansicht, type Armeefeld, type Einweihung, type Wehransicht, type Werkangebot, type Werkbild } from './amtszeitsicht';
import { kriegssicht, type Kriegssicht } from './feldzugsicht';
import { streitsicht, type Streitsicht } from './streitsicht';
import { kabinett, type Kabinettsansicht } from './kabinettsicht';
import { mithilfe, sorge, type Sorge } from './sorgensicht';
import { geltende, kuriosstand, umzug, type Kuriositaet, type Umzug } from './kuriosesicht';
import { ampel, chronik, faeden, leserbrief, vergleich, wahlabend, warum, zeitleiste, type Wahlabend, type Ampelwert, type Chronikzeile, type Leserbrief, type Termin, type Vergleich, type Warum, type Wertfrage } from './lagesicht';

export type { Ausgabe, Ende, Gesetz, Grund, Gruppe, Haltung, Partei, Steuer, Versprechen };
export { PARTEIEN } from './werte/politik';
export { BLAETTER } from './werte/presse';
export { fuelle, imBezirk, inMonaten } from './werte/themen';
export type { Besetzungsauskunft, Bezirk, Bezirkslage, Umfang, Wegauskunft };
export type { Ergebnis, GebaeudeTyp, Ladung, Lage, Mengen, Meldung, Neuland, Ware };
export { datum, millionen } from './logik';
/** Fassung der Spielstände. Stände mit einer anderen Zahl lassen sich nicht laden. */
export { VERSION as STANDFASSUNG } from './logik';
export { GELAENDE, ROHSTOFF } from './werte/karte';
export { AUTOSPEICHERN_KRIEG, AUTOSPEICHERN_MONATE, TEMPI, WAREN, WARENLISTE };
export type * from './weltsicht';
export type { Ampelwert, Chronikzeile, Kernwert, Leserbrief, Termin, Terminart, Vergleich, Vergleichszeile, Wahlabend, Wendepunkt, Warum, Warumzeile, Wertfrage, Zustand } from './lagesicht';
export type { Buerger, Wahlstand } from './logik';
import { satire, type Satire } from './satiresicht';
import { vereinsregister, type Vereinsregister } from './vereinssicht';
export { OHNE_SATIRE, type Anzeigentext, type Plakat, type Satire } from './satiresicht';
export type { Registerzeile, Vereinspost, Vereinsregister } from './vereinssicht';
/** Ganze Prozent, die knapp unter der Hälfte nie auf 50 gerundet werden. Bitte überall nehmen, wo Zustimmung als Zahl steht. */
export { ganzeProzent, zehntelProzent } from './logik';
/** Setzt „…“ um einen Text und macht Anführungszeichen darin einfach. Bitte überall nehmen, wo ein fertiger Text zitiert wird. */
export { zitat } from './werte/themen';
export { staatsauswahl, staerkewirkung } from './weltsicht';
export { FLAGGENFARBEN, MUSTER, STAERKEN, STAERKENLISTE, STAERKEREGEL, ZEICHEN, type Flagge, type Landschaft, type Muster, type Offen, type Staerke, type Zeichen } from './werte/welt';
export { VERTRAG } from './werte/handel';
/** Name und Amt der Beraterin in `land` */
export { BERATERIN, SORGE } from './werte/rat';
export { WAHL };
export type { Sorge } from './sorgensicht';
export type { Handelsregel, Profil, Rakete, Riesenzwerg } from './logik';
export type { Stadtgesicht, Stadtstil };
export { STILLISTE };
export { SCHNAPSORTE, type Schauplatz, type Schnapsgruppe, type Schnapsidee, type Schnapsort } from './werte/schnapsideen';
export type { Kuriositaet, Umzug } from './kuriosesicht';
export type { Duellansicht, Duellantwort, Gegenkandidat, Gegenstation, Gegenversprechen, Kundgebung, Nachspiel, Redetermin, Vorwurfsansicht } from './gegnersicht';
/** Feste Worte rund um die Gegenkandidatur: Überschriften, Knöpfe, Stempel. Platzhalter füllt `fuelle`, oft mit `gegnerworte`. */
export { DUELLRAHMEN, GEGNERRAHMEN, gegnerworte, type Duellfrage, type Vorwurfsart } from './werte/gegnertexte';
/** Feste Worte rund um den Kabinettstisch. Fürwörter für `fuelle` gibt `ministerworte`. */
export { AKTE, ALTNEU, AUFGABE, BERICHT, BEWERBER, ENTLASSEN, LEISTE, ministerworte, REGLERTEXT, SCHRITTE_NEU, SITZUNG, STUFEN, TISCH, treuewort, WAHLABEND, ZUSTAENDIG, type Bewerber } from './werte/kabinetttexte';
export type { Duellausgang, Urteil as Amtsurteil } from './logik';
export type { Amtszeitansicht, Armeefeld, Einweihung, Stufenstoff, Wehransicht, Werkangebot, Werkbild, Wunschzeile } from './amtszeitsicht';
/** Texte und Listen rund um die zweite Amtszeit: Buch, großes Werk, Wunschzettel, Armee */
export { AMTSTHEMEN, ANTRITT, DANK, EINWEIHUNG, REDNERLISTE, WEHR, WEHRFORMEN, WERKLISTE, WERKREGEL, WERKGELD, WERKTEXTE, WUNSCHLISTE, WUNSCHZETTEL, type Amtsthema, type Redner, type Wehrform, type Werk, type Wunsch } from './werte/amtszeit';
export { ARMEEBLATT, ARMEEFELD, ARMEEZEILE } from './werte/armeetexte';
export { URTEILE, URTEILSREGEL, URTEILSTEXTE, urteilswerte, type Urteilstitel } from './werte/urteile';
export type { Angebot, Blase, Kabinettsansicht, Lagebericht, Laune, Sitzungsansicht, Stuhlansicht, Treuefolge, Urteil } from './kabinettsicht';
/** Personen, Ämter und Regler in Zahlen und Namen. Lebensläufe und Sprüche stehen in `werte/kabinetttexte.ts`. */
export { AEMTER, AMTLISTE, AUFGABEN, MITREDENLISTE, MINISTER, MINISTERLISTE, ministerwerte, RICHTLINIEN, WERTNAMEN, type Abgabe, type Amt, type Aufgabe, type MinisterNr, type Ministerwerte, type Mitreden, type Richtlinie, type Wert as Ministerwert } from './werte/kabinett';
export type { Vereinsart } from './werte/scherz';
export { ganzerText, KURIOSLISTE, KURIOSTEXTE, kurioswerte, type Kuriosort, type Kuriosum, type Kurioszeile } from './werte/kuriositaeten';
export { profilProblem as pruefeProfil } from './logik';

export type Tempo = (typeof TEMPI)[number];

/* ---------- Was die Ansicht zu sehen bekommt ---------- */

export interface Stadt { name: string; feld: number; x: number; y: number; /** Nummer des Bezirks */ bezirk: number; sitz: boolean }

/** Der Wiederaufbau einer Stadt gegenüber dem ersten Tag */
export interface Stadtstand { name: string; feld: number; bezirk: number; /** Trümmerfelder am ersten Tag, heute und dazwischen geräumt */ damals: number; ruinen: number; geraeumt: number; haeuser: number; /** Siedlungshäuser und besser */ besser: number; /** „3 von 8 Trümmerfeldern geräumt“ */ text: string; innenstadt: Innenstadtstand }
/** Alt oder neu aufbauen: erst liegen noch Trümmer, dann ist die Frage offen (Schlüssel `i-` und der Name der Stadt in `entscheidungen()`), dann wird gebaut, dann bleibt es so. `text` sagt es in einem Satz. */
export interface Innenstadtstand { stand: 'truemmer' | 'offen' | 'bau' | 'fertig'; stil: Stadtstil | null; text: string; /** Der Gruß aus der fertigen Stadt, sonst null */ post: Stadtpost | null }

/** Was von den Schnapsideen auf der Karte zu sehen ist. Billig genug, um es in jedem Bild zu fragen */
export interface Schnapslage {
  /** Die Idee, die gerade läuft, bis ihr Nachspiel beantwortet ist, und der Monat, in dem du sie erlassen hast */
  laeuft: { was: Schnapsidee; seit: number } | null;
  /** Der Gartenzwerg, der höher ist als das Rathaus. `feld` ist das Rathaus der Stadt. null, solange er nicht steht oder wenn er abgetragen ist */
  zwerg: Riesenzwerg | null;
  /** Von der Unterschrift an. `feld` ist das Rathaus der Stadt, bei der sie gebaut wird. */
  rakete: Rakete | null;
  /** Städte mit Festzelt, solange die Bierpreisbremse läuft. `feld` ist das Rathaus. */
  biergaerten: { stadt: string; feld: number }[];
}

/** Felder liegen zeilenweise: Feld = y * breite + x. */
export interface Karte {
  breite: number;
  /** Steigt bei jeder Änderung an Wegen, Gebäuden oder Gebiet. Nur dann neu zeichnen. */
  stand: number;
  /** Werte aus GELAENDE */
  gelaende: readonly number[];
  /** Werte aus ROHSTOFF */
  rohstoff: readonly number[];
  /** Bezirk je Feld, zählt in `lage().staat.bezirke`. -1 = Ausland */
  bezirk: readonly number[];
  /** Staatsnummer je Feld, -1 = niemand */
  besitz: readonly number[];
  /** 1 = Weg, auf einem Flussfeld eine Brücke */
  weg: readonly number[];
  /** Felder der Landstraßen zwischen den Städten, sie stehen auch in `weg`. Leer in `europa`. */
  strasse: readonly number[];
  /** Namen und Orte der Städte, die Hauptstadt zuerst. Leer in `europa`. */
  staedte: readonly Stadt[];
  /** Gebäudenummer je Feld, 0 = frei */
  bebaut: readonly number[];
  /** Felder unter dem großen Werk, der Kaserne oder dem Sportplatz. Dort wächst und steht sonst nichts. */
  belegt: readonly number[];
}

export interface GebaeudeAnsicht {
  nr: number;
  typ: GebaeudeTyp;
  /** Eigener Name, bei Wohnhäusern die Stufe, sonst der Name des Typs */
  name: string;
  /** Nur bei Wohnhäusern 1 bis 3, sonst null */
  stufe: number | null;
  staat: number;
  feld: number;
  x: number;
  y: number;
  /** Nur bei Baustellen, sonst null. Beide Werte 0 bis 1. */
  bau: { fortschritt: number; material: number } | null;
  /** Fortschritt des laufenden Arbeitsgangs, 0 bis 1. null, wenn gerade nichts läuft. */
  arbeit: number | null;
  /** Ein Satz für das Infofenster, mit Einstufung */
  lage: Lage;
  /** Woran es hängt, oder null, wenn alles läuft */
  wartegrund: string | null;
  /** Ertrag des Standorts, 1 = 100 % */
  ertrag: number;
  /** Weg zum Lager, beide Enden eingeschlossen */
  pfad: readonly number[];
  /** Waren, die gerade im Betrieb liegen */
  lager: { eingang: Mengen; ausgang: Mengen };
  /**
   * Alt oder neu aufgebaut, nur in `land`. Rathaus und Regierungssitz haben immer einen Stil, erst `offen`. Mit der Entscheidung steht er fest, und `bau` läuft von 0 bis 1, solange die Innenstadt entsteht.
   * Ein Wohnhaus bekommt den Stil seiner Stadt, sobald deren Innenstadt fertig ist. Alles andere: null
   */
  stil: Stadtgesicht | null;
}

export interface TraegerAnsicht {
  nr: number;
  staat: number;
  zweck: Traeger['zweck'];
  /** Position in Feldern mit Nachkommastellen, schon zwischen den Rechenschritten geglättet */
  x: number;
  y: number;
  /** Gehrichtung in Feldern: -1, 0 oder 1 */
  dx: number;
  dy: number;
  /** Leer, wenn er nichts trägt */
  last: readonly Ladung[];
  zumLager: boolean;
  /** Gebäude, für das er arbeitet, oder 0 */
  gebaeude: number;
}

export interface Uebersicht {
  startwert: number;
  umfang: Umfang;
  /** `anteil`: wie weit der laufende Monat ist, 0 bis 1 */
  zeit: { monat: number; anteil: number; datum: string; pause: boolean; tempo: Tempo };
  staat: {
    nr: number; name: string; farbe: string; geld: number; vorrat: Readonly<Record<Ware, number>>;
    einwohner: number; wohnraum: number; arbeitskraefte: number; stellen: number;
    /** Summe und Verteilung auf die Bezirke. `suchende` haben noch keine Wohnung. */
    suchende: number; bezirke: (Bezirk & Bezirkslage)[];
    /** 0 = alle satt, 1 = Hungersnot */
    hunger: number;
    /** 0 = alle Wohnungen warm, 1 = niemand kann heizen */
    kaelte: number;
    /** Mittlere Stufe der Wohnhäuser, 1 bis 3 */
    lebensstandard: number;
    /** Hinter der Regierung stehen so viele Prozent. */
    zustimmung: number;
    /** Veränderung gegenüber dem Vormonat */
    trend: number;
    /** Monate bis zur Wahl. Bedeutungslos, wenn `frei` gesetzt ist */
    wahlIn: number;
    /** Freies Spiel nach dem Ende: keine Wahlen, kein Wahlkampf, kein Umsturz mehr */
    frei: boolean;
    /** Läuft gerade ein Streik, ist einer angekündigt oder droht ein Umsturz? */
    unruhe: 'streik' | 'streikDroht' | 'umsturz' | null;
    /** Monate bis zum Umsturz, wenn alles bleibt, wie es ist. null = es droht keiner */
    umsturzIn: number | null;
    /** Anteil der besetzten Stellen, 0 bis 1 */
    besetzung: number;
    strom: { erzeugt: number; bedarf: number; /** 0 bis 1 */ deckung: number; /** Wie in der Ampel */ zustand: Zustand };
    /** Je Ware: was im laufenden Monat nach Plan im Lager dazukommt oder fehlt, Verbrauch, Heizen und Handel eingerechnet. Dieselben Zahlen wie im Handelsblatt. */
    imMonat: Readonly<Record<Ware, number>>;
    /** So viele Monate nach dem laufenden reicht der Vorrat noch. 0 = geht in diesem Monat aus, `WEIT` (24) = lange */
    reicht: Readonly<Record<Ware, number>>;
    /** Nothilfe zu Beginn dieses Monats: wer hilft, warum und womit. Meist leer. */
    hilfe: { von: string; text: string; was: Ware | 'geld'; menge: number }[];
    /** Platz in der Weltrangliste und Zahl der Staaten */
    platz: number; von: number;
    /** Ergebnis des letzten vollen Monats */
    vormonat: { /** Was in einem gewöhnlichen Monat übrig bleibt */ geld: number; /** Alle drei Steuern */ steuern: number; regionen: number; verkauf: number; handel: number; /** Laufende Ausgaben ohne Bauten */ unterhalt: number; zu: Readonly<Record<Ware, number>>; ab: Readonly<Record<Ware, number>> };
  };
  gebaeude: GebaeudeAnsicht[];
  traeger: TraegerAnsicht[];
  /** Gesetzt, wenn das Amt verloren ist. Mit `weiterspielen` geht es ohne Wahlen weiter. */
  ende: Ende | null;
  /** Älteste zuerst. Neu ist, was eine höhere `nr` hat als die zuletzt gezeigte. */
  meldungen: readonly Readonly<Meldung>[];
}

/** Alles, was über ein einzelnes Gebäude zu sagen ist */
export interface Auskunft {
  beschreibung: string;
  /** Lässt sich nicht abreißen */
  fest: boolean;
  /** Nur Trümmer: was das Räumen kostet und bringt. `stadt`: was in derselben Stadt noch liegt und was davon die Kasse heute hergibt, für den Befehl `raeumeStadt`. null in `europa` */
  raeumen: { geld: number; bringt: Mengen; stadt: { stadt: string; ruinen: number; bezahlbar: number; geld: number } | null } | null;
  /** Was ein Abriss oder ein abgebrochener Bau zurückbringt. null, wenn es hier nichts abzureißen gibt */
  erstattung: { geld: number; waren: Mengen } | null;
  arbeiter: number;
  /** Felder bis zum nächsten bewohnten Haus, Leistung danach (0,5 bis 1) und ein Satz dazu. null ohne Arbeiter. */
  arbeitsweg: Wegauskunft | null;
  /** Ob im Bezirk genug Arbeiter wohnen, als Anteil und als Satz. null ohne Arbeiter. */
  besetzung: Besetzungsauskunft | null;
  wohnraum: number;
  /** Über 0: liefert so viel Strom. Unter 0: braucht so viel. */
  strom: number;
  /** Radius des Gebiets in Feldern, 0 = keines */
  gebiet: number;
  /** Zahl der Betriebe, die hierher liefern. null, wenn es kein Lager ist. */
  kunden: number | null;
  /** Felder des Staates, nur beim Regierungssitz */
  land: number | null;
  /** Strecke zum Lager in Feldern */
  weg: number;
  material: { da: number; gesamt: number } | null;
  betrieb: {
    /** null, wenn der Betrieb keinen besonderen Standort braucht */
    ertrag: number | null;
    /** Sekunden je Arbeitsgang beim jetzigen Tempo, null = steht still */
    dauer: number | null;
    /** Sekunden, die der Träger hin und zurück braucht */
    rundweg: number;
    eingang: { ware: Ware; menge: number; da: number; platz: number }[];
    ausgang: { ware: Ware; menge: number; da: number; platz: number }[];
  } | null;
  /** Der eigene Träger, wenn er unterwegs ist */
  traeger: { last: readonly Ladung[]; zumLager: boolean } | null;
}

export interface Abstimmungslage { haltungen: Haltung[]; ja: number; noetig: number }

export interface GruppenAnsicht { nr: Gruppe; name: string; /** Anteil an den Menschen, 0 bis 1 */ anteil: number; wert: number; /** Das Wichtigste zuerst, mit der Wirkung auf die Stimmung */ gruende: readonly Grund[] }

export interface BezirkAnsicht {
  nr: number; name: string; einwohner: number;
  /** Menschen ohne Wohnung und ohne Arbeit, ganze Zahlen */
  suchende: number; arbeitslose: number;
  zustimmung: number;
  /** Veränderung gegenüber dem Vormonat */
  trend: number;
  gruppen: GruppenAnsicht[];
  /** Das dringendste Problem als Satz, dazu was hilft und wen es am meisten trifft. null, wenn nichts drückt. */
  problem: { text: string; hilft: string; gruppe: string } | null;
  /** `in` = Monate bis zum Beginn, 0 heißt: Es wird gestreikt. `noch` = Monate bis zum Ende */
  streik: { gruppe: string; in: number; noch: number; text: string } | null;
  /** Hier staut sich Ärger an: wann ein Streik angekündigt wird, wenn die Stimmung so bleibt. null, wenn es ruhig ist */
  gaerung: string | null;
  /** Warum du gerade nicht hinfahren kannst, oder null */
  besuch: string | null;
}

export interface SteuerAnsicht {
  nr: Steuer; name: string; /** Wer sie zahlt, als Satz */ zahlt: string;
  satz: number; /** Üblicher Satz, bei dem niemand murrt */ ueblich: number; min: number; max: number; schritt: number;
  /** Monate, bis du sie wieder ändern darfst */
  ruhe: number;
  /** Geschätzt im Monat beim jetzigen Satz */
  einnahme: number;
}
export interface Haushaltsansicht {
  steuern: SteuerAnsicht[];
  /** Der letzte volle Monat. Zeilen ohne Betrag fehlen. */
  einnahmen: { name: string; geld: number }[];
  ausgaben: { name: string; geld: number }[];
  /** Bauten und Entscheidungen des letzten Monats, zählen nicht zum Saldo */
  einmalig: { name: string; geld: number }[];
  /** Was in einem gewöhnlichen Monat übrig bleibt */
  saldo: number;
}
/** Was ein neuer Satz bringt und wen er trifft. Fragen kostet nichts. */
export interface Steuerprobe { /** Grund, aus dem es nicht geht, oder null */ problem: string | null; einnahme: number; /** Gegenüber heute, im Monat */ mehr: number; folgen: Folge[] }

export interface PolitikAnsicht {
  zustimmung: number;
  /** Ab so viel Prozent gewinnst du die Wahl. */
  noetig: number;
  verlauf: readonly number[];
  /** `frei`: Im freien Spiel wird nicht mehr gewählt, dann gelten `in` und `datum` nicht. */
  wahl: { in: number; datum: string; frei: boolean };
  gruppen: (GruppenAnsicht & { will: string })[];
  bezirke: BezirkAnsicht[];
  haushalt: Haushaltsansicht;
  /** Nur in den letzten Monaten vor der Wahl, sonst null. `bezirke` wie oben sortiert, `schwach` ist die Nummer des schwierigsten. */
  umfrage: { in: number; anteil: number; noetig: number; bezirke: readonly number[]; schwach: number; /** Nur bei knappem Stand: wie viele von 100 Anhängern und Gegnern hingehen, und die Verschiebung in Punkten */ beteiligung: Readonly<{ anhaenger: number; gegner: number; punkte: number }> | null; /** Je Gruppe die zwei stärksten Gründe: „Bauern −6: Getreidepreis“ */ gruende: Readonly<Record<Gruppe, readonly Grund[]>> } | null;
  letzteWahl: { datum: string; anteil: number; gewonnen: boolean; bezirke: readonly number[] } | null;
  /** Ein Besuch hebt die Stimmung in einem Bezirk um `wirkung`. `sperre` = Monate bis zur nächsten Reise */
  besuch: { kosten: number; wirkung: number; sperre: number; /** Darf gerade gescherzt werden? Dann gibt es dort Kuchen. */ kuchen: boolean };
  parteien: {
    nr: Partei; name: string; kurz: string; farbe: string; sitze: number;
    /** Gesetz, für das sich die Partei kaufen lässt */
    wunsch: string | null;
    /** Offene Zusage an diese Partei */
    schuld: { text: string; in: number } | null;
    grollt: boolean;
  }[];
  gesetze: {
    nr: Gesetz; name: string; frage: string; verfassung: boolean; stufe: number;
    stufen: { name: string; folgen: Folge[] }[];
    /** Monate, bis wieder darüber abgestimmt werden kann */
    sperre: number;
    /** Wie weit die Wirkung angelaufen ist, 0 bis 1 */
    anlauf: number;
  }[];
  antrag: (Abstimmungslage & { gesetz: Gesetz; stufe: number; text: string; in: number; rede: boolean; zusagen: readonly Partei[] }) | null;
  rede: { kosten: number; sperre: number };
  versprechen: { laufend: { titel: string; text: string; in: number; /** Was da ist und was nötig ist, als Satz */ stand: string; erfuellt: boolean; /** Was es kostet, wenn es dabei bleibt. Leer, wenn es erfüllt ist */ sonst: string } | null; angebot: { nr: Versprechen; titel: string; text: string; /** Wo du heute stehst, als Satz */ stand: string; erfuellt: boolean; /** Warum es gerade nicht geht, oder null */ problem: string | null }[]; /** Was ein Wort heute bringt und kostet: sofort, gehalten, gebrochen. Gilt für alle Angebote */ folgen: Folge[]; /** Monate bis zur Abrechnung, immer vor der Wahl */ frist: number; glaubwuerdig: number };
  /** Neueste zuerst */
  zeitung: readonly Ausgabe[];
}

export interface Bauprobe extends Bauvorschau {
  /** Nur bei Gebäuden, die Gebiet bringen */
  neuland: Neuland | null;
  /** Der Weg ist so weit, dass der Träger die Arbeit bremst. */
  bremst: boolean;
  /** Braucht einen besonderen Standort, `ertrag` ist also aussagekräftig */
  standort: boolean;
  /** Stadtbild, in dem ein Wohnhaus hier entsteht. null, solange über die Stadt nicht entschieden ist */
  stil: Stadtstil | null;
}

export interface Bauangebot {
  gruppe: string;
  typ: GebaeudeTyp;
  name: string;
  beschreibung: string;
  kosten: Mengen;
  geld: number;
  /** Was es ohne Gesetze kosten würde. null, solange beides gleich ist */
  sonst: { kosten: Mengen; geld: number } | null;
  /** Was nach dem ersten Wahlsieg für neue Wohnhäuser gilt. Was nicht `gut` ist, steht auch am Bauzeiger. */
  hinweise: readonly { gut: boolean; text: string }[];
  /** Reine Bauzeit in Sekunden bei Tempo 1 */
  bauzeit: number;
}

/* ---------- Was die Ansicht tun kann ---------- */

export type Befehl =
  | Exclude<Aktion, { art: 'bauen' | 'abreissen' }>
  /** Nach Niederlage oder Umsturz als neue Regierung ohne Wahlen weitermachen. Das Vertrauen ist zurück, ein Teil der Kasse nicht. */
  | { art: 'weiterspielen' }
  | { art: 'bauen'; typ: GebaeudeTyp; feld: number }
  /** Reißt ab. Bei einer Baustelle bricht der Befehl den Bau ab. */
  | { art: 'abreissen'; gebaeude: number }
  /** Stellt alle Handelsregeln so ein, wie der Berater es täte. */
  | { art: 'handelsrat' }
  | { art: 'pause'; an: boolean }
  | { art: 'tempo'; tempo: Tempo };

export interface Spiel {
  karte(): Karte;
  lage(): Uebersicht;
  /** Was sich in dieser Partie bauen lässt und was es heute kostet. Beim Wohnhaus hängt der Preis am Gesetz zum Wohnungsbau, also bei jedem Öffnen neu fragen. */
  bauangebot(): Bauangebot[];
  /** Prüft einen Bauplatz, ohne etwas zu ändern. `grund` ist null, wenn der Bau geht. */
  pruefeBau(typ: GebaeudeTyp, feld: number): Bauprobe;
  /** Alle Felder, die sich vom Standort her eignen. Kosten und Wege sind nicht geprüft, dafür geht es schnell. */
  bauplaetze(typ: GebaeudeTyp): number[];
  /** Der beste freie Platz nach Ertrag und Wegen, oder -1 */
  bestesFeld(typ: GebaeudeTyp): number;
  auskunft(gebaeude: number): Auskunft | null;
  politik(): PolitikAnsicht;
  /** Wo du für die nächste Wahl stehst, mit fertigem Satz („Dir fehlen noch 4 Punkte zum Wahlsieg.“). null, solange sie mehr als ein Jahr weg ist und nichts auf eine Niederlage hindeutet, und im freien Spiel */
  wahlstand(): Wahlstand | null;
  /** Was gerade am dringendsten ist, wenn sonst niemand etwas rät. null heißt: Es läuft. */
  sorge(): Sorge | null;
  /** Das Ergebnis der letzten Wahl zum Nachrechnen: Zeilen, die sich genau zum Anteil summieren, Kurve mit Wendepunkten und ein Satz für das nächste Mal. null vor der ersten Wahl. `nuechtern` heißt: Der Schalter „Satire“ ist aus. */
  wahlabend(nuechtern: boolean): Wahlabend | null;
  /** Wie weit der Wiederaufbau in jeder der zehn Städte ist. Leer in `europa` */
  staedte(): Stadtstand[];
  /** Gestalt der Welt. Ändert sich nie. */
  weltkarte(): Weltkarte;
  welt(): Weltansicht;
  region(nr: number): Regionsauskunft;
  handel(): Handelsansicht;
  dossier(staat: number): Dossier;
  /** Was der Partner heute zu diesem Vertrag sagen würde. Fragen kostet nichts. */
  pruefeVertrag(v: Vertragsentwurf): { ja: boolean; text: string; /** Geld im Monat, negativ beim Kaufen */ imMonat: number };
  /** Offene Fragen an den Spieler, die eiligste zuerst */
  entscheidungen(): Entscheidung[];
  ziel(): Zielstand | null;
  /** Nützlichste Schritte zuerst, nie leer */
  berater(): Beratung[];
  /** Die fünf Kernwerte Geld, Stimmung, Versorgung, Arbeit und Strom, immer in dieser Reihenfolge */
  ampel(): Ampelwert[];
  /** Woraus sich ein Wert zusammensetzt, das Stärkste zuerst, und was gegen das Schlechte hilft */
  warum(wert: Wertfrage): Warum;
  /** Alles, was in den nächsten zwölf Monaten ansteht, das Nächste zuerst */
  zeitleiste(): Termin[];
  /** Drei bis fünf offene Fäden als Sätze, etwa beim Beenden */
  faeden(): string[];
  /** Der erste Tag gegen heute */
  vergleich(): Vergleich;
  /** Schlagzeilen, Wendepunkte und eigene Entscheidungen, das Neueste zuerst */
  chronik(): Chronikzeile[];
  /** Ein Mensch aus diesem Haus, oder null, wenn dort niemand lebt oder arbeitet */
  buerger(gebaeude: number): Buerger | null;
  /** Die Schublade mit den Schnapsideen: Folgen, Stand und warum etwas nicht geht. null im Testlauf Europa */
  schnapsideen(): Schnapsansicht | null;
  /** Dasselbe für die Karte: was läuft, wo der große Zwerg steht, wann die Rakete startet */
  schnapslage(): Schnapslage;
  /** Easter Eggs, Fundstücke und Spuren, die gerade zu finden sind: Name, Text, Feld und Häuser. Leer im Testlauf Europa. Rechnet jedes Mal neu, also nicht in jedem Bild fragen. */
  kuriositaeten(): Kuriositaet[];
  /** Der Verein, der gerade seinen großen Tag hat und durch die Straßen zieht, oder null. Rechnet jedes Mal neu. */
  umzug(): Umzug | null;
  /** Ändert sich, sobald sich `kuriositaeten` oder `umzug` ohne neuen Monat und ohne neues Haus ändern können. Kostet fast nichts. */
  kuriosstand(): string;
  /** Der offene Leserbrief, oder null. Er eilt nicht und gehört nicht zu `entscheidungen()`. */
  leserbrief(): Leserbrief | null;
  /** Welche Vereine es gibt, wie groß sie sind und warum. Gehört zu den Regeln, nicht zum Schalter „Satire“. null, wenn es nichts zu zeigen gibt */
  vereinsregister(): Vereinsregister | null;
  /** Anzeigen, Radio und andere Späße. Reine Verzierung: Der Schalter „Satire“ blendet sie nur aus. */
  satire(): Satire;
  /** Wer vor der Wahl gegen dich antritt, was er dir vorwirft und wo er redet, oder null. `nuechtern`, wenn der Schalter „Satire“ aus ist. In der Not sind die Texte immer nüchtern. */
  gegner(nuechtern: boolean): Gegenkandidat | null;
  /** Wo gerade das Podest der Gegenseite steht, oder null. Rechnet jedes Mal neu. */
  kundgebung(nuechtern?: boolean): Kundgebung | null;
  /** Deine Minister, ihre Aufgaben, Fragen und der Lagebericht. null im Testlauf Europa. Rechnet jedes Mal neu, also nicht in jedem Bild fragen. */
  kabinett(): Kabinettsansicht | null;
  /** Die laufende Amtszeit ab dem ersten Wahlsieg: Ziel, Wünsche, Vereidigung. null in Europa, davor und im freien Spiel. Rechnet jedes Mal neu. */
  amtszeit(): Amtszeitansicht | null;
  /** Die drei Karten der Projektwahl. Leer, wenn gerade nichts zu wählen ist. Sucht die Bauplätze jedes Mal neu. */
  werkangebot(): Werkangebot[];
  /** Alle großen Werke für Karte und Auskunft, das älteste zuerst. Kostet fast nichts. */
  werke(): Werkbild[];
  /** Das fertige Werk, an dem noch ein Band hängt. Sonst null */
  einweihung(): Einweihung | null;
  wehr(): Wehransicht | null;
  /** Pflöcke, Sportplatz oder Kaserne auf der Karte. Kostet fast nichts */
  armeefeld(): Armeefeld | null;
  /** Westmächte, Stimmen und beide Wege zum Ja. null, bevor die Frage auf dem Tisch liegt, und sobald es eine Armee gibt */
  armeefrage(): Armeefrage | null;
  /** Das spätere Ja als Entscheidung, nach „Später“ oder „Nein“. Steht nicht bei `entscheidungen()`, denn es wartet auf niemanden */
  armeenachtrag(): Entscheidung | null;
  /** Eine Seite im Geschichtsbuch je Amtszeit, die älteste zuerst. Auch in Europa */
  urteile(): readonly Amtsurteil[];
  /** Der Krieg auf der Karte, für Bild und Bedienung. Typen stehen in `feldzugsicht.ts` */
  readonly krieg: Kriegssicht;
  /** Der Streit vor dem Krieg und was danach bleibt, siehe `streitsicht.ts` */
  readonly streit: Streitsicht;
  /** Region der eigenen Hauptstadt */
  heimat(): number;
  profil(): Profil;
  /** Wie das Parlament heute über dieses Gesetz abstimmen würde */
  pruefeAntrag(gesetz: Gesetz, stufe: number): Abstimmungslage;
  /** Was passieren würde, wenn diese Steuer diesen Satz hätte */
  pruefeSteuer(was: Steuer, satz: number): Steuerprobe;
  /** Grund, aus dem der Abriss nicht geht, oder null */
  pruefeAbriss(gebaeude: number): string | null;
  /** Abgelehnte Befehle ändern nichts und nennen einen deutschen Grund. */
  befehl(b: Befehl): Ergebnis;
  /** Einmal je Bild aufrufen, mit den echten Sekunden seit dem letzten Bild. */
  vergehe(sekunden: number): void;
  speichern(): string;
  /** Bei einem kaputten Stand läuft die bisherige Partie unverändert weiter. */
  laden(text: string): Ergebnis;
}

/** Längere Bildpausen (Tab im Hintergrund) werden nicht nachgeholt. */
const HOECHSTENS_SEKUNDEN = 0.25;

/** `land` ist Westdeutschland 1950 und der Normalfall. `europa` ist der Testlauf mit acht Staaten, dort zählt das Profil. */
export function neuesSpiel(startwert: number, profil: Profil = profilVon('westdeutschland'), umfang: Umfang = 'land'): Spiel {
  let p: Partie = neuePartie(startwert, umfang === 'land' ? { ...profil, land: 'westdeutschland' } : profil, umfang);
  let pause = false;
  let tempo: Tempo = 1;
  /** Spielzeit in Sekunden, die noch keinen ganzen Rechenschritt ergibt */
  let rest = 0;
  /** Zählt angenommene Befehle. */
  let befehle = 0;
  /** Der Berater rechnet nur neu, wenn sich etwas geändert hat oder ein paar Sekunden vergangen sind. */
  let merk: { fuer: string; /** Auch was ein Minister übernehmen könnte */ alle: Vorschlag[]; liste: Vorschlag[]; nach: number } = { fuer: '', alle: [], liste: [], nach: 0 };
  /** Ist der Strom rot und eilt nichts anderes, nennt sie ihn, auch wenn ein Minister dafür zuständig ist. */
  const mitStrom = (liste: Beratung[]): Beratung[] => {
    const sorge = liste.some(b => b.dringend || b.ziel?.art === 'bauen' && b.ziel.typ in STROM.erzeugung) ? null : stromsorge(p, SPIELER);
    if (!sorge) return liste;
    const feld = sorge.art === 'strom' ? besterPlatz(p, SPIELER, 'kraftwerk') : -1;
    const ziel: Beratung['ziel'] = sorge.art === 'brennstoff' ? { art: 'handel', ware: 'kohle' } : feld < 0 ? { art: 'staat', reiter: 'bezirke' } : { art: 'bauen', typ: 'kraftwerk', feld };
    const rat: Beratung = { text: sorge.text, grund: sorge.hilft, dringend: sorge.art !== 'imBau', fehlt: null, ziel, aktion: null };
    // Steht das nächste Kraftwerk schon im Bau, kommt erst, woran sich noch etwas ändern lässt.
    return rat.dringend ? [rat, ...liste.filter(b => b.aktion)].slice(0, LANDRAT.hoechstens) : [...liste.slice(0, LANDRAT.hoechstens - 1), rat];
  };
  const raete = (): Vorschlag[] => {
    if (p.umfang === 'land') {
      // Von selbst kommt im Monat höchstens ein neuer Rat dazu. Wer handelt, bekommt gleich Nachschub.
      const fuer = `${monat(p)}/${befehle}`;
      if (fuer !== merk.fuer) { const alle = vorschlaege(p); merk = { fuer, alle, liste: landauswahl(p, nochDeine(p.staaten[SPIELER], alle), merk.liste, merk.fuer && befehle === merk.nach ? 1 : undefined), nach: befehle }; }
      return merk.liste;
    }
    const fuer = `${p.takt >> 4}/${p.kartenstand}/${Object.keys(p.gebaeude).length}/${p.regionen.reduce((n, r) => n + (r.bau ? 1 : 0), 0)}`;
    if (fuer !== merk.fuer) merk = { fuer, alle: [], liste: vorschlaege(p), nach: 0 };
    return merk.liste;
  };

  /** Die Vorausrechnung ist teurer als ein Bild. Neu gerechnet wird, wenn etwas geschehen ist, sonst viermal je Sekunde Spielzeit. */
  let plan: { fuer: string; v: Vorschau } | null = null;
  const voraus = (): Vorschau => {
    const fuer = `${p.takt >> 2}/${befehle}/${p.kartenstand}`;
    if (plan?.fuer !== fuer) plan = { fuer, v: vorschau(p, SPIELER) };
    return plan.v;
  };
  /** Die Beraterin fragt bei jedem Bild, der Blick bis zum Wahltag kostet aber ein paar Millisekunden. Neu gerechnet wird wie oben, nur halb so oft. */
  let rat: { fuer: string; wahl?: Wahlstand | null; sorge?: Sorge | null } = { fuer: '' };
  const gemerkt = (): typeof rat => { const fuer = `${p.takt >> 3}/${befehle}/${p.kartenstand}`; return fuer === rat.fuer ? rat : rat = { fuer }; };

  return {
    karte: () => ({
      breite: KARTENBREITE, stand: p.kartenstand, gelaende: p.gelaende, rohstoff: p.rohstoff, bezirk: p.bezirk, besitz: p.besitz, weg: p.weg, strasse: p.strasse, bebaut: p.bebaut, belegt: p.belegt ?? [], staedte: staedte(p),
    }),
    lage: () => uebersicht(p, { pause, tempo, rest }, voraus()),
    bauangebot: () => bauangebot(p),
    pruefeBau: (typ, feld) => probe(p, typ, feld),
    bauplaetze: typ => Array.from({ length: FELDER }, (_, f) => f).filter(f => p.besitz[f] === SPIELER && !standortProblem(p, SPIELER, typ, f)),
    bestesFeld: typ => besterPlatz(p, SPIELER, typ),
    politik: () => politikAnsicht(p),
    wahlstand: () => { const x = gemerkt(); return x.wahl === undefined ? x.wahl = wahlstand(p, p.staaten[SPIELER]) : x.wahl; },
    sorge: () => {
      const da = gemerkt();
      if (da.sorge === undefined) { const x = sorge(p), selbst = x && mithilfe(p, x, [...raete(), ...merk.alle]); da.sorge = selbst ? { ...x!, selbst } : x; }
      return da.sorge;
    },
    wahlabend: nuechtern => wahlabend(p, nuechtern),
    staedte: () => stadtstaende(p),
    weltkarte,
    welt: () => weltansicht(p),
    region: nr => regionsauskunft(p, nr, raete()),
    handel: () => handelsansicht(p, raete()[0] ?? null),
    dossier: nr => dossier(p, nr),
    pruefeVertrag: v => pruefeVertrag(p, v),
    entscheidungen: () => entscheidungen(p),
    ziel: () => zielstand(p),
    berater: () => p.umfang === 'land' ? mitStrom(landberatung(p, raete())) : beratung(p, raete()),
    ampel: () => ampel(p),
    warum: wert => warum(p, wert),
    zeitleiste: () => zeitleiste(p),
    faeden: () => faeden(p),
    vergleich: () => vergleich(p),
    chronik: () => chronik(p),
    buerger: nr => buerger(p, nr),
    leserbrief: () => leserbrief(p),
    vereinsregister: () => vereinsregister(p),
    satire: () => satire(p),
    gegner: nuechtern => gegner(p, nuechtern),
    kundgebung: nuechtern => kundgebung(p, nuechtern),
    kabinett: () => kabinett(p),
    amtszeit: () => amtszeit(p),
    werkangebot: () => werkangebot(p),
    werke: () => werke(p),
    einweihung: () => einweihung(p),
    wehr: () => wehr(p),
    armeefeld: () => armeefeld(p),
    armeefrage: () => armeefrage(p),
    armeenachtrag: () => armeenachtrag(p),
    urteile: () => urteile(p),
    krieg: kriegssicht(() => p), streit: streitsicht(() => p),
    schnapsideen: () => schnapsansicht(p),
    schnapslage: () => { const s = p.staaten[SPIELER], x = s.schnaps?.at(-1); return { laeuft: x && x.ende === undefined ? { was: x.was, seit: x.seit } : null, zwerg: riesenzwerg(p, s), rakete: rakete(p, s), biergaerten: biergaerten(s) }; },
    kuriositaeten: () => geltende(p),
    umzug: () => umzug(p),
    kuriosstand: () => kuriosstand(p),
    heimat: () => heimat(p),
    profil: () => p.staaten[SPIELER].profil,
    pruefeAntrag: (gesetz, stufe) => abstimmungslage(p, gesetz, stufe),
    pruefeSteuer: (was, satz) => steuerprobe(p, was, satz),
    auskunft: nr => p.gebaeude[nr] ? auskunft(p, p.gebaeude[nr]) : null,
    pruefeAbriss: nr => abrissProblem(p, SPIELER, nr),
    befehl(b) {
      switch (b.art) {
        case 'pause': pause = b.an; return { ok: true };
        case 'tempo':
          if (!TEMPI.includes(b.tempo)) return { ok: false, grund: 'Dieses Tempo gibt es nicht.' };
          tempo = b.tempo;
          return { ok: true };
        case 'weiterspielen':
          befehle++;
          return neuanfang(p);
        case 'handelsrat': befehle++; return uebernimmHandelsrat(p, raete()[0] ?? null, a => fuehreAus(p, SPIELER, a));
        default: {
          const e: Ergebnis = p.ende ? { ok: false, grund: 'Deine Amtszeit ist vorbei.' } : fuehreAus(p, SPIELER, b);
          if (e.ok) befehle++;
          return e;
        }
      }
    },
    vergehe(sekunden) {
      if (pause || !(sekunden > 0)) return;
      rest += Math.min(sekunden, HOECHSTENS_SEKUNDEN) * tempo;
      for (; rest >= SCHRITT_SEKUNDEN; rest -= SCHRITT_SEKUNDEN) schritt(p);
    },
    speichern: () => alsText(p),
    laden(text) {
      const e = ausText(text);
      if (!e.ok) return e;
      p = e.partie;
      merk = { fuer: '', alle: [], liste: [], nach: 0 };
      plan = null; rat = { fuer: '' };
      rest = 0;
      pause = true;
      return { ok: true };
    },
  };
}

const HILFSARTEN = Object.keys(NOTHILFE.absender) as Hilfsart[];
const STADTLISTE: readonly Stadt[] = STAEDTE.map(({ name, feld, sitz }) => ({ name, feld, x: spalte(feld), y: zeile(feld), sitz, bezirk: Number(WESTDEUTSCHLAND.bezirk[zeile(feld)][spalte(feld)]) }));
const OHNE_STAEDTE: readonly Stadt[] = [];
const staedte = (p: Partie): readonly Stadt[] => p.umfang === 'land' ? STADTLISTE : OHNE_STAEDTE;

const stadtstaende = (p: Partie): Stadtstand[] => stadtlagen(p, SPIELER).map(x => {
  const geraeumt = Math.max(0, x.damals - x.ruinen);
  const i = p.gebaeude[p.bebaut[x.feld]].innenstadt, name = i ? STADTSTILE[i.stil].name : '';
  const innenstadt: Innenstadtstand = i ? { stand: i.fertig ? 'fertig' : 'bau', stil: i.stil, text: i.fertig ? `${name}. Das bleibt so.` : `${name}, fertig im ${datum(i.bis)}.`, post: i.fertig ? stadtpost(p, x.name, x.bezirk, i.stil) : null }
    : { stand: x.ruinen ? 'truemmer' : 'offen', stil: null, text: x.ruinen ? `Noch ${x.ruinen === 1 ? 'ein Trümmerfeld' : `${x.ruinen} Trümmerfelder`}, dann entscheidest du: alt oder neu?` : 'Alle Trümmer sind weg. Wie baust du auf?', post: null };
  return { ...x, geraeumt, innenstadt, text: !x.damals ? 'Hier lag nichts in Trümmern.' : x.ruinen ? `${geraeumt} von ${x.damals} Trümmerfeldern geräumt` : 'Alle Trümmer sind weg.' };
});

/** In `land` stehen die Grenzen fest, und jede Stadt lagert selbst. Vorposten und Lagerhäuser gibt es deshalb nur in `europa`. */
function bauangebot(p: Partie): Bauangebot[] {
  const s = p.staaten[SPIELER], neubau = s.amtszeit ? [{ gut: true, text: NEUBAU.gut }, ...erstLaeden(p, s) ? [{ gut: false, text: NEUBAU.laeden }] : []] : [];
  return BAUMENUE.flatMap(({ titel, typen }) => typen.filter(t => p.umfang !== 'land' || !gebaeudeWerte(t).nurEuropa).map(typ => {
    const { name, beschreibung, bauzeit, ...sonst } = gebaeudeWerte(typ), { kosten, geld } = baukosten(p, s, typ);
    return { gruppe: titel, typ, name, beschreibung, kosten: { ...kosten }, geld, sonst: geld === sonst.geld ? null : { kosten: { ...sonst.kosten }, geld: sonst.geld }, hinweise: typ === 'wohnhaus' ? neubau : [], bauzeit };
  }));
}

function probe(p: Partie, typ: GebaeudeTyp, feld: number): Bauprobe {
  const v = pruefeBau(p, SPIELER, typ, feld), { gebiet, betrieb, standort } = gebaeudeWerte(typ);
  return {
    ...v, standort: !!standort, stil: typ === 'wohnhaus' ? hausstil(p, feld) : null,
    neuland: gebiet && v.pfad ? neuland(p, SPIELER, typ, feld) : null,
    bremst: !!betrieb && Object.keys(betrieb.ausgang).length > 0 && !!v.pfad && rundweg({ pfad: v.pfad }) > betrieb.dauer / Math.max(0.1, v.ertrag),
  };
}

function auskunft(p: Partie, g: Gebaeude): Auskunft {
  const w = gebaeudeWerte(g.typ), tempo = betriebstempo(p, g), t = p.traeger[g.traeger], zurueck = erstattung(g);
  const liste = (soll: Mengen, ist: Mengen, gaenge: number) => eintraege(soll).map(([ware, menge]) => ({ ware, menge, da: ist[ware] ?? 0, platz: menge * gaenge }));
  return {
    beschreibung: w.beschreibung, fest: !!w.fest, raeumen: w.raeumen ? { ...w.raeumen, stadt: stadtruinen(p, g.staat, g.nr) } : null, erstattung: zurueck && { geld: zurueck.geld, waren: zurueck.kosten }, arbeiter: w.arbeiter, arbeitsweg: wegauskunft(p, g), besetzung: besetzungsauskunft(p, g), wohnraum: raumVon(g), gebiet: w.gebiet ?? 0,
    strom: g.bau ? 0 : (STROM.erzeugung[g.typ] ?? (g.typ === 'sitz' ? STROM.sitz : 0)) - (STROM.verbrauch[g.typ] ?? (g.typ === 'wohnhaus' ? hausstufe(g).strom : 0)),
    kunden: w.lager ? gebaeudeVon(p, g.staat).filter(x => x.pfad[x.pfad.length - 1] === g.feld && gebaeudeWerte(x.typ).betrieb).length : null,
    land: g.typ === 'sitz' ? landflaeche(p, g.staat) : null,
    weg: Math.max(0, g.pfad.length - 1),
    material: g.bau && { da: g.bau.geliefert, gesamt: g.bau.gesamt },
    betrieb: !g.bau && w.betrieb ? {
      ertrag: w.standort ? g.ertrag : null, dauer: tempo > 0 ? w.betrieb.dauer / tempo : null, rundweg: rundweg(g),
      eingang: liste(w.betrieb.eingang ?? {}, g.eingang, BETRIEB.eingangGaenge), ausgang: liste(w.betrieb.ausgang, g.ausgang, BETRIEB.ausgangGaenge),
    } : null,
    traeger: t ? { last: t.last, zumLager: t.zumLager } : null,
  };
}

function uebersicht(p: Partie, uhr: { pause: boolean; tempo: Tempo; rest: number }, v: Vorschau): Uebersicht {
  const s = p.staaten[SPIELER], m = monat(p), lagen = bezirkslage(p, SPIELER), { zu, ab, regionen, verkauf, handel } = s.vormonat;
  return {
    startwert: p.startwert, umfang: p.umfang,
    zeit: { monat: m, anteil: (p.takt * SCHRITT_SEKUNDEN + uhr.rest) / sekundenProMonat(p) - m, datum: datum(m), pause: uhr.pause, tempo: uhr.tempo },
    staat: {
      nr: SPIELER, name: s.profil.name, farbe: s.profil.farbe, geld: s.geld, vorrat: { ...s.vorrat },
      einwohner: s.einwohner, wohnraum: wohnraum(p, SPIELER), arbeitskraefte: arbeitskraefte(p, SPIELER), stellen: stellen(p, SPIELER),
      zustimmung: s.politik.zustimmung, trend: s.politik.verlauf.length > 1 ? s.politik.zustimmung - s.politik.verlauf[s.politik.verlauf.length - 2] : 0,
      wahlIn: Math.max(0, s.politik.wahl - m), frei: p.frei, umsturzIn: umsturzIn(p, s), unruhe: s.politik.gefahr ? 'umsturz' : s.bezirke.some(b => b.streik && b.streik.ab <= m) ? 'streik' : s.bezirke.some(b => b.streik) ? 'streikDroht' : null,
      suchende: s.bezirke.reduce((n, b) => n + b.suchende, 0), bezirke: s.bezirke.map((b, i) => ({ ...b, ...lagen[i] })), lebensstandard: lebensstandard(p, SPIELER),
      hunger: s.hunger, kaelte: s.kaelte, besetzung: besetzung(p, SPIELER, lagen),
      hilfe: HILFSARTEN.flatMap(was => { const h = s.hilfe[was]; return h?.monat === m ? [{ was, menge: h.menge, ...NOTHILFE.absender[was] }] : []; }),
      strom: { ...stromlage(p), zustand: stromzustand(stromlage(p)) }, imMonat: v.imMonat, reicht: v.reicht, platz: eigenerPlatz(p), von: zahlDerStaaten(p),
      vormonat: { geld: saldo(s.vormonat), steuern: steuersumme(s.vormonat), regionen, verkauf, handel, unterhalt: ausgabensumme(s.vormonat, true), zu, ab },
    },
    gebaeude: p.staaten.filter(x => !x.kern).flatMap(x => { const u = umfeld(p, x.nr); return gebaeudeVon(p, x.nr).map(g => gebaeudeAnsicht(p, g, u)); }),
    traeger: Object.values(p.traeger).map(t => traegerAnsicht(t, uhr.rest)),
    ende: p.ende,
    meldungen: p.meldungen.filter(x => x.staat === SPIELER),
  };
}

function abstimmungslage(p: Partie, gesetz: Gesetz, stufe: number): Abstimmungslage {
  const h = haltungen(p, p.staaten[SPIELER], gesetz, stufe);
  return { haltungen: h, ja: h.reduce((n, x) => n + x.ja, 0), noetig: noetig(gesetz) };
}

/** Folgen einer Stufe im Vergleich zu dem, was gerade gilt. `koepfe` sind die Einwohner mal der Länge des Monats. */
function folgen(neu: Stufe, alt: Stufe, koepfe: number): Folge[] {
  const f: Folge[] = [], zahl = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
  for (const g of GRUPPENLISTE) { const d = (neu.stimmung[g] ?? 0) - (alt.stimmung[g] ?? 0); if (d) f.push({ text: `${GRUPPEN[g].name} ${zahl(d)}`, gut: d > 0 }); }
  const prozent = (n: number) => Math.round(n * 100), tempo = (t: (s: Stufe) => number | undefined, was: string) => { const d = prozent((t(neu) ?? 0) - (t(alt) ?? 0)); if (d) f.push({ text: `${was} ${zahl(d)} %`, gut: d > 0 }); };
  tempo(s => s.tempo?.alle, 'Arbeitstempo'); tempo(s => s.tempo?.hoefe, 'Bauernhöfe'); tempo(s => s.tempo?.industrie, 'Industrie');
  const haus = prozent((neu.wohnhaus ?? 0) - (alt.wohnhaus ?? 0)), friede = prozent((neu.friede ?? 0) - (alt.friede ?? 0));
  if (haus) f.push({ text: `Wohnhäuser ${Math.abs(haus)} % ${haus > 0 ? 'billiger' : 'teurer'}`, gut: haus > 0 });
  if (friede) f.push({ text: friede > 0 ? 'Arbeiter drohen später mit Streik' : 'Arbeiter drohen eher mit Streik', gut: friede > 0 });
  const leiser = prozent((neu.daempft ?? 0) - (alt.daempft ?? 0));
  if (leiser) f.push({ text: `schlechte Nachrichten schaden ${Math.abs(leiser)} % ${leiser > 0 ? 'weniger' : 'mehr'}`, gut: leiser > 0 });
  const kosten = ((neu.kosten ?? 0) - (alt.kosten ?? 0)) * koepfe;
  if (Math.abs(kosten) > 0.05) f.push({ text: `${kosten > 0 ? 'kostet' : 'spart'} ${Math.abs(kosten).toFixed(1).replace('.', ',')} Geld im Monat`, gut: kosten < 0 });
  return f;
}

function steuerprobe(p: Partie, was: Steuer, satz: number): Steuerprobe {
  const s = p.staaten[SPIELER], f = steuerfolgen(p, SPIELER, was, satz), zahl = (n: number) => `${n > 0 ? '+' : '−'}${Math.max(1, Math.round(Math.abs(n)))}`;
  const folgen: Folge[] = f.gruppen.map(({ gruppe, dauerhaft, sofort }) => ({ text: `${GRUPPEN[gruppe].name} ${zahl(dauerhaft)}${Math.abs(sofort) >= 0.5 ? ` auf Dauer, sofort ${zahl(kommtAn(s, sofort))}` : ' auf Dauer'}`, gut: dauerhaft > 0 }));
  const prozent = (n: number, was: string) => { if (Math.abs(n) >= 0.005) folgen.push({ text: `${was} ${zahl(n * 100)} %`, gut: n > 0 }); };
  prozent(f.industrie, 'Industrie'); prozent(f.gueter, 'Verkaufte Güter');
  return { problem: steuerProblem(p, s, was, satz), einnahme: f.einnahme, mehr: f.einnahme - f.jetzt, folgen };
}

function bezirkAnsichten(p: Partie, s: Staat): BezirkAnsicht[] {
  const lagen = bezirkslage(p, SPIELER), alle = ursachen(p, s), m = monat(p);
  return s.bezirke.map((b, nr) => {
    const problem = dringendstes(p, s, nr, alle), gefahr = streikgefahr(p, s, b), start = b.streik ? Math.max(0, b.streik.ab - m) : 0, wer = b.streik && GRUPPEN[b.streik.gruppe].name;
    return {
      nr, name: b.name, einwohner: b.einwohner, suchende: Math.floor(b.suchende), arbeitslose: Math.max(0, lagen[nr].kraefte - lagen[nr].stellen), zustimmung: b.zustimmung, trend: b.zustimmung - b.vormonat,
      gruppen: GRUPPENLISTE.map(g => ({ nr: g, name: GRUPPEN[g].name, anteil: b.anteile[g], wert: b.stimmung[g], gruende: b.gruende[g] })),
      problem: problem && { text: problem.text, hilft: problem.hilft, gruppe: GRUPPEN[problem.gruppe].name },
      streik: b.streik && { gruppe: wer!, in: start, noch: Math.max(0, b.streik.bis - m), text: start ? `${wer} drohen mit Streik ${start === 1 ? 'im nächsten Monat' : `in ${start} Monaten`}.` : `${wer} streiken.` },
      gaerung: gefahr && `Die ${GRUPPEN[gefahr.gruppe].name} sind so wütend, dass sie ${gefahr.in === 1 ? 'nächsten Monat' : `in ${gefahr.in} Monaten`} mit Streik drohen, wenn sich nichts ändert.`,
      besuch: besuchProblem(p, s, nr),
    };
  });
}

function haushaltsansicht(p: Partie, s: Staat): Haushaltsansicht {
  const b = s.vormonat, m = monat(p), zeilen = (liste: [string, number][]) => liste.filter(([, geld]) => Math.abs(geld) >= 0.05).map(([name, geld]) => ({ name, geld }));
  const ausgaben = (laufend: boolean) => AUSGABENLISTE.filter(x => AUSGABEN[x].laufend === laufend).map((x): [string, number] => [AUSGABEN[x].name, b.ausgaben[x]]);
  // Bringen Beschlüsse unterm Strich Geld, gehören sie zu den Einnahmen.
  const handel: [string, number] = ['Handel', b.handel], raten = b.ausgaben.raten < 0;
  return {
    steuern: STEUERLISTE.map(nr => { const { name, zahlt, ueblich, min, max } = steuerwerte(nr); return { nr, name, zahlt, satz: s.steuern[nr], ueblich, min, max, schritt: STEUERREGEL.schritt, ruhe: Math.max(0, s.steuerAb[nr] - m), einnahme: steuereinnahme(p, s, nr) }; }),
    einnahmen: zeilen([...STEUERLISTE.map((x): [string, number] => [steuerwerte(x).name, b.steuern[x]]), ['Verkauf im Land', b.verkauf], ['Regionen', b.regionen], ...(b.handel > 0 ? [handel] : []), ...(raten ? [['Aus Beschlüssen', -b.ausgaben.raten] as [string, number]] : [])]),
    ausgaben: zeilen([...ausgaben(true).filter(([name]) => !raten || name !== AUSGABEN.raten.name), ...(b.handel < 0 ? [['Handel', -b.handel] as [string, number]] : [])]),
    einmalig: zeilen(ausgaben(false)), saldo: saldo(b),
  };
}

function politikAnsicht(p: Partie): PolitikAnsicht {
  const s = p.staaten[SPIELER], q = s.politik, m = monat(p), wort = offenesWort(p, s);
  const gesetzText = (g: Gesetz, stufe: number) => `${gesetzwerte(g).name}: ${gesetzwerte(g).stufen[stufe].name}`;
  return {
    zustimmung: q.zustimmung, noetig: WAHL.noetig, verlauf: q.verlauf, wahl: { in: Math.max(0, q.wahl - m), datum: datum(q.wahl), frei: p.frei },
    gruppen: GRUPPENLISTE.map(nr => ({ nr, name: GRUPPEN[nr].name, anteil: landesanteil(s, nr), will: GRUPPEN[nr].will, wert: q.stimmung[nr], gruende: q.gruende[nr] })),
    bezirke: bezirkAnsichten(p, s), haushalt: haushaltsansicht(p, s), umfrage: umfrage(p, SPIELER),
    letzteWahl: q.letzteWahl && { datum: datum(q.letzteWahl.monat), anteil: q.letzteWahl.anteil, gewonnen: q.letzteWahl.gewonnen, bezirke: q.letzteWahl.bezirke },
    besuch: { kosten: BESUCH.kosten, wirkung: besuchswirkung(s), sperre: Math.max(0, q.besuchAb - m), kuchen: darfScherzen(p, s) },
    parteien: PARTEILISTE.map(nr => {
      const { name, kurz, farbe } = PARTEIEN[nr], w = nr === 'volksbund' ? null : wunsch(s, nr), z = q.zusagen.find(x => x.partei === nr);
      return { nr, name, kurz, farbe, sitze: q.sitze[nr], wunsch: w && gesetzText(w.gesetz, w.stufe), schuld: z ? { text: gesetzText(z.gesetz, z.stufe), in: Math.max(0, z.bis - m) } : null, grollt: (q.groll[nr] ?? -1) > m };
    }),
    gesetze: GESETZLISTE.map(nr => {
      const w = gesetzwerte(nr), stufe = q.gesetze[nr], seit = q.wechsel[nr]?.seit;
      return {
        nr, name: w.name, frage: w.frage, verfassung: !!w.verfassung, stufe, sperre: Math.max(0, (q.gesperrt[nr] ?? 0) - m),
        anlauf: seit === undefined ? 1 : Math.min(1, (m - seit) / PARLAMENT.anlauf), stufen: w.stufen.map(st => ({ name: st.name, folgen: folgen(st, w.stufen[stufe], s.einwohner * gesetzfaktor(p)) })),
      };
    }),
    antrag: q.antrag && { ...abstimmungslage(p, q.antrag.gesetz, q.antrag.stufe), gesetz: q.antrag.gesetz, stufe: q.antrag.stufe, text: gesetzText(q.antrag.gesetz, q.antrag.stufe), in: Math.max(0, q.antrag.am - m), rede: q.antrag.rede, zusagen: q.antrag.zusagen },
    rede: { kosten: PARLAMENT.redeKosten, sperre: Math.max(0, q.redeAb - m) },
    versprechen: {
      laufend: q.versprechen && { ...VERSPRECHEN[q.versprechen.was], in: Math.max(0, q.versprechen.bis - m), stand: versprechenStand(p, s, q.versprechen.was), erfuellt: istErfuellt(p, s, q.versprechen.was), sonst: wort ? fuelle(VORAUSTEXTE.bruch, { n: wort.kostet }) : '' },
      // Im Wahlkampf nur die drei, die zur Lage passen, davor alle gewöhnlichen.
      angebot: (!p.frei && q.wahl - m <= WAHL.wahlkampf ? wahlversprechen(p, s) : VERSPRECHENLISTE.filter(x => !WAHLVERSPRECHEN.nurHier.includes(x))).map(nr => ({ nr, ...VERSPRECHEN[nr], stand: versprechenStand(p, s, nr), erfuellt: istErfuellt(p, s, nr), problem: versprechenProblem(p, s, nr) })),
      folgen: versprechensfolgen(p, s), frist: Math.max(0, wortfolgen(p, s).in), glaubwuerdig: q.glaubwuerdig,
    },
    zeitung: [...q.zeitung].reverse(),
  };
}

function gebaeudeAnsicht(p: Partie, g: Gebaeude, u: Umfeld): GebaeudeAnsicht {
  const werte = gebaeudeWerte(g.typ), lage = lageVon(p, g, u), haus = g.typ === 'wohnhaus' && !g.bau;
  return {
    nr: g.nr, typ: g.typ, name: g.name ?? (haus ? hausstufe(g).name : werte.name), stufe: haus ? g.stufe ?? 1 : null, staat: g.staat, feld: g.feld, x: spalte(g.feld), y: zeile(g.feld),
    bau: g.bau && { fortschritt: g.bau.zeit / werte.bauzeit, material: g.bau.geliefert / g.bau.gesamt },
    arbeit: g.imGang && werte.betrieb ? g.arbeit / werte.betrieb.dauer : null,
    lage, wartegrund: lage.art === 'gut' ? null : lage.text,
    ertrag: g.ertrag, pfad: g.pfad, lager: { eingang: { ...g.eingang }, ausgang: { ...g.ausgang } }, stil: stadtgesicht(p, g),
  };
}

function traegerAnsicht(t: Traeger, rest: number): TraegerAnsicht {
  const ende = t.pfad.length - 1, pos = Math.min(ende, t.pos + TRAEGER.tempo * rest);
  const k = Math.min(Math.floor(pos), Math.max(0, ende - 1)), von = t.pfad[k], nach = t.pfad[Math.min(ende, k + 1)];
  const dx = spalte(nach) - spalte(von), dy = zeile(nach) - zeile(von), teil = pos - k;
  return {
    nr: t.nr, staat: t.staat, zweck: t.zweck, x: spalte(von) + dx * teil, y: zeile(von) + dy * teil,
    dx: Math.sign(dx), dy: Math.sign(dy), last: t.last, zumLager: t.zumLager, gebaeude: t.heim,
  };
}
