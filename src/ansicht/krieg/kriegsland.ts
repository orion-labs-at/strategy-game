import { BufferAttribute, BufferGeometry, CatmullRomCurve3, ClampToEdgeWrapping, DataTexture, DataUtils, GreaterDepth, Group, HalfFloatType, LinearFilter, Mesh, RGBAFormat, ShaderMaterial, Vector3, Vector4 } from 'three';
import type { Kriegsbildlage, Punkt as P } from '../../feldzugsicht';
import type { Karte } from '../../schnittstelle';
import { KRIEGSBILD } from '../../werte/kriegsbild';
import { gebieteVon } from '../grenzen';
import type { Relief } from '../relief';

/*
 * Wem das Land gehört: Blau weich und glatt, Orange schraffiert, dazwischen die helle Linie mit Zacken zum Gegner.
 * Alles liegt als eine Haut über dem Boden im Kriegsfenster und endet genau an der gemalten Landesgrenze.
 */

export interface Zugpunkt { x: number; y: number; /** Laufrichtung */ w: number; /** Weg vom Anfang */ s: number }
/** Glatter Zug durch ein paar Punkte, mit gleichen Abständen */
export class Zug {
  readonly laenge: number; private readonly k: CatmullRomCurve3; private readonly t = new Vector3(); private readonly p = new Vector3();
  constructor(punkte: readonly P[], straff = 0.5) { this.k = new CatmullRomCurve3(punkte.map(([x, y]) => new Vector3(x, 0, y)), false, 'catmullrom', straff); this.k.arcLengthDivisions = punkte.length * 10; this.laenge = this.k.getLength(); }
  ort(s: number): Zugpunkt { const u = Math.min(1, Math.max(0, s / this.laenge)); this.k.getPointAt(u, this.p); this.k.getTangentAt(u, this.t); return { x: this.p.x, y: this.p.z, w: Math.atan2(this.t.x, this.t.z), s: u * this.laenge }; }
  reihe(schritt: number): Zugpunkt[] { const n = Math.max(2, Math.round(this.laenge / schritt)); return Array.from({ length: n + 1 }, (_, i) => this.ort(i / n * this.laenge)); }
}

/** Bildpunkte je Feld in der Haut */
const FEIN = 6;
/** Gitterpunkte je Feld, wie beim Boden. Nur so liegt die Haut überall genau auf ihm. */
const NETZ = 4;
const WEIT = 6;

/** Abstand jedes Bildpunkts zum nächsten Stück einer Reihe von Zügen. `links` über 0 heißt: Der Punkt liegt in Laufrichtung links davon. */
function naechstes(x: number, y: number, st: Float32Array): { d: number; links: number; s: number } {
  let best = 1e9, links = 1, s = 0;
  for (let k = 0; k < st.length; k += 6) {
    const dx = st[k + 2], dy = st[k + 3], px = x - st[k], py = y - st[k + 1], u = Math.min(1, Math.max(0, (px * dx + py * dy) * st[k + 5])), ex = px - dx * u, ey = py - dy * u, d = ex * ex + ey * ey;
    if (d < best) { best = d; links = dx * ey - dy * ex < 0 ? 1 : -1; s = st[k + 4] + u / Math.sqrt(st[k + 5]); }
  }
  return { d: Math.sqrt(best), links, s };
}
/** Stücke als x, y, dx, dy, Weg, 1 durch Länge im Quadrat. Der Weg ist in der Mitte jedes Zugs 0, damit er im knappen Bildformat genau bleibt. */
const stuecke = (zuege: readonly (readonly { x: number; y: number }[])[], zaehlt: (x: number, y: number) => boolean = () => true): Float32Array => {
  const l: number[] = [];
  for (const z of zuege) {
    let s = 0; for (let i = 1; i < z.length; i++) s -= Math.hypot(z[i].x - z[i - 1].x, z[i].y - z[i - 1].y) / 2;
    for (let i = 1; i < z.length; i++) { const a = z[i - 1], dx = z[i].x - a.x, dy = z[i].y - a.y, q = dx * dx + dy * dy; if (q < 1e-9) continue; if (zaehlt(a.x, a.y)) l.push(a.x, a.y, dx, dy, s, 1 / q); s += Math.sqrt(q); }
  }
  return new Float32Array(l);
};

