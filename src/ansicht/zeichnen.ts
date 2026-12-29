import { GELAENDE, ROHSTOFF, WAREN, type GebaeudeAnsicht, type GebaeudeTyp, type Karte, type TraegerAnsicht } from '../schnittstelle';
import { FELD_BREITE, FELD_HOEHE, zuBild } from './iso';

const FARBE: Record<number, string> = {
  [GELAENDE.wasser]: '#245f86',
  [GELAENDE.strand]: '#d2be8a',
  [GELAENDE.gras]: '#6f9a4e',
  [GELAENDE.wald]: '#3d7344',
  [GELAENDE.gebirge]: '#8b8680',
  [GELAENDE.fluss]: '#3a84b0',
};

export function zeichneKarte(
  ctx: CanvasRenderingContext2D,
  karte: Karte,
  gebaeude: readonly GebaeudeAnsicht[],
  hover: { x: number; y: number } | null,
  hoverFarbe = '#f4efe6',
  traeger: readonly TraegerAnsicht[] = [],
): void {
  const felder = karte.breite * karte.breite;
  for (let summe = 0; summe <= (karte.breite - 1) * 2; summe++) {
    for (let x = 0; x < karte.breite; x++) {
      const y = summe - x;
      if (y < 0 || y >= karte.breite) continue;
      zeichneFeld(ctx, karte, x, y, felder);
    }
  }
  const figuren = [
    ...gebaeude.map(g => ({ tiefe: g.x + g.y, art: 'bau' as const, g })),
    ...traeger.map(t => ({ tiefe: t.x + t.y + 0.2, art: 'traeger' as const, t })),
  ].sort((a, b) => a.tiefe - b.tiefe);
  for (const figur of figuren) {
    if (figur.art === 'bau') zeichneGebaeude(ctx, figur.g);
    else zeichneTraeger(ctx, figur.t);
  }
  if (hover) zeichneHover(ctx, hover.x, hover.y, hoverFarbe);
}

function zeichneFeld(ctx: CanvasRenderingContext2D, karte: Karte, x: number, y: number, felder: number): void {
  const feld = y * karte.breite + x;
  if (feld < 0 || feld >= felder) return;
  const gelaende = karte.gelaende[feld] ?? GELAENDE.gras;
  const { sx, sy } = zuBild(x, y);
  const bruecke = karte.weg[feld] === 1 && gelaende === GELAENDE.fluss;
  fuelleRaute(ctx, sx, sy, FARBE[gelaende] ?? FARBE[GELAENDE.gras]);
  if (gelaende === GELAENDE.wasser || gelaende === GELAENDE.fluss) wellen(ctx, sx, sy, gelaende === GELAENDE.fluss);
  if (gelaende === GELAENDE.wald) baeume(ctx, sx, sy, x, y);
  if (gelaende === GELAENDE.gebirge) gipfel(ctx, sx, sy);
  if (karte.weg[feld] === 1 && !bruecke && gelaende !== GELAENDE.wasser) weg(ctx, sx, sy);
  if (bruecke) zeichneBruecke(ctx, sx, sy);
  const roh = karte.rohstoff[feld] ?? ROHSTOFF.keiner;
  if (roh === ROHSTOFF.erz) erz(ctx, sx, sy);
  if (roh === ROHSTOFF.oel) oel(ctx, sx, sy);
  if ((karte.besitz[feld] ?? -1) >= 0 && gelaende !== GELAENDE.wasser) {
    ctx.strokeStyle = 'rgba(47, 111, 159, 0.35)';
    ctx.lineWidth = 1;
    raute(ctx, sx, sy);
    ctx.stroke();
  }
}

const DACH: Partial<Record<GebaeudeTyp, string>> = {
  sitz: '#8d3b32',
  wohnhaus: '#b5683a',
  bauernhof: '#c4a15a',
  holzfaeller: '#6b4a2e',
  steinbruch: '#7d756c',
  erzmine: '#5c463c',
  oelfoerderung: '#3d3832',
  stahlwerk: '#6d7078',
  fabrik: '#4d6270',
  lagerhaus: '#8a6a3d',
  vorposten: '#3d5c78',
};

