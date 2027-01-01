import type { Gruppe, Kriegsauftrag, Kriegsbildlage, Ortsansicht, Punkt as P, Waffe, Wer } from '../../feldzugsicht';
import { KRIEGSSCHILD as S } from '../../werte/kriegsbild';
import type { Kamera } from '../kamera';
import type { Kasten } from '../schilder';
import { WAFFEN } from '../schlacht/schlachtschilder';

/*
 * Alles Flache über dem Kriegsland. Je Ort eine Tafel: oben der Name mit dem Zeichen dessen, der ihn hält, darunter, wer dort steht. Wer angreift oder marschiert, hat seine eigene Tafel gleich über den Figuren.
 * Keine Tafel deckt eine andere zu, keine springt hin und her, keine hängt an einem langen Strich. Wer im Umkreis keinen Platz findet, bleibt weg: Die Figuren stehen ja da.
 */
const SCHRIFT = 'Bahnschrift, "DIN Alternate", "Arial Narrow", Arial, sans-serif', DUNKEL = 'rgba(16, 25, 24, 0.94)', HELL = '#f0ead9', TINTE = '#1d1e1a', GELB = '#ffd84a', ROT = '#b92b1c';
const FARBE: Readonly<Record<Wer, string>> = { wir: '#2f78c4', die: '#e0801c' }, SCHILD: Readonly<Record<Wer, string>> = { wir: '#e9c65a', die: '#f0c79a' };
type Punkt = { x: number; y: number };
/** Eine Tafel, bevor sie einen Platz hat. `an` ist die Stelle, zu der sie gehört, `orte` sind mögliche Mitten, die beste zuerst. */
interface Tafel { auf: string; ort: number; gruppe: number | null; rang: number; an: Punkt; w: number; h: number; orte: readonly Punkt[]; male: (x: number, y: number) => void }
export type Kriegstafel = Kasten & { auf: string; ort: number; gruppe: number | null; an: Punkt };
type Mittelpunkt = (nr: number) => { x: number; y: number; h: number } | null;

const trifft = (a: Kasten, b: Kasten, luft = 0): boolean => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + luft && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + luft;
/** Wie weit der nächste Rand einer Tafel von ihrer Stelle weg ist */
export const abstand = (k: Kasten, an: Punkt): number => Math.hypot(Math.max(0, Math.abs(k.x - an.x) - k.w / 2), Math.max(0, Math.abs(k.y - an.y) - k.h / 2));
/** Plätze rund um eine Stelle: unten, oben, rechts, links, dann daneben. `tief` und `hoch` halten Haus oder Figuren frei. */
function ringsum(p: Punkt, w: number, h: number, tief: number, hoch: number, breit: number, obenZuerst: boolean): Punkt[] {
  const t = Math.min(S.umkreis - 4, tief) + h / 2, o = -Math.min(S.umkreis - 4, hoch) - h / 2, b = Math.min(S.umkreis - 4, breit) + w / 2, senkrecht = obenZuerst ? [o, t] : [t, o];
  return [...senkrecht.map(y => [0, y]), [b, 0], [-b, 0], ...senkrecht.flatMap(y => [[w * 0.3, y], [-w * 0.3, y]]), ...[b, -b].flatMap(x => [[x, h * 0.6], [x, -h * 0.6]]), ...senkrecht.flatMap(y => [[w * 0.55, y], [-w * 0.55, y]])].map(([x, y]) => ({ x: p.x + x, y: p.y + y })).filter(q => abstand({ ...q, w, h }, p) <= S.umkreis);
}

const amPlan = (l: Kriegsbildlage): Kriegsbildlage => { const da = new Set(l.pfeile.flatMap(p => p.art === 'plan' ? p.orte : [])); return { ...l, orte: l.orte.filter(o => da.has(o.nr)), gruppen: [], abgerissen: [] }; };

export class Kriegsschilder {
  /** Was im letzten Bild zu sehen war, für Klicks */
  tafeln: Kriegstafel[] = [];
  private readonly merk = new Map<string, { platz: number; sicht: number; warte: number }>(); private bei = 0; private pfade: Record<Waffe, Path2D> | null = null;

  treffer(x: number, y: number): { ort: number; gruppe: number | null } | null { const t = this.tafeln.find(k => Math.abs(k.x - x) <= k.w / 2 && Math.abs(k.y - y) <= k.h / 2); return t ? { ort: t.ort, gruppe: t.gruppe } : null; }

