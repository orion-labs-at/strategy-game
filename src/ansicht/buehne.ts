import {
  AdditiveBlending, Color, CustomToneMapping, DirectionalLight, DoubleSide, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene,
  ShaderMaterial, SRGBColorSpace, Vector2, WebGLRenderer,
} from 'three';
import { PARTEIEN, STILLISTE, type Armeefeld, type Bauprobe, type GebaeudeTyp, type Karte, type Kundgebung, type Schauplatz, type Schnapslage, type Schnapsort, type Stadtstil, type Uebersicht, type Umzug, type Werk, type Werkbild } from '../schnittstelle';
import { Bauten } from './bauten';
import { bisZumBoden, feldAmBoden, istTreffbar } from './blick';
import { Boden, type Marke } from './boden';
import type { Kriegsauftrag } from '../feldzugsicht';
import { Kamera } from './kamera';
import type { Bauart } from './gebaeudemodelle';
import { Kriegsbild } from './krieg/kriegsbild';
import { dichteFuer, miss, neueMessung, STUFEN, type Grafikstufe, type Grafikwahl } from './grafikstufen';
import { Fundstuecke, type Kuriosbild } from './kurioses';
import { aufzuege, Leben } from './leben';
import { stimmeFarbenAb, Tageslauf, type Tagesstand } from './licht';
import { Natur } from './natur';
import { Relief } from './relief';
import { Schilder, type Kasten, type Schild } from './schilder';
import { Schnapsbilder } from './schnapsbilder';
import { studio } from './stadtfoto';
import { amGleis } from './strecken';
import { Verkehr } from './verkehr';
import { Armeebild } from './armeebild';
import { Werke } from './werke';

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
  /** Kartenebene über dem Land. `stimmung` färbt die Bezirke von Rot über Gelb nach Grün. */
  ebene?: 'stimmung' | null;
  /** false lässt es immer Tag sein. Ohne Angabe wechseln Tag und Nacht, außer das System wünscht wenig Bewegung. */
  tagnacht?: boolean;
  /** Von Fenstern verdeckte Flächen. Die Bezirksschilder weichen ihnen aus. */
  verdeckt?: readonly Kasten[];
  /** Easter Eggs auf der Karte: Name, Feld, Haus und wie oft schon draufgeklickt wurde */
  kurioses?: readonly Kuriosbild[];
  /** Verein, der gerade durch die Straßen zieht */
  umzug?: Umzug | null;
  /** Podest der Gegenseite vor der Wahl */
  kundgebung?: Kundgebung | null;
  /** Schnapsideen, die auf der Karte zu sehen sind */
  schnaps?: Schnapslage;
  /** Große Werke, fertig oder im Bau */
  werke?: readonly Werkbild[];
  /** Das Feld bei Bremen, sobald es vermessen ist */
  armee?: Armeefeld | null;
  /** Kein Fenster liegt über dem Land. Erst dann hebt die Mondrakete ab. */
  freieSicht?: boolean;
  /** Der Krieg auf der Karte. Fehlt oder null, solange nichts war */
  krieg?: Kriegsauftrag | null;
}

