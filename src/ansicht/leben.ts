import { Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, SphereGeometry, Vector3, type Material } from 'three';
import { WARENLISTE, type GebaeudeAnsicht, type Karte, type Kundgebung, type TraegerAnsicht, type Uebersicht, type Umzug, type Vereinsart, type Ware, type Werk } from '../schnittstelle';
import { fertigerStil } from './bauten';
import { antreten, besucher, festband, festgast, GAST, type Festplatz } from './gaeste';
import { bein, protestschild, rumpf, warenmodell } from './gebaeudemodelle';
import { streu, type Relief } from './relief';
import type { Punkt } from './kamera';
import type { Modell } from './modell';
import { infostand, lenkrad, PODEST, podest, rundschild } from './satiremodelle';

const EINS = new Vector3(1, 1, 1), HOCH = new Vector3(0, 1, 0), QUER = new Vector3(1, 0, 0);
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

/** Leute, die zusammenstehen: die Menge vor dem Regierungssitz, der Umzug eines Vereins oder die Kundgebung der Gegenseite */
export type Aufzug = { x: number; y: number; zahl: number } & (
  | { form: 'menge'; /** Richtung, aus der die Menge auf den Eingang blickt */ winkel: number }
  | { form: 'gleis'; /** Richtung des Gleises */ winkel: number }
  | { form: Umzug['form']; verein: Vereinsart; /** So viele Felder nebeneinander hat der Umzug */ breit: number }
  | { form: 'kundgebung'; rede: Kundgebung; breit: 1 }
  | { form: 'band'; platz: Festplatz; /** Das Band ist durch. */ offen: boolean }
  | { form: 'besuch'; was: Werk; /** So hoch liegt das Grundstück */ boden: number }
  | { form: 'antreten'; boden: number });
/** Wo jemand steht, wohin er schaut, wie weit er die Beine setzt und was er trägt */
interface Figur { x: number; y: number; blick: number; hopp?: number; schritt?: number; /** Auf einer Bank, so hoch über der Feldmitte */ sitzt?: number; traegt?: 'schild' | 'rundschild' | 'lenkrad' }
type Stueck = 'stand' | 'podest' | 'band';
interface Schlot { nr: number; x: number; y: number; z: number; /** Fabriken und Loks qualmen, Öfen daheim rauchen dünn. */ stark: boolean }
interface Wolke { x: number; y: number; z: number; alter: number; dauer: number; drall: number; mass: number; art: 'rauch' | 'staub' }
const HOECHSTENS_WOLKEN = 700;
/** Papierschnipsel, wenn eine Innenstadt fertig ist */
const SCHNIPSEL = ['#c8432f', '#e9b93a', '#f6f0df', '#6f9a4c', '#4f8db0'], JE_FEST = 90;
interface Schnipsel { x: number; y: number; z: number; alter: number; dauer: number; drall: number; hoch: number; weit: number; farbe: string }

/** So weit hinten auf seinem Feld steht der Stand, davor ist Platz für die Zuhörer. */
const STANDTIEFE = 0.2;
/** Leute in einem Umzug sind etwas kleiner als die Träger, sonst passt ein Verein nicht auf ein Feld. */
const UMZUGSMASS = 0.86;
/** Halbkreise vor dem Stand: Abstand und wie viele hineinpassen. In der Mitte bleibt eine Gasse, damit man sieht, was auf dem Tisch liegt. */
const REIHEN = [[0.32, 6], [0.48, 8]] as const, GASSE = [-0.12, 0.72] as const;
/** So viele gehen im äußeren und im inneren Kreis */
const KREISE = [13, 5] as const;

/** Was nachts leuchtet: Der Automobilclub fährt auch zu Fuß mit Abblendlicht, die Kreisdenker tragen eine Laterne über dem Schild, und am Stand hängt eine unter dem Schirm. */
const LAMPEN = { lenkrad: [[-0.034, 0.13, 0.05], [0.034, 0.13, 0.05]], rundschild: [[0.07, 0.62, 0.03]], stand: [[0.1, 0.4, 0.12]], podest: [[-0.2, 0.16, -0.14], [0.2, 0.16, -0.14]] } as const;
/** Ab dieser Dunkelheit gehen die Laternen an. */
const LAMPENZEIT = 0.35;