/** Rechnet die Haut als Zahlen aus. Ohne Browser prüfbar. */
export class Landhaut {
  readonly breit: number; readonly hoch: number;
  /** Abstand zur Landesgrenze, innen über 0 */
  readonly innen: Float32Array;
  /** Abstand zur Linie, über 0 ist es seins. Und der Weg auf der Linie */
  linie: Float32Array; readonly weg: Float32Array;
  constructor(karte: Karte, readonly fenster: Kriegsbildlage['fenster']) {
    const [x0, y0, x1, y1] = fenster; this.breit = (x1 - x0) * FEIN; this.hoch = (y1 - y0) * FEIN;
    const n = this.breit * this.hoch; this.innen = new Float32Array(n); this.linie = new Float32Array(n).fill(-WEIT); this.weg = new Float32Array(n);
    // Dieselbe Grenze, die der Boden malt. Eigenes Land liegt immer links.
    const nah = (x: number, y: number): boolean => x > x0 - 3 && x < x1 + 3 && y > y0 - 3 && y < y1 + 3;
    const rand = stuecke(gebieteVon(karte, 0).zuege.filter(z => z.links >= 0 !== z.rechts >= 0).map(z => z.links >= 0 ? z.punkte : [...z.punkte].reverse()), nah);
    this.jeder((x, y, i) => { const b = naechstes(x, y, rand), feld = karte.bezirk[Math.round(y) * karte.breite + Math.round(x)] >= 0; this.innen[i] = b.d > 0.5 ? (feld ? 1 : -1) * Math.min(b.d, WEIT) : b.d * b.links; });
  }
  jeder(f: (x: number, y: number, i: number) => void): void { const [x0, y0] = this.fenster; for (let j = 0, i = 0; j < this.hoch; j++) for (let k = 0; k < this.breit; k++, i++) f(x0 + (k + 0.5) / FEIN, y0 + (j + 0.5) / FEIN, i); }
  /** Neue Linien. Nah an ihnen gilt ihre Seite, weiter weg, wem die nächsten Orte gehören. */
  ziehe(zuege: readonly (readonly Zugpunkt[])[], orte: Kriegsbildlage['orte']): void {
    const st = stuecke(zuege), neu = new Float32Array(this.linie.length);
    this.jeder((x, y, i) => {
      if (this.innen[i] < -0.4) { neu[i] = -WEIT; return; }
      const b = naechstes(x, y, st); this.weg[i] = b.s; if (b.d < 0.6) { neu[i] = b.d * b.links; return; }
      let wir = 1e4, die = 1e4; for (const o of orte) { const dx = o.ort[0] - x, dy = o.ort[1] - y, d = dx * dx + dy * dy; if (o.wer === 'wir') wir = Math.min(wir, d); else die = Math.min(die, d); }
      neu[i] = (die < wir ? 1 : -1) * Math.min(WEIT, b.d);
    });
    this.linie = neu;
  }
  private bei(feld: Float32Array, x: number, y: number): number { const i = Math.floor((x - this.fenster[0]) * FEIN), j = Math.floor((y - this.fenster[1]) * FEIN); return i < 0 || j < 0 || i >= this.breit || j >= this.hoch ? NaN : feld[j * this.breit + i]; }
  /** Wie tief ein Punkt im eigenen Land liegt. Draußen und außerhalb des Fensters unter 0 */
  drin(x: number, y: number): number { const v = this.bei(this.innen, x, y); return Number.isNaN(v) ? -1 : v; }
  /** Abstand zur Linie, über 0 beim Gegner */
  seite(x: number, y: number): number { const v = this.bei(this.linie, x, y); return Number.isNaN(v) ? -WEIT : v; }
}

