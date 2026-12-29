import type { Figur } from './figuren';
import type { Gruppe } from './politik';
import type { Mengen, Ware } from './waren';

/* Ereignisse fallen nicht vom Himmel. Jedes reift Monat für Monat aus der Lage im Land, kündigt sich an und verlangt dann eine Antwort. */

type Laune = Partial<Record<Gruppe, number>>;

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
  /** Was sich die Figur merkt, als Nebensatz mit „dass“ */
  merk?: string;
  /** Wie sie es nimmt: 1 dankbar, -1 verärgert */
  gunst?: 1 | -1;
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
  /** Meldung, bevor es so weit ist */
  anzeichen: string;
  /** Monate zwischen Anzeichen und Ereignis, sonst einer */
  vorlauf?: number;
  /** Wer vor dir steht. Figuren erinnern sich, alle anderen kommen nur einmal. */
  figur?: Figur;
  absender?: { name: string; amt: string; ort?: string };
  wo: Ortswahl;
  /** Zuwachs im Monat: `grund` und jeder Lagewert mal sein Gewicht. Bei 100 ist es reif. null: kommt nur als Nachgeschichte. */
  reift: { grund: number; durch: Partial<Record<Lagewert, number>>; /** Unter diesem Wert reift gar nichts */ braucht?: Partial<Record<Lagewert, number>> } | null;
  /** Kalendermonate, in denen es passieren kann, Januar = 0 */
  monate?: readonly number[];
  /** Frühester Monat der Partie */
  ab?: number;
  /** Kommt höchstens einmal je Partie */
  einmal?: true;
  wahlen: readonly Wahl[];
}

