import type { Ware } from '../schnittstelle';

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
    case 'kohle':
      // Heller Rand, sonst verschwindet Kohle auf den dunklen Tafeln.
      c.strokeStyle = '#a9b4ba'; c.lineWidth = 1.5; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-7, 4); c.lineTo(-4, -3); c.lineTo(-0.4, -1.4); c.lineTo(1, -5); c.lineTo(5, -4); c.lineTo(7, 4); c.lineTo(0, 5.2); c.closePath(); c.stroke();
      v([[-7, 4], [-4, -3], [0, -1], [1, 5]], '#34383b');
      v([[-1, 5], [1, -5], [5, -4], [7, 4]], '#202325');
      v([[1, -5], [5, -4], [3, -0.5]], '#848d93');
      v([[-4, -3], [0, -1], [-3, 0.5]], '#6a7277');
      break;
    case 'getreide':
      c.strokeStyle = '#b98f3d'; c.lineWidth = 1.2;
      for (const x of [-3, 0, 3]) { c.beginPath(); c.moveTo(x * 0.4, 6.5); c.lineTo(x, -2); c.stroke(); }
      for (const x of [-3.4, 0, 3.4]) for (const y of [-6, -3.6, -1.2]) kreis(x + (y + 3.6) * 0.1 * Math.sign(x), y, 1.6, y === -6 ? '#f3dc96' : '#e0b954');
      v([[-2.6, 2], [2.6, 2], [2.4, 3.8], [-2.4, 3.8]], '#8c5a2b');
      break;
    case 'mehl':
      c.strokeStyle = '#8f7f5c'; c.lineWidth = 1.2; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-5, 6); c.lineTo(-6, 0); c.lineTo(-3.4, -4); c.lineTo(-2.6, -6.4); c.lineTo(2.6, -6.4); c.lineTo(3.4, -4); c.lineTo(6, 0); c.lineTo(5, 6); c.closePath(); c.stroke();
      v([[-5, 6], [-6, 0], [-3.4, -4], [3.4, -4], [6, 0], [5, 6]], '#ece2c8');
      v([[3.4, -4], [6, 0], [5, 6], [1.6, 6]], '#c2b491');
      v([[-3.4, -4], [-2.6, -6.4], [2.6, -6.4], [3.4, -4]], '#ffffff');
      kreis(-0.6, 1.4, 1.7, '#d9b35a');
      break;
    case 'vieh':
      // Kuhkopf von vorn, der ist auch ganz klein noch zu erkennen
      v([[-3.4, -4], [-5.2, -6.8], [-1.8, -5]], '#e9dcb8'); v([[3.4, -4], [5.2, -6.8], [1.8, -5]], '#e9dcb8');
      v([[-3, -3.8], [-7.4, -3.4], [-5.6, -0.8], [-3, -1.2]], '#6d402b'); v([[3, -3.8], [7.4, -3.4], [5.6, -0.8], [3, -1.2]], '#6d402b');
      v([[-3.8, -5], [3.8, -5], [4, 0], [2.8, 5], [-2.8, 5], [-4, 0]], '#8a5239');
      v([[-1.1, -5], [1.1, -5], [1.8, 3], [-1.8, 3]], '#f3ecdc');
      kreis(-2.5, -1.4, 0.8, '#1f1a17'); kreis(2.5, -1.4, 0.8, '#1f1a17');
      c.fillStyle = '#dda18d'; c.beginPath(); c.roundRect(-3.6, 2.4, 7.2, 4.4, 2); c.fill();
      kreis(-1.5, 4.5, 0.7, '#7c4a3d'); kreis(1.5, 4.5, 0.7, '#7c4a3d');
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

