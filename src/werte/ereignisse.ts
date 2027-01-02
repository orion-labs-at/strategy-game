import type { Figur } from './figuren';
import type { Gruppe } from './politik';
import type { Vereinsart } from './scherz';
import { WORTFUEHRER } from './vereine';
import type { Mengen, Ware } from './waren';

/* Ereignisse fallen nicht vom Himmel. Jedes reift Monat für Monat aus der Lage im Land, kündigt sich an und verlangt dann eine Antwort. */

type Laune = Partial<Record<Gruppe, number>>;
type Presseurteil = Readonly<Record<'schicht' | 'feld' | 'boerse', string>>;

/** Alles, was eine Antwort bewirken kann. Die Karte zeigt jede dieser Folgen, bevor man wählt. */
export interface Folgen {
  geld?: number;
  /** Unter 0 muss es im Lager liegen, sonst geht die Antwort nicht. */
  vorrat?: Mengen;
  /** Geht verloren, so weit es da ist */
  verlust?: Mengen;
  /** Stimmung im ganzen Land, verklingt mit der Zeit */
  stimmung?: Laune;
  /** Stimmung zusätzlich in dem Bezirk, um den es geht */
  hier?: Laune;
  /** Menschen, die im Bezirk zusätzlich eine Wohnung suchen */
  suchende?: number;
  /** So viele Trümmerfelder verschwinden im Bezirk von der Karte */
  raeumt?: number;
  /** Was über Monate weiterwirkt: Geld je Monat und eine Haltung, die so lange bleibt. `ab` = Monate bis zum Beginn */
  laufend?: { geld?: number; stimmung?: Laune; monate: number; ab?: number };
  /** Arbeitstempo aller Betriebe, befristet */
  tempo?: { mehr: number; monate: number };
  /** Nachgeschichte: Dieses Ereignis folgt nach so vielen Monaten. */
  danach?: { art: string; monate: number };
  /** Nur in `europa`: Ansehen in der Welt und Beziehung zu allen Nachbarn und Handelspartnern */
  ansehen?: number;
  beziehung?: number;
}
export interface Wahl {
  name: string; text: string; folgen: Folgen;
  /** Was die Zeitung daraus macht. Ohne Angabe steht dort der Titel des Ereignisses. */
  schlagzeile?: string;
  /** Was sich die Figur merkt, als Nebensatz mit „dass“ */
  merk?: string;
  /** Wie sie es nimmt: 1 dankbar, -1 verärgert */
  gunst?: 1 | -1;
  /** Geht nur, wenn die Westmächte zustimmen */
  westen?: true;
  /** So schreiben die drei Blätter über genau diese Antwort. Geht vor `presse` der Akte. */
  presse?: Presseurteil;
}

/**
 * Messwerte der Lage, jeder von 0 bis 1. Aus ihnen reift ein Ereignis, und sie stehen als Grund auf der Karte.
 * Gerechnet werden sie in logik/lagewerte.ts.
 */
export const LAGEWERTE = {
  zechen: 'viele Zechen', gruben: 'tiefe Gruben', werke: 'viele Werke', schlote: 'Schlote ohne Filter', hoefe: 'viele Höfe', wenigHoefe: 'zu wenige Höfe',
  wohnungsnot: 'viele Menschen ohne Wohnung', truemmer: 'überall noch Trümmer', arbeitslos: 'zu wenig Arbeit', nahrungKnapp: 'knappe Nahrung', brotTeuer: 'teures Brot', kohleKnapp: 'leere Kohlenkeller', ladenLeer: 'leere Läden', stromKnapp: 'zu wenig Strom',
  kasseVoll: 'eine volle Staatskasse', kasseLeer: 'eine leere Staatskasse', lohnsteuer: 'eine hohe Lohnsteuer', gewinnsteuer: 'eine hohe Gewinnsteuer',
  aergerArbeiter: 'Ärger unter den Arbeitern', aergerBauern: 'Ärger unter den Bauern', aergerUnternehmer: 'Ärger unter den Unternehmern', aerger: 'schlechte Stimmung im Land', zuversicht: 'gute Stimmung im Land',
  ohneMitsprache: 'keine Mitsprache im Betrieb', trocken: 'ein trockener Sommer', nass: 'ein nasses Jahr', frost: 'ein strenger Winter', handel: 'reger Handel', gross: 'ein wachsendes Land', aufbau: 'der Aufbau im ganzen Land',
} as const;
export type Lagewert = keyof typeof LAGEWERTE;

/** Bezirk, in dem es passiert: eine feste Nummer in `land` oder der, auf den es am meisten zutrifft. -1 = das ganze Land */
export type Ortswahl = number | 'not' | 'platz' | 'truemmer' | 'werke' | 'hoefe' | 'unmut';

export interface Ereigniswerte {
  umfang: 'land' | 'europa';
  titel: string;
  /** Darf {im}, {bezirk} und {stadt} enthalten */
  text: string;
  /** Steht statt `text` da, wenn es ohne seinen Grund kommt oder wenn die Lage aus `gegen` dem `text` widerspricht */
  sonst?: string;
  /** `text` stimmt nicht, solange diese Lage über `ab` liegt */
  gegen?: { lage: Lagewert; ab: number };
  /** Meldung, bevor es so weit ist */
  anzeichen: string;
  /** Monate zwischen Anzeichen und Ereignis, sonst einer */
  vorlauf?: number;
  /** Wer vor dir steht. Figuren erinnern sich, alle anderen kommen nur einmal. */
  figur?: Figur;
  absender?: { name: string; amt: string; ort?: string; /** Ein Brief von vielen, ohne Gesicht */ ohneBild?: true };
  wo: Ortswahl;
  /** Zuwachs im Monat: `grund` und jeder Lagewert mal sein Gewicht. Bei `EREIGNISREGEL.reif` ist es so weit. null: kommt nur als Nachgeschichte. */
  reift: { grund: number; durch: Partial<Record<Lagewert, number>>; /** Unter diesem Wert reift gar nichts */ braucht?: Partial<Record<Lagewert, number>> } | null;
  /** Kalendermonate, in denen es passieren kann, Januar = 0 */
  monate?: readonly number[];
  /** Frühester Monat der Partie */
  ab?: number;
  /** Kommt höchstens einmal je Partie */
  einmal?: true;
  /** `ab` verschiebt sich je nach Startwert um bis zu so viele Monate */
  streut?: number;
  /** Unglück oder Not. Die Zeitung macht darüber keine Witze. */
  ernst?: true;
  /** Höhepunkt dieses Vereins oder Bündnis dieser beiden. Kommt nur, wenn sie groß genug geworden sind. */
  verein?: readonly Vereinsart[];
  /** So schreiben die drei Blätter über die Antwort, egal welche, statt der üblichen Sätze. Die Schlagzeile selbst steht darüber. */
  presse?: Presseurteil;
  wahlen: readonly Wahl[];
}
/** Über seine eigene Akte spricht der Wortführer selbst. */
const spricht = (v: Vereinsart): { name: string; amt: string; ort: string } => { const { name, beruf, stadt } = WORTFUEHRER[v]; return { name, amt: beruf, ort: stadt }; };

