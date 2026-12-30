/*
 * Wie die Städte der Stadtschlacht aussehen. Die Regeln brauchen davon nichts, sie kennen nur den Stadtplan in `schlachtstadt.ts`.
 * Eine andere Stadt ist ein zweiter Eintrag in dieser Form. Ein Feld der Regeln ist rund 15 Meter breit.
 */
import type { Punkt } from './schlacht';

/** Was auf Häusern des Stadtplans steht, die keine Mietshäuser sind */
export type Hausart = 'dom' | 'palast' | 'fluegel' | 'kuppelkirche' | 'empfang' | 'halle' | 'saege' | 'speicher' | 'schuppen' | 'kessel' | 'gas';
/** Was frei in der Stadt steht und nie Schaden nimmt */
export type Schmuckart = 'funkturm' | 'radgestell' | 'zelt' | 'karussell' | 'hochbahn' | 'buden' | 'kran' | 'kiosk' | 'wagen' | 'kahn' | 'denkmal';
export interface Stadtbild {
  /** Größter Versatz krummer Straßen in Feldern */
  krumm: number;
  /** Je Viertel: Farben für Putz und Dach, Höhe der Häuser, Anteil der Ecken mit Türmchen, Pflaster, Fahrbahn und Hof */
  viertel: Readonly<Record<string, { putz: readonly string[]; daecher: readonly string[]; hoch: number; tuerme: number; pflaster: string; strasse: string; hof: string }>>;
  /** Welches Bauwerk auf dem Haus mit diesem Feld links oben steht, dazu die Straßenseite: 0 Süden, 1 Osten, 2 Norden, 3 Westen. Was fehlt, wird ein Schuppen. */
  hausarten: readonly (readonly [Hausart, number, number, number?])[];
  /** Gehören diese Häuser zusammen, stehen sie gerade zueinander: Mitte in Feldern vom Kartenrand und Umkreis */
  gerade: readonly (readonly [number, number, number])[];
  /** Straßen mit eigener Fahrbahn: Punkte in Feldern, Breite in Feldern, mit Straßenbahn */
  strassen: readonly { punkte: readonly Punkt[]; breit: number; bahn?: boolean }[];
  /** Freistehendes: Art, Mitte in Feldern, Drehung in Vierteln */
  schmuck: readonly (readonly [Schmuckart, number, number, number?])[];
  /** Wo Bäume in Reihen stehen: von, bis, Abstand in Feldern */
  alleen: readonly (readonly [Punkt, Punkt, number])[];
  /** Zeile der Gleise, auf denen der Zug kommt, wo er hält und von welchem Rand */
  zug: { zeile: number; halt: number; von: 'west' | 'ost' };
}

