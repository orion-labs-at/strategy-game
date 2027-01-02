import { EUROPA } from './europa';
import type { Gesetz, Staatsform } from './politik';
/**
 * Europa im Jahr 1950: echte Länder und Grenzen, erfundene Politiker, siehe docs/WELT.md.
 * Acht Staaten handeln schon mit, die übrigen halten ihre Grenzen bis Etappe 5 geschlossen.
 */

/* ---------- Flaggen ---------- */

export const MUSTER = { quer: 'Querstreifen', laengs: 'Längsstreifen', zwei: 'Zweifarbig', keil: 'Keil', kreuz: 'Kreuz', doppelkreuz: 'Doppelkreuz', schraeg: 'Schrägband', viertel: 'Viertel', scheibe: 'Scheibe', rand: 'Rahmen' } as const;
export const ZEICHEN = { keins: 'ohne', stern: 'Stern', falke: 'Falke', rad: 'Zahnrad', aehre: 'Ähre', anker: 'Anker', turm: 'Turm', berg: 'Berg', sonne: 'Sonne', baum: 'Baum', tropfen: 'Tropfen', kreuz: 'Kreuz' } as const;
export const FLAGGENFARBEN = ['#2f6f9f', '#1f3a5f', '#8c3b34', '#b8372d', '#d9822b', '#e6b93a', '#4f7d45', '#2a8a86', '#6d5a94', '#b5577d', '#2b2a24', '#f4ecd8'] as const;
export type Muster = keyof typeof MUSTER;
export type Zeichen = keyof typeof ZEICHEN;
/** `ton` legt die Farbe des Zeichens fest. Ohne ihn hebt es sich von selbst ab. */
export interface Flagge { muster: Muster; farben: [string, string, string]; zeichen: Zeichen; ton?: string }

/* ---------- Stärken ---------- */

/** Stufe 2 ist der Durchschnitt. Armee und Geheimdienst kommen dazu, sobald es sie gibt. */
export const STAERKEN = {
  rohstoffe: { name: 'Rohstoffe', text: 'Holz, Stein, Kohle, Erz und Öl' },
  landwirtschaft: { name: 'Landwirtschaft', text: 'Getreide, Mehl, Vieh und Nahrung' },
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

/** Beschriftung der Meere auf der Karte */
export const MEERE = [
  { name: 'ATLANTIK', x: 14, y: 88 }, { name: 'NORDSEE', x: 59, y: 66 }, { name: 'NORDMEER', x: 62, y: 26 }, { name: 'OSTSEE', x: 99, y: 70 },
  { name: 'MITTELMEER', x: 96, y: 154 }, { name: 'SCHWARZES MEER', x: 143, y: 119 },
];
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
  /** Wo es liegt, für die Staatswahl */
  lage: string;
  groesse: Groesse;
  farbe: string;
  flagge: Flagge;
  fuehrung: string;
  /** Ein Satz: Wovon er lebt und was er will */
  ziel: string;
  /** Wie das Land 1950 regiert wird, wenn ein Bot es führt */
  form?: Staatsform;
  /** Nur Staaten mit offenen Grenzen haben Stärken und Charakter. */
  staerken?: Staerken;
  charakter?: Charakter;
}

const st = (rohstoffe: number, landwirtschaft: number, industrie: number, infrastruktur: number, bildung: number): Staerken => ({ rohstoffe, landwirtschaft, industrie, infrastruktur, bildung });
const fl = (muster: Muster, a: string, b: string, c: string, zeichen: Zeichen = 'keins', ton?: string): Flagge => ({ muster, farben: [a, b, c], zeichen, ...(ton ? { ton } : {}) });
const WEISS = '#f4ecd8', SCHWARZ = '#2b2a24', ROT = '#b8372d', GOLD = '#e6b93a', BLAU = '#1f3a5f', GRUEN = '#4f7d45', HIMMEL = '#2f6f9f', ORANGE = '#d9822b';
/** Land mit geschlossenen Grenzen */
const zu = (name: string, lage: string, farbe: string, flagge: Flagge, hauptstadt: string, ziel: string): Land => ({ name, lage, groesse: 'klein', farbe, flagge, fuehrung: `Regierung in ${hauptstadt}`, ziel });

