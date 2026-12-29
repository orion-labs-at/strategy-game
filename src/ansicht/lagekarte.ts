import { GELAENDE, ROHSTOFF, type GebaeudeTyp, type Karte, type Uebersicht } from '../schnittstelle';
import type { Kamera, Punkt } from './kamera';

const FARBE: Record<number, string> = {
  [GELAENDE.wasser]: '#7fa9b0', [GELAENDE.fluss]: '#6b9caa', [GELAENDE.strand]: '#e8d8ae',
  [GELAENDE.gras]: '#d9d3a6', [GELAENDE.wald]: '#a9b87c', [GELAENDE.gebirge]: '#b9ab93',
};
const VORKOMMENFARBE: Record<number, string> = { [ROHSTOFF.erz]: '#b0492a', [ROHSTOFF.oel]: '#6a3d7a', [ROHSTOFF.kohle]: '#1f2426' };
const ZEICHEN: Partial<Record<GebaeudeTyp, string>> = {
  sitz: 'R', wohnhaus: 'W', bauernhof: 'B', holzfaeller: 'H', steinbruch: 'S', erzmine: 'E', oelfoerderung: 'Ö', stahlwerk: 'St', fabrik: 'F', kraftwerk: 'K', flusskraftwerk: 'Fk', lagerhaus: 'L', vorposten: 'V',
  stadtkern: 'R', ruine: 'x', muehle: 'M', baeckerei: 'Bä', viehhof: 'Vh', schlachthof: 'Sh', zeche: 'Z',
};

/**
 * Flache Karte wie auf Papier. Klein in der Ecke, mit M groß über das ganze Bild.
 * Sie dreht sich mit der Kamera, damit oben immer oben ist.
 */
export class Lagekarte {
  gross = false;
  private readonly c: CanvasRenderingContext2D;
  private readonly papier = document.createElement('canvas');
  private stand = '';

  constructor(readonly leinwand: HTMLCanvasElement, private readonly kamera: Kamera) { this.c = leinwand.getContext('2d')!; }

