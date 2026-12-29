import type { Figur } from './figuren';
import type { Gruppe } from './politik';
import type { WESTDEUTSCHLAND_1950 } from './szenarien';

/*
 * Alt oder neu: Liegt in einer Stadt kein Trümmerfeld mehr, entscheidest du einmal, wie ihre Innenstadt wieder aussieht. Das bleibt so.
 * Merksatz: Alt kostet Steine und Zeit und ist beliebter. Neu kostet Geld, geht schneller und schafft Wohnungen.
 */

export const STADTSTILE = {
  /** `fertig` steht als Meldung da, `chronik` im Geschichtsbuch, `termin` in der Zeitleiste. {stadt} füllt `fuelle`. */
  alt: {
    name: 'Das alte Stadtbild', grund: 'Das alte Stadtbild',
    fertig: '{stadt} hat sein altes Gesicht wieder. Der Brunnen läuft, der Nachbar meckert, alles wie früher.', chronik: '{stadt} hat sein altes Gesicht wieder.', termin: 'Dann steht das alte Stadtbild wieder.',
  },
  neu: {
    name: 'Breite Straßen, neue Häuser', grund: 'Die neue Innenstadt',
    fertig: '{stadt} ist neu. Auf der breiten Straße fährt der erste Bus, und alle winken ihm.', chronik: '{stadt} ist neu: breite Straßen und moderne Häuser.', termin: 'Dann sind die breiten Straßen offen und die neuen Häuser bewohnt.',
  },
} as const;
export type Stadtstil = keyof typeof STADTSTILE;
export const STILLISTE = Object.keys(STADTSTILE) as Stadtstil[];

export interface Innenstadtpreis {
  /** Beides wird sofort bezahlt */
  geld: number; stein: number;
  /** Bauzeit. Erst danach gibt es Wohnraum, Stimmung und das neue Bild. */
  monate: number; wohnraum: number;
  /** Punkte auf den Zielwert der Stimmung im Bezirk, für immer */
  stimmung: Record<Gruppe, number>;
  /** Eindruck am Tag der Fertigstellung, zählt wie neue Häuser und verfliegt wie sie */
  aufbau: number;
}
/**
 * Drei Größen statt eines Preises je Trümmerfeld, damit auf der Karte runde Zahlen stehen.
 * Räumen bringt 7 Stein je Feld. Nach der Tabelle in `szenarien.ts` reicht das in jeder Stadt für das alte Stadtbild.
 * Gemessen bis zur ersten Wahl: Wer der Beraterin folgt, gewinnt mit beidem gleich viel, 1 bis 1,5 Punkte. Mit 3, 5 und 6 Monaten und doppelter Stimmung brachte neu fast 3.
 */
export const STADTGROESSEN = {
  klein: {
    alt: { geld: 0, stein: 10, monate: 6, wohnraum: 0, stimmung: { arbeiter: 0.5, bauern: 0.5, unternehmer: 0 }, aufbau: 1 },
    neu: { geld: 20, stein: 0, monate: 4, wohnraum: 8, stimmung: { arbeiter: 0, bauern: 0, unternehmer: 0.5 }, aufbau: 1 },
  },
  mittel: {
    alt: { geld: 0, stein: 20, monate: 9, wohnraum: 0, stimmung: { arbeiter: 1, bauern: 1, unternehmer: 0 }, aufbau: 2 },
    neu: { geld: 40, stein: 0, monate: 7, wohnraum: 16, stimmung: { arbeiter: 0, bauern: 0, unternehmer: 1 }, aufbau: 2 },
  },
  gross: {
    alt: { geld: 0, stein: 30, monate: 12, wohnraum: 0, stimmung: { arbeiter: 1.5, bauern: 1.5, unternehmer: 0 }, aufbau: 3 },
    neu: { geld: 60, stein: 0, monate: 9, wohnraum: 24, stimmung: { arbeiter: 0, bauern: 0, unternehmer: 1.5 }, aufbau: 3 },
  },
} as const satisfies Record<string, Record<Stadtstil, Innenstadtpreis>>;
export type Stadtgroesse = keyof typeof STADTGROESSEN;
/** Länger baut keine Stadt. Ein Spielstand, der mehr behauptet, ist beschädigt. */
export const LAENGSTE_BAUZEIT = 24;

export type Innenstadt = keyof typeof WESTDEUTSCHLAND_1950.staedte;
export interface Innenstadtwerte {
  groesse: Stadtgroesse;
  /** Wer dir schreibt: eine bekannte Figur oder jemand, der nur hier vorkommt */
  von: Figur | { name: string; amt: string };
  titel: string; text: string;
  /** Der Satz unter jeder Antwort */
  alt: string; neu: string;
}

