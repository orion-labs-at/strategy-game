import { ganzeProzent, type GebaeudeAnsicht, type Karte, type TraegerAnsicht, type Uebersicht, type Ware } from '../schnittstelle';
import type { Bauten } from './bauten';
import { schriftplaetze } from './grenzen';
import type { Kamera, Punkt } from './kamera';
import type { Leben } from './leben';
import { launenfarbe, laune, zeichneGesicht } from './stimmungsbild';
import { zeichneWare } from './warenbilder';

interface Gewinn { x: number; y: number; /** Zeile, wenn an einem Ort mehrere zugleich aufsteigen */ zeile: number; ware: Ware; menge: number; alter: number }
/** Rechteck auf dem Bildschirm, x und y sind die Mitte */
export interface Kasten { x: number; y: number; w: number; h: number }
/** Ein gezeichnetes Schild, das auf Klicks hört: eine Stadt oder das Podest der Gegenseite mit ihrem Feld oder ein Bezirk mit seiner Nummer */
export type Schild = Kasten & ({ art: 'stadt' | 'gegner'; feld: number } | { art: 'bezirk'; nr: number });
/** Was gerade zu sehen sein soll */
export interface Sicht {
  auswahl: number; sekunden: number; stimmung: boolean;
  /** Beim Bauen treten die Ortsschilder zurück, und der empfohlene Platz bleibt ganz frei. */
  baut: boolean; empfohlen: number;
  /** Flächen, die von Fenstern der Oberfläche verdeckt sind */
  verdeckt: readonly Kasten[];
  /** Hohes neben den Häusern, etwa der große Zwerg. Ortsschilder decken es nicht zu. */
  hohes?: readonly { x: number; y: number; fuss: number; hoehe: number; breite: number }[];
  /** Ankündigung über dem Podest der Gegenseite */
  rede?: { feld: number; text: string; farbe: string } | null;
  /** Der Krieg malt zuerst. Seine Tafeln bleiben frei, und wo er einen Ort beschriftet, steht kein zweites Schild. */
  krieg?: { male(c: CanvasRenderingContext2D): readonly Kasten[]; traegt(x: number, y: number): boolean } | null;
}
const SCHRIFT = 'Bahnschrift, "DIN Alternate", "Arial Narrow", Arial, sans-serif', DUNKEL = 'rgba(16, 25, 24, 0.9)';

const ueberdeckt = (a: Kasten, b: Kasten): number => Math.max(0, Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2)) * Math.max(0, Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2));

/**
 * Sucht für ein Schild einen freien Platz. `orte` sind mögliche Mitten, die beste zuerst, `letzte` ist die Wahl vom vorigen Bild.
 * Ist keiner frei, rückt es Schritt für Schritt weiter weg.
 */
export function freierPlatz(w: number, h: number, orte: readonly Punkt[], belegt: readonly Kasten[], letzte = 0): { kasten: Kasten; wahl: number } {
  const passt = (k: Kasten) => belegt.every(b => !ueberdeckt(k, b)), nr = [letzte, ...orte.keys()];
  for (const i of nr) { const k = { ...orte[i] ?? orte[0], w, h }; if (passt(k)) return { kasten: k, wahl: i < orte.length ? i : 0 }; }
  for (let ring = 1; ring < 14; ring++) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const k = { x: orte[0].x + dx * ring * w * 0.3, y: orte[0].y + dy * ring * h * 0.6, w, h };
    if (passt(k)) return { kasten: k, wahl: 0 };
  }
  return { kasten: { ...orte[0], w, h }, wahl: 0 };
}

/** Ab diesem Anteil hinter Fenstern oder außerhalb des Bildes steht ein Ortsschild nicht mehr da. */
const HALB_WEG = 0.25, halbWeg = (k: Kasten, decke: readonly Kasten[]): boolean => decke.reduce((s, d) => s + ueberdeckt(k, d), 0) > k.w * k.h * HALB_WEG;
/** Der Platz für ein Ortsschild. Es weicht Fenstern zu einer anderen Seite seiner Stadt aus. Geht das nicht, darf ein Eckchen verdeckt sein, sonst bleibt es weg. */
export function ortsplatz(w: number, h: number, orte: readonly Punkt[], belegt: readonly Kasten[], decke: readonly Kasten[], letzte = 0): { kasten: Kasten; wahl: number } | null {
  const alles = [...belegt, ...decke], frei = (i: number): boolean => !!orte[i] && alles.every(b => !ueberdeckt({ ...orte[i], w, h }, b)), i = [letzte, ...orte.keys()].find(frei);
  if (i !== undefined) return { kasten: { ...orte[i], w, h }, wahl: i };
  const q = freierPlatz(w, h, orte, belegt, letzte);
  return halbWeg(q.kasten, decke) ? null : q;
}
/** Vier Kästen rund um das Bild: Was dort läge, sieht niemand. */
const ringsum = (b: number, h: number): Kasten[] => [[-b / 2, h / 2], [b * 1.5, h / 2], [b / 2, -h / 2], [b / 2, h * 1.5]].map(([x, y], i) => ({ x, y, w: i < 2 ? b : b * 3, h }));

