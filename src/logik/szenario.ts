import { BAUREGELN, gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { GELAENDE, ROHSTOFF } from '../werte/karte';
import { ANTEILE } from '../werte/politik';
import { SPIELER } from '../werte/staaten';
import { STARTLAGE, WESTDEUTSCHLAND_1950 as START, type Startbezirk, type Startstadt } from '../werte/szenarien';
import { WESTDEUTSCHLAND } from '../werte/westdeutschland';
import { ertragAuf, setzeGebaeude, standortProblem, stelleHin, wegZumLager, zeichneWegeEin } from './bauen';
import { bezirkslage, zaehleVolk } from './bezirke';
import { abstand, feldAuf, umkreis } from './felder';
import { verteileGebiet } from './gebiet';
import { eintraege } from './kennzahlen';
import { fasseZusammen, neuerBezirk } from './stimmung';
import { schickeTraeger } from './traeger';
import type { Gebaeude, Partie, Staat } from './typen';
import { feldkosten, suche } from './wegsuche';
import { zufall } from './zufall';

/* Westdeutschland im Januar 1950: echte Karte, zehn Städte, laufende Betriebe, Trümmer. */

const ZEICHEN: Record<string, number> = { '~': GELAENDE.wasser, '=': GELAENDE.fluss, ':': GELAENDE.strand, '.': GELAENDE.gras, w: GELAENDE.wald, '^': GELAENDE.gebirge };
const SCHAETZE: Record<string, number> = { k: ROHSTOFF.kohle, e: ROHSTOFF.erz, o: ROHSTOFF.oel, ' ': ROHSTOFF.keiner };
/** Städte mit ihrem Feld, die Hauptstadt zuerst */
export const STAEDTE = WESTDEUTSCHLAND.staedte.map(s => ({ name: s.name as keyof typeof START.staedte, feld: feldAuf(s.x, s.y), sitz: 'sitz' in s })).sort((a, b) => Number(b.sitz) - Number(a.sitz));
const stadt = (name: string): number => STAEDTE.find(s => s.name === name)!.feld;

/** Überträgt die echte Karte in die Partie und gibt das Feld des Regierungssitzes zurück. */
export function ladeKarte(p: Partie): number {
  p.gelaende = [...WESTDEUTSCHLAND.gelaende.join('')].map(z => ZEICHEN[z]);
  p.rohstoff = [...WESTDEUTSCHLAND.rohstoff.join('')].map(z => SCHAETZE[z] ?? ROHSTOFF.keiner);
  p.bezirk = [...WESTDEUTSCHLAND.bezirk.join('')].map(z => z === ' ' ? -1 : Number(z));
  verteileGebiet(p);
  return STAEDTE[0].feld;
}

/** Stellt alles hin, was im Januar 1950 schon da ist. Der Staat steht bereits in der Partie, die Hauptstadt auch. */
export function richteEin(p: Partie, s: Staat): void {
  s.geld = START.geld;
  s.vorrat = { ...START.vorrat };
  p.gebaeude[s.sitz].name = STAEDTE[0].name;
  for (const { name, feld, sitz } of STAEDTE) if (!sitz) setzeGebaeude(p, s.nr, 'stadtkern', feld).name = name;
  baueStrassen(p);

  // Erst die Betriebe, denn sie sind auf ihren Standort angewiesen. Dann Häuser und Trümmer dicht um die Rathäuser.
  const betriebe: Gebaeude[] = [], alle = STAEDTE.map(({ name, feld }) => ({ feld, ...START.staedte[name] as Startstadt }));
  for (const mitStandort of [true, false]) for (const x of alle) for (const typ of x.betriebe) {
    if (!!gebaeudeWerte(typ).standort === mitStandort) betriebe.push(stelleHin(p, s.nr, typ, suchePlatz(p, typ, x.feld, STARTLAGE.betrieb)));
  }
  for (const x of alle) x.haeuser.forEach((n, i) => { for (let k = 0; k < n; k++) stelleHin(p, s.nr, 'wohnhaus', suchePlatz(p, 'wohnhaus', x.feld, STARTLAGE.haus)).stufe = i + 1; });
  for (let k = 0; k < Math.max(...alle.map(x => x.ruinen)); k++) for (const x of alle) if (k < x.ruinen) stelleHin(p, s.nr, 'ruine', suchePlatz(p, 'ruine', x.feld, STARTLAGE.ruine));
  bevoelkere(p, s);
  for (const g of betriebe) wirfAn(p, g);
}

/** Straßen von Stadt zu Stadt. Jede nutzt mit, was schon liegt, und nimmt den Fluss an der günstigsten Stelle. */
function baueStrassen(p: Partie): void {
  for (const [von, nach] of START.strassen) {
    const ziel = stadt(nach), weg = suche(stadt(von), {
      istZiel: f => f === ziel,
      frei: f => p.besitz[f] === SPIELER && !p.bebaut[f] && p.gelaende[f] !== GELAENDE.gebirge && p.gelaende[f] !== GELAENDE.wasser,
      kosten: f => feldkosten(p, f),
    });
    for (const f of weg?.slice(1, -1) ?? []) if (!p.weg[f]) { p.strasse.push(f); p.weg[f] = 1; }
  }
  zeichneWegeEin(p);
}

/** Boden, den ein Hof oder Holzfäller ringsum frei braucht. Andere brauchen keinen. */
const braucht = (typ: GebaeudeTyp): number | undefined => { const quelle = gebaeudeWerte(typ).standort?.quelle; return quelle === 'gras' || quelle === 'wald' ? GELAENDE[quelle] : undefined; };

/** Käme jemand in der Nachbarschaft nicht mehr zum Lager, wenn auf diesem Feld etwas stünde? */
function sperrtEin(p: Partie, feld: number): boolean {
  const nachbarn: number[] = [];
  umkreis(feld, STARTLAGE.betrieb, f => { if (p.bebaut[f] && !gebaeudeWerte(p.gebaeude[p.bebaut[f]].typ).lager) nachbarn.push(f); });
  p.bebaut[feld] = -1;
  const zu = nachbarn.some(f => !wegZumLager(p, SPIELER, f));
  p.bebaut[feld] = 0;
  return zu;
}

/**
 * Bester Platz bei einer Stadt, vom Startwert leicht durcheinandergewürfelt. Er liegt immer im Bezirk der Stadt und hat einen Weg zum Lager.
 * Ist rund um das Rathaus alles voll, wird weiter draußen gesucht.
 */
function suchePlatz(p: Partie, typ: GebaeudeTyp, bei: number, weit: number): number {
  const { standort, betrieb } = gebaeudeWerte(typ), plaetze: { feld: number; wert: number }[] = [];
  const nutzer = Object.values(p.gebaeude).filter(g => braucht(g.typ) !== undefined);
  umkreis(bei, weit, (f, d) => {
    const wurf = zufall(p) * STARTLAGE.streuung;
    if (p.bezirk[f] !== p.bezirk[bei] || standortProblem(p, SPIELER, typ === 'ruine' ? 'wohnhaus' : typ, f)) return;
    // Häuser und Trümmer drängen sich in der Stadt, Betriebe liegen am Rand. Vorkommen, Wald und das Land der Höfe und Holzfäller bleiben frei.
    const lage = standort ? Math.min(1, ertragAuf(p, typ, f)) * 14 - d * STARTLAGE.fern : (betrieb ? -Math.abs(d - 2.5) : -d) - (p.rohstoff[f] || p.gelaende[f] === GELAENDE.wald ? 3 : 0);
    const acker = nutzer.filter(g => braucht(g.typ) === p.gelaende[f] && abstand(g.feld, f) <= BAUREGELN.standortRadius).length * STARTLAGE.acker;
    plaetze.push({ feld: f, wert: wurf + lage - acker });
  });
  plaetze.sort((a, b) => b.wert - a.wert || a.feld - b.feld);
  const da = plaetze.find(x => wegZumLager(p, SPIELER, x.feld) && !sperrtEin(p, x.feld));
  // Lohnt der beste Standort in der Nähe kaum, geht es ein Stück weiter hinaus.
  if (da && (!standort || weit >= STARTLAGE.hoechstens || ertragAuf(p, typ, da.feld) >= STARTLAGE.ertrag)) return da.feld;
  if (weit > STARTLAGE.hoechstens) throw new Error(`Kein Platz: ${typ}`);
  return suchePlatz(p, typ, bei, weit + 1);
}

/** Jede Wohnung ist belegt, und überall suchen Menschen noch eine. */
function bevoelkere(p: Partie, s: Staat): void {
  s.bezirke = WESTDEUTSCHLAND.bezirke.map(name => {
    const { suchende, stimmung } = START.bezirke[name] as Startbezirk, b = neuerBezirk(name, 0, suchende, ANTEILE[name]);
    b.stimmung = { ...stimmung };
    return b;
  });
  bezirkslage(p, s.nr).forEach((l, i) => { s.bezirke[i].einwohner = l.wohnraum; });
  zaehleVolk(s);
  fasseZusammen(s);
  for (const b of s.bezirke) b.vormonat = b.zustimmung;
  s.politik.verlauf = [s.politik.zustimmung];
}

/** Der Betrieb arbeitet schon, und jeder zweite Träger ist gerade unterwegs. */
function wirfAn(p: Partie, g: Gebaeude): void {
  const { dauer, eingang, ausgang } = gebaeudeWerte(g.typ).betrieb!;
  g.imGang = true;
  g.arbeit = Math.floor(zufall(p) * dauer * 0.9);
  g.eingang = { ...eingang };
  const last = eintraege(ausgang).map(([ware, menge]) => ({ ware, menge })), weit = g.pfad.length - 1;
  if (!last.length || zufall(p) < 0.5) return;
  const t = schickeTraeger(p, { staat: g.staat, zweck: 'betrieb', heim: g.nr, lager: p.bebaut[g.pfad[weit]], zumLager: true, pfad: [...g.pfad], last });
  t.pos = Math.floor(zufall(p) * weit);
  g.traeger = t.nr;
}

/** Die nächste Stadt im selben Bezirk. So zählt ein Trümmerfeld immer zu derselben Stadt, in Texten wie beim Räumen. */
export function stadtBei(p: Partie, feld: number): string {
  const hier = STAEDTE.filter(x => p.bezirk[x.feld] === p.bezirk[feld]);
  return (hier.length ? hier : STAEDTE).reduce((a, b) => abstand(b.feld, feld) < abstand(a.feld, feld) ? b : a).name;
}

export interface Stadtlage { name: string; feld: number; bezirk: number; /** Trümmerfelder am ersten Tag und heute */ damals: number; ruinen: number; haeuser: number; /** Siedlungshäuser und besser */ besser: number }
/** Wie weit der Wiederaufbau in jeder Stadt ist */
export function stadtlagen(p: Partie, staat: number): Stadtlage[] {
  if (p.umfang !== 'land') return [];
  const liste = STAEDTE.map((x, i): Stadtlage => ({ name: x.name, feld: x.feld, bezirk: p.bezirk[x.feld], damals: p.anfang.ruinen[i] ?? 0, ruinen: 0, haeuser: 0, besser: 0 }));
  for (const g of Object.values(p.gebaeude)) {
    if (g.staat !== staat || g.bau || g.typ !== 'ruine' && g.typ !== 'wohnhaus') continue;
    const x = liste.find(y => y.name === stadtBei(p, g.feld))!;
    if (g.typ === 'ruine') x.ruinen++; else { x.haeuser++; if ((g.stufe ?? 1) > 1) x.besser++; }
  }
  return liste;
}