export const LAENDER = {
  westdeutschland: {
    name: 'Westdeutschland', lage: 'Mitteleuropa', groesse: 'mittel', farbe: '#4f7d45', flagge: fl('quer', SCHWARZ, ROT, GOLD), fuehrung: 'Kanzler Falk Reinholt', form: 'demokratie',
    ziel: 'Trümmer, Flüchtlinge und die Kohle der Ruhr. Will wieder auf die Beine und in den Kreis der Nachbarn zurück.', staerken: st(2, 1, 3, 2, 2),
    charakter: { strasse: 1.1, bahn: 1.3, hafen: 1, schule: 1.1, kraftwerk: 1.3, reserve: 3, schmerz: 1.8, gesetze: { wohnungsbau: 1, mitbestimmung: 1, rente: 1 } },
  },
  frankreich: {
    name: 'Frankreich', lage: 'Westeuropa', groesse: 'gross', farbe: '#2f6f9f', flagge: fl('laengs', BLAU, WEISS, ROT), fuehrung: 'Ministerpräsident Lucien Varenne', form: 'demokratie',
    ziel: 'Fruchtbares Land mit wechselnden Regierungen. Will unabhängig bleiben und den Ton in Europa angeben.', staerken: st(2, 3, 2, 1, 2),
    charakter: { strasse: 1, bahn: 1.2, hafen: 1, schule: 1.2, kraftwerk: 1.1, reserve: 2, schmerz: 1.6, gesetze: { schule: 1, hoefe: 1, arbeitszeit: 2 } },
  },
  grossbritannien: {
    name: 'Großbritannien', lage: 'Westeuropa', groesse: 'gross', farbe: '#b5577d', flagge: fl('doppelkreuz', BLAU, WEISS, ROT), fuehrung: 'Premierministerin Eleanor Ashcombe', form: 'demokratie',
    ziel: 'Kohle, Werften und leere Kassen. Will Handelsmacht bleiben, obwohl das Weltreich zerfällt.', staerken: st(1, 1, 3, 3, 2),
    charakter: { strasse: 1, bahn: 1, hafen: 2.2, schule: 1.1, kraftwerk: 1.2, reserve: 3, schmerz: 2, gesetze: { rente: 1, wohnungsbau: 2, presse: 0 } },
  },
  sowjetunion: {
    name: 'Sowjetunion', lage: 'Osteuropa', groesse: 'gross', farbe: '#a8382e', flagge: fl('rand', ROT, ROT, GOLD, 'stern'), fuehrung: 'Vorsitzender Granin', form: 'diktatur',
    ziel: 'Riesig, rohstoffreich und vom Krieg verwüstet. Will Schwerindustrie um jeden Preis und Einfluss bis zur Elbe.', staerken: st(4, 2, 2, 1, 1),
    charakter: { strasse: 0.9, bahn: 1.7, hafen: 0.5, schule: 1.1, kraftwerk: 1.5, reserve: 2, schmerz: 1.5, gesetze: { arbeitszeit: 0, presse: 1, schule: 1 } },
  },
  polen: {
    name: 'Polen', lage: 'Osteuropa', groesse: 'mittel', farbe: '#2a8a86', flagge: fl('zwei', WEISS, ROT, ROT), fuehrung: 'Ministerpräsidentin Brzoza', form: 'diktatur',
    ziel: 'Neue Grenzen, zerstörte Hauptstadt, schlesische Kohle. Will aufbauen, ohne dass andere das Tempo vorgeben.', staerken: st(3, 3, 2, 1, 1),
    charakter: { strasse: 1.1, bahn: 1.4, hafen: 1.1, schule: 1, kraftwerk: 1.4, reserve: 2, schmerz: 1.6, gesetze: { hoefe: 1, wohnungsbau: 2, presse: 1 } },
  },
  jugoslawien: {
    name: 'Jugoslawien', lage: 'Südosteuropa', groesse: 'mittel', farbe: '#6d5a94', flagge: fl('quer', BLAU, WEISS, ROT, 'stern', ROT), fuehrung: 'Präsident Vukelja', form: 'diktatur',
    ziel: 'Sechs Völker zwischen zwei Blöcken. Will keinem gehören und mit beiden handeln.', staerken: st(3, 2, 1, 2, 2),
    charakter: { strasse: 1.3, bahn: 1, hafen: 1.3, schule: 1.2, kraftwerk: 1.2, reserve: 3, schmerz: 1.7, gesetze: { schule: 1, mitbestimmung: 2, hoefe: 1 } },
  },
  oesterreich: {
    name: 'Österreich', lage: 'Mitteleuropa', groesse: 'klein', farbe: '#d9822b', flagge: fl('quer', ROT, WEISS, ROT), fuehrung: 'Bundeskanzler Hollrieder', form: 'demokratie',
    ziel: 'Von vier Mächten besetzt, dafür Erz, Öl und Wasserkraft. Will frei und neutral werden.', staerken: st(2, 1, 2, 2, 3),
    charakter: { strasse: 1.2, bahn: 1.3, hafen: 0, schule: 1.5, kraftwerk: 1.4, reserve: 4, schmerz: 1.8, gesetze: { schule: 1, rente: 1, presse: 0 } },
  },
  schweden: {
    name: 'Schweden', lage: 'Nordeuropa', groesse: 'mittel', farbe: '#c79f1f', flagge: fl('kreuz', HIMMEL, GOLD, GOLD), fuehrung: 'Ministerpräsidentin Ekdahl', form: 'demokratie',
    ziel: 'Vom Krieg verschont, voller Holz und Erz. Will Wohlstand für alle und sich aus jedem Streit heraushalten.', staerken: st(3, 1, 2, 2, 2),
    charakter: { strasse: 1, bahn: 1.1, hafen: 1.5, schule: 1.6, kraftwerk: 1.3, reserve: 4, schmerz: 1.7, gesetze: { rente: 1, schule: 1, arbeitszeit: 2, auflagen: 1 } },
  },
  norwegen: zu('Norwegen', 'Nordeuropa', '#8fb3c4', fl('kreuz', ROT, WEISS, BLAU), 'Oslo', 'Schiffe, Fisch und Wasserkraft.'),
  finnland: zu('Finnland', 'Nordeuropa', '#a9bf84', fl('kreuz', WEISS, HIMMEL, HIMMEL), 'Helsinki', 'Hält vorsichtig Abstand zum großen Nachbarn.'),
  daenemark: zu('Dänemark', 'Nordeuropa', '#c98f9a', fl('kreuz', ROT, WEISS, WEISS), 'Kopenhagen', 'Bauernland am Tor zur Ostsee.'),
  island: zu('Island', 'Nordeuropa', '#a8b7c9', fl('kreuz', HIMMEL, WEISS, ROT), 'Reykjavík', 'Junge Republik mitten im Atlantik.'),
  irland: zu('Irland', 'Westeuropa', '#94b5a5', fl('laengs', GRUEN, WEISS, ORANGE), 'Dublin', 'Hat gerade das Commonwealth verlassen.'),
  niederlande: zu('Niederlande', 'Westeuropa', '#d99a86', fl('quer', ROT, WEISS, HIMMEL), 'Den Haag', 'Baut Rotterdam neu auf.'),
  belgien: zu('Belgien', 'Westeuropa', '#d8c06a', fl('laengs', SCHWARZ, GOLD, ROT), 'Brüssel', 'Streitet über seinen König.'),
  luxemburg: zu('Luxemburg', 'Westeuropa', '#9c93ab', fl('quer', ROT, WEISS, '#5f9fc4'), 'Luxemburg', 'Kleines Land mit großen Hütten.'),
  schweiz: zu('Schweiz', 'Mitteleuropa', '#c4a08f', fl('rand', ROT, ROT, WEISS, 'kreuz'), 'Bern', 'Neutral, unversehrt und voller Banken.'),
  ddr: zu('DDR', 'Mitteleuropa', '#b9a08c', fl('quer', SCHWARZ, ROT, GOLD), 'Ost-Berlin', 'Der andere deutsche Staat, gegründet 1949.'),
  tschechoslowakei: zu('Tschechoslowakei', 'Mitteleuropa', '#8fb0ae', fl('keil', WEISS, ROT, HIMMEL), 'Prag', 'Alte Industrie unter neuer Führung.'),
  ungarn: zu('Ungarn', 'Mitteleuropa', '#c9976b', fl('quer', ROT, WEISS, GRUEN), 'Budapest', 'Soll über Nacht zum Land der Hochöfen werden.'),
  rumaenien: zu('Rumänien', 'Südosteuropa', '#b3b27a', fl('laengs', HIMMEL, GOLD, ROT), 'Bukarest', 'Liefert Öl nach Osten.'),
  bulgarien: zu('Bulgarien', 'Südosteuropa', '#a3a08f', fl('quer', WEISS, GRUEN, ROT), 'Sofia', 'Tabak, Rosen und eine lange Küste.'),
  albanien: zu('Albanien', 'Südosteuropa', '#c79bb0', fl('rand', ROT, ROT, SCHWARZ, 'falke'), 'Tirana', 'Klein, bergig und misstrauisch.'),
  griechenland: zu('Griechenland', 'Südosteuropa', '#7d9bb0', fl('kreuz', HIMMEL, WEISS, WEISS), 'Athen', 'Erholt sich vom Bürgerkrieg.'),
  italien: zu('Italien', 'Südeuropa', '#8fbf9f', fl('laengs', GRUEN, WEISS, ROT), 'Rom', 'Reicher Norden, armer Süden.'),
  spanien: zu('Spanien', 'Südeuropa', '#d6b98a', fl('quer', ROT, GOLD, ROT), 'Madrid', 'Von den Nachbarn gemieden.'),
  portugal: zu('Portugal', 'Südeuropa', '#a9c0a0', fl('laengs', GRUEN, ROT, ROT), 'Lissabon', 'Hält an seinen Kolonien fest.'),
  tuerkei: zu('Türkei', 'Kleinasien', '#c2a58a', fl('rand', ROT, ROT, WEISS, 'stern'), 'Ankara', 'Wacht über Bosporus und Dardanellen.'),
  zypern: zu('Zypern', 'Mittelmeer', '#bfa9b5', fl('doppelkreuz', BLAU, WEISS, ROT), 'Nikosia', 'Britische Kronkolonie.'),
  marokko: zu('Marokko', 'Nordafrika', '#cdb38b', fl('rand', ROT, ROT, GRUEN, 'stern'), 'Rabat', 'Unter französischem und spanischem Protektorat.'),
  algerien: zu('Algerien', 'Nordafrika', '#c8b9a0', fl('laengs', BLAU, WEISS, ROT), 'Algier', 'Unter französischer Herrschaft.'),
  tunesien: zu('Tunesien', 'Nordafrika', '#d2a98f', fl('scheibe', ROT, WEISS, ROT, 'stern'), 'Tunis', 'Französisches Protektorat mit wachsender Freiheitsbewegung.'),
  syrien: zu('Syrien', 'Naher Osten', '#bdb48c', fl('quer', GRUEN, WEISS, SCHWARZ, 'stern', ROT), 'Damaskus', 'Junger Staat mit häufigen Umstürzen.'),
  irak: zu('Irak', 'Naher Osten', '#c7ab93', fl('quer', SCHWARZ, WEISS, GRUEN), 'Bagdad', 'Königreich mit gewaltigen Ölfeldern.'),
  iran: zu('Iran', 'Naher Osten', '#a9b59a', fl('quer', GRUEN, WEISS, ROT), 'Teheran', 'Streitet darüber, wem sein Öl gehört.'),
  libanon: zu('Libanon', 'Naher Osten', '#b59fae', fl('quer', ROT, WEISS, ROT, 'baum', GRUEN), 'Beirut', 'Bankplatz am Mittelmeer.'),
} as const satisfies Record<string, Land>;
export type Landname = keyof typeof LAENDER;
export const landwerte = (n: Landname): Land => LAENDER[n];

