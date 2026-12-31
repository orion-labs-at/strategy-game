import { BEFEHLSTEXTE, type Befehlsart, type Punkt, type Truppenart, type Verbandsansicht, type Viertelstand } from '../../schlachtsicht';
import type { Kamera } from '../kamera';
import { freierPlatz, type Kasten } from '../schilder';
import type { Grundriss } from './stadtbild';

const klemme = (w: number, a: number, b: number): number => Math.min(b, Math.max(a, w));
const SCHRIFT = 'Bahnschrift, "DIN Alternate", "Franklin Gothic Medium", "Helvetica Neue", Arial, sans-serif', KASTEN = 'rgba(16,25,24,0.93)', TEXT = '#f0ead9', GELB = '#ffd84a', ROT = '#ff8a6b', TINTE = '#101918', AUS = '#a9b8b0';
/** Eigene Truppen sind immer blau mit Quadrat, der Gegner orange mit Raute. */
const FARBE = { eigen: '#3d78ad', gegner: '#dc7f26' }, HELL = { eigen: '#8cc0ee', gegner: '#ffb25e' };
/** Zeichen der Waffengattung in einem Kasten von 24 mal 18 */
export const WAFFEN: Readonly<Record<Truppenart, string>> = {
  infanterie: 'M12 2.5c-3.6 0-6 2.4-6.2 5.6H4.6v1.7h14.8V8.1h-1.2C18 4.9 15.6 2.5 12 2.500zM8.200 11.2h7.600v1.600c0 2-1.600 3.200-3.800 3.200s-3.800-1.2-3.800-3.200z',
  panzer: 'M8 4.200h7l1.2 2.100h6.300v1.500h-5.900l.5 1.400H6.600zM3.600 10h15.6c1.500 0 2.600 1 2.600 2.500S20.700 15 19.200 15H4.800C3.300 15 2.200 14 2.200 12.500S2.400 10 3.600 10z',
  artillerie: 'M9.400 8.300 20.600 2.200l1 1.800-10.700 6zM8.500 7.700a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM5 13.500 1.500 15.700v1h4.700z',
};
/** Platz, den die Bedienung oben und unten braucht. Ihre übrigen Felder nennt der Auftrag. */
const KOPF = 64, FUSS = 96;
type Ort2 = { x: number; y: number };
/** So viele Sekunden hält ein Schild seinen Platz: hinter der Bedienung, auf einem anderen Schild und wenn nur Figuren davorstehen. So schnell zieht es höchstens um, in Bildpunkten je Sekunde. */
const GEDULD = { bedienung: 0.25, schild: 1, figur: 3 }, ZUG = 900;
/** Decken sich zwei Schilder zu mehr als diesem Teil des kleineren, schieben sie sich auseinander */
const DECKT = 0.15;
/** So viele Bildpunkte Umweg nimmt ein Schild lieber in Kauf, als durch ein anderes hindurchzufahren */
const QUER = 90;
/** Wohin ein Verbandsschild ausweicht, von nah nach fern in Bildpunkten. Nach oben lieber als nach unten, dort stehen die eigenen Leute. */
const umweg = (o: Ort2): number => Math.hypot(o.x, o.y * (o.y > 0 ? 1.7 : 1.1));
const AUSWEGE: readonly Ort2[] = Array.from({ length: 27 * 22 }, (_, i) => ({ x: (i % 27 - 13) * 22, y: (Math.floor(i / 27) - 12) * 14 })).sort((a, b) => umweg(a) - umweg(b));
const trifft = (a: Kasten, b: Kasten): boolean => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
/** Welcher Teil des kleineren Schilds unter dem anderen liegt, 0 bis 1 */
export const teilung = (a: Kasten, b: Kasten): number => Math.max(0, (a.w + b.w) / 2 - Math.abs(a.x - b.x)) * Math.max(0, (a.h + b.h) / 2 - Math.abs(a.y - b.y)) / Math.min(a.w * a.h, b.w * b.h);
/** Schiebt Schilder auseinander, die sich zu sehr decken, immer auf dem kürzesten Weg und nur so weit wie nötig. Wer den kleineren `rang` hat, macht Platz. Über `oben` kommt keines. */
export function ruecke(liste: readonly { k: Kasten; rang: number }[], oben: number): void {
  for (let runde = 0, eng = true; eng && runde < 40; runde++) {
    eng = false;
    for (let i = 1; i < liste.length; i++) for (let j = 0; j < i; j++) {
      const { k: a, rang: ra } = liste[i], { k: b, rang: rb } = liste[j]; if (teilung(a, b) <= DECKT) continue;
      eng = true; const w = (a.w + b.w) / 2 - Math.abs(a.x - b.x), h = (a.h + b.h) / 2 - Math.abs(a.y - b.y), darf = DECKT * 0.95 * Math.min(a.w * a.h, b.w * b.h), dx = w - darf / h, dy = h - darf / w, rx = a.x < b.x ? -1 : 1, ry = a.y < b.y ? -1 : 1;
      // Stecken mehrere fest, weichen alle ein Stück und auch zur Seite aus.
      const zaeh = runde > 10, teil = zaeh || ra === rb ? 0.5 : ra < rb ? 1 : 0;
      if (dx < dy || zaeh && runde % 3 === 0) { a.x += rx * dx * teil; b.x -= rx * dx * (1 - teil); continue; }
      a.y += ry * dy * teil; b.y -= ry * dy * (1 - teil);
      for (const [k, o] of [[a, b], [b, a]]) { const fehlt = oben + k.h / 2 - k.y; if (fehlt > 0) { k.y += fehlt; o.y += fehlt; } }
    }
  }
}
/**
 * Ein freier Platz für ein Verbandsschild über `q`, als Versatz. Es bleibt bei `bisher`, solange dort Platz ist, und zieht nur um, wenn bei `suche` etwas viel Besseres frei wird.
 * Unterwegs dorthin fährt es nach Möglichkeit an den Schildern `andere` vorbei statt durch sie hindurch.
 * Reicht der Platz nicht für alles, deckt es lieber Figuren zu als ein anderes Schild oder die Bedienung.
 */
