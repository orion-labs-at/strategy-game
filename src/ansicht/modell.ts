import { BufferAttribute, BufferGeometry, Color, Matrix4, Vector3 } from 'three';

type P = [number, number, number];
const farbe = new Color(), a = new Vector3(), b = new Vector3(), c = new Vector3(), ab = new Vector3(), ac = new Vector3();

/** Baut kantige Modelle aus einfachen Körpern. Ein Feld ist 1 breit, y zeigt nach oben. */
export class Modell {
  private pos: number[] = [];
  private norm: number[] = [];
  private col: number[] = [];
  private lage = new Matrix4();
  hoehe = 0;

  /** Alles, was `f` zeichnet, wird um die Hochachse gedreht und verschoben. */
  bei(x: number, y: number, z: number, winkel: number, f: () => void): this {
    const vorher = this.lage.clone();
    this.lage.multiply(new Matrix4().makeRotationY(winkel).setPosition(x, y, z));
    f();
    this.lage.copy(vorher);
    return this;
  }

  dreieck(p: P, q: P, r: P, hex: string): void {
    a.set(...p).applyMatrix4(this.lage); b.set(...q).applyMatrix4(this.lage); c.set(...r).applyMatrix4(this.lage);
    ab.subVectors(b, a); ac.subVectors(c, a); ab.cross(ac).normalize();
    farbe.set(hex);
    for (const v of [a, b, c]) {
      this.pos.push(v.x, v.y, v.z); this.norm.push(ab.x, ab.y, ab.z); this.col.push(farbe.r, farbe.g, farbe.b);
      this.hoehe = Math.max(this.hoehe, v.y);
    }
  }

  /** Viereck gegen den Uhrzeigersinn, von außen gesehen */
  flaeche(p: P, q: P, r: P, s: P, hex: string): void { this.dreieck(p, q, r, hex); this.dreieck(p, r, s, hex); }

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

  /** Reihe flacher Fenster oder Türen auf einer Wand. seite: 0 vorn, 1 rechts, 2 hinten, 3 links */
  fenster(seite: number, wand: number, von: number, bis: number, anzahl: number, y: number, w: number, h: number, hex: string): this {
    for (let i = 0; i < anzahl; i++) {
      const s = anzahl === 1 ? (von + bis) / 2 : von + ((bis - von) * i) / (anzahl - 1);
      this.bei(0, 0, 0, seite * Math.PI / 2, () => this.quader(s, y, wand, w, h, 0.016, hex));
    }
    return this;
  }

  geometrie(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.norm), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.computeBoundingSphere();
    return g;
  }
}