/** Staaten mit offenen Grenzen. Westdeutschland ist der empfohlene Start. */
export const OFFEN = ['westdeutschland', 'polen', 'schweden', 'frankreich', 'grossbritannien', 'sowjetunion', 'jugoslawien', 'oesterreich'] as const satisfies readonly Landname[];
export type Offen = (typeof OFFEN)[number];

/* ---------- Regionen ---------- */

export type Landschaft = 'kernland' | 'ebene' | 'wald' | 'berge' | 'kueste' | 'oelfeld' | 'oedland';
export type Ort = keyof typeof EUROPA.orte;
export interface RegionWerte { name: Ort; land: Landname; x: number; y: number; art: Landschaft; kohle: boolean; fluss: boolean }

/** Zusätze: k = Kohle, f = Fluss mit Gefälle. Die erste Region eines Staates ist seine Hauptstadt. Lage und Umriss stehen in europa.ts. */
const r = (land: Landname, ...liste: [Ort, Landschaft, string?][]): RegionWerte[] =>
  liste.map(([name, art, zusatz = '']) => ({ name, land, x: EUROPA.orte[name][0], y: EUROPA.orte[name][1], art, kohle: zusatz.includes('k'), fluss: zusatz.includes('f') }));

export const REGIONEN: readonly RegionWerte[] = [
  ...r('westdeutschland', ['Rheinland', 'kernland', 'k'], ['Ruhrgebiet', 'berge', 'k'], ['Norddeutschland', 'kueste'], ['Hessen', 'wald'], ['Schwaben', 'ebene'], ['Bayern', 'ebene', 'f']),
  ...r('frankreich', ['Pariser Becken', 'kernland'], ['Nordfrankreich', 'berge', 'k'], ['Bretagne', 'kueste'], ['Lothringen', 'berge', 'k'], ['Burgund', 'ebene'], ['Rhône-Alpen', 'wald', 'f'], ['Aquitanien', 'ebene', 'f'], ['Provence', 'kueste']),
  ...r('grossbritannien', ['London', 'kernland', 'k'], ['Midlands', 'berge', 'k'], ['Ostengland', 'ebene'], ['Nordengland', 'kueste', 'k'], ['Wales', 'berge', 'k'], ['Südwestengland', 'kueste'], ['Schottland', 'wald', 'kf'], ['Nordirland', 'ebene']),
  ...r('sowjetunion', ['Moskau', 'kernland', 'k'], ['Leningrad', 'kueste', 'f'], ['Nordrussland', 'wald', 'k'], ['Baltikum', 'kueste'], ['Weißrussland', 'wald'], ['Ukraine', 'ebene', 'f'], ['Donbass', 'berge', 'k'], ['Schwarzmeerküste', 'kueste'], ['Wolga', 'oelfeld', 'f'], ['Kaukasus', 'oelfeld', 'f'], ['Ural', 'berge', 'k'], ['Kasachstan', 'oedland', 'k']),
  ...r('polen', ['Warschau', 'kernland'], ['Schlesien', 'berge', 'k'], ['Großpolen', 'ebene'], ['Pommern', 'kueste'], ['Masuren', 'wald'], ['Kleinpolen', 'ebene', 'f']),
  ...r('jugoslawien', ['Serbien', 'kernland', 'k'], ['Wojwodina', 'ebene'], ['Kroatien', 'kueste'], ['Slowenien', 'berge', 'f'], ['Bosnien', 'berge', 'kf'], ['Mazedonien', 'wald']),
  ...r('oesterreich', ['Wien', 'kernland', 'f'], ['Oberösterreich', 'ebene', 'f'], ['Steiermark', 'berge', 'k'], ['Tirol', 'wald', 'f']),
  ...r('schweden', ['Mälaren', 'kernland'], ['Westküste', 'kueste'], ['Småland', 'ebene'], ['Bergslagen', 'berge', 'f'], ['Norrland', 'wald', 'f'], ['Lappland', 'berge', 'f']),
  ...r('norwegen', ['Norwegen', 'kueste', 'f']), ...r('finnland', ['Finnland', 'wald', 'f']), ...r('daenemark', ['Dänemark', 'kueste']), ...r('island', ['Island', 'kueste', 'f']), ...r('irland', ['Irland', 'ebene']),
  ...r('niederlande', ['Niederlande', 'kueste']), ...r('belgien', ['Belgien', 'berge', 'k']), ...r('luxemburg', ['Luxemburg', 'berge']), ...r('schweiz', ['Schweiz', 'berge', 'f']),
  ...r('ddr', ['DDR', 'ebene', 'k']), ...r('tschechoslowakei', ['Tschechoslowakei', 'berge', 'k']), ...r('ungarn', ['Ungarn', 'ebene']), ...r('rumaenien', ['Rumänien', 'oelfeld']), ...r('bulgarien', ['Bulgarien', 'ebene']),
  ...r('albanien', ['Albanien', 'berge']), ...r('griechenland', ['Griechenland', 'kueste']), ...r('italien', ['Italien', 'kueste', 'f']), ...r('spanien', ['Spanien', 'berge', 'k']), ...r('portugal', ['Portugal', 'kueste']),
  ...r('tuerkei', ['Türkei', 'berge', 'k']), ...r('zypern', ['Zypern', 'kueste']), ...r('marokko', ['Marokko', 'berge']), ...r('algerien', ['Algerien', 'kueste']), ...r('tunesien', ['Tunesien', 'kueste']),
  ...r('syrien', ['Syrien', 'oedland']), ...r('irak', ['Irak', 'oelfeld']), ...r('iran', ['Iran', 'oelfeld']), ...r('libanon', ['Libanon', 'kueste']),
];

/** So viele gemeinsame Zellkanten machen zwei Regionen zu Nachbarn, so viele Kanten am Meer machen eine Region zur Küste. */
export const WELTREGEL = { nachbarAb: 8, kuesteAb: 14 };
