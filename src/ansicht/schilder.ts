import type { GebaeudeAnsicht, TraegerAnsicht, Uebersicht, Ware } from '../schnittstelle';
import type { Bauten } from './bauten';
import type { Kamera } from './kamera';
import type { Leben } from './leben';
import { zeichneWare } from './warenbilder';

interface Gewinn { x: number; y: number; h: number; ware: Ware; menge: number; alter: number }

/**
 * Flache 2D-Ebene über der 3D-Welt: Fortschritt, Warnungen und gelieferte Waren.
 * Schrift und Zeichen bleiben dadurch in jeder Entfernung scharf und gleich groß.
 */
export class Schilder {
  private readonly c: CanvasRenderingContext2D;
  private gewinne: Gewinn[] = [];
  private vorher = new Map<number, TraegerAnsicht>();
  private takt = '';

  constructor(private readonly leinwand: HTMLCanvasElement, private readonly kamera: Kamera, private readonly bauten: Bauten, private readonly leben: Leben) {
    this.c = leinwand.getContext('2d')!;
  }

  leere(): void { this.gewinne = []; this.vorher.clear(); }

  zeichne(lage: Uebersicht, hoehen: (g: GebaeudeAnsicht) => number, auswahl: number, sekunden: number): void {
    const { c, kamera: k, leinwand: l } = this, dichte = Math.min(2, window.devicePixelRatio || 1);
    if (l.width !== Math.round(k.breite * dichte) || l.height !== Math.round(k.hoehe * dichte)) { l.width = Math.round(k.breite * dichte); l.height = Math.round(k.hoehe * dichte); }
    c.setTransform(dichte, 0, 0, dichte, 0, 0);
    c.clearRect(0, 0, k.breite, k.hoehe);
    const mass = k.massstab, gr = Math.max(0.72, Math.min(1.15, mass / 48));

    if (mass < 40) for (const t of lage.traeger) {
      if (!t.last.length) continue;
      const p = k.aufSchirm(t.x, this.leben.hoehe(t.x, t.y) + 0.5, t.y);
      this.marke(p.x, p.y, 8 * Math.max(0.8, gr), 'rgba(239, 230, 205, 0.95)', () => { c.scale(0.7 * Math.max(0.8, gr), 0.7 * Math.max(0.8, gr)); zeichneWare(c, t.last[0].ware); });
    }

    for (const g of lage.gebaeude) {
      const p = k.aufSchirm(g.x, hoehen(g) + (g.bau ? Math.max(0.55, this.bauten.hoehe(g.typ)) : this.bauten.hoehe(g.typ)) + 0.1, g.y);
      if (!p.vorn || p.x < -60 || p.y < -60 || p.x > k.breite + 60 || p.y > k.hoehe + 60) continue;
      if (g.bau) this.baustelle(p.x, p.y, g.bau.material, g.bau.fortschritt, gr);
      else if (g.lage.art === 'problem') this.warnung(p.x, p.y - 8, gr);
      if (g.nr === auswahl) this.name(p.x, p.y - (g.bau ? 26 : g.lage.art === 'problem' ? 30 : 8) * gr, g.name);
    }
    this.sammle(lage);
    this.steige(sekunden);
  }

  /** Pfeil über dem empfohlenen Bauplatz. Er bleibt auch über dichtem Wald sichtbar. */
  hierhin(x: number, y: number, uhr: number): void {
    const p = this.kamera.aufSchirm(x, this.leben.hoehe(x, y) + 0.9, y), c = this.c;
    if (!p.vorn) return;
    c.save();
    c.translate(p.x, p.y - 4 - 4 * Math.sin(uhr * 4));
    c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = 'rgba(16, 25, 24, 0.9)'; c.fillStyle = '#e6b93a';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(-15, -17); c.lineTo(-6, -17); c.lineTo(-6, -36); c.lineTo(6, -36); c.lineTo(6, -17); c.lineTo(15, -17); c.closePath();
    c.stroke(); c.fill();
    c.restore();
  }

