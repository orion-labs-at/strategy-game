import type { Gesetz } from './politik';
/**
 * Die Welt von 1950: 24 erfundene Staaten auf fünf Kontinenten, siehe docs/WELT.md.
 * Acht davon handeln schon mit, die übrigen halten ihre Grenzen bis Etappe 5 geschlossen.
 */

/* ---------- Flaggen ---------- */

export const MUSTER = { quer: 'Querstreifen', laengs: 'Längsstreifen', keil: 'Keil', kreuz: 'Kreuz', schraeg: 'Schrägband', viertel: 'Viertel', scheibe: 'Scheibe', rand: 'Rahmen' } as const;
export const ZEICHEN = { keins: 'ohne', stern: 'Stern', falke: 'Falke', rad: 'Zahnrad', aehre: 'Ähre', anker: 'Anker', turm: 'Turm', berg: 'Berg', sonne: 'Sonne', baum: 'Baum', tropfen: 'Tropfen' } as const;
export const FLAGGENFARBEN = ['#2f6f9f', '#1f3a5f', '#8c3b34', '#b8372d', '#d9822b', '#e6b93a', '#4f7d45', '#2a8a86', '#6d5a94', '#b5577d', '#2b2a24', '#f4ecd8'] as const;
export type Muster = keyof typeof MUSTER;
export type Zeichen = keyof typeof ZEICHEN;
export interface Flagge { muster: Muster; farben: [string, string, string]; zeichen: Zeichen }

/* ---------- Stärken ---------- */

/** Stufe 2 ist der Durchschnitt. Armee und Geheimdienst kommen dazu, sobald es sie gibt. */
export const STAERKEN = {
  rohstoffe: { name: 'Rohstoffe', text: 'Holz, Stein, Erz und Öl' },
  landwirtschaft: { name: 'Landwirtschaft', text: 'Nahrung' },
  industrie: { name: 'Industrie', text: 'Stahl und Güter' },
  infrastruktur: { name: 'Infrastruktur', text: 'schneller bauen in den Regionen' },
  bildung: { name: 'Bildung', text: 'Regionen steigen schneller auf' },
} as const;
export type Staerke = keyof typeof STAERKEN;
export const STAERKENLISTE = Object.keys(STAERKEN) as Staerke[];
export type Staerken = Record<Staerke, number>;
export const STAERKEREGEL = {
  punkte: 10,
  hoechstens: 4,
  mittel: 2,
  /** Änderung je Stufe über oder unter dem Mittel */
  jeStufe: 0.07,
};

/* ---------- Staaten ---------- */

export type Kontinent = 'arvenn' | 'dorsk' | 'lumeo' | 'sahmara' | 'ondara';
export const KONTINENTE: Record<Kontinent, { name: string; x: number; y: number }> = {
  arvenn: { name: 'ARVENN', x: 80, y: 1.5 }, dorsk: { name: 'DORSK', x: 150, y: 3 }, lumeo: { name: 'LUMEO', x: 14, y: 73 }, sahmara: { name: 'SAHMARA', x: 88, y: 94 }, ondara: { name: 'ONDARA', x: 157, y: 93 },
};
export const GROESSEN = {
  gross: { name: 'Großmacht', rat: 'Viele Regionen, viel zu entscheiden' },
  mittel: { name: 'Mittelmacht', rat: 'Guter Einstieg' },
  klein: { name: 'Kleinstaat', rat: 'Für Erfahrene: wenig Land, wenig Spielraum' },
} as const;
export type Groesse = keyof typeof GROESSEN;

/** Wie ein Bot abwägt. 1 ist normal, höher heißt: tut er lieber. */
export interface Charakter {
  strasse: number; bahn: number; hafen: number; schule: number; kraftwerk: number;
  /** Monate Unterhalt, die er als Reserve behält */
  reserve: number;
  /** Ab diesem Vielfachen des üblichen Preises kauft er nur noch das Nötigste. */
  schmerz: number;
  /** Gesetze, die zu diesem Staat passen, als Nummer der Stufe */
  gesetze: Partial<Record<Gesetz, number>>;
}

