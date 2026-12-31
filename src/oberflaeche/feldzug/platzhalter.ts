import type { Kamera } from '../../ansicht/kamera';
import type { Kriegsauftrag, Punkt, Wer } from '../../feldzugsicht';

/*
 * NUR SOLANGE ES KEIN KRIEGSBILD GIBT. Zeichnet Orte, Linie, Pfeile und Fähnchen flach über die Karte.
 * Sobald `Buehne.kriegUnter` trifft, fliegt diese Datei weg, dazu die Zeilen mit `platzhalter` in `feldzug.ts`.
 */
const FARBE: Record<Wer, string> = { wir: '#3d78ad', die: '#dc7f26' }, HOCH = 0.3, TREFFER = 22;
type XY = { x: number; y: number };

export class Platzhalter {
  readonly leinwand = document.createElement('canvas');
  private orte: { nr: number; p: XY; gruppe: number | null }[] = [];
  constructor() { this.leinwand.className = 'fz-platzhalter'; this.leinwand.setAttribute('aria-hidden', 'true'); document.getElementById('schilder')!.after(this.leinwand); }

  leere(): void { if (!this.orte.length) return; this.orte = []; this.leinwand.width = this.leinwand.width; }
  treffer(x: number, y: number): { ort: number; gruppe: number | null } | null {
    const nah = this.orte.map(o => ({ o, weit: Math.hypot(o.p.x - x, o.p.y - y) })).sort((a, b) => a.weit - b.weit)[0];
    return nah && nah.weit <= TREFFER ? { ort: nah.o.nr, gruppe: nah.o.gruppe } : null;
  }

  zeichne({ lage, schwebt, wahl }: Kriegsauftrag, k: Kamera): void {
    const l = this.leinwand, d = Math.min(2, devicePixelRatio || 1), c = l.getContext('2d')!, p = ([x, y]: Punkt): XY => k.aufSchirm(x, HOCH, y);
    if (l.width !== Math.round(k.breite * d) || l.height !== Math.round(k.hoehe * d)) { l.width = Math.round(k.breite * d); l.height = Math.round(k.hoehe * d); }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, k.breite, k.hoehe); c.lineCap = c.lineJoin = 'round';
    const strich = (punkte: XY[], farbe: string, breit: number, muster: number[] = []): void => { c.beginPath(); punkte.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.setLineDash(muster); c.strokeStyle = farbe; c.lineWidth = breit; c.stroke(); c.setLineDash([]); };
    for (const linie of lage.linien) { const q = linie.map(p); strich(q, '#101918', 9); strich(q, '#fbf4df', 5); }
    const wo = new Map(lage.orte.map(o => [o.nr, p(o.ort)]));
    for (const { wer, orte, art } of lage.pfeile) {
      const q = orte.map(o => wo.get(o)!), z = q.at(-1)!, v = q.at(-2)!, w = Math.atan2(z.y - v.y, z.x - v.x), e = { x: z.x - Math.cos(w) * 15, y: z.y - Math.sin(w) * 15 };
      strich([...q.slice(0, -1), e], '#101918', 9, art === 'angriff' ? [] : [12, 10]); strich([...q.slice(0, -1), e], FARBE[wer], 6, art === 'angriff' ? [] : [12, 10]);
      c.beginPath(); for (const [r, a] of [[14, 0], [12, 2.3], [12, -2.3]]) c.lineTo(e.x + Math.cos(w + a) * r, e.y + Math.sin(w + a) * r); c.closePath(); c.fillStyle = FARBE[wer]; c.strokeStyle = '#101918'; c.lineWidth = 1.5; c.fill(); c.stroke();
    }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    this.orte = lage.orte.map(o => {
      const q = wo.get(o.nr)!, hier = lage.gruppen.filter(g => g.ort === o.nr && g.wer === o.wer), zahl = hier.reduce((n, g) => n + g.zahl, 0), an = o.nr === wahl, r = 11;
      if (an || o.nr === schwebt) { c.beginPath(); c.arc(q.x, q.y, r + 8, 0, 7); c.strokeStyle = '#fff8e6'; c.lineWidth = an ? 4 : 2; c.stroke(); }
      c.beginPath(); if (o.wer === 'wir') c.rect(q.x - r, q.y - r, 2 * r, 2 * r); else for (const [x, y] of [[0, -15], [15, 0], [0, 15], [-15, 0]]) c.lineTo(q.x + x, q.y + y);
      c.closePath(); c.fillStyle = FARBE[o.wer]; c.strokeStyle = '#101918'; c.lineWidth = 2; c.globalAlpha = zahl ? 1 : 0.75; c.fill(); c.stroke(); c.globalAlpha = 1;
      c.font = '700 13px Arial'; c.fillStyle = '#fff'; if (zahl) c.fillText(`${hier.every(g => g.genau) ? '' : '~'}${zahl}`, q.x, q.y + 0.5);
      if (o.umkaempft) { c.strokeStyle = '#b8372d'; c.lineWidth = 4; c.beginPath(); c.arc(q.x, q.y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.03, o.fortschritt / 100)); c.stroke(); }
      if (k.massstab > 13 || o.stadt || an || o.nr === schwebt) { c.font = `${o.stadt ? 700 : 600} 13px Georgia`; c.lineWidth = 3.5; c.strokeStyle = '#fbf4df'; c.strokeText(o.name, q.x, q.y + 25); c.fillStyle = '#1c1a14'; c.fillText(o.name, q.x, q.y + 25); }
      if (lage.auftrag === o.nr) { c.strokeStyle = '#101918'; c.lineWidth = 3; c.beginPath(); c.moveTo(q.x + 9, q.y - 8); c.lineTo(q.x + 9, q.y - 36); c.stroke(); c.fillStyle = '#e6b93a'; c.strokeStyle = '#101918'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(q.x + 10, q.y - 36); c.lineTo(q.x + 32, q.y - 29); c.lineTo(q.x + 10, q.y - 21); c.closePath(); c.fill(); c.stroke(); }
      return { nr: o.nr, p: q, gruppe: hier[0]?.nr ?? null };
    });
  }
}