/** Keine Antwort ist einfach gut. Die erste gilt, wenn niemand entscheidet. */
export const EREIGNISSE = {
  /* ---------- Westdeutschland, 1950 bis 1954 ---------- */

  wiederaufbau: {
    umfang: 'land', titel: 'Europäisches Wiederaufbauprogramm', einmal: true, streut: 2, wo: -1,
    absender: { name: 'Frederik Lorentzen', amt: 'Gesandter des Wiederaufbauprogramms', ort: 'Paris' },
    text: 'Geld und Waren für den Aufbau, sofort. Dafür öffnest du die Märkte, und zurückgezahlt wird später. Der Gesandte hat den Füller schon aufgeschraubt.',
    anzeichen: 'In Paris wird über Hilfe für den Wiederaufbau verhandelt. Westdeutschland steht auf der Liste.',
    reift: { grund: 34, durch: { truemmer: 10, wohnungsnot: 10, kasseLeer: 15 } }, ab: 3,
    wahlen: [
      { name: 'Dankend ablehnen', text: 'Langsamer, aber dein eigener Herr.', schlagzeile: 'Nein zum fremden Geld: Aufbau aus eigener Kraft', folgen: { stimmung: { arbeiter: -4, bauern: 8, unternehmer: -10 } } },
      { name: 'Nur Waren nehmen', text: 'Stahl und Brot ja, Kredit nein. Etwas zahlst du trotzdem.', schlagzeile: 'Schiffe voller Stahl und Brot, aber kein Kredit', folgen: { vorrat: { stahl: 8, holz: 20, nahrung: 30 }, stimmung: { bauern: -5, unternehmer: 2 }, laufend: { geld: -4, monate: 14, ab: 6 } } },
      { name: 'Alles unterschreiben', text: 'Das ganze Paket. Bis über die Wahl hinaus zahlst du Raten.', schlagzeile: 'Unterschrieben: Geld für den Aufbau, Raten inklusive', folgen: { geld: 150, vorrat: { stahl: 14, nahrung: 30 }, stimmung: { arbeiter: 4, bauern: -6, unternehmer: 10 }, laufend: { geld: -9, stimmung: { bauern: -4, unternehmer: 3 }, monate: 24, ab: 5 }, danach: { art: 'billigbutter', monate: 7 } } },
    ],
  },
  billigbutter: {
    umfang: 'land', titel: 'Butter aus Übersee', figur: 'baeuerin', wo: 'hoefe', reift: null,
    text: 'Seit die Märkte offen sind, liegt fremde Butter in den Läden, billiger als die eigene. „Meine Kühe können nicht schneller“, sagt sie.',
    anzeichen: 'In den Häfen stapeln sich Butterfässer aus Übersee. Auf den Höfen wird gerechnet.',
    wahlen: [
      { name: 'So ist der Markt', text: 'Die Städter freuen sich über den Preis.', schlagzeile: 'Fremde Butter bleibt in den Läden', folgen: { vorrat: { nahrung: 20 }, stimmung: { arbeiter: 4, bauern: -11 } }, merk: 'dass du die fremde Butter hereingelassen hast', gunst: -1 },
      { name: 'Höfen den Ausfall zahlen', text: 'Ein halbes Jahr lang, aus der Staatskasse.', schlagzeile: 'Staat ersetzt den Höfen den Butterausfall', folgen: { stimmung: { bauern: 8, unternehmer: -2 }, laufend: { geld: -8, monate: 6 } }, merk: 'dass du den Höfen den Ausfall bezahlt hast', gunst: 1 },
      { name: 'Einfuhr drosseln', text: 'Paris runzelt die Stirn, die Butter wird teurer.', schlagzeile: 'Weniger Butter aus Übersee', folgen: { geld: -25, stimmung: { arbeiter: -7, bauern: 7, unternehmer: -5 } }, merk: 'dass du die Einfuhr gedrosselt hast', gunst: 1 },
    ],
  },
  ruhrlohn: {
    umfang: 'land', titel: 'Die Bergleute fordern mehr Lohn', figur: 'gewerkschafter', wo: 1,
    text: 'Unter Tage wird das Land gewärmt, sagt er, und über Tage reicht der Lohn nicht bis zum Monatsende. Vor der Tür warten vierzig Mann mit Helm.',
    anzeichen: 'Auf den Zechen an der Ruhr hängen Zettel: „Kohle für alle, Lohn für wen?“',
    reift: { grund: 4, durch: { zechen: 12, lohnsteuer: 14, brotTeuer: 8, aergerArbeiter: 16 } }, ab: 5,
    wahlen: [
      { name: 'Hart bleiben', text: 'Dann wird eben langsamer gefördert.', schlagzeile: 'Kein Pfennig mehr für die Bergleute', folgen: { stimmung: { arbeiter: -4, unternehmer: 6 }, hier: { arbeiter: -8 }, tempo: { mehr: -0.05, monate: 3 }, danach: { art: 'dienstNachVorschrift', monate: 5 } }, merk: 'dass du die Bergleute mit leeren Händen heimgeschickt hast', gunst: -1 },
      { name: 'Lohn erhöhen', text: 'Der Staat schießt ein Jahr lang zu.', schlagzeile: 'Mehr Lohn an der Ruhr, der Staat zahlt mit', folgen: { stimmung: { arbeiter: 6, bauern: -4, unternehmer: -5 }, hier: { arbeiter: 6 }, laufend: { geld: -7, monate: 12 } }, merk: 'dass du den Lohn an der Ruhr erhöht hast', gunst: 1 },
      { name: 'Kohle obendrauf', text: 'Jede Familie bekommt Deputat aus deinem Lager.', schlagzeile: 'Kohle frei Haus für jede Bergmannsfamilie', folgen: { vorrat: { kohle: -24 }, stimmung: { arbeiter: 1, bauern: -2, unternehmer: 1 }, hier: { arbeiter: 8 } }, merk: 'dass du Kohle statt Lohn gegeben hast' },
    ],
  },
  dienstNachVorschrift: {
    umfang: 'land', titel: 'Dienst nach Vorschrift', figur: 'gewerkschafter', wo: 1, reift: null,
    text: 'Niemand streikt an der Ruhr. Es hält sich nur jeder an jede Vorschrift, auch an die von 1911. Die Förderung sinkt, und er schaut sehr unschuldig.',
    anzeichen: 'Auf den Zechen werden neuerdings alle Vorschriften gelesen. Laut und langsam.',
    wahlen: [
      { name: 'Aussitzen', text: 'Irgendwann wird auch das langweilig.', schlagzeile: 'Regierung wartet ab, die Zechen trödeln', folgen: { tempo: { mehr: -0.08, monate: 4 }, stimmung: { unternehmer: -5 }, hier: { arbeiter: -4 } }, merk: 'dass du es ausgesessen hast', gunst: -1 },
      { name: 'Doch noch verhandeln', text: 'Jetzt kostet es mehr als beim ersten Mal.', schlagzeile: 'Einigung an der Ruhr nach langem Streit', folgen: { geld: -70, stimmung: { arbeiter: 5, unternehmer: -4 }, hier: { arbeiter: 8 } }, merk: 'dass du am Ende doch verhandelt hast', gunst: 1 },
      { name: 'Vorschriften streichen', text: 'Schneller geht es. Sicherer nicht.', schlagzeile: 'Weniger Vorschriften unter Tage', folgen: { tempo: { mehr: 0.04, monate: 8 }, stimmung: { arbeiter: -5, unternehmer: 6 }, hier: { arbeiter: -6 }, danach: { art: 'schlagwetter', monate: 6 } }, merk: 'dass du die Vorschriften gestrichen hast', gunst: -1 },
    ],
  },
  vertriebene: {
    umfang: 'land', titel: 'Ein Zug auf dem Abstellgleis', ernst: true, figur: 'buergermeisterin', wo: 'platz',
    text: 'Seit der Nacht steht {im} ein Sonderzug mit Vertriebenen. Viele Kinder sind dabei, mehr als ein Koffer ist selten. Sie spricht für die Städte: „Sie brauchen heute ein Bett, nicht morgen einen Beschluss.“',
    anzeichen: 'Aus den Lagern an der Grenze werden neue Züge mit Vertriebenen gemeldet.',
    reift: { grund: 9, durch: { wohnungsnot: 9, truemmer: 4 } }, ab: 5,
    wahlen: [
      { name: 'Weiterfahren lassen', text: 'Sollen andere Plätze suchen. Der Zug kommt wieder.', schlagzeile: 'Sonderzug muss weiterfahren', folgen: { stimmung: { arbeiter: -4, bauern: -2, unternehmer: -5 }, hier: { arbeiter: 2, bauern: 2 }, danach: { art: 'baracken', monate: 6 } }, merk: 'dass du den Zug weitergeschickt hast', gunst: -1 },
      { name: 'Baracken aufstellen', text: 'Ein Dach für den Anfang, aus Brettern.', schlagzeile: 'Baracken für die Menschen aus dem Sonderzug', folgen: { vorrat: { holz: -20, nahrung: -10 }, suchende: 12, stimmung: { arbeiter: 2, unternehmer: 2 }, hier: { arbeiter: -4 }, danach: { art: 'baracken', monate: 9 } }, merk: 'dass du für den Zug Baracken aufgestellt hast' },
      { name: 'Auf Höfe und Familien verteilen', text: 'Eng, aber warm. Und viele packen bald mit an.', schlagzeile: 'Höfe und Familien nehmen die Menschen aus dem Zug auf', folgen: { vorrat: { nahrung: -20 }, suchende: 5, stimmung: { arbeiter: -4, bauern: -7, unternehmer: 6 }, tempo: { mehr: 0.05, monate: 12 } }, merk: 'dass du die Menschen aus dem Zug in Familien untergebracht hast', gunst: 1 },
    ],
  },
  baracken: {
    umfang: 'land', titel: 'Noch immer in Baracken', ernst: true, figur: 'buergermeisterin', wo: 'not', reift: null,
    text: 'Aus dem Notlager {im} ist ein Dorf geworden, mit Straßennamen, aber ohne Wasserleitung. Die Kinder gehen hier zur Schule, wenn es nicht hineinregnet.',
    anzeichen: 'Ein Lehrer schreibt aus dem Barackenlager: Die Tafel ist nass, die Kinder kommen trotzdem.',
    wahlen: [
      { name: 'Noch ein Jahr vertrösten', text: 'Es fehlt an allem, auch hier.', schlagzeile: 'Barackenlager bleibt noch ein Jahr', folgen: { stimmung: { arbeiter: -5, unternehmer: -1 }, hier: { arbeiter: -7, bauern: -4 } }, merk: 'dass du die Leute in den Baracken vertröstet hast', gunst: -1 },
      { name: 'Siedlung bauen', text: 'Reihenhaus, Garten, Wasserhahn. Die Einheimischen fragen, wann sie drankommen.', schlagzeile: 'Aus Baracken wird eine Siedlung', folgen: { geld: -80, vorrat: { holz: -15, stein: -10 }, suchende: -10, stimmung: { arbeiter: 5, bauern: -5 }, hier: { arbeiter: 6 } }, merk: 'dass du aus den Baracken eine Siedlung gemacht hast', gunst: 1 },
      { name: 'Den Betrieben Arbeiterheime erlauben', text: 'Ein Bett gegen Überstunden.', schlagzeile: 'Betriebe bauen Heime für ihre Arbeiter', folgen: { suchende: -6, stimmung: { arbeiter: -6, unternehmer: 7 }, tempo: { mehr: 0.04, monate: 8 } }, merk: 'dass du die Baracken den Betrieben überlassen hast' },
    ],
  },
  winterkohle: {
    umfang: 'land', titel: 'Ein Winter ohne Kohle', figur: 'direktor', wo: 1, vorlauf: 2,
    text: 'Die Öfen im Land wollen mehr, als die Halden hergeben. „Ich kann entweder die Küchen heizen oder die Hochöfen“, sagt er. „Oder du lässt mich machen.“',
    anzeichen: 'Wetterbericht: Die Gänse ziehen früh, der Winter wird lang. Die Halden an der Ruhr sind niedrig.',
    reift: { grund: 2, durch: { kohleKnapp: 26, frost: 14, stromKnapp: 6 }, braucht: { kohleKnapp: 0.15 } }, monate: [10, 11, 0, 1], ab: 6,
    wahlen: [
      { name: 'Erst die Wohnungen', text: 'Die Werke laufen auf Sparflamme.', schlagzeile: 'Kohle geht zuerst in die Wohnungen', folgen: { vorrat: { kohle: 12 }, tempo: { mehr: -0.1, monate: 3 }, stimmung: { arbeiter: 6, bauern: 2, unternehmer: -8 } }, merk: 'dass du den Werken die Kohle gekürzt hast', gunst: -1 },
      { name: 'Erst die Werke', text: 'Zu Hause gibt es Decken.', schlagzeile: 'Kohle geht zuerst in die Werke', folgen: { stimmung: { arbeiter: -10, bauern: -4, unternehmer: 8 }, tempo: { mehr: 0.03, monate: 3 } }, merk: 'dass du die Werke vorgezogen hast', gunst: 1 },
      { name: 'Sonderschichten an der Ruhr', text: 'Auch sonntags. Auch dort, wo der Berg schon knackt.', schlagzeile: 'Sonntagsschichten an der Ruhr', folgen: { geld: -35, vorrat: { kohle: 40 }, stimmung: { arbeiter: 2, bauern: 2 }, hier: { arbeiter: -10 }, danach: { art: 'schlagwetter', monate: 5 } }, merk: 'dass du Sonderschichten erlaubt hast', gunst: 1 },
    ],
  },
  schlagwetter: {
    umfang: 'land', titel: 'Unglück unter Tage', ernst: true, figur: 'gewerkschafter', wo: 1,
    text: 'Um vier Uhr früh ist auf einer Zeche bei {stadt} ein Streb eingebrochen. Nicht alle sind herausgekommen. Er war selbst mit unten beim Graben und legt seine Mütze auf deinen Tisch.',
    anzeichen: 'Bergleute an der Ruhr melden Risse im Gestein und klemmende Türen unter Tage.',
    reift: { grund: 1, durch: { zechen: 7, gruben: 5 }, braucht: { zechen: 0.3 } }, ab: 8,
    wahlen: [
      { name: 'Untersuchung ankündigen', text: 'Die Förderung läuft weiter.', schlagzeile: 'Nach dem Unglück: Untersuchung, aber keine Pause', folgen: { stimmung: { arbeiter: -8, unternehmer: 4 }, hier: { arbeiter: -10 } }, merk: 'dass nach dem Unglück einfach weitergefördert wurde', gunst: -1 },
      { name: 'Die Zechen ruhen lassen', text: 'Bis jeder Schacht geprüft ist.', schlagzeile: 'Alle Zechen ruhen, bis jeder Schacht geprüft ist', folgen: { tempo: { mehr: -0.1, monate: 3 }, stimmung: { arbeiter: 5, unternehmer: -8 }, hier: { arbeiter: 7 } }, merk: 'dass du nach dem Unglück jeden Schacht hast prüfen lassen', gunst: 1 },
      { name: 'Stützen, Rettungsleute, Renten', text: 'Teuer. Es macht niemanden lebendig, aber die Nächsten sicherer.', schlagzeile: 'Stützen, Retter und Renten nach dem Grubenunglück', folgen: { geld: -65, vorrat: { holz: -15, stahl: -3 }, stimmung: { arbeiter: 6, bauern: -2 }, hier: { arbeiter: 7 } }, merk: 'dass du für Stützen und Renten gezahlt hast', gunst: 1 },
    ],
  },
  ernteausfall: {
    umfang: 'land', titel: 'Die Ernte fällt aus', ernst: true, figur: 'baeuerin', wo: 'hoefe', vorlauf: 2,
    text: 'Der Weizen {im} steht kniehoch und ist leer. „Dreschen lohnt nicht“, sagt sie, „und die Bank hat auch keinen Regen.“',
    anzeichen: 'Wetterbericht: Seit drei Wochen kein Tropfen, und keiner in Sicht. Die Bauern schauen nach oben statt aufs Feld.',
    reift: { grund: 0, durch: { trocken: 34, hoefe: 12 }, braucht: { trocken: 0.5, hoefe: 0.2 } }, monate: [6, 7, 8], ab: 5,
    wahlen: [
      { name: 'Den Markt machen lassen', text: 'Wer noch etwas hat, verkauft teuer.', schlagzeile: 'Dürre: Der Staat greift nicht ein', folgen: { stimmung: { arbeiter: -6, bauern: -8, unternehmer: 6 } }, merk: 'dass du die Höfe in der Dürre allein gelassen hast', gunst: -1 },
      { name: 'Speicher öffnen', text: 'Der Staat gibt ab, was er hat.', schlagzeile: 'Dürre: Der Staat öffnet seine Speicher', folgen: { vorrat: { nahrung: -30, getreide: -6 }, stimmung: { arbeiter: 2, bauern: 8 } }, merk: 'dass du in der Dürre die Speicher geöffnet hast', gunst: 1 },
      { name: 'Getreide aus Übersee kaufen', text: 'Die Städte sind satt, die Höfe sauer.', schlagzeile: 'Dürre: Schiffe bringen Getreide aus Übersee', folgen: { geld: -50, vorrat: { getreide: 30, mehl: 12 }, stimmung: { arbeiter: 6, bauern: -7 } }, merk: 'dass du lieber fremdes Getreide gekauft hast', gunst: -1 },
    ],
  },
  vorkaufsrecht: {
    umfang: 'land', titel: 'Ein Bauherr will das Vorkaufsrecht', figur: 'unternehmer', wo: 'truemmer',
    text: 'Er steht {im} auf einem Schuttberg und sieht dort schon ein Warenhaus. „Gib mir das Vorkaufsrecht für die Grundstücke, und ich räume dir die ganze Straße leer. Fünf Felder, bis Ende des Monats.“',
    anzeichen: 'In {stadt} vermisst ein Herr im hellen Mantel die Trümmergrundstücke. Mit dem Zollstock.',
    reift: { grund: 6, durch: { truemmer: 12, kasseLeer: 6, werke: 4 }, braucht: { truemmer: 0.1 } }, ab: 5,
    wahlen: [
      { name: 'Grund bleibt Grund der Stadt', text: 'Dann liegt der Schutt eben noch eine Weile.', schlagzeile: 'Kein Vorkaufsrecht für den Bauherrn', folgen: { stimmung: { arbeiter: 2, unternehmer: -8 }, hier: { arbeiter: 2 } }, merk: 'dass du ihm das Vorkaufsrecht verweigert hast', gunst: -1 },
      { name: 'Verkaufen', text: 'Bares Geld. Wer dort wohnt, erfährt es aus der Zeitung.', schlagzeile: 'Trümmerstraße verkauft, die Bagger rollen', folgen: { geld: 60, raeumt: 5, stimmung: { arbeiter: -4, unternehmer: 7 }, hier: { arbeiter: -7 }, danach: { art: 'mieten', monate: 7 } }, merk: 'dass du ihm die Grundstücke verkauft hast', gunst: 1 },
      { name: 'Verkaufen, aber mit Mietgrenze', text: 'Er zahlt weniger, räumt weniger und seufzt hörbar.', schlagzeile: 'Grundstücke verkauft, Mieten begrenzt', folgen: { geld: 20, raeumt: 3, stimmung: { arbeiter: 1, bauern: -2, unternehmer: -4 } }, merk: 'dass du ihm eine Mietgrenze in den Vertrag geschrieben hast' },
    ],
  },
  mieten: {
    umfang: 'land', titel: 'Neue Fassaden, neue Mieten', figur: 'reporterin', wo: 'truemmer', reift: null,
    text: 'Auf den verkauften Grundstücken {im} hängen die ersten Mietzettel am Bauzaun: das Doppelte vom Nachbarhaus. Sie legt dir einen davon hin. „Darf ich schreiben, dass du davon wusstest?“',
    anzeichen: 'In {stadt} stehen Leute vor einem Bauzaun, lesen einen Zettel und schütteln den Kopf.',
    wahlen: [
      { name: 'Angebot und Nachfrage', text: 'Wer zahlen kann, wohnt schön.', schlagzeile: 'Keine Grenze für hohe Mieten', folgen: { geld: 20, stimmung: { arbeiter: -7, unternehmer: 6 }, hier: { arbeiter: -6 } }, merk: 'dass dir die hohen Mieten egal waren', gunst: -1 },
      { name: 'Mieten begrenzen', text: 'Die Bauherren drohen, die Kelle fallen zu lassen.', schlagzeile: 'Schluss mit doppelten Mieten', folgen: { stimmung: { arbeiter: 7, unternehmer: -11 }, tempo: { mehr: -0.03, monate: 4 } }, merk: 'dass du die Mieten begrenzt hast', gunst: 1 },
      { name: 'Häuser zurückkaufen', text: 'Teurer als damals der Schutt.', schlagzeile: 'Staat kauft Neubauten zurück', folgen: { geld: -95, suchende: -8, stimmung: { arbeiter: 5, bauern: -4, unternehmer: 2 }, hier: { arbeiter: 6 } }, merk: 'dass du die Häuser zurückgekauft hast', gunst: 1 },
    ],
  },
  rheinbruecke: {
    umfang: 'land', titel: 'Eine Brücke über den Rhein', figur: 'buergermeisterin', wo: 2, einmal: true,
    text: 'Seit 1945 liegt die alte Brücke im Wasser. Die Fähre fährt, wenn der Fährmann gut geschlafen hat. „Köln hat zwei Ufer“, sagt sie, „und ich hätte gern beide.“',
    anzeichen: 'Am Rheinufer bei Köln stehen Männer mit Messlatten und schauen sehr lange aufs Wasser.',
    reift: { grund: 9, durch: { aufbau: 8, kasseVoll: 8, werke: 5 } }, ab: 6,
    wahlen: [
      { name: 'Die Fähre genügt', text: 'Dem Rhein ist es gleich.', schlagzeile: 'Köln behält die Fähre', folgen: { stimmung: { unternehmer: -5 }, hier: { arbeiter: -7, bauern: -5, unternehmer: -6 } }, merk: 'dass du Köln auf der Fähre sitzen gelassen hast', gunst: -1 },
      { name: 'Behelfsbrücke aus Holz', text: 'Schnell da, wackelt freundlich.', schlagzeile: 'Eine Holzbrücke für Köln', folgen: { geld: -25, vorrat: { holz: -25 }, hier: { arbeiter: 5, bauern: 4, unternehmer: 5 }, tempo: { mehr: 0.02, monate: 10 }, danach: { art: 'eisgang', monate: 8 } }, merk: 'dass du Köln eine Holzbrücke gegeben hast' },
      { name: 'Stahlbrücke für hundert Jahre', text: 'Andere Bezirke fragen, wo ihre Brücke bleibt.', schlagzeile: 'Köln bekommt eine Brücke aus Stahl', folgen: { geld: -90, vorrat: { stahl: -8, stein: -12 }, stimmung: { bauern: -5 }, hier: { arbeiter: 10, bauern: 10, unternehmer: 11 }, tempo: { mehr: 0.04, monate: 24 } }, merk: 'dass du Köln eine Stahlbrücke gebaut hast', gunst: 1 },
    ],
  },
  eisgang: {
    umfang: 'land', titel: 'Der Rhein klopft an die Holzbrücke', figur: 'buergermeisterin', wo: 2, reift: null,
    text: 'Treibgut hat zwei Joche der Behelfsbrücke mitgenommen. Verletzt ist niemand, aber der Bäcker am rechten Ufer verkauft seit gestern nur noch an Enten.',
    anzeichen: 'Die Holzbrücke in Köln knarrt lauter als sonst. Die Fuhrleute steigen lieber ab.',
    wahlen: [
      { name: 'Sperren und warten', text: 'Der Fährmann reibt sich die Hände.', schlagzeile: 'Holzbrücke in Köln gesperrt', folgen: { tempo: { mehr: -0.03, monate: 5 }, hier: { arbeiter: -6, bauern: -5, unternehmer: -7 } }, merk: 'dass du die Holzbrücke einfach gesperrt hast', gunst: -1 },
      { name: 'Noch einmal flicken', text: 'Holz hält, bis es nicht mehr hält.', schlagzeile: 'Holzbrücke in Köln wird geflickt', folgen: { geld: -20, vorrat: { holz: -20 }, hier: { arbeiter: 2, bauern: 2, unternehmer: 1 }, stimmung: { unternehmer: -2 } }, merk: 'dass du die Holzbrücke geflickt hast' },
      { name: 'Jetzt doch aus Stahl', text: 'Zweimal gebaut ist zweimal bezahlt.', schlagzeile: 'Köln baut jetzt doch in Stahl', folgen: { geld: -85, vorrat: { stahl: -8, stein: -8 }, stimmung: { bauern: -4 }, hier: { arbeiter: 8, bauern: 7, unternehmer: 10 }, tempo: { mehr: 0.04, monate: 18 } }, merk: 'dass du Köln am Ende doch Stahl gegeben hast', gunst: 1 },
    ],
  },
  fabrikverlegung: {
    umfang: 'land', titel: 'Eine Fabrik packt die Koffer', figur: 'unternehmer', wo: 'werke',
    text: 'Er will sein Werk {im} schließen und über die Grenze ziehen, wo die Steuern leiser sind. In der Halle stehen schon Kisten. Die Belegschaft hat es vom Lastwagenfahrer erfahren.',
    anzeichen: 'Vor einem Werk {im} werden Maschinen in Holzwolle verpackt. Angeblich nur zur Reinigung.',
    reift: { grund: 2, durch: { gewinnsteuer: 24, aergerUnternehmer: 18, werke: 6 }, braucht: { werke: 0.3 } }, ab: 7,
    wahlen: [
      { name: 'Reisende soll man nicht aufhalten', text: 'Die Maschinen gehen, die Leute bleiben.', schlagzeile: 'Ein Werk zieht über die Grenze', folgen: { stimmung: { arbeiter: -4, unternehmer: 1 }, hier: { arbeiter: -10, unternehmer: -5 }, tempo: { mehr: -0.03, monate: 6 } }, merk: 'dass du ihn hast ziehen lassen' },
      { name: 'Mit Geld halten', text: 'Er bleibt. Der Nächste fragt schon nach demselben Formular.', schlagzeile: 'Werk bleibt, der Staat zahlt', folgen: { geld: -55, stimmung: { arbeiter: 1, bauern: -5, unternehmer: 6 }, hier: { arbeiter: 5 } }, merk: 'dass du ihm das Bleiben bezahlt hast', gunst: 1 },
      { name: 'Das Werk übernimmt der Staat', text: 'Teuer, und an der Börse fällt ein Glas um.', schlagzeile: 'Staat übernimmt ein Werk', folgen: { geld: -80, vorrat: { gueter: 6 }, stimmung: { arbeiter: 5, unternehmer: -12 }, hier: { arbeiter: 8 } }, merk: 'dass du ihm das Werk weggenommen hast', gunst: -1 },
    ],
  },
  brotpreis: {
    umfang: 'land', titel: 'Das Brot wird teurer', figur: 'buergermeisterin', wo: 'not',
    text: 'Vor den Bäckereien {im} wird nicht mehr geplaudert, sondern gezählt. Sie legt einen Laib auf den Tisch: „Der kostet jetzt eine Stunde Arbeit.“',
    anzeichen: 'Die Bäcker schreiben ihre Preise neuerdings mit Kreide.',
    reift: { grund: 3, durch: { brotTeuer: 20, nahrungKnapp: 18, aergerArbeiter: 6 }, braucht: { nahrungKnapp: 0.05 } }, ab: 5,
    wahlen: [
      { name: 'Preise laufen lassen', text: 'Die Höfe verdienen endlich einmal.', schlagzeile: 'Der Brotpreis bleibt frei', folgen: { stimmung: { arbeiter: -8, bauern: 8, unternehmer: 2 } }, merk: 'dass du den Brotpreis hast laufen lassen', gunst: -1 },
      { name: 'Den Laib bezuschussen', text: 'Der Staat zahlt bei jedem Brot mit.', schlagzeile: 'Staat zahlt bei jedem Brot mit', folgen: { stimmung: { arbeiter: 7, bauern: 1, unternehmer: -2 }, laufend: { geld: -8, monate: 8 } }, merk: 'dass du das Brot bezuschusst hast', gunst: 1 },
      { name: 'Höchstpreis festsetzen', text: 'Billiges Brot vorn im Laden. Das gute liegt dann hinten.', schlagzeile: 'Höchstpreis für Brot', folgen: { stimmung: { arbeiter: 6, bauern: -10, unternehmer: -4 }, danach: { art: 'schwarzmarkt', monate: 4 } }, merk: 'dass du einen Höchstpreis festgesetzt hast', gunst: 1 },
    ],
  },
  schwarzmarkt: {
    umfang: 'land', titel: 'Geschäfte hinter dem Bahnhof', wo: 'not', absender: { name: 'Otto Pfannkuch', amt: 'Polizeirat', ort: 'Hamburg' },
    text: 'Hinter dem Bahnhof {im} gibt es alles: Butter, Strümpfe, Reifen, sogar einen Backofen. Nur Quittungen gibt es nicht. Der Polizeirat trägt auffallend neue Schuhe.',
    anzeichen: 'Am Bahnhof von {stadt} stehen auffallend viele Herren mit dicken Mänteln. Im Warmen.',
    reift: { grund: 2, durch: { ladenLeer: 14, nahrungKnapp: 14, brotTeuer: 6 }, braucht: { ladenLeer: 0.2 } }, ab: 6,
    wahlen: [
      { name: 'Wegsehen', text: 'Wer satt ist, fragt nicht. Dem Staat entgehen Steuern.', schlagzeile: 'Schwarzmarkt blüht, die Polizei schaut weg', folgen: { stimmung: { arbeiter: 2, unternehmer: -7 }, laufend: { geld: -5, monate: 8 } } },
      { name: 'Razzia', text: 'Die Ware kommt ins Lager, die Leute kommen in Rage.', schlagzeile: 'Razzia hinter dem Bahnhof', folgen: { vorrat: { gueter: 10, nahrung: 12 }, stimmung: { arbeiter: -6, unternehmer: 6 }, hier: { arbeiter: -5 } } },
      { name: 'Eigene Läden dagegenstellen', text: 'Ehrliche Preise, aus deinem Lager.', schlagzeile: 'Staatliche Läden gegen den Schwarzmarkt', folgen: { geld: -15, vorrat: { gueter: -6, nahrung: -20 }, stimmung: { arbeiter: 7, bauern: 1, unternehmer: -6 } } },
    ],
  },
  mitbestimmung: {
    umfang: 'land', titel: 'Wer sitzt im Aufsichtsrat?', figur: 'direktor', wo: 1,
    text: 'Die Belegschaften wollen mitreden, wenn über ihre Werke entschieden wird. „Die Leute kennen jede Schraube“, sagt er, „aber keine Bilanz.“ Seine liest ihm auch der Prokurist vor.',
    anzeichen: 'In den Werkskantinen wird abgestimmt. Noch über den Eintopf.',
    reift: { grund: 1, durch: { ohneMitsprache: 6, werke: 8, zechen: 3, aergerArbeiter: 8 }, braucht: { ohneMitsprache: 0.5 } }, ab: 8,
    wahlen: [
      { name: 'Das regeln die Eigentümer', text: 'An der Ruhr werden die Fäuste in den Taschen warm.', schlagzeile: 'Im Aufsichtsrat bleiben die Eigentümer unter sich', folgen: { stimmung: { arbeiter: -7, unternehmer: 8 }, hier: { arbeiter: -4 } }, merk: 'dass du die Mitsprache den Eigentümern überlassen hast', gunst: 1 },
      { name: 'Runder Tisch', text: 'Drei Monate reden alle, und in den Hallen ist es ruhiger als nötig.', schlagzeile: 'Runder Tisch für die Mitsprache', folgen: { geld: -15, stimmung: { arbeiter: 4, unternehmer: -2 }, tempo: { mehr: -0.03, monate: 3 } }, merk: 'dass du alle an einen Tisch geholt hast' },
      { name: 'Den Belegschaften den Rücken stärken', text: 'Die Unternehmer reden von Enteignung mit Kaffeepause.', schlagzeile: 'Regierung stellt sich hinter die Belegschaften', folgen: { stimmung: { arbeiter: 8, bauern: -1, unternehmer: -12 }, hier: { arbeiter: 4 } }, merk: 'dass du dich vor die Belegschaften gestellt hast', gunst: -1 },
    ],
  },
  reportage: {
    umfang: 'land', titel: '„So leben wir“', figur: 'reporterin', wo: 'unmut',
    text: 'Zwölf Seiten über einen Hinterhof {im}: eine Familie, ein Zimmer, ein Eimer unter dem Loch im Dach. Morgen wird gedruckt. Sie fragt, ob du vorher etwas sagen willst.',
    anzeichen: 'Eine Reporterin fragt sich in {stadt} von Tür zu Tür. Sie bekommt viel Kaffee und viel zu hören.',
    reift: { grund: 4, durch: { aerger: 14, wohnungsnot: 10, truemmer: 4 } }, ab: 6,
    wahlen: [
      { name: 'Kein Kommentar', text: 'Steht dann auch so da.', schlagzeile: 'Zwölf Seiten Hinterhof, kein Kommentar', folgen: { stimmung: { arbeiter: -5, bauern: -2, unternehmer: -2 }, hier: { arbeiter: -4 } }, merk: 'dass du keinen Kommentar hattest', gunst: -1 },
      { name: 'Hinfahren und das Dach richten', text: 'Genau dieses eine. Die anderen Höfe lesen auch Zeitung.', schlagzeile: 'Hoher Besuch im Hinterhof, das Dach ist dicht', folgen: { geld: -35, vorrat: { holz: -10 }, stimmung: { arbeiter: 1, bauern: -4 }, hier: { arbeiter: 11, bauern: 5, unternehmer: 5 } }, merk: 'dass du hingefahren bist und das Dach gerichtet hast', gunst: 1 },
      { name: 'Den Verlag anrufen', text: 'Die Seiten erscheinen nicht. Dass sie fehlen, spricht sich herum.', schlagzeile: 'Reportage erscheint nicht, zwölf Seiten fehlen', folgen: { stimmung: { arbeiter: -1, unternehmer: 2 }, danach: { art: 'enthuellung', monate: 5 } }, merk: 'dass du ihre Reportage gestoppt hast', gunst: -1 },
    ],
  },
  enthuellung: {
    umfang: 'land', titel: 'Die fehlenden zwölf Seiten', figur: 'reporterin', wo: 'unmut', reift: null,
    text: 'Die gestoppte Reportage ist wieder da, als Handzettel, tausendfach abgezogen. Auf der ersten Seite steht jetzt auch, wer damals im Verlag angerufen hat.',
    anzeichen: 'In den Straßenbahnen gehen Zettel von Hand zu Hand. Wer sie liest, schaut danach aus dem Fenster.',
    wahlen: [
      { name: 'Alles abstreiten', text: 'Die Telefonistin erinnert sich gut.', schlagzeile: 'Regierung bestreitet den Anruf im Verlag', folgen: { stimmung: { arbeiter: -10, bauern: -5, unternehmer: -5 } }, merk: 'dass du den Anruf abgestritten hast', gunst: -1 },
      { name: 'Entschuldigen und nachdrucken', text: 'Auf Staatskosten, mit Vorwort.', schlagzeile: 'Regierung entschuldigt sich und lässt nachdrucken', folgen: { geld: -30, stimmung: { arbeiter: -2, bauern: -1, unternehmer: -4 }, hier: { arbeiter: 6 } }, merk: 'dass du dich entschuldigt hast', gunst: 1 },
      { name: 'Handzettel einsammeln', text: 'Jetzt liest sie wirklich jeder.', schlagzeile: 'Polizei sammelt Handzettel ein', folgen: { stimmung: { arbeiter: -12, unternehmer: 2 }, tempo: { mehr: 0.02, monate: 3 } }, merk: 'dass du die Handzettel hast einsammeln lassen', gunst: -1 },
    ],
  },
  hochwasser: {
    umfang: 'land', titel: 'Das Wasser steigt', ernst: true, figur: 'buergermeisterin', wo: 2,
    text: 'Der Rhein steht in den Kellern, und oben regnet es weiter. Am Deich fehlen Säcke, Hände und Schlaf. Zwei Dörfer lassen sich halten oder die Stadt, sagt sie. Für beides reicht es nicht von allein.',
    anzeichen: 'Pegelmeldung: Der Rhein führt so viel Wasser wie seit Jahren nicht. In den Bergen taut es.',
    reift: { grund: 2, durch: { nass: 34 }, braucht: { nass: 0.5 } }, monate: [1, 2, 3, 6], ab: 5,
    wahlen: [
      { name: 'Die Stadt halten', text: 'Die Wiesen laufen voll, und zwei Dörfer mit ihnen.', schlagzeile: 'Hochwasser: Die Stadt hält, zwei Dörfer nicht', folgen: { verlust: { getreide: 8, vieh: 3 }, stimmung: { bauern: -6 }, hier: { arbeiter: 5, bauern: -12, unternehmer: 5 } }, merk: 'dass du die Dörfer geopfert hast' },
      { name: 'Die Dörfer halten', text: 'In der Altstadt fahren sie Boot.', schlagzeile: 'Hochwasser: Die Dörfer halten, die Altstadt nicht', folgen: { verlust: { gueter: 5 }, tempo: { mehr: -0.03, monate: 3 }, stimmung: { bauern: 5 }, hier: { arbeiter: -8, bauern: 8, unternehmer: -7 } }, merk: 'dass du die Stadt hast volllaufen lassen', gunst: -1 },
      { name: 'Beides, mit allem, was fährt', text: 'Zwei Wochen lang steht dafür woanders die Arbeit.', schlagzeile: 'Hochwasser: Das ganze Land schleppt Säcke', folgen: { geld: -55, vorrat: { holz: -15, stein: -12 }, tempo: { mehr: -0.08, monate: 2 }, hier: { arbeiter: 6, bauern: 7, unternehmer: 4 } }, merk: 'dass du am Deich alles in Bewegung gesetzt hast', gunst: 1 },
    ],
  },
  messe: {
    umfang: 'land', titel: 'Messe in Hannover', figur: 'unternehmer', wo: 0,
    text: 'Zehn Hallen, tausend Aussteller und ein Fischbrötchen, das berühmter ist als jede Maschine. Er will wissen, wie groß der Stand des Landes wird.',
    anzeichen: 'In Hannover werden Betten knapp. Vermietet werden auch Sofas und eine Badewanne.',
    reift: { grund: 6, durch: { werke: 12, handel: 5, zuversicht: 6 }, braucht: { werke: 0.2 } }, monate: [3, 4], ab: 5,
    wahlen: [
      { name: 'Dieses Jahr nicht', text: 'Das Geld wird für Dächer gebraucht.', schlagzeile: 'Messe in Hannover ohne uns', folgen: { stimmung: { arbeiter: 2, unternehmer: -8 }, hier: { unternehmer: -5 } }, merk: 'dass du die Messe ausgelassen hast', gunst: -1 },
      { name: 'Kleiner Stand', text: 'Ein Tisch, ein Radio, ein stolzer Lehrling.', schlagzeile: 'Ein Tisch und ein Radio auf der Messe', folgen: { geld: -20, vorrat: { gueter: -2 }, stimmung: { unternehmer: 4 }, hier: { arbeiter: 2, unternehmer: 4 } }, merk: 'dass du mit einem Tisch zur Messe gekommen bist' },
      { name: 'Die große Halle', text: 'Glas, Stahl, Fahnen. In Bayern rechnet man nach, was das gekostet hat.', schlagzeile: 'Große Halle für das Land auf der Messe', folgen: { geld: -70, vorrat: { stahl: -5, gueter: -6 }, stimmung: { arbeiter: -2, bauern: -5, unternehmer: 11 }, hier: { arbeiter: 6, unternehmer: 6 }, tempo: { mehr: 0.04, monate: 12 } }, merk: 'dass du die große Halle bezahlt hast', gunst: 1 },
    ],
  },
  fussball: {
    umfang: 'land', titel: 'Das Endspiel', figur: 'gewerkschafter', wo: 'werke',
    text: 'Am Samstag spielt die Elf {im} um die Meisterschaft, und um halb drei hat Schicht zu sein. In der Halle steht ein Radio. Es ist angeblich kaputt, aber nur bis zum Anpfiff.',
    anzeichen: 'In {stadt} werden Schals gestrickt, im Sommer. Es muss etwas Ernstes sein.',
    reift: { grund: 7, durch: { werke: 5, zuversicht: 10 } }, monate: [4, 5, 6], ab: 4,
    wahlen: [
      { name: 'Schicht ist Schicht', text: 'Die Fehlquote an diesem Nachmittag ist beachtlich.', schlagzeile: 'Endspiel ohne Zuhörer: Die Schicht geht vor', folgen: { stimmung: { arbeiter: -6, unternehmer: 4 }, hier: { arbeiter: -4 } }, merk: 'dass du beim Endspiel hast arbeiten lassen', gunst: -1 },
      { name: 'Radio an, Bänder langsam', text: 'Bei jedem Tor fällt ein Schraubenschlüssel.', schlagzeile: 'Endspiel am Band: Das Radio läuft', folgen: { tempo: { mehr: -0.04, monate: 1 }, stimmung: { arbeiter: 4, unternehmer: -2 } }, merk: 'dass du das Radio erlaubt hast', gunst: 1 },
      { name: 'Volksfest mit Freibier', text: 'Der Montag danach fällt auch aus.', schlagzeile: 'Volksfest zum Endspiel, Freibier inklusive', folgen: { geld: -30, vorrat: { nahrung: -12 }, tempo: { mehr: -0.06, monate: 1 }, stimmung: { arbeiter: 6, bauern: 2, unternehmer: -5 }, hier: { arbeiter: 4, bauern: 2 } }, merk: 'dass du ein Volksfest bezahlt hast', gunst: 1 },
    ],
  },
  bauprogramm: {
    umfang: 'land', titel: 'Wohnungen, aber welche?', figur: 'buergermeisterin', wo: 'not',
    text: 'Die Städte wollen bauen, und zwar sofort. Auf ihrem Plan stehen schlichte Blocks, alle gleich, in einem Jahr fertig. Der Architekt daneben sieht aus, als hätte er Zahnschmerzen.',
    anzeichen: 'Auf dem Wohnungsamt {im} werden Nummern ausgegeben. Heute ist die 412 dran, von vorgestern.',
    reift: { grund: 3, durch: { wohnungsnot: 18, truemmer: 5 }, braucht: { wohnungsnot: 0.15 } }, ab: 7,
    wahlen: [
      { name: 'Das regelt der Markt', text: 'Gebaut wird dort, wo es sich lohnt.', schlagzeile: 'Kein Staatsgeld für neue Wohnungen', folgen: { stimmung: { arbeiter: -7, unternehmer: 7 }, hier: { arbeiter: -4 } }, merk: 'dass du den Wohnungsbau dem Markt überlassen hast', gunst: -1 },
      { name: 'Schnelle Blocks', text: 'Dünne Wände. Man kennt bald das Lieblingslied der Nachbarn.', schlagzeile: 'Schnelle Blocks gegen die Wohnungsnot', folgen: { geld: -60, vorrat: { stein: -8 }, suchende: -14, stimmung: { arbeiter: 4, unternehmer: -4 }, hier: { arbeiter: 4 } }, merk: 'dass du die schnellen Blocks gebaut hast', gunst: 1 },
      { name: 'Material für alle, die selbst bauen', text: 'Holz und Stein für jeden mit Schaufel. Das dauert.', schlagzeile: 'Holz und Stein für alle, die selbst bauen', folgen: { geld: -45, vorrat: { holz: 24, stein: 24 }, stimmung: { arbeiter: 1, bauern: 5, unternehmer: -5 } }, merk: 'dass du den Leuten Material zum Selberbauen gegeben hast' },
    ],
  },
  kartoffelkaefer: {
    umfang: 'land', titel: 'Der Käfer mit den Streifen', figur: 'baeuerin', wo: 'hoefe',
    text: 'Zehn Streifen, sechs Beine, großer Appetit: Der Kartoffelkäfer sitzt {im} auf jedem zweiten Blatt. Sie hat dir ein Einmachglas voll mitgebracht. Der Deckel ist nicht ganz zu.',
    anzeichen: 'In den Schulen {im} hängen Bilder von einem gestreiften Käfer. Darunter steht „Gesucht“.',
    reift: { grund: 5, durch: { hoefe: 14, trocken: 8 }, braucht: { hoefe: 0.2 } }, monate: [4, 5, 6, 7], ab: 4,
    wahlen: [
      { name: 'Die Natur machen lassen', text: 'Der Käfer nimmt das Angebot an.', schlagzeile: 'Der Käfer frisst weiter', folgen: { verlust: { nahrung: 22 }, stimmung: { arbeiter: -2, bauern: -8 } }, merk: 'dass du dem Käfer die Felder überlassen hast', gunst: -1 },
      { name: 'Schulfrei zum Sammeln', text: 'Ein Pfennig je Käfer. Die Lehrer sind dagegen, die Kinder reich.', schlagzeile: 'Schulfrei: Kinder sammeln Käfer', folgen: { geld: -12, stimmung: { arbeiter: -4, bauern: 6, unternehmer: -2 } }, merk: 'dass du die Schulkinder hast sammeln lassen', gunst: 1 },
      { name: 'Aus der Luft spritzen', text: 'Wirkt sofort. Die Bienen fragt niemand.', schlagzeile: 'Flugzeuge spritzen gegen den Käfer', folgen: { geld: -40, stimmung: { arbeiter: -2, bauern: 2, unternehmer: 4 }, vorrat: { nahrung: 10 }, danach: { art: 'stilleFelder', monate: 9 } }, merk: 'dass du die Felder hast spritzen lassen' },
    ],
  },
  stilleFelder: {
    umfang: 'land', titel: 'Stille Felder', figur: 'baeuerin', wo: 'hoefe', reift: null,
    text: 'Der Käfer ist weg. Die Bienen auch. In den Obstgärten {im} blüht alles, und es summt nichts. „So leise war es hier noch nie“, sagt sie, und es ist kein Lob.',
    anzeichen: 'Imker {im} stellen ihre Kästen ins Haus. Es fliegt ohnehin nichts mehr hinein.',
    wahlen: [
      { name: 'Das gibt sich', text: 'Vielleicht. Die Äpfel fallen dieses Jahr aus.', schlagzeile: 'Keine Bienen, keine Äpfel, keine Hilfe', folgen: { verlust: { nahrung: 16 }, stimmung: { bauern: -6 }, hier: { bauern: -6 } }, merk: 'dass dir die Bienen egal waren', gunst: -1 },
      { name: 'Gift verbieten', text: 'Dann kommt eben der Käfer wieder.', schlagzeile: 'Käfergift verboten', folgen: { stimmung: { arbeiter: 2, bauern: 2, unternehmer: -7 }, tempo: { mehr: -0.02, monate: 6 } }, merk: 'dass du das Gift verboten hast', gunst: 1 },
      { name: 'Imker bezahlen', text: 'Ein Bienenvolk auf Staatskosten. Beamte, die stechen, gab es bisher nicht.', schlagzeile: 'Bienenvölker auf Staatskosten', folgen: { geld: -35, stimmung: { bauern: 6, unternehmer: -1 } }, merk: 'dass du den Imkern geholfen hast', gunst: 1 },
    ],
  },
  lastenausgleich: {
    umfang: 'land', titel: 'Wer alles verlor und wer nichts', wo: -1, einmal: true, absender: { name: 'Dr. Agathe Lindholm', amt: 'Leiterin der Ausgleichskommission', ort: 'Bonn' },
    text: 'Die einen haben ihr Haus noch, die anderen nur den Schlüssel dazu. Die Kommission schlägt vor: Wer viel gerettet hat, gibt denen, die nichts mehr haben. Im Flur stehen beide Schlangen, streng getrennt.',
    anzeichen: 'In Bonn tagt eine Kommission über Gewinner und Verlierer des Krieges. Vor der Tür stehen beide.',
    reift: { grund: 6, durch: { wohnungsnot: 8, kasseVoll: 6, aergerArbeiter: 5 } }, ab: 14,
    wahlen: [
      { name: 'Vertagen', text: 'Gerechtigkeit hat noch keinen Termin.', schlagzeile: 'Lastenausgleich vertagt', folgen: { stimmung: { arbeiter: -6, bauern: -1, unternehmer: 6 } } },
      { name: 'Kleiner Ausgleich', text: 'Für Möbel reicht es. Für ein Haus nicht.', schlagzeile: 'Kleiner Ausgleich für alle, die alles verloren', folgen: { geld: -40, stimmung: { arbeiter: 4, unternehmer: -4 } } },
      { name: 'Großer Ausgleich', text: 'Eine Abgabe auf jedes gerettete Haus.', schlagzeile: 'Große Abgabe auf gerettete Häuser', folgen: { geld: 30, stimmung: { arbeiter: 10, bauern: -8, unternehmer: -13 }, laufend: { stimmung: { arbeiter: 2, unternehmer: -3 }, monate: 8 } } },
    ],
  },
  stromsperre: {
    umfang: 'land', titel: 'Licht aus um acht', figur: 'direktor', wo: 'werke',
    text: 'Das Netz schafft nicht mehr alle. „Irgendwo muss es dunkel werden“, sagt er. „Ich empfehle: nicht bei mir.“',
    anzeichen: 'Abends flackern {im} die Lampen. Die Leute winken ihnen schon zu.',
    reift: { grund: 1, durch: { stromKnapp: 40, werke: 4 }, braucht: { stromKnapp: 0.1 } }, ab: 5,
    wahlen: [
      { name: 'Reihum abschalten', text: 'Jeder sitzt einmal im Dunkeln.', schlagzeile: 'Strom wird reihum abgeschaltet', folgen: { stimmung: { arbeiter: -5, bauern: -2, unternehmer: -5 }, tempo: { mehr: -0.04, monate: 2 } }, merk: 'dass bei ihm das Licht ausging', gunst: -1 },
      { name: 'Wohnviertel zuerst', text: 'Kerzen sind auch gemütlich. Einmal.', schlagzeile: 'Wohnviertel dunkel, Werke am Netz', folgen: { stimmung: { arbeiter: -8, unternehmer: 7 } }, merk: 'dass du die Werke am Netz gelassen hast', gunst: 1 },
      { name: 'Notaggregate mieten', text: 'Laut, teuer und durstig, aber hell.', schlagzeile: 'Notaggregate brummen im ganzen Land', folgen: { geld: -45, vorrat: { kohle: -15 }, stimmung: { arbeiter: 4, unternehmer: 2 } }, merk: 'dass du Notaggregate besorgt hast', gunst: 1 },
    ],
  },
  autobahn: {
    umfang: 'land', titel: 'Die Autobahn endet im Acker', wo: 3, einmal: true, absender: { name: 'Ludwig Hain', amt: 'Straßenmeister', ort: 'Kassel' },
    text: 'Südlich von Kassel hört die Autobahn mitten im Rübenfeld auf. Dahinter steht ein Schild: „Fortsetzung folgt“, von vor dem Krieg. Er hat es frisch gestrichen und fragt, ob es noch stimmt.',
    anzeichen: 'In Hessen wird ein altes Straßenschild neu gestrichen. Niemand weiß, warum.',
    reift: { grund: 8, durch: { arbeitslos: 8, werke: 5, kasseVoll: 6, aufbau: 5 } }, ab: 6,
    wahlen: [
      { name: 'Das Schild bleibt stehen', text: 'Die Rüben auch.', schlagzeile: 'Die Autobahn endet weiter im Rübenfeld', folgen: { stimmung: { bauern: 2, unternehmer: -5 }, hier: { arbeiter: -6, unternehmer: -7 } } },
      { name: 'Mit Baggern weiterbauen', text: 'Bis zur nächsten Stadt, quer durch drei Höfe.', schlagzeile: 'Bagger rollen: Die Autobahn wächst wieder', folgen: { geld: -55, vorrat: { stein: -14 }, stimmung: { bauern: -5, unternehmer: 6 }, hier: { bauern: -6, unternehmer: 7 }, tempo: { mehr: 0.04, monate: 14 } } },
      { name: 'Mit Schaufeln weiterbauen', text: 'Langsam, aber jede Hand bekommt Arbeit und Lohn.', schlagzeile: 'Schaufeln statt Bagger: Lohn für jede freie Hand', folgen: { vorrat: { stein: -14 }, stimmung: { arbeiter: 6, bauern: -2, unternehmer: -2 }, hier: { arbeiter: 8 }, laufend: { geld: -6, monate: 10 } } },
    ],
  },
  tueftler: {
    umfang: 'land', titel: 'Die Maschine, die allein wäscht', wo: 4, einmal: true, absender: { name: 'Gottlieb Häberle', amt: 'Mechaniker mit zwei Angestellten', ort: 'Stuttgart' },
    text: 'In einem Schuppen {im} wäscht eine Maschine Hemden, ganz allein. Sie wandert dabei durch den Raum, aber das bekommt er noch hin. Die Bank hat gelacht. Jetzt sollst du ihm glauben.',
    anzeichen: 'Aus einem Schuppen {im} kommen nachts Klopfen, Wasser und einmal ein Jubelschrei.',
    reift: { grund: 8, durch: { ladenLeer: 6, werke: 6, zuversicht: 6, kasseVoll: 4 } }, ab: 7,
    wahlen: [
      { name: 'Viel Glück wünschen', text: 'Ein Händedruck kostet nichts und wäscht nichts.', schlagzeile: 'Kein Geld für die Waschmaschine', folgen: { stimmung: { unternehmer: -5 }, hier: { arbeiter: -5, unternehmer: -8 } } },
      { name: 'Für ihn bürgen', text: 'Er stellt vierzig Leute ein. Die Bauern fragen, wer für ihre Kühe bürgt.', schlagzeile: 'Staat bürgt für die Waschmaschine', folgen: { geld: -45, stimmung: { bauern: -5, unternehmer: 7 }, hier: { arbeiter: 7, unternehmer: 8 }, tempo: { mehr: 0.03, monate: 12 } } },
      { name: 'Den Bauplan kaufen und verschenken', text: 'Jeder darf sie nachbauen. Der Erfinder schluckt.', schlagzeile: 'Waschmaschine für alle: Der Bauplan ist frei', folgen: { geld: -60, vorrat: { gueter: 8 }, stimmung: { arbeiter: 7, bauern: 4, unternehmer: -6 }, hier: { unternehmer: -6 } } },
    ],
  },
  stausee: {
    umfang: 'land', titel: 'Ein See, wo ein Dorf steht', figur: 'baeuerin', wo: 5, einmal: true,
    text: 'Ein Damm in den Bergen könnte halb Bayern mit Strom versorgen. Im Weg stehen einunddreißig Höfe und eine Kirche. „Den Turm sieht man dann noch“, sagt sie, „bei Niedrigwasser.“',
    anzeichen: 'In einem Tal {im} rammen Männer Pflöcke in die Wiesen, alle auf derselben Höhe.',
    reift: { grund: 8, durch: { stromKnapp: 10, kohleKnapp: 5, hoefe: 4, werke: 5 } }, ab: 8,
    wahlen: [
      { name: 'Das Dorf bleibt', text: 'Der Strom kommt weiter aus dem Schlot.', schlagzeile: 'Kein Damm: Das Dorf im Tal bleibt', folgen: { stimmung: { arbeiter: -4, bauern: 6, unternehmer: -8 }, hier: { bauern: 6 } }, merk: 'dass du das Dorf im Tal gelassen hast', gunst: 1 },
      { name: 'Das Dorf zieht um', text: 'Neue Höfe weiter oben, der Damm unten. Die Kirchenglocke nimmt man mit.', schlagzeile: 'Der Damm wird gebaut, ein Dorf zieht um', folgen: { geld: -70, vorrat: { stein: -12 }, stimmung: { arbeiter: 6, bauern: -8, unternehmer: 8 }, hier: { bauern: -11 }, tempo: { mehr: 0.05, monate: 18 } }, merk: 'dass du ein ganzes Dorf hast umziehen lassen', gunst: -1 },
      { name: 'Kleiner Damm oberhalb', text: 'Weniger Strom, trockene Füße, und beide Seiten murren ein bisschen.', schlagzeile: 'Kleiner Damm, das Dorf bleibt trocken', folgen: { geld: -45, vorrat: { stein: -8 }, stimmung: { arbeiter: 1, bauern: 1, unternehmer: 1 }, hier: { arbeiter: 4, unternehmer: 2 }, tempo: { mehr: 0.02, monate: 12 } }, merk: 'dass du den kleinen Damm gewählt hast' },
    ],
  },
  gelberNebel: {
    umfang: 'land', titel: 'Gelber Nebel über der Stadt', figur: 'reporterin', wo: 1,
    text: 'In {stadt} hängt der Rauch seit Tagen fest. Die Wäsche wird draußen grau, die Kinder husten. Sie hat ein weißes Taschentuch eine Stunde ans Fenster gehängt und legt es dir vor.',
    anzeichen: 'An der Ruhr hängen die Leute ihre Wäsche wieder in die Küche.',
    reift: { grund: 0, durch: { schlote: 16, stromKnapp: 3 }, braucht: { schlote: 0.35 } }, monate: [9, 10, 11, 0, 1, 2], ab: 9,
    wahlen: [
      { name: 'Auf Wind warten', text: 'Rauch ist Arbeit, sagen die einen. Die anderen husten.', schlagzeile: 'Kein Mittel gegen den gelben Nebel', folgen: { stimmung: { arbeiter: -6, bauern: -4, unternehmer: 4 }, hier: { arbeiter: -7 } }, merk: 'dass du auf den Wind gewartet hast', gunst: -1 },
      { name: 'Werke drosseln', text: 'Drei Monate langsamer.', schlagzeile: 'Werke drosseln gegen den gelben Nebel', folgen: { tempo: { mehr: -0.09, monate: 3 }, stimmung: { arbeiter: 4, bauern: 4, unternehmer: -8 }, hier: { arbeiter: 5 } }, merk: 'dass du die Werke gedrosselt hast', gunst: 1 },
      { name: 'Höhere Schlote bauen', text: 'Der Rauch zieht weiter, nach Westfalen und zu den Bauern.', schlagzeile: 'Höhere Schlote gegen den gelben Nebel', folgen: { geld: -50, vorrat: { stein: -14 }, stimmung: { bauern: -6, unternehmer: 1 }, hier: { arbeiter: 6 } }, merk: 'dass du höhere Schlote gebaut hast' },
    ],
  },

  /* ---------- Europa: der Testlauf mit acht Staaten ---------- */

  grubenunglueck: {
    umfang: 'europa', titel: 'Unglück in der Grube', wo: 0, absender: { name: 'Der Betriebsrat', amt: 'im Namen der Bergleute' },
    text: 'Ein Stollen ist eingestürzt. Die Bergleute verlangen, dass die Arbeit ruht, bis alles gesichert ist.',
    anzeichen: 'Bergleute melden Risse im Gestein.',
    reift: { grund: 1, durch: { gruben: 10 }, braucht: { gruben: 0.1 } },
    wahlen: [
      { name: 'Weiterarbeiten', text: 'Das Erz wird gebraucht.', folgen: { stimmung: { arbeiter: -10, bauern: -2, unternehmer: 2 } } },
      { name: 'Stollen sichern', text: 'Kostet Holz und Geld.', folgen: { geld: -30, vorrat: { holz: -10 }, stimmung: { arbeiter: 7, unternehmer: -2 }, ansehen: 2 } },
    ],
  },
  missernte: {
    umfang: 'europa', titel: 'Hagel vernichtet die Ernte', wo: 0, absender: { name: 'Die Höfe', amt: 'aus drei Tälern' },
    text: 'In drei Tälern steht kein Halm mehr. Die Bauern bitten um Hilfe.',
    anzeichen: 'Die Wetterwarte warnt vor schweren Gewittern über den Feldern.',
    reift: { grund: 2, durch: { hoefe: 8, trocken: 5, nass: 5 } }, monate: [5, 6, 7, 8],
    wahlen: [
      { name: 'Den Markt machen lassen', text: 'Wer hat, der verkauft.', folgen: { stimmung: { arbeiter: -5, bauern: -8, unternehmer: 4 } } },
      { name: 'Speicher öffnen', text: 'Der Staat gibt ab, was er hat.', folgen: { vorrat: { nahrung: -14 }, stimmung: { arbeiter: 3, bauern: 7 } } },
    ],
  },
  weltausstellung: {
    umfang: 'europa', titel: 'Einladung zur Weltausstellung', wo: 0, absender: { name: 'Das Ausstellungskomitee', amt: 'mit goldenem Briefkopf', ort: 'Brüssel' },
    text: 'Brüssel lädt ein. Ein eigener Pavillon zeigt der Welt, was dein Land kann.',
    anzeichen: 'In Brüssel wird ein Messegelände vermessen. Einladungen sind im Druck.',
    reift: { grund: 4, durch: { kasseVoll: 6, zuversicht: 4 } },
    wahlen: [
      { name: 'Absagen', text: 'Kein Geld für Glas und Fahnen.', folgen: { ansehen: -2 } },
      { name: 'Kleiner Stand', text: 'Bescheiden, aber da.', folgen: { geld: -25, ansehen: 4, beziehung: 2 } },
      { name: 'Großer Pavillon', text: 'Eindruck kostet.', folgen: { geld: -90, vorrat: { stahl: -6, gueter: -6 }, ansehen: 12, beziehung: 5, stimmung: { arbeiter: -2, unternehmer: 8 } } },
    ],
  },
  fluechtlinge: {
    umfang: 'europa', titel: 'Familien an der Grenze', wo: 0, absender: { name: 'Die Grenzstation', amt: 'dringend' },
    text: 'Hunderte haben ihre Heimat verloren und bitten um Aufnahme.',
    anzeichen: 'Von der Grenze werden Familien mit Handkarren gemeldet.',
    reift: { grund: 7, durch: {} },
    wahlen: [
      { name: 'Grenze schließen', text: 'Es fehlt schon jetzt an allem.', folgen: { stimmung: { arbeiter: -2, unternehmer: -5 }, ansehen: -4 } },
      { name: 'Aufnehmen', text: 'Sie brauchen Essen, bald arbeiten sie mit.', folgen: { vorrat: { nahrung: -16 }, stimmung: { arbeiter: -3, bauern: 2, unternehmer: 6 }, ansehen: 5, tempo: { mehr: 0.06, monate: 12 } } },
    ],
  },
  erfinder: {
    umfang: 'europa', titel: 'Ein Tüftler klopft an', wo: 0, absender: { name: 'Eine Ingenieurin', amt: 'mit Koffer voller Pläne' },
    text: 'Eine Ingenieurin behauptet, ihre Steuerung lasse jede Maschine schneller laufen.',
    anzeichen: 'Im Patentamt redet man über eine Ingenieurin, die nicht mehr geht.',
    reift: { grund: 5, durch: { werke: 6 } },
    wahlen: [
      { name: 'Wegschicken', text: 'Davon gibt es viele.', folgen: {} },
      { name: 'Werkstatt bezahlen', text: 'Ein Jahr lang schnellere Betriebe.', folgen: { geld: -55, tempo: { mehr: 0.1, monate: 14 }, stimmung: { unternehmer: 3 } } },
    ],
  },
  hafenstreik: {
    umfang: 'europa', titel: 'Die Packer legen die Arbeit nieder', wo: 0, absender: { name: 'Die Packer', amt: 'von der Verladerampe' },
    text: 'An den Verladerampen steht alles. Die Arbeiter wollen mehr Lohn.',
    anzeichen: 'An den Verladerampen wird mehr diskutiert als verladen.',
    reift: { grund: 1, durch: { handel: 6, aergerArbeiter: 8, lohnsteuer: 5 }, braucht: { handel: 0.02 } },
    wahlen: [
      { name: 'Hart bleiben', text: 'Zwei Monate läuft es schleppend.', folgen: { tempo: { mehr: -0.15, monate: 2 }, stimmung: { arbeiter: -6, unternehmer: 4 } } },
      { name: 'Mehr Lohn', text: 'Kostet die Staatskasse.', folgen: { geld: -45, stimmung: { arbeiter: 7, unternehmer: -4 } } },
    ],
  },
  rauch: {
    umfang: 'europa', titel: 'Gelber Nebel über der Stadt', wo: 0, absender: { name: 'Eine Ärztin', amt: 'aus der Kinderklinik' },
    text: 'Die Schlote ziehen nicht ab, Kinder husten. Zeitungen drucken Bilder davon.',
    anzeichen: 'Ärzte zählen mehr Husten als sonst, vor allem unter den Schloten.',
    reift: { grund: 0, durch: { schlote: 14 }, braucht: { schlote: 0.25 } },
    wahlen: [
      { name: 'Abwarten', text: 'Der Wind wird drehen.', folgen: { stimmung: { arbeiter: -7, bauern: -6, unternehmer: 2 }, ansehen: -2 } },
      { name: 'Werke drosseln', text: 'Drei Monate langsamer.', folgen: { tempo: { mehr: -0.12, monate: 3 }, stimmung: { arbeiter: 4, bauern: 5, unternehmer: -7 } } },
      { name: 'Höhere Schlote', text: 'Teuer, dafür Ruhe.', folgen: { geld: -50, vorrat: { stein: -12 }, stimmung: { arbeiter: 3 } } },
    ],
  },
  kredit: {
    umfang: 'europa', titel: 'Ein Bankhaus bietet Geld', wo: 0, absender: { name: 'Ein Bankhaus', amt: 'diskret', ort: 'Zürich' },
    text: 'Ein Haus aus Zürich würde helfen. Es verlangt dafür Einblick in die Bücher, und das spricht sich herum.',
    anzeichen: 'Ein Herr aus Zürich hat im Finanzministerium seinen Hut vergessen. Er kommt sicher wieder.',
    reift: { grund: 0, durch: { kasseLeer: 16 }, braucht: { kasseLeer: 0.4 } },
    wahlen: [
      { name: 'Ablehnen', text: 'Lieber arm als abhängig.', folgen: { stimmung: { bauern: 3 } } },
      { name: 'Annehmen', text: 'Geld sofort, das Ansehen leidet.', folgen: { geld: 90, ansehen: -6, stimmung: { bauern: -5, unternehmer: 3 } } },
    ],
  },
  denkmal: {
    umfang: 'europa', titel: 'Ein Denkmal für die Gründung', wo: 0, absender: { name: 'Der Festausschuss', amt: 'einstimmig' },
    text: 'Zum Jahrestag wünschen sich viele etwas, das bleibt.',
    anzeichen: 'Ein Festausschuss hat sich gegründet und tagt schon zum dritten Mal.',
    reift: { grund: 0, durch: { kasseVoll: 12 }, braucht: { kasseVoll: 0.4 } },
    wahlen: [
      { name: 'Schlichte Feier', text: 'Musik und Reden.', folgen: { geld: -10, stimmung: { arbeiter: 1, bauern: 2 } } },
      { name: 'Denkmal bauen', text: 'Stein und Stahl für die Ewigkeit.', folgen: { geld: -70, vorrat: { stein: -20, stahl: -5 }, stimmung: { arbeiter: -3, bauern: 3, unternehmer: 6 }, ansehen: 8 } },
      { name: 'Volkspark anlegen', text: 'Grün statt Bronze.', folgen: { geld: -60, vorrat: { holz: -15 }, stimmung: { arbeiter: 7, unternehmer: 2 }, ansehen: 4 } },
    ],
  },
  proteste: {
    umfang: 'europa', titel: 'Tausende auf dem Platz', wo: 0, absender: { name: 'Der Polizeipräsident', amt: 'am Telefon' },
    text: 'Vor dem Regierungssitz wird es laut. Die Polizei wartet auf eine Anweisung.',
    anzeichen: 'Auf dem Platz vor dem Regierungssitz werden Reden gehalten, erst von zwanzig Leuten, dann von zweihundert.',
    reift: { grund: 0, durch: { aerger: 22 }, braucht: { aerger: 0.3 } },
    wahlen: [
      { name: 'Räumen lassen', text: 'Schnell und bitter.', folgen: { stimmung: { arbeiter: -11, bauern: -3, unternehmer: 4 }, ansehen: -4 } },
      { name: 'Hinausgehen und reden', text: 'Einmalige Hilfen für Familien.', folgen: { geld: -40, stimmung: { arbeiter: 8, bauern: 3, unternehmer: -2 } } },
    ],
  },
  schmuggler: {
    umfang: 'europa', titel: 'Schmuggler gefasst', wo: 0, absender: { name: 'Der Zoll', amt: 'mit beschlagnahmter Ware' },
    text: 'Der Zoll hat eine Ladung Güter beschlagnahmt. Der Eigentümer hat Freunde im Nachbarland.',
    anzeichen: 'An der Grenze fahren nachts Lastwagen ohne Licht.',
    reift: { grund: 1, durch: { handel: 7, ladenLeer: 5 }, braucht: { handel: 0.02 } },
    wahlen: [
      { name: 'Zurückgeben', text: 'Um des Friedens willen.', folgen: { beziehung: 4, stimmung: { arbeiter: -4, unternehmer: 2 } } },
      { name: 'Behalten', text: 'Gesetz ist Gesetz.', folgen: { vorrat: { gueter: 10 }, beziehung: -5, stimmung: { arbeiter: 4, unternehmer: -2 } } },
    ],
  },
  gelehrte: {
    umfang: 'europa', titel: 'Streit um die Hochschule', wo: 0, absender: { name: 'Zwei Professoren', amt: 'getrennt angereist' },
    text: 'Zwei Städte wollen die neue Technische Hochschule. Eine Entscheidung verärgert immer jemanden.',
    anzeichen: 'Zwei Städte haben am selben Tag denselben Grundstein bestellt.',
    reift: { grund: 0, durch: { gross: 8 }, braucht: { gross: 0.5 } },
    wahlen: [
      { name: 'Vertagen', text: 'Niemand ist zufrieden.', folgen: { stimmung: { arbeiter: -2, unternehmer: -5 } } },
      { name: 'Eine richtig gute', text: 'Ein Leuchtturm.', folgen: { geld: -80, ansehen: 7, stimmung: { arbeiter: -2, unternehmer: 7 }, tempo: { mehr: 0.05, monate: 24 } } },
      { name: 'Zwei kleine', text: 'Für jeden etwas.', folgen: { geld: -80, stimmung: { arbeiter: 4, bauern: 4, unternehmer: 2 } } },
    ],
  },

  /* ---------- Nachspiele der Schnapsideen, siehe schnapsideen.ts. Neues immer ans Ende: Die Stelle in der Liste mischt beim Zufall mit. ---------- */

  duennbier: {
    umfang: 'land', titel: 'Das Bier wird dünn', wo: -1, absender: { name: 'Xaver Niedermoser', amt: 'Obmann der Brauer', ort: 'München' },
    text: 'Am Preis ist nichts mehr zu machen, also sparen die Brauer am Malz. Durch ein volles Glas kann man inzwischen die Zeitung lesen, auch das Kleingedruckte.',
    anzeichen: 'Am Stammtisch hält einer sein Glas gegen das Licht und sagt lange nichts.', reift: null,
    wahlen: [
      { name: '„Wasser ist auch gesund“', text: 'Du sagst es im Rundfunk. In den Wirtshäusern wird es sehr still.', schlagzeile: 'Regierung empfiehlt Wasser, das Wirtshaus schweigt', folgen: { stimmung: { arbeiter: -6, bauern: -2, unternehmer: 3 } } },
      { name: 'Bierprüfer schicken', text: 'Gesucht werden zwanzig Beamte. Es melden sich vierhundert.', schlagzeile: 'Bierprüfer unterwegs: Dienstbeginn um zehn, Dienstende singend', folgen: { geld: -18, stimmung: { arbeiter: 3, unternehmer: -5 } } },
      { name: 'Draufzahlen', text: 'Der Staat bezahlt das Malz, und die Brauer geloben Besserung.', schlagzeile: 'Staat zahlt das Malz: Der Schaum steht wieder', folgen: { stimmung: { arbeiter: 2 }, laufend: { geld: -6, monate: 5 } } },
    ],
  },
  dreiUhr: {
    umfang: 'land', titel: 'Um drei schläft das Amt noch immer', wo: -1, absender: { name: 'Adele Kirchgessner', amt: 'Pförtnerin im Ministerium', ort: 'Bonn' },
    text: 'Der Mittagsschlaf geht bis zwei. Es ist drei, und durch das ganze Haus zieht ein Schnarchen, am lautesten aus der Abteilung für Fleiß.',
    anzeichen: 'Im Ministerium geht nach dem Essen niemand mehr ans Telefon.', reift: null,
    wahlen: [
      { name: 'Schlafen lassen', text: 'Wer schläft, gibt kein Geld aus.', schlagzeile: 'Ministerium schläft weiter, die Kasse erholt sich', folgen: { geld: 10, stimmung: { unternehmer: -5 }, tempo: { mehr: -0.03, monate: 3 } } },
      { name: 'Fünfhundert Wecker kaufen', text: 'Alle klingeln um zwei. Einer geht vor.', schlagzeile: 'Fünfhundert Wecker um zwei: Bonn ist wach', folgen: { geld: -16, stimmung: { arbeiter: -1, unternehmer: 4 } } },
      { name: 'Schluss mit dem Schlaf', text: 'Die Kissen werden gegen Quittung eingesammelt.', schlagzeile: 'Kissen eingesammelt: Das Land gähnt', folgen: { stimmung: { arbeiter: -7, unternehmer: 6 }, tempo: { mehr: 0.03, monate: 3 } } },
    ],
  },
  dauergrinsen: {
    umfang: 'land', titel: 'Das ganze Land grinst', wo: -1, absender: { name: 'Ottokar Finsterwald', amt: 'Oberprüfer für Mienen', ort: 'Hannover' },
    text: 'Seit Wochen grinsen alle, sogar beim Zahnarzt. Niemand zahlt mehr, und der Oberprüfer geht abends nicht mehr gern allein nach Hause. Aus jedem Fenster lächelt jemand.',
    anzeichen: 'In der Straßenbahn lächeln plötzlich alle, und keiner fängt mit dem Aufhören an.', reift: null,
    wahlen: [
      { name: 'Weitergrinsen lassen', text: 'Es sieht freundlich aus, solange man nicht zu lange hinschaut.', schlagzeile: 'Das Land grinst weiter. Uns ist nicht wohl dabei', folgen: { stimmung: { arbeiter: -4, bauern: -4, unternehmer: -3 } } },
      { name: 'Die Steuer abschaffen', text: 'Alle dürfen wieder schauen, wie ihnen ist. Zehn Pfennig gibt es zurück.', schlagzeile: 'Schlechte Laune wieder frei: Das Land atmet auf und schimpft', folgen: { geld: -22, stimmung: { arbeiter: 2, bauern: 2, unternehmer: 1 } } },
      { name: 'Grinsen auch besteuern', text: 'Erlaubt ist nur noch ein mittleres Gesicht.', schlagzeile: 'Grinsen kostet jetzt auch: Muster für mittlere Gesichter hängen aus', folgen: { stimmung: { arbeiter: -6, bauern: -6, unternehmer: -4 }, laufend: { geld: 7, monate: 5 } } },
    ],
  },
  riesenzwerg: {
    umfang: 'land', titel: 'Ein Zwerg, höher als das Rathaus', wo: 'platz', absender: { name: 'Balduin Henkelmann', amt: 'Vorsitzender im Verschönerungsverein' },
    text: 'In {stadt} steht ein Gartenzwerg, der das Rathaus überragt. Der Verein wollte nur, dass man ihn vom Bahnhof aus sieht. Man sieht ihn auch vom nächsten Bahnhof aus.',
    anzeichen: 'In {stadt} hat der Verschönerungsverein sehr viel Stein bestellt und will nicht sagen, wofür.', reift: null,
    wahlen: [
      { name: 'Stehen lassen', text: 'Der Bürgermeister grüßt ihn morgens zuerst.', schlagzeile: 'Der Zwerg bleibt: Andere Städte messen schon ihre Türme', folgen: { stimmung: { bauern: -2, unternehmer: -4 }, hier: { arbeiter: 9, bauern: 7 } } },
      { name: 'Das Rathaus aufstocken', text: 'Zwei Stockwerke mehr, dann stimmt die Ordnung wieder.', schlagzeile: 'Rathaus wächst: Der Zwerg nimmt es gelassen', folgen: { geld: -30, vorrat: { stein: -6 }, hier: { arbeiter: 7, bauern: 5, unternehmer: 6 } } },
      { name: 'Den Zwerg abtragen', text: 'Aus der Mütze wird Straßenpflaster.', schlagzeile: 'Der große Zwerg ist weg. Die Stadt trauert in Hemdsärmeln', folgen: { vorrat: { stein: 14 }, stimmung: { arbeiter: -1 }, hier: { arbeiter: -10, bauern: -8, unternehmer: -3 } } },
    ],
  },
  senfstreit: {
    umfang: 'land', titel: 'Welcher Senf gehört dazu?', wo: -1, absender: { name: 'Brunhilde Sämann', amt: 'Sprecherin der Grillmeister', ort: 'Nürnberg' },
    text: 'Zum Staatsgericht gehört ein Staatssenf. Der Süden sagt süß, der Norden sagt scharf, und eine Familie in Hessen redet seit Sonntag nur noch schriftlich miteinander.',
    anzeichen: 'Auf einem Marktplatz stehen zwei Senftöpfe und zwei Lager, die sich nicht grüßen.', reift: null,
    wahlen: [
      { name: 'Scharf', text: 'In den Städten jubeln sie mit Tränen in den Augen.', schlagzeile: 'Scharf! Das Land weint und sagt, es sei vor Freude', folgen: { stimmung: { arbeiter: 3, bauern: -6 } } },
      { name: 'Süß', text: 'Auf den Dörfern läuten sie die Glocken.', schlagzeile: 'Süß! Der Norden tunkt aus Protest gar nicht mehr', folgen: { stimmung: { arbeiter: -4, bauern: 5 } } },
      { name: 'Beide, mit einer Kommission', text: 'Neun Fachleute kosten sich durch das Land. Der Bericht kommt, wenn sie satt sind.', schlagzeile: 'Senfkommission eingesetzt: Neun Leute, zwei Töpfe, kein Zeitplan', folgen: { geld: -20, stimmung: { arbeiter: 1, bauern: 2, unternehmer: -1 } } },
    ],
  },
  haushaltGefressen: {
    umfang: 'land', titel: 'Die Ministerin hat den Haushalt gefressen', wo: -1, absender: { name: 'Emil Federkiel', amt: 'Aktenbote, kurz vor der Rente', ort: 'Bonn' },
    text: 'Der Entwurf lag offen auf dem Tisch, 212 Seiten mit Anlagen. Liesel kaut noch. So gründlich hat ihn bisher niemand im Haus verarbeitet.',
    anzeichen: 'Im Landwirtschaftsministerium fehlen Akten. Dafür riecht es dort nach Wiese.', reift: null,
    wahlen: [
      { name: 'Dann gilt der alte', text: 'Der Haushalt vom letzten Jahr, mit neuem Datum.', schlagzeile: 'Neuer Haushalt sieht dem alten verblüffend ähnlich', folgen: { stimmung: { arbeiter: -1, bauern: 2, unternehmer: -5 } } },
      { name: 'Neu schreiben, auf Pappe', text: 'Drei Nächte Arbeit. Pappe schmeckt ihr nicht, das wurde geprüft.', schlagzeile: 'Haushalt jetzt auf Pappe: schwer zu lesen, noch schwerer zu kauen', folgen: { geld: -18, stimmung: { bauern: 1, unternehmer: 3 } } },
      { name: 'Liesel zurück auf die Weide', text: 'Mit Urkunde, Händedruck und lebenslang Heu.', schlagzeile: 'Liesel tritt zurück: „Muh“, erklärte sie der Presse', folgen: { stimmung: { arbeiter: -1, bauern: -9, unternehmer: 8 } } },
    ],
  },
  neuerMontag: {
    umfang: 'land', titel: 'Der Dienstag ist der neue Montag', wo: -1, absender: { name: 'Siegbert Morgenroth', amt: 'Kalendermacher', ort: 'Stuttgart' },
    text: 'Alle kommen müde, der Kaffee schmeckt nach Kanne, und jeder seufzt: typisch Dienstag. Der Kalendermacher fragt, was er für nächstes Jahr drucken soll.',
    anzeichen: 'Am Dienstagmorgen hört man in der Straßenbahn wieder das alte Seufzen.', reift: null,
    wahlen: [
      { name: 'Den Montag zurückholen', text: 'Er kommt pünktlich. Niemand holt ihn ab.', schlagzeile: 'Der Montag ist wieder da und tut, als wäre nichts gewesen', folgen: { stimmung: { arbeiter: -8, unternehmer: 6 } } },
      { name: 'Den Dienstag auch abschaffen', text: 'Der Mittwoch schaut schon nervös.', schlagzeile: 'Dienstag gestrichen, Mittwoch unter Verdacht', folgen: { stimmung: { arbeiter: 7, bauern: -2, unternehmer: -11 }, tempo: { mehr: -0.07, monate: 4 } } },
      { name: 'Den Sonntag verdoppeln', text: 'Zweimal ausschlafen, zweimal Braten, zweimal Besuch von Tante Hedwig.', schlagzeile: 'Zwei Sonntage je Woche: Der Braten wird knapp', folgen: { vorrat: { nahrung: -16 }, stimmung: { arbeiter: 4, bauern: 2, unternehmer: -5 }, tempo: { mehr: -0.04, monate: 3 } } },
    ],
  },
  rheinlandung: {
    umfang: 'land', titel: 'Die Rakete liegt im Rhein', wo: 2, absender: { name: 'Traugott Himmelreich', amt: 'Raketenbauer, vorher Dachdecker', ort: 'Köln' },
    text: 'Sie flog elf Sekunden, davon sieben nach oben. Jetzt schaut nur noch die Spitze aus dem Wasser, und ein Angler möchte wissen, ob er sie behalten darf.',
    anzeichen: 'Auf einer Wiese bei Köln zählt jemand laut rückwärts und fängt immer wieder von vorn an.', reift: null,
    wahlen: [
      { name: '„Es war immer ein U-Boot“', text: 'Du sagst es mit fester Stimme. Hinten im Saal hustet jemand.', schlagzeile: 'Regierung stellt klar: Der Mond war nie das Ziel', folgen: { stimmung: { arbeiter: -3, bauern: -2, unternehmer: -5 } } },
      { name: 'Bergen und einschmelzen', text: 'Zwei Kähne, ein Kran und ein sehr stiller Ingenieur.', schlagzeile: 'Rakete geborgen: Aus Zuversicht wird wieder Stahl', folgen: { geld: -10, vorrat: { stahl: 6 }, stimmung: { arbeiter: -1, bauern: -1, unternehmer: -2 } } },
      { name: 'Ein Ausflugsziel daraus machen', text: 'Rundfahrt um die Spitze, Kaffee und Kuchen an Bord.', schlagzeile: 'Einmal um die Rakete: Ausflugsdampfer auf Wochen ausgebucht', folgen: { geld: -22, stimmung: { arbeiter: 2, unternehmer: -3 }, laufend: { geld: 6, monate: 6 } } },
    ],
  },
  mondflug: {
    umfang: 'land', titel: 'Start! Sie fliegt wirklich', wo: 2, absender: { name: 'Traugott Himmelreich', amt: 'Raketenbauer, vorher Dachdecker', ort: 'Köln' },
    text: 'Eine Klasse aus der neuen Schule hat nachgerechnet und ein Komma verschoben. Seitdem fliegt sie, und zwar nach oben. Der erste Funkspruch vom Mond lautet: Hier ist auch Montag.',
    anzeichen: 'Auf einer Wiese bei Köln zählt jemand laut rückwärts und fängt immer wieder von vorn an.', reift: null,
    wahlen: [
      { name: 'Ein freier Tag für alle', text: 'Das ganze Land steht auf der Wiese und schaut nach oben.', schlagzeile: 'Wir sind oben! Das Land hat einen steifen Nacken und ist glücklich', folgen: { stimmung: { arbeiter: 2, bauern: 1 }, tempo: { mehr: -0.1, monate: 1 } } },
      { name: 'Den Bauplan verkaufen', text: 'Er passt auf eine Papiertüte. Es ist auch eine.', schlagzeile: 'Mondplan verkauft: Käufer sucht noch, wo oben ist', folgen: { geld: 70, stimmung: { arbeiter: -3, unternehmer: 4 } } },
      { name: 'Gleich noch eine bauen', text: 'Diesmal mit Fenster.', schlagzeile: 'Zweite Rakete bestellt, diesmal mit Vorhängen', folgen: { geld: -60, vorrat: { stahl: -8 }, stimmung: { arbeiter: 3, bauern: 1, unternehmer: 3 } } },
    ],
  },
  buxtehude: {
    umfang: 'land', titel: 'Durchbruch in Buxtehude', wo: 0, absender: { name: 'Hinnerk Tiefenbacher', amt: 'Tunnelmeister', ort: 'Buxtehude' },
    text: 'Sie sind durch. Es ist nicht Australien, sondern der Keller einer Bäckerei in Buxtehude. Unterwegs lag Kohle, und die Bäckerin fragt, wer die Wand bezahlt.',
    anzeichen: 'In einer Bäckerei in Buxtehude klopft es seit Tagen von unten.', reift: null,
    wahlen: [
      { name: 'Zuschütten und schweigen', text: 'Ein paar Säcke Kohle nimmst du mit. Der Tunnel war nie da.', schlagzeile: 'Tunnel? Welcher Tunnel?', folgen: { vorrat: { kohle: 10 }, stimmung: { arbeiter: -6, unternehmer: 1 } } },
      { name: 'Die Kohle fördern', text: 'Aus der Weltreise wird eine Zeche.', schlagzeile: 'Kohle statt Känguru: Der Tunnel lohnt sich doch', folgen: { geld: -24, vorrat: { kohle: 45 }, stimmung: { arbeiter: 1, bauern: -3 } } },
      { name: 'Umdrehen und weitergraben', text: 'Diesmal mit Kompass.', schlagzeile: 'Zweiter Versuch: Australien soll jetzt links liegen', folgen: { geld: -30, vorrat: { holz: -10, kohle: 10 }, stimmung: { arbeiter: 5, unternehmer: -5 } } },
    ],
  },
  bilderbuchsommer: {
    umfang: 'land', titel: 'Der Wetterminister ist ein Held', wo: -1, absender: { name: 'Cornelius Sonnleitner', amt: 'Minister für schönes Wetter', ort: 'Bonn' },
    text: 'Der Sommer war herrlich, und der Minister nimmt alle Schuld auf sich. Auf der Straße ziehen die Leute den Hut. Im Amt verlangt er ein größeres Fenster.',
    anzeichen: 'Der Wetterminister bittet um einen Termin und bringt seine Tabellen mit.', reift: null,
    wahlen: [
      { name: 'Höflich danken', text: 'Ein fester Händedruck, kein größeres Fenster.', schlagzeile: 'Dank für den Sommer, das Fenster bleibt klein', folgen: { stimmung: { arbeiter: 1, bauern: 2, unternehmer: -3 } } },
      { name: 'Einen Orden verleihen', text: 'Die Sonne am Bande, vergoldet.', schlagzeile: 'Orden für den Sommer: Minister und Sonne strahlen um die Wette', folgen: { geld: -18, stimmung: { arbeiter: 1, bauern: 4 } } },
      { name: 'Sonne ins Ausland verkaufen', text: 'Zwei Nachbarn haben schon angezahlt. Geliefert wird im nächsten Sommer.', schlagzeile: 'Sonne im Export: Im Inland wird es wolkig', folgen: { geld: 34, stimmung: { bauern: -7, unternehmer: 3 } } },
    ],
  },
  regenmacher: {
    umfang: 'land', titel: 'Der Wetterminister macht Regen', wo: -1, absender: { name: 'Cornelius Sonnleitner', amt: 'Minister für schönes Wetter', ort: 'Bonn' },
    text: 'So schön war das Wetter, dass seit Wochen kein Tropfen fiel. Der Minister steht jeden Abend mit Gießkanne und Leiter auf dem Dach. Die Bauern bringen ihm Wasser hinauf.',
    anzeichen: 'Der Wetterminister bittet um einen Termin und bringt seine Tabellen mit.', reift: null,
    wahlen: [
      { name: 'Weitergießen lassen', text: 'Unter der Leiter wächst schon etwas.', schlagzeile: 'Regen, aber nur vor dem Ministerium', folgen: { stimmung: { arbeiter: 1, bauern: -3, unternehmer: -3 } } },
      { name: 'Gießkannen für alle Höfe', text: 'Jede mit Wappen und Dienstnummer.', schlagzeile: 'Zehntausend Gießkannen rollen aufs Land', folgen: { geld: -24, stimmung: { arbeiter: -1, bauern: 6 } } },
      { name: 'Das Amt umbenennen', text: 'In „Ministerium für trockenes Wetter“. Alle Ziele sind sofort erreicht.', schlagzeile: 'Neues Türschild: Ministerium meldet vollen Erfolg', folgen: { geld: 8, stimmung: { bauern: -6, unternehmer: 3 } } },
    ],
  },
  suendenbock: {
    umfang: 'land', titel: 'Der Wetterminister ist schuld', wo: -1, absender: { name: 'Cornelius Sonnleitner', amt: 'Minister für schönes Wetter', ort: 'Bonn' },
    text: 'Es hat neun Wochen geregnet. Vor dem Ministerium stehen Bauern mit nassen Hüten, und der Minister sagt, der Antrag auf Sonne sei falsch ausgefüllt gewesen.',
    anzeichen: 'Der Wetterminister bittet um einen Termin und bringt seine Tabellen mit.', reift: null,
    wahlen: [
      { name: 'Dich vor ihn stellen', text: 'Du wirst nass. Er hat den Schirm.', schlagzeile: 'Regierung steht im Regen, und zwar wörtlich', folgen: { stimmung: { arbeiter: -2, bauern: -6 } } },
      { name: 'Den Minister entlassen', text: 'Er bekommt eine Abfindung. Beim Hinausgehen hört es auf zu regnen.', schlagzeile: 'Minister geht, Sonne kommt. Er spricht von Zufall', folgen: { geld: -16, stimmung: { arbeiter: 1, bauern: 2, unternehmer: -1 } } },
      { name: 'Schirme für alle', text: 'Schwarz, groß und mit Bundesadler am Griff.', schlagzeile: 'Schirme vom Staat: Jetzt scheint natürlich die Sonne', folgen: { geld: -30, stimmung: { arbeiter: 2, bauern: 2, unternehmer: 1 } } },
    ],
  },

  /* ---------- Vereine: acht Höhepunkte und vier Bündnisse, jede Partie höchstens eines davon je Wahlperiode ---------- */

  wanderung: {
    umfang: 'land', titel: 'Die große Wanderung nach Bonn', wo: 1, absender: spricht('kreisdenker'), verein: ['kreisdenker'],
    text: 'Die Kreisdenker sind in Essen nach Bonn aufgebrochen, mit Proviant für drei Wochen. Nach drei Wochen sind sie am Ziel und fallen sich in die Arme. Es ist Essen.',
    anzeichen: 'In Essen sind belegte Brote ausverkauft. Die Kreisdenker wollen zu Fuß nach Bonn.', reift: null,
    presse: { schicht: 'Drei Wochen unterwegs und wieder in Essen. Die Nachtschicht kennt das Gefühl', feld: 'Unser Ochse geht auch im Kreis. Er behauptet nur nicht, es sei Bonn', boerse: 'Essener Schuster melden das beste Quartal seit der Gründung' },
    wahlen: [
      { name: 'Feiern lassen', text: 'Sie jubeln über den Einzug in Bonn. Essen jubelt mit, es gibt Bier.', schlagzeile: 'Wanderung nach Bonn erreicht nach drei Wochen ihr Ziel: Essen', folgen: { stimmung: { arbeiter: 1, bauern: -2, unternehmer: -3 } } },
      { name: 'Einen Wegweiser aufstellen', text: 'Er zeigt nach Bonn. Sie haben ihn als Beweisstück mitgenommen.', schlagzeile: 'Wegweiser nach Bonn gestohlen. Die Polizei fragt jetzt nach dem Weg', folgen: { geld: -15, stimmung: { arbeiter: 1, bauern: 2, unternehmer: -1 } } },
      { name: 'Hinfahren und sie begrüßen', text: 'Du sagst: Willkommen in Bonn. Es ist der wärmste Applaus deiner Amtszeit.', schlagzeile: 'Regierung begrüßt Wanderer in Bonn, mitten in Essen', folgen: { stimmung: { arbeiter: 4, bauern: -2, unternehmer: -5 } } },
    ],
  },
  zweiterrhein: {
    umfang: 'land', titel: 'Ein zweiter Rhein', wo: 2, absender: spricht('geradelinie'), verein: ['geradelinie'],
    text: 'Kanthaus hat neben dem Rhein einen zweiten abgesteckt, schnurgerade. Die Schiffe brauchen dann nur noch die halbe Zeit. Sie kommen allerdings an keiner Stadt mehr vorbei.',
    anzeichen: 'Neben dem Rhein stehen seit gestern Pflöcke. Sie stehen sehr gerade.', reift: null,
    presse: { schicht: 'Ein Rhein ohne Kurven: Der Steuermann bittet um ein Kissen', feld: 'Kanthaus war auch bei uns. Er findet die Kuh zu rund', boerse: 'Lineale ausverkauft. Zirkel jetzt zum halben Preis' },
    wahlen: [
      { name: 'Zeichnen lassen', text: 'Auf seinem Plan steht dein Schreibtisch schon im Flur.', schlagzeile: 'Kanthaus legt Plan vor: Bonn steht im Weg', folgen: { stimmung: { arbeiter: -1, bauern: -2, unternehmer: 1 } } },
      { name: 'Hundert Meter graben', text: 'Ein Anfang ohne Ende. Die Enten sind schon da.', schlagzeile: 'Rhein (richtig) eröffnet: hundert Meter, kein Stau', folgen: { geld: -20, stimmung: { arbeiter: 2, bauern: -1, unternehmer: 1 } } },
      { name: 'Den alten Rhein verklagen', text: 'Wegen Umwegen auf Staatskosten. Er erscheint nicht zum Termin.', schlagzeile: 'Rhein erscheint nicht vor Gericht. Köln meldet ihn an gewohnter Stelle', folgen: { stimmung: { arbeiter: -1, bauern: -2, unternehmer: 5 } } },
    ],
  },
  allechef: {
    umfang: 'land', titel: 'Alle sind Chef', wo: 5, absender: spricht('millionaere'), verein: ['millionaere'],
    text: 'Am Montag haben alle Mitglieder gekündigt und eine Firma gegründet. Ein ganzer Marktplatz voller Direktoren sucht jetzt einen Angestellten. Er heißt Piepenbrink und lässt sich bitten.',
    anzeichen: 'In München kündigt ein ganzer Saal auf einmal. Die Stimmung ist glänzend.', reift: null,
    presse: { schicht: 'Alle sind Chef. Gegen wen streiken wir jetzt?', feld: 'Es gibt mehr Direktoren als Kühe. Die Kühe arbeiten weiter', boerse: 'Angestellter gesucht. Geboten wird alles, sobald jemand etwas hat' },
    wahlen: [
      { name: 'Laufen lassen', text: 'Piepenbrink hat drei Dienstwagen angeboten bekommen. Fahren müsste er selbst.', schlagzeile: 'Neuer Mittelstand, noch ohne Mittel', folgen: { stimmung: { arbeiter: -1, unternehmer: 2 }, tempo: { mehr: -0.02, monate: 3 } } },
      { name: 'Einen Gründerpreis verleihen', text: 'Alle halten eine Dankesrede. Geklatscht hat Piepenbrink.', schlagzeile: 'Gründerpreis an alle verliehen. Piepenbrink hat Muskelkater vom Klatschen', folgen: { geld: -12, stimmung: { arbeiter: -1, unternehmer: 5 } } },
      { name: 'Die alten Stellen offenhalten', text: 'Am Mittwoch sind sie zurück. Sie nennen es Beratung.', schlagzeile: 'Alle Direktoren zurück an der Werkbank. Jeder verlangt ein Vorzimmer', folgen: { stimmung: { arbeiter: 3, unternehmer: -5 } } },
    ],
  },
  kruemel: {
    umfang: 'land', titel: 'Ein Krümel bleibt übrig', wo: 0, absender: spricht('gleicheteile'), verein: ['gleicheteile'],
    text: 'Das Komitee hat alles geteilt, was da war. Am Ende blieb ein Krümel übrig, und der lässt sich nicht teilen. Für ihn verlangt es eine Kommission mit eigenem Gebäude.',
    anzeichen: 'In Bremen wird ein Krümel bewacht. Von zwei Mann, in gleichen Schichten.', reift: null,
    presse: { schicht: 'Vom Kuchen war nie die Rede. Wir fragen trotzdem, wer ihn hatte', feld: 'Bei uns heißt das Hühnerfutter und ist in zwei Sekunden geklärt', boerse: 'Ein Haus für einen Krümel: So billig war Politik lange nicht' },
    wahlen: [
      { name: 'Beraten lassen', text: 'Das Komitee teilt sich die Arbeit. Jeder macht gleich wenig.', schlagzeile: 'Krümel liegt weiter. Zwei Mann halten Wache', folgen: { stimmung: { arbeiter: -1, unternehmer: -2 } } },
      { name: 'Die Kommission einsetzen', text: 'Am Ende haben alle gleich viel. Nur die Kommission hatte Kuchen.', schlagzeile: 'Krümelkommission nimmt die Arbeit auf und bittet um Kaffee', folgen: { geld: -20, stimmung: { arbeiter: 3, unternehmer: -2 } } },
      { name: 'Den Krümel selbst essen', text: 'Vor Zeugen. Die Reden darüber dauern bis Mitternacht.', schlagzeile: 'Regierung isst den Krümel. Er war trocken', folgen: { stimmung: { arbeiter: -3, bauern: 2, unternehmer: 5 } } },
    ],
  },
  hollerstett: {
    umfang: 'land', titel: 'Hollerstett geht in die Politik', wo: 4, absender: spricht('apothekerin'), verein: ['apothekerin'],
    text: 'Oberförster Hollerstett liegt in der Umfrage vor zwei Ministern. Es gibt ihn nicht, aber er hat noch nie ein Versprechen gebrochen. Nur das eine, an die Apothekerin. Seine Freunde bitten um Sendezeit.',
    anzeichen: 'Eine Umfrage sieht einen Oberförster vor zwei Ministern. Er kommt aus dem Radio.', reift: null,
    presse: { schicht: 'Abstimmung in der Kantine: 186 für die Apothekerin, einer für Erbsensuppe', feld: 'Endlich ein Politiker, der den Wald vor lauter Bäumen sieht', boerse: 'Kein Gehalt, keine Spesen: Mehr Posten für Leute, die es nicht gibt' },
    wahlen: [
      { name: 'Ihn reden lassen', text: 'Seine Rede war kurz und verständlich. Die Parteien prüfen, ob das erlaubt ist.', schlagzeile: 'Oberförster redet vier Minuten und sagt etwas. Minister nehmen Unterricht', folgen: { stimmung: { arbeiter: -1, bauern: -1 } } },
      { name: 'Ihm einen Posten anbieten', text: 'Er sagt zu, in Folge 230. Bis dahin leitet sein Dackel das Amt.', schlagzeile: 'Dackel übernimmt Amt. Erste Akten sind schon vergraben', folgen: { geld: -12, stimmung: { arbeiter: 2, bauern: 1, unternehmer: -3 } } },
      { name: 'Die Richtige trauen', text: 'Per Beschluss. Die Falsche zieht in eine andere Sendung.', schlagzeile: 'Kabinett tagt neun Stunden über Försterehe. Der Haushalt folgt in Folge 213', folgen: { stimmung: { arbeiter: 4, bauern: -2, unternehmer: -5 } } },
    ],
  },
  schonerledigt: {
    umfang: 'land', titel: 'Schon erledigt', wo: 0, absender: spricht('freiesamt'), verein: ['freiesamt'],
    text: 'Das Freiwillige Amt hat den Staatshaushalt genehmigt, zwei Wochen vor dem Parlament. In der Umfrage liegt es vor der Regierung. Zur Wahl tritt es nicht an. Es hat zu tun.',
    anzeichen: 'In Hannover brennt nachts Licht in einer Behörde, die es nicht gibt.', reift: null,
    presse: { schicht: 'Vierzig Leute arbeiten ohne Lohn und freuen sich. Hoffentlich liest das kein Chef', feld: 'Am Montag Regen beantragt, am Dienstag war er da. Unheimlich', boerse: 'Unternehmer sucht Betrieb, der so läuft wie dieses Amt. Vergeblich' },
    wahlen: [
      { name: 'Zur Kenntnis nehmen', text: 'Mehr hätte das Parlament auch nicht getan.', schlagzeile: 'Haushalt genehmigt. Das Parlament wird noch gefragt', folgen: { stimmung: { arbeiter: -1, bauern: -1 } } },
      { name: 'Unterschreiben', text: 'Der Haushalt geht auf. Das Finanzministerium sucht den Fehler.', schlagzeile: 'Haushalt geht auf. Ministerium erstattet Anzeige gegen unbekannt', folgen: { stimmung: { arbeiter: 1, bauern: -1, unternehmer: -2 }, tempo: { mehr: 0.02, monate: 3 } } },
      { name: 'Den echten Ämtern vorführen', text: 'Sie waren beeindruckt. Das Protokoll kommt im Herbst.', schlagzeile: 'Unbezahlt, unbestellt, unschlagbar: Amt arbeitet auch freitags', folgen: { geld: -10, stimmung: { arbeiter: 3, unternehmer: -3 } } },
    ],
  },
  ferienstau: {
    umfang: 'land', titel: 'Der erste Ferienstau', wo: 5, absender: spricht('autoclub'), verein: ['autoclub'],
    text: 'Zum Ferienanfang steht bei Nürnberg der erste große Stau: neun Kilometer, alle zu Fuß. Nach einem Auffahrunfall mit zwei Hüten ist die Strecke gesperrt.',
    anzeichen: 'Bei Nürnberg stehen seit heute früh Leute hintereinander. Einer hupt.', reift: null,
    presse: { schicht: 'Jahrelang geträumt, jetzt stehen wir drin: der erste eigene Stau', feld: 'Neun Kilometer Städter am Zaun. Die Kühe kommen zum Gucken', boerse: 'Endlich Kundschaft, die nicht weglaufen kann: Limonade drei Mark' },
    wahlen: [
      { name: 'Abwarten', text: 'Am Abend löst er sich auf. Einer hat das Licht angelassen.', schlagzeile: 'Neun Kilometer Stau bei Nürnberg. Autos waren nicht beteiligt', folgen: { stimmung: { arbeiter: -1, bauern: -1 } } },
      { name: 'Eine Umleitung ausschildern', text: 'Sie führt durch drei Höfe und einen Stall. Die Kühe haben Vorfahrt.', schlagzeile: 'Umleitung durch den Stall: Kuh Liesel regelt den Verkehr', folgen: { geld: -15, stimmung: { arbeiter: 2, bauern: -3, unternehmer: 3 } } },
      { name: 'Tempo dreißig erlassen', text: 'Es gilt auch zu Fuß. Die Schnellsten fühlen sich geschmeichelt.', schlagzeile: 'Tempo dreißig gilt jetzt auch für Fußgänger. Bisher hält sich jeder daran', folgen: { stimmung: { arbeiter: 3, unternehmer: -4 } } },
    ],
  },
  allesnachwoanders: {
    umfang: 'land', titel: 'Alles nach Woanders', wo: 3, absender: spricht('woanders'), verein: ['woanders'],
    text: 'In Hessen heißt ein Weiler jetzt Woanders. Also kam alles dorthin: vier Kraftwerke, zwei Bahnhöfe und ein Flughafen, jedenfalls auf dem Papier. Der Weiler gilt als reichste Gemeinde im Land, und alle wollen hinziehen. Dort gründet sich ein Verein dagegen.',
    anzeichen: 'In einem Weiler in Hessen stehen vier Architekten vor derselben Tür.', reift: null,
    presse: { schicht: 'Arbeit gibt es jetzt genug, nur eben woanders', feld: 'Der Weiler hatte zwei Kühe und seine Ruhe. Die Kühe sind noch da', boerse: 'Beste Lage im Land: Woanders. Das haben wir immer gesagt' },
    wahlen: [
      { name: 'Zusehen', text: 'Die elf Einwohner haben das Tor abgeschlossen. Von innen.', schlagzeile: 'Woanders ist das neue Hier: Bodenpreise verzehnfacht', folgen: { stimmung: { bauern: -2, unternehmer: -1 } } },
      { name: 'Eine Bahnlinie bauen', text: 'Der Schaffner ruft: Alles aussteigen, hier ist Woanders. Niemand steht auf.', schlagzeile: 'Neue Bahn nach Woanders eröffnet. Fahrgäste wollten eigentlich hierher', folgen: { geld: -20, stimmung: { arbeiter: 2, bauern: -3, unternehmer: 2 } } },
      { name: 'Den Ort in „Hier“ umbenennen', text: 'Jetzt ist Dr. Hagebusch dagegen, und zwar persönlich.', schlagzeile: 'Woanders heißt jetzt Hier. Hier ist man empört', folgen: { stimmung: { arbeiter: 1, bauern: 3, unternehmer: -5 } } },
    ],
  },
  spirale: {
    umfang: 'land', titel: 'Die Spirale', wo: -1, absender: { name: 'Der gemeinsame Ausschuss', amt: 'sitzt im Kreis, streng nach Reihe', ort: 'Köln' }, verein: ['kreisdenker', 'geradelinie'],
    text: 'Nach zähen Verhandlungen einigen sich der Kreis und die gerade Linie auf die Spirale. Beide nennen es einen Durchbruch. Jetzt sollst du das erste Bauwerk genehmigen.',
    anzeichen: 'Kreisdenker und gerade Linie sitzen in Köln an einem Tisch. Über die Form des Tisches wird noch verhandelt.', reift: null,
    presse: { schicht: 'Es dreht sich und kommt nie an. Bei uns heißt das Lohnverhandlung', feld: 'Die Schnecke hatte die Idee zuerst. Sie will kein Geld dafür', boerse: 'Korkenzieher steigen. Den Rest hat an der Börse keiner verstanden' },
    wahlen: [
      { name: 'Nur gratulieren', text: 'Ein Telegramm, in einer Zeile. Die Kreisdenker vermissen den Rückweg.', schlagzeile: 'Einigung auf die Spirale: Beide Seiten drehen sich weiter', folgen: { stimmung: { arbeiter: -1, unternehmer: -1 } } },
      { name: 'Die Wendeltreppe bauen', text: 'Sie führt in den dritten Stock. Das Haus dazu hat niemand beantragt.', schlagzeile: 'Wendeltreppe eingeweiht. Der Minister kam oben an und wusste nicht weiter', folgen: { geld: -15, stimmung: { arbeiter: 2, bauern: -1, unternehmer: 1 } } },
    ],
  },
  gleichreich: {
    umfang: 'land', titel: 'Millionär, zu gleichen Teilen', wo: -1, absender: { name: 'Der Einigungsausschuss', amt: 'zur Hälfte mit Zigarre', ort: 'München' }, verein: ['millionaere', 'gleicheteile'],
    text: 'Jeder Bürger soll ab sofort zu gleichen Teilen künftiger Millionär sein. Das Gesetz kostet nichts, bis jemand fragt, wann.',
    anzeichen: 'Künftige Millionäre und Gleiche Teile haben sich auf einen Satz geeinigt. Er wird noch gerecht vorgelesen.', reift: null,
    presse: { schicht: 'Alle Millionär? Hatten wir 1923 schon. Ein Brot kostete zwei Millionen', feld: 'Künftig Millionär, gegenwärtig im Stall: Der Bauer bleibt gelassen', boerse: 'Zigarrenhandel jubelt. Gezahlt wird ebenfalls künftig' },
    wahlen: [
      { name: 'Nicht nachfragen', text: 'Es fragt auch sonst keiner. Das hält am längsten.', schlagzeile: 'Alle bald Millionäre. Termin folgt', folgen: { stimmung: { arbeiter: -1, unternehmer: -1 } } },
      { name: 'Unterschreiben', text: 'Im Rathaus hängt eine Liste, wer wann dran ist. Du stehst auf Platz eins, aus Versehen.', schlagzeile: 'Liste der Millionäre hängt aus. Die Höfe stehen auf der Rückseite', folgen: { stimmung: { arbeiter: 2, bauern: -3, unternehmer: 1 } } },
    ],
  },
  formfehler: {
    umfang: 'land', titel: 'Ein Formfehler', wo: -1, absender: { ...spricht('freiesamt'), amt: 'Amtsvorsteherin nach Dienstalter' }, verein: ['apothekerin', 'freiesamt'],
    text: 'Das Freiwillige Amt hat die Ehe des Oberförsters geprüft und einen Formfehler gefunden: Das Brautpaar gibt es nicht. Die Ehe ist damit ungültig. Beide Vereine liegen sich in den Armen und bitten dich dazu.',
    anzeichen: 'Das Freiwillige Amt hat sich die Akte Hollerstett kommen lassen. Seitdem ist es dort sehr still.', reift: null,
    presse: { schicht: 'Ungültig, weil es ihn nicht gibt: So hat man uns auch den Urlaub erklärt', feld: 'Auf dem Dorf hieß es gleich: Das hält nicht', boerse: 'Geschenke gehen zurück, sobald jemand das Brautpaar findet' },
    wahlen: [
      { name: 'Ein Telegramm schicken', text: 'Es wird dreimal verlesen und dann abgeheftet.', schlagzeile: 'Försterehe ungültig: Das Land atmet auf, die Regierung telegrafiert', folgen: { stimmung: { arbeiter: -1, unternehmer: -1 } } },
      { name: 'Einen Staatsakt geben', text: 'Mit Kapelle, rotem Teppich und zwei leeren Stühlen.', schlagzeile: 'Staatsakt für Oberförster. Er ließ sich entschuldigen', folgen: { geld: -10, stimmung: { arbeiter: 2, bauern: 1, unternehmer: -2 } } },
    ],
  },
  umgehung: {
    umfang: 'land', titel: 'Die Umgehungsstraße', wo: -1, absender: { name: 'Der Straßenausschuss', amt: 'beide Vereine, an getrennten Tischen', ort: 'Frankfurt' }, verein: ['autoclub', 'woanders'],
    text: 'Der Automobilclub will eine Straße, der Bürgerverein will sie nicht vor der Tür. Die Lösung heißt Umgehungsstraße. Sie umgeht alles, führt einmal um das Land und kommt nirgends an. Auf der Karte sieht sie aus wie ein Bilderrahmen.',
    anzeichen: 'Automobilclub und Bürgerverein Woanders zeichnen gemeinsam eine Straße. Sie kommt gerade zum dritten Mal an Frankfurt vorbei.', reift: null,
    presse: { schicht: 'Straße ohne Ende: als Weg zur Arbeit ungeeignet, als Arbeit hervorragend', feld: 'Wer die Umgehung umgehen will, fragt am Hoftor. Eine Mark', boerse: 'Sie kommt nirgends an, aber pünktlich. Geldgeber sind begeistert' },
    wahlen: [
      { name: 'Weiter zeichnen lassen', text: 'Auf dem Papier ist sie fertig. Dort gibt es auch keinen Stau.', schlagzeile: 'Umgehungsstraße fertig gezeichnet. Probefahrt mit dem Finger verlief gut', folgen: { stimmung: { arbeiter: -1, bauern: -1 } } },
      { name: 'Das erste Stück bauen', text: 'Es umgeht einen Acker. Der Bauer umgeht jetzt dich.', schlagzeile: 'Erstes Stück der Umgehungsstraße eröffnet. Umgangen wird ein Acker', folgen: { geld: -20, stimmung: { arbeiter: 2, bauern: -2, unternehmer: 2 } } },
    ],
  },

  /* ---------- Die großen Fragen nach dem ersten Wahlsieg. Wann sie kommen, steht in logik/themen.ts. ---------- */

  zuzug: {
    umfang: 'land', titel: 'Wer soll das alles bauen?', wo: 4, absender: { name: 'Elfriede Kammholz', amt: 'Leiterin des Arbeitsamts', ort: 'Stuttgart' },
    text: 'In den Betrieben fehlen Leute, und aus halb Europa schreiben welche, die arbeiten wollen. „Ich kann sie morgen herholen. Aber fragen Sie mich nicht, wo sie schlafen sollen.“',
    // Gilt, sobald mehr als 10 von 100 ohne Arbeit sind, siehe LAGE.arbeitslos.
    sonst: 'Viele suchen Arbeit, und die Betriebe suchen trotzdem: Maurer, Dreher, Schweißer. Aus halb Europa schreiben welche, die das gelernt haben. „Ich kann sie morgen herholen. Aber fragen Sie mich nicht, wo sie schlafen sollen.“',
    gegen: { lage: 'arbeitslos', ab: 0 }, anzeichen: 'Vor den Werkstoren hängen Zettel: Dreher gesucht.', reift: null,
    wahlen: [
      { name: 'Erst Wohnungen, dann Leute', text: 'Erst einmal kommt niemand. Die Betriebe murren und werden langsamer.', schlagzeile: 'Regierung: Erst bauen, dann anwerben', folgen: { stimmung: { arbeiter: 3, bauern: 1, unternehmer: -7 }, tempo: { mehr: -0.03, monate: 18 } } },
      { name: 'Die Betriebe sollen sie holen', text: 'Sie kommen schnell. Wohnen müssen sie irgendwo.', schlagzeile: 'Betriebe holen Arbeitskräfte ins Land', folgen: { suchende: 14, stimmung: { arbeiter: -6, unternehmer: 7 }, tempo: { mehr: 0.05, monate: 18 } } },
      { name: 'Holen und gleich für sie bauen', text: 'Das Teuerste. Dafür suchen danach weniger Leute eine Wohnung.', schlagzeile: 'Neue Kollegen, neue Häuser: Land wirbt Arbeitskräfte an', folgen: { geld: -90, vorrat: { holz: -20, stein: -12 }, suchende: 8, stimmung: { arbeiter: 1, bauern: -3, unternehmer: 5 }, tempo: { mehr: 0.05, monate: 24 } } },
    ],
  },
  aufschwung: {
    umfang: 'land', titel: 'Es ist Kuchen übrig', wo: -1, absender: { name: 'Traudel Wiesinger', amt: 'Köchin im Kabinettshaus', ort: 'Bonn' },
    text: 'Zum ersten Mal ist etwas übrig, und jeder will es haben. Auf dem Kabinettstisch steht ein Gugelhupf. Alle haben schon eine Gabel in der Hand.',
    sonst: 'Noch ist nichts übrig, aber alle reden schon davon, wer es bekommt. Auf dem Kabinettstisch steht ein Gugelhupf. Alle haben schon eine Gabel in der Hand.',
    // Unter 50 Geld in der Kasse ist nichts übrig, auch wenn die Wirtschaft wächst.
    gegen: { lage: 'kasseLeer', ab: 0.5 }, anzeichen: 'In Bonn wird darüber geredet, wem der Aufschwung gehört.', reift: null,
    wahlen: [
      { name: 'Die Löhne', text: 'Der Kuchen gehört denen, die ihn gebacken haben.', schlagzeile: 'Mehr in der Lohntüte', folgen: { stimmung: { arbeiter: 7, bauern: -2, unternehmer: -7 }, laufend: { geld: -3, stimmung: { arbeiter: 2, unternehmer: -2 }, monate: 24 } } },
      { name: 'Die Steuerzahler', text: 'Wer mehr behält, bäckt mehr.', schlagzeile: 'Regierung gibt Geld zurück', folgen: { stimmung: { arbeiter: 2, bauern: 3, unternehmer: 6 }, laufend: { geld: -9, monate: 24 } } },
      { name: 'Straße und Schiene', text: 'Ein größerer Ofen. Dann reicht es nächstes Jahr für alle.', schlagzeile: 'Aufschwung wird verbaut: Straßen und Schienen', folgen: { geld: -110, vorrat: { stein: -10, stahl: -4 }, stimmung: { arbeiter: 1, bauern: 2, unternehmer: 2 }, tempo: { mehr: 0.06, monate: 36 } } },
    ],
  },
  armee: {
    umfang: 'land', titel: 'Eine eigene Armee?', ernst: true, wo: -1, absender: { name: 'Gemeinsames Schreiben', amt: 'Vertretung der Westmächte', ort: 'Bonn', ohneBild: true },
    text: 'Die Westmächte fragen, ob das Land sich selbst verteidigen will. An jedem Küchentisch wird darüber geredet, und an vielen wird dann lange geschwiegen.',
    anzeichen: 'Die Westmächte beraten in Bonn hinter geschlossenen Türen. Es geht um Soldaten.', reift: null,
    wahlen: [
      { name: 'Später', text: 'Ja sagen kannst du auch später noch, im Haushalt.', schlagzeile: 'Armeefrage bleibt offen', folgen: { stimmung: { arbeiter: 1, unternehmer: -2 } },
        presse: { schicht: 'In den Kantinen wird weiter darüber geredet, leiser als sonst', feld: 'Auf den Höfen ist man froh über jeden Monat ohne Antwort', boerse: 'Die Regierung wartet. Die Westmächte warten auch, aber nicht gern' } },
      { name: 'Nein', text: 'Es bleibt, wie es ist. Viele atmen auf, die Unternehmer nicht.', schlagzeile: 'Nein zur eigenen Armee', folgen: { stimmung: { arbeiter: 5, bauern: 2, unternehmer: -7 } },
        presse: { schicht: 'Vor den Werkstoren wird wenig geredet. Viele atmen auf', feld: 'Die Jungen bleiben auf dem Hof', boerse: 'Die Aufträge des Westens gehen jetzt an andere' } },
      { name: 'Ja, nur Freiwillige', text: 'Teurer. Wer kommt, will kommen.', schlagzeile: 'Ja zur Armee: Es sollen Freiwillige sein', westen: true, folgen: { geld: -60, stimmung: { arbeiter: -4, bauern: -1, unternehmer: 4 }, laufend: { stimmung: { arbeiter: -0.5, unternehmer: 1.5 }, monate: 24 } },
        presse: { schicht: 'Wieder Uniformen im Land. Viele schweigen, einige melden sich', feld: 'Wer geht, fehlt bei der Ernte. Wenigstens geht keiner, der nicht will', boerse: 'Eine Armee aus Freiwilligen, teuer bezahlt. Der Westen schickt Aufträge' } },
      { name: 'Ja, mit Wehrpflicht', text: 'Alle jungen Männer dienen ein Jahr. Die Westmächte sind zufrieden, viele Mütter nicht.', schlagzeile: 'Ja zur Armee: Die Wehrpflicht kommt', westen: true, folgen: { geld: -30, stimmung: { arbeiter: -5, bauern: -3, unternehmer: 6 }, laufend: { stimmung: { arbeiter: -0.5, unternehmer: 2.5 }, monate: 24 } },
        presse: { schicht: 'Ein Jahr für jeden Sohn. In den Küchen brennt heute lange Licht', feld: 'Zur Ernte fehlen bald auf vielen Höfen zwei Hände', boerse: 'Die Westmächte sind zufrieden. Der Westen schickt Aufträge' } },
    ],
  },
} as const satisfies Record<string, Ereigniswerte>;
export type Ereignisart = keyof typeof EREIGNISSE;
export const EREIGNISLISTE = Object.keys(EREIGNISSE) as Ereignisart[];
export const ereigniswerte = (e: Ereignisart): Ereigniswerte => EREIGNISSE[e];

