import { MathUtils, PerspectiveCamera, Plane, Ray, Vector3 } from 'three';

/** `max` zeigt gerade ganz Westdeutschland. Weiter weg käme nur leerer Tisch ins Bild. */
export const ENTFERNUNG = { min: 11, max: 110, start: 27 };
const BLICKWINKEL = 26;
/** Fast genau nach Norden, ein wenig schräg, damit Häuser zwei Seiten zeigen */
const NORDEN = 0.32;
/** Höhe der gedachten Ebene, an der die Maus die Karte greift */
const GREIFHOEHE = 0.3;
/** So viel vom halben Bild darf von weit weg über den Kartenrand hinaus zeigen. Sonst schiebt man das Land aus dem Bild und sieht nur noch Tisch. */
const UEBER_DEN_RAND = 0.5;

export interface Punkt { x: number; y: number }

/**
 * Blick auf das Landschaftsmodell. x und y sind Felder in der Bildmitte. Nah dran schaut die
 * Kamera flach in die Landschaft, von weit oben fast senkrecht wie auf eine Karte.
 */
export class Kamera {
  readonly auge = new PerspectiveCamera(BLICKWINKEL, 1, 1, 400);
  x = 0;
  y = 0;
  entfernung = ENTFERNUNG.start;
  /** Drehung um die Hochachse im Bogenmaß */
  drehung = Math.PI / 4;
  breite = 1;
  hoehe = 1;
  /** Drehung der Grundstellung. Von ihr aus dreht die Kamera in Achteln. */
  grund = Math.PI / 4;
  private ziel = { entfernung: ENTFERNUNG.start, drehung: Math.PI / 4 };
  private sprung: Punkt | null = null;
  /** Kartenpunkt, der beim Zoomen unter dem Mauszeiger bleibt */
  private anker: { schirm: Punkt; feld: Punkt } | null = null;
  private strahlSpeicher = new Ray();

  /** `rahmen` nur, wenn die Fläche nicht quadratisch ist oder näher heran oder weiter weg erlaubt sein soll als auf der Landkarte */
  constructor(private readonly felder: number, private readonly rahmen: { tief: number; min: number; max: number } = { tief: felder, min: ENTFERNUNG.min, max: ENTFERNUNG.max }) {}

  groesse(breite: number, hoehe: number): void {
    if (breite === this.breite && hoehe === this.hoehe) return;
    this.breite = breite;
    this.hoehe = hoehe;
    this.auge.aspect = breite / hoehe;
    this.auge.updateProjectionMatrix();
    this.stelle();
  }

  /** 0 ganz nah, 1 ganz weit weg */
  get weite(): number {
    return Math.max(0, Math.log(this.entfernung / ENTFERNUNG.min) / Math.log(ENTFERNUNG.max / ENTFERNUNG.min));
  }

  /** Blickrichtung im Bild. In `land` dreht sich die leichte Schräge beim Herauszoomen heraus, das ganze Land liegt dann gerade. */
  get winkel(): number { return this.grund === NORDEN ? this.drehung - NORDEN * MathUtils.smoothstep(this.weite, 0.35, 0.85) : this.drehung; }

  private stelle(): void {
    const neigung = MathUtils.degToRad(MathUtils.lerp(33, 66, this.weite ** 1.25)), waagrecht = Math.cos(neigung) * this.entfernung, w = this.winkel;
    this.auge.position.set(this.x + Math.sin(w) * waagrecht, Math.sin(neigung) * this.entfernung, this.y + Math.cos(w) * waagrecht);
    this.auge.lookAt(this.x, GREIFHOEHE, this.y);
    this.auge.updateMatrixWorld();
    this.auge.matrixWorldInverse.copy(this.auge.matrixWorld).invert();
  }

