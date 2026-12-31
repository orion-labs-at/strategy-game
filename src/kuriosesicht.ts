/**
 * Teil der Schnittstelle: Easter Eggs, Fundstücke, Spuren und Umzüge der Vereine. Sagt, was gerade gilt und wo. Hier wird nur gelesen, nichts davon ändert je den Spielstand.
 * Was schon gefunden ist und wie oft geklickt wurde, weiß nur die Oberfläche.
 */
import {
  aerger, darfScherzen, feldAuf, gebaeudeVon, gegenlauf, haltungen, hatVerein, lage, landBaut, monat, noetig, spalte, STAEDTE, streikbezirk, umfeld, umkreis, vereinsort, vorbei, zeile, type Gebaeude, type Partie, type Staat,
} from './logik';
import { satire } from './satiresicht';
import { ereigniswerte } from './werte/ereignisse';
import { ganzerText, KURIOSLISTE, KURIOSREGEL, kurioswerte, type Kuriosort, type Kuriosum, type Kurioswerte } from './werte/kuriositaeten';
import { GELAENDE, KARTENBREITE } from './werte/karte';
import { SCHERZ, type Vereinsart } from './werte/scherz';
import { SPIELER } from './werte/staaten';

/** Ein Text, der jetzt zu finden ist */
export interface Kuriositaet {
  name: Kuriosum;
  /** Nummer des Textes in den Werten */
  nr: number;
  wo: Kuriosort;
  /** Bei einer Klickfolge alle Texte am Stück */
  text: string;
  /** Feld, auf dem etwas zu sehen ist, sonst -1. Steht dort ein Haus, gehört das Bild rund um dieses Haus. */
  feld: number;
  /** Häuser, die beim Anklicken antworten. Leer, wenn das Feld oder ein Blatt antwortet */
  haeuser: readonly number[];
  /** Gehört zum Schalter „Satire“ */
  satire?: true;
  /** Steht da und schweigt, weil gerade niemandem zum Lachen ist */
  stumm?: true;
}

/** Ein Verein hat seinen großen Tag und zieht durch seine Stadt. Reine Verzierung */
export interface Umzug { verein: Vereinsart; form: 'kreis' | 'schlange' | 'stand'; /** Ein Feld, bei der Schlange drei oder fünf nebeneinander, wenn Platz ist, von links nach rechts */ felder: readonly number[] }

/** Nächstes Feld ohne Haus, Weg, Straße und Vorkommen, bei Gleichstand das mit der kleineren Nummer, oder -1 */
export function freiesFeld(p: Partie, x: number, y: number, gelaende: readonly number[] | undefined, weit: number, belegt: ReadonlySet<number> = new Set(), auch: (feld: number) => boolean = () => true): number {
  let feld = -1, nah = Infinity;
  umkreis(feldAuf(x, y), weit, (f, d) => {
    if (d < nah && d <= weit && !p.bebaut[f] && !p.weg[f] && !p.rohstoff[f] && !landBaut(p, f) && !belegt.has(f) && (!gelaende || gelaende.includes(p.gelaende[f])) && auch(f)) { feld = f; nah = d; }
  });
  return feld;
}

const eigene = (p: Partie): Gebaeude[] => gebaeudeVon(p, SPIELER).filter(g => !g.bau).sort((a, b) => a.nr - b.nr);
/** Wohnhäuser, in denen nichts fehlt, das älteste zuerst */
const versorgt = (p: Partie, stufe?: number): number[] => { const u = umfeld(p, SPIELER); return eigene(p).filter(g => g.typ === 'wohnhaus' && (!stufe || (g.stufe ?? 1) === stufe) && lage(p, g, u).art === 'gut').map(g => g.nr); };

