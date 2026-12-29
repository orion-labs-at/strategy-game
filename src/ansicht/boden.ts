import {
  BufferAttribute, BufferGeometry, CanvasTexture, ClampToEdgeWrapping, Color, DataTexture, Group, LinearFilter, Mesh, MeshStandardMaterial,
  NearestFilter, RedFormat, RGBAFormat, ShaderMaterial, SRGBColorSpace, UnsignedByteType, type WebGLRenderer,
} from 'three';
import { GELAENDE, ROHSTOFF, type GebaeudeAnsicht, type Karte } from '../schnittstelle';
import { rausch, Relief, streu, WASSERSPIEGEL } from './relief';

/** Gitterpunkte je Feld */
const FEIN = 4;
/** Bildpunkte je Feld im gemalten Boden */
const PUNKTE = 34;
/** Bildpunkte je Feld in der Grundfarbe, die einmal je Karte berechnet wird */
const GROB = 16;
const TIEFSTER = -1.7;

type RGB = [number, number, number];
const FARBE: Record<number, RGB> = {
  [GELAENDE.wasser]: [104, 134, 118], [GELAENDE.fluss]: [142, 134, 98], [GELAENDE.strand]: [218, 198, 148],
  [GELAENDE.gras]: [126, 146, 84], [GELAENDE.wald]: [84, 102, 58], [GELAENDE.gebirge]: [146, 140, 128],
};

const GLSL_RAUSCH = /* glsl */`
  float wuerfel(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float rausch(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(wuerfel(i), wuerfel(i + vec2(1, 0)), f.x), mix(wuerfel(i + vec2(0, 1)), wuerfel(i + vec2(1, 1)), f.x), f.y); }`;

export interface Marke { feld: number; farbe: number; staerke: number }

/**
 * Das Gelände: ein echtes Relief in 3D, auf das der Boden wie auf eine Landkarte gemalt ist.
 * Wege, Äcker und Grenzen sind deshalb 2D-Malerei, Berge und Ufer echte Form.
 */
export class Boden {
  readonly gruppe = new Group();
  private readonly leinwand = document.createElement('canvas');
  private readonly grund = document.createElement('canvas');
  private readonly bild: CanvasTexture;
  private readonly marken: DataTexture;
  private readonly stoff: MeshStandardMaterial;
  private readonly wasser: ShaderMaterial;
  private readonly werte = { uSchnee: { value: 0 }, uHerbst: { value: 0 }, uGitter: { value: 0 }, uMarken: { value: null as DataTexture | null } };
  private letzteMarken = '';