  strahl(sx: number, sy: number): Ray {
    const p = new Vector3((sx / this.breite) * 2 - 1, 1 - (sy / this.hoehe) * 2, 0.5).unproject(this.auge);
    this.strahlSpeicher.origin.copy(this.auge.position);
    this.strahlSpeicher.direction.copy(p).sub(this.auge.position).normalize();
    return this.strahlSpeicher;
  }

  /** Feldkoordinaten unter einem Bildpunkt, auf der Greifebene */
  feldUnter(sx: number, sy: number): Punkt {
    const t = this.strahl(sx, sy).intersectPlane(EBENE, new Vector3());
    return t ? { x: t.x, y: t.z } : { x: this.x, y: this.y };
  }

  /** Bildpunkt zu einem Ort der Landschaft. `vorn` ist falsch, wenn er hinter der Kamera liegt. */
  aufSchirm(x: number, hoehe: number, y: number): Punkt & { vorn: boolean } {
    const v = new Vector3(x, hoehe, y).project(this.auge);
    return { x: (v.x + 1) / 2 * this.breite, y: (1 - v.y) / 2 * this.hoehe, vorn: v.z < 1 };
  }

  /** Bildpunkte je Feld in der Bildmitte */
  get massstab(): number {
    return this.hoehe / (2 * Math.tan(MathUtils.degToRad(BLICKWINKEL / 2)) * this.entfernung);
  }

  /** Zieht die Karte so, dass der gegriffene Punkt unter der Maus bleibt. */
  ziehe(von: Punkt, nach: Punkt): void {
    const a = this.feldUnter(von.x, von.y), b = this.feldUnter(nach.x, nach.y);
    this.halte();
    this.setze(this.x + a.x - b.x, this.y + a.y - b.y);
  }

  /** Verschiebt in Bildrichtung: rechts und unten sind positiv, Maß in Bildpunkten. */
  schiebe(dx: number, dy: number): void {
    const s = Math.sin(this.winkel), c = Math.cos(this.winkel), m = this.massstab;
    this.halte();
    this.setze(this.x + (dx * c + dy * 1.3 * s) / m, this.y + (-dx * s + dy * 1.3 * c) / m);
  }

  zoome(faktor: number, sx = this.breite / 2, sy = this.hoehe / 2): void {
    this.ziel.entfernung = MathUtils.clamp(this.ziel.entfernung / faktor, this.rahmen.min, this.rahmen.max);
    this.sprung = null;
    this.anker = { schirm: { x: sx, y: sy }, feld: this.feldUnter(sx, sy) };
  }

  /** Dreht in Achtelschritten, 1 nach rechts, -1 nach links. */
  drehe(schritte: number): void { this.ziel.drehung = this.grund + (Math.round((this.ziel.drehung - this.grund) / (Math.PI / 4)) + schritte) * Math.PI / 4; this.anker = null; }

  /** Dreht frei, etwa mit gedrückter rechter Maustaste */
  dreheUm(winkel: number): void { this.ziel.drehung += winkel; this.anker = null; }

  /** Langsame Kreisfahrt hinter dem Startbildschirm */
  kreise(sekunden: number): void { this.drehung = this.ziel.drehung = this.drehung + sekunden * 0.035; this.stelle(); }

  /** Grundstellung: gewohnte Entfernung, in `europa` schräg über Eck, in `land` liegt Norden oben. */
  richteAus(land = false): void {
    this.anker = null;
    this.grund = land ? NORDEN : Math.PI / 4;
    this.drehung = this.ziel.drehung = this.grund;
    this.entfernung = this.ziel.entfernung = ENTFERNUNG.start;
  }

  /** Erster Blick auf eine neue Partie. In `land` liegen Bonn, Köln und die Ruhr im Bild, etwas nördlich vom Regierungssitz. */
  beginne(sitz: Punkt, land: boolean): void {
    this.richteAus(land);
    if (land) this.entfernung = this.ziel.entfernung = ENTFERNUNG.start * 1.06;
    this.springeZu(sitz.x + (land ? 0.6 : 0), sitz.y - (land ? 2.6 : 0), true);
  }