  /** `hoehe` ist der Boden, `mitte` die Stelle, an der eine Gruppe gerade zu sehen ist, `abriss` die Mitte einer abgerissenen Strecke, `spur` Punkte auf den Pfeilen des gezeigten Plans. Liegt er da, stehen nur die Namen seiner Orte daneben, damit man ihn sieht. */
  zeichne(c: CanvasRenderingContext2D, k: Kamera, a: Kriegsauftrag, verdeckt: readonly Kasten[], sekunden: number, hoehe: (x: number, y: number) => number, mitte: Mittelpunkt, abriss: (von: number, nach: number) => P | null, spur: readonly P[] = []): Kasten[] {
    const m = k.massstab, l = spur.length ? amPlan(a.lage) : a.lage, liste: Tafel[] = [], leute: Kasten[] = [], voll = m >= S.voll, schirm = (x: number, y: number, h: number) => k.aufSchirm(x, h, y);
    if (Math.abs(Math.log(m / (this.bei || 1))) > 0.2) { for (const w of this.merk.values()) w.platz = 0; this.bei = m; }
    this.pfade ??= { infanterie: new Path2D(WAFFEN.infanterie), panzer: new Path2D(WAFFEN.panzer), artillerie: new Path2D(WAFFEN.artillerie) };
    c.save(); c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineJoin = 'round';
    for (const o of l.orte) {
      const p = schirm(o.ort[0], o.ort[1], hoehe(...o.ort)); if (!p.vorn || p.x < 0 || p.y < 0 || p.x > k.breite || p.y > k.hoehe) continue;
      if (!spur.length) leute.push({ x: p.x, y: p.y - m * 0.15, w: m * 0.9, h: m * 0.7 }); if (l.auftrag === o.nr) leute.push({ x: p.x + m * 0.8, y: p.y - m * 0.8, w: m * 0.8, h: m * 0.7 });
      const t = this.ortstafel(c, a, o, p, m, voll, spur.length > 0); if (t) liste.push(t);
    }
    for (const q of spur) { const p = schirm(q[0], q[1], hoehe(...q)); leute.push({ x: p.x, y: p.y, w: m * 0.8, h: m * 0.6 }); }
    for (const g of l.gruppen) {
      const q = mitte(g.nr); if (!q || m < S.zeichen) continue; const p = schirm(q.x, q.y, q.h + 0.2); if (!p.vorn || p.x < 0 || p.y < 0 || p.x > k.breite || p.y > k.hoehe) continue;
      leute.push({ x: p.x, y: p.y, w: m * 0.8, h: m * 0.55 }); const gewaehlt = a.wahl === g.ort || g.verbaende.some(v => a.verbaende.includes(v));
      // Von weit weg zählt nur, wer angreift. Wer marschiert, ist als Figur zu sehen.
      if (g.tut === 'steht' || g.tut === 'marschiert' && !voll && !gewaehlt) continue;
      const [w, h, male] = this.gruppenzeile(c, g, voll, gewaehlt);
      liste.push({ auf: `g${g.nr}`, ort: g.ort, gruppe: g.nr, rang: g.tut === 'greiftAn' ? 2 : 4, an: p, w, h, orte: ringsum(p, w, h, m * 0.4, m * 0.34, m * 0.5, true), male });
    }
    if (m >= S.zeichen) for (const x of l.abgerissen ?? []) { const q = abriss(x.von, x.nach); if (!q) continue; const p = schirm(q[0], q[1], hoehe(...q) + 0.05), r = voll ? 11 : 8; if (p.vorn) liste.push({ auf: `x${x.von}`, ort: x.von, gruppe: null, rang: 3, an: p, w: 2 * r + 2, h: 2 * r + 2, orte: [0, -14, 14, -26, 26].flatMap(d => [{ x: p.x + d, y: p.y }, { x: p.x, y: p.y + d }]), male: (sx, sy) => this.kreuz(c, sx, sy, r) }); }
    // Das Wichtigste zuerst: Kampf, Angreifer, dann die Namen der Orte. Danach kommt, was schon dasteht. So schiebt eine neue Nebensache nichts Altes weg, und keine Marschgruppe verdeckt einen Ortsnamen.
    const vor = (t: Tafel): number => t.rang < 3 ? t.rang : (this.merk.get(t.auf)?.sicht ?? 0) > 0 ? 3 : 4 + t.rang;
    this.tafeln = this.ordne(liste.sort((x, y) => vor(x) - vor(y) || x.ort - y.ort || (x.gruppe ?? -1) - (y.gruppe ?? -1)), leute, verdeckt, k.breite, k.hoehe, a.ruhig ? 9 : sekunden);
    const malen = new Map(liste.map(t => [t.auf, t]));
    for (const t of this.tafeln) { const { sicht } = this.merk.get(t.auf)!; if (sicht <= 0) continue; c.globalAlpha = sicht; this.zipfel(c, t, malen.get(t.auf)!); malen.get(t.auf)!.male(t.x, t.y); }
    c.restore(); return this.tafeln;
  }