/** Welche Häuser beim Anklicken antworten */
const HAEUSER: Partial<Record<Kuriosum, (p: Partie) => number[]>> = {
  hymne: p => [p.staaten[SPIELER].sitz],
  bahn: p => [p.bebaut[STAEDTE.find(s => s.name === 'Nürnberg')!.feld]],
  fenster: p => versorgt(p),
  grossmutter: p => eigene(p).filter(g => g.typ === 'wohnhaus' && (g.stufe ?? 1) > 1).length >= KURIOSREGEL.bessereHaeuser ? versorgt(p, 1).slice(0, 1) : [],
};

/** Reicht es, aber nur gerade so? */
export const knapp = (ja: number, brauche: number): boolean => ja >= brauche && ja <= brauche + KURIOSREGEL.knapp;
/** Blätter, auf denen es nicht nur auf den Monat ankommt */
const BLATT: Partial<Record<Kuriosum, (p: Partie) => boolean>> = {
  stimme: p => { const s = p.staaten[SPIELER], a = s.politik.antrag; return !!a && knapp(haltungen(p, s, a.gesetz, a.stufe).reduce((n, x) => n + x.ja, 0), noetig(a.gesetz)); },
};

/** Die Kamera schaut nach Norden und dabei ein wenig von rechts. Ein Haus gleich südlich oder südöstlich davon verdeckt vieles, vor einem Tal auch ein Berg bis drei Felder weit. */
const zuSehen = (p: Partie, f: number): boolean => p.bebaut[f + KARTENBREITE] === 0 && !p.bebaut[f + KARTENBREITE + 1]
  && (p.gelaende[f] === GELAENDE.gebirge ? [KARTENBREITE] : [1, 2, 3].flatMap(n => [n * KARTENBREITE, n * KARTENBREITE + 1])).every(d => p.gelaende[f + d] !== GELAENDE.gebirge);
/** Am Ufer fällt der Boden ab. Dort stünde alles schief. */
const trocken = (p: Partie, f: number): boolean => [1, -1, KARTENBREITE, -KARTENBREITE].every(d => p.gelaende[f + d] !== GELAENDE.fluss && p.gelaende[f + d] !== GELAENDE.wasser);

function platz(p: Partie, { bei, gelaende, weit }: NonNullable<Kurioswerte['ort']>, belegt: ReadonlySet<number>): number {
  const g = typeof bei === 'string' ? eigene(p).find(x => x.typ === bei) : null, [x, y] = typeof bei !== 'string' ? bei : g ? [spalte(g.feld), zeile(g.feld)] : [-1, -1];
  if (x < 0) return -1;
  // Erst der schönste Platz, sonst einer mit freier Sicht, sonst irgendeiner
  for (const auch of [(f: number) => zuSehen(p, f) && trocken(p, f), (f: number) => zuSehen(p, f), () => true]) { const f = freiesFeld(p, x, y, gelaende, weit, belegt, auch); if (f >= 0) return f; }
  return -1;
}

/* ---------- Fundstücke, Spuren und Umzüge ---------- */

/** Eigenes Land und nicht gleich neben einem Rathaus. Dort stehen Demonstranten, der Riesenzwerg und die Eisenbahn. */
const abseits = (p: Partie, f: number): boolean => p.besitz[f] === SPIELER && !STAEDTE.some(s => Math.max(Math.abs(spalte(s.feld) - spalte(f)), Math.abs(zeile(s.feld) - zeile(f))) <= 1);

/** Wie viele Felder weiter es sein darf, damit kein Haus und kein Berg davorsteht oder damit der Boden eben ist. Am Ufer und am Hang steht alles schief. */
const UMWEG = { verdeckt: 5, /** Je Nachbarfeld aus Berg, Wasser oder Strand: daneben und über Eck */ daneben: 1.5, eck: 0.5 };
const EBEN: readonly number[] = [GELAENDE.gras, GELAENDE.wald];

