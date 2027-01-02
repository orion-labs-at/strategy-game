import { Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry, type Material } from 'three';
import type { Gruppe, Kriegsauftrag, Kriegsbildlage, Ortsansicht, Punkt as P, Waffe, Wer } from '../../feldzugsicht';
import { GELAENDE, type Karte } from '../../schnittstelle';
import { KRIEGSBILD as K } from '../../werte/kriegsbild';
import { STUFEN, type Grafikstufe } from '../grafikstufen';
import type { Kamera } from '../kamera';
import { leuchtstoff, type Licht } from '../licht';
import { streu, type Relief } from '../relief';
import type { Modell } from '../modell';
import type { Kasten } from '../schilder';
import { Wirkung } from '../schlacht/wirkung';
import { strecke, sucheWeg } from '../strecken';
import { Kriegsland, Zug, type Beule, type Ring } from './kriegsland';
import { bude, fahne, fuege, geschuetz, graben, lager, laster, mahnmal, ORTSBAUTEN, ortsmodell, panzer, passant, posten, SCHLOTE, schranke, trupp, verhau, zielwimpel } from './kriegsmodelle';
import { Kriegsschilder } from './kriegsschilder';
import { Angriffspfeile, Nachschubbaender, type Band } from './kriegsspuren';

const HOCH = new Vector3(0, 1, 0), M = new Matrix4(), O = new Vector3(), G = new Vector3(), Q = new Quaternion(), F = new Color();
const WEISS = '#ffffff', EIGEN = '#8db6dc', GEGNER = '#f5a957', WAGEN = { wir: '#a3b58a', die: '#d59b62' }, FERN = 0.45;
/** Im Alltag fährt jeder, was er hat, und trägt, was er mag. */
const BUNT = ['#8fb0c4', '#c98a55', '#9fb37a', '#d8c08a', '#b9a3a0'], MAENTEL = ['#ffffff', '#d9c9a8', '#a8bccb', '#e0b28c', '#b6c79c', '#e6cf8f'], DREHUNG = 0.32;
/** Neben dem Haus, wo keine Besitzfahne weht. Der erste Platz im eigenen Land gilt. */
const WIMPELPLATZ: readonly P[] = [[0.44, 0.34], [0.5, -0.1], [0.05, 0.55], [-0.44, -0.2]];
const klemme = (w: number, a: number, b: number): number => Math.min(b, Math.max(a, w));

/** Viele gleiche Teile in einem Aufruf, mit festem Vorrat. Wer keinen Platz mehr findet, fällt weg. */
class Reihe {
  readonly netz: InstancedMesh; private n = 0;
  constructor(g: Group, form: BufferGeometry, private readonly platz: number, stoff: Material, wirft: boolean) {
    const m = this.netz = new InstancedMesh(form, stoff, platz); m.setColorAt(0, F.set(WEISS)); m.castShadow = wirft; m.receiveShadow = true; m.frustumCulled = m.visible = false; m.renderOrder = 3; m.instanceMatrix.setUsage(DynamicDrawUsage); g.add(m);
  }
  setze(x: number, y: number, z: number, w = 0, farbe = WEISS, gross = 1): void { if (this.n >= this.platz || gross < 0.02) return; this.netz.setMatrixAt(this.n, M.compose(O.set(x, y, z), Q.setFromAxisAngle(HOCH, w), G.setScalar(gross))); this.netz.setColorAt(this.n++, F.set(farbe)); }
  fertig(): void { const { netz: m } = this; m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; } this.n = 0; }
  gibFrei(): void { this.netz.geometry.dispose(); this.netz.dispose(); }
}
type Figur = { art: Waffe; wer: Wer; x: number; y: number; w: number; soll: Ort3; gross: number; kampf: P | null; faehrt: boolean; fahne: boolean };
type P2 = { x: number; y: number }; type Ort3 = P2 & { w: number };
const frei = (l: readonly P2[], x: number, y: number, luft: number = K.luft): boolean => l.every(q => Math.hypot(q.x - x, q.y - y) > luft);
export interface Gruppenort { x: number; y: number; h: number }

/**
 * Der Krieg auf der Landkarte: Land, Linie, Nachschub, Pfeile, Truppen und Schilder. Liest nur die fertige Lage und merkt sich nichts, was die Regeln wissen müssten.
 * Vom Gegner zeigt es genau das, was in der Lage steht: Wo niemand nachgesehen hat, stehen einfache Leute, so viele, wie geschätzt sind.
 */
export class Kriegsbild {
  readonly gruppe = new Group();
  /** Felder mit Häusern des Kriegs. Dort machen Bäume und Gleise Platz. */
  felder: readonly number[] = [];
  /** Hier raucht es, wenn im Wald wieder Alltag ist */
  schlote: readonly { nr: number; x: number; y: number; z: number; stark: boolean }[] = [];
  /** Wer danach durch den Wald läuft: zwischen welchen zwei Stellen und wohin er dort schaut */
  private leute: { a: Ort3; b: Ort3; eile: number; farbe: string }[] = [];
  private readonly truppen = new Group(); private readonly stoff: Material; private readonly wirft: boolean; private readonly r: Record<string, Reihe>; private readonly wirkung: Wirkung;
  private readonly baender: Nachschubbaender; private readonly pfeile: Angriffspfeile; private readonly tafeln = new Kriegsschilder(); private land: Kriegsland | null = null; private haeuser: Mesh | null = null; private stein: Mesh | null = null;
  private linie: Zug[] = []; private wege = new Map<string, Zug | null>(); private boegen = new Map<string, Zug>(); private plaetze = new Map<string, Ort3[]>(); private seit = new Map<string, number>(); private figuren = new Map<string, Figur>(); private stellung: { x: number; y: number; h: number; w: number; wir: boolean; voll: boolean; weg: boolean }[] = []; private draht: { x: number; y: number; h: number; w: number; weg: boolean }[] = [];
  private lage: Kriegsbildlage | null = null; private kartenstand = -1; private stehen = ''; private uhr: number | null = null; private ruhig = false; private kamera: Kamera | null = null;
  /** Wofür Linie, Häuser, Bänder und Pfeile zuletzt gebaut wurden */
  private stand = { linie: null as unknown, haeuser: '', band: '', pfeil: '' };

