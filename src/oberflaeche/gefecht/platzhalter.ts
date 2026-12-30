import type { Grafikstufe } from '../../ansicht/grafikstufen';
import { granaten, REICHWEITE, stadtansicht, stadtzustand, verbandsansichten, zone, type Befehlsart, type Ereignis, type Punkt, type Schlacht, type Seite } from '../../schlachtsicht';
import { maleBarrikade, maleStadt } from './skizze';
import { ARTBILD, FARBE } from './zeichen';

/* Flacher Ersatz für das Bild, solange es fehlt. Form nach der Verabredung mit `ansicht/schlacht`. Bleibt nicht im Spiel. */

export type Pfeil = { art: Befehlsart; wege: readonly { nr: number; punkte: readonly Punkt[] }[]; ziel: Punkt; text: string; geht: boolean };
export interface Schlachtauftrag {
  schlacht: Schlacht; wir: Seite; rest: number; sekunden: number; uhr: number; auswahl: readonly number[];
  zeiger?: { verband?: number; stelle?: number; feld?: number } | null; pfeil?: Pfeil | null; rahmen?: readonly [number, number, number, number] | null;
  zeigt?: 'aufstellung' | 'deckung' | 'reichweite' | null; zieht?: { nr: number; feld: number; geht: boolean } | null; ruhig: boolean;
}
const SCHILD = { breit: 62, hoch: 26 };

export class Schlachtbuehne {
  readonly leinwand = document.createElement('canvas');
  readonly zaehler = { aufrufe: 0, dreiecke: 0 };
  private readonly c = this.leinwand.getContext('2d')!;
  private readonly plan = document.createElement('canvas');
  private readonly stadt;
  private x: number; private y: number; private winkel: number; private mass = 22;
  private ziel: Punkt | null = null;
  private schilder: { nr: number; x: number; y: number }[] = [];
  private stand = '';

  constructor(wurzel: HTMLElement, private readonly k: Schlacht, private readonly wir: Seite, readonly wahl: { grafik: Grafikstufe; tagnacht?: boolean; schrift: number }) {
    this.stadt = stadtansicht(k);
    this.x = this.y = this.winkel = 0;
    wurzel.append(this.leinwand);
    this.blick.zuAnfang(); this.groesse();
  }
  readonly blick = {
    schiebe: (dx: number, dy: number): void => { this.ziel = null; const [a, b] = this.dreh(dx, dy, -1); this.x += a / this.mass; this.y += b / this.mass; this.halte(); },
    drehe: (dx: number): void => { this.winkel += dx * 0.005; },
    zoome: (schritte: number, x: number, y: number): void => { const vor = this.ort(x, y); this.mass = Math.max(11, Math.min(60, this.mass * 1.12 ** schritte)); const nach = this.ort(x, y); this.x += vor[0] - nach[0]; this.y += vor[1] - nach[1]; this.halte(); },
    fahreZu: (ort: Punkt, sofort = false): void => { this.ziel = ort; if (sofort) { [this.x, this.y] = ort; this.ziel = null; } },
    zuAnfang: (): void => { this.winkel = this.wir ? 0 : Math.PI; this.x = 29.5; this.y = this.wir ? 26 : 13; this.mass = 22; this.ziel = null; },
    ausschnitt: (): Punkt[] => { const b = this.leinwand.clientWidth, h = this.leinwand.clientHeight; return [this.ort(0, 0), this.ort(b, 0), this.ort(b, h), this.ort(0, h)]; },
  };
  private halte(): void { this.x = Math.max(0, Math.min(this.stadt.breite, this.x)); this.y = Math.max(0, Math.min(this.stadt.hoehe, this.y)); }
  private dreh(x: number, y: number, s: 1 | -1): Punkt { const c = Math.cos(this.winkel), i = Math.sin(this.winkel) * s; return [x * c - y * i, x * i + y * c]; }
  private ort(x: number, y: number): Punkt { const [a, b] = this.dreh(x - this.leinwand.clientWidth / 2, y - this.leinwand.clientHeight / 2, -1); return [this.x + a / this.mass, this.y + b / this.mass]; }
  private bild([x, y]: Punkt): Punkt { const [a, b] = this.dreh((x - this.x) * this.mass, (y - this.y) * this.mass, 1); return [a + this.leinwand.clientWidth / 2, b + this.leinwand.clientHeight / 2]; }