/** Keine Antwort ist einfach gut. Die erste gilt, wenn niemand entscheidet. */
export const EREIGNISSE = {
  /* ---------- Westdeutschland, 1950 bis 1954 ---------- */

  wiederaufbau: {
    umfang: 'land', titel: 'Europäisches Wiederaufbauprogramm', einmal: true, wo: -1,
    absender: { name: 'Frederik Lorentzen', amt: 'Gesandter des Wiederaufbauprogramms', ort: 'Paris' },
    text: 'Geld und Waren für den Aufbau, sofort. Dafür öffnest du die Märkte, und zurückgezahlt wird später. Der Gesandte hat den Füller schon aufgeschraubt.',
    anzeichen: 'In Paris wird über Hilfe für den Wiederaufbau verhandelt. Westdeutschland steht auf der Liste.',
    reift: { grund: 34, durch: { truemmer: 10, wohnungsnot: 10, kasseLeer: 15 } }, ab: 3,
    wahlen: [
      { name: 'Dankend ablehnen', text: 'Langsamer, aber dein eigener Herr.', folgen: { stimmung: { arbeiter: -3, bauern: 7, unternehmer: -8 } } },
      { name: 'Nur Waren nehmen', text: 'Stahl und Brot ja, Kredit nein. Etwas zahlst du trotzdem.', folgen: { vorrat: { stahl: 8, holz: 20, nahrung: 30 }, stimmung: { bauern: -4, unternehmer: 2 }, laufend: { geld: -4, monate: 14, ab: 6 } } },
      { name: 'Alles unterschreiben', text: 'Das ganze Paket. Bis über die Wahl hinaus zahlst du Raten.', folgen: { geld: 150, vorrat: { stahl: 14, nahrung: 30 }, stimmung: { arbeiter: 3, bauern: -5, unternehmer: 8 }, laufend: { geld: -9, stimmung: { bauern: -4, unternehmer: 3 }, monate: 24, ab: 5 }, danach: { art: 'billigbutter', monate: 7 } } },
    ],
  },
  billigbutter: {
    umfang: 'land', titel: 'Butter aus Übersee', figur: 'baeuerin', wo: 'hoefe', reift: null,
    text: 'Seit die Märkte offen sind, liegt fremde Butter in den Läden, billiger als die eigene. „Meine Kühe können nicht schneller“, sagt sie.',
    anzeichen: 'In den Häfen stapeln sich Butterfässer aus Übersee. Auf den Höfen wird gerechnet.',
    wahlen: [
      { name: 'So ist der Markt', text: 'Die Städter freuen sich über den Preis.', folgen: { vorrat: { nahrung: 20 }, stimmung: { arbeiter: 3, bauern: -9 } }, merk: 'dass du die fremde Butter hereingelassen hast', gunst: -1 },
      { name: 'Höfen den Ausfall zahlen', text: 'Ein halbes Jahr lang, aus der Staatskasse.', folgen: { stimmung: { bauern: 7, unternehmer: -2 }, laufend: { geld: -8, monate: 6 } }, merk: 'dass du den Höfen den Ausfall bezahlt hast', gunst: 1 },
      { name: 'Einfuhr drosseln', text: 'Paris runzelt die Stirn, die Butter wird teurer.', folgen: { geld: -25, stimmung: { arbeiter: -6, bauern: 6, unternehmer: -4 } }, merk: 'dass du die Einfuhr gedrosselt hast', gunst: 1 },
    ],
  },
  ruhrlohn: {
    umfang: 'land', titel: 'Die Bergleute fordern mehr Lohn', figur: 'gewerkschafter', wo: 1,
    text: 'Unter Tage wird das Land gewärmt, sagt er, und über Tage reicht der Lohn nicht bis zum Monatsende. Vor der Tür warten vierzig Mann mit Helm.',
    anzeichen: 'Auf den Zechen an der Ruhr hängen Zettel: „Kohle für alle, Lohn für wen?“',
    reift: { grund: 4, durch: { zechen: 12, lohnsteuer: 14, brotTeuer: 8, aergerArbeiter: 16 } }, ab: 5,
    wahlen: [
      { name: 'Hart bleiben', text: 'Dann wird eben langsamer gefördert.', folgen: { stimmung: { arbeiter: -3, unternehmer: 5 }, hier: { arbeiter: -7 }, tempo: { mehr: -0.05, monate: 3 }, danach: { art: 'dienstNachVorschrift', monate: 5 } }, merk: 'dass du die Bergleute mit leeren Händen heimgeschickt hast', gunst: -1 },
      { name: 'Lohn erhöhen', text: 'Der Staat schießt ein Jahr lang zu.', folgen: { stimmung: { arbeiter: 5, bauern: -3, unternehmer: -4 }, hier: { arbeiter: 5 }, laufend: { geld: -7, monate: 12 } }, merk: 'dass du den Lohn an der Ruhr erhöht hast', gunst: 1 },
      { name: 'Kohle obendrauf', text: 'Jede Familie bekommt Deputat aus deinem Lager.', folgen: { vorrat: { kohle: -24 }, stimmung: { arbeiter: 1, bauern: -2, unternehmer: 1 }, hier: { arbeiter: 7 } }, merk: 'dass du Kohle statt Lohn gegeben hast' },
    ],
  },
  dienstNachVorschrift: {
    umfang: 'land', titel: 'Dienst nach Vorschrift', figur: 'gewerkschafter', wo: 1, reift: null,
    text: 'Niemand streikt an der Ruhr. Es hält sich nur jeder an jede Vorschrift, auch an die von 1911. Die Förderung sinkt, und er schaut sehr unschuldig.',
    anzeichen: 'Auf den Zechen werden neuerdings alle Vorschriften gelesen. Laut und langsam.',
    wahlen: [
      { name: 'Aussitzen', text: 'Irgendwann wird auch das langweilig.', folgen: { tempo: { mehr: -0.08, monate: 4 }, stimmung: { unternehmer: -4 }, hier: { arbeiter: -3 } }, merk: 'dass du es ausgesessen hast', gunst: -1 },
      { name: 'Doch noch verhandeln', text: 'Jetzt kostet es mehr als beim ersten Mal.', folgen: { geld: -70, stimmung: { arbeiter: 4, unternehmer: -3 }, hier: { arbeiter: 7 } }, merk: 'dass du am Ende doch verhandelt hast', gunst: 1 },
      { name: 'Vorschriften streichen', text: 'Schneller geht es. Sicherer nicht.', folgen: { tempo: { mehr: 0.04, monate: 8 }, stimmung: { arbeiter: -4, unternehmer: 5 }, hier: { arbeiter: -5 }, danach: { art: 'schlagwetter', monate: 6 } }, merk: 'dass du die Vorschriften gestrichen hast', gunst: -1 },
    ],
  },
  vertriebene: {
    umfang: 'land', titel: 'Ein Zug auf dem Abstellgleis', figur: 'buergermeisterin', wo: 'platz',
    text: 'Seit der Nacht steht {im} ein Sonderzug mit Vertriebenen. Viele Kinder sind dabei, mehr als ein Koffer ist selten. Sie spricht für die Städte: „Sie brauchen heute ein Bett, nicht morgen einen Beschluss.“',
    anzeichen: 'Aus den Lagern an der Grenze werden neue Züge mit Vertriebenen gemeldet.',
    reift: { grund: 9, durch: { wohnungsnot: 9, truemmer: 4 } }, ab: 5,
    wahlen: [
      { name: 'Weiterfahren lassen', text: 'Sollen andere Plätze suchen. Der Zug kommt wieder.', folgen: { stimmung: { arbeiter: -3, bauern: -2, unternehmer: -4 }, hier: { arbeiter: 2, bauern: 2 }, danach: { art: 'baracken', monate: 6 } }, merk: 'dass du den Zug weitergeschickt hast', gunst: -1 },
      { name: 'Baracken aufstellen', text: 'Ein Dach für den Anfang, aus Brettern.', folgen: { vorrat: { holz: -20, nahrung: -10 }, suchende: 12, stimmung: { arbeiter: 2, unternehmer: 2 }, hier: { arbeiter: -3 }, danach: { art: 'baracken', monate: 9 } }, merk: 'dass du für den Zug Baracken aufgestellt hast' },
      { name: 'Auf Höfe und Familien verteilen', text: 'Eng, aber warm. Und viele packen bald mit an.', folgen: { vorrat: { nahrung: -20 }, suchende: 5, stimmung: { arbeiter: -3, bauern: -6, unternehmer: 5 }, tempo: { mehr: 0.05, monate: 12 } }, merk: 'dass du die Menschen aus dem Zug in Familien untergebracht hast', gunst: 1 },
    ],
  },
  baracken: {
    umfang: 'land', titel: 'Der zweite Winter in Baracken', figur: 'buergermeisterin', wo: 'not', reift: null,
    text: 'Aus dem Notlager {im} ist ein Dorf geworden, mit Straßennamen, aber ohne Wasserleitung. Die Kinder gehen hier zur Schule, wenn es nicht hineinregnet.',
    anzeichen: 'Ein Lehrer schreibt aus dem Barackenlager: Die Tafel ist nass, die Kinder kommen trotzdem.',
    wahlen: [
      { name: 'Noch ein Jahr vertrösten', text: 'Es fehlt an allem, auch hier.', folgen: { stimmung: { arbeiter: -4, unternehmer: -1 }, hier: { arbeiter: -6, bauern: -3 } }, merk: 'dass du die Leute in den Baracken vertröstet hast', gunst: -1 },
      { name: 'Siedlung bauen', text: 'Reihenhaus, Garten, Wasserhahn. Die Einheimischen fragen, wann sie drankommen.', folgen: { geld: -80, vorrat: { holz: -15, stein: -10 }, suchende: -10, stimmung: { arbeiter: 4, bauern: -4 }, hier: { arbeiter: 5 } }, merk: 'dass du aus den Baracken eine Siedlung gemacht hast', gunst: 1 },
      { name: 'Den Betrieben Arbeiterheime erlauben', text: 'Ein Bett gegen Überstunden.', folgen: { suchende: -6, stimmung: { arbeiter: -5, unternehmer: 6 }, tempo: { mehr: 0.04, monate: 8 } }, merk: 'dass du die Baracken den Betrieben überlassen hast' },
    ],
  },
  winterkohle: {
    umfang: 'land', titel: 'Ein Winter ohne Kohle', figur: 'direktor', wo: 1, vorlauf: 2,
    text: 'Die Öfen im Land wollen mehr, als die Halden hergeben. „Ich kann entweder die Küchen heizen oder die Hochöfen“, sagt er. „Oder du lässt mich machen.“',
    anzeichen: 'Wetterbericht: Die Gänse ziehen früh, der Winter wird lang. Die Halden an der Ruhr sind niedrig.',
    reift: { grund: 2, durch: { kohleKnapp: 26, frost: 14, stromKnapp: 6 }, braucht: { kohleKnapp: 0.15 } }, monate: [10, 11, 0, 1], ab: 6,
    wahlen: [
      { name: 'Erst die Wohnungen', text: 'Die Werke laufen auf Sparflamme.', folgen: { vorrat: { kohle: 12 }, tempo: { mehr: -0.1, monate: 3 }, stimmung: { arbeiter: 5, bauern: 2, unternehmer: -7 } }, merk: 'dass du den Werken die Kohle gekürzt hast', gunst: -1 },
      { name: 'Erst die Werke', text: 'Zu Hause gibt es Decken.', folgen: { stimmung: { arbeiter: -8, bauern: -3, unternehmer: 7 }, tempo: { mehr: 0.03, monate: 3 } }, merk: 'dass du die Werke vorgezogen hast', gunst: 1 },
      { name: 'Sonderschichten an der Ruhr', text: 'Auch sonntags. Auch dort, wo der Berg schon knackt.', folgen: { geld: -35, vorrat: { kohle: 40 }, stimmung: { arbeiter: 2, bauern: 2 }, hier: { arbeiter: -8 }, danach: { art: 'schlagwetter', monate: 5 } }, merk: 'dass du Sonderschichten erlaubt hast', gunst: 1 },
    ],
  },
  schlagwetter: {
    umfang: 'land', titel: 'Unglück unter Tage', figur: 'gewerkschafter', wo: 1,
    text: 'Um vier Uhr früh ist auf einer Zeche bei {stadt} ein Streb eingebrochen. Nicht alle sind herausgekommen. Er war selbst mit unten beim Graben und legt seine Mütze auf deinen Tisch.',
    anzeichen: 'Bergleute an der Ruhr melden Risse im Gestein und klemmende Türen unter Tage.',
    reift: { grund: 1, durch: { zechen: 7, gruben: 5 }, braucht: { zechen: 0.3 } }, ab: 8,
    wahlen: [
      { name: 'Untersuchung ankündigen', text: 'Die Förderung läuft weiter.', folgen: { stimmung: { arbeiter: -7, unternehmer: 3 }, hier: { arbeiter: -8 } }, merk: 'dass nach dem Unglück einfach weitergefördert wurde', gunst: -1 },
      { name: 'Die Zechen ruhen lassen', text: 'Bis jeder Schacht geprüft ist.', folgen: { tempo: { mehr: -0.1, monate: 3 }, stimmung: { arbeiter: 4, unternehmer: -7 }, hier: { arbeiter: 6 } }, merk: 'dass du nach dem Unglück jeden Schacht hast prüfen lassen', gunst: 1 },
      { name: 'Stützen, Rettungsleute, Renten', text: 'Teuer. Es macht niemanden lebendig, aber die Nächsten sicherer.', folgen: { geld: -65, vorrat: { holz: -15, stahl: -3 }, stimmung: { arbeiter: 5, bauern: -2 }, hier: { arbeiter: 6 } }, merk: 'dass du für Stützen und Renten gezahlt hast', gunst: 1 },
    ],
  },
  ernteausfall: {
    umfang: 'land', titel: 'Die Ernte fällt aus', figur: 'baeuerin', wo: 'hoefe', vorlauf: 2,
    text: 'Der Weizen {im} steht kniehoch und ist leer. „Dreschen lohnt nicht“, sagt sie, „und die Bank hat auch keinen Regen.“',
    anzeichen: 'Wetterbericht: Seit drei Wochen kein Tropfen, und keiner in Sicht. Die Bauern schauen nach oben statt aufs Feld.',
    reift: { grund: 0, durch: { trocken: 34, hoefe: 12 }, braucht: { trocken: 0.5, hoefe: 0.2 } }, monate: [6, 7, 8], ab: 5,
    wahlen: [
      { name: 'Den Markt machen lassen', text: 'Wer noch etwas hat, verkauft teuer.', folgen: { stimmung: { arbeiter: -5, bauern: -7, unternehmer: 5 } }, merk: 'dass du die Höfe in der Dürre allein gelassen hast', gunst: -1 },
      { name: 'Speicher öffnen', text: 'Der Staat gibt ab, was er hat.', folgen: { vorrat: { nahrung: -30, getreide: -6 }, stimmung: { arbeiter: 2, bauern: 7 } }, merk: 'dass du in der Dürre die Speicher geöffnet hast', gunst: 1 },
      { name: 'Getreide aus Übersee kaufen', text: 'Die Städte sind satt, die Höfe sauer.', folgen: { geld: -50, vorrat: { getreide: 30, mehl: 12 }, stimmung: { arbeiter: 5, bauern: -6 } }, merk: 'dass du lieber fremdes Getreide gekauft hast', gunst: -1 },
    ],
  },
  vorkaufsrecht: {
    umfang: 'land', titel: 'Ein Bauherr will das Vorkaufsrecht', figur: 'unternehmer', wo: 'truemmer',
    text: 'Er steht {im} auf einem Schuttberg und sieht dort schon ein Warenhaus. „Gib mir das Vorkaufsrecht für die Grundstücke, und ich räume dir die ganze Straße leer.“',
    anzeichen: 'In {stadt} vermisst ein Herr im hellen Mantel die Trümmergrundstücke. Mit dem Zollstock.',
    reift: { grund: 6, durch: { truemmer: 12, kasseLeer: 6, werke: 4 }, braucht: { truemmer: 0.1 } }, ab: 5,
    wahlen: [
      { name: 'Grund bleibt Grund der Stadt', text: 'Dann liegt der Schutt eben noch eine Weile.', folgen: { stimmung: { arbeiter: 2, unternehmer: -7 }, hier: { arbeiter: 2 } }, merk: 'dass du ihm das Vorkaufsrecht verweigert hast', gunst: -1 },
      { name: 'Verkaufen', text: 'Bares Geld. Wer dort wohnt, erfährt es aus der Zeitung.', folgen: { geld: 85, stimmung: { arbeiter: -3, unternehmer: 6 }, hier: { arbeiter: -6 }, danach: { art: 'mieten', monate: 7 } }, merk: 'dass du ihm die Grundstücke verkauft hast', gunst: 1 },
      { name: 'Verkaufen, aber mit Mietgrenze', text: 'Er zahlt weniger und seufzt hörbar.', folgen: { geld: 30, stimmung: { arbeiter: 1, bauern: -2, unternehmer: -3 } }, merk: 'dass du ihm eine Mietgrenze in den Vertrag geschrieben hast' },
    ],
  },
  mieten: {
    umfang: 'land', titel: 'Neue Fassaden, neue Mieten', figur: 'reporterin', wo: 'truemmer', reift: null,
    text: 'Wo vorher Schutt lag, stehen {im} helle Häuser. Sie legt dir einen Mietzettel hin: das Doppelte vom Nachbarhaus. „Darf ich schreiben, dass du davon wusstest?“',
    anzeichen: 'In {stadt} ziehen die ersten in die neuen Häuser ein. Andere ziehen aus.',
    wahlen: [
      { name: 'Angebot und Nachfrage', text: 'Wer zahlen kann, wohnt schön.', folgen: { geld: 20, stimmung: { arbeiter: -6, unternehmer: 5 }, hier: { arbeiter: -5 } }, merk: 'dass dir die hohen Mieten egal waren', gunst: -1 },
      { name: 'Mieten begrenzen', text: 'Die Bauherren drohen, die Kelle fallen zu lassen.', folgen: { stimmung: { arbeiter: 6, unternehmer: -9 }, tempo: { mehr: -0.03, monate: 4 } }, merk: 'dass du die Mieten begrenzt hast', gunst: 1 },
      { name: 'Häuser zurückkaufen', text: 'Teurer als damals der Schutt.', folgen: { geld: -95, suchende: -8, stimmung: { arbeiter: 4, bauern: -3, unternehmer: 2 }, hier: { arbeiter: 5 } }, merk: 'dass du die Häuser zurückgekauft hast', gunst: 1 },
    ],
  },
  rheinbruecke: {
    umfang: 'land', titel: 'Eine Brücke über den Rhein', figur: 'buergermeisterin', wo: 2, einmal: true,
    text: 'Seit fünf Jahren liegt die alte Brücke im Wasser. Die Fähre fährt, wenn der Fährmann gut geschlafen hat. „Köln hat zwei Ufer“, sagt sie, „und ich hätte gern beide.“',
    anzeichen: 'Am Rheinufer bei Köln stehen Männer mit Messlatten und schauen sehr lange aufs Wasser.',
    reift: { grund: 9, durch: { aufbau: 8, kasseVoll: 8, werke: 5 } }, ab: 6,
    wahlen: [
      { name: 'Die Fähre genügt', text: 'Dem Rhein ist es gleich.', folgen: { stimmung: { unternehmer: -4 }, hier: { arbeiter: -6, bauern: -4, unternehmer: -5 } }, merk: 'dass du Köln auf der Fähre sitzen gelassen hast', gunst: -1 },
      { name: 'Behelfsbrücke aus Holz', text: 'Schnell da, wackelt freundlich.', folgen: { geld: -25, vorrat: { holz: -25 }, hier: { arbeiter: 4, bauern: 3, unternehmer: 4 }, tempo: { mehr: 0.02, monate: 10 }, danach: { art: 'eisgang', monate: 8 } }, merk: 'dass du Köln eine Holzbrücke gegeben hast' },
      { name: 'Stahlbrücke für hundert Jahre', text: 'Andere Bezirke fragen, wo ihre Brücke bleibt.', folgen: { geld: -90, vorrat: { stahl: -8, stein: -12 }, stimmung: { bauern: -4 }, hier: { arbeiter: 8, bauern: 8, unternehmer: 9 }, tempo: { mehr: 0.04, monate: 24 } }, merk: 'dass du Köln eine Stahlbrücke gebaut hast', gunst: 1 },
    ],
  },
  eisgang: {
    umfang: 'land', titel: 'Der Rhein klopft an die Holzbrücke', figur: 'buergermeisterin', wo: 2, reift: null,
    text: 'Treibgut hat zwei Joche der Behelfsbrücke mitgenommen. Verletzt ist niemand, aber der Bäcker am rechten Ufer verkauft seit gestern nur noch an Enten.',
    anzeichen: 'Die Holzbrücke in Köln knarrt lauter als sonst. Die Fuhrleute steigen lieber ab.',
    wahlen: [
      { name: 'Sperren und warten', text: 'Der Fährmann reibt sich die Hände.', folgen: { tempo: { mehr: -0.03, monate: 5 }, hier: { arbeiter: -5, bauern: -4, unternehmer: -6 } }, merk: 'dass du die Holzbrücke einfach gesperrt hast', gunst: -1 },
      { name: 'Noch einmal flicken', text: 'Holz hält, bis es nicht mehr hält.', folgen: { geld: -20, vorrat: { holz: -20 }, hier: { arbeiter: 2, bauern: 2, unternehmer: 1 }, stimmung: { unternehmer: -2 } }, merk: 'dass du die Holzbrücke geflickt hast' },
      { name: 'Jetzt doch aus Stahl', text: 'Zweimal gebaut ist zweimal bezahlt.', folgen: { geld: -85, vorrat: { stahl: -8, stein: -8 }, stimmung: { bauern: -3 }, hier: { arbeiter: 7, bauern: 6, unternehmer: 8 }, tempo: { mehr: 0.04, monate: 18 } }, merk: 'dass du Köln am Ende doch Stahl gegeben hast', gunst: 1 },
    ],
  },
  fabrikverlegung: {
    umfang: 'land', titel: 'Eine Fabrik packt die Koffer', figur: 'unternehmer', wo: 'werke',
    text: 'Er will sein Werk {im} schließen und über die Grenze ziehen, wo die Steuern leiser sind. In der Halle stehen schon Kisten. Die Belegschaft hat es vom Lastwagenfahrer erfahren.',
    anzeichen: 'Vor einem Werk {im} werden Maschinen in Holzwolle verpackt. Angeblich nur zur Reinigung.',
    reift: { grund: 2, durch: { gewinnsteuer: 24, aergerUnternehmer: 18, werke: 6 }, braucht: { werke: 0.3 } }, ab: 7,
    wahlen: [
      { name: 'Reisende soll man nicht aufhalten', text: 'Die Maschinen gehen, die Leute bleiben.', folgen: { stimmung: { arbeiter: -3, unternehmer: 1 }, hier: { arbeiter: -8, unternehmer: -4 }, tempo: { mehr: -0.03, monate: 6 } }, merk: 'dass du ihn hast ziehen lassen' },
      { name: 'Mit Geld halten', text: 'Er bleibt. Der Nächste fragt schon nach demselben Formular.', folgen: { geld: -55, stimmung: { arbeiter: 1, bauern: -4, unternehmer: 5 }, hier: { arbeiter: 4 } }, merk: 'dass du ihm das Bleiben bezahlt hast', gunst: 1 },
      { name: 'Das Werk übernimmt der Staat', text: 'Teuer, und an der Börse fällt ein Glas um.', folgen: { geld: -80, vorrat: { gueter: 6 }, stimmung: { arbeiter: 4, unternehmer: -10 }, hier: { arbeiter: 7 } }, merk: 'dass du ihm das Werk weggenommen hast', gunst: -1 },
    ],
  },
  brotpreis: {
    umfang: 'land', titel: 'Das Brot wird teurer', figur: 'buergermeisterin', wo: 'not',
    text: 'Vor den Bäckereien {im} wird nicht mehr geplaudert, sondern gezählt. Sie legt einen Laib auf den Tisch: „Der kostet jetzt eine Stunde Arbeit.“',
    anzeichen: 'Die Bäcker schreiben ihre Preise neuerdings mit Kreide.',
    reift: { grund: 3, durch: { brotTeuer: 20, nahrungKnapp: 18, aergerArbeiter: 6 }, braucht: { nahrungKnapp: 0.05 } }, ab: 5,
    wahlen: [
      { name: 'Preise laufen lassen', text: 'Die Höfe verdienen endlich einmal.', folgen: { stimmung: { arbeiter: -7, bauern: 7, unternehmer: 2 } }, merk: 'dass du den Brotpreis hast laufen lassen', gunst: -1 },
      { name: 'Den Laib bezuschussen', text: 'Der Staat zahlt bei jedem Brot mit.', folgen: { stimmung: { arbeiter: 6, bauern: 1, unternehmer: -2 }, laufend: { geld: -8, monate: 8 } }, merk: 'dass du das Brot bezuschusst hast', gunst: 1 },
      { name: 'Höchstpreis festsetzen', text: 'Billiges Brot vorn im Laden. Das gute liegt dann hinten.', folgen: { stimmung: { arbeiter: 5, bauern: -8, unternehmer: -3 }, danach: { art: 'schwarzmarkt', monate: 4 } }, merk: 'dass du einen Höchstpreis festgesetzt hast', gunst: 1 },
    ],
  },
  schwarzmarkt: {
    umfang: 'land', titel: 'Geschäfte hinter dem Bahnhof', wo: 'not', absender: { name: 'Otto Pfannkuch', amt: 'Polizeirat', ort: 'Hamburg' },
    text: 'Hinter dem Bahnhof {im} gibt es alles: Butter, Strümpfe, Reifen, sogar einen Backofen. Nur Quittungen gibt es nicht. Der Polizeirat trägt auffallend neue Schuhe.',
    anzeichen: 'Am Bahnhof von {stadt} stehen auffallend viele Herren mit dicken Mänteln. Im Warmen.',
    reift: { grund: 2, durch: { ladenLeer: 14, nahrungKnapp: 14, brotTeuer: 6 }, braucht: { ladenLeer: 0.2 } }, ab: 6,
    wahlen: [
      { name: 'Wegsehen', text: 'Wer satt ist, fragt nicht. Dem Staat entgehen Steuern.', folgen: { stimmung: { arbeiter: 2, unternehmer: -6 }, laufend: { geld: -5, monate: 8 } } },
      { name: 'Razzia', text: 'Die Ware kommt ins Lager, die Leute kommen in Rage.', folgen: { vorrat: { gueter: 10, nahrung: 12 }, stimmung: { arbeiter: -5, unternehmer: 5 }, hier: { arbeiter: -4 } } },
      { name: 'Eigene Läden dagegenstellen', text: 'Ehrliche Preise, aus deinem Lager.', folgen: { geld: -15, vorrat: { gueter: -6, nahrung: -20 }, stimmung: { arbeiter: 6, bauern: 1, unternehmer: -5 } } },
    ],
  },
  mitbestimmung: {
    umfang: 'land', titel: 'Wer sitzt im Aufsichtsrat?', figur: 'direktor', wo: 1,
    text: 'Die Belegschaften wollen mitreden, wenn über ihre Werke entschieden wird. „Die Leute kennen jede Schraube“, sagt er, „aber keine Bilanz.“ Seine liest ihm auch der Prokurist vor.',
    anzeichen: 'In den Werkskantinen wird abgestimmt. Noch über den Eintopf.',
    reift: { grund: 1, durch: { ohneMitsprache: 6, werke: 8, zechen: 3, aergerArbeiter: 8 }, braucht: { ohneMitsprache: 0.5 } }, ab: 8,
    wahlen: [
      { name: 'Das regeln die Eigentümer', text: 'An der Ruhr werden die Fäuste in den Taschen warm.', folgen: { stimmung: { arbeiter: -6, unternehmer: 7 }, hier: { arbeiter: -3 } }, merk: 'dass du die Mitsprache den Eigentümern überlassen hast', gunst: 1 },
      { name: 'Runder Tisch', text: 'Drei Monate reden alle, und in den Hallen ist es ruhiger als nötig.', folgen: { geld: -15, stimmung: { arbeiter: 3, unternehmer: -2 }, tempo: { mehr: -0.03, monate: 3 } }, merk: 'dass du alle an einen Tisch geholt hast' },
      { name: 'Den Belegschaften den Rücken stärken', text: 'Die Unternehmer reden von Enteignung mit Kaffeepause.', folgen: { stimmung: { arbeiter: 7, bauern: -1, unternehmer: -10 }, hier: { arbeiter: 3 } }, merk: 'dass du dich vor die Belegschaften gestellt hast', gunst: -1 },
    ],
  },
  reportage: {
    umfang: 'land', titel: '„So leben wir“', figur: 'reporterin', wo: 'unmut',
    text: 'Zwölf Seiten über einen Hinterhof {im}: eine Familie, ein Zimmer, ein Eimer unter dem Loch im Dach. Morgen wird gedruckt. Sie fragt, ob du vorher etwas sagen willst.',
    anzeichen: 'Eine Reporterin fragt sich in {stadt} von Tür zu Tür. Sie bekommt viel Kaffee und viel zu hören.',
    reift: { grund: 4, durch: { aerger: 14, wohnungsnot: 10, truemmer: 4 } }, ab: 6,
    wahlen: [
      { name: 'Kein Kommentar', text: 'Steht dann auch so da.', folgen: { stimmung: { arbeiter: -4, bauern: -2, unternehmer: -2 }, hier: { arbeiter: -3 } }, merk: 'dass du keinen Kommentar hattest', gunst: -1 },
      { name: 'Hinfahren und das Dach richten', text: 'Genau dieses eine. Die anderen Höfe lesen auch Zeitung.', folgen: { geld: -35, vorrat: { holz: -10 }, stimmung: { arbeiter: 1, bauern: -3 }, hier: { arbeiter: 9, bauern: 4, unternehmer: 4 } }, merk: 'dass du hingefahren bist und das Dach gerichtet hast', gunst: 1 },
      { name: 'Den Verlag anrufen', text: 'Die Seiten erscheinen nicht. Dass sie fehlen, spricht sich herum.', folgen: { stimmung: { arbeiter: -1, unternehmer: 2 }, danach: { art: 'enthuellung', monate: 5 } }, merk: 'dass du ihre Reportage gestoppt hast', gunst: -1 },
    ],
  },
  enthuellung: {
    umfang: 'land', titel: 'Die fehlenden zwölf Seiten', figur: 'reporterin', wo: 'unmut', reift: null,
    text: 'Die gestoppte Reportage ist wieder da, als Handzettel, tausendfach abgezogen. Auf der ersten Seite steht jetzt auch, wer damals im Verlag angerufen hat.',
    anzeichen: 'In den Straßenbahnen gehen Zettel von Hand zu Hand. Wer sie liest, schaut danach aus dem Fenster.',
    wahlen: [
      { name: 'Alles abstreiten', text: 'Die Telefonistin erinnert sich gut.', folgen: { stimmung: { arbeiter: -8, bauern: -4, unternehmer: -4 } }, merk: 'dass du den Anruf abgestritten hast', gunst: -1 },
      { name: 'Entschuldigen und nachdrucken', text: 'Auf Staatskosten, mit Vorwort.', folgen: { geld: -30, stimmung: { arbeiter: -2, bauern: -1, unternehmer: -3 }, hier: { arbeiter: 5 } }, merk: 'dass du dich entschuldigt hast', gunst: 1 },
      { name: 'Handzettel einsammeln', text: 'Jetzt liest sie wirklich jeder.', folgen: { stimmung: { arbeiter: -10, unternehmer: 2 }, tempo: { mehr: 0.02, monate: 3 } }, merk: 'dass du die Handzettel hast einsammeln lassen', gunst: -1 },
    ],
  },
  hochwasser: {
    umfang: 'land', titel: 'Das Wasser steigt', figur: 'buergermeisterin', wo: 2,
    text: 'Der Rhein steht in den Kellern, und oben regnet es weiter. Am Deich fehlen Säcke, Hände und Schlaf. Zwei Dörfer lassen sich halten oder die Stadt, sagt sie. Für beides reicht es nicht von allein.',
    anzeichen: 'Pegelmeldung: Der Rhein führt so viel Wasser wie seit Jahren nicht. In den Bergen taut es.',
    reift: { grund: 2, durch: { nass: 34 }, braucht: { nass: 0.5 } }, monate: [1, 2, 3, 6], ab: 5,
    wahlen: [
      { name: 'Die Stadt halten', text: 'Die Wiesen laufen voll, und zwei Dörfer mit ihnen.', folgen: { verlust: { getreide: 8, vieh: 3 }, stimmung: { bauern: -5 }, hier: { arbeiter: 4, bauern: -10, unternehmer: 4 } }, merk: 'dass du die Dörfer geopfert hast' },
      { name: 'Die Dörfer halten', text: 'In der Altstadt fahren sie Boot.', folgen: { verlust: { gueter: 5 }, tempo: { mehr: -0.03, monate: 3 }, stimmung: { bauern: 4 }, hier: { arbeiter: -7, bauern: 7, unternehmer: -6 } }, merk: 'dass du die Stadt hast volllaufen lassen', gunst: -1 },
      { name: 'Beides, mit allem, was fährt', text: 'Zwei Wochen lang steht dafür woanders die Arbeit.', folgen: { geld: -55, vorrat: { holz: -15, stein: -12 }, tempo: { mehr: -0.08, monate: 2 }, hier: { arbeiter: 5, bauern: 6, unternehmer: 3 } }, merk: 'dass du am Deich alles in Bewegung gesetzt hast', gunst: 1 },
    ],
  },
  messe: {
    umfang: 'land', titel: 'Messe in Hannover', figur: 'unternehmer', wo: 0,
    text: 'Zehn Hallen, tausend Aussteller und ein Fischbrötchen, das berühmter ist als jede Maschine. Er will wissen, wie groß der Stand des Landes wird.',
    anzeichen: 'In Hannover werden Betten knapp. Vermietet werden auch Sofas und eine Badewanne.',
    reift: { grund: 6, durch: { werke: 12, handel: 5, zuversicht: 6 }, braucht: { werke: 0.2 } }, monate: [3, 4], ab: 5,
    wahlen: [
      { name: 'Dieses Jahr nicht', text: 'Das Geld wird für Dächer gebraucht.', folgen: { stimmung: { arbeiter: 2, unternehmer: -7 }, hier: { unternehmer: -4 } }, merk: 'dass du die Messe ausgelassen hast', gunst: -1 },
      { name: 'Kleiner Stand', text: 'Ein Tisch, ein Radio, ein stolzer Lehrling.', folgen: { geld: -20, vorrat: { gueter: -2 }, stimmung: { unternehmer: 3 }, hier: { arbeiter: 2, unternehmer: 3 } }, merk: 'dass du mit einem Tisch zur Messe gekommen bist' },
      { name: 'Die große Halle', text: 'Glas, Stahl, Fahnen. In Bayern rechnet man nach, was das gekostet hat.', folgen: { geld: -70, vorrat: { stahl: -5, gueter: -6 }, stimmung: { arbeiter: -2, bauern: -4, unternehmer: 9 }, hier: { arbeiter: 5, unternehmer: 5 }, tempo: { mehr: 0.04, monate: 12 } }, merk: 'dass du die große Halle bezahlt hast', gunst: 1 },
    ],
  },
  fussball: {
    umfang: 'land', titel: 'Das Endspiel', figur: 'gewerkschafter', wo: 'werke',
    text: 'Am Samstag spielt die Elf {im} um die Meisterschaft, und um halb drei hat Schicht zu sein. In der Halle steht ein Radio. Es ist angeblich kaputt, aber nur bis zum Anpfiff.',
    anzeichen: 'In {stadt} werden Schals gestrickt, im Sommer. Es muss etwas Ernstes sein.',
    reift: { grund: 7, durch: { werke: 5, zuversicht: 10 } }, monate: [4, 5, 6], ab: 4,
    wahlen: [
      { name: 'Schicht ist Schicht', text: 'Die Fehlquote an diesem Nachmittag ist beachtlich.', folgen: { stimmung: { arbeiter: -5, unternehmer: 3 }, hier: { arbeiter: -3 } }, merk: 'dass du beim Endspiel hast arbeiten lassen', gunst: -1 },
      { name: 'Radio an, Bänder langsam', text: 'Bei jedem Tor fällt ein Schraubenschlüssel.', folgen: { tempo: { mehr: -0.04, monate: 1 }, stimmung: { arbeiter: 3, unternehmer: -2 } }, merk: 'dass du das Radio erlaubt hast', gunst: 1 },
      { name: 'Volksfest mit Freibier', text: 'Der Montag danach fällt auch aus.', folgen: { geld: -30, vorrat: { nahrung: -12 }, tempo: { mehr: -0.06, monate: 1 }, stimmung: { arbeiter: 5, bauern: 2, unternehmer: -4 }, hier: { arbeiter: 3, bauern: 2 } }, merk: 'dass du ein Volksfest bezahlt hast', gunst: 1 },
    ],
  },
  bauprogramm: {
    umfang: 'land', titel: 'Wohnungen, aber welche?', figur: 'buergermeisterin', wo: 'not',
    text: 'Die Städte wollen bauen, und zwar sofort. Auf ihrem Plan stehen schlichte Blocks, alle gleich, in einem Jahr fertig. Der Architekt daneben sieht aus, als hätte er Zahnschmerzen.',
    anzeichen: 'Auf dem Wohnungsamt {im} werden Nummern ausgegeben. Heute ist die 412 dran, von vorgestern.',
    reift: { grund: 3, durch: { wohnungsnot: 18, truemmer: 5 }, braucht: { wohnungsnot: 0.15 } }, ab: 7,
    wahlen: [
      { name: 'Das regelt der Markt', text: 'Gebaut wird dort, wo es sich lohnt.', folgen: { stimmung: { arbeiter: -6, unternehmer: 6 }, hier: { arbeiter: -3 } }, merk: 'dass du den Wohnungsbau dem Markt überlassen hast', gunst: -1 },
      { name: 'Schnelle Blocks', text: 'Dünne Wände. Man kennt bald das Lieblingslied der Nachbarn.', folgen: { geld: -60, vorrat: { stein: -8 }, suchende: -14, stimmung: { arbeiter: 3, unternehmer: -3 }, hier: { arbeiter: 3 } }, merk: 'dass du die schnellen Blocks gebaut hast', gunst: 1 },
      { name: 'Material für alle, die selbst bauen', text: 'Holz und Stein für jeden mit Schaufel. Das dauert.', folgen: { geld: -45, vorrat: { holz: 24, stein: 24 }, stimmung: { arbeiter: 1, bauern: 4, unternehmer: -4 } }, merk: 'dass du den Leuten Material zum Selberbauen gegeben hast' },
    ],
  },
  kartoffelkaefer: {
    umfang: 'land', titel: 'Der Käfer mit den Streifen', figur: 'baeuerin', wo: 'hoefe',
    text: 'Zehn Streifen, sechs Beine, großer Appetit: Der Kartoffelkäfer sitzt {im} auf jedem zweiten Blatt. Sie hat dir ein Einmachglas voll mitgebracht. Der Deckel ist nicht ganz zu.',
    anzeichen: 'In den Schulen {im} hängen Bilder von einem gestreiften Käfer. Darunter steht „Gesucht“.',
    reift: { grund: 5, durch: { hoefe: 14, trocken: 8 }, braucht: { hoefe: 0.2 } }, monate: [4, 5, 6, 7], ab: 4,
    wahlen: [
      { name: 'Die Natur machen lassen', text: 'Der Käfer nimmt das Angebot an.', folgen: { verlust: { nahrung: 22 }, stimmung: { arbeiter: -2, bauern: -7 } }, merk: 'dass du dem Käfer die Felder überlassen hast', gunst: -1 },
      { name: 'Schulfrei zum Sammeln', text: 'Ein Pfennig je Käfer. Die Lehrer sind dagegen, die Kinder reich.', folgen: { geld: -12, stimmung: { arbeiter: -3, bauern: 5, unternehmer: -2 } }, merk: 'dass du die Schulkinder hast sammeln lassen', gunst: 1 },
      { name: 'Aus der Luft spritzen', text: 'Wirkt sofort. Die Bienen fragt niemand.', folgen: { geld: -40, stimmung: { arbeiter: -2, bauern: 2, unternehmer: 3 }, vorrat: { nahrung: 10 }, danach: { art: 'stilleFelder', monate: 9 } }, merk: 'dass du die Felder hast spritzen lassen' },
    ],
  },
  stilleFelder: {
    umfang: 'land', titel: 'Stille Felder', figur: 'baeuerin', wo: 'hoefe', reift: null,
    text: 'Der Käfer ist weg. Die Bienen auch. In den Obstgärten {im} blüht alles, und es summt nichts. „So leise war es hier noch nie“, sagt sie, und es ist kein Lob.',
    anzeichen: 'Imker {im} stellen ihre Kästen ins Haus. Es fliegt ohnehin nichts mehr hinein.',
    wahlen: [
      { name: 'Das gibt sich', text: 'Vielleicht. Die Äpfel fallen dieses Jahr aus.', folgen: { verlust: { nahrung: 16 }, stimmung: { bauern: -5 }, hier: { bauern: -5 } }, merk: 'dass dir die Bienen egal waren', gunst: -1 },
      { name: 'Gift verbieten', text: 'Dann kommt eben der Käfer wieder.', folgen: { stimmung: { arbeiter: 2, bauern: 2, unternehmer: -6 }, tempo: { mehr: -0.02, monate: 6 } }, merk: 'dass du das Gift verboten hast', gunst: 1 },
      { name: 'Imker bezahlen', text: 'Ein Bienenvolk auf Staatskosten. Beamte, die stechen, gab es bisher nicht.', folgen: { geld: -35, stimmung: { bauern: 5, unternehmer: -1 } }, merk: 'dass du den Imkern geholfen hast', gunst: 1 },
    ],
  },
  lastenausgleich: {
    umfang: 'land', titel: 'Wer alles verlor und wer nichts', wo: -1, einmal: true, absender: { name: 'Dr. Agathe Lindholm', amt: 'Leiterin der Ausgleichskommission', ort: 'Bonn' },
    text: 'Die einen haben ihr Haus noch, die anderen nur den Schlüssel dazu. Die Kommission schlägt vor: Wer viel gerettet hat, gibt denen, die nichts mehr haben. Im Flur stehen beide Schlangen, streng getrennt.',
    anzeichen: 'In Bonn tagt eine Kommission über Gewinner und Verlierer des Krieges. Vor der Tür stehen beide.',
    reift: { grund: 6, durch: { wohnungsnot: 8, kasseVoll: 6, aergerArbeiter: 5 } }, ab: 14,
    wahlen: [
      { name: 'Vertagen', text: 'Gerechtigkeit hat noch keinen Termin.', folgen: { stimmung: { arbeiter: -5, bauern: -1, unternehmer: 5 } } },
      { name: 'Kleiner Ausgleich', text: 'Für Möbel reicht es. Für ein Haus nicht.', folgen: { geld: -40, stimmung: { arbeiter: 3, unternehmer: -3 } } },
      { name: 'Großer Ausgleich', text: 'Eine Abgabe auf jedes gerettete Haus.', folgen: { geld: 30, stimmung: { arbeiter: 8, bauern: -7, unternehmer: -11 }, laufend: { stimmung: { arbeiter: 2, unternehmer: -3 }, monate: 8 } } },
    ],
  },
  stromsperre: {
    umfang: 'land', titel: 'Licht aus um acht', figur: 'direktor', wo: 'werke',
    text: 'Das Netz schafft nicht mehr alle. „Irgendwo muss es dunkel werden“, sagt er. „Ich empfehle: nicht bei mir.“',
    anzeichen: 'Abends flackern {im} die Lampen. Die Leute winken ihnen schon zu.',
    reift: { grund: 1, durch: { stromKnapp: 40, werke: 4 }, braucht: { stromKnapp: 0.1 } }, ab: 5,
    wahlen: [
      { name: 'Reihum abschalten', text: 'Jeder sitzt einmal im Dunkeln.', folgen: { stimmung: { arbeiter: -4, bauern: -2, unternehmer: -4 }, tempo: { mehr: -0.04, monate: 2 } }, merk: 'dass bei ihm das Licht ausging', gunst: -1 },
      { name: 'Wohnviertel zuerst', text: 'Kerzen sind auch gemütlich. Einmal.', folgen: { stimmung: { arbeiter: -7, unternehmer: 6 } }, merk: 'dass du die Werke am Netz gelassen hast', gunst: 1 },
      { name: 'Notaggregate mieten', text: 'Laut, teuer und durstig, aber hell.', folgen: { geld: -45, vorrat: { kohle: -15 }, stimmung: { arbeiter: 3, unternehmer: 2 } }, merk: 'dass du Notaggregate besorgt hast', gunst: 1 },
    ],
  },
  gelberNebel: {
    umfang: 'land', titel: 'Gelber Nebel über der Stadt', figur: 'reporterin', wo: 1,
    text: 'In {stadt} hängt der Rauch seit Tagen fest. Die Wäsche wird draußen grau, die Kinder husten. Sie hat ein weißes Taschentuch eine Stunde ans Fenster gehängt und legt es dir vor.',
    anzeichen: 'An der Ruhr hängen die Leute ihre Wäsche wieder in die Küche.',
    reift: { grund: 0, durch: { schlote: 16, stromKnapp: 3 }, braucht: { schlote: 0.35 } }, monate: [9, 10, 11, 0, 1, 2], ab: 9,
    wahlen: [
      { name: 'Auf Wind warten', text: 'Rauch ist Arbeit, sagen die einen. Die anderen husten.', folgen: { stimmung: { arbeiter: -5, bauern: -3, unternehmer: 3 }, hier: { arbeiter: -6 } }, merk: 'dass du auf den Wind gewartet hast', gunst: -1 },
      { name: 'Werke drosseln', text: 'Drei Monate langsamer.', folgen: { tempo: { mehr: -0.09, monate: 3 }, stimmung: { arbeiter: 3, bauern: 3, unternehmer: -7 }, hier: { arbeiter: 4 } }, merk: 'dass du die Werke gedrosselt hast', gunst: 1 },
      { name: 'Höhere Schlote bauen', text: 'Der Rauch zieht weiter, nach Westfalen und zu den Bauern.', folgen: { geld: -50, vorrat: { stein: -14 }, stimmung: { bauern: -5, unternehmer: 1 }, hier: { arbeiter: 5 } }, merk: 'dass du höhere Schlote gebaut hast' },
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
} as const satisfies Record<string, Ereigniswerte>;
export type Ereignisart = keyof typeof EREIGNISSE;
export const EREIGNISLISTE = Object.keys(EREIGNISSE) as Ereignisart[];
export const ereigniswerte = (e: Ereignisart): Ereigniswerte => EREIGNISSE[e];

/**
 * Der Regler hält den Abstand zwischen zwei Ereignissen: frühestens nach `von`, spätestens nach `bis` Monaten.
 * Er lässt nur schneller reifen, was ohnehin wächst. Wer die Ursache beseitigt, bekommt die Krise nicht.
 */
export const EREIGNISREGEL = {
  land: { erstes: 3, von: 3, bis: 5, bedenkzeit: 3 },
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

/** Ereignisse, die den Weltmarkt für alle bewegen */
export const WELTLAGEN = [
  { ware: 'oel', faktor: 1.7, monate: 9, text: 'Tanker laufen auf Grund, Raffinerien brennen: Öl wird knapp und teuer.' },
  { ware: 'nahrung', faktor: 1.6, monate: 8, text: 'Dürre auf drei Kontinenten: Getreide wird teuer.' },
  { ware: 'stahl', faktor: 1.5, monate: 10, text: 'Alle bauen gleichzeitig: Die Welt reißt sich um Stahl.' },
  { ware: 'gueter', faktor: 0.65, monate: 8, text: 'Volle Schaufenster, leere Taschen: Güter verkaufen sich schlecht.' },
  { ware: 'erz', faktor: 1.5, monate: 8, text: 'Streik in den großen Gruben: Erz wird knapp.' },
  { ware: 'oel', faktor: 0.65, monate: 8, text: 'Neue Felder erschlossen: Öl ist billig wie nie.' },
  { ware: 'holz', faktor: 1.6, monate: 7, text: 'Waldbrände im Norden: Holz wird teuer.' },
] as const satisfies readonly { ware: Ware; faktor: number; monate: number; text: string }[];
export const WELTLAGE_REGEL = { erste: 14, von: 16, bis: 28 };