function zeichneGebaeude(ctx: CanvasRenderingContext2D, g: GebaeudeAnsicht): void {
  const { sx, sy } = zuBild(g.x, g.y);
  ctx.globalAlpha = g.bau ? 0.55 : 1;
  ctx.fillStyle = '#6d4c36';
  ctx.fillRect(sx - 12, sy - 22, 24, 18);
  ctx.fillStyle = DACH[g.typ] ?? '#8d3b32';
  ctx.beginPath();
  ctx.moveTo(sx - 15, sy - 20);
  ctx.lineTo(sx, sy - 34);
  ctx.lineTo(sx + 15, sy - 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f0e2c8';
  ctx.fillRect(sx - 3, sy - 14, 6, 10);
  ctx.globalAlpha = 1;
  if (g.bau) fortschritt(ctx, sx, sy, g.bau.fortschritt, g.bau.material);
}

function fortschritt(ctx: CanvasRenderingContext2D, sx: number, sy: number, bau: number, material: number): void {
  const breite = 28;
  const x = sx - breite / 2;
  const y = sy - 42;
  ctx.fillStyle = 'rgba(20, 28, 24, 0.75)';
  ctx.fillRect(x, y, breite, 7);
  ctx.fillStyle = '#d7c4a3';
  ctx.fillRect(x, y, breite * Math.max(0, Math.min(1, material)), 3);
  ctx.fillStyle = '#7dba6a';
  ctx.fillRect(x, y + 4, breite * Math.max(0, Math.min(1, bau)), 3);
}

function zeichneTraeger(ctx: CanvasRenderingContext2D, t: TraegerAnsicht): void {
  const { sx, sy } = zuBild(t.x, t.y);
  ctx.fillStyle = '#3a2a22';
  ctx.beginPath();
  ctx.ellipse(sx, sy - 2, 4, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e7c7a1';
  ctx.beginPath();
  ctx.arc(sx, sy - 10, 3, 0, Math.PI * 2);
  ctx.fill();
  if (t.last.length) {
    ctx.fillStyle = '#c4a15a';
    ctx.fillRect(sx + 3, sy - 8, 6, 5);
    ctx.fillStyle = '#1c2420';
    ctx.font = '8px sans-serif';
    ctx.fillText(WAREN[t.last[0].ware].name.slice(0, 1), sx + 4, sy - 4);
  }
}

function zeichneBruecke(ctx: CanvasRenderingContext2D, sx: number, sy: number): void {
  ctx.fillStyle = '#c4a574';
  ctx.beginPath();
  ctx.moveTo(sx, sy - 7);
  ctx.lineTo(sx + 18, sy);
  ctx.lineTo(sx, sy + 7);
  ctx.lineTo(sx - 18, sy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6d4e2e';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function zeichneHover(ctx: CanvasRenderingContext2D, x: number, y: number, farbe: string): void {
  const { sx, sy } = zuBild(x, y);
  ctx.strokeStyle = farbe;
  ctx.lineWidth = 1.5;
  raute(ctx, sx, sy);
  ctx.stroke();
}

function fuelleRaute(ctx: CanvasRenderingContext2D, sx: number, sy: number, farbe: string): void {
  ctx.fillStyle = farbe;
  raute(ctx, sx, sy);
  ctx.fill();
}

function raute(ctx: CanvasRenderingContext2D, sx: number, sy: number): void {
  ctx.beginPath();
  ctx.moveTo(sx, sy - FELD_HOEHE / 2);
  ctx.lineTo(sx + FELD_BREITE / 2, sy);
  ctx.lineTo(sx, sy + FELD_HOEHE / 2);
  ctx.lineTo(sx - FELD_BREITE / 2, sy);
  ctx.closePath();
}

function wellen(ctx: CanvasRenderingContext2D, sx: number, sy: number, fluss: boolean): void {
  ctx.strokeStyle = fluss ? 'rgba(220, 240, 255, 0.45)' : 'rgba(180, 220, 240, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx - 10, sy);
  ctx.quadraticCurveTo(sx - 4, sy - 3, sx + 2, sy);
  ctx.quadraticCurveTo(sx + 8, sy + 3, sx + 12, sy);
  ctx.stroke();
}

function baeume(ctx: CanvasRenderingContext2D, sx: number, sy: number, x: number, y: number): void {
  const versatz = ((x * 13 + y * 7) % 5) - 2;
  baum(ctx, sx - 8, sy + 2, 9);
  baum(ctx, sx + 7 + versatz, sy - 1, 11);
  baum(ctx, sx + versatz, sy + 4, 8);
}

function baum(ctx: CanvasRenderingContext2D, sx: number, sy: number, hoehe: number): void {
  ctx.fillStyle = '#5a3b24';
  ctx.fillRect(sx - 1, sy - 2, 2, 4);
  ctx.fillStyle = '#245c32';
  ctx.beginPath();
  ctx.moveTo(sx, sy - hoehe);
  ctx.lineTo(sx + 5, sy - 1);
  ctx.lineTo(sx - 5, sy - 1);
  ctx.closePath();
  ctx.fill();
}

function gipfel(ctx: CanvasRenderingContext2D, sx: number, sy: number): void {
  ctx.fillStyle = '#6f6b66';
  ctx.beginPath();
  ctx.moveTo(sx - 12, sy + 2);
  ctx.lineTo(sx - 2, sy - 14);
  ctx.lineTo(sx + 6, sy + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b7b2aa';
  ctx.beginPath();
  ctx.moveTo(sx - 2, sy - 14);
  ctx.lineTo(sx + 2, sy - 8);
  ctx.lineTo(sx - 6, sy - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7d7973';
  ctx.beginPath();
  ctx.moveTo(sx + 1, sy + 3);
  ctx.lineTo(sx + 10, sy - 8);
  ctx.lineTo(sx + 16, sy + 3);
  ctx.closePath();
  ctx.fill();
}

function weg(ctx: CanvasRenderingContext2D, sx: number, sy: number): void {
  ctx.fillStyle = '#b08958';
  ctx.beginPath();
  ctx.ellipse(sx, sy, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function erz(ctx: CanvasRenderingContext2D, sx: number, sy: number): void {
  ctx.fillStyle = '#5c463c';
  ctx.beginPath();
  ctx.moveTo(sx - 7, sy + 3);
  ctx.lineTo(sx - 3, sy - 5);
  ctx.lineTo(sx + 2, sy + 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a7060';
  ctx.beginPath();
  ctx.moveTo(sx, sy + 4);
  ctx.lineTo(sx + 5, sy - 3);
  ctx.lineTo(sx + 9, sy + 4);
  ctx.closePath();
  ctx.fill();
}

function oel(ctx: CanvasRenderingContext2D, sx: number, sy: number): void {
  ctx.fillStyle = '#1c1814';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 1, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d4b15a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sx + 6, sy + 2);
  ctx.lineTo(sx + 6, sy - 10);
  ctx.lineTo(sx + 11, sy - 7);
  ctx.stroke();
}
