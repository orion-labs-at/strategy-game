import { Color, DoubleSide, Group, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, SphereGeometry, Vector3, type Material } from 'three';
import { WARENLISTE, type GebaeudeAnsicht, type TraegerAnsicht, type Ware } from '../schnittstelle';
import { fertigerStil } from './bauten';
import { bein, protestschild, rumpf, warenmodell } from './gebaeudemodelle';
import { streu, type Relief } from './relief';

const HOCH = new Vector3(0, 1, 0), QUER = new Vector3(1, 0, 0);
const MAENTEL = ['#ffffff', '#d9c9a8', '#a8bccb', '#c9a28c', '#b6c79c'];
const ZIVIL = ['#8f5c3a', '#6f7a52', '#9c4538', '#b59a62'];

/** Reihe gleicher Figuren, die wächst, wenn mehr gebraucht werden */
export class Schwarm {
  netz: InstancedMesh;
  private n = 0;
  constructor(private readonly gruppe: Group, private readonly form: InstancedMesh['geometry'], private readonly stoff: Material, private platz = 32, private readonly schatten = true) { this.netz = this.neu(); }
  private neu(): InstancedMesh {
    const m = new InstancedMesh(this.form, this.stoff, this.platz);
    m.frustumCulled = false;
    m.castShadow = this.schatten;
    m.count = 0;
    this.gruppe.add(m);
    return m;
  }
  beginne(): void { this.n = 0; }
  setze(m: Matrix4, farbe?: Color): void {
    if (this.n >= this.platz) {
      const alt = this.netz;
      this.platz *= 2;
      this.netz = this.neu();
      for (let i = 0; i < this.n; i++) { const a = new Matrix4(); alt.getMatrixAt(i, a); this.netz.setMatrixAt(i, a); if (alt.instanceColor) { const c = new Color(); alt.getColorAt(i, c); this.netz.setColorAt(i, c); } }
      this.gruppe.remove(alt);
      alt.dispose();
    }
    this.netz.setMatrixAt(this.n, m);
    if (farbe) this.netz.setColorAt(this.n, farbe);
    this.n++;
  }
  beende(): void {
    this.netz.count = this.n;
    this.netz.instanceMatrix.needsUpdate = true;
    if (this.netz.instanceColor) this.netz.instanceColor.needsUpdate = true;
  }
}

export interface Demo { x: number; y: number; zahl: number; /** Richtung, aus der die Menge auf den Eingang blickt */ winkel: number }
interface Schlot { nr: number; x: number; y: number; z: number; /** Fabriken und Loks qualmen, Öfen daheim rauchen dünn. */ stark: boolean }
interface Wolke { x: number; y: number; z: number; alter: number; dauer: number; drall: number; mass: number; art: 'rauch' | 'staub' }
const HOECHSTENS_WOLKEN = 700;
/** Papierschnipsel, wenn eine Innenstadt fertig ist */
const SCHNIPSEL = ['#c8432f', '#e9b93a', '#f6f0df', '#6f9a4c', '#4f8db0'], JE_FEST = 90;
interface Schnipsel { x: number; y: number; z: number; alter: number; dauer: number; drall: number; hoch: number; weit: number; farbe: string }

/** Alles, was sich bewegt: Träger mit ihrer Last, Rauch aus den Schloten und Staub auf Baustellen */
export class Leben {
  readonly gruppe = new Group();
  private readonly koerper: Schwarm;
  private readonly beine: Schwarm;
  private readonly lasten: Record<Ware, Schwarm>;
  private readonly leute: Schwarm[];
  private readonly schilder: Schwarm;
  private readonly rauch: Schwarm;
  private readonly staub: Schwarm;
  private readonly papier: Schwarm;
  private wolken: Wolke[] = [];
  private schnipsel: Schnipsel[] = [];
  private bestand: Map<number, { typ: string; bau: boolean; stil: string | null; x: number; y: number }> | null = null;
  private readonly naechste = new Map<number, number>();
  private readonly gang = new Map<number, { x: number; y: number; weg: number; blick: number }>();