export interface Hinweis extends Punkt { ware: Ware | null; zahl: number }
/** Gleiche Hinweise, die näher als `abstand` Bildpunkte beieinanderliegen, werden zu einem mit Zahl. Danach stoßen sich verschiedene höchstens zweimal zur Seite. */
export function buendle(alle: readonly { x: number; y: number; ware: Ware | null }[], abstand: number, breite: number): Hinweis[] {
  const buendel: (Hinweis & { sx: number; sy: number })[] = [];
  for (const h of alle) {
    const b = buendel.find(b => b.ware === h.ware && Math.hypot(b.x - h.x, b.y - h.y) < abstand);
    if (b) { b.zahl++; b.sx += h.x; b.sy += h.y; b.x = b.sx / b.zahl; b.y = b.sy / b.zahl; } else buendel.push({ ...h, zahl: 1, sx: h.x, sy: h.y });
  }
  const frei: Hinweis[] = [];
  for (const { x, y, ware, zahl } of buendel.sort((a, b) => b.zahl - a.zahl)) {
    for (const versatz of [0, breite, -breite, 2 * breite]) if (!frei.some(f => Math.abs(f.x - x - versatz) < breite * 0.98 && Math.abs(f.y - y) < breite * 0.98)) { frei.push({ x: x + versatz, y, ware, zahl }); break; }
  }
  return frei;
}

/**
 * Flache 2D-Ebene über der 3D-Welt: Städtenamen, Bezirke, Fortschritt, Warnungen und gelieferte Waren.
 * Schrift und Zeichen bleiben dadurch in jeder Entfernung scharf und gleich groß.
 */
export class Schilder {
  private readonly c: CanvasRenderingContext2D;
  private gewinne: Gewinn[] = [];
  private vorher = new Map<number, TraegerAnsicht>();
  private takt = '';
  private plaetze: { fuer: readonly number[]; orte: Punkt[][] } | null = null;
  /** Welche Seite der Stadt das Schild zuletzt hatte. So springt es beim Schieben der Karte nicht hin und her. */
  private readonly wahl = new Map<string, number>();
  private wahlBei = 0;
  /** Was im letzten Bild zu sehen war, für Klicks */
  private schilder: Schild[] = [];

  constructor(private readonly leinwand: HTMLCanvasElement, private readonly kamera: Kamera, private readonly bauten: Bauten, private readonly leben: Leben) {
    this.c = leinwand.getContext('2d')!;
  }

  /** Das Schild an dieser Stelle oder null */
  unter(sx: number, sy: number): Schild | null { return this.schilder.find(s => Math.abs(sx - s.x) <= s.w / 2 && Math.abs(sy - s.y) <= s.h / 2) ?? null; }

