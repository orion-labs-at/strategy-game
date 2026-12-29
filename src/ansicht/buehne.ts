import {
  ACESFilmicToneMapping, Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene,
  SRGBColorSpace, Vector2, WebGLRenderer,
} from 'three';
import type { Bauprobe, GebaeudeTyp, Karte, Uebersicht } from '../schnittstelle';
import { Bauten } from './bauten';
import { Boden, type Marke } from './boden';
import { Kamera } from './kamera';
import { Leben } from './leben';
import { Natur } from './natur';
import { Relief } from './relief';
import { Schilder } from './schilder';

export interface Auftrag {
  karte: Karte;
  lage: Uebersicht;
  /** Echte Sekunden seit dem letzten Bild und Spielsekunden, die dabei vergangen sind */
  sekunden: number;
  spielsekunden: number;
  /** Uhr für Wasser, Wind und Fahnen. Steht still, wenn Bewegung unerwünscht ist. */
  uhr: number;
  schwebt: number;
  auswahl: number;
  bauTyp: GebaeudeTyp | null;
  probe: Bauprobe | null;
  plaetze: readonly number[];
  /** Vom Berater empfohlenes Feld oder -1 */
  empfohlen: number;
}

const HELLGRUEN = 0xb7e07a, GELB = 0xf2ca55, ROT = 0xe0533f, WEISS = 0xfff6dc, BLAU = 0x7cc0ee, BRAUN = 0xd9a35c;

/** Baut die 3D-Szene auf und zeichnet sie. Liest den Spielstand nur über die Schnittstelle. */
export class Buehne {
  readonly kamera: Kamera;
  private readonly maler: WebGLRenderer;
  private readonly szene = new Scene();
  private readonly sonne = new DirectionalLight('#fff0d2', 3.1);
  private readonly himmel = new HemisphereLight('#d6e8f0', '#857a5a', 1.6);
  private relief!: Relief;
  private boden!: Boden;
  private natur!: Natur;
  private bauten!: Bauten;
  private leben!: Leben;
  private schilder!: Schilder;
  private gelaende: readonly number[] | null = null;
  private kartenstand = -1;
  private dichte = Math.min(2, window.devicePixelRatio || 1);
  private mittel = 16;
  private bilder = 0;

  constructor(leinwand: HTMLCanvasElement, private readonly ebene: HTMLCanvasElement, karte: Karte) {
    this.maler = new WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' });
    this.maler.outputColorSpace = SRGBColorSpace;
    this.maler.toneMapping = ACESFilmicToneMapping;
    this.maler.toneMappingExposure = 1.02;
    this.maler.shadowMap.enabled = true;
    this.maler.shadowMap.type = PCFShadowMap;
    this.maler.localClippingEnabled = true;
    this.kamera = new Kamera(karte.breite);
    this.szene.background = new Color('#22312f');
    this.sonne.castShadow = true;
    this.sonne.shadow.mapSize.set(2048, 2048);
    this.sonne.shadow.bias = -0.0006;
    this.sonne.shadow.normalBias = 0.025;
    const tisch = new Mesh(new PlaneGeometry(600, 600), new MeshStandardMaterial({ color: '#33443f', roughness: 1 }));
    tisch.rotation.x = -Math.PI / 2;
    tisch.position.set(karte.breite / 2, -1.72, karte.breite / 2);
    tisch.receiveShadow = true;
    this.szene.add(this.sonne, this.sonne.target, this.himmel, tisch);
  }

  /** Neue oder geladene Partie: Landschaft von Grund auf neu bauen. */
  private baueWelt(karte: Karte, farbe: string): void {
    if (this.boden) for (const g of [this.boden.gruppe, this.natur.gruppe, this.bauten.gruppe, this.leben.gruppe]) {
      this.szene.remove(g);
      g.traverse(o => { if (o instanceof Mesh) o.geometry.dispose(); });
    }
    this.gelaende = karte.gelaende;
    this.kartenstand = -1;
    this.relief = new Relief(karte);
    this.boden = new Boden(karte, this.relief, this.maler);
    this.natur = new Natur(this.relief);
    this.bauten = new Bauten(this.relief, farbe);
    this.leben = new Leben(this.relief, farbe);
    this.schilder = new Schilder(this.ebene, this.kamera, this.bauten, this.leben);
    this.szene.add(this.boden.gruppe, this.natur.gruppe, this.bauten.gruppe, this.leben.gruppe);
  }

  /** Für Messungen beim Entwickeln */
  get aufwand(): { zuege: number; dreiecke: number; dichte: number } { const { calls, triangles } = this.maler.info.render; return { zuege: calls, dreiecke: triangles, dichte: this.dichte }; }

