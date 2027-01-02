import { gebieteVon, innere, schriftplaetze, zieheLinien, zieheUmriss } from '../ansicht/grenzen';
import { laune, maleStimmung } from '../ansicht/stimmungsbild';
import { ganzeProzent, type Karte, type Uebersicht } from '../schnittstelle';

/** Umriss des Landes für den Wahlabend. Ausgezählte Bezirke bekommen Farbe, Muster und Zahl, der Rest bleibt grau. */
export function maleWahlkarte(l: HTMLCanvasElement, karte: Karte, { nr: staat, bezirke }: Uebersicht['staat'], ergebnis: readonly number[], gezaehlt: ReadonlySet<number>): void {
  const n = karte.breite, g = gebieteVon(karte, staat), eigen: number[] = [];
  karte.besitz.forEach((b, f) => { if (b === staat) eigen.push(f); });
  const xs = eigen.map(f => f % n), ys = eigen.map(f => Math.floor(f / n)), links = Math.min(...xs) - 1, oben = Math.min(...ys) - 1, breite = Math.max(...xs) + 2 - links, hoehe = Math.max(...ys) + 2 - oben;
  const p = Math.min(l.width / breite, l.height / hoehe), px = (v: number) => (v + 0.5) * p, blatt = document.createElement('canvas');
  blatt.width = blatt.height = Math.ceil(n * p);
  const c = blatt.getContext('2d')!, eigene = [...g.umrisse].filter(([nr]) => nr >= 0), land = zieheUmriss(eigene.flatMap(([, u]) => u), px);
  c.lineJoin = 'round';
  c.fillStyle = '#c4b892'; c.fill(land, 'evenodd');
  maleStimmung(c, { zuege: g.zuege, umrisse: new Map(eigene.filter(([nr]) => gezaehlt.has(nr))) }, bezirke.map((b, i) => ({ ...b, zustimmung: ergebnis[i] })), px, p * 1.1);
  c.strokeStyle = 'rgba(43, 42, 36, 0.75)'; c.lineWidth = p * 0.2; c.stroke(zieheLinien(innere(g), px));
  c.strokeStyle = '#2b2a24'; c.lineWidth = p * 0.32; c.stroke(land);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  schriftplaetze(karte).forEach(([o], i) => {
    if (!o || !gezaehlt.has(i)) return;
    const text = `${ganzeProzent(ergebnis[i])} %`;
    c.font = `700 ${p * 2.2}px Georgia, "Times New Roman", serif`;
    const w = c.measureText(text).width / 2 + p * 0.6, h = p * 1.45;
    c.fillStyle = '#f6efdc'; c.strokeStyle = laune(ergebnis[i]) === 2 ? '#2f5d1f' : '#8b2a20'; c.lineWidth = p * 0.24;
    c.beginPath(); c.roundRect(px(o.x) - w, px(o.y) - h, w * 2, h * 2, p * 0.5); c.fill(); c.stroke();
    c.fillStyle = '#2b2a24'; c.fillText(text, px(o.x), px(o.y) + p * 0.12);
  });
  const z = l.getContext('2d')!;
  z.clearRect(0, 0, l.width, l.height);
  z.drawImage(blatt, links * p, oben * p, breite * p, hoehe * p, (l.width - breite * p) / 2, (l.height - hoehe * p) / 2, breite * p, hoehe * p);
}
