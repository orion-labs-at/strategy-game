import { BufferAttribute, BufferGeometry, Color, Matrix4, Vector3 } from 'three';

type P = [number, number, number];
const farbe = new Color(), a = new Vector3(), b = new Vector3(), c = new Vector3(), ab = new Vector3(), ac = new Vector3();

/** Baut kantige Modelle aus einfachen Körpern. Ein Feld ist 1 breit, y zeigt nach oben. */
export class Modell {
  private pos: number[] = [];
  private norm: number[] = [];
  private col: number[] = [];
  private licht: number[] = [];
  private lage = new Matrix4();
  /** 0 = Wand. Über 0 leuchtet die Fläche nachts, 2 glüht immer. Die Nachkommastelle entscheidet, welches Fenster zuerst angeht. */
  private schein = 0;
  /** Nur für Baustellen: von welchem bis zu welchem Baufortschritt etwas aus dem Boden wächst, und wie hoch es wird. null steht vom ersten Tag an. */
  private wachstum: { von: number; bis: number; hoch: number; fuss: number } | null = null;
  /** Nur für Baustellen: Bis zu diesem Fortschritt liegt etwas herum, danach ist es weggeräumt. */
  private weg: number | null = null;
  private reife: number[] = [];
  hoehe = 0;
  /** So viele Ecken hat das Modell bis hierher. Was erst danach kommt, lässt sich beim Zeichnen weglassen. */
  get ecken(): number { return this.licht.length; }

  /** Alles, was `f` zeichnet, wird um die Hochachse gedreht und verschoben. */
  bei(x: number, y: number, z: number, winkel: number, f: () => void): this { return this.in(new Matrix4().makeRotationY(winkel).setPosition(x, y, z), f); }
  /** Alles, was `f` zeichnet, steht schief: erst um die x-Achse nach vorn gekippt, dann um die z-Achse gerollt. */
  schief(x: number, y: number, z: number, vor: number, rolle: number, f: () => void): this { return this.in(new Matrix4().makeRotationZ(rolle).multiply(new Matrix4().makeRotationX(vor)).setPosition(x, y, z), f); }
  /** Alles, was `f` zeichnet, wird so viel größer oder kleiner. */
  mal(faktor: number, f: () => void): this { return this.in(new Matrix4().makeScale(faktor, faktor, faktor), f); }
  private in(m: Matrix4, f: () => void): this {
    const vorher = this.lage.clone();
    this.lage.multiply(m);
    f();
    this.lage.copy(vorher);
    return this;
  }

  dreieck(p: P, q: P, r: P, hex: string): void {
    a.set(...p).applyMatrix4(this.lage); b.set(...q).applyMatrix4(this.lage); c.set(...r).applyMatrix4(this.lage);
    ab.subVectors(b, a); ac.subVectors(c, a); ab.cross(ac).normalize();
    farbe.set(hex);
    for (const v of [a, b, c]) {
      this.pos.push(v.x, v.y, v.z); this.norm.push(ab.x, ab.y, ab.z); this.col.push(farbe.r, farbe.g, farbe.b); this.licht.push(this.schein);
      this.reife.push(this.weg !== null ? -2 - this.weg : this.wachstum ? this.wachstum.von + (this.wachstum.bis - this.wachstum.von) * Math.min(1, Math.max(0, (v.y - this.wachstum.fuss) / (this.wachstum.hoch - this.wachstum.fuss))) : -1);
      this.hoehe = Math.max(this.hoehe, v.y);
    }
  }

  /** Viereck gegen den Uhrzeigersinn, von außen gesehen */
  flaeche(p: P, q: P, r: P, s: P, hex: string): this { this.dreieck(p, q, r, hex); this.dreieck(p, r, s, hex); return this; }