export interface Land {
  name: string;
  kontinent: Kontinent;
  groesse: Groesse;
  farbe: string;
  flagge: Flagge;
  fuehrung: string;
  /** Ein Satz: Wovon er lebt und was er will */
  ziel: string;
  /** Nur Staaten mit offenen Grenzen haben Stärken und Charakter. */
  staerken?: Staerken;
  charakter?: Charakter;
}

const st = (rohstoffe: number, landwirtschaft: number, industrie: number, infrastruktur: number, bildung: number): Staerken => ({ rohstoffe, landwirtschaft, industrie, infrastruktur, bildung });
const fl = (muster: Muster, a: string, b: string, c: string, zeichen: Zeichen = 'keins'): Flagge => ({ muster, farben: [a, b, c], zeichen });
const CREME = '#f4ecd8', TINTE = '#2b2a24';

export const LAENDER = {
  falkenmark: {
    name: 'Falkenmark', kontinent: 'arvenn', groesse: 'mittel', farbe: '#2f6f9f', flagge: fl('quer', '#2f6f9f', CREME, '#2f6f9f', 'falke'), fuehrung: 'Regierungschefin Arnheim',
    ziel: 'Ausgewogen und am Fluss gelegen. Will von allem genug und von niemandem abhängen.', staerken: st(2, 2, 2, 2, 2),
    charakter: { strasse: 1, bahn: 1, hafen: 1, schule: 1, kraftwerk: 1, reserve: 3, schmerz: 1.6, gesetze: { schule: 1, rente: 1 } },
  },
  halvaria: {
    name: 'Halvaria', kontinent: 'arvenn', groesse: 'gross', farbe: '#8c3b34', flagge: fl('schraeg', '#8c3b34', TINTE, '#e6b93a', 'rad'), fuehrung: 'General Brakk',
    ziel: 'Militärstaat mit Hochöfen. Will Vormacht durch Stahl und Schiene.', staerken: st(2, 1, 4, 2, 1),
    charakter: { strasse: 1, bahn: 1.7, hafen: 0.5, schule: 0.6, kraftwerk: 1.5, reserve: 1, schmerz: 2.4, gesetze: { arbeitszeit: 0, wehrdienst: 1, presse: 1 } },
  },
  solvene: {
    name: 'Solvene', kontinent: 'lumeo', groesse: 'gross', farbe: '#d9822b', flagge: fl('viertel', '#1f3a5f', CREME, '#d9822b', 'anker'), fuehrung: 'Präsidentin Moran',
    ziel: 'Handelsrepublik mit Banken und Häfen. Will offene Märkte und verlässliche Partner.', staerken: st(1, 2, 2, 3, 2),
    charakter: { strasse: 1, bahn: 1, hafen: 2.4, schule: 1.2, kraftwerk: 1, reserve: 4, schmerz: 1.4, gesetze: { steuern: 0, schule: 1, presse: 0 } },
  },
  ostrel: {
    name: 'Ostrel', kontinent: 'dorsk', groesse: 'gross', farbe: '#4f7d45', flagge: fl('scheibe', '#4f7d45', '#e6b93a', TINTE, 'stern'), fuehrung: 'Vorsitzender Voss',
    ziel: 'Riesig und dünn besiedelt. Will Einfluss, ohne je offen zu kämpfen.', staerken: st(3, 2, 2, 1, 2),
    charakter: { strasse: 1.4, bahn: 1.4, hafen: 0.6, schule: 1, kraftwerk: 0.9, reserve: 6, schmerz: 1.5, gesetze: { steuern: 2, wehrdienst: 1, hoefe: 1, presse: 1 } },
  },
  merenth: {
    name: 'Merenth', kontinent: 'ondara', groesse: 'gross', farbe: '#2a8a86', flagge: fl('keil', '#2a8a86', CREME, TINTE, 'tropfen'), fuehrung: 'Kanzlerin Iversen',
    ziel: 'Reich durch Öl. Will bei jeder Erfindung die Erste sein.', staerken: st(3, 1, 1, 1, 4),
    charakter: { strasse: 0.9, bahn: 0.9, hafen: 1.2, schule: 2.2, kraftwerk: 1.3, reserve: 2, schmerz: 2, gesetze: { schule: 1, arbeitszeit: 2, auflagen: 1 } },
  },
  tolmark: {
    name: 'Tolmark', kontinent: 'dorsk', groesse: 'mittel', farbe: '#6d5a94', flagge: fl('laengs', '#6d5a94', CREME, '#6d5a94', 'berg'), fuehrung: 'Ministerpräsident Radan',
    ziel: 'Kohle und Erz im Schatten Ostrels. Will auf eigenen Beinen stehen.', staerken: st(4, 1, 2, 2, 1),
    charakter: { strasse: 1.1, bahn: 1.5, hafen: 1.2, schule: 0.8, kraftwerk: 1.6, reserve: 2, schmerz: 1.5, gesetze: { arbeitszeit: 0, hoefe: 1, wehrdienst: 1 } },
  },
  sahrun: {
    name: 'Sahrun', kontinent: 'sahmara', groesse: 'mittel', farbe: '#c79f1f', flagge: fl('rand', '#c79f1f', '#2b2a24', CREME, 'sonne'), fuehrung: 'Regent Azmir',
    ziel: 'Ölreich in der Wüste. Will den Reichtum in Schulen und Fabriken verwandeln, bevor er versiegt.', staerken: st(4, 1, 1, 2, 2),
    charakter: { strasse: 1, bahn: 0.8, hafen: 1.4, schule: 1.8, kraftwerk: 1.1, reserve: 4, schmerz: 2.2, gesetze: { schule: 1, steuern: 0, wehrdienst: 1 } },
  },
  lorin: {
    name: 'Lorin', kontinent: 'arvenn', groesse: 'klein', farbe: '#b5577d', flagge: fl('kreuz', '#b5577d', CREME, '#1f3a5f'), fuehrung: 'Landammann Fessel',
    ziel: 'Zwei Täler ohne Meer, dafür voller Banken und Werkstätten. Will an allen verdienen.', staerken: st(1, 1, 3, 2, 3),
    charakter: { strasse: 1.2, bahn: 1.3, hafen: 0, schule: 1.5, kraftwerk: 1.2, reserve: 5, schmerz: 1.8, gesetze: { steuern: 0, presse: 0, rente: 0 } },
  },
  valdren: { name: 'Valdren', kontinent: 'arvenn', groesse: 'mittel', farbe: '#7d9bb0', flagge: fl('laengs', '#1f3a5f', CREME, '#4f7d45'), fuehrung: 'Kanzler Tessen', ziel: 'Will Versöhnung durch einen gemeinsamen Markt.' },
  hestfjord: { name: 'Hestfjord', kontinent: 'arvenn', groesse: 'klein', farbe: '#8fb3c4', flagge: fl('kreuz', '#1f3a5f', '#8fb3c4', CREME), fuehrung: 'Ministerin Solheim', ziel: 'Will Schutz im Bündnis und Wohlstand zu Hause.' },
  dvorin: { name: 'Dvorin', kontinent: 'dorsk', groesse: 'klein', farbe: '#b9a08c', flagge: fl('schraeg', CREME, '#4f7d45', '#8c3b34'), fuehrung: 'Präsident Malek', ziel: 'Hält den Pass zwischen zwei Mächten und will überleben.' },
  brevnia: { name: 'Brevnia', kontinent: 'dorsk', groesse: 'mittel', farbe: '#d8c06a', flagge: fl('quer', '#e6b93a', '#4f7d45', '#e6b93a', 'aehre'), fuehrung: 'Vorsitzende Hanak', ziel: 'Ernährt halb Dorsk und nutzt Preise als Druckmittel.' },
  merga: { name: 'Merga', kontinent: 'dorsk', groesse: 'klein', farbe: '#a3a08f', flagge: fl('scheibe', '#2b2a24', '#d9822b', CREME), fuehrung: 'Präsidentin Osk', ziel: 'Seltene Erze. Will nicht zur Kolonie eines Käufers werden.' },
  castella: { name: 'Castella Nova', kontinent: 'lumeo', groesse: 'mittel', farbe: '#d99a86', flagge: fl('laengs', '#b8372d', CREME, '#e6b93a'), fuehrung: 'Ministerpräsident Bellori', ziel: 'Film und Musik. Will beliebt sein statt gefürchtet.' },
  portalira: { name: 'Porta Lira', kontinent: 'lumeo', groesse: 'klein', farbe: '#c98f9a', flagge: fl('keil', '#8c3b34', CREME, '#e6b93a', 'turm'), fuehrung: 'Hafenmeisterin Dorata', ziel: 'Nimmt Gebühren von jedem Schiff in der Meerenge.' },
  isolaverde: { name: 'Isola Verde', kontinent: 'lumeo', groesse: 'klein', farbe: '#a9bf84', flagge: fl('scheibe', '#4f7d45', CREME, '#4f7d45', 'baum'), fuehrung: 'Präsident Canto', ziel: 'Will aus der Armut zum Wohlstand.' },
  santirel: { name: 'San Tirel', kontinent: 'lumeo', groesse: 'klein', farbe: '#9c93ab', flagge: fl('viertel', TINTE, CREME, TINTE), fuehrung: 'Fürstin Livia', ziel: 'Verkauft Wissen und fällt nie auf.' },
  keshtamar: { name: 'Kesh-Tamar', kontinent: 'sahmara', groesse: 'mittel', farbe: '#c9976b', flagge: fl('keil', '#8c3b34', '#e6b93a', TINTE), fuehrung: 'Oberst Tahrim', ziel: 'Will verlorene Gebiete zurückholen.' },
  ankaret: { name: 'Ankaret', kontinent: 'sahmara', groesse: 'klein', farbe: '#94b5a5', flagge: fl('quer', '#2a8a86', '#e6b93a', '#2a8a86'), fuehrung: 'Statthalter Senu', ziel: 'Hält die Mündung des großen Stroms.' },
  telun: { name: 'Telun', kontinent: 'sahmara', groesse: 'klein', farbe: '#c4a08f', flagge: fl('schraeg', '#4f7d45', '#e6b93a', '#b8372d'), fuehrung: 'Präsidentin Adaro', ziel: 'Junges Volk. Will Schulen und Industrie.' },
  nahari: { name: 'Nahari', kontinent: 'sahmara', groesse: 'klein', farbe: '#8fb0ae', flagge: fl('scheibe', '#2f6f9f', CREME, '#2f6f9f', 'tropfen'), fuehrung: 'Ältester Buro', ziel: 'Besitzt die Quelle, um die alle Nachbarn streiten.' },
  luvara: { name: 'Luvara', kontinent: 'ondara', groesse: 'mittel', farbe: '#8fbf9f', flagge: fl('quer', '#4f7d45', CREME, '#2f6f9f'), fuehrung: 'Präsident Amaru', ziel: 'Wasserkraft für einen ganzen Kontinent.' },
  kaimori: { name: 'Kaimori', kontinent: 'ondara', groesse: 'klein', farbe: '#c79bb0', flagge: fl('scheibe', CREME, '#1f3a5f', CREME), fuehrung: 'Premier Sato-Lin', ziel: 'Werften und Fleiß. Will ein Exportwunder.' },
  pellan: { name: 'Pellan', kontinent: 'ondara', groesse: 'klein', farbe: '#a8b7c9', flagge: fl('rand', '#2a8a86', CREME, '#2a8a86', 'stern'), fuehrung: 'Rat der Inseln', ziel: 'Entlegene Inseln, die Stützpunkte verpachten.' },
} as const satisfies Record<string, Land>;
export type Landname = keyof typeof LAENDER;
export const landwerte = (n: Landname): Land => LAENDER[n];

