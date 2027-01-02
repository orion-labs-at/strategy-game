/*
 * Wie die Städte der Stadtschlacht aussehen. Die Regeln brauchen davon nichts, sie kennen nur den Stadtplan in `schlachtstadt.ts`.
 * Eine andere Stadt ist ein zweiter Eintrag in dieser Form. Ein Feld der Regeln ist rund 15 Meter breit.
 */
import type { Punkt } from './schlacht';

/** Was auf Häusern des Stadtplans steht, die keine Mietshäuser sind */
export type Hausart = 'dom' | 'palast' | 'fluegel' | 'kuppelkirche' | 'empfang' | 'halle' | 'saege' | 'speicher' | 'schuppen' | 'kessel' | 'gas'
  /* Kleinstadt auf dem Land */ | 'zollamt' | 'kirchturm' | 'kirchenschiff' | 'kirchenchor' | 'sakristei' | 'kornhaus' | 'depot' | 'landbahnhof' | 'bahnfluegel' | 'gueterhalle';
/** Was frei in der Stadt steht und nie Schaden nimmt */
export type Schmuckart = 'funkturm' | 'radgestell' | 'zelt' | 'karussell' | 'hochbahn' | 'buden' | 'kran' | 'kiosk' | 'wagen' | 'kahn' | 'denkmal' | 'wasserturm' | 'schranke' | 'brunnen' | 'kisten' | 'heu' | 'nachen' | 'steg' | 'prellbock';
/** Felder von links oben bis rechts unten, beide eingeschlossen */
export type Rechteck = readonly [x0: number, y0: number, x1: number, y1: number];
/** Eine Kleinstadt auf dem Land statt einer Großstadt auf Pflaster: Häuser mit steilen Dächern, Wiesen, Böschungen und rundherum Hügel mit Wald */
export interface Landbild {
  /** Je Viertel: Bauart der Häuser, Anteil mit Fachwerk und wie dicht Bäume stehen, beides von 0 bis 1 */
  viertel: Readonly<Record<string, { bauart: 'hof' | 'gasse' | 'miete'; fachwerk: number; baeume: number }>>;
  /** Hier steht dichter Wald */
  wald: readonly Rechteck[];
  /** Hier ist das Ufer gemauert, sonst läuft es als Böschung aus */
  kai: readonly Rechteck[];
  /** Befestigte Plätze zwischen Häusern: Hof, Rampe, Bahnsteig. Farbe dazu */
  plaetze: readonly (readonly [...Rechteck, string])[];
  /** So viele Felder Land liegen rund um den Stadtplan, und so hoch sind dort die Hügel */
  umland: number; huegel: number;
}
export interface Stadtbild {
  /** Größter Versatz krummer Straßen in Feldern */
  krumm: number;
  /** Je Viertel: Farben für Putz und Dach, Höhe der Häuser, Anteil der Ecken mit Türmchen, Pflaster, Fahrbahn und Hof */
  viertel: Readonly<Record<string, { putz: readonly string[]; daecher: readonly string[]; hoch: number; tuerme: number; pflaster: string; strasse: string; hof: string }>>;
  /** Welches Bauwerk auf dem Haus mit diesem Feld links oben steht, dazu die Straßenseite: 0 Süden, 1 Osten, 2 Norden, 3 Westen. Was fehlt, wird ein Schuppen, ein Mietshaus bleibt eines. */
  hausarten: readonly (readonly [Hausart, number, number, number?])[];
  /** Gehören diese Häuser zusammen, stehen sie gerade zueinander: Mitte in Feldern vom Kartenrand und Umkreis */
  gerade: readonly (readonly [number, number, number])[];
  /** Straßen mit eigener Fahrbahn: Punkte in Feldern, Breite in Feldern, mit Straßenbahn. `weg`: ein Feldweg ohne Pflaster */
  strassen: readonly { punkte: readonly Punkt[]; breit: number; bahn?: boolean; weg?: boolean }[];
  /** Freistehendes: Art, Mitte in Feldern, Drehung in Vierteln */
  schmuck: readonly (readonly [Schmuckart, number, number, number?])[];
  /** Wo Bäume in Reihen stehen: von, bis, Abstand in Feldern */
  alleen: readonly (readonly [Punkt, Punkt, number])[];
  /** Zeile der Gleise, auf denen der Zug kommt, wo er hält und von welchem Rand */
  zug: { zeile: number; halt: number; von: 'west' | 'ost' };
  /** Nur für eine Kleinstadt */
  land?: Landbild;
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
  dreiwasser: {
    krumm: 0.75,
    viertel: {
      wiesengrund: { putz: ['#f2ead6', '#efe2c4', '#e9dcc0', '#f4eee0', '#e6d3ae'], daecher: [...ZIEGEL, '#a2684a', '#b0704c'], hoch: 0.96, tuerme: 0, pflaster: '#93a35f', strasse: '#a8946c', hof: '#a8a268' },
      speicherviertel: { putz: ['#e6d9c2', '#dccfae'], daecher: [...ZIEGEL, ...SCHIEFER], hoch: 1, tuerme: 0, pflaster: '#a49a83', strasse: '#8f8676', hof: '#a39a7c' },
      unterstadt: { putz: ['#f4eee0', '#efe0bd', '#ead2a4', '#f0e6d0', '#dfc9a8', '#e8c3a0', '#d9dcc4', '#f2e8d2'], daecher: [...ZIEGEL, '#9a5a40', '#a2684a', '#57504c'], hoch: 1.04, tuerme: 0, pflaster: '#a89f8c', strasse: '#8f8778', hof: '#a8a47c' },
      bahnviertel: { putz: ['#e9dcb8', '#e6d9c2', '#dcc497', '#d8c9a6', '#e2c9a6', '#cfd0b4'], daecher: [...ZIEGEL, ...SCHIEFER], hoch: 1, tuerme: 0, pflaster: '#9ea173', strasse: '#948b79', hof: '#9fa56a' },
    },
    hausarten: [
      ['zollamt', 41, 28, 2], ['gueterhalle', 8, 29, 2], ['landbahnhof', 11, 29, 2], ['bahnfluegel', 14, 29, 2], ['gueterhalle', 17, 29, 2], ['depot', 22, 28, 1], ['depot', 22, 32, 1],
      ['kornhaus', 34, 12, 2], ['speicher', 41, 12], ['kornhaus', 45, 12, 2], ['speicher', 53, 12], ['kornhaus', 57, 12, 2],
      ['kornhaus', 34, 16, 1], ['speicher', 41, 16], ['kornhaus', 45, 16, 2], ['schuppen', 48, 16], ['kornhaus', 53, 16, 3], ['speicher', 57, 16], ['schuppen', 34, 19], ['schuppen', 45, 19], ['schuppen', 48, 19], ['schuppen', 53, 19],
      /* Die Kirche steht auf fünf Häusern des Plans. Jedes Stück nimmt seinen eigenen Schaden. */
      ['kirchenschiff', 34, 31, 2], ['kirchenschiff', 34, 32, 2], ['kirchenchor', 34, 33, 2], ['kirchturm', 36, 31, 2], ['sakristei', 36, 33, 2],
    ],
    gerade: [[14, 30.5, 7], [36, 32.5, 2.6]],
    strassen: [
      { punkte: [[-8, 10.5], [68, 10.5]], breit: 1.1 }, { punkte: [[20.5, -8], [20.5, 27.4]], breit: 1.25 }, { punkte: [[-8, 25.5], [46, 25.5], [58, 25.6], [59.4, 25.6]], breit: 1.25 }, { punkte: [[39, 10.5], [39, 30.4]], breit: 1.3 }, { punkte: [[50, 10.5], [50, 30.5]], breit: 1.1 },
      { punkte: [[5, 27.3], [21, 27.3], [25.6, 27.3], [25.6, 33]], breit: 1.1 }, { punkte: [[33, 21], [59, 21]], breit: 0.9 }, { punkte: [[36, 30.6], [47.4, 30.9], [53, 30.3]], breit: 1 }, { punkte: [[33, 15], [59, 15]], breit: 0.9 },
      { punkte: [[-1, 4], [60, 4]], breit: 0.8, weg: true }, { punkte: [[6.5, -1], [6.5, 42]], breit: 0.7, weg: true }, { punkte: [[38.4, -1], [38.4, 10]], breit: 0.7, weg: true }, { punkte: [[49.9, -1], [49.9, 10]], breit: 0.7, weg: true }, { punkte: [[-1, 21.3], [27, 21.3]], breit: 0.7, weg: true },
      { punkte: [[13.4, 11], [13.6, 27]], breit: 0.6, weg: true }, { punkte: [[-1, 37], [26, 37.3]], breit: 0.8, weg: true }, { punkte: [[14.6, 37], [14.6, 44]], breit: 0.6, weg: true }, { punkte: [[32.6, 12], [32.8, 24]], breit: 0.6, weg: true }, { punkte: [[37.1, 31], [36.9, 37]], breit: 0.6, weg: true },
    ],
    schmuck: [
      ['wasserturm', 5.9, 31.6], ['schranke', 40.7, 24.9], ['brunnen', 46.6, 32.4], ['kisten', 20.9, 31.1], ['kisten', 25.9, 30.4, 1], ['kisten', 43.3, 19.6], ['kisten', 55.6, 20.1, 1],
      ['heu', 8.2, 7.6], ['heu', 30.6, 7.2], ['heu', 32.2, 6.4], ['heu', 46.9, 2.4], ['heu', 57.6, 6.3], ['steg', 27.3, 10.9, 1], ['nachen', 29.4, 11.2, 1], ['nachen', 30.2, 9.7], ['nachen', 30.5, 31.4], ['kahn', 44.3, 38.6, 3], ['kahn', 33.4, 41.3, 3], ['wagen', 5, 36, 1], ['prellbock', 26.7, 34], ['prellbock', 26.7, 36],
    ],
    alleen: [[[18.9, 11.9], [18.9, 20], 1.7], [[22.1, 0], [22.1, 9.4], 1.9], [[26.9, 12.6], [26.9, 24], 1.5], [[32.5, 12.6], [32.5, 20], 1.9], [[0.4, 24.1], [17, 24.1], 1.9], [[26.8, 28], [26.8, 37], 1.6], [[40, 35.9], [47, 34.6], 1.5], [[52.6, 30.6], [58.6, 30.2], 1.5], [[24.2, 38.5], [24.2, 43.4], 1.2]],
    zug: { zeile: 34, halt: 14, von: 'west' },
    land: {
      viertel: { wiesengrund: { bauart: 'hof', fachwerk: 0.75, baeume: 0.2 }, speicherviertel: { bauart: 'miete', fachwerk: 0.4, baeume: 0.3 }, unterstadt: { bauart: 'gasse', fachwerk: 0.72, baeume: 0.5 }, bahnviertel: { bauart: 'miete', fachwerk: 0.3, baeume: 0.34 } },
      wald: [[44, 38, 59, 43], [36, 41, 44, 43], [0, 42, 5, 43], [8, 42, 13, 43], [55, 0, 59, 0]],
      kai: [[31, 20, 33, 31], [26, 23, 28, 28]],
      plaetze: [[40, 27, 47, 31, '#b1a68f'], [8, 32, 20, 33, '#b0a68f'], [21, 27, 25, 33, '#a39b86'], [33, 30, 38, 34, '#aaa18c']],
      umland: 7, huegel: 2.3,
    },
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