  /** Quader. x und z sind die Mitte, y der Boden. */
  quader(x: number, y: number, z: number, w: number, h: number, t: number, hex: string, oben = hex): this {
    const l = x - w / 2, r = x + w / 2, v = z + t / 2, n = z - t / 2, o = y + h;
    this.flaeche([l, y, v], [r, y, v], [r, o, v], [l, o, v], hex);
    this.flaeche([r, y, n], [l, y, n], [l, o, n], [r, o, n], hex);
    this.flaeche([r, y, v], [r, y, n], [r, o, n], [r, o, v], hex);
    this.flaeche([l, y, n], [l, y, v], [l, o, v], [l, o, n], hex);
    this.flaeche([l, o, v], [r, o, v], [r, o, n], [l, o, n], oben);
    return this;
  }

  /** Satteldach, First entlang x, mit Giebelwänden und Überstand */
  satteldach(x: number, y: number, z: number, w: number, h: number, t: number, hex: string, wand: string, ueber = 0.04): this {
    const l = x - w / 2, r = x + w / 2, v = z + t / 2, n = z - t / 2, o = y + h, L = l - ueber, R = r + ueber, k = ueber * h / (t / 2);
    this.dreieck([r, y, v], [r, y, n], [r, o, z], wand);
    this.dreieck([l, y, n], [l, y, v], [l, o, z], wand);
    const V = v + ueber, N = n - ueber, u = y - k, d = 0.03;
    this.flaeche([L, u + d, V], [R, u + d, V], [R, o + d, z], [L, o + d, z], hex);
    this.flaeche([R, u + d, N], [L, u + d, N], [L, o + d, z], [R, o + d, z], hex);
    for (const [zz, s] of [[V, 1], [N, -1]] as const) {
      const p: P[] = [[L, u, zz], [R, u, zz], [R, u + d, zz], [L, u + d, zz]];
      if (s > 0) this.flaeche(p[0], p[1], p[2], p[3], hex); else this.flaeche(p[1], p[0], p[3], p[2], hex);
      this.flaeche([L, o, z], [R, o, z], [R, u, zz], [L, u, zz], hex);
      this.flaeche([L, u, zz], [R, u, zz], [R, o, z], [L, o, z], hex);
      const e: P[] = [[R, u, zz], [R, u + d, zz], [R, o + d, z], [R, o, z]];
      this.flaeche(e[0], e[1], e[2], e[3], hex); this.flaeche(e[3], e[2], e[1], e[0], hex);
      const q: P[] = e.map(([, yy, z2]) => [L, yy, z2]);
      this.flaeche(q[0], q[1], q[2], q[3], hex); this.flaeche(q[3], q[2], q[1], q[0], hex);
    }
    return this;
  }

  /** Sägezahndach mit Glasfront nach vorn */
  saegezahn(x: number, y: number, z: number, w: number, h: number, t: number, hex: string, glas: string, wand: string): this {
    const l = x - w / 2, r = x + w / 2, v = z + t / 2, n = z - t / 2, o = y + h;
    this.flaeche([l, y, v], [r, y, v], [r, o, v], [l, o, v], glas);
    this.flaeche([l, o, v], [r, o, v], [r, y, n], [l, y, n], hex);
    this.dreieck([r, y, v], [r, y, n], [r, o, v], wand);
    this.dreieck([l, y, n], [l, y, v], [l, o, v], wand);
    return this;
  }

  /** Stehender Zylinder oder Kegelstumpf. Ein leerer Deckel spart Flächen, die niemand sieht. */
  rohr(x: number, y: number, z: number, unten: number, oben: number, h: number, hex: string, n = 10, deckel = hex): this {
    for (let i = 0; i < n; i++) {
      const p = (i / n) * Math.PI * 2, q = ((i + 1) / n) * Math.PI * 2;
      const A: P = [x + Math.sin(p) * unten, y, z + Math.cos(p) * unten], B: P = [x + Math.sin(q) * unten, y, z + Math.cos(q) * unten];
      const C: P = [x + Math.sin(q) * oben, y + h, z + Math.cos(q) * oben], D: P = [x + Math.sin(p) * oben, y + h, z + Math.cos(p) * oben];
      this.dreieck(A, B, C, hex);
      if (oben > 0.001) { this.dreieck(A, C, D, hex); if (deckel) this.dreieck(D, C, [x, y + h, z], deckel); }
    }
    return this;
  }