  constructor(private readonly relief: Relief, private karte: Karte, licht: Licht, private readonly stufe: Grafikstufe) {
    const s = this.stoff = leuchtstoff(licht, 'fahrzeug'), g = this.truppen, w = this.wirft = STUFEN[stufe].schatten > 0;
    // Truppen kommen nach der Haut über dem Land an die Reihe. Sonst läge deren Farbe auch auf ihnen.
    s.transparent = true; g.renderOrder = 1; this.wirkung = new Wirkung(K.wirkung[stufe], (x, y) => this.boden(x, y)); this.wirkung.gruppe.renderOrder = 1;
    this.baender = new Nachschubbaender(relief); this.pfeile = new Angriffspfeile(relief); this.gruppe.add(this.baender.netz, this.pfeile.netz, g, this.wirkung.gruppe);
    this.r = {
      truppwir: new Reihe(g, trupp(false), 48, s, w), truppdie: new Reihe(g, trupp(true), 48, s, w), panzer: new Reihe(g, panzer(), 30, s, w), geschuetz: new Reihe(g, geschuetz(), 24, s, w), laster: new Reihe(g, laster(), 56, s, w),
      wir: new Reihe(g, fahne(0), 30, s, w), die: new Reihe(g, fahne(1), 30, s, w), ziel: new Reihe(g, zielwimpel(), 1, s, w), lager: new Reihe(g, lager().geometrie(), 8, s, w), graben: new Reihe(g, graben().geometrie(), 56, s, false), passant: new Reihe(g, passant(), 20, s, w),
      ...stufe !== 'einfach' && { postenwir: new Reihe(g, posten(false), 24, s, false), postendie: new Reihe(g, posten(true), 24, s, false), verhau: new Reihe(g, verhau().geometrie(), 24, s, false) },
    };
  }
  private boden(x: number, y: number): number { return Math.max(0.03, this.relief.hoehe(x, y)); }

  /* ---------- Neu bauen, höchstens ein Stück je Bild ---------- */

