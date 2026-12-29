import type { Gruppe } from './politik';
import type { Mengen, Ware } from './waren';

/** Sofortige und befristete Folgen. Alles, was ein Ereignis tun kann, steht hier. */
export interface Folgen {
  geld?: number;
  vorrat?: Mengen;
  stimmung?: Partial<Record<Gruppe, number>>;
  ansehen?: number;
  /** Arbeitstempo aller Betriebe, befristet */
  tempo?: { mehr: number; monate: number };
  /** Beziehung zu allen Nachbarn und Handelspartnern */
  beziehung?: number;
}
export interface Wahl { name: string; text: string; folgen: Folgen }
export interface Ereigniswerte {
  titel: string;
  text: string;
  /** Nur wenn das zutrifft, kann es passieren */
  wenn?: 'industrie' | 'mine' | 'hafen' | 'reich' | 'arm' | 'unruhig' | 'handel' | 'gross';
  wahlen: readonly Wahl[];
}

/** Jede Wahl hat einen Preis. Die erste gilt, wenn niemand entscheidet. */
export const EREIGNISSE = {
  grubenunglueck: {
    titel: 'Unglück in der Grube', wenn: 'mine', text: 'Ein Stollen ist eingestürzt. Die Bergleute verlangen, dass die Arbeit ruht, bis alles gesichert ist.',
    wahlen: [
      { name: 'Weiterarbeiten', text: 'Das Erz wird gebraucht.', folgen: { stimmung: { arbeiter: -9, buerger: -5 } } },
      { name: 'Stollen sichern', text: 'Kostet Holz und Geld.', folgen: { geld: -30, vorrat: { holz: -10 }, stimmung: { arbeiter: 6, buerger: 3 }, ansehen: 2 } },
    ],
  },
  missernte: {
    titel: 'Hagel vernichtet die Ernte', text: 'In drei Tälern steht kein Halm mehr. Die Bauern bitten um Hilfe.',
    wahlen: [
      { name: 'Den Markt machen lassen', text: 'Wer hat, der verkauft.', folgen: { stimmung: { arbeiter: -7, unternehmer: 4 } } },
      { name: 'Speicher öffnen', text: 'Der Staat gibt ab, was er hat.', folgen: { vorrat: { nahrung: -14 }, stimmung: { arbeiter: 4, patrioten: 4 } } },
    ],
  },
  weltausstellung: {
    titel: 'Einladung zur Weltausstellung', text: 'Port Solvene lädt ein. Ein eigener Pavillon zeigt der Welt, was dein Land kann.',
    wahlen: [
      { name: 'Absagen', text: 'Kein Geld für Glas und Fahnen.', folgen: { ansehen: -2 } },
      { name: 'Kleiner Stand', text: 'Bescheiden, aber da.', folgen: { geld: -25, ansehen: 4, beziehung: 2 } },
      { name: 'Großer Pavillon', text: 'Eindruck kostet.', folgen: { geld: -90, vorrat: { stahl: -6, gueter: -6 }, ansehen: 12, beziehung: 5, stimmung: { patrioten: 6 } } },
    ],
  },
  fluechtlinge: {
    titel: 'Familien an der Grenze', text: 'Hunderte fliehen vor einer Dürre im Süden und bitten um Aufnahme.',
    wahlen: [
      { name: 'Grenze schließen', text: 'Erst das eigene Volk.', folgen: { stimmung: { patrioten: 5, buerger: -8 }, ansehen: -3 } },
      { name: 'Aufnehmen', text: 'Sie brauchen Essen, bald arbeiten sie mit.', folgen: { vorrat: { nahrung: -16 }, stimmung: { buerger: 7, patrioten: -5 }, ansehen: 5, tempo: { mehr: 0.06, monate: 12 } } },
    ],
  },
  erfinder: {
    titel: 'Ein Tüftler klopft an', text: 'Eine Ingenieurin behauptet, ihre Steuerung lasse jede Maschine schneller laufen.',
    wahlen: [
      { name: 'Wegschicken', text: 'Davon gibt es viele.', folgen: {} },
      { name: 'Werkstatt bezahlen', text: 'Ein Jahr lang schnellere Betriebe.', folgen: { geld: -55, tempo: { mehr: 0.1, monate: 14 }, stimmung: { unternehmer: 3 } } },
    ],
  },
  hafenstreik: {
    titel: 'Die Packer legen die Arbeit nieder', wenn: 'handel', text: 'An den Verladerampen steht alles. Die Arbeiter wollen mehr Lohn.',
    wahlen: [
      { name: 'Hart bleiben', text: 'Zwei Monate läuft es schleppend.', folgen: { tempo: { mehr: -0.15, monate: 2 }, stimmung: { arbeiter: -6, unternehmer: 4 } } },
      { name: 'Mehr Lohn', text: 'Kostet die Staatskasse.', folgen: { geld: -45, stimmung: { arbeiter: 7, unternehmer: -4 } } },
    ],
  },
  rauch: {
    titel: 'Gelber Nebel über der Stadt', wenn: 'industrie', text: 'Die Schlote ziehen nicht ab, Kinder husten. Zeitungen drucken Bilder davon.',
    wahlen: [
      { name: 'Abwarten', text: 'Der Wind wird drehen.', folgen: { stimmung: { buerger: -10, arbeiter: -3 }, ansehen: -2 } },
      { name: 'Werke drosseln', text: 'Drei Monate langsamer.', folgen: { tempo: { mehr: -0.12, monate: 3 }, stimmung: { buerger: 7, unternehmer: -4 } } },
      { name: 'Höhere Schlote', text: 'Teuer, dafür Ruhe.', folgen: { geld: -50, vorrat: { stein: -12 }, stimmung: { buerger: 3 } } },
    ],
  },
  kredit: {
    titel: 'Ein Bankhaus bietet Geld', wenn: 'arm', text: 'Banken aus Lorin würden helfen. Sie wollen dafür Stahl, sobald es welchen gibt, und Einblick in die Bücher.',
    wahlen: [
      { name: 'Ablehnen', text: 'Lieber arm als abhängig.', folgen: { stimmung: { patrioten: 3 } } },
      { name: 'Annehmen', text: 'Geld sofort, das Ansehen leidet.', folgen: { geld: 90, ansehen: -6, stimmung: { patrioten: -6, unternehmer: 3 } } },
    ],
  },
  denkmal: {
    titel: 'Ein Denkmal für die Gründung', wenn: 'reich', text: 'Zum Jahrestag wünschen sich viele etwas, das bleibt.',
    wahlen: [
      { name: 'Schlichte Feier', text: 'Musik und Reden.', folgen: { geld: -10, stimmung: { patrioten: 2 } } },
      { name: 'Denkmal bauen', text: 'Stein und Stahl für die Ewigkeit.', folgen: { geld: -70, vorrat: { stein: -20, stahl: -5 }, stimmung: { patrioten: 9, buerger: -3 }, ansehen: 8 } },
      { name: 'Volkspark anlegen', text: 'Grün statt Bronze.', folgen: { geld: -60, vorrat: { holz: -15 }, stimmung: { buerger: 7, arbeiter: 4 }, ansehen: 4 } },
    ],
  },
  proteste: {
    titel: 'Tausende auf dem Platz', wenn: 'unruhig', text: 'Vor dem Regierungssitz wird es laut. Die Polizei wartet auf eine Anweisung.',
    wahlen: [
      { name: 'Räumen lassen', text: 'Schnell und bitter.', folgen: { stimmung: { patrioten: 6, buerger: -10, arbeiter: -5 }, ansehen: -4 } },
      { name: 'Hinausgehen und reden', text: 'Einmalige Hilfen für Familien.', folgen: { geld: -40, stimmung: { arbeiter: 7, buerger: 6, patrioten: -3 } } },
    ],
  },
  schmuggler: {
    titel: 'Schmuggler gefasst', wenn: 'handel', text: 'Der Zoll hat eine Ladung Güter beschlagnahmt. Der Eigentümer hat Freunde im Nachbarland.',
    wahlen: [
      { name: 'Zurückgeben', text: 'Um des Friedens willen.', folgen: { beziehung: 4, stimmung: { patrioten: -4 } } },
      { name: 'Behalten', text: 'Gesetz ist Gesetz.', folgen: { vorrat: { gueter: 10 }, beziehung: -5, stimmung: { patrioten: 4 } } },
    ],
  },
  gelehrte: {
    titel: 'Streit um die Hochschule', wenn: 'gross', text: 'Zwei Städte wollen die neue Technische Hochschule. Eine Entscheidung verärgert immer jemanden.',
    wahlen: [
      { name: 'Vertagen', text: 'Niemand ist zufrieden.', folgen: { stimmung: { buerger: -4 } } },
      { name: 'Eine richtig gute', text: 'Ein Leuchtturm.', folgen: { geld: -80, ansehen: 7, stimmung: { buerger: 6, arbeiter: -2 }, tempo: { mehr: 0.05, monate: 24 } } },
      { name: 'Zwei kleine', text: 'Für jeden etwas.', folgen: { geld: -80, stimmung: { buerger: 5, arbeiter: 5, patrioten: 2 } } },
    ],
  },
} as const satisfies Record<string, Ereigniswerte>;
export type Ereignisart = keyof typeof EREIGNISSE;
export const EREIGNISLISTE = Object.keys(EREIGNISSE) as Ereignisart[];
export const ereigniswerte = (e: Ereignisart): Ereigniswerte => EREIGNISSE[e];

export const EREIGNISREGEL = { erstes: 9, von: 8, bis: 14, bedenkzeit: 4 };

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
