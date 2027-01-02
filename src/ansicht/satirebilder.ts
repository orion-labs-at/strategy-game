import { BufferAttribute, BufferGeometry, Box3, Mesh, Vector3, type Group, type Material, type Ray } from 'three';
import type { Kuriosum } from '../schnittstelle';
import type { Hang } from './kuriosmodelle';
import { dienstwagen, KREISBAHN, SATIREMODELLE, SCHEIN } from './satiremodelle';

type Satirename = keyof typeof SATIREMODELLE;
/** Was im gemeinsamen Netz steckt */
interface Teil { feld: number; fuss: number; name: Satirename; form: BufferGeometry; kasten: Box3; h: Hang }
interface Ort { name: Kuriosum; feld: number }

const MERKMALE = [['position', 3], ['normal', 3], ['color', 3], ['licht', 1]] as const;
/** Sekunden für eine Runde des Ministers. Eilig hat er es nicht mehr. */
const RUNDENZEIT = 11;
const A = new Vector3(), B = new Vector3(), C = new Vector3(), TREFFER = new Vector3();
export const istSatire = (name: Kuriosum): name is Satirename => name in SATIREMODELLE;

/**
 * Spuren der Vereine und Fundstücke. Es sind lauter Einzelstücke, deshalb teilen sie sich ein Netz und kosten zusammen einen Zeichenaufruf und einen für den Schatten.
 * Ein Stück wird gebaut, sobald es zum ersten Mal gebraucht wird. Das Netz entsteht nur neu, wenn etwas dazukommt, verschwindet oder einem Bauplatz weicht.
 */
export class Satirebilder {
  private netz: Mesh | null = null;
  private wagen: Mesh | null = null;
  private teile: Teil[] = [];
  private sichtbar: Teil[] = [];
  private stand = '';

  constructor(private readonly gruppe: Group, private readonly stoff: Material, private readonly breite: number, private readonly boden: (x: number, y: number) => number) {}

  stelleAuf(orte: readonly Ort[]): void {
    const soll = orte.filter(o => istSatire(o.name));
    this.teile = this.teile.filter(t => soll.some(o => o.name === t.name && o.feld === t.feld) || (t.form.dispose(), false));
    for (const { name, feld } of soll) if (istSatire(name) && !this.teile.some(t => t.name === name)) this.teile.push(this.baue(name, feld));
  }

  /** `weicht` sagt, wo gerade gebaut werden kann oder sonst etwas Vorrang hat */
  zeichne(weicht: (feld: number) => boolean, uhr: number): void {
    const da = this.teile.filter(t => !weicht(t.feld)), stand = da.map(t => t.name + t.feld).join() || '-';
    if (stand !== this.stand) { this.stand = stand; this.sichtbar = da; this.fuege(); }
    this.fahre(uhr);
  }

  /** Feld des Stücks, das der Sehstrahl vor `weit` trifft, und wie weit es weg ist */
  unter(strahl: Ray, weit: number): { feld: number; weit: number } | null {
    let nah: { feld: number; weit: number } | null = null;
    for (const { kasten, form, feld } of this.sichtbar) {
      if (!strahl.intersectsBox(kasten)) continue;
      const p = form.getAttribute('position');
      for (let i = 0; i < p.count; i += 3) {
        if (!strahl.intersectTriangle(A.fromBufferAttribute(p, i), B.fromBufferAttribute(p, i + 1), C.fromBufferAttribute(p, i + 2), true, TREFFER)) continue;
        const d = TREFFER.distanceTo(strahl.origin);
        if (d < (nah?.weit ?? weit)) nah = { feld, weit: d };
      }
    }
    return nah;
  }

  /** Fenster, die nachts auf den Boden scheinen */
  lichter(): { x: number; y: number; z: number; staerke: number }[] {
    return this.sichtbar.flatMap(({ name, feld, fuss }) => { const staerke = SCHEIN[name]; return staerke ? [{ x: feld % this.breite, y: fuss, z: Math.floor(feld / this.breite), staerke }] : []; });
  }

  gibFrei(): void {
    for (const t of this.teile) t.form.dispose();
    this.teile = []; this.sichtbar = []; this.stand = ''; this.fuege();
    if (this.wagen) { this.gruppe.remove(this.wagen); this.wagen.geometry.dispose(); this.wagen = null; }
  }

  /** Baut ein Stück an seinem Platz auf der Karte, damit es sich ohne Umrechnen ins Netz legen lässt. */
  private baue(name: Satirename, feld: number): Teil {
    const x = feld % this.breite, y = Math.floor(feld / this.breite), fuss = this.boden(x, y), h: Hang = (dx, dz) => this.boden(x + dx, y + dz) - fuss, form = SATIREMODELLE[name](h).geometrie().translate(x, fuss, y);
    form.computeBoundingBox();
    return { feld, fuss, name, form, kasten: form.boundingBox!, h };
  }

  private fuege(): void {
    if (this.netz) { this.gruppe.remove(this.netz); this.netz.geometry.dispose(); this.netz = null; }
    if (!this.sichtbar.length) return;
    const form = new BufferGeometry();
    for (const [name, breit] of MERKMALE) {
      const felder = this.sichtbar.map(t => t.form.getAttribute(name).array as Float32Array), alles = new Float32Array(felder.reduce((n, f) => n + f.length, 0));
      felder.reduce((an, f) => (alles.set(f, an), an + f.length), 0);
      form.setAttribute(name, new BufferAttribute(alles, breit));
    }
    form.computeBoundingSphere();
    this.netz = new Mesh(form, this.stoff);
    this.netz.castShadow = this.netz.receiveShadow = true;
    this.gruppe.add(this.netz);
  }

  /** Der Verkehrsminister fährt im Kreis, rechtsherum gesehen aus seiner Sicht, also gegen den Uhrzeiger. Steht die Uhr, steht er auch. */
  private fahre(uhr: number): void {
    const kreis = this.sichtbar.find(t => t.name === 'kreisverkehr');
    if (!kreis) { if (this.wagen) this.wagen.visible = false; return; }
    if (!this.wagen) { this.wagen = new Mesh(dienstwagen().geometrie(), this.stoff); this.wagen.castShadow = this.wagen.receiveShadow = true; this.gruppe.add(this.wagen); }
    const w = uhr / RUNDENZEIT * Math.PI * 2, dx = Math.sin(w) * KREISBAHN, dz = Math.cos(w) * KREISBAHN, x = kreis.feld % this.breite, y = Math.floor(kreis.feld / this.breite);
    this.wagen.visible = true;
    this.wagen.position.set(x + dx, kreis.fuss + kreis.h(dx, dz) + 0.024, y + dz);
    this.wagen.rotation.y = w + Math.PI / 2;
  }
}