/** Platz für Spur, Fundstück, Umzug oder Kundgebung: nah an der Stadt, gut zu sehen und auf ebenem Boden. `nur` siebt noch einmal aus. -1, wenn es keinen gibt */
export function satireplatz(p: Partie, [x, y]: readonly [number, number], gelaende: number, weit: number, belegt: ReadonlySet<number>, nur: (feld: number) => boolean = () => true): number {
  let feld = -1, wert = Infinity;
  umkreis(feldAuf(x, y), weit, (f, d) => {
    if (d >= wert || d > weit || p.gelaende[f] !== gelaende || p.bebaut[f] || p.weg[f] || p.rohstoff[f] || landBaut(p, f) || belegt.has(f) || !abseits(p, f) || !nur(f)) return;
    let w = d + (zuSehen(p, f) ? 0 : UMWEG.verdeckt);
    for (const b of [-1, 0, 1]) for (const a of [-1, 0, 1]) if (!EBEN.includes(p.gelaende[f + b * KARTENBREITE + a])) w += a && b ? UMWEG.eck : UMWEG.daneben;
    if (w < wert) { wert = w; feld = f; }
  });
  return feld;
}

/** Die Kuh hat nur einen Termin, solange sich die Bauern ärgern. Das kann mitten im Monat kippen, etwa mit einer Antwort auf einen Brief. */
const kuhWartet = (p: Partie, s: Staat): boolean => darfScherzen(p, s) && aerger(s.politik.stimmung.bauern) >= SCHERZ.lage;
/** Fundstücke, bei denen es nicht nur auf den Monat ankommt */
const WANN: Partial<Record<Kuriosum, (p: Partie, s: Staat) => boolean>> = {
  denkmal: (_, s) => !!s.politik.letzteWahl?.gewonnen,
  // Wer schon ein Denkmal hat, braucht keinen zweiten Sockel. Im freien Spiel wird nicht mehr gewählt.
  sockel: (p, s) => { const bis = s.politik.wahl - monat(p); return !p.frei && !s.politik.letzteWahl?.gewonnen && bis > 0 && bis <= KURIOSREGEL.sockel; },
  kuhtermin: kuhWartet,
  wegweiser: (_, s) => hatVerein(s, 'kreisdenker'),
  waschmaschine: (_, s) => vorbei(s, 'tueftler'),
  raststaette: (_, s) => vorbei(s, 'autobahn'),
};
/** Eine Spur steht, sobald die Akte ihres Vereins beantwortet ist oder die Bedenkzeit um ist. Ein Bündnis hinterlässt keine. */
const hatSpur = (s: Staat, verein: Vereinsart): boolean => !!s.vereine?.some(v => v.art === verein && v.ende === 'gross' && v.wahl !== undefined);

/** An der Litfaßsäule hängt die jüngste Anzeige. Sonst gilt der Text aus den Werten. */
function saeulentext(p: Partie): string | null {
  const [nr] = Object.keys(satire(p).anzeigen).map(Number).sort((a, b) => b - a), a = nr === undefined ? null : satire(p).anzeigen[nr];
  return a && `${a.kopf}: ${a.text}`;
}

/** Alles aus der Satire, was gerade auf der Karte steht: erst die Spuren, dann höchstens fünf Fundstücke */
function vonDerSatire(p: Partie, belegt: Set<number>, lustig: boolean): Kuriositaet[] {
  const s = p.staaten[SPIELER], m = monat(p), da: Kuriositaet[] = [];
  let frei = KURIOSREGEL.fundstuecke;
  for (const name of KURIOSLISTE) {
    const { art, verein, ort, texte: [z] } = kurioswerte(name);
    if (art !== 'satire' || m < (z.von ?? 0) || !(verein ? hatSpur(s, verein) : frei > 0 && (WANN[name]?.(p, s) ?? true))) continue;
    const feld = satireplatz(p, ort!.bei as [number, number], ort!.gelaende![0], ort!.weit, belegt);
    if (feld < 0) continue;
    belegt.add(feld);
    if (!verein) frei--;
    da.push({ name, nr: 0, wo: 'karte', text: name === 'litfass' && saeulentext(p) || ganzerText(z), feld, haeuser: [], satire: true, ...!lustig && { stumm: true as const } });
  }
  return da;
}