  constructor(private readonly relief: Relief, farbe: string) {
    const stoff = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
    this.koerper = new Schwarm(this.gruppe, rumpf(farbe).geometrie(), stoff);
    this.beine = new Schwarm(this.gruppe, bein().geometrie(), stoff, 64);
    this.lasten = Object.fromEntries(WARENLISTE.map(w => [w, new Schwarm(this.gruppe, warenmodell(w).geometrie(), stoff)])) as Record<Ware, Schwarm>;
    this.leute = ZIVIL.map(f => new Schwarm(this.gruppe, rumpf(f).geometrie(), stoff));
    this.schilder = new Schwarm(this.gruppe, protestschild().geometrie(), stoff);
    const kugel = new SphereGeometry(0.09, 8, 6), dunst = (farbe: string, dicht: number) => new Schwarm(this.gruppe, kugel, new MeshBasicMaterial({ color: farbe, transparent: true, opacity: dicht, depthWrite: false }), 256, false);
    this.rauch = dunst('#d9d8d2', 0.34);
    this.staub = dunst('#cdb58c', 0.42);
    this.papier = new Schwarm(this.gruppe, new PlaneGeometry(0.055, 0.08), new MeshBasicMaterial({ side: DoubleSide }), JE_FEST, false);
  }

  /** Höhe, in der die Füße eines Trägers stehen */
  hoehe(x: number, y: number): number { return this.relief.gehhoehe(x, y); }

  zeichne(traeger: readonly TraegerAnsicht[], schlote: readonly Schlot[], sekunden: number, winter: number, demo: Demo, uhr: number, nacht: number, anteil: number): void {
    const alle = [this.koerper, this.beine, this.schilder, ...this.leute, ...Object.values(this.lasten)];
    for (const s of alle) s.beginne();
    const m = new Matrix4(), q = new Quaternion(), q2 = new Quaternion(), ort = new Vector3(), eins = new Vector3(1, 1, 1), gross = new Vector3().setScalar(1.18), ton = new Color(), da = new Set<number>();
    for (const t of traeger) {
      da.add(t.nr);
      let g = this.gang.get(t.nr);
      if (!g) this.gang.set(t.nr, g = { x: t.x, y: t.y, weg: 0, blick: Math.atan2(t.dx, t.dy) });
      const strecke = Math.hypot(t.x - g.x, t.y - g.y);
      g.weg += strecke; g.x = t.x; g.y = t.y;
      if (t.dx || t.dy) { let d = Math.atan2(t.dx, t.dy) - g.blick; d = Math.atan2(Math.sin(d), Math.cos(d)); g.blick += d * Math.min(1, sekunden * 9 + strecke * 3); }
      // Jeder hält sich rechts, damit sich zwei auf dem Weg nicht durchdringen.
      const rechts = 0.09 + streu(t.nr, 0, 3) * 0.04, x = t.x - Math.cos(g.blick) * rechts, y = t.y + Math.sin(g.blick) * rechts;
      const schwung = Math.sin(g.weg * 15), hub = Math.abs(Math.cos(g.weg * 15)) * 0.014;
      q.setFromAxisAngle(HOCH, g.blick);
      ort.set(x, this.relief.gehhoehe(x, y) + 0.01 + hub, y);
      m.compose(ort, q, gross);
      this.koerper.setze(m, ton.set(MAENTEL[t.nr % MAENTEL.length]));
      for (const s of [-1, 1]) {
        const huefte = new Vector3(s * 0.026, 0.13, 0).multiply(gross).applyQuaternion(q).add(ort);
        m.compose(huefte, q2.setFromAxisAngle(QUER, schwung * s * 0.6).premultiply(q), gross);
        this.beine.setze(m);
      }
      if (t.last.length) {
        const hoch = new Vector3(0, 0.235, -0.09).multiply(gross).applyQuaternion(q).add(ort);
        m.compose(hoch, q, eins);
        this.lasten[t.last[0].ware].setze(m);
      }
    }
    this.demonstriere(demo, uhr);
    for (const nr of this.gang.keys()) if (!da.has(nr)) this.gang.delete(nr);
    for (const s of alle) s.beende();
    (this.rauch.netz.material as MeshBasicMaterial).color.setStyle('#d9d8d2').multiplyScalar(1 - nacht * 0.72);
    (this.staub.netz.material as MeshBasicMaterial).color.setStyle('#cdb58c').multiplyScalar(1 - nacht * 0.7);
    (this.papier.netz.material as MeshBasicMaterial).color.setScalar(1 - nacht * 0.55);
    this.rauche(schlote, sekunden, winter, anteil);
  }