  /** Baut nur neu, was sich geändert hat: Linie, Häuser und Gräben, Bänder oder Pfeile. Je Aufruf höchstens eins davon. `karte` nur, wenn sich gebaute Felder geändert haben könnten. */
  stelle(l: Kriegsbildlage, karte = this.karte): void {
    this.lage = l; const s = this.stand;
    if (karte.stand !== this.kartenstand) { this.karte = karte; this.kartenstand = karte.stand; this.wege.clear(); this.plaetze.clear(); s.haeuser = s.band = ''; }
    if (!this.land) { this.land = new Kriegsland(this.relief, karte, l.fenster); this.gruppe.add(this.land.gruppe); return; }
    if (s.linie !== l.linien) { s.linie = l.linien; this.linie = this.land.ziehe(l, this.ruhig); this.plaetze.clear(); s.haeuser = ''; return; }
    const haeuser = `${l.zustand} ${l.alltag?.offen}`; if (s.haeuser !== haeuser) { s.haeuser = haeuser; this.stelleHaeuser(l); this.stelleGraeben(l); this.raeume(l); return; }
    const band = [...l.wege.map(w => `${w.von} ${w.nach} ${w.last >= 1 ? 1 : 0}`), ...(l.abgerissen ?? []).map(a => `x${a.von} ${a.nach}`)].join();
    if (s.band !== band) {
      s.band = band; const b: Band[] = []; for (const w of l.wege) { const zug = this.weg(w.von, w.nach); if (zug) b.push({ zug, wer: w.wer === 'wir' ? 0 : 1, lauf: w.last >= 1 ? 1 : 0 }); }
      for (const a of l.abgerissen ?? []) { const zug = this.weg(a.von, a.nach); if (zug) b.push({ zug, wer: a.wer === 'wir' ? 0 : 1, lauf: 2 }); } this.baender.stelle(b); return;
    }
    const pfeil = l.pfeile.map(p => `${p.wer} ${p.art} ${p.orte.join(' ')}`);
    if (s.pfeil !== pfeil.join()) {
      s.pfeil = pfeil.join(); for (const k of this.seit.keys()) if (!pfeil.includes(k)) this.seit.delete(k); for (const k of pfeil) if (!this.seit.has(k)) this.seit.set(k, this.ruhig || this.uhr === null ? -99 : this.uhr);
      this.pfeile.stelle(l.pfeile.map((p, i) => ({ zug: this.bogen(p.orte), wer: p.wer === 'wir' ? 0 : 1, art: p.art, ab: this.seit.get(pfeil[i])! }))); this.raeume(l);
    }
  }
  /** Weg von Ort zu Ort, am liebsten auf der Straße und immer im eigenen Land */
  private weg(von: number, nach: number): Zug | null {
    const auf = `${von} ${nach}`, da = this.wege.get(auf); if (da !== undefined) return da;
    const { karte: k, lage } = this, n = k.breite, feld = (o: number): number => { const [x, y] = lage!.orte[o].ort; return Math.round(y) * n + Math.round(x); }, a = feld(von), b = feld(nach), rand = (f: number): boolean => [1, -1, n, -n, n + 1, n - 1, 1 - n, -n - 1].some(d => k.bezirk[f + d] < 0);
    const kosten = (f: number): number => k.bezirk[f] < 0 || k.gelaende[f] === GELAENDE.wasser ? Infinity : (k.weg[f] ? 1 : k.gelaende[f] === GELAENDE.fluss ? 5 : k.gelaende[f] === GELAENDE.gebirge ? 3.6 : k.gelaende[f] === GELAENDE.wald ? 2.2 : 1.8) + (k.bebaut[f] && f !== b ? 5 : 0) + (rand(f) ? 2.5 : 0);
    const felder = sucheWeg(n, a, f => f === b, kosten), p = felder && strecke(felder, n).punkte, z = p && p.length > 4 ? new Zug(p.filter((_, i) => i % 3 === 0 || i === p.length - 1).map(q => [q.x, q.y] as const)) : null; this.wege.set(auf, z); return z;
  }
  /** Leicht gebogener Zug von Ort zu Ort. Er nimmt den Bogen, der am weitesten von der Landesgrenze wegbleibt. */
  private bogen(orte: readonly number[]): Zug {
    const auf = orte.join(' '), da = this.boegen.get(auf); if (da) return da;
    const alle = this.lage!.orte, p: P[] = [];
    for (let i = 1; i < orte.length; i++) {
      const [ax, ay] = alle[orte[i - 1]].ort, [bx, by] = alle[orte[i]].ort, l = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / l, dy = (by - ay) / l, von = i === 1 ? 0.42 : 0, bis = i === orte.length - 1 ? 0.36 : 0, m = (b: number): P => [(ax + bx) / 2 + dy * b * l, (ay + by) / 2 - dx * b * l];
      const drin = (b: number): number => { const z = new Zug([[ax, ay], m(b), [bx, by]]).reihe(l / 8); return Math.min(0.3, ...z.map(q => this.land?.haut.drin(q.x, q.y) ?? 0)); };
      // Führt ein Pfeil über mehrere Orte, bleibt er dazwischen möglichst gerade. Sonst wird er zur Schlange.
      let best = 0.1, wert = -9; for (const b of [...orte.length > 2 ? [0] : [], 0.1, -0.1, 0.22, -0.22, 0.34, -0.34, 0.48, -0.48]) { const w = drin(b) - Math.abs(b) * 0.3; if (w > wert + 0.01) { wert = w; best = b; } }
      if (i === 1) p.push([ax + dx * von, ay + dy * von]); p.push(m(best), [bx - dx * bis, by - dy * bis]);
    }
    const z = new Zug(p); this.boegen.set(auf, z); return z;
  }
  /** Auf welchem Feld die Häuser eines Orts im Wald stehen, -1 heißt nirgends. Hat dort jemand gebaut, bleiben Schild und Fahne. Liegt der Ort im Fluss, stehen sie am Ufer. */
  private hausfeld({ id, ort: [x, y] }: Ortsansicht): number {
    const { karte: k } = this, n = k.breite, f = Math.round(y) * n + Math.round(x), nass = (g: number): boolean => k.gelaende[g] === GELAENDE.fluss || k.gelaende[g] === GELAENDE.wasser, frei = (g: number): boolean => k.bezirk[g] >= 0 && !k.bebaut[g] && !k.weg[g] && !nass(g);
    return !ORTSBAUTEN.includes(id) || k.bebaut[f] ? -1 : [f, ...nass(f) ? [f - 1, f + n, f + 1, f - n] : []].find(frei) ?? -1;
  }
  private stelleHaeuser(l: Kriegsbildlage): void {
    const n = this.karte.breite, steht = l.zustand > K.haeuserBis ? [] : l.orte.map(o => ({ id: o.id, f: this.hausfeld(o) })).filter(o => o.f >= 0);
    this.plaetze.clear(); const tor = this.schranke(l), markt = l.alltag ? this.marktfeld(l, steht.find(o => o.id === 'dreiwasser')?.f ?? -1) : -1, neu = `${steht.map(o => o.f).join()} ${l.mahnmal} ${l.alltag?.offen} ${markt} ${tor?.x}`; if (neu === this.stehen) return;
    this.stehen = neu; this.weg3(this.haeuser); this.weg3(this.stein); this.haeuser = this.stein = null; this.felder = [...steht.map(o => o.f), ...markt >= 0 ? [markt] : []];
    const fest = (form: BufferGeometry): Mesh => { const m = new Mesh(form, this.stoff); m.castShadow = this.wirft; m.receiveShadow = true; m.renderOrder = 3; this.truppen.add(m); return m; };
    const orte = steht.map(({ id, f }) => { const x = f % n, y = Math.floor(f / n), h = [0, 0.3, -0.3].flatMap(a => [0, 0.3, -0.3].map(b => this.relief.hoehe(x + a, y + b))), hoch = id === 'burg' ? Math.max(...h) : h.reduce((s, v) => s + v, 0) / 9; return { id, x, y, m: new Matrix4().makeRotationY(DREHUNG).setPosition(x, Math.max(hoch, 0.06), y) }; });
    const buden = this.belebe(l, orte, markt), da = (m: Modell, { x, y, w }: Ort3) => [m.geometrie(), new Matrix4().makeRotationY(w).setPosition(x, this.boden(x, y), y)] as const;
    if (orte.length) this.haeuser = fest(fuege([...orte.map(({ id, m }) => [ortsmodell(id)!.geometrie(), m] as const), ...buden.map((b, i) => da(bude(i), b)), ...tor && steht.some(o => o.id === 'zollhaus') ? [da(schranke(!!l.alltag?.offen), tor)] : []]));
    if (l.mahnmal) { const [x, y] = l.mahnmal; this.stein = fest(mahnmal().geometrie()); this.stein.position.set(x, this.boden(x, y) + 0.02, y); this.stein.rotation.y = 0.32; }
  }
  /** Kurz vor dem Waagehaus quer über der Straße aus Regensburg */
  private schranke(l: Kriegsbildlage): Ort3 | null { const nr = (id: string): number => l.orte.findIndex(o => o.id === id), z = this.weg(nr('regensburg'), nr('zollhaus')); return z && z.ort(z.laenge - 0.62); }
  /** Ein freies Feld neben Dreiwasser für den Markt, am liebsten im Westen, oder -1. Am Stein wird nicht gehandelt. */
  private marktfeld({ mahnmal }: Kriegsbildlage, stadt: number): number {
    const { karte: k } = this, n = k.breite; if (stadt < 0) return -1;
    return [-1, -n - 1, -n, 1 - n, 1, n - 1, n, n + 1].map(d => stadt + d).find(f => k.bezirk[f] >= 0 && !k.bebaut[f] && !k.weg[f] && ![GELAENDE.fluss, GELAENDE.wasser, GELAENDE.gebirge].includes(k.gelaende[f] as never) && (!mahnmal || Math.hypot(mahnmal[0] - f % n, mahnmal[1] - Math.floor(f / n)) > 0.8)) ?? -1;
  }
  /** Danach wird wieder geheizt, neben Dreiwasser ist Markt, und Leute sind unterwegs. Zurück kommen die Stände. */
  private belebe(l: Kriegsbildlage, orte: readonly { id: string; x: number; y: number; m: Matrix4 }[], markt: number): Ort3[] {
    this.leute = []; this.schlote = []; if (!l.alltag) return [];
    this.schlote = orte.flatMap(({ id, m }) => (SCHLOTE[id] ?? []).map(s => O.set(...s).applyMatrix4(m).clone())).map(({ x, y, z }, i) => ({ nr: 9e6 + i, x, y, z, stark: false }));
    const n = this.karte.breite, mx = markt % n, my = Math.floor(markt / n), geh = (a: Ort3, b: Ort3): void => { const i = this.leute.length; this.leute.push({ a, b, eile: 0.7 + streu(i, 4) * 0.6, farbe: MAENTEL[i % MAENTEL.length] }); };
    // Zwei Reihen mit einer Gasse, alle Theken nach Süden, damit man sieht, was es gibt
    const buden: Ort3[] = markt < 0 ? [] : [[-0.26, -0.22], [0.1, -0.26], [-0.1, 0.22], [0.28, 0.16]].map(([x, y], i) => ({ x: mx + x, y: my + y, w: (streu(i, 3) - 0.5) * 0.5 }));
    const vor = (b: Ort3, i: number): Ort3 => { const s = (i % 3 - 1) * 0.1; return { x: b.x + Math.sin(b.w) * 0.17 + Math.cos(b.w) * s, y: b.y + Math.cos(b.w) * 0.17 - Math.sin(b.w) * s, w: b.w + Math.PI + s * 3 }; };
    for (let i = 0; i < (buden.length && 9); i++) geh(vor(buden[i % 4], i), vor(buden[(i * 2 + 1) % 4], i + 1));
    for (const o of orte) if (o.id === 'zollhaus' || o.id === 'fuchsgrund') {
      const p = Array.from({ length: 12 }, (_, i) => { const w = 0.4 + i / 6 * Math.PI, x = o.x + Math.cos(w) * 0.58, y = o.y + Math.sin(w) * 0.58; return { x, y, w: Math.atan2(o.x - x, o.y - y) }; }).filter(q => this.frei(q.x, q.y));
      for (let i = 0; i < Math.min(4, p.length - 1); i++) geh(p[i * 3 % p.length], p[(i * 3 + 1) % p.length]);
    }
    return buden;
  }
  private weg3(m: Mesh | null): void { if (m) { this.truppen.remove(m); m.geometry.dispose(); } }