/** Staaten mit offenen Grenzen. Falkenmark ist der empfohlene Start. */
export const OFFEN = ['falkenmark', 'tolmark', 'sahrun', 'halvaria', 'solvene', 'ostrel', 'merenth', 'lorin'] as const satisfies readonly Landname[];
export type Offen = (typeof OFFEN)[number];

/* ---------- Regionen ---------- */

export type Landschaft = 'kernland' | 'ebene' | 'wald' | 'berge' | 'kueste' | 'oelfeld' | 'oedland';
export interface RegionWerte { name: string; land: Landname; x: number; y: number; art: Landschaft; kohle: boolean; fluss: boolean }

/** Zusätze: k = Kohle, f = Fluss mit Gefälle. Die erste Region eines Staates ist seine Hauptstadt. */
const r = (land: Landname, ...liste: [string, number, number, Landschaft, string?][]): RegionWerte[] =>
  liste.map(([name, x, y, art, zusatz = '']) => ({ name, land, x, y, art, kohle: zusatz.includes('k'), fluss: zusatz.includes('f') }));

export const REGIONEN: readonly RegionWerte[] = [
  ...r('falkenmark', ['Falkental', 74, 37, 'kernland', 'f'], ['Kornwinkel', 73, 27, 'ebene', 'f'], ['Erzgrund', 83, 25, 'berge', 'k'], ['Eichhöh', 84, 35, 'wald']),
  ...r('halvaria', ['Halvstadt', 97, 26, 'kernland', 'k'], ['Grauwacht', 89, 15, 'berge', 'k'], ['Nordhalv', 99, 14, 'wald'], ['Rotkamm', 107, 20, 'berge', 'k'], ['Dreibrück', 94, 35, 'ebene', 'f'], ['Weidland', 104, 32, 'ebene'], ['Halvstrand', 99, 42, 'kueste'], ['Kupferau', 89, 44, 'wald']),
  ...r('solvene', ['Port Solvene', 34, 48, 'kernland'], ['Seefelden', 24, 44, 'ebene', 'f'], ['Weißkliff', 14, 40, 'kueste'], ['Hochsolven', 27, 34, 'berge', 'kf'], ['Rebenland', 38, 37, 'ebene'], ['Kap Lumen', 17, 51, 'kueste'], ['Olivar', 27, 56, 'ebene'], ['Sandbucht', 18, 62, 'wald']),
  ...r('ostrel', ['Ostrana', 144, 22, 'kernland', 'k'], ['Zimovar', 133, 15, 'wald'], ['Nordtaiga', 144, 11, 'wald'], ['Kaltufer', 155, 14, 'oedland'], ['Fernland', 166, 12, 'oedland', 'k'], ['Granitrücken', 155, 25, 'berge', 'kf'], ['Steppgrund', 166, 23, 'ebene'], ['Weitmark', 176, 18, 'oelfeld']),
  ...r('merenth', ['Merenport', 152, 63, 'kernland'], ['Schwarze Bucht', 142, 67, 'oelfeld'], ['Ölkap', 161, 58, 'oelfeld'], ['Korallenküste', 171, 62, 'kueste'], ['Farnwald', 162, 68, 'wald', 'f'], ['Rotland', 151, 74, 'oedland'], ['Tafelberge', 172, 73, 'berge', 'f'], ['Südmerenth', 162, 79, 'ebene']),
  ...r('tolmark', ['Tolgrad', 124, 35, 'kernland', 'k'], ['Schwarzkuppe', 123, 23, 'berge', 'k'], ['Kolmen', 133, 28, 'berge', 'kf'], ['Südtol', 132, 40, 'ebene']),
  ...r('sahrun', ['Sahrana', 92, 62, 'kernland'], ['Ölsenke', 101, 66, 'oelfeld'], ['Dünenmeer', 94, 73, 'oelfeld'], ['Oasental', 104, 77, 'ebene', 'f']),
  ...r('lorin', ['Lorinsee', 70, 17, 'kernland', 'f'], ['Silberpass', 79, 15, 'berge', 'f']),
  ...r('valdren', ['Valdris', 60, 17, 'kernland'], ['Westkohl', 55, 26, 'berge', 'k'], ['Tannfurt', 64, 27, 'wald', 'f'], ['Moorheide', 58, 36, 'ebene']),
  ...r('hestfjord', ['Hestvik', 64, 7.5, 'kueste', 'f'], ['Nordlund', 75, 6, 'wald']),
  ...r('dvorin', ['Dvorpass', 114, 28, 'berge']),
  ...r('brevnia', ['Brevno', 142, 45, 'ebene'], ['Goldacker', 143, 34, 'ebene'], ['Weitacker', 154, 36, 'ebene'], ['Südbrevn', 152, 46, 'kueste']),
  ...r('merga', ['Mergastein', 165, 34, 'berge']),
  ...r('castella', ['Castella', 40, 59, 'kernland'], ['Valdoro', 31, 67, 'ebene'], ['Cala Nova', 41, 70, 'kueste'], ['Monte Bruno', 23, 72, 'berge']),
  ...r('portalira', ['Porta Lira', 47.5, 45, 'kueste']),
  ...r('isolaverde', ['Isola Verde', 57, 65, 'wald']),
  ...r('santirel', ['San Tirel', 34, 78, 'berge']),
  ...r('keshtamar', ['Keshar', 81, 60, 'kueste'], ['Dattelküste', 72, 65, 'kueste'], ['Tamarhöhe', 83, 70, 'berge'], ['Altkesh', 75, 76, 'oedland']),
  ...r('ankaret', ['Ankaret', 112, 68, 'kueste', 'f']),
  ...r('telun', ['Telunga', 85, 80, 'ebene'], ['Rotebene', 95, 84, 'oedland']),
  ...r('nahari', ['Nahari', 105, 88, 'berge', 'f']),
  ...r('luvara', ['Luvar', 183, 69, 'kernland', 'f'], ['Donnerfälle', 181, 80, 'berge', 'f'], ['Grüntal', 172, 84, 'wald', 'f'], ['Luvarküste', 182, 58, 'kueste']),
  ...r('kaimori', ['Kaimor', 182, 37, 'kueste'], ['Werftinsel', 189, 45, 'kueste']),
  ...r('pellan', ['Pellan', 127, 80, 'kueste'], ['Außenpellan', 134, 89, 'wald']),
];

/** Flüsse für die Karte: von der Quelle bis zur Mündung über Regionen */
export const FLUESSE: readonly (readonly string[])[] = [
  ['Silberpass', 'Lorinsee', 'Kornwinkel', 'Falkental'], ['Halvstadt', 'Dreibrück', 'Halvstrand'], ['Hochsolven', 'Seefelden', 'Weißkliff'],
  ['Granitrücken', 'Goldacker', 'Brevno'], ['Kolmen', 'Tolgrad'], ['Nahari', 'Oasental', 'Ankaret'], ['Tafelberge', 'Farnwald', 'Merenport'], ['Donnerfälle', 'Luvar'],
];

/** Maße der Weltkarte. Koordinaten der Regionen laufen von 0 bis `breite` und `hoehe`. */
export const WELTFORM = {
  breite: 200, hoehe: 97,
  /** Rasterzellen je Einheit */
  feinheit: 2,
  /** Radius einer Region und wie stark Küsten und Grenzen ausfransen */
  radius: 6.5, unruhe: 3.4, korn: 7,
  /** So viele gemeinsame Zellkanten machen zwei Regionen zu Nachbarn. */
  nachbarAb: 5,
  kuesteAb: 6,
};