/** So viele kommen, wenn die Grafikstufe es erlaubt: nie mehr als 24 */
export function umzugsgroesse(form: Umzug['form'], breit: number): number {
  return form === 'kreis' ? KREISE[0] + KREISE[1] : form === 'schlange' ? Math.min(24, breit > 1 ? Math.round(breit * 4.8) : 12) : 1 + REIHEN[0][1] + REIHEN[1][1];
}

/** Zuhörer im Halbkreis vor dem Podest: Abstand und wie viele hineinpassen. Kommt fast niemand, sitzen vier weit auseinander auf den Bänken. */
const REDEREIHEN = [[0.33, 5], [0.47, 6], [0.61, 8]] as const, BANKPLAETZE = [[0.36, 0], [-0.37, 2], [0.13, 1], [0.37, 2]] as const;
/** Wie viele zur Kundgebung kommen, wenn die Grafikstufe es erlaubt. Im Monat davor steht nur das Podest. */
export const redegroesse = ({ schild, leer }: Pick<Kundgebung, 'schild' | 'leer'>): number => schild ? 0 : leer ? BANKPLAETZE.length : REDEREIHEN.reduce((n, [, voll]) => n + voll, 0);

/** So viele stehen am Gleis, wenn Soldaten abfahren oder Verwundete heimkommen. */
const AM_GLEIS = 18;
/** So viele Felder um echte Demonstranten und um die Leute am Gleis herum bleibt es ernst. */
const ABSTAND_ZUM_ERNST = 8;
/** Je tiefer die Zustimmung, desto mehr Leute stehen vor dem Regierungssitz. Zieht gerade ein Verein durch seine Stadt oder redet die Gegenseite, kommen sie dazu, aber nie dorthin, wo es jemand ernst meint oder wo gerade gebaut werden kann. */
export function aufzuege({ gebaeude, staat }: Pick<Uebersicht, 'gebaeude' | 'staat'>, { breite, staedte }: Pick<Karte, 'breite' | 'staedte'>, umzug: Umzug | null, leben: number, weicht: (feld: number) => boolean, rede: Kundgebung | null = null, gleis: Punkt & { winkel: number } | null = null): Aufzug[] {
  const sitz = gebaeude.find(g => g.typ === 'sitz'), zahl = Math.round(Math.max(0, Math.min(26, (44 - staat.zustimmung) * 1.3 + (staat.unruhe ? 6 : 0)))), alle: Aufzug[] = [];
  if (sitz && zahl) alle.push({ form: 'menge', x: sitz.x, y: sitz.y, winkel: staedte.length ? 0 : Math.PI / 4, zahl });
  if (gleis) alle.push({ form: 'gleis', ...gleis, zahl: Math.round(AM_GLEIS * leben) });
  const ernst = [...alle], heiter = (x: number, y: number): boolean => ernst.every(e => Math.hypot(e.x - x, e.y - y) >= ABSTAND_ZUM_ERNST);
  if (rede && !weicht(rede.feld)) {
    const x = rede.feld % breite, y = Math.floor(rede.feld / breite);
    if (heiter(x, y)) alle.push({ form: 'kundgebung', rede, x, y, breit: 1, zahl: rede.leer ? redegroesse(rede) : Math.round(redegroesse(rede) * leben) });
  }
  if (!umzug || umzug.felder.some(weicht)) return alle;
  const { verein, form, felder } = umzug, breit = felder.length, x = felder.reduce((s, f) => s + f % breite, 0) / breit, y = Math.floor(felder[0] / breite);
  if (heiter(x, y)) alle.push({ form, verein, x, y, breit, zahl: Math.round(umzugsgroesse(form, breit) * leben) });
  return alle;
}