  zeichne(a: Auftrag): void {
    const { karte, lage } = a, { nr, farbe } = lage.staat;
    if (karte.gelaende !== this.gelaende) this.baueWelt(karte, farbe);
    this.passeAn(a.sekunden);
    if (karte.stand !== this.kartenstand) {
      this.kartenstand = karte.stand;
      this.relief.setzeBruecken(karte);
      this.natur.stelle(karte);
      this.boden.male(karte, lage.gebaeude, nr, farbe);
    }
    // Jahreszeit: Januar ist Monat 0
    const m = (lage.zeit.monat % 12) + lage.zeit.anteil, naehe = (mitte: number, breite: number) => { const d = Math.min(Math.abs(m - mitte), 12 - Math.abs(m - mitte)); return Math.max(0, Math.min(1, (breite - d) / 1.4 + 0.5)); };
    const winter = naehe(0.4, 1.7), herbst = naehe(9.6, 1.5);
    this.boden.zeit(a.uhr, winter * 0.85, herbst * 0.8);
    this.natur.zeit(a.uhr, herbst, winter);
    this.sonne.color.set('#fff0d2').lerp(new Color('#dfe9f5'), winter * 0.6).lerp(new Color('#ffdcae'), herbst * 0.5);
    this.bauten.gleicheAb(lage.gebaeude, karte, a.spielsekunden, a.uhr);
    this.leben.zeichne(lage.traeger, this.bauten.schlote(lage.gebaeude), a.spielsekunden, winter, this.demo(lage), a.uhr);

    const n = karte.breite, geht = !a.probe?.grund;
    this.bauten.zeigeVorschau(a.bauTyp && a.schwebt >= 0 ? a.bauTyp : null, a.schwebt % n, Math.floor(a.schwebt / n), a.probe?.pfad ?? null, geht, n);
    this.boden.markiere(this.marken(a), !!a.bauTyp);
    this.beleuchte();
    this.maler.render(this.szene, this.kamera.auge);
    this.schilder.zeichne(lage, g => this.relief.hoehe(g.x, g.y), a.auswahl, a.sekunden);
    if (a.empfohlen >= 0) this.schilder.hierhin(a.empfohlen % n, Math.floor(a.empfohlen / n), a.uhr);
  }

  /** Je tiefer die Zustimmung, desto mehr Leute stehen vor dem Regierungssitz. */
  private demo(lage: Uebersicht): { x: number; y: number; zahl: number } {
    const sitz = lage.gebaeude.find(g => g.typ === 'sitz');
    return sitz ? { x: sitz.x, y: sitz.y, zahl: Math.round(Math.max(0, Math.min(26, (44 - lage.staat.zustimmung) * 1.3 + (lage.staat.unruhe ? 6 : 0)))) } : { x: 0, y: 0, zahl: 0 };
  }

  private marken(a: Auftrag): Marke[] {
    const marken = new Map<number, Marke>(), setze = (feld: number, farbe: number, staerke: number) => marken.set(feld, { feld, farbe, staerke });
    if (a.bauTyp) {
      for (const f of a.plaetze) setze(f, HELLGRUEN, 0.42);
      if (a.empfohlen >= 0) setze(a.empfohlen, GELB, 0.65 + 0.3 * Math.sin(a.uhr * 4));
      if (a.probe) {
        for (const f of a.probe.neuland?.felder ?? []) setze(f, BLAU, 0.55);
        for (const f of a.probe.pfad?.slice(1, -1) ?? []) setze(f, BRAUN, 0.85);
      }
      if (a.schwebt >= 0) setze(a.schwebt, a.probe && !a.probe.grund ? GELB : ROT, 1);
      return [...marken.values()];
    }
    const g = a.lage.gebaeude.find(x => x.nr === a.auswahl);
    if (g) { for (const f of g.pfad.slice(1, -1)) setze(f, BRAUN, 0.6); setze(g.feld, GELB, 0.95); }
    if (a.schwebt >= 0 && a.schwebt !== g?.feld) setze(a.schwebt, WEISS, 0.32);
    return [...marken.values()];
  }

  /** Das Schattenbild folgt der Kamera, damit Schatten nah wie fern scharf genug sind. */
  private beleuchte(): void {
    const k = this.kamera, halb = Math.min(46, Math.max(9, k.entfernung * 0.5)), s = this.sonne, c = s.shadow.camera, raster = (halb * 2) / 1024;
    const x = Math.round(k.x / raster) * raster, y = Math.round(k.y / raster) * raster;
    s.target.position.set(x, 0, y);
    s.position.set(x - 34, 52, y + 10);
    if (c.right !== halb) { c.left = c.bottom = -halb; c.right = c.top = halb; c.near = 5; c.far = 130; c.updateProjectionMatrix(); }
  }

