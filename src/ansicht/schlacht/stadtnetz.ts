import { BufferAttribute, BufferGeometry, Color, type TypedArray } from 'three';
import type { Modell } from '../modell';
import { streu } from '../relief';
import { DACH, PUTZ, type Stufe } from './haeuser';
import { FELD, type Grundriss } from './stadtbild';

/** Ein Teil der Stadt, das fest steht und bis zu drei Stufen hat. Gleiche `form` heißt gleiches Modell. */
export interface Stueck {
  form: string; modell: (stufe: Stufe) => Modell; schatten?: (stufe: Stufe) => Modell;
  /** Ort in Feldern vom Kartenrand, Drehung im Bogenmaß, Größe */
  u: number; v: number; dreh: number; gross?: number; hoch?: number;
  putz?: string; dach?: string;
  /** Fällt mit diesem Haus, -1 nie. `faellt` macht aus dem Schaden des Hauses die Stufe des Teils. */
  haus: number; faellt?: (stufe: Stufe) => Stufe;
  /** Um diesen Ort wird verbogen, damit ein Ensemble gerade bleibt */
  bezug?: readonly [number, number];
  /** Bleibt stehen und wird auf Stufe 1 nur rußig */
  russig?: boolean;
}
interface Vorlage { pos: Float32Array; col: Float32Array; licht: Float32Array }
interface Platz { stueck: Stueck; ab: number; platz: number; schattenAb: number; schattenPlatz: number; netz: number; stufe: Stufe }
const f = new Color();

/**
 * Die ganze Stadt in wenigen großen Formen statt in hunderten Zeichenaufrufen. Jedes Teil hat darin einen festen Platz, so groß wie seine größte Stufe.
 * Wechselt ein Haus die Stufe, wird nur sein Platz neu geschrieben. Für den Schatten gibt es eine zweite, viel einfachere Form.
 */
export class Stadtnetz {
  readonly formen: BufferGeometry[] = []; readonly schatten = new BufferGeometry();
  private readonly plaetze: Platz[] = []; private readonly vorlagen = new Map<string, Vorlage>();

  constructor(private readonly g: Grundriss, stuecke: readonly Stueck[], stufen: readonly Stufe[], kacheln: readonly [number, number] = [3, 2]) {
    const [kx, ky] = kacheln, groessen = new Array<number>(kx * ky).fill(0); let schatten = 0;
    for (const s of stuecke) {
      const netz = Math.min(kx - 1, Math.max(0, Math.floor(s.u / g.stadt.breite * kx))) + kx * Math.min(ky - 1, Math.max(0, Math.floor(s.v / g.stadt.hoehe * ky)));
      const hoechstens = (wovon: (v: Stufe) => Vorlage): number => Math.max(...([0, 1, 2] as const).map(v => wovon(s.haus < 0 ? 0 : s.faellt ? s.faellt(v) : s.russig ? 0 : v).pos.length / 3));
      const platz = hoechstens(v => this.vorlage(s, v, false)), schattenPlatz = s.schatten ? hoechstens(v => this.vorlage(s, v, true)) : 0;
      this.plaetze.push({ stueck: s, ab: groessen[netz], platz, schattenAb: schatten, schattenPlatz, netz, stufe: 0 }); groessen[netz] += platz; schatten += schattenPlatz;
    }
    const feld = (geo: BufferGeometry, name: string, a: TypedArray, n: number, normal = false): void => { geo.setAttribute(name, new BufferAttribute(a, n, normal)); };
    for (const n of groessen) { const geo = new BufferGeometry(); feld(geo, 'position', new Float32Array(n * 3), 3); feld(geo, 'normal', new Int8Array(n * 4), 4, true); feld(geo, 'anstrich', new Uint8Array(n * 4), 4, true); this.formen.push(geo); }
    feld(this.schatten, 'position', new Float32Array(schatten * 3), 3);
    for (const p of this.plaetze) this.schreibe(p, stufen[p.stueck.haus] ?? 0);
    for (const geo of [...this.formen, this.schatten]) { geo.computeBoundingSphere(); geo.computeBoundingBox(); }
  }

  /** Setzt alle Teile dieses Hauses auf eine Stufe. */
  setze(haus: number, stufe: Stufe): void {
    for (const p of this.plaetze) if (p.stueck.haus === haus && p.stufe !== stufe) {
      this.schreibe(p, stufe); const geo = this.formen[p.netz];
      for (const [name, n] of [['position', 3], ['normal', 4], ['anstrich', 4]] as const) { const a = geo.attributes[name] as BufferAttribute; a.addUpdateRange(p.ab * n, p.platz * n); a.needsUpdate = true; }
      if (p.schattenPlatz) { const a = this.schatten.attributes.position as BufferAttribute; a.addUpdateRange(p.schattenAb * 3, p.schattenPlatz * 3); a.needsUpdate = true; }
    }
  }
  /** Nach dem Zeichnen: Was hochgeladen ist, muss nicht noch einmal hinauf. */
  erledigt(): void { for (const geo of [...this.formen, this.schatten]) for (const a of Object.values(geo.attributes) as BufferAttribute[]) if (a.updateRanges.length) a.clearUpdateRanges(); }

