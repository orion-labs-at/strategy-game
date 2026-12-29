/**
 * Teil der Schnittstelle: Easter Eggs. Sagt, was gerade gilt und wo. Hier wird nur gelesen, ein Ei ändert nie den Spielstand.
 * Was davon schon gefunden ist und wie oft geklickt wurde, weiß nur die Oberfläche.
 */
import { feldAuf, gebaeudeVon, haltungen, lage, monat, noetig, spalte, STAEDTE, umfeld, umkreis, zeile, type Gebaeude, type Partie } from './logik';
import { ganzerText, KURIOSLISTE, KURIOSREGEL, kurioswerte, type Kuriosort, type Kuriosum, type Kurioswerte } from './werte/kuriositaeten';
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
export function freiesFeld(p: Partie, x: number, y: number, gelaende: readonly number[] | undefined, weit: number, belegt: ReadonlySet<number> = new Set()): number {
  let feld = -1, nah = Infinity;
  umkreis(feldAuf(x, y), weit, (f, d) => {
    if (d < nah && d <= weit && !p.bebaut[f] && !p.weg[f] && !p.rohstoff[f] && !belegt.has(f) && (!gelaende || gelaende.includes(p.gelaende[f]))) { feld = f; nah = d; }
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

function platz(p: Partie, { bei, gelaende, weit }: NonNullable<Kurioswerte['ort']>, belegt: ReadonlySet<number>): number {
  if (typeof bei !== 'string') return freiesFeld(p, bei[0], bei[1], gelaende, weit, belegt);
  const g = eigene(p).find(x => x.typ === bei);
  return g ? freiesFeld(p, spalte(g.feld), zeile(g.feld), gelaende, weit, belegt) : -1;
}

/** Alles, was in diesem Augenblick zu finden ist, in der Reihenfolge der Werte. Leer im Testlauf Europa */
export function geltende(p: Partie): Kuriositaet[] {
  if (p.umfang !== 'land') return [];
  const m = monat(p), belegt = new Set<number>();
  return KURIOSLISTE.flatMap(name => {
    const { ort, texte } = kurioswerte(name);
    return texte.flatMap((z, nr): Kuriositaet[] => {
      if (m < (z.von ?? 0) || m > (z.bis ?? Infinity) || z.monate && !z.monate.includes(m % 12)) return [];
      const haeuser = z.wo === 'haus' ? HAEUSER[name]!(p) : [], feld = z.wo === 'karte' ? platz(p, ort!, belegt) : z.steht ? p.gebaeude[haeuser[0]].feld : -1;
      if (z.wo === 'karte' ? feld < 0 : z.wo === 'haus' ? !haeuser.length : BLATT[name]?.(p) === false) return [];
      if (z.wo === 'karte') belegt.add(feld);
      return [{ name, nr, wo: z.wo, text: ganzerText(z), feld, haeuser }];
    });
  });
}
