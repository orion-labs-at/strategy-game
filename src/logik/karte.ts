import {
  GELAENDE, KARTENBREITE as N, KARTENFORM, ROHSTOFF, VORKOMMEN_ALLE, VORKOMMEN_MITTE, VORKOMMEN_STAAT,
} from '../werte/karte';
import { STAATEN } from '../werte/staaten';
import { abstand, feldAuf, FELDER, klemme, laenge, spalte, umkreis, zeile } from './felder';
import type { Partie } from './typen';
import { suche, wegDurchsGelaende } from './wegsuche';
import { zufall } from './zufall';

const amRand = (feld: number): boolean => {
  const x = spalte(feld), y = zeile(feld);
  return x < 1 || y < 1 || x > N - 2 || y > N - 2;
};

/** Füllt Gelände und Rohstoffe und gibt die Felder der fünf Hauptstädte zurück. */
export function erzeugeKarte(p: Partie): number[] {
  const rausche = rauschen(p);
  const mitte = N / 2;
  const hauptstaedte = STAATEN.map((_, k) => {
    const winkel = Math.PI / 4 + (k * Math.PI * 2) / STAATEN.length;
    return feldAuf(
      Math.round(mitte + KARTENFORM.startAbstand * Math.cos(winkel)),
      Math.round(mitte + KARTENFORM.startAbstand * Math.sin(winkel)),
    );
  });

  for (let feld = 0; feld < FELDER; feld++) {
    const x = spalte(feld), y = zeile(feld);
    const rand = laenge(x - mitte + 0.5, y - mitte + 0.5) / mitte;
    let hoehe = rausche(x / 9, y / 9, 1) * 0.6 + rausche(x / 4, y / 4, 2) * 0.3 - rand ** 2 * rand ** 2 * rand * 0.95 + 0.2;
    for (const h of hauptstaedte) hoehe += 0.4 * Math.max(0, 1 - abstand(feld, h) / 10);
    const baeume = rausche(x / 5, y / 5, 3) * 0.7 + rausche(x / 2, y / 2, 4) * 0.3;
    const fels = rausche(x / 6, y / 6, 5) * 0.75 + rausche(x / 2.5, y / 2.5, 6) * 0.25;
    p.gelaende[feld] = hoehe < KARTENFORM.wasserBis || amRand(feld) ? GELAENDE.wasser
      : hoehe < KARTENFORM.strandBis ? GELAENDE.strand
      : fels > KARTENFORM.gebirgeAb ? GELAENDE.gebirge
      : baeume > KARTENFORM.waldAb ? GELAENDE.wald
      : GELAENDE.gras;
    p.rohstoff[feld] = ROHSTOFF.keiner;
  }

  // Vorkommen eines Staates dürfen Wasser verdrängen, sonst fehlt ihm auf manchen Karten sein Rohstoff.
  const setze = (feld: number, radius: number, gelaende: number, rohstoff: number, aufWasser = false) => umkreis(feld, radius, f => {
    if ((p.gelaende[f] === GELAENDE.wasser && !aufWasser) || (zufall(p) >= 0.85 && f !== feld)) return;
    p.gelaende[f] = gelaende;
    if (rohstoff) p.rohstoff[f] = rohstoff;
  });

  const eigene: { hauptstadt: number; feld: number; radius: number }[] = [];
  hauptstaedte.forEach((h, k) => {
    umkreis(h, KARTENFORM.startWiese, f => { p.gelaende[f] = GELAENDE.gras; });
    const zurMitte = Math.atan2(mitte - zeile(h), mitte - spalte(h));
    for (const v of [...VORKOMMEN_ALLE, ...VORKOMMEN_STAAT[k]]) {
      const x = Math.round(spalte(h) + v.abstand * Math.cos(zurMitte + v.winkel));
      const y = Math.round(zeile(h) + v.abstand * Math.sin(zurMitte + v.winkel));
      const feld = feldAuf(klemme(x, 2, N - 3), klemme(y, 2, N - 3));
      setze(feld, v.radius, v.gelaende, v.rohstoff, v.rohstoff !== ROHSTOFF.keiner);
      if (v.rohstoff) eigene.push({ hauptstadt: h, feld, radius: v.radius });
    }
  });
  for (const v of VORKOMMEN_MITTE) setze(feldAuf(v.x, v.y), v.radius, v.gelaende, v.rohstoff);

  verbinde(p, hauptstaedte);
  for (const v of eigene) oeffnePass(p, v.hauptstadt, v.feld, v.radius);
  return hauptstaedte;
}

/** Alle Hauptstädte müssen zu Fuß erreichbar sein. Wo Wasser trennt, entsteht eine Landbrücke. */
function verbinde(p: Partie, hauptstaedte: number[]): void {
  const start = hauptstaedte[0];
  for (const ziel of hauptstaedte.slice(1)) {
    if (wegDurchsGelaende(p, start, f => f === ziel)) continue;
    for (let q = 0; q <= N; q++) {
      const x = Math.round(spalte(start) + ((spalte(ziel) - spalte(start)) * q) / N);
      const y = Math.round(zeile(start) + ((zeile(ziel) - zeile(start)) * q) / N);
      umkreis(feldAuf(x, y), 1, f => { if (p.gelaende[f] === GELAENDE.wasser) p.gelaende[f] = GELAENDE.strand; });
    }
  }
}

/**
 * Kein Staat darf vor seinen eigenen Rohstoffen stehen und nicht herankommen. Liegt ein
 * Vorkommen hinter Bergen oder Wasser, entsteht ein Pass oder eine Furt.
 */
function oeffnePass(p: Partie, hauptstadt: number, vorkommen: number, radius: number): void {
  const weg = suche(hauptstadt, {
    istZiel: f => p.rohstoff[f] > 0 && abstand(f, vorkommen) <= radius + 0.5,
    frei: f => !p.rohstoff[f] && !amRand(f),
    kosten: f => p.gelaende[f] === GELAENDE.wasser ? 8 : p.gelaende[f] === GELAENDE.gebirge ? 5 : 1,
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