  /** Trocken, nicht zu steil, im eigenen Land und nicht im Haus */
  private frei(x: number, y: number, rand = 0.2): boolean {
    const { karte: k } = this, f = Math.round(y) * k.breite + Math.round(x), h = [[0, 0], [0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]].map(([a, b]) => this.relief.gehhoehe(x + a, y + b));
    return k.bezirk[f] >= 0 && this.land!.haut.drin(x, y) > rand && Math.min(...h) > 0.09 && Math.max(...h) - Math.min(...h) < 0.3 && !((k.bebaut[f] || this.felder.includes(f)) && Math.max(Math.abs(x - Math.round(x)), Math.abs(y - Math.round(y))) < 0.45);
  }
  /** Gräben beiderseits der Linie. Im Fels, im Wasser und dicht an der Grenze gräbt niemand. */
  private stelleGraeben(l: Kriegsbildlage): void {
    this.stellung = []; this.draht = []; if (l.zustand !== 1) return; let i = 0;
    for (const z of this.linie) for (const q of z.reihe(K.graben)) { i++; if (i % 2 && [-0.4, 0, 0.4].every(k => this.frei(q.x + Math.sin(q.w) * k, q.y + Math.cos(q.w) * k, 0.3))) this.draht.push({ x: q.x, y: q.y, h: this.relief.hoehe(q.x, q.y) + 0.01, w: q.w + Math.PI / 2, weg: false }); for (const seite of [-1, 1]) {
      // Links in Laufrichtung steht der Gegner.
      const x = q.x + Math.cos(q.w) * K.vor * seite, y = q.y - Math.sin(q.w) * K.vor * seite, tx = Math.sin(q.w) * 0.36, ty = Math.cos(q.w) * 0.36;
      if (![-1, 0, 1].every(k => this.frei(x + tx * k, y + ty * k, 0.3)) || l.orte.some(o => Math.hypot(o.ort[0] - x, o.ort[1] - y) < 0.75)) continue;
      const h = [-1, 0, 1].map(k => this.relief.hoehe(x + tx * k, y + ty * k)); if (Math.max(...h) - Math.min(...h) > 0.2) continue;
      const wir = this.land!.haut.seite(x, y) < 0, vorn = Math.atan2(-Math.cos(q.w) * seite, Math.sin(q.w) * seite); this.stellung.push({ x, y, h: (h[0] + h[1] + h[2]) / 3 + 0.02, w: vorn, wir, voll: (i + (seite > 0 ? 1 : 0)) % 2 === 0, weg: false });
    } }
  }
  /** Wo ein Pfeil durchgeht, ist kein Graben. Sonst sähe er zerschnitten aus. */
  private raeume(l: Kriegsbildlage): void { const p = l.pfeile.flatMap(q => this.bogen(q.orte).reihe(0.25)); for (const s of [...this.stellung, ...this.draht]) s.weg = p.some(q => Math.hypot(q.x - s.x, q.y - s.y) < 0.55); }
  /** Freie Stellen rund um einen Ort, die besten zuerst: auf der Seite zum Gegner, oder mit `hinten` auf der anderen */
  private um(o: number, wer: Wer, hinten = false): Ort3[] {
    const auf = `${o} ${wer} ${hinten}`, da = this.plaetze.get(auf); if (da) return da;
    const { orte } = this.lage!, [x, y] = orte[o].ort, { karte: k } = this; let nah: P | null = null, d = 99; for (const q of orte) { const e = Math.hypot(q.ort[0] - x, q.ort[1] - y); if (q.wer !== wer && e < d) { d = e; nah = q.ort; } }
    const vor = nah ? Math.atan2(nah[0] - x, nah[1] - y) : wer === 'wir' ? Math.PI / 2 : -Math.PI / 2, los = vor + (hinten ? Math.PI : 0), alle: (Ort3 & { wert: number })[] = [];
    for (const r of [0.62, 0.86, 1.12, 1.4]) for (let i = 0; i < 16; i++) {
      const dw = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, a = los + dw, px = x + Math.sin(a) * r, py = y + Math.cos(a) * r; if (!this.frei(px, py)) continue;
      const seite = this.land!.haut.seite(px, py) * (wer === 'die' ? 1 : -1), f = Math.round(py) * k.breite + Math.round(px); alle.push({ x: px, y: py, w: vor, wert: r * 0.8 + Math.abs(dw) * 0.3 + (seite < 0.15 ? 2 : 0) + (k.weg[f] ? 0.25 : 0) + (k.gelaende[f] === GELAENDE.wald && !this.felder.includes(f) ? 0.35 : 0) });
    }
    /* Erst locker, dann dichter, wo wenig Platz ist. */
    const l: Ort3[] = []; alle.sort((a, b) => a.wert - b.wert); for (const luft of [0.5, K.luft]) for (const p of alle) if (l.length < 16 && frei(l, p.x, p.y, luft)) l.push(p);
    if (!l.length) l.push({ x, y, w: vor }); this.plaetze.set(auf, l); return l;
  }