  /** Fenstergröße übernehmen. Auf schwachen Rechnern sinkt die Auflösung von selbst. */
  private passeAn(sekunden: number): void {
    this.kamera.groesse(window.innerWidth, window.innerHeight);
    if (sekunden > 0 && sekunden < 0.2) { this.mittel += (sekunden * 1000 - this.mittel) * 0.03; this.bilder++; }
    if (this.bilder > 120 && this.mittel > 27 && this.dichte > 0.75) {
      this.dichte = Math.max(0.75, this.dichte * 0.8);
      if (this.dichte < 1 && this.sonne.shadow.mapSize.x > 1024) { this.sonne.shadow.mapSize.set(1024, 1024); this.sonne.shadow.map?.dispose(); this.sonne.shadow.map = null; }
      this.bilder = 0;
      this.mittel = 16;
    }
    const groesse = this.maler.getSize(GROESSE);
    if (groesse.x !== window.innerWidth || groesse.y !== window.innerHeight || this.maler.getPixelRatio() !== this.dichte) {
      this.maler.setPixelRatio(this.dichte);
      this.maler.setSize(window.innerWidth, window.innerHeight, false);
    }
  }

  /** Feld unter der Maus oder -1. Ohne Bauauswahl zählen auch Hauswände und Dächer. */
  feldUnter(sx: number, sy: number, lage: Uebersicht, baut: boolean): number {
    if (!this.relief) return -1;
    const s = this.kamera.strahl(sx, sy), n = this.relief.breite, o = s.origin, r = s.direction;
    const boden = (() => {
      let t = (o.y - 3.6) / -r.y;
      for (; t < 400; t += 0.12) {
        const y = o.y + r.y * t;
        if (y < -0.02) break;
        if (y <= Math.max(0, this.relief.hoehe(o.x + r.x * t, o.z + r.z * t))) break;
      }
      return t;
    })();
    if (!baut) {
      let nah = boden + 0.3, treffer = -1;
      for (const g of lage.gebaeude) {
        const fuss = this.relief.hoehe(g.x, g.y), h = fuss + (g.bau ? 0.6 : Math.min(1, this.bauten.hoehe(g.typ)));
        let von = 0, bis = nah;
        for (const [ur, ri, a, b] of [[o.x, r.x, g.x - 0.45, g.x + 0.45], [o.y, r.y, fuss, h], [o.z, r.z, g.y - 0.45, g.y + 0.45]]) {
          const t1 = (a - ur) / ri, t2 = (b - ur) / ri;
          von = Math.max(von, Math.min(t1, t2)); bis = Math.min(bis, Math.max(t1, t2));
        }
        if (von < bis) { nah = von; treffer = g.feld; }
      }
      if (treffer >= 0) return treffer;
    }
    const x = Math.round(o.x + r.x * boden), y = Math.round(o.z + r.z * boden);
    return x >= 0 && y >= 0 && x < n && y < n ? y * n + x : -1;
  }
}

const GROESSE = new Vector2();

/** Kleine Bilder der 3D-Modelle fürs Baumenü. Werden einmal beim Start aufgenommen. */
export function fotografiere(typen: readonly GebaeudeTyp[], farbe: string, breite: number, hoehe: number): Map<GebaeudeTyp, HTMLCanvasElement> {
  const maler = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), szene = new Scene(), bilder = new Map<GebaeudeTyp, HTMLCanvasElement>();
  maler.setSize(breite, hoehe);
  maler.outputColorSpace = SRGBColorSpace;
  maler.toneMapping = ACESFilmicToneMapping;
  maler.shadowMap.enabled = true;
  const sonne = new DirectionalLight('#fff0d2', 3.4);
  sonne.position.set(-3, 5, 2);
  sonne.castShadow = true;
  Object.assign(sonne.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: 1, far: 12 });
  sonne.shadow.bias = -0.002;
  szene.add(sonne, new HemisphereLight('#dcebf2', '#8a7c58', 1.7));
  const bauten = new Bauten({ hoehe: () => 0 } as unknown as Relief, farbe), kamera = new PerspectiveCamera(20, breite / hoehe, 0.5, 20);
  for (const typ of typen) {
    const form = bauten.form(typ), haus = new Mesh(form.netz, bauten.stoff), h = Math.min(1.15, form.hoehe);
    haus.castShadow = haus.receiveShadow = true;
    const teile = form.teile.map(t => { const m = new Mesh(t.netz, bauten.stoff); m.position.set(...t.ort); m.castShadow = true; return m; });
    szene.add(haus, ...teile);
    kamera.position.set(2.05, 1.95 + h * 0.3, 2.55);
    kamera.position.multiplyScalar(0.86 + h * 0.24);
    kamera.lookAt(0, h * 0.4 - 0.03, 0);
    maler.render(szene, kamera);
    const l = document.createElement('canvas');
    l.width = breite; l.height = hoehe;
    l.getContext('2d')!.drawImage(maler.domElement, 0, 0);
    bilder.set(typ, l);
    szene.remove(haus, ...teile);
  }
  maler.dispose();
  maler.forceContextLoss();
  return bilder;
}