  /** Staub, wo Trümmer verschwinden oder ein Haus fertig wird. Bekommt eine Innenstadt ihr Gesicht, staubt es in der ganzen Stadt, und am Markt fliegen Schnipsel. */
  beobachte(gebaeude: readonly GebaeudeAnsicht[], ruhig: boolean): void {
    const jetzt = new Map(gebaeude.map(g => [g.nr, { typ: g.typ as string, bau: !!g.bau, stil: fertigerStil(g), x: g.x, y: g.y }])), vorher = this.bestand;
    this.bestand = jetzt;
    if (!vorher) return;
    const wirble = (x: number, y: number, zahl: number) => { for (let i = 0; i < zahl; i++) { const w = i / zahl * 6.28, r = 0.25 + Math.random() * 0.25; this.wolken.push({ x: x + Math.cos(w) * r, y: this.relief.hoehe(x, y) + 0.05, z: y + Math.sin(w) * r, alter: -Math.random() * 0.3, dauer: 1.6 + Math.random(), drall: w, mass: 1.7, art: 'staub' }); } };
    for (const [nr, a] of vorher) { const b = jetzt.get(nr); if (!b) wirble(a.x, a.y, a.typ === 'ruine' ? 22 : 14); else if (a.bau && !b.bau) wirble(a.x, a.y, 12); else if (!a.stil && b.stil && !b.bau) { const markt = a.typ === 'sitz' || a.typ === 'stadtkern'; wirble(a.x, a.y, markt ? 26 : 12); if (markt && !ruhig) this.feiere(a.x, a.y); } }
  }

  /** Schnipsel über dem Marktplatz. `warte` lässt der Kamera Zeit hinzufahren. */
  feiere(x: number, y: number, warte = 0): void {
    const boden = this.relief.hoehe(x, y);
    for (let i = 0; i < JE_FEST; i++) this.schnipsel.push({ x, y: boden, z: y, alter: -warte - Math.random() * 0.7, dauer: 3 + Math.random() * 1.6, drall: Math.random() * 6.28, hoch: 1.1 + Math.random() * 0.8, weit: 0.25 + Math.random() * 0.75, farbe: SCHNIPSEL[i % SCHNIPSEL.length] });
  }

  /** Erst hoch, dann taumelnd herunter. In echter Zeit, damit es auch bei vierfachem Tempo und in der Pause zu sehen ist. */
  streue(sekunden: number): void {
    this.papier.beginne();
    if (this.schnipsel.length) {
      const m = new Matrix4(), q = new Quaternion(), ort = new Vector3(), achse = new Vector3(), ton = new Color(), g = new Vector3();
      this.schnipsel = this.schnipsel.filter(s => (s.alter += sekunden) < s.dauer);
      for (const s of this.schnipsel) {
        if (s.alter < 0) continue;
        const auf = Math.min(1, s.alter / 0.55), ab = Math.max(0, s.alter - 0.55) / (s.dauer - 0.55), weit = s.weit * (0.55 * (1 - (1 - auf) ** 2) + 0.45 * ab);
        ort.set(s.x + Math.cos(s.drall) * weit + Math.sin(s.alter * 3 + s.drall) * 0.05 * ab, s.y + 0.25 + s.hoch * (1 - (1 - auf) ** 2) - (s.hoch + 0.2) * ab, s.z + Math.sin(s.drall) * weit);
        q.setFromAxisAngle(achse.set(Math.cos(s.drall), 0.4, Math.sin(s.drall)).normalize(), s.alter * 5 + s.drall);
        this.papier.setze(m.compose(ort, q, g.setScalar(Math.min(1, (1 - ab) * 6))), ton.set(s.farbe));
      }
    }
    this.papier.beende();
  }