/**
 * Der Regler hält den Abstand zwischen zwei Ereignissen: frühestens nach `von`, spätestens nach `bis` Monaten.
 * Er lässt nur schneller reifen, was ohnehin wächst. Wer die Ursache beseitigt, bekommt die Krise nicht.
 */
export const EREIGNISREGEL = {
  land: { erstes: 3, von: 2, bis: 4, bedenkzeit: 3 },
  europa: { erstes: 9, von: 8, bis: 14, bedenkzeit: 4 },
  reif: 130,
  /** Bremse: Passiert etwas, reift alles andere von diesem Anteil aus weiter. So folgt nicht Schlag auf Schlag. */
  bremse: 0.35,
  /** So viel verliert ein Ereignis im Monat, wenn seine Ursache fehlt */
  schwund: 15,
  /** So viele Monate ist danach Ruhe, bevor dasselbe wieder reifen kann */
  ruhe: 15,
  /** Höchstens so viel schiebt der Startwert ein Ereignis nach vorn, wenn mehrere fast gleich reif sind */
  gleichstand: 30,
  /** So viel schneller reift, was eine verärgerte Figur betrifft */
  groll: 0.3,
  /** So viele Erlebnisse merkt sich eine Figur */
  gedaechtnis: 5,
};

/** Mit jeder Geschichte zählt ein Bezirk bei der Suche nach dem nächsten Ort nur noch so viel. */
export const ORTSWECHSEL = 0.55;