const KEINE: readonly Kuriosbild[] = [];
const HELLGRUEN = 0xa9ec4f, GELB = 0xf2ca55, ROT = 0xe0533f, WEISS = 0xfff6dc, BLAU = 0x7cc0ee, BRAUN = 0xd9a35c;
const TAGLICHT = new Color('#ffedcb'), MONDLICHT = new Color('#8fa9dc'), GLUT = new Color('#ff9f58'), HIMMEL = new Color('#d8e6ea'), NACHTHIMMEL = new Color('#5a74ad'), ERDLICHT = new Color('#8a7a56'), NACHTERDE = new Color('#3a4058'), FARBE = new Color();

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
  private verkehr!: Verkehr;
  private fundstuecke!: Fundstuecke;
  private schnaps!: Schnapsbilder;
  /** Entsteht mit dem ersten Auftrag, der `krieg` mitbringt */
  private kriegsbild: Kriegsbild | null = null; private kriegsstufe: Grafikstufe | null = null; private kriegsfelder: readonly number[] = [];
  private werke!: Werke;
  private armee!: Armeebild;
  /** Tageszeit, für Bilder auch von außen stellbar */
  readonly tag = new Tageslauf();
  /** Wie dunkel es gerade ist, 0 bis 1 */
  nacht = 0;
  /** So viele Leute stehen gerade vor dem Regierungssitz, höchstens 26 */
  demonstranten = 0;
  private readonly ruhig = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  /** Weiche Lichtkreise am Boden um helle Häuser, nur nachts */
  private inseln: InstancedMesh | null = null;
  private readonly inselstoff = new ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uNacht: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying float vStark; void main() { vUv = uv * 2.0 - 1.0; vStark = instanceMatrix[1].y; vec4 p = instanceMatrix * vec4(position.x, 0.0, position.y, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(p.xyz, 1.0); }',
    fragmentShader: 'varying vec2 vUv; varying float vStark; uniform float uNacht; void main() { float d = max(0.0, 1.0 - length(vUv)); gl_FragColor = vec4(vec3(1.0, 0.56, 0.2) * d * d * vStark * uNacht * 0.2, 1.0); }',
  });
  private gelaende: readonly number[] | null = null;
  private kartenstand = -1;
  private kurioses: readonly Kuriosbild[] = KEINE;
  private umzug: Umzug | null = null;
  private kundgebung: Kundgebung | null = null;
  /** Feld, auf dem das Podest gerade zu sehen ist, sonst -1 */
  private podest = -1;
  /** Felder, auf denen ein Easter Egg oder ein großes Werk steht. Bäume und Gleise machen dort Platz. */
  private eier: readonly number[] = [];
  private wuensche: readonly number[] = [];
  private wahl: Grafikwahl = 'auto';
  private messung = neueMessung();

  constructor(leinwand: HTMLCanvasElement, private readonly ebene: HTMLCanvasElement, karte: Karte) {
    stimmeFarbenAb();
    this.maler = new WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' });
    this.maler.outputColorSpace = SRGBColorSpace;
    this.maler.toneMapping = CustomToneMapping;
    this.maler.toneMappingExposure = 1.12;
    this.maler.shadowMap.enabled = true;
    this.maler.shadowMap.type = PCFShadowMap;
    this.kamera = new Kamera(karte.breite);
    this.szene.background = new Color('#22312f');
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
    this.boden?.gibFrei();
    this.bauten?.gibFrei();
    this.fundstuecke?.gibFrei();
    this.schnaps?.gibFrei();
    this.ohneKrieg();
    this.werke?.gibFrei();
    this.armee?.gibFrei();
    if (this.boden) for (const g of [this.boden.gruppe, this.natur.gruppe, this.bauten.gruppe, this.leben.gruppe, this.verkehr.gruppe, this.fundstuecke.gruppe, this.schnaps.gruppe]) {
      this.szene.remove(g);
      g.traverse(o => { if (o instanceof Mesh) o.geometry.dispose(); if (o instanceof InstancedMesh) o.dispose(); });
    }
    this.gelaende = karte.gelaende;
    this.kartenstand = -1;
    this.relief = new Relief(karte);
    this.boden = new Boden(karte, this.relief, this.maler);
    this.natur = new Natur(this.relief, this.boden.ebene);
    this.bauten = new Bauten(this.relief, farbe);
    this.leben = new Leben(this.relief, farbe);
    this.verkehr = new Verkehr(this.relief, this.bauten.licht);
    this.fundstuecke = new Fundstuecke(this.relief, karte.breite, this.bauten.licht);
    this.schnaps = new Schnapsbilder(this.relief, this.bauten.licht);
    this.werke = new Werke(this.relief, this.bauten.licht);
    this.armee = new Armeebild(this.relief, this.bauten.licht);
    this.schilder = new Schilder(this.ebene, this.kamera, this.bauten, this.leben);
    this.szene.add(this.boden.gruppe, this.natur.gruppe, this.bauten.gruppe, this.leben.gruppe, this.verkehr.gruppe, this.fundstuecke.gruppe, this.schnaps.gruppe, this.werke.gruppe, this.armee.gruppe);
  }

  /** Für Messungen beim Entwickeln */
  get aufwand(): { zuege: number; dreiecke: number; dichte: number; stufe: Grafikstufe } { const { calls, triangles } = this.maler.info.render; return { zuege: calls, dreiecke: triangles, dichte: this.maler.getPixelRatio(), stufe: this.stufe }; }

  /** Grafikstufe, die gerade gilt */
  get stufe(): Grafikstufe { return this.wahl === 'auto' ? this.messung.stufe : this.wahl; }
  /** Eine feste Stufe bleibt. `auto` beginnt bei Schön und geht herunter, wenn die Bilder dauerhaft zu langsam kommen. */
  stelleGrafik(wahl: Grafikwahl): void {
    if (wahl === this.wahl) return;
    this.wahl = wahl;
    this.messung = neueMessung();
  }

  zeichne(a: Auftrag): void {
    const { karte, lage } = a, { nr, farbe } = lage.staat;
    if (karte.gelaende !== this.gelaende) this.baueWelt(karte, farbe);
    this.passeAn(a.sekunden);
    const { natur, leben } = STUFEN[this.stufe];
    const kurioses = a.kurioses ?? KEINE, umzug = a.umzug ?? null, rede = a.kundgebung ?? null, wuensche = this.werke.wuensche(a.werke ?? [], karte);
    if (kurioses !== this.kurioses || umzug !== this.umzug || rede !== this.kundgebung || wuensche !== this.wuensche || karte.stand !== this.kartenstand) {
      const umgelegt = wuensche !== this.wuensche, eier = [...(this.kurioses = kurioses).filter(k => !k.haus).map(k => k.feld), ...(this.umzug = umzug)?.felder ?? [], ...(this.kundgebung = rede) ? [rede.feld] : [], ...karte.belegt, ...this.wuensche = wuensche];
      if (umgelegt || eier.join() !== this.eier.join()) { this.eier = eier; this.kartenstand = -1; }
    }
    const krieg = this.stelleKrieg(a), platz = this.kriegsfelder.length ? [...this.eier, ...this.kriegsfelder] : this.eier;
    if (karte.stand !== this.kartenstand || natur !== this.natur.menge) this.natur.stelle(karte, nr, natur, platz);
    if (karte.stand !== this.kartenstand) {
      this.kartenstand = karte.stand;
      this.relief.setzeBruecken(karte);
      this.verkehr.verlege(karte, platz);
      this.werke.verlege(karte, this.verkehr.gleise);
      this.boden.male(karte, lage.gebaeude, nr, farbe, this.verkehr.gleise);
    }
    // Jahreszeit: Januar ist Monat 0
    const m = (lage.zeit.monat % 12) + lage.zeit.anteil, naehe = (mitte: number, breite: number) => { const d = Math.min(Math.abs(m - mitte), 12 - Math.abs(m - mitte)); return Math.max(0, Math.min(1, (breite - d) / 1.4 + 0.5)); };
    const winter = naehe(0.4, 1.7), herbst = naehe(9.6, 1.5);
    this.boden.zeit(a.uhr, winter * 0.85, herbst * 0.8);
    this.natur.zeit(a.uhr, herbst, winter);
    const stimmung = a.ebene === 'stimmung', tag = this.tag.weiter(a.sekunden, a.spielsekunden > 0, a.tagnacht !== false && !this.ruhig?.matches && !stimmung);
    this.nacht = tag.nacht;
    this.faerbe(tag, winter, herbst);
    this.boden.zeigeStimmung(stimmung, lage.staat.bezirke, this.ruhig?.matches ? 1 : a.sekunden);
    this.bauten.licht.uGross.value = 1 + 0.75 * Math.max(0, this.kamera.weite - 0.4);
    this.bauten.gleicheAb(lage, karte, a.spielsekunden, a.uhr);
    this.verkehr.zeichne(lage, a.spielsekunden, leben, this.werke.fahrbahn);
    const weicht = (f: number): boolean => a.bauTyp ? f === a.schwebt || a.plaetze.includes(f) : this.schnaps.moment && this.schnaps.auf(f) !== null;
    this.fundstuecke.zeichne(kurioses, { kamera: this.kamera, uhr: a.uhr, sekunden: a.sekunden, ruhig: !!this.ruhig?.matches, frei: a.bauTyp ? a.schwebt : -1, weicht });
    // Eine fertige Innenstadt feiert mit Schnipseln, aber nicht mitten im Krieg.
    this.leben.beobachte(lage.gebaeude, !!this.ruhig?.matches || krieg?.lage.zustand === 1);
    this.leben.streue(a.sekunden);
    const regensburg = krieg?.lage.amGleis && !stimmung && krieg.lage.orte.find(o => o.id === 'regensburg'), halt = regensburg ? amGleis(this.verkehr.gleise, { x: regensburg.ort[0], y: regensburg.ort[1] }, karte, (x, y) => this.relief.hoehe(x, y)) : null;
    const zuege = [...aufzuege(lage, karte, umzug, leben, weicht, rede, halt), ...this.werke.leute(leben), ...this.armee.leute()], da = zuege.find(z => z.form === 'kundgebung');
    this.podest = da ? rede!.feld : -1;
    this.demonstranten = zuege.find(z => z.form === 'menge')?.zahl ?? 0;
    this.leben.zeichne(lage.traeger, [...this.bauten.schlote(lage.gebaeude), ...this.verkehr.dampf, ...krieg && !stimmung ? this.kriegsbild!.schlote : []], a.spielsekunden, winter, zuege, a.uhr, tag.nacht, leben);
    this.schnaps.zeichne({
      schnaps: a.schnaps, zwergstadt: a.schnaps?.zwerg ? lage.gebaeude.find(g => g.feld === a.schnaps!.zwerg!.feld)?.stil : null, karte, staat: nr, monat: lage.zeit.monat + lage.zeit.anteil, sekunden: a.sekunden, uhr: a.uhr, nacht: tag.nacht, ruhig: !!this.ruhig?.matches, gleise: this.verkehr.gleise,
      bauplaetze: a.bauTyp ? a.plaetze : [], eier: this.eier, frei: a.freieSicht !== false && !a.bauTyp && !stimmung, zuSehen: this.imBild,
    });
    if (krieg) { this.kriegsbild!.gruppe.visible = !stimmung; this.kriegsbild!.zeichne(krieg, a.uhr, this.kamera.weite, tag.nacht); }
    this.werke.zeichne({ werke: a.werke ?? [], karte, sekunden: a.sekunden, spielsekunden: a.spielsekunden, uhr: a.uhr, ruhig: !!this.ruhig?.matches });
    this.armee.zeichne({ armee: a.armee ?? null, karte, sekunden: a.sekunden, uhr: a.uhr, ruhig: !!this.ruhig?.matches });
    const schnitt = this.werke.schnitt();
    if (schnitt) for (const s of [-1, 1]) this.feiere(schnitt.x + s * schnitt.band * Math.cos(schnitt.winkel), schnitt.y - s * schnitt.band * Math.sin(schnitt.winkel), 0, 0.6);
    this.leuchte(tag.nacht);

    const n = karte.breite, geht = !a.probe?.grund;
    this.bauten.zeigeVorschau(a.bauTyp && a.schwebt >= 0 ? a.bauTyp : null, a.schwebt % n, Math.floor(a.schwebt / n), a.probe?.pfad ?? null, geht, karte, a.probe?.stil ?? null);
    this.boden.markiere(this.marken(a), !!a.bauTyp);
    this.beleuchte(tag);
    this.maler.render(this.szene, this.kamera.auge);
    this.schilder.zeichne(lage, karte, g => this.relief.hoehe(g.x, g.y), { auswahl: a.auswahl, sekunden: a.sekunden, stimmung, baut: !!a.bauTyp, empfohlen: a.empfohlen, verdeckt: a.verdeckt ?? [],
      hohes: [...this.schnaps.hohes(), ...this.werke.hohes(), ...this.armee.hohes(), ...da ? [{ x: da.x, y: da.y, fuss: this.relief.gehhoehe(da.x, da.y), hoehe: 0.75, breite: 0.95 }] : []], rede: da && rede!.schild ? { feld: rede!.feld, text: rede!.aufschrift, farbe: PARTEIEN[rede!.partei].farbe } : null,
      krieg: krieg && !stimmung && !a.bauTyp ? { male: c => this.kriegsbild!.schilder(c, this.kamera, krieg, a.verdeckt ?? [], a.sekunden), traegt: (x, y) => this.kriegsbild!.traegt(x, y) } : null });
    if (a.empfohlen >= 0) this.schilder.hierhin(a.empfohlen % n, Math.floor(a.empfohlen / n), a.uhr);
  }

  /** Der Krieg entsteht mit dem ersten Auftrag, der ihn mitbringt, und geht mit dem letzten. Auf einer anderen Grafikstufe wird er neu gebaut. */
  private stelleKrieg({ krieg, karte }: Auftrag): Kriegsauftrag | null {
    if (!krieg || this.kriegsstufe !== this.stufe) this.ohneKrieg();
    if (!krieg) return null;
    if (!this.kriegsbild) { this.kriegsbild = new Kriegsbild(this.relief, karte, this.bauten.licht, this.kriegsstufe = this.stufe); this.szene.add(this.kriegsbild.gruppe); }
    this.kriegsbild.stelle(krieg.lage, karte);
    if (this.kriegsbild.felder.join() !== this.kriegsfelder.join()) { this.kriegsfelder = this.kriegsbild.felder; this.kartenstand = -1; }
    return krieg;
  }
  private ohneKrieg(): void { if (!this.kriegsbild) return; this.kriegsbild.gibFrei(); this.kriegsbild = null; if (this.kriegsfelder.length) { this.kriegsfelder = []; this.kartenstand = -1; } }

  /** Liegt der Ort gut im Bild und groß genug, dass sich das Hinschauen lohnt? */
  private readonly imBild = (x: number, hoehe: number, y: number): boolean => { const k = this.kamera, p = k.aufSchirm(x, hoehe, y); return p.vorn && k.massstab > 14 && p.x > k.breite * 0.06 && p.x < k.breite * 0.94 && p.y > k.hoehe * 0.2 && p.y < k.hoehe * 0.9; };

  /** Schnipsel über einer Stadt, die gerade fertig geworden ist */
  feiere(x: number, y: number, warte: number, mass = 1): void { if (!this.ruhig?.matches) this.leben.feiere(x, y, warte, mass); }

  /** Alle kommen zusammen, jemand schneidet das Band durch, und erst danach rollen die ersten Wagen. */
  weiheEin(was: Werk): void { this.werke.weiheEin(was); }

  /** Die Mondrakete startet gerade vor den Augen des Spielers. */
  get startLaeuft(): boolean { return !!this.schnaps?.moment; }
  /** Nur ihre ersten Augenblicke. Wer später dazukommt oder zurückkommt, hat die Zündung verpasst. */
  get startBeginnt(): boolean { return !!this.schnaps?.beginnt; }
  /** Spielt den Start der Mondrakete von vorn */
  zeigeStart(): void { this.schnaps?.zeigeStart(); }
  /** Blick auf eine Schnapsidee oder null, wenn sie nicht auf der Karte steht */
  schnapsblick(was: Schauplatz): { x: number; y: number; entfernung: number } | null { return this.schnaps?.blick(was) ?? null; }
  /** Welches große Werk auf diesem Feld steht */
  werkAuf(feld: number): Werk | null { return this.werke.auf(feld); }
  /** Gehört dieses Feld zu Pflöcken, Sportplatz oder Kaserne? */
  armeeAuf(feld: number): boolean { return this.armee.auf(feld); }
  /** Was von den Schnapsideen auf diesem Feld steht */
  schnapsAuf(feld: number): Schnapsort | null { return this.schnaps?.auf(feld) ?? null; }

  /** Farben von Sonne, Mond und Himmel. Auch nachts bleibt alles gut zu erkennen. */
  private faerbe({ nacht, glut }: Tagesstand, winter: number, herbst: number): void {
    this.sonne.color.copy(TAGLICHT).lerp(FARBE.set('#dfe9f5'), winter * 0.6).lerp(FARBE.set('#ffdcae'), herbst * 0.5).lerp(GLUT, glut * 0.55).lerp(MONDLICHT, nacht);
    this.sonne.intensity = 3.2 - glut * 0.5 - nacht * 2.0;
    this.himmel.color.copy(HIMMEL).lerp(FARBE.set('#f0c9a8'), glut * 0.35).lerp(NACHTHIMMEL, nacht);
    this.himmel.groundColor.copy(ERDLICHT).lerp(NACHTERDE, nacht);
    this.himmel.intensity = 1.65 - nacht * 0.45;
    this.bauten.licht.uNacht.value = this.inselstoff.uniforms.uNacht.value = nacht;
    this.boden.dunkle(nacht);
  }

  private leuchte(nacht: number): void {
    if (this.inseln) this.inseln.visible = nacht > 0.02;
    if (nacht <= 0.02) return;
    const orte = [...this.bauten.lichter(), ...this.schnaps.lichter(), ...this.werke.lichter(), ...this.armee.lichter(), ...this.fundstuecke.lichter(), ...this.leben.lichter()];
    if (!this.inseln || this.inseln.instanceMatrix.count < orte.length) {
      if (this.inseln) { this.szene.remove(this.inseln); this.inseln.dispose(); }
      this.inseln = new InstancedMesh(new PlaneGeometry(1, 1), this.inselstoff, orte.length + 64);
      this.inseln.frustumCulled = false;
      this.inseln.renderOrder = 5;
      this.szene.add(this.inseln);
    }
    orte.forEach((o, i) => this.inseln!.setMatrixAt(i, INSEL.makeScale(3.2, o.staerke, 3.2).setPosition(o.x, o.y + 0.12, o.z)));
    this.inseln.count = orte.length;
    this.inseln.instanceMatrix.needsUpdate = true;
  }

  private marken(a: Auftrag): Marke[] {
    const marken = new Map<number, Marke>(), setze = (feld: number, farbe: number, staerke: number) => marken.set(feld, { feld, farbe, staerke });
    if (a.bauTyp) {
      for (const f of a.plaetze) setze(f, HELLGRUEN, 0.7);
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
  private beleuchte({ stand, nacht }: Tagesstand): void {
    const k = this.kamera, halb = Math.min(46, Math.max(9, k.entfernung * 0.5)), s = this.sonne, c = s.shadow.camera, raster = (halb * 2) / 1024;
    const x = Math.round(k.x / raster) * raster, y = Math.round(k.y / raster) * raster;
    s.target.position.set(x, 0, y);
    // Die Sonne wandert langsam von links nach rechts. In Schritten, damit Schatten nicht ständig flimmern.
    const w = Math.round((-0.28 + stand * 0.5 * (1 - nacht)) * 160) / 160 - Math.PI / 2 + 0.55;
    s.position.set(x + Math.sin(w) * 36, 52 - Math.abs(stand) * 10 * (1 - nacht), y + Math.cos(w) * 36);
    if (c.right !== halb) { c.left = c.bottom = -halb; c.right = c.top = halb; c.near = 5; c.far = 130; c.updateProjectionMatrix(); }
  }

  /** Fenstergröße und Grafikstufe übernehmen: Auflösung und Schattenbild. Das alte Schattenbild gibt die Grafikkarte frei. */
  private passeAn(sekunden: number): void {
    this.kamera.groesse(window.innerWidth, window.innerHeight);
    if (this.wahl === 'auto' && !document.hidden) this.messung = miss(this.messung, sekunden);
    const { stufe, sonne } = this, { schatten } = STUFEN[stufe], dichte = dichteFuer(stufe, window.devicePixelRatio);
    if (sonne.castShadow !== schatten > 0 || (schatten && sonne.shadow.mapSize.x !== schatten)) {
      sonne.castShadow = schatten > 0;
      if (schatten) sonne.shadow.mapSize.set(schatten, schatten);
      sonne.shadow.map?.dispose();
      sonne.shadow.map = null;
    }
    const groesse = this.maler.getSize(GROESSE);
    if (groesse.x !== window.innerWidth || groesse.y !== window.innerHeight || this.maler.getPixelRatio() !== dichte) {
      this.maler.setPixelRatio(dichte);
      this.maler.setSize(window.innerWidth, window.innerHeight, false);
    }
  }

  /** Feld unter der Maus oder -1. Ohne Bauauswahl zählen auch Hauswände und Dächer. */
  feldUnter(sx: number, sy: number, lage: Uebersicht, baut: boolean): number {
    if (!this.relief) return -1;
    const s = this.kamera.strahl(sx, sy), o = s.origin, r = s.direction, boden = bisZumBoden(this.relief, s);
    if (!baut) {
      let nah = boden + 0.3, treffer = -1;
      const pruefe = (feld: number, x: number, y: number, halb: number, fuss: number, hoch: number): void => {
        let von = 0, bis = nah;
        for (const [ur, ri, a, b] of [[o.x, r.x, x - halb, x + halb], [o.y, r.y, fuss, fuss + hoch], [o.z, r.z, y - halb, y + halb]]) {
          const t1 = (a - ur) / ri, t2 = (b - ur) / ri;
          von = Math.max(von, Math.min(t1, t2)); bis = Math.min(bis, Math.max(t1, t2));
        }
        if (von < bis) { nah = von; treffer = feld; }
      };
      for (const g of lage.gebaeude) pruefe(g.feld, g.x, g.y, 0.45, this.relief.hoehe(g.x, g.y), g.bau ? 0.6 : Math.min(1, this.bauten.hoehe(g)));
      for (const w of [...this.werke.hohes(), ...this.armee.hohes()]) if (w.feld >= 0) pruefe(w.feld, w.x, w.y, w.breite / 2, w.fuss, w.hoehe);
      // Was von einem Easter Egg zu sehen ist, gehört zu dessen Feld, auch wenn dahinter schon das nächste liegt.
      const ei = this.fundstuecke.unter(s, Math.min(nah, boden));
      if (ei >= 0 || treffer >= 0) return ei >= 0 ? ei : treffer;
    }
    return feldAmBoden(this.relief, s, boden);
  }

  /** Steht auf diesem Feld das Podest der Gegenseite, und ist es zu sehen? */
  redetAuf(feld: number): boolean { return feld >= 0 && feld === this.podest; }

  /** Schild unter der Maus */
  schildUnter(sx: number, sy: number): Schild | null { return this.schilder?.unter(sx, sy) ?? null; }
  /** Ort oder Gruppe des Kriegs unter der Maus */
  kriegUnter(x: number, y: number): { ort: number; gruppe: number | null } | null { return this.kriegsbild?.treffer(x, y) ?? null; }

  /** Lässt sich dieses Feld anklicken, wenn die Kamera aus dieser Entfernung darauf schaut? */
  treffbar(feld: number, entfernung: number): boolean {
    const n = this.relief?.breite;
    return !n || istTreffbar(this.relief, this.kamera.dort(feld % n, Math.floor(feld / n), entfernung), feld);
  }
}

const GROESSE = new Vector2(), INSEL = new Matrix4();

/** Name eines Bildes: der Typ, bei Wohnhäusern der höheren Stufen mit Zahl, etwa `wohnhaus:3` */
export type Bildname = GebaeudeTyp | `wohnhaus:${number}` | `stadtkern:${Stadtstil}` | `wohnhaus:${number}:${Stadtstil}`;
/** Lässt sich wie eine Karte nach Typen lesen und kennt dazu die Bilder der Wohnstufen und der beiden Stadtbilder. */
export type Bilder = Map<GebaeudeTyp, HTMLCanvasElement> & { get(name: Bildname): HTMLCanvasElement | undefined };
const BILDART: Partial<Record<GebaeudeTyp, Bauart>> = { sitz: { stufe: 1, variante: 1 }, ruine: { stufe: 1, variante: 2 } };

/** Kleine Bilder der 3D-Modelle für Baumenü und Auskunft. Werden einmal beim Start aufgenommen. Von `wohnhaus` gibt es jede Stufe, auch im alten und neuen Stil, ebenso von `stadtkern`. */
export function fotografiere(typen: readonly GebaeudeTyp[], farbe: string, breite: number, hoehe: number): Bilder {
  const { szene, bauten, knipse, ende } = studio(farbe, TAGLICHT, breite, hoehe), kamera = new PerspectiveCamera(20, breite / hoehe, 0.5, 20), bilder = new Map<Bildname, HTMLCanvasElement>();
  const liste: [Bildname, GebaeudeTyp, Bauart][] = typen.map(t => [t, t, BILDART[t] ?? { stufe: 1, variante: 0 }]);
  if (typen.includes('wohnhaus')) liste.push(['wohnhaus:2', 'wohnhaus', { stufe: 2, variante: 0 }], ['wohnhaus:3', 'wohnhaus', { stufe: 3, variante: 0 }]);
  if (typen.includes('stadtkern')) for (const stil of STILLISTE) {
    liste.push([`stadtkern:${stil}`, 'stadtkern', { stufe: 1, variante: 0, stil }]);
    for (const stufe of [1, 2, 3]) liste.push([`wohnhaus:${stufe}:${stil}`, 'wohnhaus', { stufe, variante: 0, stil }]);
  }
  for (const [name, typ, art] of liste) {
    const form = bauten.form(typ, art), haus = new Mesh(form.netz, bauten.stoff), h = Math.min(1.7, form.hoehe);
    haus.castShadow = haus.receiveShadow = true;
    const teile = form.teile.map(t => { const m = new Mesh(t.netz, bauten.stoff); m.position.set(...t.ort); m.castShadow = true; return m; });
    szene.add(haus, ...teile);
    kamera.position.set(2.05, 1.95 + h * 0.3, 2.55);
    kamera.position.multiplyScalar(0.8 + h * 0.36);
    kamera.lookAt(0, h * 0.44 - 0.04, 0);
    bilder.set(name, knipse(kamera));
    szene.remove(haus, ...teile);
  }
  ende();
  return bilder as unknown as Bilder;
}