  /** Eine Menge vor dem Regierungssitz, Blick zum Gebäude. Jeder Dritte trägt ein Schild. */
  private demonstriere({ x, y, zahl, winkel }: Demo, uhr: number): void {
    const m = new Matrix4(), q = new Quaternion(), ort = new Vector3(), gross = new Vector3().setScalar(1.12), ton = new Color();
    for (let i = 0; i < zahl; i++) {
      const w = winkel + (i / Math.max(6, zahl) - 0.5) * 2.6 + (streu(i, 2) - 0.5) * 0.3, r = 0.72 + streu(i, 5) * 0.5;
      const px = x + Math.sin(w) * r, py = y + Math.cos(w) * r, hopp = Math.max(0, Math.sin(uhr * 5 + i * 1.9)) * 0.035;
      q.setFromAxisAngle(HOCH, w + Math.PI);
      ort.set(px, this.relief.gehhoehe(px, py) + 0.01 + hopp, py);
      this.leute[i % this.leute.length].setze(m.compose(ort, q, gross), ton.set(MAENTEL[(i + 1) % MAENTEL.length]));
      for (const s of [-1, 1]) this.beine.setze(m.compose(new Vector3(s * 0.026, 0.13, 0).multiply(gross).applyQuaternion(q).add(ort), q, gross));
      if (i % 3 === 0) this.schilder.setze(m.compose(new Vector3(0.07, 0.2, 0.03).applyQuaternion(q).add(ort), q, gross));
    }
  }

  /** `anteil` lässt nur die Öfen daheim seltener rauchen. An den Fabriken sieht man, ob sie arbeiten, dort bleibt jede Wolke. */
  private rauche(schlote: readonly Schlot[], sekunden: number, winter: number, anteil: number): void {
    for (const s of schlote) {
      const rest = (this.naechste.get(s.nr) ?? streu(s.nr, 1) * (s.stark ? 0.5 : 1.6)) - sekunden;
      if (rest > 0) { this.naechste.set(s.nr, rest); continue; }
      this.naechste.set(s.nr, (s.stark ? 0.32 : (1.15 - winter * 0.5) / anteil) + Math.random() * 0.2);
      if (this.wolken.length < HOECHSTENS_WOLKEN) this.wolken.push({ x: s.x, y: s.y, z: s.z, alter: 0, dauer: (s.stark ? 3 : 2) + Math.random() * 1.4 + winter, drall: Math.random() * 6, mass: s.stark ? 1 : 0.55, art: 'rauch' });
    }
    const m = new Matrix4(), q = new Quaternion(), ort = new Vector3(), g = new Vector3();
    this.rauch.beginne(); this.staub.beginne();
    this.wolken = this.wolken.filter(w => (w.alter += sekunden) < w.dauer);
    for (const w of this.wolken) {
      if (w.alter < 0) continue;
      const t = w.alter / w.dauer, gr = Math.sin(Math.min(1, t * 5) * Math.PI / 2) * (0.45 + t * 1.7) * Math.min(1, (1 - t) * 3) * w.mass;
      if (w.art === 'staub') { ort.set(w.x + Math.cos(w.drall) * t * 0.5, w.y + t * 0.3, w.z + Math.sin(w.drall) * t * 0.5); this.staub.setze(m.compose(ort, q, g.setScalar(gr))); continue; }
      ort.set(w.x + t * t * 0.9 + Math.sin(w.drall + t * 4) * 0.04, w.y + t * 1.15, w.z - t * t * 0.5);
      this.rauch.setze(m.compose(ort, q, g.setScalar(gr)));
    }
    this.rauch.beende(); this.staub.beende();
  }
}