export function schildplatz(q: Ort2, w: number, h: number, breite: number, belegt: readonly Kasten[], leute: readonly Kasten[], bisher?: Ort2, suche = true, umzug?: { von: Ort2; andere: readonly Kasten[] }): Ort2 {
  const amRand = q.x < 0 || q.x > breite, frei = (o: Ort2, mit: boolean, eng = 0): boolean => { const k = { x: q.x + o.x, y: q.y - h / 2 - 6 + o.y, w: w - eng, h: h - eng }; return (amRand || k.x - w / 2 > 2 && k.x + w / 2 < breite - 2) && !belegt.some(b => trifft(k, b)) && !(mit && leute.some(b => trifft(k, b))); };
  const bleibt = !!bisher && frei(bisher, true, 8);
  if (bleibt && (!suche || umweg(bisher) <= 30)) return bisher;
  const quert = (o: Ort2): boolean => { if (!umzug) return false; const { von, andere } = umzug, n = Math.ceil(Math.hypot(o.x - von.x, o.y - von.y) / 16); for (let i = 1; i < n; i++) { const k = { x: q.x + von.x + (o.x - von.x) * i / n, y: q.y - h / 2 - 6 + von.y + (o.y - von.y) * i / n, w: w - 14, h: h - 14 }; if (andere.some(b => trifft(k, b))) return true; } return false; };
  // Nah am Verband und nah am alten Platz, damit ein Umzug kurz ist
  const suchePlatz = (mit: boolean): Ort2 | undefined => { let best: Ort2 | undefined, wert = Infinity; for (const o of AUSWEGE) { const u = umweg(o); if (u >= wert) break; const n = u + (bisher ? 0.5 * Math.hypot(o.x - bisher.x, o.y - bisher.y) : 0); if (n < wert && frei(o, mit)) { const m = n + (quert(o) ? QUER : 0); if (m < wert) { best = o; wert = m; } } } return best; };
  const best = suchePlatz(true) ?? (bisher && frei(bisher, false) ? bisher : suchePlatz(false)) ?? AUSWEGE[0];
  return bleibt && umweg(best) >= umweg(bisher) - 24 ? bisher : best;
}

export type Pfeil = {
  art: Befehlsart;
  /** Wege aus `vorschau(...)`, je Verband einer, in Feldern */
  wege: readonly { nr: number; punkte: readonly Punkt[] }[];
  ziel: Punkt;
  /** „Umgehen, 40 s“ oder der Grund, warum es nicht geht */
  text: string; geht: boolean;
};
export interface Schilderlage {
  verbaende: readonly Verbandsansicht[]; viertel: readonly (Viertelstand & { mitte: Punkt })[]; auswahl: readonly number[]; zeiger: number;
  pfeil: Pfeil | null; vorhaben: readonly (readonly Punkt[])[]; rahmen: readonly [number, number, number, number] | null; zieht: { nr: number; feld: number; geht: boolean } | null;
  /** Kreis in Feldern um einen Verband */
  reichweite: { ort: Punkt; weit: number; name: string } | null;
  schilde: readonly { ort: Punkt; wert: number }[]; stellen: readonly { nr: number; ort: Punkt; name: string; steht: boolean; hell: boolean }[];
  /** Orte am Rand der eigenen Aufstellung */
  grenze: readonly Punkt[] | null;
  /** Felder der Bedienung in Bildpunkten, x und y sind die Mitte. Kein Schild verschwindet dahinter. */
  belegt?: readonly Kasten[];
  /** Wie weit ein ausweichendes Schild in diesem Bild zu seinem neuen Platz rückt, 1 heißt: sofort. Und wie viele Sekunden seit dem letzten Bild vergangen sind. */
  eile: number; vergangen: number;
}