/** Wo der i-te Teilnehmer steht. Alle bleiben auf ihrem Feld, die Schlange auf ihren Feldern. */
const AUFSTELLUNG: { [F in Aufzug['form']]: (a: Aufzug, i: number, uhr: number) => Figur } = {
  /** Eine Menge vor dem Regierungssitz, Blick zum Gebäude. Jeder Dritte trägt ein Schild. */
  menge(a, i, uhr) {
    const w = (a.form === 'menge' ? a.winkel : 0) + (i / Math.max(6, a.zahl) - 0.5) * 2.6 + (streu(i, 2) - 0.5) * 0.3, r = 0.72 + streu(i, 5) * 0.5;
    return { x: a.x + Math.sin(w) * r, y: a.y + Math.cos(w) * r, blick: w + Math.PI, hopp: Math.max(0, Math.sin(uhr * 5 + i * 1.9)) * 0.035, ...i % 3 === 0 && { traegt: 'schild' as const } };
  },
  /** Zu beiden Seiten des Gleises, in kleinen Gruppen. Niemand winkt, niemand hüpft, und in der Mitte bleibt der Zug frei. */
  gleis(a, i) {
    const gruppe = Math.floor(i / 3), seite = gruppe % 2 ? 1 : -1, rund = i % 3 * 2.1 + streu(gruppe, 3) * 6, eng = 0.075 + streu(i, 4) * 0.035, w = a.form === 'gleis' ? a.winkel : 0;
    const lang = (Math.floor(gruppe / 2) - 1) * 0.7 + seite * 0.14 + (streu(gruppe, 5) - 0.5) * 0.24 + Math.sin(rund) * eng, quer = seite * (0.36 + streu(gruppe, 6) * 0.05) + Math.cos(rund) * eng;
    return { x: a.x + Math.sin(w) * lang + Math.cos(w) * quer, y: a.y + Math.cos(w) * lang - Math.sin(w) * quer, blick: w - seite * Math.PI / 2 + (streu(i, 8) - 0.5) * 1.1 };
  },
  /** Die Kreisdenker gehen im Kreis. Der innere Kreis geht andersherum und hält sich für den richtigen. */
  kreis(a, i, uhr) {
    const aussen = Math.min(a.zahl, Math.ceil(a.zahl * KREISE[0] / (KREISE[0] + KREISE[1]))), drin = i >= aussen, n = drin ? a.zahl - aussen : aussen, r = drin ? 0.17 : 0.42, um = drin ? -1 : 1, w = ((drin ? i - aussen : i) / n) * Math.PI * 2 + um * uhr * 0.3, takt = uhr * 7 + i * 2.1;
    return { x: a.x + Math.sin(w) * r, y: a.y + Math.cos(w) * r, blick: w + um * Math.PI / 2, schritt: Math.sin(takt), hopp: Math.abs(Math.cos(takt)) * 0.012, ...!drin && i % 3 === 0 && { traegt: 'rundschild' as const } };
  },
  /** Der Automobilclub steht im Stau, zu Fuß und mit Lenkrad. Die Lücke läuft nach hinten durch, vorn ist nichts. */
  schlange(a, i, uhr) {
    const breit = 'breit' in a ? a.breit : 1, takt = uhr * 1.1 + i * 0.55, vor = Math.sin(takt) * 0.03, schritt = Math.sin(uhr * 9 + i) * Math.max(0, Math.cos(takt));
    if (breit > 1) { const lang = breit - 0.2, u = lang / 2 - (i + 0.5) / a.zahl * lang + vor; return { x: a.x + u, y: a.y + 0.05 + Math.sin(u * 2.6) * 0.17, blick: Math.PI / 2 - Math.atan(Math.cos(u * 2.6) * 0.44), schritt, traegt: 'lenkrad' }; }
    // Kein Platz für eine lange Schlange: drei Reihen in Kehren
    const je = Math.ceil(a.zahl / 3), reihe = Math.floor(i / je), hin = reihe % 2 ? -1 : 1, u = (0.5 - (i % je + 0.5) / je) * 0.88 + vor;
    return { x: a.x + hin * u, y: a.y - 0.32 + reihe * 0.32, blick: hin * Math.PI / 2, schritt, traegt: 'lenkrad' };
  },
  /** Alle anderen haben einen Stand. Einer erklärt, die anderen stehen im Halbkreis davor. */
  stand(a, i, uhr) {
    if (!i) return { x: a.x - 0.09, y: a.y - STANDTIEFE - 0.16, blick: 0.1, hopp: Math.max(0, Math.sin(uhr * 3)) * 0.02 };
    const reihe = i > REIHEN[0][1] ? 1 : 0, [r, voll] = REIHEN[reihe], nr = i - 1 - reihe * REIHEN[0][1], [links, rechts] = GASSE, weit = 1.45, frei = 2 * weit - (rechts - links);
    let w = -weit + (nr + 0.5) / voll * frei;
    if (w > links) w += rechts - links;
    return { x: a.x + Math.sin(w) * r * 0.93, y: a.y - STANDTIEFE + Math.cos(w) * r, blick: w + Math.PI + (streu(i, 7) - 0.5) * 0.5, hopp: Math.max(0, Math.sin(uhr * 2.3 + i * 1.7) - 0.7) * 0.05 };
  },
  /** Vor dem Podest. Ist der Platz voll, steht man in drei Reihen und wippt, sonst sitzt man und zählt mit. */
  kundgebung(a, i, uhr) {
    if (a.form === 'kundgebung' && a.rede.leer) { const [x, reihe] = BANKPLAETZE[i]; return { x: a.x + x, y: a.y + PODEST.reihen[reihe], blick: Math.PI + (streu(i, 7) - 0.5) * 0.9, sitzt: PODEST.bank }; }
    let reihe = 0, nr = i;
    while (nr >= REDEREIHEN[reihe][1]) nr -= REDEREIHEN[reihe++][1];
    const [r, voll] = REDEREIHEN[reihe], w = ((nr + 0.5) / voll - 0.5) * 1.9 + (streu(i, 3) - 0.5) * 0.08;
    return { x: a.x + Math.sin(w) * r * 0.93, y: a.y - PODEST.tiefe + Math.cos(w) * r, blick: w + Math.PI + (streu(i, 7) - 0.5) * 0.4, hopp: Math.max(0, Math.sin(uhr * 2.6 + i * 1.7) - 0.6) * 0.05 };
  },
  band(a, i, uhr) { const { platz, offen } = a as Extract<Aufzug, { form: 'band' }>; return festgast(platz, i, uhr, offen); },
  besuch: (a, i, uhr) => besucher((a as Extract<Aufzug, { form: 'besuch' }>).was, a, i, uhr),
  antreten,
};

