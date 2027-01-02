import { AdditiveBlending, CanvasTexture, Color, DoubleSide, DynamicDrawUsage, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Quaternion, Vector3, type BufferGeometry, type Material } from 'three';
import { VORRAT } from '../../schlachtsicht';
import { Modell } from '../modell';
import { streu } from '../relief';

const HOCH = new Vector3(0, 1, 0), QUER = new Vector3(1, 0, 0), VORN = new Vector3(0, 0, 1), GERADE = new Quaternion(), q = new Quaternion(), q2 = new Quaternion(), o = new Vector3(), g = new Vector3(), w3 = new Vector3(), M = new Matrix4(), F = new Color();
/** Fester Vorrat an Instanzen. Wer keinen Platz mehr findet, fällt weg, statt das Bild langsam zu machen. */
class Vorrat {
  readonly netz: InstancedMesh; n = 0; private readonly deck?: InstancedBufferAttribute;
  constructor(gruppe: Group, form: BufferGeometry, stoff: Material, readonly platz: number, deck = false, ordnung = 0) {
    this.netz = new InstancedMesh(form, stoff, platz); this.netz.frustumCulled = false; this.netz.count = 0; this.netz.visible = false; this.netz.renderOrder = ordnung; this.netz.instanceMatrix.setUsage(DynamicDrawUsage); this.netz.setColorAt(0, F.set('#ffffff'));
    if (deck) { this.deck = new InstancedBufferAttribute(new Float32Array(platz), 1); form.setAttribute('aDeck', this.deck); }
    gruppe.add(this.netz);
  }
  setze(x: number, y: number, z: number, sx: number, sy = sx, sz = sx, farbe = '#ffffff', deck = 1, dreh = GERADE): void {
    if (this.n >= this.platz || sx <= 0.001) return;
    this.netz.setMatrixAt(this.n, M.compose(o.set(x, y, z), dreh, g.set(sx, sy, sz))); this.netz.setColorAt(this.n, F.set(farbe)); this.deck?.setX(this.n, deck); this.n++;
  }
  fertig(): void { this.netz.count = this.n; this.netz.visible = this.n > 0; if (!this.n) return; this.netz.instanceMatrix.needsUpdate = true; this.netz.instanceColor!.needsUpdate = true; if (this.deck) this.deck.needsUpdate = true; }
}
const schein = (): CanvasTexture => { const l = document.createElement('canvas'); l.width = l.height = 64; const c = l.getContext('2d')!, v = c.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(0.35, 'rgba(255,255,255,0.42)'); v.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = v; c.fillRect(0, 0, 64, 64); return new CanvasTexture(l); };
const flamme = (): Modell => new Modell().rohr(0, 0, 0, 0.09, 0.12, 0.1, '#ff7a1e', 6, '').rohr(0, 0.1, 0, 0.12, 0, 0.3, '#ff9a2c', 6).rohr(0, 0.02, 0, 0.06, 0.08, 0.1, '#ffd977', 5, '').rohr(0, 0.12, 0, 0.13, 0.0, 0.14, '#ffc04a', 5);
const stern = (): Modell => { const m = new Modell(); m.rohr(0, 0, 0, 0.025, 0.07, 0.05, '#fff3c0', 5, '').rohr(0, 0.05, 0, 0.07, 0, 0.2, '#ffd977', 5, ''); for (let i = 0; i < 3; i++) m.bei(0, 0.05, 0, i * Math.PI / 3, () => m.quader(0, 0, 0, 0.2, 0.02, 0.012, '#ffe7a0')); return m; };
const grau = (r: number, um1 = 5, um2 = 12): string => `rgb(${Math.max(0, r) | 0},${Math.max(0, r - um1) | 0},${Math.max(0, r - um2) | 0})`;

/**
 * Rauch, Feuer, Blitze, Leuchtspuren, Brocken und Staub. Jedes Stück ist eine Rechnung aus der Uhr des Gefechts, nichts wird gemerkt.
 * Pause und doppeltes Tempo stimmen dadurch von selbst. Alle Orte sind Orte im Bild, nicht Felder.
 * `hoehe` sagt, wie hoch der Boden dort liegt. In der Stadt ist er eben, auf der Landkarte nicht. Übergebene Höhen (y) sind immer schon Höhen im Bild.
 */