/** Alles, was flach über der Stadt liegt: Befehle, Reichweite, Schilder der Verbände und Viertel. Schrift bleibt in jeder Entfernung gleich groß. */
export class Schlachtschilder {
  private readonly c: CanvasRenderingContext2D; private readonly pfade: Record<Truppenart, Path2D>; private readonly wahl = new Map<string, number>();
  /** Schilder der Verbände im letzten Bild, das oberste zuletzt */
  private treffer: { nr: number; x: number; y: number; w: number; h: number }[] = [];
  private stellen: { nr: number; x: number; y: number }[] = [];
  /** Versatz je Verbandsschild: wohin es soll und wo es gerade ist */
  private readonly versatz = new Map<number, { soll: Ort2; ist: Ort2; unruhe: number; q: Ort2 }>(); private bild = 0; private uhr = 0; private bedienung: readonly Kasten[] = [];
  private breite = 1; private hoehe = 1;
  constructor(private readonly leinwand: HTMLCanvasElement, private readonly kamera: Kamera, private readonly g: Grundriss, private readonly gross: number) {
    this.c = leinwand.getContext('2d')!; this.pfade = { infanterie: new Path2D(WAFFEN.infanterie), panzer: new Path2D(WAFFEN.panzer), artillerie: new Path2D(WAFFEN.artillerie) };
  }
  groesse(b: number, h: number, dichte: number): void { this.breite = b; this.hoehe = h; this.leinwand.width = Math.round(b * dichte); this.leinwand.height = Math.round(h * dichte); this.c.setTransform(dichte, 0, 0, dichte, 0, 0); }
  /** Das Zeichen einer Barrikade geht vor den Leuten, die daneben stehen. */
  stelleUnter(x: number, y: number): number | null { return this.stellen.find(s => Math.abs(s.x - x) < 17 && Math.abs(s.y - y) < 13)?.nr ?? null; }
  verbandUnter(x: number, y: number): number | null { for (let i = this.treffer.length - 1; i >= 0; i--) { const t = this.treffer[i]; if (x >= t.x && y >= t.y && x <= t.x + t.w && y <= t.y + t.h) return t.nr; } return null; }
  schildVon(nr: number): Ort2 | null { const t = this.treffer.find(t => t.nr === nr); return t ? { x: t.x + t.w / 2, y: t.y + t.h / 2 } : null; }