  /** Kantiger Balken zwischen zwei Punkten */
  balken(p: P, q: P, dicke: number, hex: string): this {
    const A = new Vector3(...p), B = new Vector3(...q), r = B.clone().sub(A).normalize();
    const s = new Vector3(0, 1, 0).cross(r);
    if (s.lengthSq() < 1e-4) s.set(1, 0, 0);
    s.normalize().multiplyScalar(dicke / 2);
    const t = r.clone().cross(s).normalize().multiplyScalar(dicke / 2);
    const e = (m: Vector3, i: number, j: number): P => [m.x + s.x * i + t.x * j, m.y + s.y * i + t.y * j, m.z + s.z * i + t.z * j];
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
    ring.forEach(([i, j], k) => { const [i2, j2] = ring[(k + 1) % 4]; this.flaeche(e(A, i, j), e(A, i2, j2), e(B, i2, j2), e(B, i, j), hex); });
    this.flaeche(e(A, -1, 1), e(A, 1, 1), e(A, 1, -1), e(A, -1, -1), hex);
    this.flaeche(e(B, -1, -1), e(B, 1, -1), e(B, 1, 1), e(B, -1, 1), hex);
    return this;
  }

  /** Klobiger runder Körper aus zwei Kegelstümpfen, für Laub, Felsen und Säcke */
  klumpen(x: number, y: number, z: number, r: number, h: number, hex: string, n = 7): this {
    this.rohr(x, y, z, r * 0.62, r, h * 0.4, hex, n, '');
    this.rohr(x, y + h * 0.4, z, r, r * 0.7, h * 0.32, hex, n, '');
    this.rohr(x, y + h * 0.72, z, r * 0.7, 0.0005, h * 0.28, hex, n);
    return this;
  }

  /** Alles, was `f` zeichnet, leuchtet: 2 immer wie Glut, sonst nachts wie eine Lampe. */
  leuchtend(wie: number, f: () => void): this { const vorher = this.schein; this.schein = wie; f(); this.schein = vorher; return this; }

  /** Alles, was `f` zeichnet, entsteht auf einer Baustelle zwischen `von` und `bis`, von der Höhe `fuss` bis zur Höhe `hoch`. Am fertigen Modell ändert das nichts. */
  waechst(von: number, bis: number, hoch: number, f: () => void, fuss = 0): this { const vorher = this.wachstum; this.wachstum = { von, bis, hoch, fuss }; f(); this.wachstum = vorher; return this; }

  /** Alles, was `f` zeichnet, liegt nur bis zum Baufortschritt `bis` da: Bretter, Schilder, Bagger. In `reife` steht es unter -2. */
  nurBis(bis: number, f: () => void): this { const vorher = this.weg; this.weg = bis; f(); this.weg = vorher; return this; }

  /** Reihe flacher Fenster auf einer Wand. seite: 0 vorn, 1 rechts, 2 hinten, 3 links. Ohne Rahmenfarbe nur das Glas. */
  fenster(seite: number, wand: number, von: number, bis: number, anzahl: number, y: number, w: number, h: number, hex: string, rahmen = '#efe7d3'): this {
    for (let i = 0; i < anzahl; i++) {
      const s = anzahl === 1 ? (von + bis) / 2 : von + ((bis - von) * i) / (anzahl - 1), z = wand + 0.004, r = 0.009;
      const scheibe = (a: number, zz: number, farbe: string) => this.flaeche([s - w / 2 - a, y - a, zz], [s + w / 2 + a, y - a, zz], [s + w / 2 + a, y + h + a, zz], [s - w / 2 - a, y + h + a, zz], farbe);
      // Jedes Fenster bekommt einen festen Platz in der Reihenfolge, in der abends Licht angeht.
      const rang = Math.abs(Math.sin((s * 57 + y * 31 + seite * 7 + wand * 13) * 12.9898) * 43758.5453) % 1;
      this.bei(0, 0, 0, seite * Math.PI / 2, () => { if (rahmen) scheibe(r, z, rahmen); this.leuchtend(0.02 + rang * 0.97, () => scheibe(0, z + 0.005, hex)); });
    }
    return this;
  }