/** Alles, was sich bewegt: Träger mit ihrer Last, Rauch aus den Schloten und Staub auf Baustellen */
export class Leben {
  readonly gruppe = new Group();
  private readonly koerper: Schwarm;
  private readonly beine: Schwarm;
  private readonly lasten: Record<Ware, Schwarm>;
  private readonly leute: Schwarm[];
  private readonly schilder: Schwarm;
  private readonly rundschilder: Schwarm;
  private readonly lenkraeder: Schwarm;
  private readonly lampen: Schwarm;
  private schein: { x: number; y: number; z: number; staerke: number }[] = [];
  /** Einzelstücke: Tisch und Schirm des Vereins mit Stand, das Podest der Gegenseite und das Band an einem neuen Werk */
  private readonly stuecke: Partial<Record<Stueck, { netz: Mesh; fuer: unknown }>> = {};
  private readonly stoff: MeshStandardMaterial;
  /** Derselbe Stoff, nur dass über dem Podest die Fahnen wehen */
  private readonly tuch: MeshStandardMaterial;
  private readonly wind = { value: 0 };
  private readonly rauch: Schwarm;
  private readonly staub: Schwarm;
  private readonly papier: Schwarm;
  private wolken: Wolke[] = [];
  private schnipsel: Schnipsel[] = [];
  private bestand: Map<number, { typ: string; bau: boolean; stil: string | null; x: number; y: number }> | null = null;
  private readonly naechste = new Map<number, number>();
  private readonly gang = new Map<number, { x: number; y: number; weg: number; blick: number }>();