  treffer(x: number, y: number): { feld: number | null; ort: Punkt | null; verband: number | null; stelle: number | null } {
    const ort = this.ort(x, y), fx = Math.round(ort[0]), fy = Math.round(ort[1]), drin = fx >= 0 && fy >= 0 && fx < this.stadt.breite && fy < this.stadt.hoehe;
    const schild = [...this.schilder].reverse().find(s => Math.abs(s.x - x) < SCHILD.breit / 2 && Math.abs(s.y - y) < SCHILD.hoch / 2);
    const nah = schild ?? verbandsansichten(this.k, this.wir).find(v => Math.hypot(v.lage[0] - ort[0], v.lage[1] - ort[1]) < 1.1), stelle = this.stadt.stellen.find(s => s.felder.some(p => Math.hypot(p[0] - ort[0], p[1] - ort[1]) < 1));
    return { feld: drin ? fy * this.stadt.breite + fx : null, ort: drin ? ort : null, verband: nah?.nr ?? null, stelle: stelle?.nr ?? null };
  }
  imRahmen([x, y, b, h]: readonly [number, number, number, number]): number[] { return verbandsansichten(this.k, this.wir).filter(v => { const [a, c] = this.bild(v.lage); return v.deiner && v.haltung !== 'ergeben' && a >= x && a <= x + b && c >= y && c <= y + h; }).map(v => v.nr); }
  ereignisse(_: readonly Ereignis[], __: number): void {}