  private vorlage(s: Stueck, stufe: Stufe, schatten: boolean): Vorlage {
    const name = `${s.form}/${stufe}/${schatten}`; let v = this.vorlagen.get(name);
    if (!v) { const geo = (schatten ? s.schatten! : s.modell)(stufe).geometrie(); v = { pos: geo.attributes.position.array as Float32Array, col: geo.attributes.color.array as Float32Array, licht: geo.attributes.licht.array as Float32Array }; this.vorlagen.set(name, v); }
    return v;
  }
  private schreibe(p: Platz, haus: Stufe): void {
    p.stufe = haus;
    const s = p.stueck, stufe = s.russig ? 0 : s.faellt ? s.faellt(haus) : haus, geo = this.formen[p.netz], bild = abbildung(this.g, s);
    this.lege(this.vorlage(s, stufe, false), bild, geo.attributes.position.array as Float32Array, p.ab, p.platz, geo.attributes.normal.array as Int8Array);
    const v = this.vorlage(s, stufe, false), c = geo.attributes.anstrich.array as Uint8Array, putz = f.set(s.putz ?? '#ffffff').toArray() as number[], dach = f.set(s.dach ?? '#ffffff').toArray() as number[], n = v.pos.length / 3, russ = !!s.russig && haus > 0;
    for (let i = 0; i < n; i++) {
      const l = v.licht[i], m = l === PUTZ ? putz : l === DACH ? dach : null, r = russ ? 0.2 + 0.55 * streu(Math.floor(i / 6), 3, 8) : 1, o = (p.ab + i) * 4;
      for (let k = 0; k < 3; k++) c[o + k] = Math.round(255 * Math.sqrt(Math.min(1, v.col[i * 3 + k] * (m ? m[k] : 1) * r)));
      c[o + 3] = Math.round(255 * l / 4);
    }
    if (p.schattenPlatz) this.lege(this.vorlage(s, stufe, true), bild, this.schatten.attributes.position.array as Float32Array, p.schattenAb, p.schattenPlatz);
  }
  /** Schreibt eine Vorlage an ihren Platz. Was übrig bleibt, fällt auf einen Punkt zusammen und kostet nichts. */
  private lege(v: Vorlage, bild: Abbildung, pos: Float32Array, ab: number, platz: number, norm?: Int8Array): void {
    const n = v.pos.length / 3; pos.fill(0, ab * 3, (ab + platz) * 3);
    for (let i = 0; i < n; i++) { const x = v.pos[i * 3], z = v.pos[i * 3 + 2], o = (ab + i) * 3; pos[o] = bild.x + bild.a * x + bild.c * z; pos[o + 1] = v.pos[i * 3 + 1] * bild.hoch; pos[o + 2] = bild.z + bild.b * x + bild.d * z; }
    if (!norm) return;
    for (let i = 0; i < n; i += 3) {
      const o = (ab + i) * 3, ax = pos[o + 3] - pos[o], ay = pos[o + 4] - pos[o + 1], az = pos[o + 5] - pos[o + 2], bx = pos[o + 6] - pos[o], by = pos[o + 7] - pos[o + 1], bz = pos[o + 8] - pos[o + 2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, L = Math.hypot(nx, ny, nz) || 1;
      for (let k = 0; k < 3; k++) { const q = (ab + i + k) * 4; norm[q] = 127 * nx / L; norm[q + 1] = 127 * ny / L; norm[q + 2] = 127 * nz / L; }
    }
  }
  weg(): void { for (const geo of [...this.formen, this.schatten]) geo.dispose(); }
}

interface Abbildung { x: number; z: number; a: number; b: number; c: number; d: number; hoch: number }
/** Dreht, vergrößert und verbiegt ein Teil so, wie sich die Stadt an diesem Ort verbiegt. In sich bleibt es gerade, sonst versänken Fenster in der Wand. */
export function abbildung(g: Grundriss, s: Pick<Stueck, 'u' | 'v' | 'dreh' | 'gross' | 'hoch' | 'bezug'>): Abbildung {
  const [bu, bv] = s.bezug ?? [s.u, s.v], U = bu * FELD, V = bv * FELD, h = FELD, [x0, z0] = g.biege(U, V), [x1, z1] = g.biege(U + h, V), [x2, z2] = g.biege(U - h, V), [x3, z3] = g.biege(U, V + h), [x4, z4] = g.biege(U, V - h);
  const xu = (x1 - x2) / (2 * h), zu = (z1 - z2) / (2 * h), xv = (x3 - x4) / (2 * h), zv = (z3 - z4) / (2 * h), k = s.gross ?? 1, c = Math.cos(s.dreh) * k, n = Math.sin(s.dreh) * k, du = (s.u - bu) * FELD, dv = (s.v - bv) * FELD;
  return { x: x0 + xu * du + xv * dv, z: z0 + zu * du + zv * dv, a: xu * c - xv * n, b: zu * c - zv * n, c: xu * n + xv * c, d: zu * n + zv * c, hoch: k * (s.hoch ?? 1) };
}