  /** Verteilt die Plätze, Wichtiges zuerst. Eine Tafel bleibt, wo sie ist, solange es geht. Zieht sie um, verschwindet sie kurz und taucht weich am neuen Platz auf. */
  private ordne(liste: readonly Tafel[], leute: readonly Kasten[], verdeckt: readonly Kasten[], breite: number, hoehe: number, sekunden: number): Kriegstafel[] {
    const fest: Kriegstafel[] = [], da = new Set<string>();
    for (const t of liste) {
      const neu = !this.merk.has(t.auf), w = this.merk.get(t.auf) ?? { platz: 0, sicht: 0, warte: 0 }; this.merk.set(t.auf, w); da.add(t.auf);
      const kasten = (i: number): Kasten => ({ ...t.orte[i], w: t.w, h: t.h }), geht = (i: number, luft: number, mit: boolean): boolean => { if (!t.orte[i]) return false; const q = kasten(i); return q.x - q.w / 2 > 2 && q.x + q.w / 2 < breite - 2 && q.y - q.h / 2 > 2 && q.y + q.h / 2 < hoehe - 2 && !fest.some(f => trifft(q, f, luft)) && !verdeckt.some(v => trifft(q, v)) && !(mit && leute.some(v => trifft(q, v, -6))); };
      let platz = !neu && w.sicht > 0 && geht(w.platz, 0, false) ? w.platz : -1;
      if (platz < 0) { platz = [true, false].reduce((best, mit) => best >= 0 ? best : t.orte.findIndex((_, i) => geht(i, 3, mit)), -1); if (platz < 0) { w.sicht = 0; w.warte = S.geduld; continue; } if (platz !== w.platz || w.sicht <= 0) { if (w.sicht > 0) w.warte = S.geduld; w.sicht = 0; } w.platz = platz; }
      if (w.warte > 0) w.warte -= sekunden; if (w.warte <= 0) w.sicht = Math.min(1, w.sicht + Math.max(0.001, sekunden / S.blende));
      fest.push({ ...kasten(platz), auf: t.auf, ort: t.ort, gruppe: t.gruppe, an: t.an });
    }
    for (const auf of this.merk.keys()) if (!da.has(auf)) this.merk.delete(auf);
    return fest;
  }

  /* ---------- Tafeln ---------- */