export class Wirkung {
  readonly gruppe = new Group();
  private readonly rauch: Vorrat; private readonly feuer: Vorrat; private readonly blitz: Vorrat; private readonly spur: Vorrat; private readonly brocken: Vorrat; private readonly glanz: Vorrat; private readonly fleck: Vorrat; private readonly staubfleck: Vorrat;
  constructor(private readonly anteil: number, private readonly hoehe: (x: number, z: number) => number = () => 0) {
    const wolke = new MeshLambertMaterial({ transparent: true, depthWrite: false, flatShading: true }), licht = schein(), dunkel = schein();
    wolke.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aDeck; varying float vDeck;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDeck = aDeck;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDeck;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vDeck;'); };
    const N = (n: number): number => Math.max(8, Math.round(n * anteil)), eben = (): PlaneGeometry => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2) as PlaneGeometry, G = this.gruppe, V = VORRAT;
    this.staubfleck = new Vorrat(G, eben(), new MeshBasicMaterial({ map: dunkel, transparent: true, depthWrite: false, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -1 }), N(V.fleck), false, 1);
    this.fleck = new Vorrat(G, eben(), new MeshBasicMaterial({ map: dunkel, transparent: true, depthWrite: false, color: '#1d1a16', opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }), N(V.fleck), false, 1);
    this.glanz = new Vorrat(G, eben(), new MeshBasicMaterial({ map: licht, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false }), N(V.glanz), false, 2);
    this.brocken = new Vorrat(G, new Modell().quader(0, -0.5, 0, 1, 1, 0.8, '#ffffff').geometrie(), new MeshLambertMaterial({ vertexColors: true }), N(V.brocken));
    this.feuer = new Vorrat(G, flamme().geometrie(), new MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: DoubleSide }), N(V.feuer));
    this.rauch = new Vorrat(G, new IcosahedronGeometry(1, 1), wolke, N(V.rauch), true, 3);
    this.blitz = new Vorrat(G, stern().geometrie(), new MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: DoubleSide }), N(V.blitz), false, 4);
    this.spur = new Vorrat(G, new Modell().quader(0, -0.5, 0, 1, 1, 1, '#ffffff').geometrie(), new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }), N(V.spur), false, 4);
  }
  private get alle(): Vorrat[] { return [this.rauch, this.feuer, this.blitz, this.spur, this.brocken, this.glanz, this.fleck, this.staubfleck]; }
  beginne(): void { for (const v of this.alle) v.n = 0; }
  ende(): void { for (const v of this.alle) v.fertig(); }
  gibFrei(): void { for (const { netz } of this.alle) { const s = netz.material as MeshBasicMaterial; netz.geometry.dispose(); s.map?.dispose(); s.dispose(); netz.dispose(); } }

  /** Weicher Schatten unter Figuren und Fahrzeugen, auch wenn die Grafikstufe keine echten Schatten malt */
  schatten(x: number, z: number, b: number, t = b, w = 0): void { this.fleck.setze(x + 0.02, this.hoehe(x, z) + 0.012, z + 0.02, b, 1, t, '#ffffff', 1, q.setFromAxisAngle(HOCH, w)); }
  /** Heller Trümmerstaub um ein gefallenes Haus, dunkler Trichter nach einem Einschlag */
  truemmerfleck(x: number, z: number, r: number): void { this.staubfleck.setze(x, this.hoehe(x, z) + 0.014, z, r * 2, 1, r * 2, '#8b7c68'); }
  trichter(x: number, z: number, r: number, nr: number): void { const h = this.hoehe(x, z); this.staubfleck.setze(x, h + 0.016, z, r * 2.3, 1, r * 2.1, '#6a5c4a'); this.staubfleck.setze(x + (streu(nr, 1, 7) - 0.5) * 0.06, h + 0.018, z, r * 1.05, 1, r, '#2a231c'); }

  /** Rauchsäule über einem Brand oder kalter Dunst über Trümmern. `kraft` und `dunkel` 0 bis 1. Bei ruhiger Bewegung steht sie still. */
  saeule(x: number, y: number, z: number, t: number, kraft: number, dunkel: number, hoch = 3.4): void {
    const n = Math.round((8 + 11 * kraft) * (0.35 + 0.65 * this.anteil)), dauer = 5.2;
    for (let i = 0; i < n; i++) {
      const a = ((t / dauer + i / n) % 1 + 1) % 1, w = streu(i, Math.floor(x * 9), 3) * 6.3 + a * 2.2, r = (0.05 + a * 0.34) * (0.5 + kraft), k = (0.13 + a * 0.52) * (0.55 + 0.6 * kraft) * Math.min(1, a * 7 + 0.35);
      this.rauch.setze(x + Math.cos(w) * r + a * a * 1.55, y + a * hoch * (0.6 + 0.4 * kraft), z + Math.sin(w) * r - a * a * 0.42, k, k * 0.86, k, grau(62 + (1 - dunkel) * 118 + a * 62), (1 - a) ** 0.75 * (0.5 + 0.38 * dunkel));
    }
  }
  brand(x: number, y: number, z: number, t: number, kraft: number, ruhig: boolean): void {
    for (let i = 0; i < 4 + kraft * 5; i++) { const w = i * 2.4, r = 0.05 + 0.055 * i * kraft, f = ruhig ? 0.85 : 0.72 + 0.34 * Math.sin(t * (7 + i) + i * 2.1), b = (0.62 + 0.3 * kraft - i * 0.05); this.feuer.setze(x + Math.cos(w) * r, y, z + Math.sin(w) * r, b, (0.75 + 0.6 * kraft) * f, b); }
    this.glanz.setze(x, this.hoehe(x, z) + 0.03, z, 1.5 + kraft, 1, 1.5 + kraft, '#ff8a2e'); this.saeule(x, y + 0.18, z, t, kraft, 0.92);
  }
  /** Ein Schuss aus einem Gewehr oder einem Rohr. `a` läuft in gut einer Zehntelsekunde von 0 bis 1. Bei ruhiger Bewegung nur ein Lichtfleck. */
  muendung(x: number, y: number, z: number, w: number, a: number, gross: number, steil = 0, ruhig = false): void {
    if (a < 0 || a > 1) return;
    if (ruhig) { this.glanz.setze(x, this.hoehe(x, z) + 0.03, z, gross * 0.8, 1, gross * 0.8, '#a87a3a'); return; }
    q.setFromAxisAngle(HOCH, w).multiply(q2.setFromAxisAngle(QUER, Math.PI / 2 - steil)); const k = gross * (0.7 + 0.5 * Math.sin(a * Math.PI));
    this.blitz.setze(x, y, z, k, k * 1.25, k, '#ffffff', 1, q); this.glanz.setze(x + Math.sin(w) * 0.3, this.hoehe(x, z) + 0.03, z + Math.cos(w) * 0.3, gross * 1.1, 1, gross * 1.1, gross > 0.8 ? '#ffc26a' : '#7d5620');
  }
  /** Leuchtspur von p nach z, a von 0 bis 1 */
  leuchtspur(p: readonly [number, number, number], z: readonly [number, number, number], a: number, hex: string, dick = 0.022): void {
    if (a < 0 || a > 1) return;
    w3.set(z[0] - p[0], z[1] - p[1], z[2] - p[2]); const L = w3.length(), l = Math.min(0.75, L * 0.3), m = a * (L + l) - l / 2, von = Math.max(0, m - l / 2), bis = Math.min(L, m + l / 2); if (bis <= von) return;
    w3.normalize(); const k = (von + bis) / 2; this.spur.setze(p[0] + w3.x * k, p[1] + w3.y * k, p[2] + w3.z * k, dick, dick, bis - von, hex, 1, q.setFromUnitVectors(VORN, w3));
  }
  /** Einschlag, `s` Sekunden nach dem Treffer, `gross` 0.4 bis 1.2. `nass` spritzt Wasser statt Erde. */
  einschlag(x: number, z: number, s: number, gross: number, nr: number, ruhig: boolean, nass = false): void {
    if (s < 0 || s > 5) return;
    const b = this.hoehe(x, z);
    if (s < 0.28) { const a = s / 0.28; if (!ruhig && !nass) for (let i = 0; i < 5; i++) this.feuer.setze(x + Math.cos(i * 1.3) * 0.12 * gross, b, z + Math.sin(i * 1.3) * 0.12 * gross, gross * (1.4 + a), gross * (1.7 + a * 1.4) * (1 - a * 0.4), gross * (1.4 + a)); const l = gross * (ruhig ? 1.8 : 4.2) * (1 - a * 0.5); this.glanz.setze(x, b + 0.04, z, l, 1, l, ruhig ? '#8a5a2c' : '#ffb04a'); }
    const n = Math.round(16 * gross * this.anteil), erde = nass ? ['#cfe0dd', '#a9c6c4', '#e6efec', '#8fb3b3'] : ['#6f5f4c', '#8d7b66', '#7a4b3b', '#4c4238'];
    if (s < 3.4 && !ruhig) for (let i = 0; i < n; i++) { const w = streu(i, nr, 1) * 6.3, v = (0.8 + streu(i, nr, 2) * 1.7) * gross, h = 1.9 + streu(i, nr, 3) * 2.6, y = 0.05 + h * s - 3.6 * s * s, l = Math.min(s, h / 3.6), k = (0.035 + streu(i, nr, 4) * 0.06) * gross * (s > 2.6 ? (3.4 - s) / 0.8 : 1); if (nass && y < 0) continue; this.brocken.setze(x + Math.cos(w) * v * l, b + Math.max(0.02, y), z + Math.sin(w) * v * l, k, k, k, erde[i % 4], 1, q.setFromAxisAngle(w3.set(Math.cos(w), 0.3, Math.sin(w)).normalize(), l * 9 + i)); }
    this.wolke(x, z, s, gross, nr, nass ? ['#dbe6e2', '#c3d6d3'] : ['#8d8172', '#c4b294'], 2.6);
  }
  /** Runde Staubwolke, die aufquillt und verweht: Einschläge, stürzende Häuser */
  wolke(x: number, z: number, s: number, gross: number, nr: number, [kern, rand]: readonly [string, string], dauer: number): void {
    const m = Math.round(15 * Math.sqrt(this.anteil) * Math.min(1.7, Math.max(1, gross))), b = this.hoehe(x, z);
    for (let i = 0; i < m; i++) { const a = s / (dauer + streu(i, nr, 6) * 2); if (a >= 1) continue; const w = i / m * 6.3 + nr, innen = i % 3 === 0, aus = 1 - (1 - a) ** 3, r = (innen ? 0.12 : 0.62) * gross * aus, h = (innen ? 1.25 : 0.24) * gross * aus, k = gross * (0.13 + 0.38 * aus) * (innen ? 1.1 : 0.8); this.rauch.setze(x + Math.cos(w) * r + a * 0.5, b + 0.08 + h, z + Math.sin(w) * r - a * 0.14, k, k * 0.85, k, innen ? kern : rand, (1 - a) ** 1.1 * 0.78); }
  }
  /** Staub hinter Fahrzeugen und laufenden Leuten */
  staub(x: number, z: number, w: number, t: number, kraft: number): void { const n = Math.round(7 * kraft * this.anteil + 1), b = this.hoehe(x, z); for (let i = 0; i < n; i++) { const a = (t * 0.7 + i / n) % 1, d = 0.2 + a * kraft, k = (0.05 + a * 0.2) * kraft; this.rauch.setze(x - Math.sin(w) * d + (streu(i, 1, 1) - 0.5) * 0.16, b + 0.05 + a * 0.18, z - Math.cos(w) * d + (streu(i, 2, 1) - 0.5) * 0.16, k, k * 0.7, k, '#c9b894', (1 - a) * 0.5); } }
  /** Eine Kugel schlägt in Wand oder Pflaster: ein Funke, dann Putz oder Staub */
  streifschuss(x: number, y: number, z: number, s: number, nr: number, wand: boolean): void {
    if (s < 0 || s > 0.75) return;
    const a = s / 0.75, k = (0.05 + a * 0.17) * (wand ? 1 : 0.8), w = streu(nr, 4, 2) * 6.3;
    if (s < 0.06) this.blitz.setze(x, y, z, 0.26, 0.2, 0.26, '#ffffff', 1, q.setFromAxisAngle(QUER, streu(nr, 5, 2) * 3));
    this.rauch.setze(x + Math.cos(w) * a * 0.1, y + a * (wand ? 0.05 : 0.22), z + Math.sin(w) * a * 0.1, k, k * (wand ? 0.9 : 1.3), k, wand ? '#dccfb6' : '#b7a88c', (1 - a) * 0.8);
    if (s < 0.5) this.brocken.setze(x + Math.cos(w) * s * 0.7, Math.max(this.hoehe(x, z) + 0.03, y + s * 0.9 - 3.2 * s * s), z + Math.sin(w) * s * 0.7, 0.028, 0.028, 0.028, wand ? '#c9b99c' : '#7d7060');
  }
  pulverrauch(x: number, y: number, z: number, w: number, s: number, gross: number): void { if (s < 0 || s > 2.2) return; const a = s / 2.2, n = gross > 0.8 ? 5 : 2; for (let i = 0; i < n; i++) { const d = (0.1 + i * 0.09) * gross * (1 + a * 1.4), k = gross * (0.07 + 0.2 * a) * (1 - i * 0.1); this.rauch.setze(x + Math.sin(w) * d + a * 0.4, y + a * 0.4 + streu(i, 3, 3) * 0.06, z + Math.cos(w) * d, k, k * 0.85, k, '#dcd8cf', (1 - a) * 0.55); } }
}