export type Ring = { x: number; y: number; r: number; art: 'zeiger' | 'wahl' | 'kessel' };
export type Beule = { x: number; y: number; r: number; /** Über 0 geht das Land an den Gegner */ hub: number };
const ARTEN: Readonly<Record<Ring['art'], number>> = { zeiger: 1, wahl: 2, kessel: 3 }, leer = (n: number): Vector4[] => Array.from({ length: n }, () => new Vector4());

export class Kriegsland {
  readonly gruppe = new Group(); readonly haut: Landhaut;
  private readonly werte = { uFront: { value: null as DataTexture | null }, uFeld: { value: new Vector4() }, uGross: { value: 1 }, uRuhe: { value: 0 }, uUhr: { value: 0 }, uNacht: { value: 0 }, uMisch: { value: 1 }, uBeule: { value: leer(KRIEGSBILD.beulen) }, uRing: { value: leer(KRIEGSBILD.ringe) } };
  private readonly stoffe: ShaderMaterial[]; private readonly bild: DataTexture; private misch = 1; private ruhe = 0; private gezogen = false;

  constructor(relief: Relief, karte: Karte, fenster: Kriegsbildlage['fenster']) {
    const h = this.haut = new Landhaut(karte, fenster), [x0, y0, x1, y1] = fenster;
    this.bild = new DataTexture(new Uint16Array(h.breit * h.hoch * 4), h.breit, h.hoch, RGBAFormat, HalfFloatType); this.bild.minFilter = this.bild.magFilter = LinearFilter; this.bild.wrapS = this.bild.wrapT = ClampToEdgeWrapping;
    this.werte.uFront.value = this.bild; this.werte.uFeld.value.set(x0, y0, x1 - x0, y1 - y0);
    const form = this.netz(relief);
    // Zweimal dieselbe Haut: einmal auf dem Boden, einmal blasser über allem, was davorsteht. So bleibt die Farbe auch im dichten Wald zu sehen. Steht der Berg selbst davor, scheint nichts durch.
    this.stoffe = [0, 1].map(durch => new ShaderMaterial({ uniforms: { ...this.werte, uDurch: { value: durch } }, transparent: true, depthWrite: false, ...(durch ? { depthFunc: GreaterDepth } : { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), vertexShader: 'attribute float berg; uniform float uDurch; varying vec2 vO; varying float vOffen; void main() { vO = position.xz; vec3 z = cameraPosition - position; vOffen = 1.0 - uDurch * (1.0 - smoothstep(0.0, 0.2, z.y / length(z.xz) - berg)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: LAND }));
    for (const s of this.stoffe) { const m = new Mesh(form, s); m.renderOrder = 2.2; m.frustumCulled = false; this.gruppe.add(m); }
  }
  /** Dasselbe Gitter mit denselben Dreiecken wie der Boden, aber nur im eigenen Land. Auf Wasser liegt die Haut auf dem Spiegel. */
  private netz(relief: Relief): BufferGeometry {
    const [x0, y0, x1, y1] = this.haut.fenster, i0 = x0 * NETZ + 2, j0 = y0 * NETZ + 2, nx = (x1 - x0) * NETZ, ny = (y1 - y0) * NETZ, pos = new Float32Array((nx + 1) * (ny + 1) * 3), index: number[] = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = (i0 + i) / NETZ - 0.5, y = (j0 + j) / NETZ - 0.5; pos.set([x, Math.max(0.03, relief.hoehe(x, y)) + 0.012, y], (j * (nx + 1) + i) * 3); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = (i0 + i + 0.5) / NETZ - 0.5, y = (j0 + j + 0.5) / NETZ - 0.5; if (this.haut.drin(Math.min(x, x1 - 0.01), Math.min(y, y1 - 0.01)) < -0.3) continue;
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; index.push(...((i0 + i + j0 + j) % 2 ? [a, c, b, b, c, d] : [a, c, d, a, d, b]));
    }
    // Wie steil der Boden in Richtung Kamera, also nach Süden und leicht nach Osten, höchstens ansteigt.
    const berg = new Float32Array(pos.length / 3); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = j * (nx + 1) + i; for (let k = 1; k <= 3 * NETZ && j + k <= ny; k++) { const b = (j + k) * (nx + 1) + Math.min(nx, i + Math.round(k * 0.16)); berg[a] = Math.max(berg[a], (pos[b * 3 + 1] - pos[a * 3 + 1]) * NETZ / k); } }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('berg', new BufferAttribute(berg, 1)); g.setIndex(index); return g;
  }
  /** Neue Linien. Die alte wandert hinüber, statt zu springen. */
  ziehe(lage: Kriegsbildlage, sofort: boolean): Zug[] {
    const { haut: h, bild } = this, zuege = lage.linien.filter(l => l.length > 1).map(l => new Zug(l)), t = this.misch, alt = h.linie, t4 = bild.image.data as unknown as Uint16Array, H = DataUtils.toHalfFloat, vorher = this.vorher ?? alt;
    const gerade = this.gezogen ? alt.map((v, i) => vorher[i] + (v - vorher[i]) * t) : null; h.ziehe(zuege.map(z => z.reihe(0.3)), lage.orte);
    this.vorher = gerade ?? h.linie; for (let i = 0; i < h.linie.length; i++) { t4[i * 4] = H(h.linie[i]); t4[i * 4 + 1] = H(h.weg[i]); t4[i * 4 + 2] = H(h.innen[i]); t4[i * 4 + 3] = H(this.vorher[i]); }
    this.misch = sofort || !gerade ? 1 : 0; this.gezogen = true; bild.needsUpdate = true; return zuege;
  }
  private vorher: Float32Array | null = null;
  zeichne(dt: number, uhr: number, gross: number, nacht: number, ruhe: number, ruhig: boolean, beulen: readonly Beule[], ringe: readonly Ring[]): void {
    const w = this.werte; this.misch = ruhig ? 1 : Math.min(1, this.misch + dt / KRIEGSBILD.linie); this.ruhe = ruhig || !dt ? ruhe : this.ruhe + (ruhe - this.ruhe) * Math.min(1, dt * 2);
    w.uUhr.value = uhr; w.uGross.value = gross; w.uNacht.value = nacht; w.uRuhe.value = this.ruhe; w.uMisch.value = this.misch * this.misch * (3 - 2 * this.misch);
    w.uBeule.value.forEach((v, i) => { const b = beulen[i]; if (b) v.set(b.x, b.y, b.r, b.hub); else v.set(0, 0, 1, 0); });
    w.uRing.value.forEach((v, i) => { const r = ringe[i]; if (r) v.set(r.x, r.y, r.r, ARTEN[r.art]); else v.set(0, 0, 0, 0); });
  }
  gibFrei(): void { (this.gruppe.children[0] as Mesh).geometry.dispose(); for (const s of this.stoffe) s.dispose(); this.bild.dispose(); }
}

/** t.r neue Linie, t.g Weg auf ihr, t.b Tiefe im eigenen Land, t.a alte Linie. Außerhalb des Landes wird nichts gemalt. */
const LAND = /* glsl */`
  uniform sampler2D uFront; uniform vec4 uFeld, uBeule[${KRIEGSBILD.beulen}], uRing[${KRIEGSBILD.ringe}]; uniform float uGross, uRuhe, uUhr, uNacht, uMisch, uDurch; varying vec2 vO; varying float vOffen;
  vec4 lege(vec4 u, vec3 f, float a) { return vec4(mix(u.rgb * u.a, f, a) / max(0.001, u.a + a * (1.0 - u.a)), u.a + a * (1.0 - u.a)); }
  void main() {
    vec4 t = texture2D(uFront, (vO - uFeld.xy) / uFeld.zw);
    float wi = fwidth(t.b) + 0.004, innen = smoothstep(0.0, wi, t.b); if (innen <= 0.0) discard;
    vec2 r = min(vO - uFeld.xy, uFeld.xy + uFeld.zw - vO); float saum = smoothstep(0.0, 2.0, min(r.x, r.y));
    float d = mix(t.a, t.r, uMisch); for (int i = 0; i < ${KRIEGSBILD.beulen}; i++) { vec2 e = vO - uBeule[i].xy; d += uBeule[i].w * exp(-dot(e, e) / (uBeule[i].z * uBeule[i].z)); }
    float w = fwidth(d) + 0.003, g = uGross, a = abs(d), sein = smoothstep(-w, w, d);
    float schraeg = abs(fract((vO.x + vO.y) * 1.45) - 0.5) * 2.0, ws = fwidth((vO.x + vO.y) * 1.45) * 2.0, streif = smoothstep(0.44 - ws, 0.44 + ws, schraeg);
    vec4 blau = vec4(0.13, 0.44, 0.86, (0.1 + 0.46 * exp(d * 1.05)) * saum), orange = vec4(mix(vec3(0.98, 0.58, 0.16), vec3(0.82, 0.3, 0.02), streif), 0.34 + 0.32 * streif);
    vec4 f = mix(blau, orange, sein); f.a *= mix(1.0, 0.42, uRuhe) * mix(1.0, 0.42, uDurch);
    // Kräftiger Saum innen an der Landesgrenze: Hier hört der Krieg auf.
    float kante = 1.0 - smoothstep(0.075 * g, 0.075 * g + wi, t.b); f = lege(f, mix(vec3(0.1, 0.34, 0.7), vec3(0.78, 0.29, 0.02), sein), kante * mix(0.55 * saum, 0.92, sein) * mix(1.0, 0.5, uDurch) * mix(1.0, 0.6, uRuhe));
    for (int i = 0; i < ${KRIEGSBILD.ringe}; i++) {
      vec4 k = uRing[i]; if (k.w < 0.5) continue; vec2 e = vO - k.xy; float l = length(e), wl = fwidth(l) + 0.003, winkel = atan(e.y, e.x) / 6.28318, dick = (k.w > 2.5 ? 0.055 : 0.042) * g;
      float ring = 1.0 - smoothstep(dick, dick + wl, abs(l - k.z)), dunkel = 1.0 - smoothstep(dick + 0.035 * g, dick + 0.035 * g + wl, abs(l - k.z));
      float strich = k.w > 2.5 ? smoothstep(0.3, 0.34, abs(fract(winkel * 12.0) - 0.5) * 2.0) : 1.0;
      vec3 farbe = k.w < 1.5 ? vec3(1.0, 0.97, 0.86) : k.w < 2.5 ? vec3(1.0, 0.85, 0.29) : vec3(0.93, 0.16, 0.1);
      f = lege(f, vec3(0.06, 0.09, 0.09), dunkel * strich * 0.7); f = lege(f, farbe, ring * strich * (0.85 + 0.15 * sin(uUhr * 3.0)));
    }
    // Die Linie selbst. Während sie wandert und wenn die Waffen schweigen, hat sie keine Zacken.
    float jung = abs(uMisch * 2.0 - 1.0), zahn = abs(fract(t.g / (0.5 * g)) - 0.5) * 2.0, breit = 0.05 * g, zacke = breit + (1.0 - uRuhe) * jung * 0.24 * g * max(0.0, zahn * 1.6 - 0.6);
    float linie = mix(breit, zacke, sein), kern = 1.0 - smoothstep(linie, linie + w, a), schwarz = 1.0 - smoothstep(linie + 0.04 * g, linie + 0.04 * g + w, a);
    float ganz = mix(1.0, step(fract(t.g / 0.5), 0.6), step(0.5, uRuhe)), nah = 1.0 - 0.25 * uDurch;
    f = lege(f, vec3(0.05, 0.08, 0.09), schwarz * 0.85 * nah * ganz); f = lege(f, mix(vec3(1.0, 0.98, 0.9), vec3(1.0, 0.62, 0.2), smoothstep(breit, breit + w, d) * (1.0 - uRuhe)), kern * nah * ganz);
    f.rgb *= 1.0 - 0.3 * uNacht; f.a *= innen * vOffen; if (f.a < 0.01) discard;
    gl_FragColor = f;
  }`;