  constructor(private readonly relief: Relief, farbe: string) {
    const stoff = this.stoff = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), { ab, masten } = PODEST.fahne;
    this.tuch = stoff.clone();
    this.tuch.onBeforeCompile = s => {
      s.uniforms.uUhr = this.wind;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uUhr;').replace('#include <begin_vertex>', `#include <begin_vertex>
        if (transformed.y > ${ab - 0.01}) { float weg = max(0.0, transformed.x - (transformed.x < 0.0 ? ${masten[0].toFixed(3)} : ${masten[1].toFixed(3)}) - 0.015); transformed.z += sin(weg * 15.0 - uUhr * 3.2) * weg * 0.15; }`);
    };
    this.koerper = new Schwarm(this.gruppe, rumpf(farbe).geometrie(), stoff);
    this.beine = new Schwarm(this.gruppe, bein().geometrie(), stoff, 64);
    this.lasten = Object.fromEntries(WARENLISTE.map(w => [w, new Schwarm(this.gruppe, warenmodell(w).geometrie(), stoff)])) as Record<Ware, Schwarm>;
    this.leute = ZIVIL.map(f => new Schwarm(this.gruppe, rumpf(f).geometrie(), stoff));
    this.schilder = new Schwarm(this.gruppe, protestschild().geometrie(), stoff);
    this.rundschilder = new Schwarm(this.gruppe, rundschild().geometrie(), stoff, 8);
    this.lenkraeder = new Schwarm(this.gruppe, lenkrad().geometrie(), stoff);
    this.lampen = new Schwarm(this.gruppe, new SphereGeometry(0.018, 6, 4), new MeshBasicMaterial({ color: '#ffd98a' }), 48, false);
    const kugel = new SphereGeometry(0.09, 8, 6), dunst = (farbe: string, dicht: number) => new Schwarm(this.gruppe, kugel, new MeshBasicMaterial({ color: farbe, transparent: true, opacity: dicht, depthWrite: false }), 256, false);
    this.rauch = dunst('#d9d8d2', 0.34);
    this.staub = dunst('#cdb58c', 0.42);
    this.papier = new Schwarm(this.gruppe, new PlaneGeometry(0.055, 0.08), new MeshBasicMaterial({ side: DoubleSide }), JE_FEST, false);
  }

  /** Laternen des Umzugs, die nachts auf den Boden scheinen */
  lichter(): readonly { x: number; y: number; z: number; staerke: number }[] { return this.schein; }

  /** Höhe, in der die Füße eines Trägers stehen */
  hoehe(x: number, y: number): number { return this.relief.gehhoehe(x, y); }

  zeichne(traeger: readonly TraegerAnsicht[], schlote: readonly Schlot[], sekunden: number, winter: number, aufzuege: readonly Aufzug[], uhr: number, nacht: number, anteil: number): void {
    const alle = [this.koerper, this.beine, this.schilder, this.rundschilder, this.lenkraeder, this.lampen, ...this.leute, ...Object.values(this.lasten)];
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
    this.demonstriere(aufzuege, uhr, nacht > LAMPENZEIT);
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
  feiere(x: number, y: number, warte = 0, mass = 1): void {
    const boden = this.relief.hoehe(x, y);
    for (let i = 0; i < JE_FEST; i++) this.schnipsel.push({ x, y: boden, z: y, alter: -warte - Math.random() * 0.7, dauer: 3 + Math.random() * 1.6, drall: Math.random() * 6.28, hoch: (1.1 + Math.random() * 0.8) * mass, weit: (0.25 + Math.random() * 0.75) * mass, farbe: SCHNIPSEL[i % SCHNIPSEL.length] });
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

  /** Alle Aufzüge des Bildes. Steht die Uhr, steht jeder still. */
  private demonstriere(aufzuege: readonly Aufzug[], uhr: number, dunkel: boolean): void {
    const m = new Matrix4(), q = new Quaternion(), q2 = new Quaternion(), ort = new Vector3(), gross = new Vector3(), ton = new Color(), stand = aufzuege.find(a => a.form === 'stand'), rede = aufzuege.find(a => a.form === 'kundgebung'), band = aufzuege.find(a => a.form === 'band');
    const verein = stand?.form === 'stand' ? stand.verein : null;
    this.wind.value = uhr;
    this.stelle('stand', verein, () => infostand(verein!), stand?.x, stand && stand.y - STANDTIEFE);
    this.stelle('podest', rede?.rede, () => podest(rede!.rede), rede?.x, rede?.y);
    this.stelle('band', band && `${band.x}/${band.y}/${band.platz.band}/${band.offen}`, () => festband(band!.platz.band, band!.offen), band?.x, band?.y);
    if (band) { const { netz } = this.stuecke.band!; netz.position.y = band.platz.boden(band.x, band.y); netz.rotation.y = band.platz.winkel; }
    // Das Podest steht auf Füßen: Es richtet sich nach der höchsten Ecke des Feldes, damit am Hang nichts im Boden steckt.
    if (rede) this.stuecke.podest!.netz.position.y = Math.min(this.relief.gehhoehe(rede.x, rede.y) + 0.12, Math.max(...[-0.4, 0, 0.4].flatMap(b => [-0.4, 0, 0.4].map(c => this.relief.gehhoehe(rede.x + c, rede.y + b)))));
    const lampe = (von: Vector3, [x, y, z]: readonly [number, number, number]): void => this.lampen.setze(m.compose(new Vector3(x, y, z).applyQuaternion(q).add(von), q, EINS));
    // Am Podest liegt der Schein über den Köpfen, sonst verdeckt ihn die Menge.
    this.schein = !dunkel ? [] : aufzuege.flatMap(a => !('breit' in a) || !a.zahl ? [] : Array.from({ length: a.breit }, (_, i) => { const x = a.x + i - (a.breit - 1) / 2; const rede = a.form === 'kundgebung'; return { x, y: this.relief.gehhoehe(x, a.y) + (rede ? 0.22 : 0), z: a.y, staerke: rede ? 1.08 : a.breit > 1 ? 0.5 : 0.75 }; }));
    if (dunkel) for (const was of ['stand', 'podest'] as const) for (const l of this.stuecke[was] && (was === 'stand' || rede?.zahl) ? LAMPEN[was] : []) lampe(this.stuecke[was]!.netz.position, l);
    for (const a of aufzuege) for (let i = 0; i < a.zahl; i++) {
      const eigen = a.form === 'antreten', klein = eigen || a.form === 'band' || a.form === 'besuch';
      gross.setScalar(a.form === 'menge' ? 1.12 : klein ? GAST : UMZUGSMASS);
      const { x, y, blick, hopp = 0, schritt = 0, sitzt, traegt } = AUFSTELLUNG[a.form](a, i, uhr);
      q.setFromAxisAngle(HOCH, blick);
      ort.set(x, sitzt === undefined ? (a.form === 'band' ? a.platz.boden(x, y) : 'boden' in a ? a.boden : this.relief.gehhoehe(x, y) + 0.01) + hopp : this.stuecke.podest!.netz.position.y + sitzt - 0.1 * UMZUGSMASS, y);
      // Wer zur Division gehört, trägt wie die Träger die Farbe des Landes. Besucher sind immer da, ihnen reicht ein Netz.
      (eigen ? this.koerper : this.leute[a.form === 'besuch' ? 0 : i % this.leute.length]).setze(m.compose(ort, q, gross), ton.set(eigen ? MAENTEL[4] : MAENTEL[(i + 1) % MAENTEL.length]));
      for (const s of [-1, 1]) this.beine.setze(m.compose(new Vector3(s * 0.026, 0.13, 0).multiply(gross).applyQuaternion(q).add(ort), q2.setFromAxisAngle(QUER, sitzt === undefined ? schritt * s * 0.6 : -1.35).premultiply(q), gross));
      if (traegt) { const [schwarm, hx, hy, hz] = traegt === 'lenkrad' ? [this.lenkraeder, 0, 0.2, 0.095] as const : [traegt === 'schild' ? this.schilder : this.rundschilder, 0.07, 0.2, 0.03] as const; schwarm.setze(m.compose(new Vector3(hx, hy, hz).multiply(traegt === 'schild' ? EINS : gross).applyQuaternion(q).add(ort), q, gross)); }
      if (dunkel && traegt && traegt !== 'schild') for (const l of LAMPEN[traegt]) lampe(ort, l);
    }
  }

  /** Ein Einzelstück wird erst gebaut, wenn es jemand braucht, und gibt seinen Speicher frei, sobald es ein anderer braucht oder niemand mehr. */
  private stelle(was: Stueck, fuer: unknown, modell: () => Modell, x = 0, y = 0): void {
    const alt = this.stuecke[was];
    if (alt && alt.fuer !== fuer) { this.gruppe.remove(alt.netz); alt.netz.geometry.dispose(); delete this.stuecke[was]; }
    if (!fuer) return;
    if (!this.stuecke[was]) { const netz = new Mesh(modell().geometrie(), was === 'podest' ? this.tuch : this.stoff); netz.castShadow = netz.receiveShadow = true; this.gruppe.add(netz); this.stuecke[was] = { netz, fuer }; }
    this.stuecke[was]!.netz.position.set(x, this.relief.gehhoehe(x, y), y);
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