  springeZu(x: number, y: number, sofort = false): void {
    this.anker = null;
    if (sofort) { this.sprung = null; this.setze(x, y); } else this.sprung = { x: MathUtils.clamp(x, 0, this.felder - 1), y: MathUtils.clamp(y, 0, this.rahmen.tief - 1) };
  }

  /** Fährt an einen Ort und zugleich auf diese Entfernung heran oder zurück. */
  fahreZu(x: number, y: number, entfernung: number, sofort = false): void {
    this.ziel.entfernung = MathUtils.clamp(entfernung, this.rahmen.min, this.rahmen.max);
    if (sofort) this.entfernung = this.ziel.entfernung;
    this.springeZu(x, y, sofort);
  }

  /** Wo sie gerade hinfährt, sonst wo sie steht */
  get wohin(): Punkt & { entfernung: number } { const { x, y } = this.sprung ?? this; return { x, y, entfernung: this.ziel.entfernung }; }

  /** Dieselbe Kamera, schon am Ziel. So lässt sich vorher prüfen, was man dort sehen wird. */
  dort(x: number, y: number, entfernung: number): Kamera {
    const k = new Kamera(this.felder, this.rahmen);
    k.grund = this.grund;
    k.drehung = k.ziel.drehung = this.ziel.drehung;
    k.entfernung = k.ziel.entfernung = entfernung;
    k.groesse(this.breite, this.hoehe);
    k.setze(x, y);
    return k;
  }

  private halte(): void { this.anker = null; this.sprung = null; this.ziel.entfernung = this.entfernung; }

  /** Nah dran darf die Bildmitte bis an den Kartenrand. Je weiter weg, desto näher bleibt sie an der Kartenmitte. */
  private inGrenzen(x: number, y: number): Punkt {
    const weg = Math.min(this.breite, this.hoehe) / 2 / this.massstab * UEBER_DEN_RAND * MathUtils.smoothstep(this.weite, 0.35, 0.85), klemme = (n: number, felder: number): number => { const rand = Math.min(weg, (felder - 1) / 2); return MathUtils.clamp(n, rand, felder - 1 - rand); };
    return { x: klemme(x, this.felder), y: klemme(y, this.rahmen.tief) };
  }

  private setze(x: number, y: number): void {
    Object.assign(this, this.inGrenzen(x, y));
    this.stelle();
  }

  aktualisiere(sekunden: number, ruhig: boolean): void {
    const zug = ruhig ? 1 : 1 - Math.exp(-sekunden * 11);
    let bewegt = false;
    if (Math.abs(this.ziel.entfernung - this.entfernung) > 0.005) { this.entfernung += (this.ziel.entfernung - this.entfernung) * zug; bewegt = true; }
    if (Math.abs(this.ziel.drehung - this.drehung) > 0.0005) { this.drehung += (this.ziel.drehung - this.drehung) * zug; bewegt = true; }
    if (this.sprung) {
      const hin = this.inGrenzen(this.sprung.x, this.sprung.y);
      this.x += (hin.x - this.x) * zug;
      this.y += (hin.y - this.y) * zug;
      if (Math.hypot(hin.x - this.x, hin.y - this.y) < 0.02) this.sprung = null;
      bewegt = true;
    }
    if (!bewegt) return;
    if (this.sprung) this.stelle(); else this.setze(this.x, this.y);
    if (this.anker) {
      const jetzt = this.feldUnter(this.anker.schirm.x, this.anker.schirm.y);
      this.setze(this.x + this.anker.feld.x - jetzt.x, this.y + this.anker.feld.y - jetzt.y);
    }
  }

  /** Ecken des sichtbaren Ausschnitts in Feldern, für die Lagekarte */
  ausschnitt(): Punkt[] {
    return ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([a, b]) => this.feldUnter(a * this.breite, b * this.hoehe));
  }
}

const EBENE = new Plane(new Vector3(0, 1, 0), -GREIFHOEHE);