  zeichne(a: Schlachtauftrag): void {
    const { c, k, wir } = this, dichte = devicePixelRatio || 1, zustand = stadtzustand(k, wir), stand = `${zustand.haeuser.join('')}${zustand.bruecke}`;
    if (this.ziel) { const [x, y] = this.ziel, t = a.ruhig ? 1 : 0.12; this.x += (x - this.x) * t; this.y += (y - this.y) * t; if (Math.hypot(x - this.x, y - this.y) < 0.05) this.ziel = null; }
    if (stand !== this.stand) { this.stand = stand; this.plan.width = this.stadt.breite * 24; this.plan.height = this.stadt.hoehe * 24; const p = this.plan.getContext('2d')!; p.scale(24, 24); p.translate(0.5, 0.5); maleStadt(p, this.stadt, o => o, zustand); }
    c.setTransform(dichte, 0, 0, dichte, 0, 0); c.fillStyle = '#5c6f62'; c.fillRect(0, 0, this.leinwand.clientWidth, this.leinwand.clientHeight);
    c.save(); c.translate(this.leinwand.clientWidth / 2, this.leinwand.clientHeight / 2); c.rotate(this.winkel); c.scale(this.mass, this.mass); c.translate(-this.x, -this.y);
    c.drawImage(this.plan, -0.5, -0.5, this.stadt.breite, this.stadt.hoehe);
    if (a.zeigt === 'aufstellung') { c.fillStyle = 'rgba(79,143,202,0.16)'; zone(k, wir).forEach((an, f) => { if (an) c.fillRect(f % this.stadt.breite - 0.5, Math.floor(f / this.stadt.breite) - 0.5, 1, 1); }); if (wir) for (const s of this.stadt.stellen) { c.strokeStyle = FARBE.gewaehlt; c.lineWidth = a.zeiger?.stelle === s.nr ? 0.3 : 0.12; for (const [x, y] of s.felder) c.strokeRect(x - 0.45, y - 0.45, 0.9, 0.9); } }
    c.fillStyle = 'rgba(90,70,50,0.7)'; for (const f of zustand.schutt) c.fillRect(f % this.stadt.breite - 0.35, Math.floor(f / this.stadt.breite) - 0.35, 0.7, 0.7);
    for (const b of zustand.barrikaden) { const { felder } = this.stadt.stellen[b.stelle]; for (const p of felder) maleBarrikade(c, p, 0.4); }
    for (const g of granaten(k, wir)) { c.strokeStyle = g.in ? '#fff' : '#d5451f'; c.lineWidth = 0.15; c.beginPath(); c.arc(g.feld % this.stadt.breite, Math.floor(g.feld / this.stadt.breite), g.in ? 0.4 + g.in : 0.8, 0, 7); c.stroke(); }
    c.restore();
    this.schilder = [];
    for (const v of verbandsansichten(k, wir)) {
      const ort: Punkt = a.zieht?.nr === v.nr ? [a.zieht.feld % this.stadt.breite, Math.floor(a.zieht.feld / this.stadt.breite)] : [v.vorher[0] + (v.lage[0] - v.vorher[0]) * a.rest, v.vorher[1] + (v.lage[1] - v.vorher[1]) * a.rest], [x, y] = this.bild(ort), an = a.auswahl.includes(v.nr);
      c.globalAlpha = v.gesehenVor ? 0.45 : 1;
      if (v.feuertAuf) { const [zx, zy] = this.bild(v.feuertAuf); c.strokeStyle = v.deiner ? FARBE.wirHell : FARBE.dieHell; c.lineWidth = 1.5; c.setLineDash([4, 10]); c.lineDashOffset = -a.sekunden * 60; c.beginPath(); c.moveTo(x, y); c.lineTo(zx, zy); c.stroke(); c.setLineDash([]); }
      if (an && (a.zeigt === 'reichweite' || a.zeigt === 'aufstellung' && v.art === 'artillerie')) { c.strokeStyle = FARBE.gewaehlt; c.lineWidth = 2; c.beginPath(); c.arc(x, y, REICHWEITE[v.art] * this.mass, 0, 7); c.stroke(); }
      c.fillStyle = v.deiner ? FARBE.wir : FARBE.die; c.beginPath(); if (v.deiner) c.rect(x - 7, y - 7, 14, 14); else { c.moveTo(x, y - 10); c.lineTo(x + 10, y); c.lineTo(x, y + 10); c.lineTo(x - 10, y); } c.fill(); if (a.zieht?.nr === v.nr && !a.zieht.geht) { c.strokeStyle = '#d5451f'; c.lineWidth = 3; c.stroke(); }
      const sy = y - 30; c.fillStyle = 'rgba(16,25,24,0.92)'; c.fillRect(x - 31, sy - 13, 62, 26); c.strokeStyle = an ? FARBE.gewaehlt : a.zeiger?.verband === v.nr ? '#fff' : v.deiner ? FARBE.wir : FARBE.die; c.lineWidth = an ? 3 : 1.5; c.strokeRect(x - 31, sy - 13, 62, 26);
      c.save(); c.translate(x - 28, sy - 8); c.scale(0.9, 0.9); c.fillStyle = v.deiner ? FARBE.wirHell : FARBE.dieHell; c.fill(new Path2D(ARTBILD[v.art]), 'evenodd'); c.restore();
      c.fillStyle = '#f0ead9'; c.fillRect(x - 3, sy - 7, 30 * v.staerke / 100, 6); if (v.moral !== null) { c.fillStyle = v.moral < 30 ? '#ff8a6b' : '#e6b93a'; c.fillRect(x - 3, sy + 2, 30 * v.moral / 100, 4); }
      if (v.haltung === 'ergeben') { c.fillStyle = '#fff'; c.fillRect(x + 8, y - 16, 12, 8); }
      if (an && v.weg.length) { c.strokeStyle = 'rgba(140,192,238,0.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); for (const p of v.weg) c.lineTo(...this.bild(p)); c.stroke(); }
      c.globalAlpha = 1; this.schilder.push({ nr: v.nr, x, y: sy });
    }
    if (a.pfeil) { const p = a.pfeil; c.strokeStyle = c.fillStyle = p.geht ? FARBE.gewaehlt : '#b9b2a2'; c.lineWidth = 4; c.setLineDash(p.art === 'umgehen' ? [12, 8] : p.art === 'unterstuetzen' ? [2, 9] : []); for (const w of p.wege) { c.beginPath(); w.punkte.forEach((o, i) => c[i ? 'lineTo' : 'moveTo'](...this.bild(o))); c.stroke(); } c.setLineDash([]); const [x, y] = this.bild(p.ziel); c.beginPath(); c.arc(x, y, 8, 0, 7); c.stroke(); this.schrift(p.text, x + 14, y - 14); }
    if (a.rahmen) { c.strokeStyle = FARBE.gewaehlt; c.lineWidth = 1.5; c.strokeRect(...a.rahmen as [number, number, number, number]); }
  }
  private schrift(t: string, x: number, y: number): void { const { c } = this; c.font = '600 14px Arial'; const b = c.measureText(t).width + 14; c.fillStyle = 'rgba(16,25,24,0.92)'; c.fillRect(x, y - 12, b, 24); c.fillStyle = '#f0ead9'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t, x + 7, y); }
  groesse(): void { const d = devicePixelRatio || 1; this.leinwand.width = this.leinwand.clientWidth * d; this.leinwand.height = this.leinwand.clientHeight * d; }
  weg(): void { this.leinwand.remove(); this.plan.width = 0; }
}
