import { BufferAttribute, BufferGeometry, Color } from 'three';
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
/** Freier Platz am Ende jeder Form, damit eine Ruine nicht die ganze Form neu braucht: Ein Haus in Trümmern hat mehr Flächen als ein heiles. */
const LUFT = 18000;
const f = new Color();

/**
 * Die ganze Stadt in wenigen großen Formen statt in hunderten Zeichenaufrufen. Jedes Teil hat darin seinen Platz.
 * Wechselt ein Haus die Stufe, wird nur sein Platz neu geschrieben. Braucht es mehr, zieht es ans Ende um. Für den Schatten gibt es eine zweite, viel einfachere Form.
 */
export class Stadtnetz {
  readonly formen: BufferGeometry[] = []; readonly schatten = new BufferGeometry();
  /** So viele Punkte jeder Form sind vergeben */
  private readonly voll: number[] = []; private readonly plaetze: Platz[] = []; private readonly vorlagen = new Map<string, Vorlage>();

  constructor(private readonly g: Grundriss, stuecke: readonly Stueck[], stufen: readonly Stufe[], kacheln: readonly [number, number] = [3, 2]) {
    const [kx, ky] = kacheln; let schatten = 0;
    for (const stueck of stuecke) {
      const netz = Math.min(kx - 1, Math.max(0, Math.floor(stueck.u / g.stadt.breite * kx))) + kx * Math.min(ky - 1, Math.max(0, Math.floor(stueck.v / g.stadt.hoehe * ky)));
      const schattenPlatz = stueck.schatten ? Math.max(...([0, 1, 2] as const).map(v => this.vorlage(stueck, eigene(stueck, v), true).pos.length / 3)) : 0;
      this.plaetze.push({ stueck, ab: 0, platz: 0, schattenAb: schatten, schattenPlatz, netz, stufe: stufen[stueck.haus] ?? 0 }); schatten += schattenPlatz;
    }
    this.schatten.setAttribute('position', new BufferAttribute(new Float32Array(schatten * 3), 3));
    for (let i = 0; i < kx * ky; i++) { this.formen.push(new BufferGeometry()); this.voll.push(0); this.ordne(i); }
    for (const p of this.plaetze) this.schreibeSchatten(p);
    this.schatten.computeBoundingSphere();
  }

  /** Legt eine Form neu an, jedes Teil mit genau dem Platz, den es gerade braucht. */
  private ordne(netz: number): void {
    const geo = this.formen[netz], drin = this.plaetze.filter(p => p.netz === netz); let n = 0;
    for (const p of drin) { p.ab = n; p.platz = this.vorlage(p.stueck, eigene(p.stueck, p.stufe), false).pos.length / 3; n += p.platz; }
    geo.dispose(); this.voll[netz] = n; const alle = n + LUFT, pos = new Float32Array(alle * 3);
    geo.setAttribute('position', new BufferAttribute(pos, 3)); geo.setAttribute('normal', new BufferAttribute(new Int8Array(alle * 4), 4, true)); geo.setAttribute('anstrich', new BufferAttribute(new Uint8Array(alle * 4), 4, true));
    for (const p of drin) this.schreibe(p);
    for (let i = n; i < alle; i++) pos.copyWithin(i * 3, 0, 3);
    geo.setDrawRange(0, n); geo.computeBoundingSphere(); geo.boundingSphere!.radius += 0.5;
  }

  /** Setzt alle Teile dieses Hauses auf eine Stufe. */
  setze(haus: number, stufe: Stufe): void {
    for (const p of this.plaetze) if (p.stueck.haus === haus && p.stufe !== stufe) {
      p.stufe = stufe; const geo = this.formen[p.netz], n = this.vorlage(p.stueck, eigene(p.stueck, stufe), false).pos.length / 3; this.schreibeSchatten(p);
      if (p.schattenPlatz) { const a = this.schatten.attributes.position as BufferAttribute; a.addUpdateRange(p.schattenAb * 3, p.schattenPlatz * 3); a.needsUpdate = true; }
      if (n > p.platz) {
        if (this.voll[p.netz] + n > geo.attributes.position.count) { this.ordne(p.netz); continue; }
        const pos = geo.attributes.position as BufferAttribute; (pos.array as Float32Array).fill(0, p.ab * 3, (p.ab + p.platz) * 3); pos.addUpdateRange(p.ab * 3, p.platz * 3);
        p.ab = this.voll[p.netz]; p.platz = n; geo.setDrawRange(0, this.voll[p.netz] += n);
      }
      this.schreibe(p);
      for (const [name, k] of [['position', 3], ['normal', 4], ['anstrich', 4]] as const) { const a = geo.attributes[name] as BufferAttribute; a.addUpdateRange(p.ab * k, p.platz * k); a.needsUpdate = true; }
    }
  }
  /** Nach dem Zeichnen: Was hochgeladen ist, muss nicht noch einmal hinauf. */
  erledigt(): void { for (const geo of [...this.formen, this.schatten]) for (const a of Object.values(geo.attributes) as BufferAttribute[]) if (a.updateRanges.length) a.clearUpdateRanges(); }