const FORM: Partial<Record<Vereinsart, Umzug['form']>> = { kreisdenker: 'kreis', autoclub: 'schlange' };
/** So weit vor der Stadt findet ein Umzug oder eine Kundgebung höchstens statt. */
export const VOR_DER_STADT = 6;

/** Wer gerade durch die Straßen zieht: nur solange die Akte zu seinem großen Tag offen ist, nie in der Not und nie, während irgendwo gestreikt wird */
export function umzug(p: Partie): Umzug | null {
  const s = p.staaten[SPIELER], [verein, zweiter] = s.ereignis ? ereigniswerte(s.ereignis.art).verein ?? [] : [];
  if (p.umfang !== 'land' || !verein || zweiter || !darfScherzen(p, s) || streikbezirk(p, s) >= 0) return null;
  const { feld } = vereinsort(p, verein), form = FORM[verein] ?? 'stand', belegt = new Set(geltende(p).filter(k => k.feld >= 0).map(k => k.feld));
  const frei = (f: number): boolean => abseits(p, f) && p.gelaende[f] === GELAENDE.gras && !p.bebaut[f] && !p.weg[f] && !p.rohstoff[f] && !landBaut(p, f) && !belegt.has(f);
  for (const seite of form === 'schlange' ? [2, 1, 0] : [0]) {
    const daneben = Array.from({ length: 2 * seite + 1 }, (_, i) => i - seite), mitte = satireplatz(p, [spalte(feld), zeile(feld)], GELAENDE.gras, VOR_DER_STADT, belegt, f => daneben.every(d => frei(f + d)));
    if (mitte >= 0) return { verein, form, felder: daneben.map(d => mitte + d) };
  }
  return null;
}

/** Ändert sich, sobald sich ohne neuen Monat und ohne neues Haus etwas an Fundstücken, Spuren, Umzug oder Kundgebung ändern kann. Billig genug für jede Anzeige. */
export function kuriosstand(p: Partie): string {
  const s = p.staaten[SPIELER];
  return `${s.ereignis?.art ?? ''}/${s.vereine?.map(v => `${v.art}${v.wahl ?? ''}`).join() ?? ''}/${+darfScherzen(p, s)}${+(streikbezirk(p, s) >= 0)}${+kuhWartet(p, s)}${+!!p.frei}/${s.politik.letzteWahl?.monat ?? ''}/${gegenlauf(s)?.reise.map(r => +!!(r.leer || r.beantwortet)).join('') ?? ''}`;
}

/** Alles, was in diesem Augenblick zu finden ist, in der Reihenfolge der Werte. Leer im Testlauf Europa. Ausschnitte liegen neben den Schlagzeilen, deshalb fragen sie wie jede Anzeige, ob gerade gescherzt werden darf. Fundstücke und Spuren bleiben in der Not stehen und schweigen. */
export function geltende(p: Partie): Kuriositaet[] {
  if (p.umfang !== 'land') return [];
  const m = monat(p), lustig = darfScherzen(p, p.staaten[SPIELER]), belegt = new Set<number>();
  const eier = KURIOSLISTE.filter(name => kurioswerte(name).art !== 'satire').flatMap(name => {
    const { ort, texte } = kurioswerte(name);
    return texte.flatMap((z, nr): Kuriositaet[] => {
      if (m < (z.von ?? 0) || m > (z.bis ?? Infinity) || z.monate && !z.monate.includes(m % 12) || z.wo === 'vermischtes' && !lustig) return [];
      const haeuser = z.wo === 'haus' ? HAEUSER[name]!(p) : [], feld = z.wo === 'karte' ? platz(p, ort!, belegt) : z.steht ? p.gebaeude[haeuser[0]].feld : -1;
      if (z.wo === 'karte' ? feld < 0 : z.wo === 'haus' ? !haeuser.length : BLATT[name]?.(p) === false) return [];
      if (z.wo === 'karte') belegt.add(feld);
      return [{ name, nr, wo: z.wo, text: ganzerText(z), feld, haeuser }];
    });
  });
  return [...eier, ...vonDerSatire(p, belegt, lustig)];
}