const ZIEGEL = ['#8f4a35', '#9a5a40', '#7d3f2f', '#a2684a', '#84503c'], SCHIEFER = ['#575c5d', '#66615a', '#6f4335'];
export const STADTBILDER: Readonly<Record<string, Stadtbild>> = {
  wien: {
    krumm: 0.55,
    viertel: {
      altstadt: { putz: ['#f0dfb4', '#ead09a', '#e6d9c2', '#dfb98d', '#d9cbb0', '#cfd0b4', '#e8c3a0', '#f2ead6'], daecher: [...ZIEGEL, ...SCHIEFER, '#6f4335', '#575c5d'], hoch: 0.98, tuerme: 0.4, pflaster: '#a79c88', strasse: '#968c7b', hof: '#b4a689' },
      vorstadt: { putz: ['#f2ead6', '#e9dcb8', '#d8c9a6', '#cfd0b4', '#e8c3a0', '#dccfae', '#c9b79a'], daecher: [...ZIEGEL, '#a2684a', '#9a5a40', '#b0704c'], hoch: 0.76, tuerme: 0.1, pflaster: '#aca089', strasse: '#9b917f', hof: '#a3a272' },
      bahnhof: { putz: ['#dcc497', '#d9cbb0', '#d8a98a', '#c9b79a', '#e6d9c2'], daecher: [...ZIEGEL, ...SCHIEFER], hoch: 0.86, tuerme: 0.14, pflaster: '#9f9888', strasse: '#90887a', hof: '#a79c86' },
      industrie: { putz: ['#c9b79a', '#d8a98a', '#cbbb9c'], daecher: [...ZIEGEL, ...SCHIEFER], hoch: 0.8, tuerme: 0, pflaster: '#a0957f', strasse: '#8f8573', hof: '#9a8f78' },
    },
    hausarten: [
      ['dom', 13, 23], ['palast', 2, 27, 2], ['fluegel', 2, 28], ['kuppelkirche', 8, 28], ['fluegel', 4, 30],
      ['halle', 14, 35], ['halle', 17, 35], ['empfang', 20, 35, 2], ['halle', 23, 35], ['halle', 26, 35],
      ['speicher', 47, 13], ['speicher', 50, 13], ['gas', 54, 13], ['kessel', 57, 13], ['schuppen', 54, 16], ['schuppen', 57, 16],
      ['schuppen', 46, 19], ['saege', 49, 19], ['kessel', 46, 20], ['schuppen', 47, 21], ['schuppen', 49, 22],
      ['speicher', 39, 20], ['speicher', 42, 20], ['schuppen', 39, 23], ['schuppen', 42, 23],
      ['saege', 54, 20], ['speicher', 57, 20], ['schuppen', 54, 22], ['kessel', 58, 22], ['schuppen', 55, 23],
      ['saege', 45, 25], ['saege', 48, 25], ['schuppen', 45, 28], ['speicher', 48, 28],
      ['speicher', 39, 26], ['kessel', 42, 26], ['schuppen', 39, 29], ['schuppen', 42, 29],
      ['gas', 53, 27], ['speicher', 56, 27], ['schuppen', 53, 30], ['schuppen', 56, 30],
      ['speicher', 39, 34], ['speicher', 42, 34],
    ],
    gerade: [[6, 29, 5]],
    strassen: [
      { punkte: [[-1, 11.6], [60, 11.6]], breit: 1.15, bahn: true }, { punkte: [[-1, 18.1], [36, 18.1], [37.6, 19.2]], breit: 0.9 }, { punkte: [[19.5, -1], [19.5, 44]], breit: 1.3, bahn: true }, { punkte: [[10, 5.6], [60, 5.6]], breit: 1 },
      { punkte: [[36.4, 18], [36.4, 38]], breit: 1.2 }, { punkte: [[-1, 32.2], [60, 32.2]], breit: 1.3, bahn: true }, { punkte: [[44.2, 18.2], [60, 18.2]], breit: 1 }, { punkte: [[44, 18], [44, 33]], breit: 0.9 }, { punkte: [[52.5, 11.6], [52.5, 33]], breit: 0.9 },
      { punkte: [[-1, 22], [21, 22], [36, 22]], breit: 0.8 }, { punkte: [[-1, 26], [36, 26]], breit: 0.8 }, { punkte: [[10.5, 0], [10.5, 12]], breit: 0.9 }, { punkte: [[45.3, 0], [45.3, 12]], breit: 0.9 }, { punkte: [[-1, 38.2], [60, 38.2]], breit: 0.8 },
    ],
    schmuck: [
      ['radgestell', 3.5, 4], ['funkturm', 28, 24], ['zelt', 6.4, 8.4], ['karussell', 2.2, 8.2], ['hochbahn', 3.9, 1.1], ['buden', 7.7, 5.1, 1],
      ['kran', 43.95, 14.6, 2], ['kran', 43.95, 17.2, 2], ['kran', 41.4, 13.05, 1], ['kiosk', 19.2, 22.4], ['denkmal', 23, 28.5],
      ['wagen', 9, 39, 1], ['wagen', 34, 39, 1], ['kahn', 7.5, 16.4, 1], ['kahn', 34, 15.3, 3], ['kahn', 42.2, 18.4, 1],
    ],
    alleen: [[[0.5, 12.9], [18, 12.9], 1.25], [[22, 12.9], [37, 12.9], 1.25], [[0.5, 18.25], [18, 18.25], 1.25], [[22, 18.25], [37, 18.25], 1.25], [[13, 33.4], [28, 33.4], 1.5], [[0.6, 43.3], [12, 42.6], 1.1]],
    zug: { zeile: 41, halt: 23, von: 'west' },
  },
};

/** Vorrat an Bildteilen für Wirkungen auf „Schön“. Tiefere Stufen nehmen ihren Anteil. Wer keinen Platz mehr findet, fällt weg, statt das Bild langsam zu machen. */
export const VORRAT = { rauch: 620, feuer: 120, brocken: 160, blitz: 60, spur: 80, glanz: 60, fleck: 260, schutt: 220 };
/** Obergrenzen, die ein Test prüft: Zeichenaufrufe und Dreiecke je Bild samt Schatten */
export const OBERGRENZEN = { schoen: { aufrufe: 120, dreiecke: 600_000 }, mittel: { aufrufe: 80, dreiecke: 350_000 }, einfach: { aufrufe: 70, dreiecke: 300_000 } } as const;
export const SCHLACHTBILD = {
  /** Kamera: nächste und weiteste Entfernung, Abstand zu Beginn und mitten im Kampf */
  nah: 12, fern: 52, start: 35, dabei: 25,
  /** Sekunden: Brand (mindestens, höchstens) und wie viele zugleich, Staub, bevor das Haus sein Aussehen wechselt */
  brand: [60, 120], braende: 8, tausch: 0.35,
  /** Grad je Sekunde, die ein Turm schwenkt, und so schnell wendet ein Verband */
  turm: 60, wende: 200,
  /** Höchstens so viele Verbände und Figuren je Verband rechnet das Bild */
  verbaende: 12, mann: 8, wagen: 3, rohre: 2,
};
