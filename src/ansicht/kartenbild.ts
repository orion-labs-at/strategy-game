import {
  aufKarte, ertragAuf, feldAuf, FELDER, spalte, standortProblem, umkreis, zeile, type Bauvorschau, type Gebaeude, type Partie, type Traeger,
} from '../logik';
import { BAUREGELN, gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { GELAENDE, KARTENBREITE as N, ROHSTOFF } from '../werte/karte';
import { SPIELER, STAATEN } from '../werte/staaten';
import { TRAEGER } from '../werte/wirtschaft';
import { SCHRITT_SEKUNDEN } from '../werte/zeit';
import { Baukasten } from './baukasten';
import { Bildspeicher } from './bildspeicher';
import { durchsichtig, ton } from './farben';
import { zeichneTraeger } from './figuren';
import { BILDHOEHE, SCHLOTE, zeichneBaustelle, zeichneGebaeude } from './gebaeudebilder';
import { maleBoden, WASSER_TIEF, zeichneBoden } from './gelaende';
import { nachWelt, raute, vonWelt } from './iso';
import type { Kamera } from './kamera';
import { streu } from './muster';
import { zeichneFels, zeichneOel, zeichneWald } from './natur';

export interface Szene {
  partie: Partie;
  /** Spielsekunden seit dem letzten Rechenschritt, für fließende Bewegung */
  rest: number;
  /** Echte Sekunden, nur für Wasserglanz */
  uhr: number;
  schwebt: number;
  auswahl: number;
  bauTyp: GebaeudeTyp | null;
  vorschau: Bauvorschau | null;
  /** Felder, die ein Vorposten an dieser Stelle einbringen würde */
  neuland: number[];
}

const NEIN = '#d9482f', JA = '#f4e3a1';

/** Zeichnet die Karte. Liest den Spielstand nur, verändert ihn nie. */
export class Kartenbild {
  private bilder = new Bildspeicher();
  private boden: HTMLCanvasElement | null = null;
  private bodenVon: number[] | null = null;
  private grund = { bild: document.createElement('canvas'), stand: '', boden: null as HTMLCanvasElement | null };
  private felsstufe = new Uint8Array(FELDER);
  private linien = { stand: -1, partie: null as Partie | null, wege: new Path2D(), grenzen: [] as Path2D[] };
  private plaetze = { name: '', partie: null as Partie | null, felder: [] as [number, number][] };

  constructor(private c: CanvasRenderingContext2D, private kamera: Kamera) {}

  zeichne(s: Szene): void {
    const { c, kamera: k } = this, dpr = c.canvas.width / k.breite, p = s.partie;
    if (this.bodenVon !== p.rohstoff) this.richteEin(p);
    if (this.linien.stand !== p.kartenstand || this.linien.partie !== p) this.berechneLinien(p);

    const m = dpr * k.zoom, lage = [m, 0, 0, m, c.canvas.width / 2 - k.x * m, c.canvas.height / 2 - k.y * m] as const;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.grundbild(p, lage), 0, 0);
    c.setTransform(...lage);
    this.wasserglanz(p, s.uhr);
    if (s.bauTyp) this.bauplaetze(p, s.bauTyp);
    this.gelaendemarken(s);
    this.objekte(s, m);
    this.rauch(s);
    this.zeiger(s, m);
  }

  /** Boden, Wege und Grenzen als fertiges Bild. Neu nur, wenn sich Kamera oder Karte ändern. */
  private grundbild(p: Partie, lage: readonly [number, number, number, number, number, number]): HTMLCanvasElement {
    const { width, height } = this.c.canvas, { grund } = this, stand = [width, height, p.kartenstand, ...lage].join();
    if (grund.stand === stand && grund.boden === this.boden) return grund.bild;
    if (grund.bild.width !== width || grund.bild.height !== height) { grund.bild.width = width; grund.bild.height = height; }
    const c = grund.bild.getContext('2d', { alpha: false })!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = WASSER_TIEF;
    c.fillRect(0, 0, width, height);
    c.setTransform(...lage);
    zeichneBoden(c, this.boden!);
    this.wegeUndGrenzen(c, p);
    grund.stand = stand;
    grund.boden = this.boden;
    return grund.bild;
  }

  private richteEin(p: Partie): void {
    this.bodenVon = p.rohstoff;
    this.boden = maleBoden(p);
    const berg = (x: number, y: number) => aufKarte(x, y) && p.gelaende[feldAuf(x, y)] === GELAENDE.gebirge ? 1 : 0;
    for (let f = 0; f < FELDER; f++) {
      const x = spalte(f), y = zeile(f);
      const seiten = berg(x + 1, y) + berg(x - 1, y) + berg(x, y + 1) + berg(x, y - 1);
      const ecken = berg(x + 1, y + 1) + berg(x - 1, y - 1) + berg(x + 1, y - 1) + berg(x - 1, y + 1);
      this.felsstufe[f] = seiten === 4 && ecken >= 3 ? 2 : seiten >= 2 ? 1 : 0;
    }
  }

  /* ---------- Boden ---------- */

  private berechneLinien(p: Partie): void {
    const wege = new Path2D();
    for (const g of Object.values(p.gebaeude)) {
      const punkte = g.pfad.map(f => nachWelt(spalte(f), zeile(f)));
      if (punkte.length < 2) continue;
      wege.moveTo(punkte[0].x, punkte[0].y);
      for (let i = 1; i < punkte.length - 1; i++) {
        const a = punkte[i], b = punkte[i + 1];
        wege.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
      }
      const ende = punkte[punkte.length - 1];
      wege.lineTo(ende.x, ende.y);
    }
    const grenzen = STAATEN.map(() => new Path2D()), r = 0.44;
    for (let f = 0; f < FELDER; f++) {
      const staat = p.besitz[f];
      if (staat < 0) continue;
      const x = spalte(f), y = zeile(f);
      const seite = (dx: number, dy: number) => {
        const n = aufKarte(x + dx, y + dy) ? feldAuf(x + dx, y + dy) : -1;
        // Die Küste ist Grenze genug.
        if (n < 0 || p.besitz[n] === staat || p.gelaende[n] === GELAENDE.wasser) return;
        const a = nachWelt(x + dx * r + dy * 0.5, y + dy * r + dx * 0.5), b = nachWelt(x + dx * r - dy * 0.5, y + dy * r - dx * 0.5);
        grenzen[staat].moveTo(a.x, a.y);
        grenzen[staat].lineTo(b.x, b.y);
      };
      seite(1, 0); seite(-1, 0); seite(0, 1); seite(0, -1);
    }
    this.linien = { stand: p.kartenstand, partie: p, wege, grenzen };
  }

  private wegeUndGrenzen(c: CanvasRenderingContext2D, p: Partie): void {
    c.lineCap = c.lineJoin = 'round';
    p.staaten.forEach(({ nr }) => {
      const farbe = STAATEN[nr].farbe, linie = this.linien.grenzen[nr];
      c.strokeStyle = durchsichtig(farbe, 0.2); c.lineWidth = 11; c.stroke(linie);
      c.strokeStyle = ton(farbe, 0.12); c.lineWidth = 2.6; c.stroke(linie);
    });
    c.strokeStyle = 'rgba(94,78,46,0.55)'; c.lineWidth = 9.5; c.stroke(this.linien.wege);
    c.strokeStyle = '#cbb582'; c.lineWidth = 7; c.stroke(this.linien.wege);
    c.strokeStyle = 'rgba(233,217,170,0.55)'; c.lineWidth = 2.4; c.stroke(this.linien.wege);
  }

  private wasserglanz(p: Partie, uhr: number): void {
    const c = this.c;
    c.strokeStyle = '#d6ebe2';
    c.lineWidth = 1;
    c.lineCap = 'round';
    this.sichtbar(4, 4, (x, y, f) => {
      if (p.gelaende[f] !== GELAENDE.wasser) return;
      const z = streu(x, y, 5);
      if (z > 0.3) return;
      const a = Math.sin(uhr * 0.7 + z * 60) * 0.5;
      if (a <= 0) return;
      const m = nachWelt(x, y), dx = (z * 97 % 1 - 0.5) * 30, l = 4 + (z * 31 % 1) * 6;
      c.globalAlpha = a * 0.55;
      c.beginPath();
      c.moveTo(m.x + dx - l, m.y);
      c.quadraticCurveTo(m.x + dx, m.y - 2.4, m.x + dx + l, m.y);
      c.stroke();
    });
    c.globalAlpha = 1;
  }

  /** Beim Bauen: Alle geeigneten Felder sind markiert, bessere kräftiger. */
  private bauplaetze(p: Partie, typ: GebaeudeTyp): void {
    const name = `${typ}:${p.kartenstand}`;
    if (this.plaetze.name !== name || this.plaetze.partie !== p) {
      const felder: [number, number][] = [];
      for (let f = 0; f < FELDER; f++) if (p.besitz[f] === SPIELER && !standortProblem(p, SPIELER, typ, f)) felder.push([f, ertragAuf(p, typ, f)]);
      this.plaetze = { name, partie: p, felder };
    }
    const c = this.c;
    for (const [f, ertrag] of this.plaetze.felder) {
      raute(c, spalte(f), zeile(f), 2.2);
      c.fillStyle = durchsichtig(JA, 0.1 + Math.min(1, ertrag) * 0.34);
      c.fill();
    }
    const gesucht = gebaeudeWerte(typ).standort?.quelle;
    if (gesucht === 'erz' || gesucht === 'oel') this.markiereRohstoff(p, ROHSTOFF[gesucht]);
  }

  private markiereRohstoff(p: Partie, art: number): void {
    const c = this.c;
    this.sichtbar(4, 4, (x, y, f) => {
      if (p.rohstoff[f] !== art) return;
      raute(c, x, y, 1);
      c.strokeStyle = art === ROHSTOFF.erz ? '#ff9a4d' : '#c9b6ff';
      c.lineWidth = 2;
      c.stroke();
    });
  }

  /** Arbeitsumkreis, Weg und Rahmen für Auswahl und Bauvorschau */
  private gelaendemarken(s: Szene): void {
    const c = this.c, p = s.partie, g = p.gebaeude[s.auswahl];
    const zeigeUmkreis = (typ: GebaeudeTyp, feld: number) => {
      const w = gebaeudeWerte(typ), radius = w.standort ? BAUREGELN.standortRadius : 0;
      if (!radius) return;
      umkreis(feld, radius, f => {
        if (f === feld) return;
        raute(c, spalte(f), zeile(f), 1.4);
        c.strokeStyle = 'rgba(255,250,225,0.4)';
        c.lineWidth = 1;
        c.stroke();
      });
    };
    const zeigeWeg = (pfad: number[], farbe: string) => {
      c.beginPath();
      pfad.forEach((f, i) => { const m = nachWelt(spalte(f), zeile(f)); if (i) c.lineTo(m.x, m.y); else c.moveTo(m.x, m.y); });
      c.setLineDash([5, 5]);
      c.strokeStyle = farbe;
      c.lineWidth = 2.4;
      c.stroke();
      c.setLineDash([]);
    };
    if (g && !s.bauTyp) {
      zeigeUmkreis(g.typ, g.feld);
      if (g.pfad.length > 1) zeigeWeg(g.pfad, 'rgba(255,250,225,0.9)');
      raute(c, spalte(g.feld), zeile(g.feld), -1);
      c.strokeStyle = '#fff6d6';
      c.lineWidth = 2.6;
      c.stroke();
    }
    if (s.bauTyp && s.schwebt >= 0) {
      for (const f of s.neuland) {
        raute(c, spalte(f), zeile(f), 1);
        c.fillStyle = durchsichtig(STAATEN[SPIELER].farbe, 0.42);
        c.fill();
      }
      zeigeUmkreis(s.bauTyp, s.schwebt);
      if (s.vorschau?.pfad) zeigeWeg(s.vorschau.pfad, s.vorschau.grund ? NEIN : '#fff6d6');
    }
  }

  /* ---------- Alles, was steht oder geht ---------- */

  /** Ruft f für sichtbare Felder auf, von hinten nach vorn. Ränder in Weltpunkten. */
  private sichtbar(oben: number, unten: number, f: (x: number, y: number, feld: number) => void, nachReihe?: (reihe: number) => void): void {
    const k = this.kamera, a = k.schirmZuWelt(0, 0), b = k.schirmZuWelt(k.breite, k.hoehe);
    const s0 = Math.max(0, Math.floor((a.y - oben) / 16) - 1), s1 = Math.min(2 * N - 2, Math.ceil((b.y + unten) / 16) + 1);
    for (let s = s0; s <= s1; s++) {
      const x0 = Math.max(0, s - N + 1, Math.floor((a.x / 32 + s) / 2 - 1)), x1 = Math.min(N - 1, s, Math.ceil((b.x / 32 + s) / 2 + 1));
      for (let x = x0; x <= x1; x++) f(x, s - x, feldAuf(x, s - x));
      nachReihe?.(s);
    }
  }

  private objekte(s: Szene, schaerfe: number): void {
    const { c, bilder } = this, p = s.partie, reihen = new Map<number, (() => void)[]>();
    for (const t of Object.values(p.traeger)) this.ordneTraegerEin(t, s.rest, reihen);
    this.sichtbar(20, 84, (x, y, f) => {
      const m = nachWelt(x, y), g = p.gebaeude[p.bebaut[f]];
      if (g) { this.gebaeude(g, m.x, m.y, s, schaerfe); return; }
      const variante = Math.floor(streu(x, y) * 8);
      if (p.gelaende[f] === GELAENDE.wald && !p.weg[f]) bilder.zeichne(c, `wald${variante}`, m.x, m.y, schaerfe, k => zeichneWald(k, variante));
      else if (p.gelaende[f] === GELAENDE.gebirge) {
        const stufe = this.felsstufe[f], erz = p.rohstoff[f] === ROHSTOFF.erz;
        bilder.zeichne(c, `fels${variante}${stufe}${erz}`, m.x, m.y, schaerfe, k => zeichneFels(k, variante, stufe, erz));
      } else if (p.rohstoff[f] === ROHSTOFF.oel && !p.weg[f]) bilder.zeichne(c, `oel${variante}`, m.x, m.y, schaerfe, k => zeichneOel(k, variante));
    }, reihe => reihen.get(reihe)?.forEach(zeichne => zeichne()));
  }

  private gebaeude(g: Gebaeude, x: number, y: number, s: Szene, schaerfe: number): void {
    const c = this.c, farbe = STAATEN[g.staat].farbe, variante = g.nr % 3;
    if (g.bau || (g.typ === 'oelfoerderung' && g.imGang)) {
      const zeit = s.partie.takt * SCHRITT_SEKUNDEN + s.rest;
      c.save();
      c.translate(x, y);
      if (g.bau) zeichneBaustelle(c, g.typ, () => zeichneGebaeude(c, g.typ, farbe, variante), g.bau.zeit / gebaeudeWerte(g.typ).bauzeit, g.bau.geliefert / g.bau.gesamt);
      else zeichneGebaeude(c, g.typ, farbe, variante, zeit + g.nr);
      c.restore();
      return;
    }
    this.bilder.zeichne(c, `${g.typ}${farbe}${variante}`, x, y, schaerfe, k => zeichneGebaeude(k, g.typ, farbe, variante));
  }

  private ordneTraegerEin(t: Traeger, rest: number, reihen: Map<number, (() => void)[]>): void {
    const ende = t.pfad.length - 1, pos = Math.min(ende, t.pos + TRAEGER.tempo * rest);
    // Am Anfang und Ende steht er schon im Gebäude. Bei Nachbarhäusern bliebe sonst nichts von ihm zu sehen.
    const innen = ende < 2 ? 0.3 : 0.44, sicht = Math.min(1, (pos - innen) / 0.16, (ende - pos - innen) / 0.16);
    if (sicht <= 0) return;
    const i = Math.min(ende - 1, Math.floor(pos)), f = pos - i;
    const richtung = (k: number) => {
      const j = Math.min(ende - 1, Math.max(0, k)), a = t.pfad[j], b = t.pfad[j + 1];
      return { x: spalte(b) - spalte(a), y: zeile(b) - zeile(a) };
    };
    const jetzt = richtung(i), nachbar = richtung(f < 0.5 ? i - 1 : i + 1), w = Math.abs(f - 0.5);
    // Rechts gehen: So kommen sich zwei Träger auf demselben Weg nicht ins Gehege.
    const dx = jetzt.x + (nachbar.x - jetzt.x) * w, dy = jetzt.y + (nachbar.y - jetzt.y) * w;
    const x = spalte(t.pfad[i]) + jetzt.x * f - dy * 0.1, y = zeile(t.pfad[i]) + jetzt.y * f + dx * 0.1;
    const m = nachWelt(x, y), reihe = Math.floor(x + y + 0.12), c = this.c;
    if (!reihen.has(reihe)) reihen.set(reihe, []);
    reihen.get(reihe)!.push(() => {
      c.save();
      c.globalAlpha = sicht;
      c.translate(m.x, m.y);
      zeichneTraeger(c, STAATEN[t.staat].farbe, pos, jetzt.x - jetzt.y >= 0 ? 1 : -1, t.last[0]?.ware ?? null, t.nr);
      c.restore();
    });
  }

  private rauch(s: Szene): void {
    const c = this.c, zeit = s.partie.takt * SCHRITT_SEKUNDEN + s.rest, b = new Baukasten(c);
    for (const g of Object.values(s.partie.gebaeude)) {
      const schlote = SCHLOTE[g.typ];
      if (!schlote || g.bau || !g.imGang) continue;
      const m = nachWelt(spalte(g.feld), zeile(g.feld));
      schlote.forEach(([u, v, h], n) => {
        const [x, y] = b.ort(u, v, h);
        for (let i = 0; i < 7; i++) {
          const t = (zeit * 0.16 + i / 7 + n * 0.31 + streu(g.nr, i)) % 1;
          c.fillStyle = `rgba(${g.typ === 'stahlwerk' ? '96,88,82' : '150,144,136'},${0.42 * (1 - t) * Math.min(1, t * 8)})`;
          c.beginPath();
          c.arc(m.x + x + t * 17 + Math.sin(t * 7 + i) * 2, m.y + y - t * 34, 2.2 + t * 7, 0, Math.PI * 2);
          c.fill();
        }
      });
    }
  }

  /* ---------- Mauszeiger ---------- */

  private zeiger(s: Szene, schaerfe: number): void {
    if (s.schwebt < 0) return;
    const c = this.c, x = spalte(s.schwebt), y = zeile(s.schwebt), m = nachWelt(x, y);
    if (!s.bauTyp) {
      raute(c, x, y, 0.5);
      c.strokeStyle = 'rgba(255,250,225,0.75)';
      c.lineWidth = 1.5;
      c.stroke();
      return;
    }
    const typ = s.bauTyp, gut = !s.vorschau?.grund, farbe = STAATEN[SPIELER].farbe;
    raute(c, x, y);
    c.fillStyle = durchsichtig(gut ? JA : NEIN, 0.42);
    c.fill();
    c.strokeStyle = gut ? '#fff6d6' : NEIN;
    c.lineWidth = 2.4;
    c.stroke();
    c.globalAlpha = gut ? 0.88 : 0.45;
    this.bilder.zeichne(c, `${typ}${farbe}0`, m.x, m.y, schaerfe, k => zeichneGebaeude(k, typ, farbe));
    c.globalAlpha = 1;
    if (!gut) {
      // Rot allein reicht nicht: Ein Kreuz erkennt auch, wer Farben schlecht unterscheidet.
      const h = m.y - BILDHOEHE[typ] - 12;
      c.beginPath(); c.arc(m.x, h, 8, 0, Math.PI * 2); c.fillStyle = NEIN; c.fill();
      c.beginPath(); c.moveTo(m.x - 3.4, h - 3.4); c.lineTo(m.x + 3.4, h + 3.4); c.moveTo(m.x + 3.4, h - 3.4); c.lineTo(m.x - 3.4, h + 3.4);
      c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.lineCap = 'round'; c.stroke();
    }
  }

  /** Feld unter einem Bildschirmpunkt oder -1. Trifft auch hohe Gebäude an ihrer Wand. */
  feldUnter(sx: number, sy: number, partie: Partie, genau: boolean): number {
    const w = this.kamera.schirmZuWelt(sx, sy), t = vonWelt(w.x, w.y), x = Math.round(t.x), y = Math.round(t.y);
    if (!genau) for (let vor = 2; vor > 0; vor--) {
      // Gebäude ragen nach oben über die Felder dahinter.
      const gx = x + vor, gy = y + vor, g = aufKarte(gx, gy) ? partie.gebaeude[partie.bebaut[feldAuf(gx, gy)]] : undefined;
      if (!g) continue;
      const m = nachWelt(gx, gy);
      if (Math.abs(w.x - m.x) < 20 && m.y - w.y < BILDHOEHE[g.typ] * 0.8) return g.feld;
    }
    return aufKarte(x, y) ? feldAuf(x, y) : -1;
  }
}