  private vorlage(s: Stueck, stufe: Stufe, schatten: boolean): Vorlage {
    const name = `${s.form}/${stufe}/${schatten}`; let v = this.vorlagen.get(name);
    if (!v) { const geo = (schatten ? s.schatten! : s.modell)(stufe).geometrie(); v = { pos: geo.attributes.position.array as Float32Array, col: geo.attributes.color.array as Float32Array, licht: geo.attributes.licht.array as Float32Array }; this.vorlagen.set(name, v); }
    return v;
  }
  private schreibeSchatten(p: Platz): void { if (p.schattenPlatz) this.lege(this.vorlage(p.stueck, eigene(p.stueck, p.stufe), true), abbildung(this.g, p.stueck), this.schatten.attributes.position.array as Float32Array, p.schattenAb, p.schattenPlatz); }
  private schreibe(p: Platz): void {
    const s = p.stueck, v = this.vorlage(s, eigene(s, p.stufe), false), geo = this.formen[p.netz];
    this.lege(v, abbildung(this.g, s), geo.attributes.position.array as Float32Array, p.ab, p.platz, geo.attributes.normal.array as Int8Array);
    const c = geo.attributes.anstrich.array as Uint8Array, putz = f.set(s.putz ?? '#ffffff').toArray() as number[], dach = f.set(s.dach ?? '#ffffff').toArray() as number[], n = v.pos.length / 3, russ = !!s.russig && p.stufe > 0;
    for (let i = 0; i < n; i++) {
      const l = v.licht[i], m = l === PUTZ ? putz : l === DACH ? dach : null, r = russ ? 0.2 + 0.55 * streu(Math.floor(i / 6), 3, 8) : 1, o = (p.ab + i) * 4;
      for (let k = 0; k < 3; k++) c[o + k] = Math.round(255 * Math.sqrt(Math.min(1, v.col[i * 3 + k] * (m ? m[k] : 1) * r)));
      c[o + 3] = Math.round(255 * l / 4);
    }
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

/** Stufe des Teils, wenn sein Haus auf dieser Stufe steht */
function eigene(s: Stueck, haus: Stufe): Stufe { return s.haus < 0 || s.russig ? 0 : s.faellt ? s.faellt(haus) : haus; }
interface Abbildung { x: number; z: number; a: number; b: number; c: number; d: number; hoch: number }
/** Dreht, vergrößert und verbiegt ein Teil so, wie sich die Stadt an diesem Ort verbiegt. In sich bleibt es gerade, sonst versänken Fenster in der Wand. */
export function abbildung(g: Grundriss, s: Pick<Stueck, 'u' | 'v' | 'dreh' | 'gross' | 'hoch' | 'bezug'>): Abbildung {
  const [bu, bv] = s.bezug ?? [s.u, s.v], U = bu * FELD, V = bv * FELD, h = FELD, [x0, z0] = g.biege(U, V), [x1, z1] = g.biege(U + h, V), [x2, z2] = g.biege(U - h, V), [x3, z3] = g.biege(U, V + h), [x4, z4] = g.biege(U, V - h);
  const xu = (x1 - x2) / (2 * h), zu = (z1 - z2) / (2 * h), xv = (x3 - x4) / (2 * h), zv = (z3 - z4) / (2 * h), k = s.gross ?? 1, c = Math.cos(s.dreh) * k, n = Math.sin(s.dreh) * k, du = (s.u - bu) * FELD, dv = (s.v - bv) * FELD;
  return { x: x0 + xu * du + xv * dv, z: z0 + zu * du + zv * dv, a: xu * c - xv * n, b: zu * c - zv * n, c: xu * n + xv * c, d: zu * n + zv * c, hoch: k * (s.hoch ?? 1) };
}