  /* ---------- Truppen ---------- */

  /** Plätze für die Figuren einer Gruppe. `da`: Dort steht schon jemand. Ist um den Ort alles voll, stehen weniger da, aber nie zwei ineinander. Wie viele es sind, sagt das Schild. */
  private reiheAuf(g: Gruppe, n: number, da: readonly P2[]): Ort3[] {
    const l = this.lage!, belege = (ort: number, wie: number, mit: readonly Ort3[] = []): Ort3[] => { const p = this.um(ort, g.wer), l = p.filter(q => frei(da, q.x, q.y) && frei(mit, q.x, q.y)).slice(0, wie); return l.length || mit.length ? l : [p[da.length % p.length]]; };
    if (g.nach === null || g.tut === 'steht') return belege(g.ort, n);
    if (g.tut === 'marschiert') {
      const z = this.weg(g.ort, g.nach); if (!z) return belege(g.ort, n); const kopf = 0.3 + g.unterwegs * (z.laenge - 0.3);
      return Array.from({ length: n }, (_, i) => { const q = z.ort(kopf - i * 0.46), los = kopf - i * 0.46 < 0 ? (i % 2 ? 0.32 : -0.32) : 0, l = [los, 0.32, -0.32, 0].map(s => ({ x: q.x + Math.cos(q.w) * s, y: q.y - Math.sin(q.w) * s, w: q.w })); return l.find((p, i) => (!i || this.frei(p.x, p.y)) && frei(da, p.x, p.y)) ?? l[0]; });
    }
    // Angriff: links und rechts neben dem Pfeil, je weiter der Kampf ist, desto näher dran
    const z = this.bogen([g.ort, g.nach]), wo = l.orte[g.nach], t = z.laenge * (0.2 + 0.3 * wo.fortschritt / 100), fertig: Ort3[] = [];
    for (let i = 0; i < n; i++) {
      const seite = i % 2 ? 1 : -1; let p: Ort3 | null = null;
      for (const [zurueck, breit] of [[0, 0.5], [0.25, 0.5], [0, 0.75], [0.25, 0.8], [0.5, 0.55], [-0.2, 0.6]]) for (const s of [seite, -seite]) { if (p) break; const q = z.ort(t - Math.floor(i / 2) * 0.42 - zurueck), x = q.x + Math.cos(q.w) * breit * s, y = q.y - Math.sin(q.w) * breit * s; if (this.frei(x, y, 0.15) && frei(fertig, x, y, 0.38) && frei(da, x, y)) p = { x, y, w: Math.atan2(wo.ort[0] - x, wo.ort[1] - y) }; }
      const q = p ?? belege(g.ort, 1, fertig)[0]; if (q) fertig.push(q);
    }
    return fertig;
  }
  private stelleTruppen(l: Kriegsbildlage, dt: number): void {
    const da = new Set<string>(), steht: P2[] = [], zug = this.ruhig ? 1 : 1 - Math.exp(-dt * K.zug);
    for (const g of l.gruppen) {
      const n = Math.min(K.hoechstens, g.zahl * K.jeVerband[this.stufe]), arten: readonly Waffe[] = g.arten.length ? g.arten : ['infanterie'], ziel = g.tut === 'greiftAn' && g.nach !== null ? l.orte[g.nach].ort : null, angreifer = ziel ? null : l.gruppen.find(x => x.wer !== g.wer && x.tut === 'greiftAn' && x.nach === g.ort), feind = ziel ?? (angreifer ? l.orte[angreifer.ort].ort : null);
      this.reiheAuf(g, n, steht).forEach((soll, i) => {
        steht.push(soll); const name = `${g.nr} ${i}`; let f = this.figuren.get(name); da.add(name);
        if (feind && !ziel) soll = { ...soll, w: Math.atan2(feind[0] - soll.x, feind[1] - soll.y) };
        if (!f) this.figuren.set(name, f = { art: 'infanterie', wer: g.wer, ...soll, soll, gross: this.ruhig || this.uhr === null ? 1 : 0, kampf: null, faehrt: false, fahne: false });
        const dx = soll.x - f.x, dy = soll.y - f.y, weit = Math.hypot(dx, dy); f.art = arten[i % arten.length]; f.wer = g.wer; f.soll = soll; f.kampf = feind; f.fahne = i === 0 && g.tut === 'greiftAn'; f.faehrt = weit > 0.1 || g.tut === 'marschiert'; f.gross = Math.min(1, f.gross + dt * 2.5);
        if (weit > K.sprung) { f.x = soll.x; f.y = soll.y; f.w = soll.w; f.gross = this.ruhig ? 1 : 0; return; }
        f.x += dx * zug; f.y += dy * zug; const w = weit > 0.25 ? Math.atan2(dx, dy) : soll.w, dw = Math.atan2(Math.sin(w - f.w), Math.cos(w - f.w)); f.w += dw * (this.ruhig ? 1 : 1 - Math.exp(-dt * 5));
      });
    }
    for (const k of this.figuren.keys()) if (!da.has(k)) this.figuren.delete(k);
  }
  /** Mitte einer Gruppe, wie sie gerade zu sehen ist */
  private mitte = (nr: number): Gruppenort | null => { let x = 0, y = 0, n = 0; for (let i = 0; i < K.hoechstens; i++) { const f = this.figuren.get(`${nr} ${i}`); if (!f) break; x += f.x; y += f.y; n++; } return n ? { x: x / n, y: y / n, h: this.relief.gehhoehe(x / n, y / n) } : null; };

