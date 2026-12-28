import { ton } from './farben';
import { streu } from './muster';

/** Ein Waldfeld: mehrere Bäume, von hinten nach vorn. Mitte des Feldes ist (0,0). */
export function zeichneWald(c: CanvasRenderingContext2D, variante: number): void {
  const z = (i: number, k: number) => streu(variante, i, k + 40);
  const baeume = Array.from({ length: 5 }, (_, i) => {
    const winkel = (i / 5) * Math.PI * 2 + z(i, 1) * 1.1, r = 0.16 + z(i, 2) * 0.2;
    const u = Math.cos(winkel) * r, v = Math.sin(winkel) * r;
    return { x: (u - v) * 32, y: (u + v) * 16, tanne: z(i, 3) < (variante % 3 === 0 ? 0.3 : 0.75), g: 0.8 + z(i, 4) * 0.45, f: z(i, 5) };
  }).sort((a, b) => a.y - b.y);
  for (const b of baeume) (b.tanne ? tanne : laubbaum)(c, b.x, b.y, b.g, b.f);
}

function stamm(c: CanvasRenderingContext2D, x: number, y: number, h: number, g: number): void {
  c.fillStyle = 'rgba(28,34,22,0.25)';
  c.beginPath();
  c.ellipse(x + 4 * g, y - 0.5, 8 * g, 3.4 * g, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#5d4630';
  c.fillRect(x - 1.1 * g, y - h, 2.2 * g, h);
}

function tanne(c: CanvasRenderingContext2D, x: number, y: number, g: number, f: number): void {
  const farbe = f < 0.5 ? '#3d5f3c' : '#476a40';
  stamm(c, x, y, 5 * g, g);
  for (let i = 0; i < 3; i++) {
    const unten = y - (4 + i * 6) * g, b = (8 - i * 1.9) * g, spitze = unten - 11 * g;
    c.fillStyle = ton(farbe, 0.08 + i * 0.05);
    c.beginPath(); c.moveTo(x, spitze); c.lineTo(x - b, unten); c.quadraticCurveTo(x, unten + 2.6 * g, x, unten + 2 * g); c.closePath(); c.fill();
    c.fillStyle = ton(farbe, -0.2);
    c.beginPath(); c.moveTo(x, spitze); c.lineTo(x + b, unten); c.quadraticCurveTo(x, unten + 2.6 * g, x, unten + 2 * g); c.closePath(); c.fill();
  }
}

function laubbaum(c: CanvasRenderingContext2D, x: number, y: number, g: number, f: number): void {
  const farbe = f < 0.4 ? '#6b8640' : f < 0.8 ? '#5b7b3d' : '#8a8f45';
  stamm(c, x, y, 8 * g, g);
  const ball = (dx: number, dy: number, r: number, t: number) => {
    c.fillStyle = ton(farbe, t);
    c.beginPath(); c.arc(x + dx * g, y + dy * g, r * g, 0, Math.PI * 2); c.fill();
  };
  ball(2.2, -11, 6.6, -0.28);
  ball(-2.6, -11.5, 6.2, -0.1);
  ball(0.4, -15, 6, 0.02);
  ball(-2, -15.8, 3.8, 0.2);
}

/** Ein Gebirgsfeld. `stufe` 0 bis 2: je tiefer im Gebirge, desto höher. */
export function zeichneFels(c: CanvasRenderingContext2D, variante: number, stufe: number, erz: boolean): void {
  const z = (i: number, k: number) => streu(variante, i, k + 90);
  const hoch = [13, 24, 36][stufe], gipfel = stufe === 0 ? 3 : 2 + (variante % 2);
  const spitzen = Array.from({ length: gipfel }, (_, i) => {
    const winkel = (i / gipfel) * Math.PI * 2 + z(i, 1) * 1.6, r = stufe === 0 ? 0.24 : 0.17;
    const u = Math.cos(winkel) * r, v = Math.sin(winkel) * r;
    return { x: (u - v) * 32, y: (u + v) * 16 + 3, h: hoch * (0.65 + z(i, 2) * 0.45), b: 13 + stufe * 4 + z(i, 3) * 5 };
  }).sort((a, b) => a.y - b.y);
  const farbe = ['#a0988a', '#968e80', '#a59c8b'][variante % 3];

  for (const [i, s] of spitzen.entries()) {
    const knick = (z(i, 4) - 0.5) * 5, sx = s.x + knick, sy = s.y - s.h;
    const links: [number, number][] = [[sx, sy], [s.x - s.b * 0.42, s.y - s.h * 0.5], [s.x - s.b, s.y + 1], [s.x - s.b * 0.2, s.y + 6], [s.x + 1, s.y - s.h * 0.38]];
    const rechts: [number, number][] = [[sx, sy], [s.x + 1, s.y - s.h * 0.38], [s.x - s.b * 0.2, s.y + 6], [s.x + s.b * 0.55, s.y + 5], [s.x + s.b, s.y + 0.5], [s.x + s.b * 0.5, s.y - s.h * 0.45]];
    vieleck(c, links, ton(farbe, 0.13));
    vieleck(c, rechts, ton(farbe, -0.24));
    vieleck(c, [[sx, sy], [s.x - s.b * 0.42, s.y - s.h * 0.5], [s.x - s.b * 0.12, s.y - s.h * 0.46]], ton(farbe, 0.32));
    vieleck(c, [[s.x + 1, s.y - s.h * 0.38], [s.x + s.b * 0.55, s.y + 5], [s.x - s.b * 0.2, s.y + 6]], ton(farbe, -0.36));
    if (stufe === 2) vieleck(c, [[sx, sy], [sx - s.b * 0.17, sy + s.h * 0.17], [sx - 1, sy + s.h * 0.13], [sx + s.b * 0.16, sy + s.h * 0.2]], '#eceade');
    if (erz) for (let k = 0; k < 3; k++) {
      // Rostrote Adern machen Erz auch von Weitem erkennbar.
      const ax = s.x + (z(i, 6 + k) - 0.6) * s.b * 1.1, ay = s.y - s.h * (0.08 + z(i, 9 + k) * 0.4), g = 2.6 + z(i, 12 + k) * 2;
      vieleck(c, [[ax - g, ay], [ax - g * 0.2, ay - g * 1.1], [ax + g, ay - g * 0.2], [ax + g * 0.3, ay + g * 0.7]], '#c2632f');
      vieleck(c, [[ax - g * 0.5, ay - g * 0.1], [ax - g * 0.1, ay - g * 0.8], [ax + g * 0.4, ay - g * 0.3]], '#e59a55');
    }
  }
}

function vieleck(c: CanvasRenderingContext2D, punkte: [number, number][], farbe: string): void {
  c.beginPath();
  punkte.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath();
  c.fillStyle = farbe;
  c.fill();
}

/** Ölfeld: glänzende Lachen mit Schlieren */
export function zeichneOel(c: CanvasRenderingContext2D, variante: number): void {
  for (let i = 0; i < 3; i++) {
    const x = (streu(variante, i, 1) - 0.5) * 30, y = (streu(variante, i, 2) - 0.5) * 13, r = 6 + streu(variante, i, 3) * 5;
    c.fillStyle = '#1d1a17';
    c.beginPath(); c.ellipse(x, y, r, r * 0.46, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = ['#7d6fa8', '#5f9aa0', '#b08a4e'][i];
    c.lineWidth = 1;
    c.beginPath(); c.ellipse(x - r * 0.15, y - r * 0.08, r * 0.55, r * 0.2, -0.2, Math.PI * 0.9, Math.PI * 1.9); c.stroke();
  }
}
