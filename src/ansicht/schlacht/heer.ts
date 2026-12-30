import { Color, CustomBlending, DynamicDrawUsage, GreaterDepth, Group, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3, type BufferGeometry, type Material, type Object3D } from 'three';
import { SCHLACHTBILD, type Punkt, type Truppenart, type Verbandsansicht } from '../../schlachtsicht';
import { lastwagen } from '../fahrzeuge';
import { streu } from '../relief';
import { rueckeFrei, type Grundriss } from './stadtbild';
import { beinchen, gefangener, kaempfer, kreis, lafette, rohr, stange, tuch, turm, wanne } from './truppen';
import type { Wirkung } from './wirkung';

const HOCH = new Vector3(0, 1, 0), QUER = new Vector3(1, 0, 0), farbe = new Color(), M = new Matrix4(), B = new Matrix4(), ort = new Vector3(), dreh = new Quaternion(), kipp = new Quaternion(), mass = new Vector3();
const FARBE = { eigen: '#7fa9cf', gegner: '#f0a250', blass: '#bdb8ab' }, GROSS = 1.2;

/** Der Umriss hinter einem Haus ist schraffiert. Glatt gemalt sah er aus wie Feuer auf dem Dach. */
function umriss(ton: string): MeshBasicMaterial {
  const m = new MeshBasicMaterial({ blending: CustomBlending, color: ton, opacity: 0.6, depthFunc: GreaterDepth, depthWrite: false, toneMapped: false });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() {\nif (mod(gl_FragCoord.x + gl_FragCoord.y, 6.0) < 3.0) discard;'); };
  return m;
}
/** Viele gleiche Teile in einem Zeichenaufruf. Mit `durch` scheint ihr Umriss durch Häuser, die davorstehen. */
export class Reihe {
  readonly netz: InstancedMesh; private readonly hinten?: InstancedMesh; private n = 0;
  constructor(gruppe: Object3D, form: BufferGeometry, private readonly platz: number, stoff: Material, wirft: boolean, durch = '') {
    this.netz = new InstancedMesh(form, stoff, platz); this.netz.renderOrder = 2; this.netz.setColorAt(0, farbe.set('#ffffff')); this.netz.castShadow = wirft; this.netz.receiveShadow = true; this.netz.frustumCulled = false; this.netz.visible = false; this.netz.instanceMatrix.setUsage(DynamicDrawUsage); gruppe.add(this.netz);
    if (durch) { this.hinten = new InstancedMesh(form, umriss(durch), platz); this.hinten.instanceMatrix = this.netz.instanceMatrix; this.hinten.instanceColor = this.netz.instanceColor; this.hinten.renderOrder = 1; this.hinten.frustumCulled = false; this.hinten.visible = false; gruppe.add(this.hinten); }
  }
  /** Ort im Bild, Drehung um die Hochachse, Größe, Farbe, nach vorn gekippt. `teil` hängt an diesem Ort. */
  setze(x: number, y: number, z: number, w: number, gross = 1, hex = '#ffffff', vor = 0, teil?: Matrix4, hoch = gross): void {
    if (this.n >= this.platz) return;
    dreh.setFromAxisAngle(HOCH, w); if (vor) dreh.multiply(kipp.setFromAxisAngle(QUER, vor));
    M.compose(ort.set(x, y, z), dreh, mass.set(gross, hoch, gross)); if (teil) M.multiply(teil);
    this.netz.setMatrixAt(this.n, M); this.netz.setColorAt(this.n++, farbe.set(hex));
  }
  fertig(): void {
    this.netz.count = this.n; this.netz.visible = this.n > 0; if (this.n) { this.netz.instanceMatrix.needsUpdate = true; this.netz.instanceColor!.needsUpdate = true; }
    if (this.hinten) { this.hinten.count = this.n; this.hinten.visible = this.n > 0; } this.n = 0;
  }
}

/** Ein Mann, ein Panzer oder ein Geschütz: Ort in Feldern, Blick, zurückgelegter Weg, Tempo in Feldern je Sekunde und wie sehr es noch da ist */
interface Figur { x: number; y: number; w: number; weg: number; tempo: number; da: number; turm: number }
interface Stand { w: number; fahne: Punkt; spur: Punkt[]; leute: Figur[]; wagen: Figur[]; rohre: Figur[]; laster: Figur[]; salve: number; auf: Punkt }
export interface Salve { womit: Truppenart; wo: Punkt; auf: Punkt | null; sekunde: number }
export interface Heereslage { rest: number; sekunden: number; vergangen: number; ruhig: boolean; frei: Uint8Array; auswahl: readonly number[]; zeiger: number; zieht?: { nr: number; feld: number } | null; /** Vor dem Gefecht steht die Zeit. Wer umgestellt wird, steht sofort dort. */ stellt?: boolean }

const klemme = (w: number, a: number, b: number): number => Math.min(b, Math.max(a, w));
const naeher = (von: number, nach: number, hoechstens: number): number => { const d = Math.atan2(Math.sin(nach - von), Math.cos(nach - von)); return von + klemme(d, -hoechstens, hoechstens); };

/** Stellt alle Verbände auf, die zu sehen sind. Figuren gehen ihren Weg selbst weich nach, damit niemand springt oder durch eine Hauswand läuft. */
export class Heer {
  readonly gruppe = new Group();
  private readonly staende = new Map<number, Stand>(); private readonly staub: [number, number, number, number, number][] = [];
  private readonly r: Record<'mann' | 'gegner' | 'gefangen' | 'bein' | 'wanne' | 'turm' | 'lafette' | 'rohr' | 'laster' | 'stange' | 'blau' | 'orange' | 'weiss' | 'ringBlau' | 'ringOrange' | 'ringWahl' | 'ringZiel', Reihe>;

  constructor(private readonly g: Grundriss, stoff: Material, wirft: boolean, private readonly wirkung: Wirkung) {
    const V = SCHLACHTBILD.verbaende, G = this.gruppe, flach = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), HELL = '#b4b4b4';
    const teil = (f: { geometrie(): BufferGeometry }, n: number, durch = ''): Reihe => new Reihe(G, f.geometrie(), n, stoff, wirft, durch), ring = (f: { geometrie(): BufferGeometry }, n: number): Reihe => { const r = new Reihe(G, f.geometrie(), n, flach, false); r.netz.receiveShadow = false; return r; };
    this.r = {
      mann: teil(kaempfer(false), V * 8, HELL), gegner: teil(kaempfer(true), V * 8, '#ffd9b0'), gefangen: teil(gefangener(), V * 4), bein: teil(beinchen(), V * 20), wanne: teil(wanne(), V, HELL), turm: teil(turm(), V, HELL), lafette: teil(lafette(), V, HELL), rohr: teil(rohr(), V), laster: teil(lastwagen(), V),
      stange: teil(stange(), V * 3), blau: teil(tuch(0), V), orange: teil(tuch(1), V), weiss: teil(tuch(2), V * 2), ringBlau: ring(kreis(1, 0.6, 0.665, '#4f93d2', 0), V), ringOrange: ring(kreis(12, 0.59, 0.675, '#ff9a30', 0.4), V), ringWahl: ring(kreis(1, 0.69, 0.75, '#ffffff', 0), V), ringZiel: ring(kreis(4, 0.9, 1, '#ffffff', 0.34), V * 2),
    };
  }

  /** Ein Ring am Boden, der sich um das Ziel eigener Granaten zusammenzieht. `noch` läuft von 1 bis 0. */
  ziel(feld: Punkt, noch: number): void { const [x, z] = this.g.lege(...feld); this.r.ringZiel.setze(x, 0.04, z, 0.4, 0.32 + noch * 0.42, '#ffd84a'); }

  zeichne(liste: readonly Verbandsansicht[], salven: readonly Salve[], l: Heereslage): void {
    const da = new Set<number>(); this.staub.length = 0;
    for (const v of liste) { da.add(v.nr); this.verband(v, salven, l); }
    for (const nr of this.staende.keys()) if (!da.has(nr)) this.staende.delete(nr);
    // Staub hat den niedrigsten Rang, er bekommt nur, was vom Vorrat übrig ist.
    for (const [x, z, w, t, k] of this.staub) this.wirkung.staub(x, z, w, t, k);
    for (const r of Object.values(this.r)) r.fertig();
  }

  private stand(v: Verbandsansicht, x: number, y: number, w: number): Stand {
    let s = this.staende.get(v.nr);
    if (!s) this.staende.set(v.nr, s = { w, fahne: [NaN, NaN], spur: [[x, y]], leute: [], wagen: [], rohre: [], laster: [], salve: -99, auf: [x, y] });
    return s;
  }
  /** Punkt auf dem Weg hinter dem Verband, so viele Felder zurück */
  private zurueck(s: Stand, weit: number): Punkt {
    let rest = weit;
    for (let i = 0; i < s.spur.length - 1; i++) { const [a, b] = s.spur[i], [c, d] = s.spur[i + 1], L = Math.hypot(c - a, d - b); if (L >= rest && L > 0) return [a + (c - a) * rest / L, b + (d - b) * rest / L]; rest -= L; }
    const [a, b] = s.spur[s.spur.length - 1]; return [a - Math.sin(s.w) * rest, b - Math.cos(s.w) * rest];
  }
  /** Lässt eine Figur zu ihrem Platz gehen. Neue stehen sofort dort. */
  private gehe(gruppe: Figur[], i: number, ziel: Punkt, w: number, l: Heereslage, hoechstens: number, rand: number): Figur {
    const [zx, zy] = rueckeFrei(this.g.stadt.breite, l.frei, ziel[0], ziel[1], rand), f = gruppe[i] ??= { x: zx, y: zy, w, weg: 0, tempo: 0, da: 1, turm: w }, dx = zx - f.x, dy = zy - f.y, d = Math.hypot(dx, dy);
    if (d > 5) { f.x = zx; f.y = zy; f.w = w; f.tempo = 0; return f; }
    if (!l.vergangen) return f;
    const schritt = Math.min(d, hoechstens * l.vergangen, d * (1 - Math.exp(-l.vergangen * 7)) + 0.12 * l.vergangen), tempo = schritt / l.vergangen;
    if (d > 0.001) { f.x += dx / d * schritt; f.y += dy / d * schritt; f.weg += schritt; }
    f.tempo += (tempo - f.tempo) * Math.min(1, l.vergangen * 6);
    f.w = naeher(f.w, f.tempo > 0.3 ? Math.atan2(dx, dy) : w, l.vergangen * SCHLACHTBILD.wende * Math.PI / 180 * (f.tempo > 0.3 ? 1.4 : 1));
    return f;
  }

  private verband(v: Verbandsansicht, salven: readonly Salve[], l: Heereslage): void {
    const { g, r, wirkung } = this, zieht = l.zieht?.nr === v.nr ? l.zieht : null, n = Math.min(1, Math.max(0, l.rest));
    const x = zieht ? zieht.feld % g.stadt.breite : v.vorher[0] + (v.lage[0] - v.vorher[0]) * n, y = zieht ? Math.floor(zieht.feld / g.stadt.breite) : v.vorher[1] + (v.lage[1] - v.vorher[1]) * n;
    const blass = v.gesehenVor > 0, w0 = Math.atan2(v.blick[0], v.blick[1]), s = this.stand(v, x, y, w0), geht = ['geht', 'weicht', 'flieht'].includes(v.haltung) && !blass;
    if (Math.hypot(s.spur[0][0] - x, s.spur[0][1] - y) > (l.stellt ? 0.3 : 4)) { s.fahne = [NaN, NaN]; s.spur = [[x, y]]; s.w = w0; s.leute.length = s.wagen.length = s.rohre.length = s.laster.length = 0; }
    if (Math.hypot(s.spur[0][0] - x, s.spur[0][1] - y) > 0.12) { s.spur.unshift([x, y]); if (s.spur.length > 60) s.spur.length = 60; }
    for (const e of salven) if (e.womit === v.art && Math.hypot(e.wo[0] - v.lage[0], e.wo[1] - v.lage[1]) < 0.01 && e.sekunde > s.salve) { s.salve = e.sekunde; if (e.auf) s.auf = e.auf; }
    const hin = v.feuertAuf && !blass ? v.feuertAuf : null, wohin = hin && !geht ? Math.atan2(hin[0] - x, hin[1] - y) : w0;
    s.w = naeher(s.w, wohin, l.vergangen * SCHLACHTBILD.wende * Math.PI / 180);
    const neige = g.dreh(x, y), f = blass ? FARBE.blass : v.deiner ? FARBE.eigen : FARBE.gegner, [X, Z] = g.lege(x, y);
    // Boden: Blau ein ganzer Ring, Orange einer in Stücken. Der gewählte trägt außen einen gelben, der unter dem Zeiger einen weißen.
    if (v.haltung !== 'ergeben') (v.deiner ? r.ringBlau : r.ringOrange).setze(X, 0.03, Z, v.deiner || l.ruhig ? 0 : l.sekunden * 0.12, 1, blass ? '#8f8f88' : '#ffffff');
    if (l.auswahl.includes(v.nr)) r.ringWahl.setze(X, 0.034, Z, 0, 1, '#ffd84a'); else if (l.zeiger === v.nr) r.ringWahl.setze(X, 0.034, Z, 0, 1, '#fff6dc');
    if (v.art === 'infanterie') this.infanterie(v, s, l, f, neige, hin, geht, blass); else if (v.art === 'panzer') this.panzer(v, s, l, f, neige, hin, geht, blass); else this.artillerie(v, s, l, f, neige, geht, blass);
    if (v.unterBeschuss && !blass && !l.ruhig) this.kugeln(v, x, y, l);
    // Die Fahne weht über den Dächern und sagt, wem der Verband gehört. Wer nur zuletzt gesehen wurde, trägt keine.
    if (v.haltung === 'ergeben' || blass) return;
    const [zx, zy] = rueckeFrei(g.stadt.breite, l.frei, x - Math.cos(s.w) * 0.8 - Math.sin(s.w) * 0.5, y + Math.sin(s.w) * 0.8 - Math.cos(s.w) * 0.5, 0.1), [FX, FZ] = g.lege(...this.fahne(s, zx, zy, l)), weht = l.ruhig ? 0 : Math.sin(l.sekunden * 2.3 + v.nr) * 0.16;
    r.stange.setze(FX, 0, FZ, 0, 1.15); (v.deiner ? r.blau : r.orange).setze(FX, 0.77, FZ, 0.35 + weht, 1.15); wirkung.schatten(FX, FZ, 0.16);
  }

  /** Wer beschossen wird, um den spritzen Putz und Staub. So sieht man es auch ohne das Schild. */
  private kugeln(v: Verbandsansicht, x: number, y: number, l: Heereslage): void {
    for (let i = 0; i < 7; i++) {
      const takt = 0.55 + streu(i, v.nr, 21) * 0.5, uhr = l.sekunden / takt + streu(i, v.nr, 22), nr = Math.floor(uhr) * 7 + i, w = streu(nr, v.nr, 23) * 6.3, weit = 0.35 + streu(nr, v.nr, 24) * 0.95, zx = x + Math.cos(w) * weit, zy = y + Math.sin(w) * weit;
      const [a, b] = rueckeFrei(this.g.stadt.breite, l.frei, zx, zy, 0.02), haus = Math.hypot(a - zx, b - zy) > 0.01, wand = haus && !'~='.includes(this.g.zeichen(Math.round(zx), Math.round(zy)) || '~'), [X, Z] = this.g.lege(a, b);
      if (!haus || wand) this.wirkung.streifschuss(X, wand ? 0.14 + streu(nr, v.nr, 25) * 0.5 : 0.03, Z, (uhr % 1) * takt, nr, wand);
    }
  }
  /** An einer Hausecke liegt der nächste freie Platz plötzlich auf der anderen Seite. Die Fahne geht dorthin, statt zu springen. */
  private fahne(s: Stand, x: number, y: number, l: Heereslage): Punkt {
    const [a, b] = s.fahne, d = Math.hypot(x - a, y - b);
    if (!(d < 5)) return s.fahne = [x, y];
    const n = d ? Math.min(1, 4.5 * l.vergangen / d, 1 - Math.exp(-l.vergangen * 6)) : 0; return s.fahne = [a + (x - a) * n, b + (y - b) * n];
  }

  private infanterie(v: Verbandsansicht, s: Stand, l: Heereslage, f: string, neige: number, hin: Punkt | null, geht: boolean, blass: boolean): void {
    const { g, r, wirkung } = this, voll = Math.max(1, Math.ceil(v.staerke / (100 / SCHLACHTBILD.mann))), ergeben = v.haltung === 'ergeben', flieht = v.haltung === 'flieht', cos = Math.cos(s.w), sin = Math.sin(s.w), [mx, my] = s.spur[0];
    let laeuft = 0;
    for (let i = 0; i < SCHLACHTBILD.mann; i++) {
      if (i >= voll && !s.leute[i]) continue;
      const zufall = (k: number): number => streu(i, v.nr, k) - 0.5; let ziel: Punkt;
      if (geht) { const breit = flieht ? 1.5 : 0.62, [a, b] = this.zurueck(s, Math.floor(i / 2) * (flieht ? 0.75 : 0.58) + zufall(1) * (flieht ? 0.6 : 0.16)), q = ((i % 2) - 0.5) * breit + zufall(2) * (flieht ? 0.9 : 0.14); ziel = [a + cos * q, b - sin * q]; }
      else { const eng = v.haltung === 'duckt' ? 1.25 : 1, a = ((i % 4) - 1.5) * 0.44 * eng + zufall(1) * 0.16, b = (0.5 - Math.floor(i / 4)) * 0.58 * eng + zufall(2) * 0.2, [px, py] = s.spur[0]; ziel = [px + cos * a + sin * b, py - sin * a + cos * b]; }
      const zielt = !!hin && !ergeben && !flieht && (!geht || i % 3 === 0), feuert = zielt && !geht, blick = feuert ? Math.atan2(hin[0] - mx, hin[1] - my) + zufall(3) * 0.2 : s.w + zufall(4) * (ergeben ? 1.2 : 0.4), m = this.gehe(s.leute, i, ziel, blick, l, flieht ? 4.2 : 3, 0.2);
      m.da = klemme(m.da + (i < voll ? 1 : -1) * l.vergangen / 0.5, 0, 1); if (!m.da) { delete s.leute[i]; continue; }
      const [X, Z] = g.lege(m.x, m.y), unterwegs = m.tempo > 0.3 && !blass, w = (zielt && unterwegs ? Math.atan2(hin[0] - m.x, hin[1] - m.y) : m.w) + neige, weg = m.weg * 7.2; if (unterwegs) laeuft++;
      const kniet = !unterwegs && !ergeben && (v.haltung === 'duckt' || v.unterBeschuss || i < 4 && (v.haltung === 'kniet' || feuert)), hoch = (kniet ? v.haltung === 'duckt' ? 0.062 : 0.075 : 0.128) * GROSS - (1 - m.da) * 0.32, vor = unterwegs ? flieht || v.unterBeschuss ? 0.36 : 0.16 : kniet ? v.haltung === 'duckt' ? 0.62 : v.unterBeschuss ? 0.3 : 0.1 : 0, F = m.da < 1 ? FARBE.blass : f, hell = v.deiner || blass || m.da < 1;
      const koerper = ergeben ? r.gefangen : v.deiner || blass ? r.mann : r.gegner; koerper.setze(X, hoch + (unterwegs && !l.ruhig ? Math.abs(Math.sin(weg)) * 0.014 : 0), Z, w, GROSS, hell || ergeben ? F : '#ffffff', vor);
      for (const b of [-1, 1]) { const a = unterwegs ? Math.sin(weg) * (flieht ? 0.85 : 0.6) * b : kniet ? (b > 0 ? -1.35 : 0.9) : 0.06 * b; B.makeRotationX(a).setPosition(b * 0.028, 0, kniet ? b * 0.015 : 0); r.bein.setze(X, hoch, Z, w, GROSS, hell || ergeben ? F : '#6f605a', 0, B); }
      wirkung.schatten(X, Z, 0.24 * m.da);
      if (!zielt || m.da < 1) continue;
      // Kurze Feuerstöße aus drei Schüssen
      const takt = 1.15 + streu(i, v.nr, 6) * 0.7, seit = (l.sekunden + streu(i, v.nr, 5) * takt) % takt, hoehe = kniet ? 0.21 : 0.275, ax = X + Math.sin(w) * 0.3, az = Z + Math.cos(w) * 0.3, [zx, zz] = g.lege(...hin);
      for (let j = 0; j < (l.ruhig ? 1 : 3); j++) {
        const s = seit - j * 0.14; wirkung.muendung(ax, hoehe, az, w, s / 0.09, 0.62, 0, l.ruhig);
        if (j !== 1 && (i + j) % 2 === 0) wirkung.leuchtspur([ax, hoehe, az], [zx + (streu(i, v.nr, 8 + j) - 0.5) * 0.6, 0.2 + j * 0.06, zz + (streu(i, v.nr, 9 + j) - 0.5) * 0.5], s / (Math.hypot(zx - X, zz - Z) / 11), v.deiner ? '#5fb0ff' : '#ff9238');
      }
      wirkung.pulverrauch(ax, hoehe, az, w, seit - 0.05, 0.34);
    }
    const [X, Z] = g.lege(mx, my); if (laeuft > 3) this.staub.push([X, Z, s.w + neige, l.sekunden, flieht ? 1 : 0.7]);
    if (ergeben) for (let i = 0; i < 2; i++) { const [a, b] = rueckeFrei(g.stadt.breite, l.frei, mx + (i ? 0.9 : -0.7) * cos + sin * 0.4, my - (i ? 0.9 : -0.7) * sin + cos * 0.4), [FX, FZ] = g.lege(a, b); r.stange.setze(FX, 0, FZ, 0, 1.05); r.weiss.setze(FX, 0.72, FZ, 0.35 - (l.ruhig ? 0 : Math.sin(l.sekunden * 1.7 + i) * 0.14), 1.15); }
  }

  private panzer(v: Verbandsansicht, s: Stand, l: Heereslage, f: string, neige: number, hin: Punkt | null, geht: boolean, blass: boolean): void {
    const { g, r, wirkung } = this, voll = Math.max(1, Math.ceil(v.staerke / (100 / SCHLACHTBILD.wagen))), cos = Math.cos(s.w), sin = Math.sin(s.w), K = 1.12;
    for (let i = 0; i < SCHLACHTBILD.wagen; i++) {
      if (i >= voll && !s.wagen[i]) continue;
      const [a, b] = this.zurueck(s, i * (geht ? 1.25 : 1.1)), q = [0, -0.42, 0.42][i] * (geht ? 0.6 : 1), p = this.gehe(s.wagen, i, [a + sin * 0.55 + cos * q, b + cos * 0.55 - sin * q], s.w, l, 3.4, 0.3);
      p.da = klemme(p.da + (i < voll ? 1 : -1) * l.vergangen / 1.2, 0, 1); if (!p.da) { delete s.wagen[i]; continue; }
      const auf = hin ?? (l.sekunden - s.salve < 3 ? s.auf : null); p.turm = naeher(p.turm, auf ? Math.atan2(auf[0] - p.x, auf[1] - p.y) : p.w + (geht ? 0 : (i - 1) * 0.35), l.vergangen * SCHLACHTBILD.turm * Math.PI / 180);
      const seit = l.sekunden - s.salve - i * 0.34, stoss = seit >= 0 && seit < 0.4 ? (1 - seit / 0.4) * 0.05 : 0, [X0, Z0] = g.lege(p.x, p.y), w = p.w + neige, t = p.turm + neige, unten = (1 - p.da) * 0.34, F = p.da < 1 ? FARBE.blass : f, X = X0 - Math.sin(t) * stoss * 0.5, Z = Z0 - Math.cos(t) * stoss * 0.5;
      r.wanne.setze(X, -unten, Z, w, K, F, -stoss * 0.7 * Math.cos(t - w)); r.turm.setze(X - Math.sin(t) * stoss * 0.6, 0.145 * K - unten, Z - Math.cos(t) * stoss * 0.6, t, K, F); wirkung.schatten(X0, Z0, 0.62, 0.9, w);
      if (p.tempo > 0.4 && !blass) this.staub.push([X0, Z0, w, l.sekunden + i, 1.25]);
      if (p.da < 1) wirkung.saeule(X0, 0.15, Z0, l.sekunden, 0.35, 0.9, 1.8);
      if (blass || seit < 0 || seit > 4) continue;
      const mx = X0 + Math.sin(t) * 0.56, mz = Z0 + Math.cos(t) * 0.56, [zx, zz] = g.lege(...s.auf), L = Math.hypot(zx - mx, zz - mz);
      wirkung.muendung(mx, 0.24, mz, t, seit / 0.14, 1.25, 0, l.ruhig); wirkung.pulverrauch(mx, 0.24, mz, t, seit, 1.3); wirkung.leuchtspur([mx, 0.24, mz], [zx, 0.25, zz], (seit - 0.02) / (L / 16), '#ffd27a', 0.04); wirkung.einschlag(zx + (i - 1) * 0.35, zz + (i % 2) * 0.3, seit - L / 16, 0.5, i + v.nr, l.ruhig);
    }
  }

  private artillerie(v: Verbandsansicht, s: Stand, l: Heereslage, f: string, neige: number, geht: boolean, blass: boolean): void {
    const { g, r, wirkung } = this, voll = Math.max(1, Math.ceil(v.staerke / (100 / SCHLACHTBILD.rohre))), cos = Math.cos(s.w), sin = Math.sin(s.w), K = 1.15, steil = 0.62;
    for (let i = 0; i < SCHLACHTBILD.rohre; i++) {
      if (i >= voll && !s.rohre[i]) continue;
      const [mx, my] = s.spur[0], [la, lb] = this.zurueck(s, i * 2.3), [ha, hb] = this.zurueck(s, i * 2.3 + 0.95), q = (i - (voll - 1) / 2) * 1.25;
      const wagen = this.gehe(s.laster, i, geht ? [la, lb] : [mx - sin * 1.7 + cos * q * 1.1, my - cos * 1.7 - sin * q * 1.1], geht ? s.w : s.w + 0.4 * (i ? -1 : 1), l, 3, 0.26), p = this.gehe(s.rohre, i, geht ? [ha, hb] : [mx + cos * q, my - sin * q], s.w, l, 3, 0.26);
      p.da = klemme(p.da + (i < voll ? 1 : -1) * l.vergangen / 1.2, 0, 1); if (!p.da) { delete s.rohre[i]; continue; }
      const angehaengt = geht && p.tempo > 0.25, [X, Z] = g.lege(p.x, p.y), [LX, LZ] = g.lege(wagen.x, wagen.y), w = p.w + neige + (angehaengt ? Math.PI : 0), unten = (1 - p.da) * 0.3, F = p.da < 1 ? FARBE.blass : f;
      const seit = l.sekunden - s.salve - i * 0.3, zurueck = seit >= 0 && seit < 0.7 ? (seit < 0.08 ? seit / 0.08 : 1 - (seit - 0.08) / 0.62) * 0.13 : 0, hebt = angehaengt ? 0.05 : steil;
      r.lafette.setze(X, -unten, Z, w, K, F); r.rohr.setze(X - Math.sin(w) * zurueck * Math.cos(hebt), (0.15 - zurueck * Math.sin(hebt)) * K - unten, Z - Math.cos(w) * zurueck * Math.cos(hebt), w, K, '#ffffff', -hebt); wirkung.schatten(X, Z, 0.6, 0.75, w);
      r.laster.setze(LX, 0, LZ, wagen.w + neige, 1.45, blass ? FARBE.blass : '#ffffff'); wirkung.schatten(LX, LZ, 0.36, 0.7, wagen.w + neige); if (wagen.tempo > 0.4 && !blass) this.staub.push([LX, LZ, wagen.w + neige, l.sekunden + i, 1]);
      if (angehaengt) continue;
      // Zwei Mann je Geschütz: einer kniet am Rohr, einer reicht an
      for (const [a, b, steht] of [[-0.24, -0.16, 0], [0.24, -0.2, 1]] as const) { const kx = X + a * Math.cos(w) + b * Math.sin(w), kz = Z - a * Math.sin(w) + b * Math.cos(w), duckt = v.haltung === 'duckt' || !steht, hoch = (duckt ? 0.075 : 0.128) * GROSS - unten; (v.deiner || blass ? r.mann : r.gegner).setze(kx, hoch, kz, w + (steht ? -0.5 : 0.4), GROSS, v.deiner || blass ? F : '#ffffff', duckt ? 0.2 : 0); for (const c of [-1, 1]) { B.makeRotationX(duckt ? (c > 0 ? -1.35 : 0.9) : 0.06 * c).setPosition(c * 0.028, 0, 0); r.bein.setze(kx, hoch, kz, w, GROSS, v.deiner || blass ? F : '#6f605a', 0, B); } wirkung.schatten(kx, kz, 0.24); }
      if (seit < 0 || seit > 4 || blass) continue;
      const hx = X + Math.sin(w) * 0.46, hz = Z + Math.cos(w) * 0.46; wirkung.muendung(hx, 0.5, hz, w, seit / 0.16, 1.5, steil, l.ruhig); wirkung.pulverrauch(hx, 0.5, hz, w, seit, 1.7);
    }
  }
}