  zeichne(lage: Uebersicht, karte: Karte, hoehen: (g: GebaeudeAnsicht) => number, { auswahl, sekunden, stimmung, baut, empfohlen, verdeckt, hohes = [], rede, krieg }: Sicht): void {
    this.schilder = [];
    const { c, kamera: k, leinwand: l } = this, dichte = Math.min(2, window.devicePixelRatio || 1);
    if (l.width !== Math.round(k.breite * dichte) || l.height !== Math.round(k.hoehe * dichte)) { l.width = Math.round(k.breite * dichte); l.height = Math.round(k.hoehe * dichte); }
    c.setTransform(dichte, 0, 0, dichte, 0, 0);
    c.clearRect(0, 0, k.breite, k.hoehe);
    const mass = k.massstab, gr = Math.max(0.72, Math.min(1.15, mass / 48)), belegt: Kasten[] = [...krieg?.male(c) ?? []], tafeln = [...belegt], frei = (x: number, y: number): boolean => tafeln.every(t => Math.abs(t.x - x) > t.w / 2 + 12 || Math.abs(t.y - y) > t.h / 2 + 12), hinweise: { x: number; y: number; ware: Ware | null }[] = [];

    if (mass < 44 && mass > 30 && !stimmung) for (const t of lage.traeger) {
      if (!t.last.length) continue;
      const p = k.aufSchirm(t.x, this.leben.hoehe(t.x, t.y) + 0.5, t.y); if (!frei(p.x, p.y)) continue;
      this.marke(p.x, p.y, 8 * Math.max(0.8, gr), 'rgba(239, 230, 205, 0.95)', () => { c.scale(0.7 * Math.max(0.8, gr), 0.7 * Math.max(0.8, gr)); zeichneWare(c, t.last[0].ware); });
    }

    let gewaehlt: (() => void) | null = null;
    for (const g of lage.gebaeude) {
      if (stimmung && g.nr !== auswahl) continue;
      const hoch = this.bauten.hoehe(g), p = k.aufSchirm(g.x, hoehen(g) + (g.bau ? Math.max(0.55, hoch) : hoch) + 0.1, g.y);
      if (!p.vorn || p.x < -60 || p.y < -60 || p.x > k.breite + 60 || p.y > k.hoehe + 60) continue;
      if (g.bau && !stimmung) { if (mass > 13 && frei(p.x, p.y - 8)) this.baustelle(p.x, p.y, g.bau.material, g.bau.fortschritt, mass > 24 ? gr : 0.5); }
      else if (g.lage.art === 'problem' && frei(p.x, p.y - 8)) hinweise.push({ x: p.x, y: p.y - 8, ware: g.lage.fehlt ?? null });
      // Städte tragen ihren Namen schon auf dem Ortsschild.
      if (g.nr === auswahl && !karte.staedte.some(s => Math.hypot(s.x - g.x, s.y - g.y) < 1)) gewaehlt = () => this.name(p.x, p.y - (g.bau ? 26 : g.lage.art === 'problem' ? 34 : 8) * gr, g.name);
    }
    // Weit weg rücken gleiche Hinweise zusammen, bleiben aber so groß, dass man das Zeichen erkennt.
    const r = Math.max(10.5, 13 * gr);
    if (!stimmung) for (const h of buendle(hinweise, mass > 40 ? r * 1.6 : r * 3.4, r * 2.15)) {
      this.hinweis(h, r);
      belegt.push({ x: h.x, y: h.y, w: r * 2.3, h: r * 2.3 });
    }
    if (karte.staedte.length) {
      if (Math.abs(Math.log(mass / (this.wahlBei || 1))) > 0.2) { this.wahl.clear(); this.wahlBei = mass; }
      // Kein Schild darf eine andere Stadt verdecken, sonst hält man es für ihren Namen.
      for (const s of karte.staedte) { const p = k.aufSchirm(s.x, this.leben.hoehe(s.x, s.y) + 0.3, s.y); belegt.push({ x: p.x, y: p.y, w: mass * 0.9, h: mass * 0.8 }); }
      if (baut && empfohlen >= 0) { const n = karte.breite, x = empfohlen % n, y = Math.floor(empfohlen / n), p = k.aufSchirm(x, this.leben.hoehe(x, y), y); belegt.push({ x: p.x, y: p.y - 14, w: Math.max(40, mass * 1.3), h: Math.max(60, mass * 1.3) }); }
      // In der Stimmungsebene zählen die Bezirke. Ihre Schilder suchen zuerst einen Platz, und keins steckt hinter einem Fenster.
      if (stimmung) this.bezirke(lage, karte, true, belegt, verdeckt);
      c.globalAlpha = baut ? 0.5 : 1;
      for (const o of hohes) { const u = k.aufSchirm(o.x, o.fuss, o.y), p = k.aufSchirm(o.x, o.fuss + o.hoehe, o.y); if (u.vorn) belegt.push({ x: u.x, y: (u.y + p.y) / 2, w: o.breite * mass, h: u.y - p.y }); }
      const decke = [...verdeckt, ...ringsum(k.breite, k.hoehe)];
      this.staedte(krieg ? karte.staedte.filter(s => !krieg.traegt(s.x, s.y)) : karte.staedte, mass, belegt, decke);
      c.globalAlpha = 1;
      if (rede && !stimmung && !baut && mass > 15) this.ankuendigung(rede, karte.breite, mass, belegt, decke);
      if (!stimmung && k.weite > 0.6) this.bezirke(lage, karte, false, belegt, verdeckt);
    }
    gewaehlt?.();
    this.sammle(lage);
    this.steige(sekunden, !!krieg);
  }

