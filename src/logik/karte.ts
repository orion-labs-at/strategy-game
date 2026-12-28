import {
  FLUSS, GELAENDE, KARTENBREITE as N, KARTENFORM, ROHSTOFF, VORKOMMEN, VORKOMMEN_JENSEITS,
} from '../werte/karte';
import { abstand, aufKarte, feldAuf, FELDER, klemme, spalte, umkreis, zeile } from './felder';
import type { Partie } from './typen';
import { suche } from './wegsuche';
import { zufall } from './zufall';

/** Richtung vom Regierungssitz ins Landesinnere, weg von der Küste */
const INS_LAND = -0.75 * Math.PI;

/** Füllt Gelände und Rohstoffe der Heimatregion und gibt das Feld des Regierungssitzes zurück. */
export function erzeugeKarte(p: Partie): number {
  const rausche = rauschen(p);
  const sitz = feldAuf(KARTENFORM.sitz.x, KARTENFORM.sitz.y);

  for (let feld = 0; feld < FELDER; feld++) {
    const x = spalte(feld), y = zeile(feld);
    const zurKueste = (x + y) / (2 * (N - 1));
    const hoehe = rausche(x / 9, y / 9, 1) * 0.6 + rausche(x / 4, y / 4, 2) * 0.3 + 0.25
      - klemme((zurKueste - KARTENFORM.kuesteAb) / KARTENFORM.kuesteBreite, 0, 1) * 1.2;
    const baeume = rausche(x / 5, y / 5, 3) * 0.7 + rausche(x / 2, y / 2, 4) * 0.3;
    const fels = rausche(x / 6, y / 6, 5) * 0.75 + rausche(x / 2.5, y / 2.5, 6) * 0.25;
    p.gelaende[feld] = hoehe < KARTENFORM.wasserBis ? GELAENDE.wasser
      : hoehe < KARTENFORM.strandBis ? GELAENDE.strand
      : fels > KARTENFORM.gebirgeAb ? GELAENDE.gebirge
      : baeume > KARTENFORM.waldAb ? GELAENDE.wald
      : GELAENDE.gras;
    p.rohstoff[feld] = ROHSTOFF.keiner;
  }
  umkreis(sitz, KARTENFORM.startWiese, f => { p.gelaende[f] = GELAENDE.gras; });
  const seite = grabeFluss(p, sitz);

  const setze = (feld: number, radius: number, gelaende: number, rohstoff: number) => umkreis(feld, radius, f => {
    if (p.gelaende[f] === GELAENDE.fluss || (zufall(p) >= 0.85 && f !== feld)) return;
    p.gelaende[f] = gelaende;
    if (rohstoff) p.rohstoff[f] = rohstoff;
  });
  const versetzt = (dx: number, dy: number) =>
    feldAuf(klemme(Math.round(spalte(sitz) + dx), 2, N - 3), klemme(Math.round(zeile(sitz) + dy), 2, N - 3));

  const vorkommen: { feld: number; radius: number }[] = [];
  for (const v of VORKOMMEN) {
    const feld = versetzt(v.abstand * Math.cos(INS_LAND + v.winkel), v.abstand * Math.sin(INS_LAND + v.winkel));
    setze(feld, v.radius, v.gelaende, v.rohstoff);
    if (v.rohstoff) vorkommen.push({ feld, radius: v.radius });
  }
  for (const v of VORKOMMEN_JENSEITS) {
    const quer = v.quer * seite;
    const feld = versetzt((quer - v.entlang) * Math.SQRT1_2, (-quer - v.entlang) * Math.SQRT1_2);
    setze(feld, v.radius, v.gelaende, v.rohstoff);
    vorkommen.push({ feld, radius: v.radius });
  }
  for (const v of vorkommen) oeffnePass(p, sitz, v.feld, v.radius);
  return sitz;
}

/**
 * Zieht den Fluss vom Kartenrand im Landesinneren bis ins Meer. Er ist lückenlos und etwa
 * zwei Felder breit. Gibt zurück, auf welcher Seite des Regierungssitzes er liegt: 1 oder -1.
 */
function grabeFluss(p: Partie, sitz: number): number {
  const seite = zufall(p) < 0.5 ? 1 : -1;
  const phase = zufall(p) * 2 * Math.PI, takt = 7 + zufall(p) * 3;
  const mitte = (spalte(sitz) + zeile(sitz)) / 2;
  let imWasser = 0;
  for (let s = -N; s <= N && imWasser < 12; s += 0.25) {
    const quer = seite * (FLUSS.abstand + FLUSS.schwung * Math.sin(s / takt + phase)) * Math.SQRT1_2;
    const x = Math.round(mitte + s + quer), y = Math.round(mitte + s - quer);
    for (const [fx, fy] of [[x, y], [x + 1, y]]) {
      if (!aufKarte(fx, fy)) continue;
      const f = feldAuf(fx, fy);
      // Kleine Seen durchfließt er, erst im Meer endet er.
      if (p.gelaende[f] === GELAENDE.wasser) { imWasser++; continue; }
      imWasser = 0;
      p.gelaende[f] = GELAENDE.fluss;
    }
  }
  return seite;
}

/**
 * Niemand soll vor seinen eigenen Rohstoffen stehen und nicht herankommen. Liegt ein
 * Vorkommen hinter Bergen oder Wasser, entsteht ein Pass oder eine Furt.
 */
function oeffnePass(p: Partie, sitz: number, vorkommen: number, radius: number): void {
  const weg = suche(sitz, {
    istZiel: f => p.rohstoff[f] > 0 && abstand(f, vorkommen) <= radius + 0.5,
    frei: f => !p.rohstoff[f],
    kosten: f => p.gelaende[f] === GELAENDE.wasser ? 8 : p.gelaende[f] === GELAENDE.gebirge ? 5 : p.gelaende[f] === GELAENDE.fluss ? 3 : 1,
  });
  for (const f of weg?.slice(1, -1) ?? []) {
    if (p.gelaende[f] === GELAENDE.gebirge) p.gelaende[f] = GELAENDE.gras;
    if (p.gelaende[f] === GELAENDE.wasser) p.gelaende[f] = GELAENDE.strand;
  }
}

/** Weiches Zufallsfeld mit Werten von 0 bis 1 */
function rauschen(p: Partie): (x: number, y: number, ebene: number) => number {
  const gitter = new Map<string, number>();
  const knoten = (x: number, y: number, ebene: number): number => {
    const name = `${ebene}:${x}:${y}`;
    let wert = gitter.get(name);
    if (wert === undefined) gitter.set(name, wert = zufall(p));
    return wert;
  };
  return (x, y, ebene) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (knoten(x0, y0, ebene) * (1 - u) + knoten(x0 + 1, y0, ebene) * u) * (1 - v)
      + (knoten(x0, y0 + 1, ebene) * (1 - u) + knoten(x0 + 1, y0 + 1, ebene) * u) * v;
  };
}