  private ortstafel(c: CanvasRenderingContext2D, a: Kriegsauftrag, o: Ortsansicht, p: Punkt, m: number, voll: boolean, plan: boolean): Tafel | null {
    if (o.leise && !plan) return null;
    const { gruppen, auftrag, zustand } = a.lage, hier = plan ? [] : gruppen.filter(g => g.ort === o.nr && g.tut === 'steht'), ziel = auftrag === o.nr, wichtig = o.umkaempft || o.haupt || ziel || a.wahl === o.nr || a.schwebt === o.nr, name = plan || o.stadt || m >= S.voll || m >= S.namen && (wichtig || o.lager);
    if (!plan && !wichtig && !o.stadt && (m < S.zeichen || !name && !hier.length)) return null;
    const px = voll ? 13 : 12, h1 = px + 7, zeichen = o.umkaempft && o.greiftAn ? 2 : 1, r = name ? 5.5 : 6; c.font = `700 ${px}px ${SCHRIFT}`;
    const nw = name ? c.measureText(o.name).width : 0, vorn = zeichen * (r * 2 + 4) + (ziel ? 13 : 0), z = hier.map(g => this.gruppenzeile(c, g, voll, a.wahl === o.nr || g.verbaende.some(v => a.verbaende.includes(v)), !voll)), unten = voll ? z : [], daneben = voll ? [] : z;
    const w1 = 8 + vorn + nw + (name ? 6 : 0) + daneben.reduce((s, x) => s + x[0], 0), w = Math.max(w1, ...unten.map(x => x[0])), balken = o.umkaempft ? 7 : 0, h = h1 + balken + unten.reduce((s, x) => s + x[1], 0);
    const male = (x: number, y: number): void => {
      const l = x - w / 2, t = y - h / 2, hell = a.wahl === o.nr || a.schwebt === o.nr;
      c.fillStyle = 'rgba(8, 14, 14, 0.42)'; c.beginPath(); c.roundRect(l - 1, t + 1.5, w + 2, h + 1, 5); c.fill();
      if (h > h1 || daneben.length) { c.fillStyle = DUNKEL; c.beginPath(); c.roundRect(l, t, w, h, 4); c.fill(); }
      const breit = daneben.length ? w1 - daneben.reduce((s, q) => s + q[0], 0) : w; c.fillStyle = SCHILD[o.wer]; c.beginPath(); c.roundRect(l, t, breit, h1, 4); c.fill();
      c.strokeStyle = hell ? '#ffffff' : TINTE; c.lineWidth = hell ? 2 : 1.2; c.beginPath(); c.roundRect(l + 1.3, t + 1.3, breit - 2.6, h1 - 2.6, 3); c.stroke();
      let lx = l + 5 + r; if (ziel) { this.faehnchen(c, lx - 3, t + h1 / 2); lx += 13; } for (const wer of zeichen === 2 ? [o.wer, o.greiftAn!] : [o.wer]) { this.zeichen(c, lx, t + h1 / 2, r, wer); lx += r * 2 + 4; }
      if (name) { c.font = `700 ${px}px ${SCHRIFT}`; c.fillStyle = TINTE; c.textAlign = 'left'; c.fillText(o.name, lx - r + 1, t + h1 / 2 + 0.5); }
      // Wie weit der Angreifer ist: seine Farbe wächst in die des Verteidigers, gestreift oder glatt.
      if (balken) { const f = o.fortschritt / 100, bx = l + 3, bw = w - 6, by = t + h1 + 1, an = o.greiftAn ?? 'wir'; c.fillStyle = FARBE[o.wer]; c.fillRect(bx, by, bw, 5); c.fillStyle = FARBE[an]; c.fillRect(bx, by, bw * f, 5); c.fillStyle = '#fff'; c.fillRect(bx + bw * f - 1, by - 0.5, 2, 6); }
      let ly = t + h1 + balken; for (const [, zh, f] of unten) { f(x, ly + zh / 2); ly += zh; } let dx = l + breit; for (const [zw, , f] of daneben) { f(dx + zw / 2, t + h1 / 2); dx += zw; }
    };
    return { auf: `o${o.nr}`, ort: o.nr, gruppe: hier.length === 1 ? hier[0].nr : null, rang: o.umkaempft ? 0 : ziel || o.haupt ? 1 : zustand === 2 ? 6 : hier.length ? 2.4 : 2.6, an: p, w, h, orte: ringsum(p, w, h, m * 0.44, m * 0.7, m * 0.52, false), male };
  }
  /** Breite, Höhe und Maler einer Gruppe: Waffen, Zahl und zwei Balken für Stärke und Moral. Vom Gegner nur die Zahl, ungefähr, solange niemand nachgesehen hat. */
  private gruppenzeile(c: CanvasRenderingContext2D, g: Gruppe, voll: boolean, gewaehlt: boolean, nackt = false): [number, number, (x: number, y: number) => void] {
    const text = `${g.genau ? '' : '~'}${g.zahl}`, px = voll ? 15 : 12, bild = voll ? 19 : 0, arten = voll ? g.arten : [], balken = voll && g.staerke !== null, r = nackt ? 0 : voll ? 6 : 5; c.font = `800 ${px}px ${SCHRIFT}`;
    const tw = c.measureText(text).width, w = Math.ceil((nackt || arten.length ? 6 : r * 2 + 9) + arten.length * (bild + 2) + tw + (balken ? 34 : 0) + 7 + (g.kessel ? 15 : 0)), h = voll ? 25 : 19;
    return [w, h, (x, y) => {
      const l = x - w / 2, t = y - h / 2; if (!nackt) { c.fillStyle = DUNKEL; c.beginPath(); c.roundRect(l, t, w, h, 4); c.fill(); }
      if (gewaehlt || g.kessel || !nackt && g.tut !== 'steht') { c.strokeStyle = gewaehlt ? GELB : g.kessel ? '#ff5a45' : FARBE[g.wer]; c.lineWidth = 2; c.beginPath(); c.roundRect(l + 1, t + 1, w - 2, h - 2, 3.5); c.stroke(); }
      let lx = l + (nackt || arten.length ? 4 : 5);
      if (arten.length) for (const art of arten) { this.kachel(c, lx + bild / 2, y, bild, g.wer); c.save(); c.translate(lx + 2, y - 6); c.scale((bild - 4) / 24, (bild - 4) / 24); c.fillStyle = '#fff8e6'; c.fill(this.pfade![art]); c.restore(); lx += bild + 2; } else if (r) { this.zeichen(c, lx + r, y, r, g.wer); lx += r * 2 + 3; }
      c.font = `800 ${px}px ${SCHRIFT}`; c.textAlign = 'left'; c.fillStyle = HELL; c.fillText(text, lx + 1, y + 0.5); lx += tw + 6;
      if (balken) for (const [i, wert, farbe] of [[0, g.staerke!, HELL], [1, g.moral ?? 0, (g.moral ?? 0) < 0.35 ? '#ff8a6b' : '#e6b93a']] as const) { const by = y - 6 + i * 7; c.fillStyle = 'rgba(240, 234, 217, 0.22)'; c.fillRect(lx, by, 27, 4.5); c.fillStyle = farbe; c.fillRect(lx, by, 27 * Math.min(1, wert), 4.5); }
      if (g.kessel) this.kreuz(c, l + w - 10, y, 6);
    }];
  }

