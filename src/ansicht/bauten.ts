import { DoubleSide, Group, Mesh, MeshStandardMaterial, Plane, Vector3, type BufferGeometry, type Object3D } from 'three';
import { GELAENDE, type GebaeudeAnsicht, type GebaeudeTyp, type Karte } from '../schnittstelle';
import { bauwerk, brueckenmodell, geruest, type Bauwerk } from './gebaeudemodelle';
import type { Relief } from './relief';

interface Form extends Omit<Bauwerk, 'modell' | 'teile'> { netz: BufferGeometry; hoehe: number; teile: { netz: BufferGeometry; art: Bauwerk['teile'][number]['art']; ort: [number, number, number] }[] }
interface Haus {
  typ: GebaeudeTyp;
  gruppe: Group;
  koerper: Mesh;
  teile: Object3D[];
  bau: { geruest: Mesh; schnitt: Plane; stoff: MeshStandardMaterial } | null;
  /** Laufzeit der beweglichen Teile, zählt nur bei Betrieb */
  lauf: number;
  winkel: number;
}

/** Hält für jedes Gebäude der Partie ein 3D-Modell bereit. */
export class Bauten {
  readonly gruppe = new Group();
  readonly stoff = new MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.02 });
  private readonly schein = new MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false, roughness: 1 });
  private readonly formen = new Map<GebaeudeTyp, Form>();
  private readonly haeuser = new Map<number, Haus>();
  private readonly bruecken = new Group();
  private readonly brueckennetz = brueckenmodell().geometrie();
  private readonly vorschau = new Mesh(undefined, this.schein);
  private kartenstand = -1;

  constructor(private readonly relief: Relief, private readonly farbe: string) {
    this.vorschau.visible = false;
    this.gruppe.add(this.bruecken, this.vorschau);
  }

  form(typ: GebaeudeTyp): Form {
    let f = this.formen.get(typ);
    if (!f) {
      const b = bauwerk(typ, this.farbe);
      this.formen.set(typ, f = { netz: b.modell.geometrie(), hoehe: b.modell.hoehe, rauch: b.rauch, teile: b.teile.map(t => ({ netz: t.modell.geometrie(), art: t.art, ort: t.ort })) });
    }
    return f;
  }

  /** Höhe über dem Boden, bei der Schilder über dem Haus stehen */
  hoehe(typ: GebaeudeTyp): number { return this.form(typ).hoehe; }

  /** Drehung, bei der die Tür zum Weg zeigt */
  private winkel(pfad: readonly number[], breite: number): number {
    if (pfad.length < 2) return Math.PI / 4;
    return Math.atan2((pfad[1] % breite) - (pfad[0] % breite), Math.floor(pfad[1] / breite) - Math.floor(pfad[0] / breite));
  }

  private stelleHaus(g: GebaeudeAnsicht, breite: number): Haus {
    const form = this.form(g.typ), gruppe = new Group(), koerper = new Mesh(form.netz, this.stoff);
    koerper.castShadow = koerper.receiveShadow = true;
    gruppe.position.set(g.x, this.relief.hoehe(g.x, g.y) - 0.01, g.y);
    gruppe.rotation.y = this.winkel(g.pfad, breite);
    gruppe.add(koerper);
    let bau: Haus['bau'] = null;
    if (g.bau) {
      const schnitt = new Plane(new Vector3(0, -1, 0), 0), stoff = this.stoff.clone();
      stoff.clippingPlanes = [schnitt];
      stoff.clipShadows = true;
      stoff.side = DoubleSide;
      koerper.material = stoff;
      const geruestNetz = new Mesh(geruest(form.hoehe).geometrie(), this.stoff);
      geruestNetz.castShadow = geruestNetz.receiveShadow = true;
      gruppe.add(geruestNetz);
      bau = { geruest: geruestNetz, schnitt, stoff };
    }
    const teile = bau ? [] : form.teile.map(t => {
      const m = new Mesh(t.netz, this.stoff);
      m.position.set(...t.ort);
      m.castShadow = true;
      gruppe.add(m);
      return m;
    });
    this.gruppe.add(gruppe);
    return { typ: g.typ, gruppe, koerper, teile, bau, lauf: g.nr * 1.7, winkel: gruppe.rotation.y };
  }

  private raeumeAb(nr: number, h: Haus): void {
    this.gruppe.remove(h.gruppe);
    if (h.bau) { h.bau.stoff.dispose(); h.bau.geruest.geometry.dispose(); }
    this.haeuser.delete(nr);
  }

  gleicheAb(gebaeude: readonly GebaeudeAnsicht[], karte: Karte, sekunden: number, uhr: number): void {
    const da = new Set<number>();
    for (const g of gebaeude) {
      da.add(g.nr);
      let h = this.haeuser.get(g.nr);
      if (h && (h.typ !== g.typ || !!h.bau !== !!g.bau)) { this.raeumeAb(g.nr, h); h = undefined; }
      if (!h) this.haeuser.set(g.nr, h = this.stelleHaus(g, karte.breite));
      if (h.bau) {
        const fuss = h.gruppe.position.y;
        h.bau.schnitt.constant = fuss + 0.02 + g.bau!.fortschritt * this.hoehe(g.typ);
      }
      if (g.arbeit !== null || g.typ === 'flusskraftwerk') h.lauf += sekunden;
      this.bewege(h, uhr);
    }
    for (const [nr, h] of this.haeuser) if (!da.has(nr)) this.raeumeAb(nr, h);
    if (karte.stand !== this.kartenstand) {
      this.kartenstand = karte.stand;
      for (const g of gebaeude) this.haeuser.get(g.nr)!.gruppe.rotation.y = this.winkel(g.pfad, karte.breite);
      this.baueBruecken(karte);
    }
  }

  private bewege(h: Haus, uhr: number): void {
    this.form(h.typ).teile.forEach((t, i) => {
      const m = h.teile[i];
      if (!m) return;
      if (t.art === 'pumpe') m.rotation.x = Math.sin(h.lauf * 2.2) * 0.32;
      else if (t.art === 'rad') m.rotation.x = Math.sin(h.lauf * 0.5) * 9;
      else if (t.art === 'wasserrad') m.rotation.x = h.lauf * 0.9;
      else if (t.art === 'saege') m.rotation.z = -h.lauf * 9;
      else { m.rotation.y = Math.sin(uhr * 1.7 + h.lauf) * 0.28 + 0.5 - h.gruppe.rotation.y; m.scale.y = 1 + Math.sin(uhr * 3.1 + h.lauf) * 0.05; }
    });
  }

  private baueBruecken(karte: Karte): void {
    const n = karte.breite, geht = (f: number) => karte.weg[f] || karte.bebaut[f];
    this.bruecken.clear();
    karte.weg.forEach((w, f) => {
      if (!w || karte.gelaende[f] !== GELAENDE.fluss) return;
      const m = new Mesh(this.brueckennetz, this.stoff);
      m.position.set(f % n, 0, Math.floor(f / n));
      if (geht(f - 1) || geht(f + 1)) m.rotation.y = geht(f - n) || geht(f + n) ? Math.PI / 4 : Math.PI / 2;
      m.castShadow = m.receiveShadow = true;
      this.bruecken.add(m);
    });
  }

  /** Durchscheinendes Modell unter der Maus */
  zeigeVorschau(typ: GebaeudeTyp | null, x: number, y: number, pfad: readonly number[] | null, geht: boolean, breite: number): void {
    this.vorschau.visible = !!typ;
    if (!typ) return;
    this.vorschau.geometry = this.form(typ).netz;
    this.vorschau.position.set(x, Math.max(0, this.relief.hoehe(x, y)) + 0.01, y);
    this.vorschau.rotation.y = pfad ? this.winkel(pfad, breite) : Math.PI / 4;
    this.schein.color.set(geht ? '#e9ffd9' : '#ff8d78');
  }

  /** Stellen, an denen gerade Rauch aufsteigt */
  schlote(gebaeude: readonly GebaeudeAnsicht[]): { nr: number; x: number; y: number; z: number }[] {
    const orte: { nr: number; x: number; y: number; z: number }[] = [];
    for (const g of gebaeude) {
      const h = this.haeuser.get(g.nr);
      if (!h || g.bau || (g.arbeit === null && g.typ !== 'wohnhaus')) continue;
      this.form(g.typ).rauch.forEach(([x, y, z], i) => {
        const s = Math.sin(h.gruppe.rotation.y), c = Math.cos(h.gruppe.rotation.y);
        orte.push({ nr: g.nr * 4 + i, x: h.gruppe.position.x + x * c + z * s, y: h.gruppe.position.y + y, z: h.gruppe.position.z - x * s + z * c });
      });
    }
    return orte;
  }
}