  /* ---------- Orte ---------- */

  /** Gelbe Ortsschilder. Sie weichen Hinweisen, Fenstern und einander aus, die Hauptstadt zuerst. */
  private staedte(staedte: Karte['staedte'], mass: number, belegt: Kasten[], decke: readonly Kasten[]): void {
    const { c, kamera: k } = this, px = Math.round(Math.max(12, Math.min(15, 10 + mass / 14)));
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const s of staedte) {
      const boden = this.leben.hoehe(s.x, s.y), p = k.aufSchirm(s.x, boden, s.y), oben = k.aufSchirm(s.x, boden + 1.3, s.y);
      if (!p.vorn || p.x < -80 || p.y < -60 || p.x > k.breite + 80 || p.y > k.hoehe + 60) continue;
      c.font = `700 ${s.sitz ? px + 1 : px}px ${SCHRIFT}`;
      const stern = s.sitz ? px * 1.15 : 0, w = c.measureText(s.name).width + 14 + stern, h = px + 8, unten = mass * 0.42 + h * 0.75;
      const orte = [{ x: p.x, y: p.y + unten }, { x: p.x, y: oben.y - h * 0.8 }, { x: p.x + mass * 0.7 + w / 2, y: p.y }, { x: p.x - mass * 0.7 - w / 2, y: p.y }, { x: p.x + w * 0.55, y: p.y + unten + h }, { x: p.x - w * 0.55, y: p.y + unten + h }];
      // Bonn und Köln liegen eng beieinander: Jedes Schild bleibt bei seiner eigenen Stadt.
      const andere = staedte.filter(t => t !== s).map(t => k.aufSchirm(t.x, this.leben.hoehe(t.x, t.y), t.y));
      const eigen = orte.filter(o => andere.every(t => Math.hypot(t.x - o.x, t.y - o.y) > Math.hypot(p.x - o.x, p.y - o.y)));
      const platz = ortsplatz(w + 4, h + 4, eigen.length ? eigen : orte, belegt, decke, this.wahl.get(s.name));
      if (!platz) continue;
      const { kasten: q, wahl } = platz;
      this.wahl.set(s.name, wahl);
      belegt.push(q);
      this.schilder.push({ ...q, art: 'stadt', feld: s.feld });
      const x = q.x - w / 2, y = q.y - h / 2;
      c.fillStyle = 'rgba(16, 25, 24, 0.4)'; c.beginPath(); c.roundRect(x - 1, y + 1.5, w + 2, h + 1, 4); c.fill();
      c.fillStyle = '#e9c65a'; c.beginPath(); c.roundRect(x, y, w, h, 3.5); c.fill();
      c.strokeStyle = '#23241f'; c.lineWidth = 1.3; c.beginPath(); c.roundRect(x + 1.6, y + 1.6, w - 3.2, h - 3.2, 2.5); c.stroke();
      c.fillStyle = '#1d1e1a'; c.fillText(s.name, q.x + stern / 2, q.y + 0.5);
      if (s.sitz) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = px * (i % 2 ? 0.2 : 0.46); c.lineTo(x + 5 + stern / 2 + Math.cos(a) * rr, q.y + Math.sin(a) * rr); } c.closePath(); c.fill(); }
    }
  }

  /** Zettel an einer Schnur über dem Podest. Er sieht nach Papier aus, damit ihn niemand für ein Ortsschild hält. */
  private ankuendigung({ feld, text, farbe }: NonNullable<Sicht['rede']>, breite: number, mass: number, belegt: Kasten[], decke: readonly Kasten[]): void {
    const { c, kamera: k } = this, x = feld % breite, y = Math.floor(feld / breite), boden = this.leben.hoehe(x, y), p = k.aufSchirm(x, boden, y), oben = k.aufSchirm(x, boden + 0.85, y);
    if (!p.vorn || p.x < -90 || p.y < -60 || p.x > k.breite + 90 || p.y > k.hoehe + 60) return;
    c.font = `700 13px ${SCHRIFT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
    const w = c.measureText(text).width + 22, h = 23, platz = ortsplatz(w + 4, h + 4, [{ x: p.x, y: oben.y - h * 0.6 }, { x: p.x, y: p.y + mass * 0.5 + h * 0.6 }, { x: p.x + mass * 0.6 + w / 2, y: p.y }, { x: p.x - mass * 0.6 - w / 2, y: p.y }], belegt, decke, this.wahl.get('gegner'));
    if (!platz) return;
    const { kasten: q, wahl } = platz;
    this.wahl.set('gegner', wahl);
    belegt.push(q);
    this.schilder.push({ ...q, art: 'gegner', feld });
    const l = q.x - w / 2, o = q.y - h / 2;
    c.fillStyle = 'rgba(16, 25, 24, 0.4)'; c.fillRect(l - 0.5, o + 2, w + 2, h);
    c.fillStyle = '#f3ead2'; c.fillRect(l, o, w, h); c.fillStyle = farbe; c.fillRect(l, o, 5, h);
    c.fillStyle = '#1d1e1a'; c.fillText(text, l + 13, q.y + 0.5);
  }

  /** Weit weg die Namen der Bezirke, in der Stimmungsebene dazu Gesicht und Prozent */
  private bezirke(lage: Uebersicht, karte: Karte, stimmung: boolean, belegt: Kasten[], verdeckt: readonly Kasten[]): void {
    const { c, kamera: k } = this;
    if (this.plaetze?.fuer !== karte.gelaende) this.plaetze = { fuer: karte.gelaende, orte: schriftplaetze(karte) };
    const sicht = stimmung ? 1 : Math.min(1, (k.weite - 0.6) * 8);
    c.textBaseline = 'middle'; c.lineJoin = 'round';
    const voll = [...belegt, ...verdeckt], nimm = (q: Kasten) => { voll.push(q); belegt.push(q); };
    lage.staat.bezirke.forEach((b, i) => {
      const wege = (this.plaetze!.orte[i] ?? []).map(m => k.aufSchirm(m.x, this.leben.hoehe(m.x, m.y), m.y)).filter(p => p.vorn && p.x > 50 && p.y > 30 && p.x < k.breite - 50 && p.y < k.hoehe - 30);
      if (!wege.length) return;
      c.save();
      c.globalAlpha = sicht;
      if (stimmung) {
        const zahl = `${ganzeProzent(b.zustimmung)} %`;
        c.font = `700 15px ${SCHRIFT}`; const wn = c.measureText(b.name).width;
        c.font = `700 19px ${SCHRIFT}`; const wz = c.measureText(zahl).width, w = Math.max(wn, wz + 30) + 22, q = freierPlatz(w, 50, wege, voll, this.wahl.get(b.name));
        this.wahl.set(b.name, q.wahl);
        nimm(q.kasten);
        this.schilder.push({ ...q.kasten, art: 'bezirk', nr: i });
        c.fillStyle = DUNKEL; c.beginPath(); c.roundRect(q.kasten.x - w / 2, q.kasten.y - 25, w, 50, 7); c.fill();
        c.strokeStyle = launenfarbe(b.zustimmung); c.lineWidth = 2.5; c.stroke();
        c.textAlign = 'center'; c.fillStyle = '#f0ead9'; c.font = `700 15px ${SCHRIFT}`; c.fillText(b.name, q.kasten.x, q.kasten.y - 11);
        c.font = `700 19px ${SCHRIFT}`; c.fillText(zahl, q.kasten.x + 13, q.kasten.y + 11);
        c.translate(q.kasten.x - wz / 2 - 3, q.kasten.y + 10); zeichneGesicht(c, laune(b.zustimmung), 9.5, launenfarbe(b.zustimmung));
      } else {
        c.font = `600 14px ${SCHRIFT}`; c.textAlign = 'center';
        const text = b.name.toUpperCase().split('').join('\u2009'), w = c.measureText(text).width + 8, q = freierPlatz(w, 18, wege, voll, this.wahl.get(b.name));
        if (halbWeg(q.kasten, verdeckt)) { c.restore(); return; }
        this.wahl.set(b.name, q.wahl);
        nimm(q.kasten);
        c.lineWidth = 4; c.strokeStyle = 'rgba(28, 34, 26, 0.72)'; c.strokeText(text, q.kasten.x, q.kasten.y); c.fillStyle = '#f6efdc'; c.fillText(text, q.kasten.x, q.kasten.y);
      }
      c.restore();
    });
  }

  /* ---------- Zeichen ---------- */

  /** Pfeil auf den empfohlenen Bauplatz. Seine Spitze steht auf der Feldmitte, denn genau dorthin klickt man. */
  hierhin(x: number, y: number, uhr: number): void {
    const p = this.kamera.aufSchirm(x, this.leben.hoehe(x, y), y), c = this.c;
    if (!p.vorn) return;
    c.save();
    c.translate(p.x, p.y - 4 - 4 * Math.sin(uhr * 4));
    c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = DUNKEL; c.fillStyle = '#e6b93a';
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

  /** Die fehlende Ware im roten Ring mit Ausrufezeichen, ohne Ware nur das Ausrufezeichen. Ab zwei steht die Zahl dabei. */
  private hinweis({ x, y, ware, zahl }: Hinweis, r: number): void {
    const c = this.c, ruf = (f: number, farbe: string) => { c.fillStyle = farbe; c.fillRect(-1.6 * f, -6 * f, 3.2 * f, 7.4 * f); c.beginPath(); c.arc(0, 4.6 * f, 1.8 * f, 0, Math.PI * 2); c.fill(); };
    this.marke(x, y, r, '#b8372d', () => {
      if (ware) {
        c.fillStyle = '#f5ecd4'; c.beginPath(); c.arc(0, 0, r * 0.8, 0, 7); c.fill();
        c.save(); c.scale(r / 12.5, r / 12.5); zeichneWare(c, ware); c.restore();
        c.translate(r * 0.8, -r * 0.72);
        c.fillStyle = '#b8372d'; c.strokeStyle = '#f5ecd4'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r * 0.46, 0, 7); c.fill(); c.stroke();
        ruf(r * 0.046, '#fff');
        c.translate(-r * 0.8, r * 0.72);
      } else ruf(r / 10, '#fff');
      if (zahl < 2) return;
      c.font = `700 ${Math.round(r * 0.95)}px ${SCHRIFT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(String(zahl)).width + 7;
      c.fillStyle = '#1b2624'; c.beginPath(); c.roundRect(r * 0.75 - w / 2, r * 0.35, w, r * 1.05, 4); c.fill();
      c.fillStyle = '#f7f0dc'; c.fillText(String(zahl), r * 0.75, r * 0.92);
    });
  }

  private name(x: number, y: number, text: string): void {
    const c = this.c;
    c.font = `600 14px ${SCHRIFT}`;
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const w = c.measureText(text).width;
    c.fillStyle = DUNKEL; c.beginPath(); c.roundRect(x - w / 2 - 8, y - 20, w + 16, 22, 4); c.fill();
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
      for (const l of alt.last) {
        const hier = this.gewinne.filter(g => Math.hypot(g.x - alt.x, g.y - alt.y) < 1.2 && g.alter < 1), gleich = hier.find(g => g.ware === l.ware);
        if (gleich) { gleich.menge += l.menge; gleich.alter = Math.min(gleich.alter, 0.2); } else this.gewinne.push({ x: alt.x, y: alt.y, zeile: hier.length, ware: l.ware, menge: l.menge, alter: 0 });
      }
    }
    this.vorher = jetzt;
  }

  private steige(sekunden: number, still: boolean): void {
    const c = this.c;
    this.gewinne = this.gewinne.filter(g => (g.alter += sekunden) < 1.8);
    // Von weitem wären das nur viele kleine Zahlen übereinander, und im Krieg stünden sie auf den Schildern der Front.
    if (still || this.kamera.massstab < 32) return;
    for (const g of this.gewinne) {
      const p = this.kamera.aufSchirm(g.x, this.leben.hoehe(g.x, g.y) + 0.7, g.y), y = p.y - g.alter * 26 - g.zeile * 19;
      c.save();
      c.globalAlpha = Math.min(1, (1.8 - g.alter) * 2);
      c.font = `700 16px ${SCHRIFT}`;
      c.textAlign = 'right'; c.textBaseline = 'middle';
      c.lineWidth = 4; c.strokeStyle = 'rgba(16, 25, 24, 0.8)'; c.lineJoin = 'round';
      c.strokeText(`+${g.menge}`, p.x, y); c.fillStyle = '#f7f0dc'; c.fillText(`+${g.menge}`, p.x, y);
      c.translate(p.x + 12, y); c.scale(1.05, 1.05); zeichneWare(c, g.ware);
      c.restore();
    }
  }
}