  /* ---------- Zeichen ---------- */

  /** Wir sind ein Quadrat, der Gegner eine Raute. So bleibt es auch ohne Farbe klar. */
  private form(c: CanvasRenderingContext2D, x: number, y: number, r: number, wer: Wer): void { c.beginPath(); if (wer === 'wir') c.rect(x - r, y - r, 2 * r, 2 * r); else { const s = r * 1.28; c.moveTo(x, y - s); c.lineTo(x + s, y); c.lineTo(x, y + s); c.lineTo(x - s, y); c.closePath(); } }
  private zeichen(c: CanvasRenderingContext2D, x: number, y: number, r: number, wer: Wer): void { this.form(c, x, y, r * 0.9, wer); c.fillStyle = FARBE[wer]; c.fill(); c.strokeStyle = '#101918'; c.lineWidth = 1.4; c.stroke(); }
  private kachel(c: CanvasRenderingContext2D, x: number, y: number, b: number, wer: Wer): void { if (wer === 'wir') { c.fillStyle = FARBE.wir; c.fillRect(x - b / 2, y - b / 2, b, b); } else { this.form(c, x, y, b * 0.44, 'die'); c.fillStyle = FARBE.die; c.fill(); } }
  /** Hier kommt nichts mehr durch. */
  private kreuz(c: CanvasRenderingContext2D, x: number, y: number, r: number): void { const s = r * 0.42; c.beginPath(); c.arc(x, y, r - 0.5, 0, 7); c.fillStyle = '#fbf4df'; c.fill(); c.lineWidth = r * 0.28; c.strokeStyle = ROT; c.stroke(); c.beginPath(); c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); c.stroke(); }
  /** Das Ziel des Generals, gelb wie der Wimpel auf dem Land und auf seiner Karte */
  private faehnchen(c: CanvasRenderingContext2D, x: number, y: number): void { c.fillStyle = TINTE; c.fillRect(x - 0.8, y - 6.5, 1.8, 13); c.fillStyle = GELB; c.strokeStyle = TINTE; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x + 1, y - 6.5); c.lineTo(x + 9.5, y - 2.5); c.lineTo(x + 1, y + 1.5); c.closePath(); c.fill(); c.stroke(); }
  /** Kurze Spitze zur Stelle, zu der die Tafel gehört. Nie länger als ein paar Bildpunkte */
  private zipfel(c: CanvasRenderingContext2D, k: Kriegstafel, t: Tafel): void {
    if (abstand(k, t.an) < 8 || t.auf[0] === 'x') return; const dx = t.an.x - k.x, dy = t.an.y - k.y, unten = Math.abs(dy) > k.h / 2, x = unten ? Math.min(k.x + k.w / 2 - 10, Math.max(k.x - k.w / 2 + 10, t.an.x)) : k.x + Math.sign(dx) * (k.w / 2 - 1), y = unten ? k.y + Math.sign(dy) * (k.h / 2 - 1) : Math.min(k.y + k.h / 2 - 8, Math.max(k.y - k.h / 2 + 8, t.an.y)), n = Math.hypot(t.an.x - x, t.an.y - y) || 1, ex = (t.an.x - x) / n, ey = (t.an.y - y) / n;
    c.fillStyle = DUNKEL; c.beginPath(); c.moveTo(x - ey * 5, y + ex * 5); c.lineTo(x + ex * 9, y + ey * 9); c.lineTo(x + ey * 5, y - ex * 5); c.closePath(); c.fill();
  }
}