  /* ---------- Je Bild ---------- */

  zeichne(a: Kriegsauftrag, uhr: number, weite: number, nacht: number): void {
    const l = a.lage, { land, r, wirkung: W } = this, dt = this.uhr === null ? 0 : klemme(uhr - this.uhr, 0, 0.25), t = a.ruhig ? 2.2 : uhr, gross = 1 + 1.1 * Math.max(0, weite - FERN), G2 = 1 + 0.8 * Math.max(0, weite - FERN), ruhig = a.ruhig; this.ruhig = ruhig; this.lage = l;
    if (!land) return; this.stelleTruppen(l, dt); this.uhr = uhr;
    const beulen: Beule[] = [], ringe: Ring[] = []; W.beginne();
    for (const p of l.pfeile) {
      if (p.art !== 'angriff' || beulen.length >= K.beulen) continue; const [von, nach] = p.orte, o = l.orte[nach], f = o.fortschritt / 100, z = this.bogen([von, nach]), q = z.ort(z.laenge * (0.45 + 0.45 * f)); beulen.push({ x: q.x, y: q.y, r: 0.55 + 0.25 * f, hub: (p.wer === 'wir' ? -1 : 1) * (0.25 + 1.0 * f) });
    }
    const ring = (o: number, art: Ring['art'], breit: number): void => { if (o >= 0 && l.orte[o] && !l.orte[o].leise && ringe.length < K.ringe) ringe.push({ x: l.orte[o].ort[0], y: l.orte[o].ort[1], r: breit, art }); };
    for (const o of new Set(l.gruppen.filter(g => g.kessel).map(g => g.ort))) ring(o, 'kessel', 1.05); ring(a.wahl, 'wahl', 0.76); if (a.schwebt !== a.wahl) ring(a.schwebt, 'zeiger', 0.76);
    land.zeichne(dt, t, gross, nacht, l.zustand === 1 ? 0 : 1, ruhig, beulen, ringe); this.baender.zeichne(t, gross, nacht); this.pfeile.zeichne(ruhig ? 1e3 : uhr, gross, nacht);
    for (const s of this.stellung) { if (s.weg || Math.abs(land.haut.seite(s.x, s.y)) > 0.9) continue; r.graben.setze(s.x, s.h, s.y, s.w, s.wir ? WEISS : '#d9b48c'); if (s.voll) (s.wir ? r.postenwir : r.postendie)?.setze(s.x, s.h, s.y, s.w, s.wir ? EIGEN : '#fff1e0'); }
    for (const d of this.draht) if (!d.weg) r.verhau?.setze(d.x, d.h, d.y, d.w);
    for (const w of l.wege) this.laster(w, t);
    for (const [von, nach] of l.alltag?.wege ?? []) this.haendler(von, nach, K.handel[l.alltag!.offen ? 0 : 1], t);
    this.leute.forEach((p, i) => this.geht(p, i, t, ruhig));
    for (const o of l.orte) {
      const [x, y] = o.ort, zeige = (wer: Wer, dx: number, dy: number, k: number): void => { const fx = x + dx, fy = y + dy; r[wer].setze(fx, this.boden(fx, fy), fy, 0.2 + (ruhig ? 0 : Math.sin(t * 1.3 + o.nr) * 0.1), WEISS, k * G2); };
      // Im Frieden weht an den eigenen Orten nichts, und niemand schlägt dort ein Lager auf.
      if (o.leise) continue;
      zeige(o.wer, -0.44, 0.34, 0.95); if (o.umkaempft && o.greiftAn && l.pfeile.some(p => p.art === 'angriff' && p.orte[1] === o.nr)) { const p = l.pfeile.find(q => q.art === 'angriff' && q.orte[1] === o.nr)!, z = this.bogen(p.orte), q = z.ort(z.laenge * 0.1); r[o.greiftAn].setze(q.x, this.boden(q.x, q.y), q.y, 0.3, WEISS, 0.95 * G2); }
      if (o.nr === l.auftrag) { const [dx, dy] = WIMPELPLATZ.find(([a, b]) => land.haut.drin(x + a, y + b) > 0.2) ?? [0, 0]; r.ziel.setze(x + dx, this.boden(x + dx, y + dy), y + dy, 0.2 + (ruhig ? 0 : Math.sin(t * 1.3 + 2) * 0.12), WEISS, 1.15 * G2); }
      if (o.lager && l.zustand < 2) { const p = this.um(o.nr, o.wer, true)[0]; r.lager.setze(p.x, this.boden(p.x, p.y) + 0.01, p.y, 0.3, WEISS, G2); }
      if (o.umkaempft) this.gefecht(o.nr, x, y, o.sturm, t, ruhig);
    }
    let nr = 0; for (const f of this.figuren.values()) this.figur(f, nr++, t, G2, ruhig);
    W.ende(); for (const x of Object.values(r)) x.fertig();
  }
  private figur(f: Figur, nr: number, t: number, gross: number, ruhig: boolean): void {
    const { r, wirkung: W } = this, wir = f.wer === 'wir', h = this.relief.gehhoehe(f.x, f.y) + 0.012, g = f.gross * gross, leute = f.art === 'infanterie', geht = f.faehrt && leute && !ruhig ? Math.abs(Math.sin(t * 7 + nr)) * 0.02 : 0;
    (leute ? r[`trupp${f.wer}`] : f.art === 'panzer' ? r.panzer : r.geschuetz).setze(f.x, h + geht, f.y, f.w + (leute ? (streu(nr, 3) - 0.5) * 0.3 : 0), leute ? wir ? EIGEN : '#fff1e0' : wir ? EIGEN : GEGNER, g);
    W.schatten(f.x, f.y, leute ? 0.62 : 0.55, leute ? 0.5 : 0.85, f.w); if (f.fahne) r[f.wer].setze(f.x - Math.sin(f.w) * 0.24, h, f.y - Math.cos(f.w) * 0.24, 0.25, WEISS, 0.9 * g);
    if (f.faehrt && !leute && !ruhig) W.staub(f.x, f.y, f.w, t + nr, 0.6);
    if (!f.kampf || f.faehrt) return;
    // Jede Figur schießt in ihrem eigenen Takt. Gewehre knattern, Rohre lassen sich Zeit.
    const takt = leute ? 1.1 : 3.1, s = (t + streu(nr, 9) * takt) % takt, w = Math.atan2(f.kampf[0] - f.x, f.kampf[1] - f.y), vor = leute ? 0.36 : 0.55, x = f.x + Math.sin(w) * vor, y = f.y + Math.cos(w) * vor;
    W.muendung(x, h + (leute ? 0.32 : 0.28), y, w, s / 0.13, leute ? 0.4 : 0.85, leute ? 0 : 0.3, ruhig); if (!leute) W.pulverrauch(x, h + 0.28, y, w, s, 0.9);
    if (!ruhig && leute) W.leuchtspur([x, h + 0.3, y], [f.kampf[0] + (streu(nr, Math.floor(t)) - 0.5) * 0.7, this.boden(...f.kampf) + 0.25, f.kampf[1] + (streu(Math.floor(t), nr) - 0.5) * 0.7], s / 0.35, wir ? '#d8ecff' : '#ffd79a', 0.018);
  }
  /** Rauch und Einschläge um einen umkämpften Ort. Beim Sturm brennt es. */
  private gefecht(nr: number, x: number, y: number, sturm: boolean, t: number, ruhig: boolean): void {
    const W = this.wirkung, { karte: k, land } = this;
    // Auch Feuer bleibt im Land: Liegt die Stelle dahinter, dreht sie sich um den Ort, bis sie passt.
    const ort = (i: number, r: number): P => { for (let n = 0; n < 8; n++) { const a = streu(nr, i, 5) * 6.3 + n * 0.8, p = x + Math.cos(a) * r, q = y + Math.sin(a) * r; if (k.bezirk[Math.round(q) * k.breite + Math.round(p)] >= 0 && land!.haut.drin(p, q) > 0.15) return [p, q]; } return [x, y]; };
    for (let i = 0; i < 2; i++) { const [a, b] = ort(i, 0.42 + i * 0.2), h = this.boden(a, b); if (sturm || i === 0) W.brand(a, h - 0.02, b, t + i, sturm ? 0.42 : 0.22, ruhig); else W.saeule(a, h, b, t, 0.3, 0.6, 1.8); }
    for (let i = 0; i < 4; i++) { const [a, b] = ort(i + 4, 0.55 + 0.35 * streu(nr, i, 8)); W.trichter(a, b, 0.13, nr * 9 + i); }
    if (ruhig) return; const takt = sturm ? 1.5 : 2.6;
    for (let i = 0; i < 2; i++) { const z = t / takt + i * 0.5, n = Math.floor(z), [a, b] = ort(n * 3 + i, 0.4 + 0.6 * streu(n, i, nr)); W.einschlag(a, b, (z - n) * takt, sturm ? 0.42 : 0.32, n * 7 + i, false, this.relief.hoehe(a, b) < 0); }
  }
  /** Laster auf den Bändern. Je mehr fährt, desto dichter. Im Stau stehen sie. */
  private laster({ von, nach, wer, last }: Kriegsbildlage['wege'][number], t: number): void {
    const z = this.weg(von, nach); if (!z) return; const stau = last >= 1, abstand = stau ? 0.55 : 2.9 - 1.5 * last, los = stau ? 0.3 : (t * 0.32) % abstand;
    for (let s = los; s < z.laenge - 0.2; s += abstand) { if (s < 0.2) continue; const q = z.ort(s), x = q.x - Math.cos(q.w) * 0.07, y = q.y + Math.sin(q.w) * 0.07; this.r.laster.setze(x, this.relief.gehhoehe(x, y) + 0.03, y, q.w, WAGEN[wer]); }
  }
  /** Händler auf der Straße, jeder in seiner Farbe. Es sind Wagen wie im Krieg, nur ohne Kolonne. */
  private haendler(von: number, nach: number, abstand: number, t: number): void {
    const z = this.weg(von, nach); if (!z) return; const weit = t * K.fahrt + streu(von, nach) * abstand;
    for (let s = weit % abstand; s < z.laenge - 0.2; s += abstand) { if (s < 0.2) continue; const q = z.ort(s), x = q.x - Math.cos(q.w) * 0.08, y = q.y + Math.sin(q.w) * 0.08; this.r.laster.setze(x, this.relief.gehhoehe(x, y) + 0.03, y, q.w, BUNT[Math.abs(Math.round((s - weit) / abstand) * 3 + von + nach) % BUNT.length], 0.9); }
  }
  /** Hingehen, stehen bleiben, zurückgehen, stehen bleiben */
  private geht({ a, b, eile, farbe }: Kriegsbild['leute'][number], i: number, t: number, ruhig: boolean): void {
    const weit = Math.hypot(b.x - a.x, b.y - a.y), dauer = 2 * weit / (0.16 * eile) + 14, u = ruhig ? 0 : (t + streu(i, 7) * dauer) % dauer, gang = (dauer - 14) / 2, hin = klemme(u / gang, 0, 1) - klemme((u - gang - 7) / gang, 0, 1), laeuft = gang > 0 && (u < gang || u > gang + 7 && u < 2 * gang + 7), zurueck = u > gang + 7;
    const x = a.x + (b.x - a.x) * hin, y = a.y + (b.y - a.y) * hin, w = laeuft ? Math.atan2(b.x - a.x, b.y - a.y) + (zurueck ? Math.PI : 0) : (hin > 0.5 ? b : a).w;
    this.r.passant.setze(x, this.boden(x, y) + 0.005 + (laeuft ? Math.abs(Math.sin(t * 7 * eile + i)) * 0.012 : 0), y, w, farbe, 0.62);
  }