  private marke(x: number, y: number, r: number, farbe: string, f: () => void): void {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.fillStyle = 'rgba(16, 25, 24, 0.35)'; c.beginPath(); c.arc(0, 1.5, r + 1, 0, Math.PI * 2); c.fill();
    c.fillStyle = farbe; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
    f();
    c.restore();
  }

  /** Zwei Balken: oben angekommenes Material, unten geleistete Arbeit */
  private baustelle(x: number, y: number, material: number, fortschritt: number, gr: number): void {
    const c = this.c, w = 46 * gr, h = 5 * gr;
    c.fillStyle = 'rgba(16, 25, 24, 0.88)';
    c.beginPath(); c.roundRect(x - w / 2 - 3, y - h * 2 - 6, w + 6, h * 2 + 8, 4); c.fill();
    for (const [i, wert, farbe] of [[0, material, '#d8c49a'], [1, fortschritt, '#e6b93a']] as const) {
      const yy = y - h * 2 - 3 + i * (h + 2);
      c.fillStyle = '#41544f'; c.fillRect(x - w / 2, yy, w, h);
      c.fillStyle = farbe; c.fillRect(x - w / 2, yy, w * Math.min(1, wert), h);
    }
  }

  private warnung(x: number, y: number, gr: number): void {
    this.marke(x, y, 10 * gr, '#b8372d', () => {
      const c = this.c;
      c.scale(gr, gr); c.fillStyle = '#fff';
      c.fillRect(-1.6, -6, 3.2, 7.4); c.beginPath(); c.arc(0, 4.6, 1.8, 0, Math.PI * 2); c.fill();
    });
  }

  private name(x: number, y: number, text: string): void {
    const c = this.c;
    c.font = '600 14px Bahnschrift, "DIN Alternate", "Arial Narrow", Arial, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const w = c.measureText(text).width;
    c.fillStyle = 'rgba(16, 25, 24, 0.9)'; c.beginPath(); c.roundRect(x - w / 2 - 8, y - 20, w + 16, 22, 4); c.fill();
    c.fillStyle = '#f0ead9'; c.fillText(text, x, y - 4);
  }

  /** Hat ein Träger gerade am Lager abgeliefert, steigt dort die Menge auf. */
  private sammle(lage: Uebersicht): void {
    const takt = `${lage.zeit.monat}:${lage.zeit.anteil}`;
    if (takt === this.takt) return;
    this.takt = takt;
    const jetzt = new Map(lage.traeger.map(t => [t.nr, t]));
    for (const [nr, alt] of this.vorher) {
      const neu = jetzt.get(nr);
      if (alt.zweck !== 'betrieb' || !alt.zumLager || !alt.last.length || (neu && neu.zumLager)) continue;
      alt.last.forEach((l, i) => this.gewinne.push({ x: alt.x, y: alt.y, h: 0.7 + i * 0.25, ware: l.ware, menge: l.menge, alter: 0 }));
    }
    this.vorher = jetzt;
  }

  private steige(sekunden: number): void {
    const c = this.c;
    this.gewinne = this.gewinne.filter(g => (g.alter += sekunden) < 1.8);
    for (const g of this.gewinne) {
      const p = this.kamera.aufSchirm(g.x, this.leben.hoehe(g.x, g.y) + g.h, g.y), y = p.y - g.alter * 26;
      c.save();
      c.globalAlpha = Math.min(1, (1.8 - g.alter) * 2);
      c.font = '700 16px Bahnschrift, "DIN Alternate", "Arial Narrow", Arial, sans-serif';
      c.textAlign = 'right'; c.textBaseline = 'middle';
      c.lineWidth = 4; c.strokeStyle = 'rgba(16, 25, 24, 0.8)'; c.lineJoin = 'round';
      c.strokeText(`+${g.menge}`, p.x, y); c.fillStyle = '#f7f0dc'; c.fillText(`+${g.menge}`, p.x, y);
      c.translate(p.x + 12, y); c.scale(1.05, 1.05); zeichneWare(c, g.ware);
      c.restore();
    }
  }
}