/** Alle Menschen hier sind erfunden. */
export const INNENSTAEDTE: Record<Innenstadt, Innenstadtwerte> = {
  Bonn: {
    groesse: 'klein', von: { name: 'Apollonia Pützfeld', amt: 'Zimmervermittlerin' }, titel: 'Bonn braucht Betten',
    text: 'Ein Abgeordneter wohnt noch neben der Waschküche. Das Bundeshaus bleibt, wie es ist. Es war teuer genug.',
    alt: 'Enge Gassen, schiefe Giebel. Staatsgäste gehen hintereinander.', neu: 'Breite Zufahrten für schwarze Limousinen. Bisher gibt es davon vier.',
  },
  Hamburg: {
    groesse: 'gross', von: { name: 'Broder Wulffsen', amt: 'Hafenmeister' }, titel: 'Hamburg misst nach',
    text: 'Durch die alten Gassen passte genau ein Lastwagen. Am Wochenende haben es zwei versucht.',
    alt: 'Wieder Backstein, wieder schmale Kontorhäuser. Der Wind kennt die Ecken noch.', neu: 'Straßen, auf denen sich zwei Lastwagen grüßen können. Der Wind freut sich auch.',
  },
  Bremen: {
    groesse: 'klein', von: { name: 'Gesine Brünjes', amt: 'Marktfrau' }, titel: 'Bremen sucht seinen Markt',
    text: 'Gesine steht mit ihrem Käse mitten im Nichts. Sie braucht einen Marktplatz. Oder einen Parkplatz, dann aber mit Dach.',
    alt: 'Jeder Giebel kommt zurück, und der Markt dazwischen.', neu: 'Neue Häuser, neue Nachbarn. Der Käse bleibt derselbe.',
  },
  Hannover: {
    groesse: 'mittel', von: { name: 'Ewald Tünnermann', amt: 'Bote im Bauamt' }, titel: 'Hannover hat Pläne',
    text: 'Er trägt Pläne herum, breit wie ein Flugplatz. Im Bauamt hängt daneben ein Foto von früher. Vor dem Foto bleiben mehr Leute stehen.',
    alt: 'Fachwerk und krumme Gassen. Der Zirkel bleibt im Etui.', neu: 'Breite Straßen und lange Kurven. Wer aussteigen will, sagt vorher Bescheid.',
  },
  Essen: {
    groesse: 'gross', von: 'direktor', titel: 'Essen will einkaufen',
    text: 'Die Kumpel haben Lohn in der Tasche und keinen Laden. Er will ein Kaufhaus mit Rolltreppe. Seine Frau will die alte Konditorei zurück.',
    alt: 'Die alten Fassaden, Stein für Stein. Freitags geputzt, montags wieder schwarz.', neu: 'Hohe Häuser mit Bad für jede Schicht. Hübsch ist anders, warm ist so.',
  },
  Köln: {
    groesse: 'gross', von: 'buergermeisterin', titel: 'Köln hat wieder Platz',
    text: 'Vor dem Dom ist so viel Luft wie seit dem Mittelalter nicht. Die einen wollen ihre Gassen zurück. Die anderen wollen endlich parken.',
    alt: 'Die Altstadt rückt wieder an den Dom heran. Jede Ecke bekommt ihre Kneipe zurück.', neu: 'Breite Straßen bis vor das Portal. Der Dom bekommt einen Parkplatz und verzieht keine Miene.',
  },
  Frankfurt: {
    groesse: 'mittel', von: 'reporterin', titel: 'Frankfurt zählt ab',
    text: 'Sie hat nachgefragt. Fünfzig wollen das alte Viertel, fünfzig ein Hochhaus. Einer wollte beides und wurde nicht mitgezählt.',
    alt: 'Fachwerk, Apfelwein und Gassen für höchstens einen Regenschirm.', neu: 'Glatte Häuser für Banken und Büros. Die ersten fragen schon, ob es auch höher geht.',
  },
  Stuttgart: {
    groesse: 'mittel', von: 'unternehmer', titel: 'Stuttgart zeichnet schon',
    text: 'Die Zufahrt zu seiner Fabrik ist bereits eingezeichnet. Dass dort früher der Markt war, nennt er einen Planungsfehler der Vorfahren.',
    alt: 'Alles wie früher, nur ordentlicher. Gekehrt wird ab dem ersten Stein.', neu: 'Breite Straßen für die Wagen, die hier gebaut werden. Irgendwo müssen sie ja hin.',
  },
  Nürnberg: {
    groesse: 'mittel', von: 'baeuerin', titel: 'Nürnberg sucht die Giebel',
    text: 'Jeden Freitag bringt sie Kraut in die Stadt. Früher fand sie den Markt nach den Giebeln. Heute findet sie ihn nach Gehör.',
    alt: 'Sandstein, steile Dächer, Gassen nach altem Plan. Der Lebkuchen passt wieder zum Haus.', neu: 'Gerade Straßen und helle Läden. Lebkuchen schmeckt auch unter Neonlicht.',
  },
  München: {
    groesse: 'klein', von: { name: 'Korbinian Stadlhuber', amt: 'Wirt' }, titel: 'München hat Durst',
    text: 'Er will seine Wirtschaft genau so wieder, wie sie war. Nur das Klo darf moderner werden.',
    alt: 'Alles wie früher, nur die Dächer sind diesmal dicht.', neu: 'Breite Straßen und große Fenster. Der Biergarten bleibt, darüber wurde nicht abgestimmt.',
  },
};

/** Preis, Dauer und Wirkung für eine Stadt und einen Stil */
export const innenstadtpreis = (stadt: string, stil: Stadtstil): Innenstadtpreis => STADTGROESSEN[INNENSTAEDTE[stadt as Innenstadt].groesse][stil];
