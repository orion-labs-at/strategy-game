import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, ShaderMaterial } from 'three';
import { KRIEGSBILD } from '../../werte/kriegsbild';
import type { Relief } from '../relief';
import { Zug } from './kriegsland';

/*
 * Bänder für den Nachschub und Pfeile für Angriffe. Jede Art ist ein einziges Netz: ein schmaler Streifen je Weg, die Form malt der Stoff.
 * So bleibt jeder Rand in jeder Entfernung scharf, und ein Dutzend Pfeile kostet einen Aufruf.
 */

export interface Band { zug: Zug; /** 0 wir, 1 der Gegner */ wer: 0 | 1; /** 0 läuft, 1 staut sich, 2 abgerissen */ lauf: 0 | 1 | 2 }
export interface Angriffspfeil { zug: Zug; wer: 0 | 1; art: 'angriff' | 'vorschlag' | 'plan'; /** Uhr, zu der er auftaucht. Er wächst dann aus dem Boden */ ab: number }

class Streifen {
  pos: number[] = []; quer: number[] = []; eig: number[] = []; mass: number[] = []; index: number[] = [];
  /** `hoch` je Punkt. eig: Weg, quer von -1 bis 1, Art, Schatten. mass: Länge und ab wann */
  lege(zug: Zug, schritt: number, hoch: (x: number, y: number, w: number, s: number) => number, art: number, schatten = 0, glatt = 0, ab = -99): void {
    const p = zug.reihe(schritt), von = this.pos.length / 3; let h = p.map(q => hoch(q.x, q.y, q.w, q.s));
    for (let r = 0; r < glatt; r++) h = h.map((v, i) => i && i < h.length - 1 ? Math.max(v * 0.5 + (h[i - 1] + h[i + 1]) * 0.25, v * 0.97) : v);
    p.forEach((q, i) => { for (const u of [-1, 1]) { this.pos.push(q.x, h[i], q.y); this.quer.push(Math.cos(q.w) * u, -Math.sin(q.w) * u); this.eig.push(q.s, u, art, schatten); this.mass.push(zug.laenge, ab); } if (i) { const a = von + (i - 1) * 2; this.index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  }
  form(): BufferGeometry { const g = new BufferGeometry(), f = (n: string, l: number[], k: number): void => { g.setAttribute(n, new BufferAttribute(new Float32Array(l), k)); }; f('position', this.pos, 3); f('quer', this.quer, 2); f('eig', this.eig, 4); f('mass', this.mass, 2); g.setIndex(this.index); return g; }
}
const ORT = (breit: string): string => `attribute vec2 quer; attribute vec4 eig; attribute vec2 mass; uniform float uGross, uUhr; varying vec4 vE; varying float vL, vQ, vDa; void main() { vE = eig; vL = mass.x; float t = clamp((uUhr - mass.y) / ${KRIEGSBILD.pfeil.toFixed(2)}, 0.0, 1.0); vDa = 1.0 - (1.0 - t) * (1.0 - t); float b = ${breit}; vQ = eig.y * b; vec3 p = position; p.xz += quer * b; if (eig.w > 0.5) p.xz += vec2(0.07, 0.09) * uGross; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;

/** Ein Netz, das leer sein darf und sich neu füllen lässt */
class Spur {
  readonly netz: Mesh; readonly werte = { uUhr: { value: 0 }, uGross: { value: 1 }, uNacht: { value: 0 } }; private readonly stoff: ShaderMaterial;
  constructor(breit: number, fragment: string, ordnung: number, oben: boolean) {
    this.stoff = new ShaderMaterial({ uniforms: this.werte, transparent: true, depthWrite: false, depthTest: !oben, side: DoubleSide, polygonOffset: !oben, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: ORT(`${breit.toFixed(3)} * uGross`), fragmentShader: fragment });
    this.netz = new Mesh(new BufferGeometry(), this.stoff); this.netz.renderOrder = ordnung; this.netz.frustumCulled = false; this.netz.visible = false;
  }
  setze(s: Streifen): void { this.netz.geometry.dispose(); this.netz.geometry = s.form(); this.netz.visible = s.index.length > 0; }
  zeichne(uhr: number, gross: number, nacht: number): void { const w = this.werte; w.uUhr.value = uhr; w.uGross.value = gross; w.uNacht.value = nacht; }
  gibFrei(): void { this.netz.geometry.dispose(); this.stoff.dispose(); }
}

/** Nachschub: ein schmales Band mit hellen Winkeln, die zur Front wandern. Stau: Die Winkel stehen dicht und gelb. Abgerissen: rote Striche mit Lücken. */
export class Nachschubbaender extends Spur {
  constructor(private readonly relief: Relief) { super(KRIEGSBILD.band, BAND, 2.4, false); }
  stelle(baender: readonly Band[]): void {
    const s = new Streifen(), h = (x: number, y: number): number => this.relief.gehhoehe(x, y);
    for (const b of baender) s.lege(b.zug, 0.2, (x, y, w) => Math.max(0.03, h(x, y), h(x + Math.cos(w) * 0.1, y - Math.sin(w) * 0.1), h(x - Math.cos(w) * 0.1, y + Math.sin(w) * 0.1)) + 0.03, b.wer + b.lauf * 2);
    this.setze(s);
  }
}
/** Pfeile schweben über dem Land und werfen einen Schatten. Voll ist ein Angriff, gestrichelt ein Vorschlag, hohl ein Plan. Seine sind gestreift. */
export class Angriffspfeile extends Spur {
  constructor(private readonly relief: Relief) { super(KRIEGSBILD.pfeilbreite + 0.08, PFEIL, 2.6, true); }
  stelle(pfeile: readonly Angriffspfeil[]): void {
    const s = new Streifen(), boden = (x: number, y: number): number => Math.max(0.03, this.relief.hoehe(x, y)), B = KRIEGSBILD.pfeilbreite, art = (p: Angriffspfeil): number => p.wer + { angriff: 0, vorschlag: 2, plan: 4 }[p.art];
    const oben = (x: number, y: number, w: number): number => Math.max(...[-1, 0, 1].map(k => boden(x + Math.cos(w) * k * B, y - Math.sin(w) * k * B)));
    for (const p of pfeile) s.lege(p.zug, 0.14, (x, y, w) => oben(x, y, w) + 0.05, art(p), 1, 4, p.ab);
    for (const p of pfeile) s.lege(p.zug, 0.14, (x, y, w, weg) => oben(x, y, w) + 0.16 + 0.22 * Math.sin(Math.PI * Math.min(1, weg / p.zug.laenge)), art(p), 0, 8, p.ab);
    this.setze(s);
  }
}

const BAND = /* glsl */`
  uniform float uUhr, uGross, uNacht; varying vec4 vE; varying float vL, vQ, vDa;
  void main() {
    float s = vE.x, a = abs(vE.y), w = fwidth(vE.y) + 0.01, sorte = floor(vE.z + 0.5), wer = mod(sorte, 2.0), lauf = floor(sorte * 0.5 + 0.1), g = uGross; vec4 f;
    if (lauf > 1.5) { float strich = step(fract(s / (0.36 * g)), 0.56); if (strich < 0.5) discard; f = vec4(mix(vec3(0.9, 0.14, 0.1), vec3(0.16, 0.03, 0.03), smoothstep(0.6, 0.6 + w, a)), 1.0 - smoothstep(0.92 - w, 0.92, a)); }
    else {
      vec3 farbe = wer < 0.5 ? vec3(0.1, 0.27, 0.46) : vec3(0.5, 0.23, 0.05); float k = fract((s - (lauf > 0.5 ? 0.0 : uUhr * 0.32) + a * 0.1) / ((lauf > 0.5 ? 0.17 : 0.42) * g)), wk = fwidth(s) / (0.42 * g) + 0.01;
      float winkel = smoothstep(0.55 - wk, 0.55, k) * (1.0 - smoothstep(0.86, 0.86 + wk, k)) * (1.0 - smoothstep(0.66, 0.66 + w, a));
      f = vec4(mix(farbe, lauf > 0.5 ? vec3(1.0, 0.8, 0.25) : wer < 0.5 ? vec3(0.62, 0.82, 1.0) : vec3(1.0, 0.76, 0.45), winkel), (0.62 + 0.38 * winkel) * (1.0 - smoothstep(0.9 - w, 0.9, a)));
    }
    f.a *= smoothstep(0.0, 0.25, s) * smoothstep(0.0, 0.25, vL - s); f.rgb *= 1.0 - 0.25 * uNacht; if (f.a < 0.02) discard; gl_FragColor = f;
  }`;
const PFEIL = /* glsl */`
  uniform float uUhr, uGross, uNacht; varying vec4 vE; varying float vL, vQ, vDa;
  void main() {
    float g = uGross, L = vL, da = L * vDa, s = vE.x, q = abs(vQ), rest = da - s, kopf = min(0.62 * g, L * 0.46), H = ${KRIEGSBILD.pfeilbreite.toFixed(2)} * g, b = H * (0.34 + 0.16 * s / L), sorte = floor(vE.z + 0.5), wer = mod(sorte, 2.0), art = floor(sorte * 0.5 + 0.1);
    // Abstand zum Rand der Pfeilform, innen über 0
    float spitze = (H * rest / kopf - q) * kopf / sqrt(kopf * kopf + H * H), hals = kopf - rest + max(0.0, b - q), form = rest < kopf ? (min(spitze, hals) < 0.0 ? -length(min(vec2(spitze, hals), 0.0)) : min(spitze, hals)) : b - q; form = min(form, s);
    float w = fwidth(form) + 0.003, innen = smoothstep(-w, 0.0, form + 0.035 * g);
    if (vE.w > 0.5) { float a = smoothstep(-0.05 * g, 0.06 * g, form) * 0.34 * (art > 0.5 ? 0.5 : 1.0); if (a < 0.01) discard; gl_FragColor = vec4(0.03, 0.05, 0.05, a); return; }
    if (innen < 0.01) discard;
    vec3 satt = wer < 0.5 ? vec3(0.05, 0.36, 0.86) : vec3(0.64, 0.15, 0.01), hell = wer < 0.5 ? vec3(0.24, 0.62, 1.0) : vec3(1.0, 0.5, 0.08), tief = wer < 0.5 ? vec3(0.02, 0.17, 0.46) : vec3(0.34, 0.06, 0.0);
    vec3 f = mix(satt, hell, (wer < 0.5 ? 0.55 : 0.3) * s / L); float k = fract((s + q * 0.85 - uUhr * 0.42) / (0.34 * g));
    f = mix(f, hell, smoothstep(0.5, 0.62, k) * (1.0 - smoothstep(0.86, 0.98, k)) * 0.8);
    if (wer > 0.5) { float st = abs(fract((s + vQ) / (0.2 * g)) - 0.5) * 2.0; f = mix(f, tief, smoothstep(0.62, 0.72, st) * 0.75); }
    float a = 1.0, rand = 1.0 - smoothstep(0.036 * g, 0.036 * g + w, form);
    if (art > 1.5) { float z = fract((s + q * 0.85 - uUhr * 0.3) / (0.52 * g)); a = max(rand, rest < kopf ? 0.95 : mix(0.3, 0.95, smoothstep(0.0, 0.05, z) * (1.0 - smoothstep(0.6, 0.65, z)))); } else if (art > 0.5) { a = max(rand, 0.8 + 0.15 * sin(uUhr * 3.2)) * (rest < kopf ? 1.0 : 1.0 - smoothstep(0.64, 0.7, abs(fract((s - uUhr * 0.25) / (0.44 * g)) - 0.5) * 2.0)); }
    f = mix(f, vec3(1.0, 0.98, 0.9), rand); f = mix(f, vec3(0.04, 0.07, 0.09), 1.0 - smoothstep(-w, 0.0, form));
    gl_FragColor = vec4(f * (1.0 - 0.2 * uNacht), a * innen);
  }`;