  constructor(private readonly karte: Karte, private readonly relief: Relief, maler: WebGLRenderer) {
    const n = karte.breite;
    this.leinwand.width = this.leinwand.height = Math.min(n * PUNKTE, maler.capabilities.maxTextureSize);
    this.grund.width = this.grund.height = n * GROB;
    this.bild = new CanvasTexture(this.leinwand);
    this.bild.colorSpace = SRGBColorSpace;
    this.bild.flipY = false;
    this.bild.anisotropy = Math.min(8, maler.capabilities.getMaxAnisotropy());
    this.marken = new DataTexture(new Uint8Array(n * n * 4), n, n, RGBAFormat, UnsignedByteType);
    this.marken.magFilter = this.marken.minFilter = NearestFilter;
    this.werte.uMarken.value = this.marken;
    this.marken.needsUpdate = true;

    this.stoff = new MeshStandardMaterial({ map: this.bild, roughness: 0.96, metalness: 0 });
    this.stoff.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.werte);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrt; varying vec3 vOben;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrt = position; vOben = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vOrt; varying vec3 vOben;
        uniform float uSchnee; uniform float uHerbst; uniform float uGitter; uniform sampler2D uMarken;${GLSL_RAUSCH}`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        float fein = rausch(vOrt.xz * 11.0) * 0.6 + rausch(vOrt.xz * 31.0) * 0.4;
        diffuseColor.rgb *= 0.86 + 0.28 * fein;
        float hang = smoothstep(0.93, 0.72, normalize(vOben).y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.27, 0.25, 0.22) * (0.75 + 0.5 * fein), hang * smoothstep(0.35, 0.8, vOrt.y) * 0.75);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.22, 0.98, 0.72), uHerbst * smoothstep(0.02, 0.1, vOrt.y));
        float decke = rausch(vOrt.xz * 1.3 + 7.0) * 0.7 + rausch(vOrt.xz * 5.0) * 0.3;
        float weiss = smoothstep(1.4, 1.9, vOrt.y + decke * 0.5) + uSchnee * smoothstep(0.43, 0.25, decke) * smoothstep(0.06, 0.18, vOrt.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.89, 0.93), clamp(weiss, 0.0, 1.0) * smoothstep(0.55, 0.85, normalize(vOben).y) * 0.92);
        vec2 kachel = vOrt.xz + 0.5; vec2 rest = abs(fract(kachel) - 0.5);
        float kante = max(rest.x, rest.y), weich = fwidth(kante) + 0.004;
        vec4 marke = texelFetch(uMarken, ivec2(clamp(floor(kachel), 0.0, ${n - 1}.0)), 0);
        float rand = smoothstep(0.455 - weich, 0.455, kante);
        diffuseColor.rgb = mix(diffuseColor.rgb, marke.rgb * marke.rgb, marke.a * (0.42 + 0.5 * rand));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.72, uGitter * smoothstep(0.49 - weich, 0.49, kante) * (1.0 - marke.a));`);
    };

    const netz = new Mesh(this.netz(), this.stoff);
    netz.receiveShadow = netz.castShadow = true;
    this.wasser = this.wasserstoff();
    const see = new Mesh(this.ebene(), this.wasser);
    see.position.y = WASSERSPIEGEL;
    see.renderOrder = 2;
    const rand = new Mesh(this.sockel(), new MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    rand.receiveShadow = rand.castShadow = true;
    this.gruppe.add(netz, see, rand);
    this.maleGrund();
  }

  /* ---------- Form ---------- */

  private netz(): BufferGeometry {
    const n = this.karte.breite, m = n * FEIN + 1, pos = new Float32Array(m * m * 3), norm = new Float32Array(m * m * 3), uv = new Float32Array(m * m * 2);
    const h = new Float32Array((m + 2) * (m + 2)), auf = (i: number) => (i - 1) / FEIN - 0.5;
    for (let j = 0; j < m + 2; j++) for (let i = 0; i < m + 2; i++) h[j * (m + 2) + i] = this.relief.hoehe(auf(i), auf(j));
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const k = j * m + i, q = (j + 1) * (m + 2) + i + 1;
      pos[k * 3] = i / FEIN - 0.5; pos[k * 3 + 1] = h[q]; pos[k * 3 + 2] = j / FEIN - 0.5;
      const dx = (h[q + 1] - h[q - 1]) * FEIN / 2, dz = (h[q + m + 2] - h[q - m - 2]) * FEIN / 2, l = Math.sqrt(dx * dx + dz * dz + 1);
      norm[k * 3] = -dx / l; norm[k * 3 + 1] = 1 / l; norm[k * 3 + 2] = -dz / l;
      uv[k * 2] = i / (m - 1); uv[k * 2 + 1] = j / (m - 1);
    }
    const index = new Uint32Array((m - 1) * (m - 1) * 6);
    let z = 0;
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) {
      const a = j * m + i, b = a + 1, c = a + m, d = c + 1;
      index.set((i + j) % 2 ? [a, c, b, b, c, d] : [a, c, d, a, d, b], z);
      z += 6;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(norm, 3));
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    g.setIndex(new BufferAttribute(index, 1));
    return g;
  }

  private ebene(): BufferGeometry {
    const a = -0.5, b = this.karte.breite - 0.5, g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([a, 0, a, a, 0, b, b, 0, b, b, 0, a]), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 0, 1, 1, 1, 1, 0]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  }

  /** Schnittkante rundherum: Die Region liegt wie ein Modell auf dem Kartentisch. */
  private sockel(): BufferGeometry {
    const n = this.karte.breite, m = n * FEIN, pos: number[] = [], col: number[] = [], norm: number[] = [], c = new Color();
    const seiten = [[0, 1, 0, -0.5, 1], [0, 1, 0, n - 0.5, -1], [1, 0, -0.5, 0, 1], [1, 0, n - 0.5, 0, -1]] as const;
    const wand = (p: number[][], hex: string, nn: number[], dreh: boolean) => {
      c.set(hex);
      for (const i of dreh ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { pos.push(...p[i]); col.push(c.r, c.g, c.b); norm.push(...nn); }
    };
    seiten.forEach(([laeuftZ, , fx, fz, s]) => {
      for (let i = 0; i < m; i++) {
        const ort = (k: number): [number, number] => { const t = k / FEIN - 0.5; return laeuftZ ? [fx, t] : [t, fz]; };
        const [x0, z0] = ort(i), [x1, z1] = ort(i + 1), h0 = this.relief.hoehe(x0, z0), h1 = this.relief.hoehe(x1, z1);
        const nn = laeuftZ ? [-s, 0, 0] : [0, 0, -s], dreh = laeuftZ ? s < 0 : s > 0;
        const streifen = (o0: number, o1: number, u0: number, u1: number, hex: string) => wand([[x0, u0, z0], [x1, u1, z1], [x1, o1, z1], [x0, o0, z0]], hex, nn, dreh);
        const w0 = rausch(i / 9, fx + fz, 5) * 0.16, w1 = rausch((i + 1) / 9, fx + fz, 5) * 0.16;
        streifen(h0, h1, Math.min(h0, h0 - 0.12), Math.min(h1, h1 - 0.12), '#6f7d45');
        streifen(h0 - 0.12, h1 - 0.12, -0.75 + w0, -0.75 + w1, '#8a6c49');
        streifen(-0.75 + w0, -0.75 + w1, -1.2 - w0, -1.2 - w1, '#6d543a');
        streifen(-1.2 - w0, -1.2 - w1, TIEFSTER, TIEFSTER, '#554639');
        if (h0 < 0 || h1 < 0) wand([[x0, Math.min(0, h0), z0], [x1, Math.min(0, h1), z1], [x1, 0, z1], [x0, 0, z0]].map(p => [p[0] - nn[0] * -0.004, p[1], p[2] - nn[2] * -0.004]), '#2f6f80', nn, dreh);
      }
    });
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(norm), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    return g;
  }

  private wasserstoff(): ShaderMaterial {
    const n = this.karte.breite, m = n * 6, tiefe = new Uint8Array(m * m);
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) tiefe[j * m + i] = Math.max(0, Math.min(255, (this.relief.hoehe((i + 0.5) / 6 - 0.5, (j + 0.5) / 6 - 0.5) + 1.2) / 1.8 * 255));
    const t = new DataTexture(tiefe, m, m, RedFormat, UnsignedByteType);
    t.magFilter = t.minFilter = LinearFilter;
    t.wrapS = t.wrapT = ClampToEdgeWrapping;
    t.needsUpdate = true;
    return new ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: {
        uTiefe: { value: t }, uUhr: { value: 0 }, uSchnee: this.werte.uSchnee,
        uFlach: { value: new Color('#5fa8a2') }, uTief: { value: new Color('#17506a') }, uSchaum: { value: new Color('#e8f1ea') },
      },
      vertexShader: 'varying vec2 vUv; varying vec3 vOrt; void main() { vUv = uv; vOrt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */`
        uniform sampler2D uTiefe; uniform float uUhr; uniform float uSchnee; uniform vec3 uFlach; uniform vec3 uTief; uniform vec3 uSchaum;
        varying vec2 vUv; varying vec3 vOrt;${GLSL_RAUSCH}
        void main() {
          float tiefe = -(texture2D(uTiefe, vUv).r * 1.8 - 1.2);
          if (tiefe < -0.02) discard;
          vec2 p = vOrt.xz - uUhr * vec2(0.16);
          float a = rausch(p * 1.9), b = rausch(p * 4.3 + uUhr * vec2(0.22, -0.18)), c = rausch(p * 9.0 + a * 2.0);
          vec3 farbe = mix(uFlach, uTief, smoothstep(0.05, 0.85, tiefe + (a - 0.5) * 0.16));
          farbe *= 0.86 + 0.28 * b;
          farbe += pow(c * b, 5.0) * 1.6 * vec3(1.0, 0.97, 0.88);
          float saum = smoothstep(0.075, 0.0, tiefe + (b - 0.5) * 0.05);
          float welle = smoothstep(0.55, 1.0, sin(tiefe * 26.0 + uUhr * 1.1 + a * 5.0)) * smoothstep(0.36, 0.08, tiefe);
          farbe = mix(farbe, uSchaum, clamp(saum * 0.8 + welle * 0.34 * b, 0.0, 0.9));
          gl_FragColor = vec4(farbe, mix(0.62, 0.95, smoothstep(0.0, 0.55, tiefe)) + saum * 0.2);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
  }

  /* ---------- Malerei ---------- */

  private maleGrund(): void {
    const { karte, relief } = this, n = karte.breite, b = n * GROB, c = this.grund.getContext('2d')!, daten = c.createImageData(b, b), d = daten.data;
    const art = (x: number, y: number) => karte.gelaende[Math.max(0, Math.min(n - 1, y)) * n + Math.max(0, Math.min(n - 1, x))];
    const erz = (x: number, y: number) => karte.rohstoff[Math.max(0, Math.min(n - 1, y)) * n + Math.max(0, Math.min(n - 1, x))];
    for (let j = 0; j < b; j++) for (let i = 0; i < b; i++) {
      const x = (i + 0.5) / GROB - 0.5, y = (j + 0.5) / GROB - 0.5;
      const wx = x + (rausch(x * 1.7, y * 1.7, 31) - 0.5) * 0.75, wy = y + (rausch(x * 1.7, y * 1.7, 32) - 0.5) * 0.75;
      const x0 = Math.floor(wx), y0 = Math.floor(wy), g = (t: number) => { const s = Math.min(1, Math.max(0, (t - 0.5) * 2.2 + 0.5)); return s * s * (3 - 2 * s); };
      const u = g(wx - x0), v = g(wy - y0);
      let r = 0, gr = 0, bl = 0, oel = 0, rost = 0, kohle = 0;
      for (const [dx, dy, w] of [[0, 0, (1 - u) * (1 - v)], [1, 0, u * (1 - v)], [0, 1, (1 - u) * v], [1, 1, u * v]]) {
        if (!w) continue;
        const f = FARBE[art(x0 + dx, y0 + dy)], e = erz(x0 + dx, y0 + dy);
        r += f[0] * w; gr += f[1] * w; bl += f[2] * w;
        if (e === ROHSTOFF.oel) oel += w; else if (e === ROHSTOFF.erz) rost += w; else if (e === ROHSTOFF.kohle) kohle += w;
      }
      const gross = rausch(x / 4, y / 4, 41), mittel = rausch(x * 1.1, y * 1.1, 42), nass = relief.hoehe(x, y);
      const hell = 0.9 + gross * 0.16 + (mittel - 0.5) * 0.1;
      r *= hell + (gross - 0.5) * 0.14; gr *= hell; bl *= hell - (gross - 0.5) * 0.12;
      if (rost) { const a = rost * (0.35 + 0.5 * rausch(x * 2.6, y * 2.6, 43)); r += (168 - r) * a; gr += (88 - gr) * a; bl += (50 - bl) * a; }
      if (kohle) { const a = kohle * (0.25 + 0.55 * rausch(x * 2.4, y * 2.4, 45)); r += (66 - r) * a; gr += (64 - gr) * a; bl += (62 - bl) * a; }
      if (oel) { const a = oel * Math.min(1, Math.max(0, (rausch(x * 1.9, y * 1.9, 44) - 0.42) * 6)); r += (30 - r) * a; gr += (27 - gr) * a; bl += (26 - bl) * a; }
      // Feuchter Saum am Ufer
      if (nass < 0.1 && nass > -0.4) { const a = 0.3 * (1 - Math.abs(nass) / 0.4); r *= 1 - a; gr *= 1 - a; bl *= 1 - a; }
      const k = (j * b + i) * 4;
      d[k] = r; d[k + 1] = gr; d[k + 2] = bl; d[k + 3] = 255;
    }
    c.putImageData(daten, 0, 0);
  }

  /** Malt alles neu, was sich im Lauf der Partie ändert: Wege, Äcker, Höfe und Grenzen. */
  male(karte: Karte, gebaeude: readonly GebaeudeAnsicht[], staat: number, farbe: string): void {
    const n = karte.breite, L = this.leinwand.width, p = L / n, c = this.leinwand.getContext('2d')!;
    const px = (v: number) => (v + 0.5) * p;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(this.grund, 0, 0, L, L);

    // Land, das niemandem gehört, tritt etwas zurück.
    c.fillStyle = 'rgba(38, 48, 52, 0.2)';
    for (let f = 0; f < n * n; f++) if (karte.besitz[f] !== staat && karte.gelaende[f] !== GELAENDE.wasser) c.fillRect((f % n) * p, Math.floor(f / n) * p, p + 0.5, p + 0.5);

    for (const g of gebaeude) {
      const v = c.createRadialGradient(px(g.x), px(g.y), p * 0.25, px(g.x), px(g.y), p * 0.85);
      v.addColorStop(0, 'rgba(166, 142, 98, 0.95)'); v.addColorStop(1, 'rgba(166, 142, 98, 0)');
      c.fillStyle = v;
      c.fillRect(px(g.x) - p, px(g.y) - p, 2 * p, 2 * p);
      if (g.typ === 'bauernhof') this.maleAecker(c, karte, g, p);
    }

    // Wege als ein zusammenhängender Zug, damit Kreuzungen sauber werden.
    const zug = new Path2D(), gezogen = new Set<string>();
    for (const g of gebaeude) for (let i = 1; i < g.pfad.length; i++) {
      const a = Math.min(g.pfad[i - 1], g.pfad[i]), b = Math.max(g.pfad[i - 1], g.pfad[i]), name = `${a}:${b}`;
      if (gezogen.has(name)) continue;
      gezogen.add(name);
      zug.moveTo(px(a % n), px(Math.floor(a / n)));
      zug.lineTo(px(b % n), px(Math.floor(b / n)));
    }
    c.lineCap = c.lineJoin = 'round';
    for (const [breite, ton] of [[0.46, 'rgba(92, 74, 48, 0.5)'], [0.36, '#b99c6b'], [0.26, '#cbb083']] as const) { c.lineWidth = breite * p; c.strokeStyle = ton; c.stroke(zug); }
    c.lineWidth = 0.035 * p; c.strokeStyle = 'rgba(112, 88, 56, 0.55)'; c.setLineDash([p * 0.16, p * 0.1]); c.stroke(zug); c.setLineDash([]);

    // Grenze
    const grenze = new Path2D(), mein = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && karte.besitz[y * n + x] === staat;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (!mein(x, y)) continue;
      if (!mein(x - 1, y)) { grenze.moveTo(x * p, y * p); grenze.lineTo(x * p, (y + 1) * p); }
      if (!mein(x + 1, y)) { grenze.moveTo((x + 1) * p, y * p); grenze.lineTo((x + 1) * p, (y + 1) * p); }
      if (!mein(x, y - 1)) { grenze.moveTo(x * p, y * p); grenze.lineTo((x + 1) * p, y * p); }
      if (!mein(x, y + 1)) { grenze.moveTo(x * p, (y + 1) * p); grenze.lineTo((x + 1) * p, (y + 1) * p); }
    }
    c.lineWidth = 0.16 * p; c.strokeStyle = 'rgba(20, 32, 40, 0.35)'; c.stroke(grenze);
    c.lineWidth = 0.1 * p; c.strokeStyle = farbe; c.stroke(grenze);
    c.lineWidth = 0.035 * p; c.strokeStyle = '#f4ecd8'; c.setLineDash([p * 0.22, p * 0.28]); c.stroke(grenze); c.setLineDash([]);
    this.bild.needsUpdate = true;
  }

  private maleAecker(c: CanvasRenderingContext2D, karte: Karte, g: GebaeudeAnsicht, p: number): void {
    const n = karte.breite, toene = ['#c9a94e', '#8fa548', '#a5824c', '#d3bb63'];
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = g.x + dx, y = g.y + dy, f = y * n + x;
      if ((!dx && !dy) || Math.abs(dx) + Math.abs(dy) > 3 || x < 0 || y < 0 || x >= n || y >= n) continue;
      if (karte.gelaende[f] !== GELAENDE.gras || karte.bebaut[f] || karte.weg[f] || streu(x, y, 7) < 0.25) continue;
      c.save();
      c.translate((x + 0.5) * p, (y + 0.5) * p);
      if (streu(x, y, 8) > 0.5) c.rotate(Math.PI / 2);
      c.globalAlpha = 0.86;
      c.fillStyle = toene[Math.floor(streu(x, y, 9) * 4)];
      c.fillRect(-0.45 * p, -0.45 * p, 0.9 * p, 0.9 * p);
      c.globalAlpha = 0.3;
      c.fillStyle = '#5a4020';
      for (let i = 0; i < 7; i++) c.fillRect(-0.45 * p, (-0.42 + i * 0.128) * p, 0.9 * p, 0.045 * p);
      c.restore();
    }
  }

  /** Färbt einzelne Felder ein, zum Beispiel mögliche Bauplätze. */
  markiere(marken: readonly Marke[], gitter: boolean): void {
    this.werte.uGitter.value = gitter ? 1 : 0;
    const neu = marken.map(m => `${m.feld},${m.farbe},${m.staerke}`).join(';');
    if (neu === this.letzteMarken) return;
    this.letzteMarken = neu;
    const d = this.marken.image.data as Uint8Array;
    d.fill(0);
    for (const m of marken) d.set([m.farbe >> 16, (m.farbe >> 8) & 255, m.farbe & 255, m.staerke * 255], m.feld * 4);
    this.marken.needsUpdate = true;
  }

  zeit(uhr: number, schnee: number, herbst: number): void {
    this.wasser.uniforms.uUhr.value = uhr;
    this.werte.uSchnee.value = schnee;
    this.werte.uHerbst.value = herbst;
  }
}