/**
 * Die Weltwirtschaft schwankt langsam zwischen Flaute und Hochbetrieb. Wann, steht wie das Wetter mit dem Startwert fest.
 * Der Stand läuft von 0 bis 1. Ab `hoch` herrscht Hochbetrieb, bis `tief` Flaute. Ein ganzer Umlauf dauert `von` bis `bis` Monate.
 */
export const KONJUNKTUR = { von: 36, bis: 48, hoch: 0.8, tief: 0.2 };
/** Was den Weltmarkt aus dem Tritt bringt. `text` steht im Handel, solange es anhält. */
export const WELTLAUNEN = {
  hochbetrieb: { name: 'Hochbetrieb', text: 'Überall auf der Welt wird gebaut. Stahl, Öl und Erz werden leicht knapp.' },
  aufschwung: { name: 'Aufschwung', text: 'Im Ausland füllen sich die Auftragsbücher.' },
  abschwung: { name: 'Abschwung', text: 'Im Ausland wird schon weniger bestellt.' },
  flaute: { name: 'Flaute', text: 'Im Ausland stehen Fabriken still. Güter und Öl werden leicht billig.' },
} as const;
/** Steht im Handel, solange der Regen ausbleibt, noch bevor daraus eine Krise wird */
export const TROCKEN = 'Es regnet auf der halben Welt zu wenig. Nahrung und Holz können bald teuer werden.';
export type Weltlaune = keyof typeof WELTLAUNEN;
export type Weltursache = 'hochbetrieb' | 'flaute' | 'duerre';

