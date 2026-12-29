/**
 * Teil der Schnittstelle: Easter Eggs. Sagt, was gerade gilt und wo. Hier wird nur gelesen, ein Ei ändert nie den Spielstand.
 * Was davon schon gefunden ist und wie oft geklickt wurde, weiß nur die Oberfläche.
 */
import { darfScherzen, feldAuf, gebaeudeVon, haltungen, lage, monat, noetig, spalte, STAEDTE, umfeld, umkreis, zeile, type Gebaeude, type Partie } from './logik';
import { ganzerText, KURIOSLISTE, KURIOSREGEL, kurioswerte, type Kuriosort, type Kuriosum, type Kurioswerte } from './werte/kuriositaeten';
import { GELAENDE, KARTENBREITE } from './werte/karte';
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
}

/** Nächstes Feld ohne Haus, Weg, Straße und Vorkommen, bei Gleichstand das mit der kleineren Nummer, oder -1 */
export function freiesFeld(p: Partie, x: number, y: number, gelaende: readonly number[] | undefined, weit: number, belegt: ReadonlySet<number> = new Set(), auch: (feld: number) => boolean = () => true): number {
  let feld = -1, nah = Infinity;
  umkreis(feldAuf(x, y), weit, (f, d) => {
    if (d < nah && d <= weit && !p.bebaut[f] && !p.weg[f] && !p.rohstoff[f] && !belegt.has(f) && (!gelaende || gelaende.includes(p.gelaende[f])) && auch(f)) { feld = f; nah = d; }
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

/** Alles, was in diesem Augenblick zu finden ist, in der Reihenfolge der Werte. Leer im Testlauf Europa. Ausschnitte liegen neben den Schlagzeilen, deshalb fragen sie wie jede Anzeige, ob gerade gescherzt werden darf. */
export function geltende(p: Partie): Kuriositaet[] {
  if (p.umfang !== 'land') return [];
  const m = monat(p), lustig = darfScherzen(p, p.staaten[SPIELER]), belegt = new Set<number>();
  return KURIOSLISTE.flatMap(name => {
    const { ort, texte } = kurioswerte(name);
    return texte.flatMap((z, nr): Kuriositaet[] => {
      if (m < (z.von ?? 0) || m > (z.bis ?? Infinity) || z.monate && !z.monate.includes(m % 12) || z.wo === 'vermischtes' && !lustig) return [];
      const haeuser = z.wo === 'haus' ? HAEUSER[name]!(p) : [], feld = z.wo === 'karte' ? platz(p, ort!, belegt) : z.steht ? p.gebaeude[haeuser[0]].feld : -1;
      if (z.wo === 'karte' ? feld < 0 : z.wo === 'haus' ? !haeuser.length : BLATT[name]?.(p) === false) return [];
      if (z.wo === 'karte') belegt.add(feld);
      return [{ name, nr, wo: z.wo, text: ganzerText(z), feld, haeuser }];
    });
  });
}
