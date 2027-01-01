import { BERUFE, BUERGERREGEL as R, FAMILIEN, MEINUNGEN, NACHNAMEN, VORNAMEN } from '../werte/buerger';
import { gebaeudeWerte } from '../werte/gebaeude';
import { briefwerte } from '../werte/leserbriefe';
import { GRUPPEN, GRUPPENLISTE, type Gruppe } from '../werte/politik';
import { SPIELER } from '../werte/staaten';
import { bezirksworte, fuelle, innen, ohneAkte } from '../werte/themen';
import { WAREN } from '../werte/waren';
import { bezirkVon } from './bezirke';
import { betriebsart } from './kennzahlen';
import { ursachen, type Ursache } from './stimmung';
import type { Partie } from './typen';
import { waehleAus, wuerfel } from './zufall';

export interface Buerger {
  name: string; alter: number; beruf: string; familie: string;
  gruppe: Gruppe; gruppenname: string; bezirk: string;
  meinung: string; /** Lob oder Klage */ gut: boolean;
  /** Der wahre Grund hinter dem Satz mit seiner Wirkung in Punkten, null = nichts Besonderes */
  grund: { text: string; zahl: number } | null;
}

const zwischen = ([von, bis]: readonly [number, number], wurf: number): number => von + Math.floor(wurf * (bis - von + 1));

/** Ein Name, wie man ihn in diesem Bezirk hört */
function namenVon(p: Partie, bezirk: number, frau: boolean, ...wurf: number[]): string {
  const heimisch = p.umfang === 'land' && wuerfel(p.startwert, ...wurf, 3) < NACHNAMEN.heimisch;
  return `${waehleAus(VORNAMEN[frau ? 'frau' : 'mann'], p.startwert, ...wurf, 4)} ${waehleAus<string>(heimisch ? NACHNAMEN.bezirke[bezirk] ?? NACHNAMEN.alle : NACHNAMEN.alle, p.startwert, ...wurf, 5)}`;
}

/** Absender des offenen Leserbriefs, bei gleichem Brief immer derselbe */
export function briefschreiber(p: Partie, brief: NonNullable<Partie['staaten'][number]['brief']>): { name: string; beruf: string } {
  const { beruf: [sie, er], absender } = briefwerte(brief.art);
  if (absender) return { name: absender.name, beruf: absender.beruf };
  const frau = sie !== null && (er === null || wuerfel(p.startwert, brief.nr, 21) < 0.5);
  return { name: namenVon(p, brief.bezirk, frau, brief.nr, 22), beruf: (frau ? sie : er)! };
}

/** Wer in diesem Haus wohnt oder arbeitet. Verändert nichts und verbraucht keinen Zufall. null, wenn dort niemand ist. */
export function buerger(p: Partie, nr: number): Buerger | null {
  const g = p.gebaeude[nr], s = p.staaten[SPIELER];
  if (!g || g.bau || g.staat !== SPIELER || (g.typ !== 'wohnhaus' && !gebaeudeWerte(g.typ).arbeiter)) return null;
  const wurf = (n: number) => wuerfel(p.startwert, nr, n), i = bezirkVon(p, g.feld), b = s.bezirke[i], hof = betriebsart(g.typ) === 'hof';
  // Im Wohnhaus lebt, wer im Bezirk lebt. Auf Höfen und in Betrieben trifft man die, die dort arbeiten.
  let rest = wurf(1), gruppe: Gruppe = hof ? 'bauern' : 'arbeiter';
  if (g.typ === 'wohnhaus') gruppe = GRUPPENLISTE.find(x => (rest -= b.anteile[x]) < 0) ?? 'arbeiter';
  const frau = wurf(2) < 0.55;
  const berufe = BERUFE[gruppe][g.typ] ?? BERUFE[gruppe].allgemein;
  const nachhall = b.nachhall.map((x): Ursache => ({ thema: x.thema ? 'gegenseite' : 'ereignis', text: x.text, wert: x.wert[gruppe] ?? 0, name: ohneAkte(x.text) }));
  // Wer hier arbeitet, klagt nicht über fehlende Arbeit, und wer auf einem Hof steht, nicht über fehlende Höfe.
  const passt = (u: Ursache) => u.wert > 0 || g.typ === 'wohnhaus' || !(u.thema === 'arbeitslos' || u.thema === 'hoefe');
  const gruende = [...ursachen(p, s)[i][gruppe], ...nachhall].filter(u => Math.abs(u.wert) >= R.ab && passt(u) && MEINUNGEN[u.thema][u.wert > 0 ? 'gut' : 'schlecht']).sort((x, y) => Math.abs(y.wert) - Math.abs(x.wert)).slice(0, R.gruende);
  // Was stärker drückt, kommt auch öfter zur Sprache.
  let los = wurf(6) * gruende.reduce((n, u) => n + Math.abs(u.wert), 0);
  const u = gruende.find(x => (los -= Math.abs(x.wert)) < 0) ?? gruende[0];
  const satz = u ? waehleAus(MEINUNGEN[u.thema][u.wert > 0 ? 'gut' : 'schlecht']!, p.startwert, nr, 7) : waehleAus(R.ohneMeinung, p.startwert, nr, 7);
  const familie = waehleAus<string>(FAMILIEN[frau ? 'frau' : 'mann'], p.startwert, nr, 10);
  return {
    name: namenVon(p, i, frau, nr), alter: zwischen(/Eltern|verlobt/.test(familie) ? R.jung : R.alter, wurf(8)), beruf: waehleAus(berufe, p.startwert, nr, 9)[frau ? 0 : 1],
    familie: fuelle(familie, { n: zwischen(R.kinder, wurf(11)) }), gruppe, gruppenname: GRUPPEN[gruppe].name, bezirk: b.name, gut: !u || u.wert > 0, grund: u ? { text: u.text, zahl: u.wert } : null,
    // Wörtliche Rede: Sie steht immer in Anführungszeichen, darin gelten die einfachen.
    meinung: innen(fuelle(satz, { ...bezirksworte(b.name), n: u?.n, ware: u?.ware && WAREN[u.ware].name, name: u?.name })),
  };
}
