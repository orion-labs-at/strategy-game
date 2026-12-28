import type { Ware } from '../werte/waren';
import { ton } from './farben';

/** Ware als kleines Bild, Mitte bei (0,0), etwa 14 Punkte groß. Für Träger und Anzeige dieselbe Zeichnung. */
export function zeichneWare(c: CanvasRenderingContext2D, ware: Ware): void {
  const v = (punkte: [number, number][], farbe: string) => {
    c.beginPath();
    punkte.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath();
    c.fillStyle = farbe;
    c.fill();
  };
  const kreis = (x: number, y: number, r: number, farbe: string) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = farbe; c.fill(); };
  switch (ware) {
    case 'holz':
      for (const [y, x] of [[3, 0], [-0.5, 1], [-4, 0]] as const) {
        c.fillStyle = y === -0.5 ? '#8a6238' : '#9c7144';
        c.beginPath(); c.roundRect(-7 + x, y - 1.8, 13, 3.6, 1.8); c.fill();
        kreis(5 + x, y, 1.8, '#e3c08a');
      }
      break;
    case 'stein':
      v([[-6, 4], [-6, -2], [-1, -5], [6, -3], [6, 3], [1, 6]], '#8f897d');
      v([[-6, -2], [-1, -5], [6, -3], [1, 0]], '#cbc4b5');
      v([[1, 0], [6, -3], [6, 3], [1, 6]], '#6e695f');
      break;
    case 'nahrung':
      v([[-5, 5.5], [-6, 0], [-3, -3], [3, -3], [6, 0], [5, 5.5]], '#d9b35a');
      v([[3, -3], [6, 0], [5, 5.5], [1, 5.5]], '#b98f3d');
      v([[-3, -3], [-4, -6], [0, -4.6], [4, -6], [3, -3]], '#ecd08b');
      c.strokeStyle = '#8c5a2b'; c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(-3.2, -3); c.lineTo(3.2, -3); c.stroke();
      break;
    case 'erz':
      v([[-7, 5], [-4, -1], [0, 1], [2, 5]], '#b05a30');
      v([[-1, 5], [1, -4], [5, -3], [7, 5]], '#8f4426');
      v([[1, -4], [5, -3], [3, 0]], '#e39a5c');
      v([[-4, -1], [0, 1], [-3, 2]], '#e39a5c');
      break;
    case 'oel':
      c.fillStyle = '#26282a';
      c.beginPath(); c.roundRect(-4.6, -6, 9.2, 12, 1.6); c.fill();
      c.fillStyle = '#4c5154'; c.fillRect(-3.4, -6, 2, 12);
      c.fillStyle = '#c2452f'; c.fillRect(-4.6, -1.8, 9.2, 3.4);
      c.fillStyle = '#6a7073'; c.beginPath(); c.ellipse(0, -5.8, 4.6, 1.5, 0, 0, Math.PI * 2); c.fill();
      break;
    case 'stahl':
      // Doppel-T-Träger
      v([[-7, 2], [4, -4], [7, -2.4], [-4, 3.8]], '#c3d0d8');
      v([[-7, 2], [-4, 3.8], [-4, 6.4], [-7, 4.6]], '#6b7b86');
      v([[-4, 3.8], [7, -2.4], [7, 0.2], [-4, 6.4]], '#8b9ca8');
      v([[-7, -2.6], [4, -8.4], [7, -6.8], [-4, -0.8]], '#dde6eb');
      v([[-4, -0.8], [7, -6.8], [7, -4.8], [-4, 1.2]], '#8b9ca8');
      break;
    case 'gueter':
      v([[-6, -2], [0, 1], [0, 7], [-6, 4]], '#c06a3c');
      v([[0, 1], [6, -2], [6, 4], [0, 7]], '#98502b');
      v([[-6, -2], [0, -5], [6, -2], [0, 1]], '#e09a63');
      v([[-1.4, -4.3], [1.4, -4.3], [1.6, 0.3], [-1.2, 0.4]], '#f3e6c4');
      break;
  }
}

/** Träger, Füße bei (0,0). `gang` zählt gelaufene Felder, `blick` ist 1 nach rechts und -1 nach links. */
export function zeichneTraeger(c: CanvasRenderingContext2D, farbe: string, gang: number, blick: number, ware: Ware | null, nr: number): void {
  const s = Math.sin(gang * 11), hub = Math.abs(Math.cos(gang * 11)) * 0.8;
  c.fillStyle = 'rgba(25,28,18,0.3)';
  c.beginPath(); c.ellipse(1.5, 0, 4.6, 1.9, 0, 0, Math.PI * 2); c.fill();
  c.save();
  c.scale(blick, 1);
  c.lineCap = 'round';
  c.strokeStyle = '#3a332b'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, -5 - hub); c.lineTo(s * 2.4, -0.2); c.moveTo(0, -5 - hub); c.lineTo(-s * 2.4, -0.2); c.stroke();
  c.translate(0, -hub);
  if (ware) {
    c.save(); c.translate(-3.6, -10); c.scale(0.62, 0.62); zeichneWare(c, ware); c.restore();
  }
  c.fillStyle = farbe;
  c.beginPath(); c.roundRect(-2.4, -11, 4.8, 6.6, 1.6); c.fill();
  c.fillStyle = ton(farbe, -0.3);
  c.fillRect(-2.4, -5.8, 4.8, 1.2);
  c.strokeStyle = ton(farbe, 0.15); c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(0.6, -9.6); c.lineTo(ware ? -1.6 : 0.6 - s * 2, ware ? -7.6 : -5.4); c.stroke();
  c.fillStyle = ['#e2b48c', '#c98f63', '#f0c9a4'][nr % 3];
  c.beginPath(); c.arc(0.4, -13, 2.3, 0, Math.PI * 2); c.fill();
  // Schiebermütze
  c.fillStyle = ['#4a4338', '#6b5a41', '#3d4a4c'][nr % 3];
  c.beginPath(); c.ellipse(0.4, -14.2, 2.7, 1.5, 0, Math.PI, 0); c.lineTo(3.9, -13.7); c.lineTo(-2.3, -13.7); c.closePath(); c.fill();
  c.restore();
}