/** Keine Weltlage ohne Ursache. Trifft eine Ursache mehrere Waren, wechseln sie sich ab. Zuerst trifft es die, an der ohnehin schon am meisten gezerrt wird. Der Spielstand merkt sich die Nummer, neue kommen deshalb ans Ende. */
export const WELTLAGEN = [
  { ware: 'oel', faktor: 1.7, monate: 9, ursache: 'hochbetrieb', vorbote: 'Alle Fabriken laufen, und jeder Tanker ist unterwegs, auch die rostigen.', text: 'Zu viel Öl auf zu alten Schiffen: Zwei Tanker sind auf Grund gelaufen. Öl wird knapp und teuer.' },
  { ware: 'nahrung', faktor: 1.6, monate: 8, ursache: 'duerre', vorbote: 'Der Sommer ist zu trocken, und auf drei Kontinenten hat es seit Wochen nicht geregnet.', text: 'Dürre auf drei Kontinenten. Nahrung wird teuer.' },
  { ware: 'stahl', faktor: 1.5, monate: 10, ursache: 'hochbetrieb', vorbote: 'Überall werden Fabriken geplant, und jede braucht Stahl.', text: 'Alle bauen gleichzeitig. Die Welt reißt sich um Stahl.' },
  { ware: 'gueter', faktor: 0.65, monate: 8, ursache: 'flaute', vorbote: 'Im Ausland bleiben die Läden auf ihrer Ware sitzen.', text: 'Volle Schaufenster, leere Taschen. Güter verkaufen sich schlecht.' },
  { ware: 'erz', faktor: 1.5, monate: 8, ursache: 'hochbetrieb', vorbote: 'Die großen Gruben im Ausland verdienen prächtig. Die Bergleute merken davon nichts.', text: 'Streik in den großen Gruben. Erz wird knapp.' },
  { ware: 'oel', faktor: 0.65, monate: 8, ursache: 'flaute', vorbote: 'Im Ausland stehen die Fabriken still, aber gebohrt wird weiter.', text: 'Die Tanks sind voll, und keiner braucht etwas. Öl ist billig wie nie.' },
  { ware: 'holz', faktor: 1.6, monate: 7, ursache: 'duerre', vorbote: 'Der Sommer ist zu trocken, und im Norden ist der Wald wie Zunder.', text: 'Waldbrände im Norden. Holz wird teuer.' },
] as const satisfies readonly { ware: Ware; faktor: number; monate: number; ursache: Weltursache; /** Steht schon vorher in den Meldungen und im Handel */ vorbote: string; text: string }[];
/** Frühester Monat der ersten Weltlage, Ruhe nach dem Ende einer Weltlage, so lange muss die Ursache schon anhalten, und so viele Monate vorher gibt es Anzeichen */
export const WELTLAGE_REGEL = { erste: 14, ruhe: 9, anlauf: 3, vorher: 2 };
