import { gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { innenstadtpreis } from '../werte/innenstadt';
import { GELAENDE, ROHSTOFF } from '../werte/karte';
import { PLATZWERT as W } from '../werte/rat';
import { TRAEGER } from '../werte/wirtschaft';
import { BODENSCHAETZE, engstelle, ertragAuf, feldProblem, FOERDERER, neuland, pruefeBau, typProblem } from './bauen';
import { bezirkslage, bezirkVon, raumVon, wegtempo } from './bezirke';
import { abstand, FELDER, umkreis } from './felder';
import { anzahl, gebaeudeVon, monat } from './kennzahlen';
import type { Gebaeude, Partie } from './typen';

/** Freies Feld mit dem, was für jeden Gebäudetyp gleich zählt: Weg zum Lager, Weg der Arbeiter, Engstelle, und sobald es jemand braucht, das Nutzland ringsum */
interface Platz { f: number; weg: number; tempo: number; eng: boolean; nutz?: Nutzland }
/** Je Partie ein Merkzettel. Eine geladene Partie ist ein neues Objekt und fängt mit einem leeren an. */
const merkzettel = new WeakMap<Partie, { schluessel: string; felder: Map<string, number>; frei: Platz[] }>();

/** Bester Bauplatz auf der Heimatkarte oder -1. Hoher Ertrag, kurze Wege und Arbeiter in der Nähe zählen, Kosten nicht. Mit `bezirk` nur dort */
export function besterPlatz(p: Partie, staat: number, typ: GebaeudeTyp, bezirk = -1): number {
  // In Westdeutschland ändert auch eine Akte, wo Leute suchen. Sonst fände ein Minister einen anderen Platz, je nachdem, ob vorher jemand nachgesehen hat.
  const schluessel = `${p.kartenstand}/${staat}/${Object.keys(p.gebaeude).length}/${monat(p)}${p.umfang === 'land' ? `/${p.staaten[staat].bezirke.map(b => b.suchende)}` : ''}`;
  let merk = merkzettel.get(p);
  if (merk?.schluessel !== schluessel) merkzettel.set(p, merk = { schluessel, felder: new Map(), frei: freiePlaetze(p, staat) });
  const wofuer = `${typ}/${bezirk}`;
  let feld = merk.felder.get(wofuer);
  if (feld === undefined) merk.felder.set(wofuer, feld = sucheplatz(p, staat, typ, bezirk < 0 ? merk.frei : merk.frei.filter(x => bezirkVon(p, x.f) === bezirk)));
  return feld;
}

function freiePlaetze(p: Partie, staat: number): Platz[] {
  const eigene = gebaeudeVon(p, staat).filter(g => !g.bau), lager = eigene.filter(g => gebaeudeWerte(g.typ).lager), wohnen = eigene.filter(raumVon), frei: Platz[] = [];
  if (!lager.length) return frei;
  const zu = (ziele: Gebaeude[], f: number) => ziele.reduce((n, g) => Math.min(n, abstand(g.feld, f)), 99);
  for (let f = 0; f < FELDER; f++) if (p.besitz[f] === staat && !feldProblem(p, staat, f)) frei.push({ f, weg: zu(lager, f), tempo: wegtempo(zu(wohnen, f)), eng: engstelle(p, staat, f).eng });
  return frei;
}

function sucheplatz(p: Partie, staat: number, typ: GebaeudeTyp, frei: Platz[]): number {
  const gut: { feld: number; wert: number }[] = [], ziele = typ === 'vorposten' ? vorkommenVon(p, staat) : [];
  const weite = typ === 'lagerhaus' ? betriebsliste(p, staat) : [], { arbeiter, wohnraum: raum = 1 } = gebaeudeWerte(typ), { bezirke } = p.staaten[staat];
  // Wie gut ein Bezirk zum neuen Haus passt: Betriebe brauchen freie Leute, Wohnhäuser wollen dorthin, wo Leute fehlen oder suchen.
  // Mit mehreren Bezirken zählt auch, was dort schon im Bau ist. Sonst stünde alles am selben Fleck.
  const viele = bezirke.length > 1, bald = viele ? imBau(p, staat) : bezirke.map(() => ({ stellen: 0, wohnraum: 0 }));
  const lage = bezirkslage(p, staat), passt = lage.map((b, i) => {
    const stellen = b.stellen + bald[i].stellen;
    if (arbeiter) return Math.min(1, Math.max(W.personalMindestens, b.kraefte / (stellen + arbeiter)));
    if (typ !== 'wohnhaus' || !viele) return 0;
    const ohne = Math.max(0, bezirke[i].suchende - bald[i].wohnraum);
    return ohne / (bezirke[i].einwohner + ohne) * W.ohneDach + Math.min(1, ohne / raum) * W.hausVoll + Math.max(0, stellen - b.kraefte) * W.offeneStelle;
  });
  // Wo viele ohne Arbeit sind, ist ein Betrieb willkommener.
  const ruhig = viele && arbeiter ? lage.map((b, i) => b.kraefte ? Math.max(0, 1 - (b.stellen + bald[i].stellen) / b.kraefte) * W.arbeitslos : 0) : bezirke.map(() => 0);
  const { standort, gebiet, nurEuropa } = gebaeudeWerte(typ), land = standort ? 'wiese' : 'alles', waehlerisch = standort || gebiet || nurEuropa;
  for (const platz of frei) {
    const { f, weg, tempo, eng } = platz, ertrag = ertragAuf(p, typ, f);
    if (waehlerisch && typProblem(p, typ, f, ertrag)) continue;
    const personal = arbeiter ? passt[bezirkVon(p, f)] * tempo : 1;
    // Engstellen bleiben frei, sonst ist das Land dahinter verloren.
    gut.push({ feld: f, wert: (eng ? typ === 'vorposten' ? -W.engstelleVorposten : -W.engstelle : 0) + (typ === 'vorposten' ? landwert(p, f, ziele) : typ === 'lagerhaus' ? lagernutzen(p, weite, f) : leistung(typ, ertrag * personal, weg) * W.leistung - weg * W.jeFeldWeg - (platz.nutz ??= nutzland(p, f))[land] + (arbeiter ? ruhig[bezirkVon(p, f)] : passt[bezirkVon(p, f)])) });
  }
  if (typ === 'vorposten') {
    gut.sort((a, b) => b.wert - a.wert || a.feld - b.feld);
    // Am besten ist ein Vorposten, hinter dem sich eine fehlende Ware wirklich fördern lässt.
    const gesucht = BODENSCHAETZE.filter(w => !anzahl(p, staat, FOERDERER[w]));
    for (const { feld } of gesucht.length ? gut.slice(0, 5) : []) if (neuland(p, staat, 'vorposten', feld).vorkommen.some(v => v.erreichbar && gesucht.includes(v.ware)) && pruefeBau(p, staat, typ, feld).pfad) return feld;
  }
  // Der Weg wird nur für die besten Plätze gesucht, das ist der teure Teil.
  for (let n = 0; n < W.geprueft && gut.length; n++) {
    // Meist passt schon der beste. Alle zu sortieren wäre verschwendet.
    let i = 0;
    gut.forEach((x, j) => { if (x.wert > gut[i].wert) i = j; });
    const [{ feld }] = gut.splice(i, 1);
    if (pruefeBau(p, staat, typ, feld).pfad) return feld;
  }
  return -1;
}

/** Stellen und Wohnraum, die in jedem Bezirk gerade entstehen */
export function imBau(p: Partie, staat: number): { stellen: number; wohnraum: number }[] {
  const liste = p.staaten[staat].bezirke.map(() => ({ stellen: 0, wohnraum: 0 }));
  for (const g of Object.values(p.gebaeude)) {
    if (g.staat !== staat) continue;
    // Die neue Innenstadt entsteht am Rathaus, das selbst längst steht.
    if (g.innenstadt && !g.innenstadt.fertig) liste[bezirkVon(p, g.feld)].wohnraum += innenstadtpreis(g.name!, g.innenstadt.stil).wohnraum;
    if (!g.bau) continue;
    const b = liste[bezirkVon(p, g.feld)];
    b.stellen += gebaeudeWerte(g.typ).arbeiter;
    b.wohnraum += raumVon(g);
  }
  return liste;
}

/** Wege sind im Schnitt um diesen Faktor länger als die Luftlinie. */
const UMWEG = 1.2;
/** Anteil der vollen Leistung: Ein Betrieb steht still, solange sein Träger unterwegs ist. */
function leistung(typ: GebaeudeTyp, ertrag: number, weg: number): number {
  const dauer = gebaeudeWerte(typ).betrieb?.dauer;
  return dauer ? Math.min(ertrag, dauer / Math.max(1, 2 * weg * UMWEG / TRAEGER.tempo)) : ertrag;
}
const betriebsliste = (p: Partie, staat: number): Weit[] => gebaeudeVon(p, staat).filter(g => gebaeudeWerte(g.typ).betrieb)
  .map(g => ({ feld: g.feld, typ: g.typ, ertrag: g.ertrag, jetzt: leistung(g.typ, g.ertrag, (g.pfad.length - 1) / UMWEG) }));
interface Weit { feld: number; typ: GebaeudeTyp; ertrag: number; jetzt: number }
/** Betriebe, die ein Lagerhaus auf diesem Feld zusätzlich ergibt */
const lagernutzen = (p: Partie, betriebe: Weit[], feld: number): number => p.weg[feld] ? 0 : betriebe.reduce((n, b) => n + Math.max(0, leistung(b.typ, b.ertrag, abstand(b.feld, feld)) - b.jetzt), 0);

/** Wie viele Betriebe an Leistung ein Lagerhaus am besten Platz bringt */
export function lagerhausGewinn(p: Partie, staat: number): number {
  const feld = besterPlatz(p, staat, 'lagerhaus');
  return feld < 0 ? 0 : lagernutzen(p, betriebsliste(p, staat), feld);
}

interface Nutzland { wiese: number; alles: number }
/** Neue Gebäude sollen kein Land belegen, das Höfe, Holzfäller oder Gruben brauchen. `wiese`: Wer selbst einen Standort braucht, nimmt nur den Höfen etwas weg. */
function nutzland(p: Partie, feld: number): Nutzland {
  const n = { wiese: 0, alles: 0 };
  umkreis(feld, 2, f => {
    const haus = p.gebaeude[p.bebaut[f]];
    if (haus && gebaeudeWerte(haus.typ).standort?.quelle === 'gras') { n.wiese++; n.alles++; }
    if (p.rohstoff[f]) n.alles += 1.5; else if (p.gelaende[f] === GELAENDE.wald) n.alles += 0.15;
  });
  return n;
}

/** Wert eines Vorpostens: neues Land, vor allem mit Vorkommen, die noch fehlen, oder wenigstens näher dran */
function landwert(p: Partie, feld: number, ziele: number[]): number {
  let wert = 0;
  umkreis(feld, 5, (f, d) => {
    if (p.besitz[f] >= 0 || p.gelaende[f] === GELAENDE.wasser) return;
    wert += p.gelaende[f] === GELAENDE.gebirge ? 0.7 : 0.5;
    if (p.rohstoff[f] && d <= 4.5) wert += ziele.includes(f) ? 30 : 8;
  });
  return wert - ziele.reduce((n, z) => Math.min(n, abstand(z, feld)), 30) * 4;
}

/** Freie Felder mit Bodenschätzen, die dem Staat noch ganz fehlen */
function vorkommenVon(p: Partie, staat: number): number[] {
  const gesucht = BODENSCHAETZE.filter(w => !anzahl(p, staat, FOERDERER[w])).map(w => ROHSTOFF[w]), felder: number[] = [];
  for (let f = 0; f < FELDER; f++) if (p.besitz[f] < 0 && gesucht.some(r => r === p.rohstoff[f])) felder.push(f);
  return felder;
}