  private male(karte: Karte, staat: number, farbe: string, p: number): void {
    const n = karte.breite, l = this.papier;
    l.width = l.height = n * p;
    const c = l.getContext('2d')!, feld = (f: number) => [(f % n) * p, Math.floor(f / n) * p] as const;
    for (let f = 0; f < n * n; f++) {
      const [x, y] = feld(f), g = karte.gelaende[f];
      c.fillStyle = FARBE[g];
      c.fillRect(x, y, p, p);
      if (this.gross && g === GELAENDE.wald) { c.fillStyle = '#74895a'; for (const [a, b] of [[0.3, 0.35], [0.7, 0.7]]) { c.beginPath(); c.arc(x + a * p, y + b * p, p * 0.17, 0, 7); c.fill(); } }
      if (this.gross && g === GELAENDE.gebirge) { c.strokeStyle = '#7d705c'; c.lineWidth = p * 0.09; c.beginPath(); c.moveTo(x + p * 0.15, y + p * 0.8); c.lineTo(x + p * 0.5, y + p * 0.2); c.lineTo(x + p * 0.85, y + p * 0.8); c.stroke(); }
      if (karte.besitz[f] === staat) { c.globalAlpha = 0.2; c.fillStyle = farbe; c.fillRect(x, y, p, p); c.globalAlpha = 1; }
      if (karte.weg[f]) { c.fillStyle = '#8a6a3f'; c.fillRect(x + p * 0.22, y + p * 0.22, p * 0.56, p * 0.56); }
      if (karte.rohstoff[f] && !karte.bebaut[f]) { c.fillStyle = VORKOMMENFARBE[karte.rohstoff[f]]; c.beginPath(); c.arc(x + p / 2, y + p / 2, p * 0.36, 0, 7); c.fill(); }
    }
    c.strokeStyle = farbe; c.lineWidth = Math.max(1.5, p * 0.16);
    const mein = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && karte.besitz[y * n + x] === staat;
    c.beginPath();
    for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) {
      if (mein(x, y) !== mein(x - 1, y)) { c.moveTo(x * p, y * p); c.lineTo(x * p, (y + 1) * p); }
      if (mein(x, y) !== mein(x, y - 1)) { c.moveTo(x * p, y * p); c.lineTo((x + 1) * p, y * p); }
    }
    c.stroke();
  }

  zeichne(karte: Karte, lage: Uebersicht): void {
    const { c, leinwand: l, gross } = this, dichte = Math.min(2, window.devicePixelRatio || 1);
    const w = gross ? window.innerWidth : 196, h = gross ? window.innerHeight : 140, n = karte.breite;
    if (l.width !== Math.round(w * dichte) || l.height !== Math.round(h * dichte)) { l.width = Math.round(w * dichte); l.height = Math.round(h * dichte); l.style.width = `${w}px`; l.style.height = `${h}px`; }
    const stand = `${lage.startwert}:${karte.stand}:${gross}`;
    if (stand !== this.stand) { this.stand = stand; this.male(karte, lage.staat.nr, lage.staat.farbe, gross ? 16 : 5); }
    c.setTransform(dichte, 0, 0, dichte, 0, 0);
    c.fillStyle = gross ? 'rgba(20, 31, 31, 0.97)' : '#1c2b2a';
    c.fillRect(0, 0, w, h);
    this.lage(w, h, n);
    c.imageSmoothingEnabled = gross;
    c.drawImage(this.papier, -0.5, -0.5, n, n);
    c.strokeStyle = '#101918'; c.lineWidth = 0.5; c.strokeRect(-0.5, -0.5, n, n);

    for (const g of lage.gebaeude) {
      const r = gross ? 0.62 : 1;
      c.fillStyle = g.bau ? '#e6b93a' : g.lage.art === 'problem' ? '#b8372d' : g.typ === 'sitz' ? lage.staat.farbe : '#2b2a24';
      c.beginPath(); c.arc(g.x, g.y, g.typ === 'sitz' ? r * 1.35 : r, 0, 7); c.fill();
      if (gross) {
        c.save(); c.translate(g.x, g.y); c.rotate(-this.winkel); c.scale(1, 1 / 0.62);
        c.fillStyle = g.bau ? '#2b2a24' : '#fff'; c.font = `700 ${g.typ === 'sitz' ? 1 : 0.72}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(ZEICHEN[g.typ] ?? '', 0, 0.04); c.restore();
      }
    }
    if (gross) {
      c.setTransform(dichte, 0, 0, dichte, 0, 0);
      this.legende(w, h);
      return;
    }
    const a = this.kamera.ausschnitt();
    c.strokeStyle = '#fff'; c.lineWidth = 0.75;
    c.beginPath(); a.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.stroke();
  }

  private legende(w: number, h: number): void {
    const c = this.c, punkte: [string, string][] = [[VORKOMMENFARBE[ROHSTOFF.kohle], 'Kohle'], [VORKOMMENFARBE[ROHSTOFF.erz], 'Erz'], [VORKOMMENFARBE[ROHSTOFF.oel], 'Öl'], ['#6b9caa', 'Fluss und Meer'], ['#a9b87c', 'Wald'], ['#b9ab93', 'Gebirge'], ['#e6b93a', 'im Bau'], ['#b8372d', 'steht still']];
    c.font = '14px Bahnschrift, "DIN Alternate", "Arial Narrow", Arial, sans-serif';
    c.textBaseline = 'middle'; c.textAlign = 'left';
    const breiten = punkte.map(([, t]) => c.measureText(t).width + 40);
    let x = (w - breiten.reduce((a, b) => a + b, 0)) / 2;
    punkte.forEach(([farbe, text], i) => {
      c.fillStyle = farbe; c.strokeStyle = '#a9b8b0'; c.lineWidth = 1;
      c.beginPath(); c.arc(x + 8, h - 44, 6, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#f0ead9'; c.fillText(text, x + 20, h - 43);
      x += breiten[i];
    });
    c.fillStyle = '#a9b8b0'; c.textAlign = 'center'; c.fillText('Klicke auf einen Ort, um hinzuspringen. M schließt die Karte.', w / 2, h - 18);
  }

  private get winkel(): number { return this.kamera.drehung; }

  /** Feld (0,0) bis (n,n) ins Bild legen: gedreht wie die Kamera und leicht gestaucht wie die Landschaft */
  private lage(w: number, h: number, n: number): void {
    const m = this.masse(w, h, n), c = this.c;
    c.translate(w / 2, h / 2);
    c.scale(m, m * 0.62);
    c.rotate(this.winkel);
    c.translate(-(n - 1) / 2, -(n - 1) / 2);
  }

  private masse(w: number, h: number, n: number): number {
    const spanne = n * (Math.abs(Math.sin(this.winkel)) + Math.abs(Math.cos(this.winkel)));
    return Math.min((w - 8) / spanne, (h - (this.gross ? 150 : 6)) / (spanne * 0.62));
  }

  /** Bildpunkt auf der Karte zu Feldkoordinaten */
  feldBei(sx: number, sy: number, n: number): Punkt {
    const r = this.leinwand.getBoundingClientRect(), w = r.width, h = r.height, m = this.masse(w, h, n);
    const x = (sx - r.left - w / 2) / m, y = (sy - r.top - h / 2) / (m * 0.62), s = Math.sin(-this.winkel), c = Math.cos(-this.winkel);
    return { x: x * c - y * s + (n - 1) / 2, y: x * s + y * c + (n - 1) / 2 };
  }
}