  /** Walmdach: nach allen vier Seiten geneigt, First entlang x */
  walmdach(x: number, y: number, z: number, w: number, h: number, t: number, hex: string, ueber = 0.03): this {
    const l = x - w / 2 - ueber, r = x + w / 2 + ueber, v = z + t / 2 + ueber, n = z - t / 2 - ueber, o = y + h, e = Math.min(w, t) / 2 + ueber, L = Math.min(x, l + e), R = Math.max(x, r - e), d = 0.022;
    this.flaeche([l, y + d, v], [r, y + d, v], [R, o + d, z], [L, o + d, z], hex);
    this.flaeche([r, y + d, n], [l, y + d, n], [L, o + d, z], [R, o + d, z], hex);
    this.dreieck([r, y + d, v], [r, y + d, n], [R, o + d, z], hex);
    this.dreieck([l, y + d, n], [l, y + d, v], [L, o + d, z], hex);
    return this.quader(x, y, z, w + 2 * ueber, d, t + 2 * ueber, hex);
  }

  /** Spitzes Dach auf eckigem Grundriss, für Türme */
  helm(x: number, y: number, z: number, w: number, h: number, hex: string, t = w): this {
    const l = x - w / 2, r = x + w / 2, v = z + t / 2, n = z - t / 2, s: P = [x, y + h, z];
    this.dreieck([l, y, v], [r, y, v], s, hex); this.dreieck([r, y, v], [r, y, n], s, hex);
    this.dreieck([r, y, n], [l, y, n], s, hex); this.dreieck([l, y, n], [l, y, v], s, hex);
    return this;
  }

  /** Halbe Tonne entlang x, etwa eine Wellblechhütte. `streifen` wechselt die Farbe wie Wellblech im Licht. */
  tonne(x: number, y: number, z: number, w: number, r: number, hex: string, streifen: string, wand: string, n = 8, rillen = 9): this {
    const p = (i: number, xx: number): P => { const a = Math.PI * i / n; return [xx, y + Math.sin(a) * r, z + Math.cos(a) * r]; };
    for (let k = 0; k < rillen; k++) for (let i = 0; i < n; i++) {
      const a = x - w / 2 + w * k / rillen, b = x - w / 2 + w * (k + 1) / rillen;
      this.flaeche(p(i, a), p(i, b), p(i + 1, b), p(i + 1, a), k % 2 ? streifen : hex);
    }
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const xx = x + s * (w / 2 - 0.012);
      if (s > 0) this.dreieck([xx, y, z], p(i + 1, xx), p(i, xx), wand); else this.dreieck([xx, y, z], p(i, xx), p(i + 1, xx), wand);
    }
    return this;
  }

  /** Rad um die x-Achse mit Speichen, Nabe bei 0 */
  speichenrad(r: number, hex: string, speiche: string, dicke = 0.02, n = 12, x = 0): this {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2;
      this.balken([x, Math.sin(a) * r, Math.cos(a) * r], [x, Math.sin(b) * r, Math.cos(b) * r], dicke, hex);
      if (i % 2) this.balken([x, 0, 0], [x, Math.sin(a) * r, Math.cos(a) * r], dicke * 0.5, speiche);
    }
    return this;
  }

  /** `baustelle` gibt jedem Punkt mit, ab welchem Baufortschritt er zu sehen ist. */
  geometrie(baustelle = false): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.norm), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('licht', new BufferAttribute(new Float32Array(this.licht), 1));
    if (baustelle) g.setAttribute('reife', new BufferAttribute(new Float32Array(this.reife), 1));
    g.computeBoundingSphere();
    return g;
  }
}