  /** Bildpunkt zu einem Ort in Feldern */
  private p(o: Punkt, hoch = 0.05): Ort2 & { vorn: boolean } { const [x, z] = this.g.lege(o[0], o[1]); return this.kamera.aufSchirm(x, hoch, z); }
  private zug(o: readonly Ort2[], w: number, f: string, strich: number[] = []): void { const { c } = this; c.setLineDash(strich); c.lineWidth = w; c.strokeStyle = f; c.beginPath(); o.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q.x, q.y)); c.stroke(); c.setLineDash([]); }
  private schriftzug(px: number, dick = 600): void { this.c.font = `${dick} ${Math.round(px * this.gross)}px ${SCHRIFT}`; }

  zeichne(l: Schilderlage): void {
    const { c, breite: b, hoehe: h } = this, belegt: Kasten[] = [{ x: b / 2, y: KOPF / 2, w: b, h: KOPF }, ...l.belegt ?? [{ x: b / 2, y: h - FUSS / 2, w: b, h: FUSS }]]; this.bild++;
    this.uhr += l.vergangen; this.bedienung = [...belegt]; c.clearRect(0, 0, b, h); c.lineJoin = c.lineCap = 'round'; c.globalAlpha = 1; this.treffer = []; this.stellen = [];
    if (l.reichweite) this.reichweite(l.reichweite, belegt);
    for (const v of l.verbaende) if (l.auswahl.includes(v.nr) && !l.pfeil?.wege.some(w => w.nr === v.nr)) this.laufend(v);
    if (l.pfeil) this.befehl(l.pfeil, belegt);
    for (const w of l.vorhaben) if (w.length > 1) this.vorhaben(w);
    if (l.zieht) this.griff(l.zieht);
    for (const s of l.stellen) this.stelle(s, belegt);
    this.verbaende(l, belegt);
    for (const s of l.schilde) this.schild(s, belegt);
    if (l.grenze?.length) this.grenze(l.grenze, belegt);
    // Ein Ortsschild deckt keine Truppe zu, es weicht auch den Figuren aus.
    const r = this.kamera.massstab * 1.1; for (const v of l.verbaende) { const q = this.p(v.lage); belegt.push({ x: q.x, y: q.y, w: r, h: r * 0.8 }); }
    this.viertel(l.viertel, belegt);
    if (l.rahmen) { const [x, y, w, t] = l.rahmen; c.strokeStyle = GELB; c.lineWidth = 2; c.fillStyle = 'rgba(255,216,74,0.12)'; c.fillRect(x, y, w, t); c.strokeRect(x, y, w, t); }
  }

  /** Beschriftung auf dunklem Grund, die einer anderen ausweicht */
  private zettel(text: string, orte: readonly Ort2[], f: string, belegt: Kasten[], merke: string): void {
    const { c } = this; this.schriftzug(13); const w = c.measureText(text).width + 16, t = 23 * this.gross, { kasten: k, wahl } = freierPlatz(w, t, orte, belegt, this.wahl.get(merke)); this.wahl.set(merke, wahl); belegt.push(k);
    c.fillStyle = KASTEN; c.beginPath(); c.roundRect(k.x - w / 2, k.y - t / 2, w, t, 4); c.fill(); c.fillStyle = f; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, k.x, k.y + 0.5);
  }

  /** Passt hier eine Beschriftung hin, ohne am Rand oder hinter der Bedienung zu verschwinden? */
  private luftig(q: Ort2, halb: number, belegt: readonly Kasten[]): boolean { const k = { x: q.x, y: q.y, w: halb * 2, h: 62 }; return q.x > halb + 8 && q.x < this.breite - halb - 8 && q.y < this.hoehe - 30 && !belegt.some(b => trifft(k, b)); }
  private grenze(orte: readonly Punkt[], belegt: Kasten[]): void {
    const sicht = orte.map(o => this.p(o)).filter(q => q.vorn && this.luftig(q, 110, belegt)).sort((a, q) => Math.abs(a.x - this.breite * 0.5) - Math.abs(q.x - this.breite * 0.5));
    if (sicht.length) this.zettel('Bis hier darfst du aufstellen', [{ x: sicht[0].x, y: sicht[0].y - 18 }], HELL.eigen, belegt, 'grenze');
  }
  private reichweite({ ort, weit, name }: NonNullable<Schilderlage['reichweite']>, belegt: Kasten[]): void {
    const o = Array.from({ length: 97 }, (_, i) => this.p([ort[0] + Math.sin(i / 48 * Math.PI) * weit, ort[1] + Math.cos(i / 48 * Math.PI) * weit]));
    this.zug(o, 5, 'rgba(16,25,24,0.55)'); this.zug(o, 2.5, GELB, [9, 7]);
    const da = o.filter(q => this.luftig(q, 95, belegt)).sort((a, q) => a.y - q.y); if (da.length) this.zettel(`Reichweite von ${name}`, [{ x: da[0].x, y: da[0].y - 14 }, { x: da[0].x, y: da[0].y + 16 }], GELB, belegt, 'reichweite');
  }
  /** Weiche Linie durch alle Punkte */
  private weich(n: readonly Punkt[]): Ort2[] {
    const o: Ort2[] = [];
    for (let i = 0; i < n.length - 1; i++) { const a = n[Math.max(0, i - 1)], u = n[i], v = n[i + 1], e = n[Math.min(n.length - 1, i + 2)], je = n.length > 12 ? 3 : 8; for (let j = 0; j < je; j++) { const t = j / je, t2 = t * t, t3 = t2 * t, s = (m: 0 | 1): number => 0.5 * (2 * u[m] + (v[m] - a[m]) * t + (2 * a[m] - 5 * u[m] + 4 * v[m] - e[m]) * t2 + (3 * u[m] - a[m] - 3 * v[m] + e[m]) * t3); o.push(this.p([s(0), s(1)], 0.06)); } }
    o.push(this.p(n[n.length - 1], 0.06)); return o;
  }
  /** Der Weg läuft feldweise. Für den Pfeil reichen die Ecken, sonst wird er zackig. */
  private ecken(n: readonly Punkt[]): Punkt[] { return n.filter((q, i) => { if (!i || i === n.length - 1) return true; const a = n[i - 1], b = n[i + 1]; return (q[0] - a[0]) * (b[1] - q[1]) !== (q[1] - a[1]) * (b[0] - q[0]) && i % 2 === 0; }); }
  private spitze(o: readonly Ort2[], f: string, k = 1): void { const { c } = this, e = o[o.length - 1], v = o[Math.max(0, o.length - 4)], w = Math.atan2(e.y - v.y, e.x - v.x); c.save(); c.translate(e.x, e.y); c.rotate(w); c.scale(k, k); c.fillStyle = f; c.strokeStyle = 'rgba(16,25,24,0.75)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(9, 0); c.lineTo(-13, -12); c.lineTo(-8, 0); c.lineTo(-13, 12); c.closePath(); c.fill(); c.stroke(); c.restore(); }
  /** Bogen der Geschütze mit Fadenkreuz am Ziel */
  private bogen(von: Punkt, nach: Punkt, f: string, k = 1): void {
    const { c } = this, a = this.p(von), z = this.p(nach), hoch = Math.min(90, 24 + Math.hypot(a.x - z.x, a.y - z.y) * 0.16), o = Array.from({ length: 29 }, (_, i) => ({ x: a.x + (z.x - a.x) * i / 28, y: a.y + (z.y - a.y) * i / 28 - Math.sin(i / 28 * Math.PI) * hoch }));
    this.zug(o, 6 * k, 'rgba(16,25,24,0.6)', [1, 11]); this.zug(o, 4 * k, f, [1, 11]);
    for (const [w, h] of [[5, 'rgba(16,25,24,0.7)'], [2.4, f]] as const) { c.strokeStyle = h; c.lineWidth = w * k; c.beginPath(); c.ellipse(z.x, z.y, 25, 17, 0, 0, 7); c.moveTo(z.x - 33, z.y); c.lineTo(z.x - 14, z.y); c.moveTo(z.x + 14, z.y); c.lineTo(z.x + 33, z.y); c.moveTo(z.x, z.y - 25); c.lineTo(z.x, z.y - 10); c.moveTo(z.x, z.y + 10); c.lineTo(z.x, z.y + 25); c.stroke(); }
  }
  /** Was der Plan vorsieht: hell, breit und durchsichtig, wie mit Kreide auf der Karte. Niemand hat es befohlen. */
  private vorhaben(w: readonly Punkt[]): void { const { c } = this, o = this.weich(this.ecken(w)); c.globalAlpha = 0.72; this.zug(o, 7, 'rgba(16,25,24,0.55)', [16, 13]); this.zug(o.slice(0, -1), 4, TEXT, [16, 13]); this.spitze(o, TEXT, 0.95); c.globalAlpha = 1; }
  /** Was ein gewählter Verband gerade tut, schmaler als ein neuer Befehl */
  private laufend(v: Verbandsansicht): void {
    if (!v.ziel) return;
    this.c.globalAlpha = 0.8;
    if (v.befehl === 'unterstuetzen') this.bogen(v.lage, v.ziel, HELL.eigen, 0.75);
    else if (v.weg.length) { const o = this.weich(this.ecken([v.lage, ...v.weg])); this.zug(o, 6, 'rgba(16,25,24,0.5)'); this.zug(o, 3, HELL.eigen, v.befehl === 'umgehen' ? [10, 7] : []); this.spitze(o, HELL.eigen, 0.7); }
    this.c.globalAlpha = 1;
  }
  /** Der Pfeil unter der Hand. Jede Art hat ihre eigene Linie, nicht nur ihre eigene Farbe: durchgezogen, gestrichelt, gepunkteter Bogen. */
  private befehl(p: Pfeil, belegt: Kasten[]): void {
    const { c } = this, f = p.geht ? GELB : AUS, z = this.p(p.ziel);
    if (p.art === 'unterstuetzen') for (const w of p.wege) this.bogen(w.punkte[0], p.ziel, f);
    else for (const w of p.wege) if (w.punkte.length > 1) { const o = this.weich(this.ecken(w.punkte)), strich = p.art === 'umgehen' ? [13, 9] : p.art === 'zurueck' ? [3, 9] : []; this.zug(o, 10, 'rgba(16,25,24,0.62)'); this.zug(o.slice(0, -1), 5.5, f, strich); this.spitze(o, f); const e = o[o.length - 1]; belegt.push({ x: e.x, y: e.y, w: 22, h: 22 }); }
    if (!p.geht) { for (const [w, h] of [[7, 'rgba(16,25,24,0.7)'], [3.5, AUS]] as const) { c.strokeStyle = h; c.lineWidth = w; c.beginPath(); c.moveTo(z.x - 9, z.y - 9); c.lineTo(z.x + 9, z.y + 9); c.moveTo(z.x + 9, z.y - 9); c.lineTo(z.x - 9, z.y + 9); c.stroke(); } }
    const text = p.text || BEFEHLSTEXTE[p.art][0]; this.zettel(text, [{ x: z.x, y: z.y - 32 }, { x: z.x, y: z.y + 32 }, { x: z.x + 110, y: z.y }, { x: z.x - 110, y: z.y }], f === GELB ? GELB : TEXT, belegt, 'pfeil');
  }
  private griff({ feld, geht }: NonNullable<Schilderlage['zieht']>): void {
    const { c } = this, b = this.g.stadt.breite, q = this.p([feld % b, Math.floor(feld / b)]), r = this.kamera.massstab * 0.62; c.lineWidth = 3; c.strokeStyle = geht ? GELB : AUS; c.setLineDash(geht ? [] : [6, 6]); c.beginPath(); c.ellipse(q.x, q.y, r, r * 0.68, 0, 0, 7); c.stroke(); c.setLineDash([]);
    if (!geht) { c.beginPath(); c.moveTo(q.x - 10, q.y - 10); c.lineTo(q.x + 10, q.y + 10); c.moveTo(q.x + 10, q.y - 10); c.lineTo(q.x - 10, q.y + 10); c.stroke(); }
  }

  /** Deckung an einem Ort: ein Schild mit ein bis drei Balken */
  private schild({ ort, wert }: { ort: Punkt; wert: number }, belegt: Kasten[]): void {
    const q = this.p(ort, 0.5), k = [0, -30, 30].map(y => ({ x: q.x, y: q.y + y, w: 26, h: 30 })).find(k => !belegt.some(b => trifft(k, b))); if (!q.vorn || !k) return; belegt.push(k);
    this.balken(k.x, k.y, wert);
  }
  private balken(x: number, y: number, wert: number, gross = 1): void {
    const { c } = this; c.save(); c.translate(x, y); c.scale(gross, gross); c.fillStyle = KASTEN; c.strokeStyle = TEXT; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-10, -11); c.lineTo(10, -11); c.lineTo(10, 1); c.quadraticCurveTo(9, 9, 0, 13); c.quadraticCurveTo(-9, 9, -10, 1); c.closePath(); c.fill(); c.stroke(); for (let i = 0; i < 3; i++) { c.fillStyle = i < wert ? TEXT : 'rgba(240,234,217,0.25)'; c.fillRect(-5.5, 4 - i * 5, 11, 3); } c.restore();
  }
  /** Straßenstelle für eine Barrikade: gestrichelt, solange dort keine steht */
  private stelle({ nr, ort, name, steht, hell }: Schilderlage['stellen'][number], belegt: Kasten[]): void {
    const { c } = this, q = this.p(ort, 0.1); if (!q.vorn || q.y < KOPF || q.y > this.hoehe - FUSS) return;
    c.lineWidth = hell ? 3 : 2; c.strokeStyle = hell ? GELB : TEXT; c.fillStyle = steht ? KASTEN : 'rgba(16,25,24,0.55)'; c.setLineDash(steht ? [] : [4, 4]); c.beginPath(); c.roundRect(q.x - 15, q.y - 11, 30, 22, 4); c.fill(); c.stroke(); c.setLineDash([]); c.lineWidth = 2.5; c.beginPath(); c.moveTo(q.x - 9, q.y + 5); c.lineTo(q.x + 9, q.y + 5); c.moveTo(q.x - 7, q.y + 5); c.lineTo(q.x + 1, q.y - 6); c.moveTo(q.x - 1, q.y + 5); c.lineTo(q.x + 7, q.y - 6); c.stroke(); belegt.push({ x: q.x, y: q.y, w: 34, h: 26 }); this.stellen.push({ nr, x: q.x, y: q.y });
    if (hell) this.zettel(name, [{ x: q.x, y: q.y - 26 }, { x: q.x, y: q.y + 26 }], TEXT, belegt, 'stelle');
  }

  /** Blau ist ein Quadrat, Orange eine Raute, ein umkämpftes Viertel zeigt beide */
  private wem(x: number, y: number, wer: 'eigen' | 'gegner', r: number): void { const { c } = this; c.lineWidth = 1.5; c.strokeStyle = '#221c10'; c.beginPath(); if (wer === 'eigen') c.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7); else { c.moveTo(x, y - r * 1.15); c.lineTo(x + r * 1.15, y); c.lineTo(x, y + r * 1.15); c.lineTo(x - r * 1.15, y); c.closePath(); } c.fillStyle = FARBE[wer]; c.fill(); c.stroke(); }
  /** Ortsschilder der Viertel. Das Ziel trägt eine kleine Fahne. */
  private viertel(liste: Schilderlage['viertel'], belegt: Kasten[]): void {
    const { c } = this;
    for (const v of liste) {
      const q = this.p(v.mitte, 0); if (!q.vorn || q.x < 40 || q.x > this.breite - 40 || q.y < KOPF + 12 || q.y > this.hoehe - FUSS) continue;
      this.schriftzug(14, 700); const zwei = v.umkaempft ? 14 : 0, fahne = v.ziel ? 15 : 0, w = c.measureText(v.name).width + 36 + zwei + fahne, t = 25 * this.gross, nah = this.kamera.massstab * 1.4, { kasten: k, wahl } = freierPlatz(w + 6, t + 6, [q, { x: q.x, y: q.y - nah }, { x: q.x, y: q.y + nah }, { x: q.x + nah * 1.6, y: q.y }, { x: q.x - nah * 1.6, y: q.y }], belegt, this.wahl.get(v.name)); this.wahl.set(v.name, wahl); belegt.push(k);
      const x = k.x - w / 2, y = k.y; c.fillStyle = '#2a2417'; c.beginPath(); c.roundRect(x - 2, y - t / 2 - 2, w + 4, t + 4, 5); c.fill(); c.fillStyle = '#e9c65a'; c.beginPath(); c.roundRect(x, y - t / 2, w, t, 4); c.fill();
      this.wem(x + 14, y, v.deins ? 'eigen' : 'gegner', 6.5); if (zwei) this.wem(x + 28, y, v.deins ? 'gegner' : 'eigen', 6.5);
      c.fillStyle = '#221c10'; c.textAlign = 'left'; c.textBaseline = 'middle'; this.schriftzug(14, 700); c.fillText(v.name, x + 26 + zwei, y + 1);
      if (fahne) { const a = x + w - 17; c.fillRect(a, y - 7, 1.8, 14); c.beginPath(); c.moveTo(a + 1.5, y - 7); c.lineTo(a + 11, y - 3.5); c.lineTo(a + 1.5, y); c.closePath(); c.fill(); }
    }
  }

  /**
   * Sucht jedem Schild seinen Platz. Es zieht erst um, wenn ihm der alte eine Weile nicht mehr passt: Wer nur vorbeiläuft, scheucht keines auf.
   * Kommen sich zwei dabei zu nah, rücken sie im selben Bild auseinander, stetig und nie mit einem Satz.
   */
  private weiche(liste: readonly { nr: number; q: Ort2; w: number; h: number; offen: boolean }[], belegt: Kasten[], leute: readonly Kasten[], eile: number, vergangen: number): Kasten[] {
    const an = ({ q, w, h }: { q: Ort2; w: number; h: number }, o: Ort2): Kasten => ({ x: q.x + o.x, y: q.y - h / 2 - 6 + o.y, w, h }), weg = ZUG * vergangen;
    const orte = liste.map((x, i) => {
      // Taucht ein Verband ganz woanders wieder auf, ist es ein neues Schild.
      const alt = this.versatz.get(x.nr), s = alt && Math.hypot(alt.q.x - x.q.x, alt.q.y - x.q.y) < 60 + weg ? alt : undefined, prueft = (this.bild + x.nr * 5) % 20 === 0;
      // Wer später dran ist, behält seinen Platz lieber auch. Nur ein aufgeklapptes Schild nimmt darauf keine Rücksicht.
      const spaeter = x.offen ? [] : liste.slice(i + 1).flatMap(y => { const o = this.versatz.get(y.nr); return o ? [an(y, o.soll)] : []; });
      const neu = schildplatz(x.q, x.w, x.h, this.breite, [...belegt, ...spaeter], leute, s?.soll, prueft, s && { von: s.ist, andere: liste.flatMap(y => { const o = y !== x && this.versatz.get(y.nr); return o ? [an(y, o.ist)] : []; }) }), will = !!s && neu !== s.soll, unruhe = !will && prueft || !s ? Infinity : will ? Math.min(s.unruhe, this.uhr) : s.unruhe;
      const da = s && an(x, s.soll), wartet = will && this.uhr - unruhe < (this.bedienung.some(b => trifft(b, da!)) ? GEDULD.bedienung : belegt.some(b => trifft(b, da!)) ? GEDULD.schild : GEDULD.figur), soll = wartet ? s.soll : neu; belegt.push(an(x, soll));
      let ist = soll; if (s && eile < 1) { const dx = soll.x - s.ist.x, dy = soll.y - s.ist.y, k = Math.min(eile, weg / (Math.hypot(dx, dy) || 1)); ist = { x: s.ist.x + dx * k, y: s.ist.y + dy * k }; }
      // Auch unterwegs verschwindet keines unter der Kopfleiste.
      const k = an(x, ist); k.y = Math.max(k.y, KOPF + x.h / 2 + 4); return { x, k, soll, rang: !s ? 0 : x.offen ? 2 : 1, unruhe: soll === s?.soll ? unruhe : Infinity };
    });
    ruecke(orte, KOPF + 4);
    for (const { x, k, soll, unruhe } of orte) { const o = an(x, { x: 0, y: 0 }); this.versatz.set(x.nr, { soll, ist: { x: k.x - o.x, y: k.y - o.y }, unruhe, q: x.q }); }
    return orte.map(o => o.k);
  }
  /** Schilder der Verbände. Was sich überdeckt, rückt auseinander, gibt den Blick auf die Figuren frei und bleibt mit einer Schnur am Verband. */
  private verbaende(l: Schilderlage, belegt: Kasten[]): void {
    const { c, gross: G } = this, m = this.kamera.massstab, klein = m < 40, b = this.g.stadt.breite, wo = (v: Verbandsansicht): Punkt => l.zieht?.nr === v.nr ? [l.zieht.feld % b, Math.floor(l.zieht.feld / b)] : v.lage;
    const liste = l.verbaende.map(v => ({ v, q: this.p(wo(v), 1.12), f: this.p(wo(v)), offen: l.auswahl.includes(v.nr) || l.zeiger === v.nr })).filter(({ q }) => q.vorn && q.x > -30 && q.x < this.breite + 30 && q.y > KOPF - 6 && q.y < this.hoehe - 20);
    for (const nr of this.versatz.keys()) if (!liste.some(x => x.v.nr === nr)) this.versatz.delete(nr);
    const leute = liste.map(({ f }): Kasten => ({ x: f.x, y: f.y - Math.min(m * 0.25, 17), w: Math.min(m * 1.25, 84), h: Math.min(m * 0.8, 54) }));
    // Zuerst sucht Platz, wer groß ist, sonst immer in derselben Folge. Gemalt werden die großen zuletzt.
    const schilder = [...liste].sort((x, y) => +y.offen - +x.offen || x.v.nr - y.v.nr).map(({ v, q, offen }) => {
      const text = `${v.name} ${Math.round(v.staerke)}`, K = 28 * G; this.schriftzug(13, 700); const B = offen ? Math.max(118 * G, K + 18 + c.measureText(text).width) : (klein ? 62 : 86) * G, H = (offen ? 45 : klein ? 28 : 30) * G;
      return { v, nr: v.nr, q, w: B + 4, h: H + 5, B, H, K, text, offen };
    }), orte = this.weiche(schilder, belegt, leute, l.eile, l.vergangen), plaetze = schilder.map((x, i) => ({ ...x, k: orte[i] })).reverse();
    for (const { v, q, k, B, H, K, text, offen } of plaetze) {
      const blass = v.gesehenVor > 0, wahl = l.auswahl.includes(v.nr), ergibt = v.haltung === 'ergeben', wer = v.deiner ? 'eigen' : 'gegner';
      const x = k.x - B / 2, y = k.y - H / 2; this.treffer.push({ nr: v.nr, x, y, w: B, h: H });
      const schnur = [{ x: klemme(q.x, x + 6, x + B - 6), y: klemme(q.y + 4, y + 4, y + H - 2) }, { x: q.x, y: Math.max(q.y + 6, q.y) }]; c.globalAlpha = blass ? 0.74 : 1; this.zug(schnur, 4.5, 'rgba(16,25,24,0.8)'); this.zug(schnur, 1.8, blass ? AUS : HELL[wer]);
      c.fillStyle = KASTEN; c.strokeStyle = wahl ? GELB : blass ? AUS : l.zeiger === v.nr ? '#fff6dc' : FARBE[wer]; c.lineWidth = wahl ? 2.6 : 2; if (blass) c.setLineDash([4, 3]); c.beginPath(); c.roundRect(x, y, B, H, v.deiner ? 4 : 10); c.fill(); c.stroke(); c.setLineDash([]);
      c.save(); c.translate(x, y + (offen ? 7 * G : 0)); c.scale(G, G); c.fillStyle = blass ? '#7d8783' : FARBE[wer]; c.beginPath(); if (v.deiner) c.roundRect(3, 3, 24, 24, 2); else { c.moveTo(15, 1.5); c.lineTo(29, 15); c.lineTo(15, 28.5); c.lineTo(1, 15); c.closePath(); } c.fill(); c.translate(v.deiner ? 4.4 : 5.4, 7.2); c.scale(0.84, 0.84); c.fillStyle = v.deiner ? '#fff8e6' : TINTE; c.fill(this.pfade[v.art], 'evenodd'); c.restore();
      const bx = x + K + 6, bb = B - K - 13; c.textAlign = 'left'; c.textBaseline = 'middle';
      if (offen) { this.schriftzug(13, 700); c.fillStyle = TEXT; c.fillText(text, bx, y + 12 * G); }
      const oy = y + (offen ? 21 : 6) * G;
      if (blass) { this.schriftzug(11); c.fillStyle = TEXT; const vor = Math.max(1, Math.round(v.gesehenVor)); c.fillText(klein && !offen ? `${vor} s` : `vor ${vor} s`, bx - 2, oy + 9 * G); c.globalAlpha = 1; continue; }
      // Stärke: ein Balken. Moral: fünf Kästchen, bricht sie, werden sie rot und ein Pfeil zeigt nach unten.
      c.fillStyle = 'rgba(240,234,217,0.2)'; c.fillRect(bx, oy, bb, 8 * G); c.fillStyle = TEXT; c.fillRect(bx, oy, bb * v.staerke / 100, 8 * G);
      const moral = v.moral ?? 0, n = Math.ceil(moral / 20), wankt = v.haltung === 'flieht' || v.haltung === 'weicht' || moral < 30, kb = (bb - 8) / 5; for (let i = 0; i < 5; i++) { c.fillStyle = i < n ? (wankt ? ROT : '#e6b93a') : 'rgba(240,234,217,0.2)'; c.fillRect(bx + i * (kb + 2), oy + 12 * G, kb, 6 * G); }
      // Wie gut der Gegner gedeckt ist, steht an seinem Schild. Bei den eigenen Leuten steht es in der Leiste.
      if (!v.deiner && v.deckung && !ergibt) this.balken(x + 1, y + 2, v.deckung, 0.72 * G);
      if (ergibt || wankt) this.marke(x + B - 2, y - 1, ergibt ? 'fahne' : 'ab'); else if (v.abgeschnitten) this.marke(x + B - 2, y - 1, 'kessel');
    }
    c.globalAlpha = 1;
  }
  private marke(x: number, y: number, was: 'fahne' | 'ab' | 'kessel'): void {
    const { c } = this; c.fillStyle = was === 'fahne' ? '#f7f3e8' : was === 'ab' ? ROT : GELB; c.strokeStyle = TINTE; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.stroke(); c.fillStyle = TINTE; c.beginPath();
    if (was === 'fahne') { c.moveTo(x - 4, y + 6); c.lineTo(x - 4, y - 5); c.lineTo(x + 5, y - 5); c.lineTo(x + 5, y + 1); c.lineTo(x - 4, y + 1); c.stroke(); }
    else if (was === 'ab') { c.moveTo(x, y + 5); c.lineTo(x - 5, y - 1); c.lineTo(x + 5, y - 1); c.closePath(); c.fill(); c.fillRect(x - 1.6, y - 6, 3.2, 6); }
    else { c.moveTo(x - 6.5, y); c.lineTo(x - 3, y); c.moveTo(x + 3, y); c.lineTo(x + 6.5, y); c.moveTo(x - 2, y + 5); c.lineTo(x + 2, y - 5); c.stroke(); } // Leitung mit Schnitt: abgeschnitten
  }
}