  /** Zeichnet Schilder auf die vorhandene zweite Leinwand und meldet belegte Flächen */
  schilder(c: CanvasRenderingContext2D, kamera: Kamera, a: Kriegsauftrag, verdeckt: readonly Kasten[], sekunden = 0): Kasten[] { this.kamera = kamera; return this.tafeln.zeichne(c, kamera, a, verdeckt, sekunden, (x, y) => this.boden(x, y), this.mitte, (von, nach) => { const z = this.weg(von, nach), q = z?.ort(z.laenge * 0.5); return q ? [q.x, q.y] : null; }, a.lage.pfeile.filter(p => p.art === 'plan').flatMap(p => this.bogen(p.orte).reihe(0.4).map((q): P => [q.x, q.y]))); }
  /** Steht hier ein Ort des Kriegs? Dann trägt er schon ein Schild. Ein leiser Ort behält sein gewöhnliches. */
  traegt(x: number, y: number): boolean { return !!this.lage?.orte.some(o => !o.leise && Math.hypot(o.ort[0] - x, o.ort[1] - y) < 1); }
  /** CSS-Pixel. Erst die Schilder, dann die Figuren, dann die Orte */
  treffer(x: number, y: number): { ort: number; gruppe: number | null } | null {
    const da = this.tafeln.treffer(x, y), { kamera: k, lage: l } = this; if (da || !k || !l) return da; let best: { ort: number; gruppe: number | null } | null = null, nah = 0.42 * k.massstab;
    for (const g of l.gruppen) for (let i = 0; i < K.hoechstens; i++) { const f = this.figuren.get(`${g.nr} ${i}`); if (!f) break; const p = k.aufSchirm(f.x, this.boden(f.x, f.y) + 0.2, f.y), d = Math.hypot(p.x - x, p.y - y); if (p.vorn && d < nah) { nah = d; best = { ort: g.ort, gruppe: g.nr }; } }
    if (best) return best; nah = Math.max(14, 0.62 * k.massstab);
    for (const o of l.orte) { if (o.leise) continue; const p = k.aufSchirm(o.ort[0], this.boden(...o.ort) + 0.15, o.ort[1]), d = Math.hypot(p.x - x, p.y - y); if (p.vorn && d < nah) { nah = d; best = { ort: o.nr, gruppe: null }; } }
    return best;
  }
  gibFrei(): void { this.land?.gibFrei(); this.baender.gibFrei(); this.pfeile.gibFrei(); this.wirkung.gibFrei(); this.weg3(this.haeuser); this.weg3(this.stein); for (const x of Object.values(this.r)) x.gibFrei(); this.stoff.dispose(); this.gruppe.removeFromParent(); this.gruppe.clear(); this.figuren.clear(); }
}
