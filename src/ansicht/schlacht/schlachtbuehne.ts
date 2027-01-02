import { BufferAttribute, BufferGeometry, Color, CustomToneMapping, DirectionalLight, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap, Plane, PlaneGeometry, Quaternion, Scene, SRGBColorSpace, Vector3, WebGLRenderer, type Material, type Object3D, type Texture } from 'three';
import { deckung, granaten, REICHWEITE, SCHLACHTBILD, sichtfeld, STADTBILDER, stadtansicht, stadtzustand, verbandsansichten, viertelstaende, VORRAT, zeitleiste, zone, type Ereignis, type Punkt, type Schlacht, type Seite, type Stadtansicht, type Stadtbild, type Stadtzustand, type Verbandsansicht } from '../../schlachtsicht';
import { gueterwagen, lokomotive, personenwagen } from '../fahrzeuge';
import { dichteFuer, STUFEN, type Grafikstufe } from '../grafikstufen';
import { Kamera } from '../kamera';
import { stimmeFarbenAb } from '../licht';
import { streu } from '../relief';
import type { Kasten } from '../schilder';
import { bodenbild, kartenpapier, land, ufer, wasserform, wasserstoff } from './grund';
import { landboden, landkarte, landufer, umland, weitesWasser } from './landgrund';
import type { Stufe } from './haeuser';
import { Heer, Reihe, type Salve } from './heer';
import { Schlachtschilder, type Pfeil, type Schilderlage } from './schlachtschilder';
import { brueckenlage, brueckennummer, stuecke } from './stadtaufbau';
import { barrikadenplatz, begehbar, FELD, Grundriss, stadtteile } from './stadtbild';
import { Stadtnetz } from './stadtnetz';
import { Sichtschleier, stadtstoff } from './stadtstoff';
import { barrikade, haufen } from './truppen';
import { gondel, RAD, riesenrad } from './wahrzeichen';
import { Wirkung } from './wirkung';

export type { Pfeil } from './schlachtschilder';
export interface Schlachtauftrag {
  schlacht: Schlacht; wir: Seite;
  /** 0 bis 1 zwischen dem letzten und dem nächsten Regelschritt, `vorher` bis `lage` */
  rest: number;
  /** Laufende Uhr des Gefechts in Sekunden (steht in der Pause) und Uhr der Seite für ruhige Schmuckbewegung */
  sekunden: number; uhr: number;
  auswahl: readonly number[];
  /** Verband, Barrikadenstelle oder Feld unter dem Zeiger, für Hervorhebung */
  zeiger?: { verband?: number; stelle?: number; feld?: number } | null;
  pfeil?: Pfeil | null;
  /** Wege, die der Plan vorsieht, in Feldern. Sie liegen blass unter allem anderen. */
  vorhaben?: readonly (readonly Punkt[])[];
  /** Rahmen in Bildpunkten der Leinwand (CSS-Pixel): x, y, breit, hoch */
  rahmen?: readonly [number, number, number, number] | null;
  zeigt?: 'aufstellung' | 'deckung' | 'reichweite' | null;
  /** Ein Verband, der gerade beim Aufstellen gezogen wird */
  zieht?: { nr: number; feld: number; geht: boolean } | null;
  /** Felder der Bedienung in Bildpunkten, x und y sind die Mitte. Schilder weichen ihnen aus. */
  belegt?: readonly Kasten[];
  /** `prefers-reduced-motion` oder Einstellung */
  ruhig: boolean;
}
/** `raucht` heißt: keine Flammen, nur eine Säule, etwa über dem rußigen Dom oder der gesprengten Brücke */
interface Brand { haus: number; x: number; y: number; z: number; ab: number; dauer: number; kraft: number; raucht: boolean }
const HOCH = new Vector3(0, 1, 0), EINS = new Vector3(1, 1, 1), BODEN = new Plane(HOCH, 0), M = new Matrix4();

/** Die Stadt im Gefecht als Modell auf dem Kartentisch. Liest nur `schlachtsicht.ts`, entscheidet nichts und zeigt nie mehr, als die eigene Seite weiß. */
export class Schlachtbuehne {
  readonly leinwand: HTMLCanvasElement;
  readonly blick: { schiebe(dx: number, dy: number): void; drehe(dx: number): void; zoome(schritte: number, x: number, y: number): void; /** `nah`: so weit heran, dass man die Leute kämpfen sieht */ fahreZu(ort: Punkt, sofort?: boolean, nah?: boolean): void; zuAnfang(): void; ausschnitt(): Punkt[] };
  readonly zaehler = { aufrufe: 0, dreiecke: 0 };

  private readonly maler: WebGLRenderer; private readonly szene = new Scene(); private readonly kamera: Kamera; private readonly sonne = new DirectionalLight('#ffe6bf', 3.25);
  private readonly stadt: Stadtansicht; private readonly bild: Stadtbild; private readonly g: Grundriss; private readonly netz: Stadtnetz;
  private readonly schleier: Sichtschleier; private readonly schilder: Schlachtschilder; private readonly flach: HTMLCanvasElement; private readonly heer: Heer; private readonly wirkung: Wirkung;
  private readonly wasser = { value: 0 }; private readonly rad = new Mesh(); private readonly gondeln: InstancedMesh; private readonly radort: { x: number; z: number; w: number } | null; private readonly zug = new Mesh(); private readonly schutt: Reihe; private readonly sperren: Reihe; private zone: Mesh | null = null; private grenze: Punkt[] = [];
  private readonly grafik: Grafikstufe; private dichte = 1;

  /** Stand im Bild, dahinter der Stand der Regeln: Ein Haus wechselt erst, wenn die Staubwolke es verdeckt. */
  private readonly gezeigt: Stufe[]; private readonly fest: ReadonlySet<number>; private readonly faellig = new Map<number, { stufe: Stufe; um: number }>(); private frei: Uint8Array;
  private zustand: Stadtzustand; private verbaende: Verbandsansicht[] = []; private takt = -1; private sichtUm = -1; private letzte: { sekunden: number; uhr: number } | null = null;
  private braende: Brand[] = []; private wolken: { x: number; z: number; ab: number; gross: number }[] = []; private trichter: { x: number; z: number; ab: number; nr: number; nass: boolean }[] = []; private salven: Salve[] = []; private zugAb: number | null = null; private nummer = 0;

  /** `tagnacht` ist für später verabredet: Das Gefecht spielt immer am Tag. `schrift` ist ein Faktor um 1. */
  constructor(wurzel: HTMLElement, k: Schlacht, private readonly wir: Seite, wahl: { grafik: Grafikstufe; tagnacht?: boolean; schrift: number }) {
    stimmeFarbenAb();
    const S = STUFEN[this.grafik = wahl.grafik], stadt = this.stadt = stadtansicht(k), bild = this.bild = STADTBILDER[k.stadt] ?? Object.values(STADTBILDER)[0], ids = stadt.viertel.map(v => Object.keys(bild.viertel).find(id => id === v.name.toLowerCase()) ?? Object.keys(bild.viertel)[0]);
    const blatt = (): HTMLCanvasElement => { const l = document.createElement('canvas'); l.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; wurzel.append(l); return l; };
    this.leinwand = blatt(); this.leinwand.style.touchAction = 'none'; this.flach = blatt(); this.flach.style.pointerEvents = 'none'; this.flach.setAttribute('aria-hidden', 'true');
    const maler = this.maler = new WebGLRenderer({ canvas: this.leinwand, antialias: true, powerPreference: 'high-performance' });
    maler.outputColorSpace = SRGBColorSpace; maler.toneMapping = CustomToneMapping; maler.toneMappingExposure = 1.12; maler.shadowMap.enabled = S.schatten > 0; maler.shadowMap.type = PCFShadowMap; maler.shadowMap.autoUpdate = wahl.grafik === 'schoen'; maler.info.autoReset = false;

    const g = this.g = new Grundriss(stadt, bild.krumm, !!bild.land), { B, T } = g, szene = this.szene; szene.background = new Color('#22312f');
    this.kamera = new Kamera(B, { tief: T, min: SCHLACHTBILD.nah, max: SCHLACHTBILD.fern });
    // Die Sonne steht hinter dem Spieler, sonst sähe eine Seite nur Schattenwände.
    const seite = wir ? 1 : -1, sonne = this.sonne; sonne.position.set(B / 2 - 26 * seite, 40, T / 2 + 17 * seite); sonne.target.position.set(B / 2, 0, T / 2); Object.assign(sonne.shadow.camera, { left: -21, right: 21, top: 19, bottom: -19, near: 5, far: 110 }); sonne.shadow.bias = -0.0006; sonne.shadow.normalBias = 0.025; sonne.castShadow = S.schatten > 0; if (S.schatten) sonne.shadow.mapSize.setScalar(S.schatten === 2048 ? 3072 : 1536);
    szene.add(sonne, sonne.target, new HemisphereLight('#d3e2ea', '#8a7a56', 1.5));
    const tisch = new Mesh(new PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#33443f', roughness: 1 })); tisch.position.set(B / 2, -1.72, T / 2); szene.add(tisch, kartenpapier(g, bild.land && ((c, rahmen) => landkarte(c, g, bild, rahmen))));

    // Stadt
    this.schleier = new Sichtschleier(stadt.breite, stadt.hoehe, FELD); this.zustand = stadtzustand(k, wir); this.gezeigt = [...this.zustand.haeuser, this.brueckenstufe()]; this.frei = begehbar(g, this.zustand.haeuser, this.zustand.bruecke !== 'weg');
    const teil = stadtstoff(this.schleier, 'teil'), mauer = stadtstoff(this.schleier, 'stadt'), netzliste = stuecke(g, stadtteile(g, bild, ids, S.natur), bild.gerade);
    this.fest = new Set(netzliste.filter(s => s.russig).map(s => s.haus)); this.netz = new Stadtnetz(g, netzliste, this.gezeigt);
    for (const f of this.netz.formen) { const m = new Mesh(f, mauer); m.receiveShadow = true; szene.add(m); }
    if (S.schatten) { // Nur für das Schattenbild: Im eigentlichen Bild wird diese Form übersprungen.
      const f = this.netz.schatten, m = new Mesh(f, new MeshBasicMaterial()); m.castShadow = true; m.frustumCulled = false; f.setDrawRange(0, -1); m.onBeforeShadow = () => f.setDrawRange(0, Infinity); m.onAfterShadow = () => f.setDrawRange(0, -1); szene.add(m);
    }
    const auf = bild.land, kai = new Mesh(auf ? landufer(g, bild) : ufer(g), teil), fein = wahl.grafik === 'einfach' ? 24 : 34; kai.receiveShadow = true;
    szene.add(land((auf ? landboden : bodenbild)(g, bild, ids, fein), g, stadtstoff(this.schleier, 'boden')), kai, new Mesh(auf ? weitesWasser(g, auf.umland, wasserform(g)) : wasserform(g), wasserstoff(this.wasser)));
    if (auf) { const rund = new Mesh(umland(g, bild, S.natur), teil); rund.receiveShadow = true; szene.add(rund); }

    // Riesenrad und Zug
    const r = bild.schmuck.find(([art]) => art === 'radgestell'), wirft = wahl.grafik === 'schoen'; this.radort = r ? ((): { x: number; z: number; w: number } => { const [x, z] = g.lege(r[1], r[2]); return { x, z, w: (r[3] ?? 0) * Math.PI / 2 }; })() : null;
    this.gondeln = new InstancedMesh(gondel().geometrie(), teil, RAD.n); this.gondeln.frustumCulled = false; this.gondeln.castShadow = wirft;
    if (this.radort) { this.rad.geometry.dispose(); this.rad.geometry = riesenrad().geometrie(); this.rad.material = teil; this.rad.castShadow = wirft; this.rad.position.set(this.radort.x, RAD.hoch, this.radort.z); szene.add(this.rad, this.gondeln); }
    this.zug.geometry.dispose(); this.zug.geometry = zugform(); this.zug.material = teil; this.zug.castShadow = wirft; this.zug.receiveShadow = true; this.zug.visible = false; szene.add(this.zug);

    this.wirkung = new Wirkung(S.leben); this.heer = new Heer(g, teil, wirft, this.wirkung); szene.add(this.wirkung.gruppe, this.heer.gruppe);
    this.schutt = new Reihe(szene, haufen().geometrie(), VORRAT.schutt, teil, wirft); this.sperren = new Reihe(szene, barrikade().geometrie(), 12, teil, wirft);
    this.schilder = new Schlachtschilder(this.flach, this.kamera, g, wahl.schrift || 1);

    const kamera = this.kamera, mitte = this.anfang(k);
    const zuAnfang = (): void => { kamera.richteAus(true); if (!wir) kamera.drehung += Math.PI; kamera.dreheUm(wir ? 0 : Math.PI); this.springe(mitte, true, SCHLACHTBILD.start); };
    this.blick = {
      schiebe: (dx, dy) => kamera.schiebe(dx, dy), drehe: dx => kamera.dreheUm(dx * 0.006), zoome: (schritte, x, y) => kamera.zoome(1.16 ** schritte, x, y),
      fahreZu: (ort, sofort = false, nah = false) => this.springe(ort, sofort, Math.min(kamera.entfernung, nah ? SCHLACHTBILD.dabei : SCHLACHTBILD.start)), zuAnfang, ausschnitt: () => { const { clientWidth: b, clientHeight: h } = this.leinwand; return [[0, 0], [b, 0], [b, h], [0, h]].map(([x, y]) => this.boden(x, y)).filter(p => p !== null); },
    };
    this.groesse(); zuAnfang(); kamera.aktualisiere(1, true);
  }

  private brueckenstufe(): Stufe { return this.zustand.bruecke === 'weg' ? 2 : this.zustand.bruecke === 'geladen' ? 1 : 0; }
  private springe(ort: Punkt, sofort: boolean, weit: number): void { const [x, z] = this.g.lege(...ort); this.kamera.fahreZu(x, z, weit, sofort); }
  /** Zwischen den eigenen Leuten und der Mitte der Stadt, damit das Ziel mit im Bild liegt */
  private anfang(k: Schlacht): Punkt {
    const eigene = verbandsansichten(k, this.wir).filter(v => v.deiner), n = eigene.length || 1, x = eigene.reduce((s, v) => s + v.lage[0], 0) / n, y = eigene.reduce((s, v) => s + v.lage[1], 0) / n;
    return [x * 0.6 + this.stadt.breite * 0.2, y * 0.45 + this.stadt.hoehe * 0.27];
  }

  groesse(): void {
    const e = this.leinwand.parentElement, b = Math.max(1, e?.clientWidth ?? innerWidth), h = Math.max(1, e?.clientHeight ?? innerHeight); this.dichte = dichteFuer(this.grafik, devicePixelRatio);
    this.maler.setPixelRatio(this.dichte); this.maler.setSize(b, h, false); this.kamera.groesse(b, h); this.schilder.groesse(b, h, Math.min(2, devicePixelRatio || 1));
  }

  /* ---------- Zeiger ---------- */

  treffer(x: number, y: number): { feld: number | null; ort: Punkt | null; verband: number | null; stelle: number | null } {
    const ort = this.boden(x, y), nr = ort ? this.g.nummer(...ort) : -1, innen = !!ort && nr >= 0; const zeichen = this.schilder.stelleUnter(x, y); let verband = zeichen === null ? this.schilder.verbandUnter(x, y) : null;
    if (verband === null && zeichen === null) { let best = Math.max(26, this.kamera.massstab * 0.75); for (const v of this.verbaende) { const q = this.schirm(v.lage), d = Math.hypot(q.x - x, (q.y - y) * 1.25); if (q.vorn && d < best) { best = d; verband = v.nr; } } }
    const stelle = zeichen !== null ? this.stadt.stellen.find(s => s.nr === zeichen) : innen ? this.stadt.stellen.find(s => s.felder.some(f => Math.hypot(f[0] - ort[0], f[1] - ort[1]) < 0.85)) : undefined;
    return { feld: innen ? nr : null, ort: innen ? ort : null, verband, stelle: stelle?.nr ?? null };
  }
  /** Ort am Boden unter einem Bildpunkt. Die Greifebene der Kamera liegt für die Hügel der Landkarte höher, das wäre hier ein halbes Feld daneben. */
  private boden(x: number, y: number): Punkt | null { const p = this.kamera.strahl(x, y).intersectPlane(BODEN, new Vector3()); return p && this.g.feld(p.x, p.z); }
  private schirm(o: Punkt, hoch = 0.2): { x: number; y: number; vorn: boolean } { const [x, z] = this.g.lege(...o); return this.kamera.aufSchirm(x, hoch, z); }
  imRahmen([x, y, w, h]: readonly [number, number, number, number]): number[] {
    const l = Math.min(x, x + w), r = Math.max(x, x + w), o = Math.min(y, y + h), u = Math.max(y, y + h), drin = (q: { x: number; y: number } | null): boolean => !!q && q.x >= l && q.x <= r && q.y >= o && q.y <= u;
    return this.verbaende.filter(v => v.deiner && v.haltung !== 'ergeben' && (drin(this.schirm(v.lage)) || drin(this.schilder.schildVon(v.nr)))).map(v => v.nr);
  }

  /* ---------- Ereignisse ---------- */

  ereignisse(liste: readonly Ereignis[], sekunden: number): void {
    for (const e of liste) {
      if (e.art === 'salve') { if (e.womit !== 'infanterie') this.salven.push({ womit: e.womit, wo: e.wo, auf: e.auf, sekunde: sekunden }); }
      else if (e.art === 'abschuss') { if (e.wo) this.salven.push({ womit: 'artillerie', wo: e.wo, auf: null, sekunde: sekunden }); }
      else if (e.art === 'einschlag') { const nr = ++this.nummer, [x, z] = this.g.lege(e.wo[0] + (streu(nr, 1, 5) - 0.5) * 0.5, e.wo[1] + (streu(nr, 2, 5) - 0.5) * 0.5);
        this.trichter = this.trichter.filter(t => sekunden - t.ab < 8 || Math.hypot(t.x - x, t.z - z) > 0.42); // Ein neuer Trichter ersetzt den alten an dieser Stelle, sonst wird der Platz schwarz
        this.trichter.push({ x, z, ab: sekunden, nr, nass: '~='.includes(this.g.zeichen(...e.wo) || '-') }); }
      else if (e.art === 'einsturz' && e.was !== 'haus') { // Häuser meldet der Stand der Stadt, das trifft auch die nur beschädigten
        const orte = e.was === 'barrikade' ? this.stadt.stellen[e.nr].felder : this.stadt.bruecke.map((f): Punkt => [f % this.stadt.breite, Math.floor(f / this.stadt.breite)]);
        orte.forEach((o, i) => { const [x, z] = this.g.lege(...o); this.wolken.push({ x, z, ab: sekunden + i * 0.04, gross: 0.7 }); if (e.was === 'bruecke' && i % 2 === 0) this.trichter.push({ x, z, ab: sekunden + i * 0.09, nr: ++this.nummer, nass: true }); });
        if (e.was === 'bruecke') { const b = brueckenlage(this.g), [x, z] = this.g.biege(b.u * FELD, b.v * FELD); this.wolken.push({ x, z, ab: sekunden, gross: 2.1 }); this.braende.push({ haus: -1, x, y: 0, z, ab: sekunden, dauer: 40, kraft: 0.6, raucht: true }); }
      } else if (e.art === 'funk' && e.meldung.art === 'entsatz') this.zugAb = sekunden;
    }
  }

  /** Vergleicht, was zu sehen ist, mit dem Stand der Regeln. Ein Haus fällt im Staub, eine frisch geladene Stadt steht einfach da. */
  private pruefeStadt(sekunden: number, sofort: boolean): void {
    const soll = [...this.zustand.haeuser, this.brueckenstufe()]; let neu = false;
    soll.forEach((stufe, nr) => {
      const alt = this.faellig.get(nr)?.stufe ?? this.gezeigt[nr]; if (stufe === alt) return;
      if (sofort || stufe < alt || nr === brueckennummer(this.g) && stufe === 1) { this.faellig.delete(nr); this.gezeigt[nr] = stufe; this.netz.setze(nr, stufe); neu = true; return; }
      this.faellig.set(nr, { stufe, um: sekunden + SCHLACHTBILD.tausch }); const h = this.stadt.haeuser[nr]; if (!h) return;
      const [x, z] = this.g.lege(h.x + h.breit / 2 - 0.5, h.y + h.tief / 2 - 0.5), gross = 0.55 + 0.32 * Math.sqrt(h.felder.length); this.wolken.push({ x, z, ab: sekunden, gross: gross * (stufe === 2 ? 1.5 : 0.95) });
      const fest = this.fest.has(nr); this.braende = this.braende.filter(b => b.haus !== nr); this.braende.push({ haus: nr, raucht: fest, x: x + (streu(nr, 4, 1) - 0.5) * 0.3, y: fest ? 0.8 : stufe === 2 ? 0.12 : 0.62, z: z + (streu(nr, 5, 1) - 0.5) * 0.3, ab: sekunden + 0.5, dauer: SCHLACHTBILD.brand[0] + streu(nr, 6, 2) * (SCHLACHTBILD.brand[1] - SCHLACHTBILD.brand[0]), kraft: Math.min(1, (stufe === 2 ? 0.55 : 0.4) + 0.06 * h.felder.length) });
      if (this.braende.length > SCHLACHTBILD.braende) this.braende.shift();
    });
    for (const [nr, f] of this.faellig) if (sekunden >= f.um || sofort) { this.faellig.delete(nr); this.gezeigt[nr] = f.stufe; this.netz.setze(nr, f.stufe); neu = true; }
    if (neu) { this.frei = begehbar(this.g, this.gezeigt, this.gezeigt[brueckennummer(this.g)] !== 2); this.maler.shadowMap.needsUpdate = true; }
  }

  /* ---------- Ein Bild ---------- */

  zeichne(a: Schlachtauftrag): void {
    const { schlacht: k, sekunden: t, ruhig } = a, { g, wirkung, heer } = this, erstes = !this.letzte || t < this.letzte.sekunden - 0.01 || t - this.letzte.sekunden > 4, vergangen = erstes ? 0 : Math.max(0, t - this.letzte!.sekunden), echt = this.letzte ? Math.min(0.25, Math.max(0, a.uhr - this.letzte.uhr)) : 0; this.letzte = { sekunden: t, uhr: a.uhr };
    if (erstes) { this.braende = []; this.wolken = []; this.trichter = []; this.salven = []; const m = zeitleiste(k, this.wir).find(m => m.art === 'entsatz'); this.zugAb = m && m.sekunde <= t ? m.sekunde - 60 : null; }
    if (k.takt !== this.takt || erstes) { this.takt = k.takt; this.zustand = stadtzustand(k, this.wir); } this.pruefeStadt(t, erstes);
    this.verbaende = verbandsansichten(k, this.wir);
    const ordnet = k.phase === 'aufstellung'; if (erstes || Math.abs((ordnet ? a.uhr : t) - this.sichtUm) >= 0.5) { this.sichtUm = ordnet ? a.uhr : t; this.schleier.setze(sichtfeld(k, this.wir), erstes || ruhig); } this.schleier.werte.uSchleier.value = k.phase === 'ende' ? 0.35 : 1; this.schleier.weiter(echt);
    this.kamera.aktualisiere(echt, ruhig);

    const schmuck = ruhig ? 0 : a.uhr; this.wasser.value = schmuck; this.dreheRad(ruhig ? 0.3 : a.uhr * 0.03);
    wirkung.beginne(); this.fahreZug(t, ruhig);
    // Reihenfolge ist Rang: Ist der Vorrat voll, fehlt zuerst Staub, nie eine Rauchsäule.
    const still = (n: number): number => ruhig ? n : t + n;
    this.braende = this.braende.filter(b => t < b.ab + b.dauer + 30);
    for (const b of this.braende) { const s = t - b.ab; if (s < 0) continue; const kraft = b.kraft * Math.min(1, 0.35 + s / 4); if (s < b.dauer && b.raucht) wirkung.saeule(b.x, b.y, b.z, still(b.x), kraft, 0.75); else if (s < b.dauer) wirkung.brand(b.x, b.y, b.z, still(b.x), kraft * Math.min(1, (b.dauer - s) / 12 + 0.3), ruhig); else wirkung.saeule(b.x, b.y, b.z, still(b.x), kraft * 0.5 * (1 - (s - b.dauer) / 30), 0.35, 2.6); }
    this.wolken = this.wolken.filter(w => t < w.ab + 6); for (const w of this.wolken) if (t >= w.ab) wirkung.wolke(w.x, w.z, t - w.ab, w.gross, Math.floor(w.x * 31), ['#a59682', '#cdbd9f'], 3.4);
    if (this.trichter.length > 90) this.trichter.splice(0, this.trichter.length - 90);
    this.trichter.forEach((e, i) => { const s = t - e.ab; if (s < 0) return; if (!e.nass) wirkung.trichter(e.x, e.z, 0.24 + 0.14 * streu(e.nr, 3, 5), i); wirkung.einschlag(e.x, e.z, s, 0.75 + 0.3 * streu(e.nr, 4, 5), e.nr, ruhig, e.nass); });
    this.stadt.haeuser.forEach(h => { const s = this.gezeigt[h.nr]; if (s) { const [x, z] = g.lege(h.x + h.breit / 2 - 0.5, h.y + h.tief / 2 - 0.5); wirkung.truemmerfleck(x, z, (s === 2 ? 0.62 : 0.4) + 0.2 * Math.sqrt(h.felder.length)); } });

    for (const f of this.zustand.schutt) { const x = f % this.stadt.breite, y = Math.floor(f / this.stadt.breite), [X, Z] = g.lege(x + (streu(f, 1, 9) - 0.5) * 0.3, y + (streu(f, 2, 9) - 0.5) * 0.3); this.schutt.setze(X, 0, Z, f * 1.7, 0.9 + 0.35 * streu(f, 3, 9)); } this.schutt.fertig();
    for (const b of this.zustand.barrikaden) for (const o of barrikadenplatz(g, this.stadt.stellen[b.stelle].felder)) { const [X, Z] = g.lege(o.x, o.y); this.sperren.setze(X, 0, Z, (o.quer ? 0 : Math.PI / 2) + g.dreh(o.x, o.y), 0.95, '#ffffff', 0, undefined, 0.45 + 0.6 * b.heil / 100); } this.sperren.fertig();
    // Wo eigene Granaten gleich fallen, zieht sich ein Kreis zusammen. Fremde sagt niemand an.
    for (const f of granaten(k, this.wir)) { const noch = f.in - a.rest * 0.25; if (noch > 0 && noch <= 1.5) heer.ziel([f.feld % this.stadt.breite, Math.floor(f.feld / this.stadt.breite)], noch / 1.5); }
    heer.zeichne(this.verbaende, this.salven, { rest: a.rest, sekunden: t, vergangen, ruhig, frei: this.frei, auswahl: a.auswahl, zeiger: a.zeiger?.verband ?? -1, zieht: a.zieht, stellt: ordnet }); this.salven = this.salven.filter(s => t - s.sekunde < 1);
    wirkung.ende();
    this.zeigeZone(k, a.zeigt === 'aufstellung');

    const { info } = this.maler; info.reset(); this.maler.render(this.szene, this.kamera.auge); this.netz.erledigt(); this.zaehler.aufrufe = info.render.calls; this.zaehler.dreiecke = info.render.triangles;
    this.schilder.zeichne(this.schilderlage(k, a, erstes || ruhig ? 1 : 1 - Math.exp(-echt * 9), ruhig ? 1 / 30 : echt));
  }

  private schilderlage(k: Schlacht, a: Schlachtauftrag, eile: number, vergangen: number): Schilderlage {
    const gewaehlt = this.verbaende.filter(v => a.auswahl.includes(v.nr)), rohr = gewaehlt.find(v => v.art === 'artillerie') ?? gewaehlt[0], b = this.stadt.breite, zeigt = a.zeigt ?? null, fokus = a.zieht?.feld ?? a.zeiger?.feld ?? (gewaehlt[0] ? Math.round(gewaehlt[0].lage[1]) * b + Math.round(gewaehlt[0].lage[0]) : -1);
    const stehen = new Set(this.zustand.barrikaden.map(s => s.stelle));
    return {
      // Zwischen zwei Schritten der Regeln wandern die Schilder so weich wie die Figuren.
      verbaende: this.verbaende.map(v => ({ ...v, lage: [v.vorher[0] + (v.lage[0] - v.vorher[0]) * a.rest, v.vorher[1] + (v.lage[1] - v.vorher[1]) * a.rest] })), belegt: a.belegt, eile, vergangen, viertel: viertelstaende(k, this.wir).map(v => ({ ...v, mitte: this.stadt.viertel[v.nr].mitte })), auswahl: a.auswahl, zeiger: a.zeiger?.verband ?? -1, pfeil: a.pfeil ?? null, vorhaben: a.vorhaben ?? [], rahmen: a.rahmen ?? null, zieht: a.zieht ?? null,
      reichweite: rohr && (zeigt === 'reichweite' || zeigt === 'aufstellung' && rohr.art === 'artillerie') ? { ort: a.zieht?.nr === rohr.nr ? [a.zieht.feld % b, Math.floor(a.zieht.feld / b)] : rohr.lage, weit: REICHWEITE[rohr.art], name: rohr.name } : null,
      schilde: (zeigt === 'deckung' || a.zieht) && fokus >= 0 ? this.schilde(k, fokus) : [],
      stellen: zeigt === 'aufstellung' && this.wir === 1 ? this.stadt.stellen.map(s => ({ nr: s.nr, ort: s.felder[Math.floor(s.felder.length / 2)], name: s.name, steht: stehen.has(s.nr), hell: a.zeiger?.stelle === s.nr })) : [], grenze: zeigt === 'aufstellung' ? this.grenze : null,
    };
  }
  /** Die besten Orte im Umkreis, je Haus einer */
  private schilde(k: Schlacht, fokus: number): { ort: Punkt; wert: number }[] {
    const b = this.stadt.breite, x = fokus % b, y = Math.floor(fokus / b), liste: { ort: Punkt; wert: number; d: number }[] = [], dazu = (ort: Punkt, f: number): void => { const d = Math.hypot(ort[0] - x, ort[1] - y), wert = d < 6 ? deckung(k, this.wir, f) : 0; if (wert) liste.push({ ort, wert, d }); };
    for (const h of this.stadt.haeuser) dazu([h.x + h.breit / 2 - 0.5, h.y + h.tief / 2 - 0.5], h.felder[0]); for (const s of this.zustand.barrikaden) for (const f of this.stadt.stellen[s.stelle].felder) dazu(f, f[1] * b + f[0]); for (const f of this.zustand.schutt) dazu([f % b, Math.floor(f / b)], f);
    return liste.sort((p, q) => q.wert - p.wert || p.d - q.d).slice(0, 16);
  }

  /** Eigene Aufstellungszone: ein heller Schimmer am Boden mit Strichen am Rand. Entsteht erst, wenn sie gebraucht wird. */
  private zeigeZone(k: Schlacht, an: boolean): void {
    if (this.zone) this.zone.visible = an; if (!an || this.zone) return;
    const { g } = this, { breite: b, hoehe: h } = this.stadt, z = zone(k, this.wir), drin = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < b && y < h && !!z[y * b + x], nass = (x: number, y: number): boolean => x < 0 || y < 0 || x >= b || y >= h || '~='.includes(g.zeichen(x, y)), pos: number[] = [], deck: number[] = [], farbe = new Color('#5fa8e6');
    const platte = (u0: number, v0: number, u1: number, v1: number, hoch: number, a: number): void => { for (const [i, j] of [[u0, v1], [u1, v1], [u1, v0], [u0, v1], [u1, v0], [u0, v0]]) { const [X, Z] = g.biege(i * FELD, j * FELD); pos.push(X, hoch, Z); deck.push(farbe.r, farbe.g, farbe.b, a); } };
    for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) if (drin(x, y)) {
      platte(x, y, x + 1, y + 1, 0.021, 0.13);
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!drin(x + i, y + j) && (nass(x + i, y + j) || '.+'.includes(g.zeichen(x + i, y + j)))) { const u = x + 0.5 + i * 0.44, v = y + 0.5 + j * 0.44; if (x + i >= 0 && x + i < b && y + j >= 0 && y + j < h) this.grenze.push([x + i * 0.4, y + j * 0.4]); for (const s of [-0.25, 0.25]) platte(u - (i ? 0.05 : 0.15) + (i ? 0 : s), v - (j ? 0.05 : 0.15) + (j ? 0 : s), u + (i ? 0.05 : 0.15) + (i ? 0 : s), v + (j ? 0.05 : 0.15) + (j ? 0 : s), 0.024, 0.9); }
    }
    const f = new BufferGeometry(); f.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); f.setAttribute('color', new BufferAttribute(new Float32Array(deck), 4));
    this.zone = new Mesh(f, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 })); this.zone.renderOrder = 1; this.szene.add(this.zone);
  }

  private dreheRad(w: number): void {
    const r = this.radort; if (!r) return; this.rad.rotation.set(0, r.w, w, 'YXZ');
    for (let i = 0; i < RAD.n; i++) { const a = w + i / RAD.n * Math.PI * 2; this.gondeln.setMatrixAt(i, M.compose(new Vector3(r.x + Math.cos(a) * RAD.r * Math.cos(r.w), RAD.hoch + Math.sin(a) * RAD.r, r.z - Math.cos(a) * RAD.r * Math.sin(r.w)), new Quaternion().setFromAxisAngle(HOCH, r.w), EINS)); } this.gondeln.instanceMatrix.needsUpdate = true;
  }
  /** Der Zug mit der Verstärkung rollt vom Kartenrand ein und bleibt stehen. */
  private fahreZug(t: number, ruhig: boolean): void {
    const { bild: { zug: { zeile, halt, von }, land } } = this, weit = land?.umland ?? 0, an = this.zugAb !== null && t >= this.zugAb; this.zug.visible = an; if (!an) return;
    const s = Math.min(1, (t - this.zugAb!) / (8 + weit * 0.4)), rand = von === 'west' ? -weit : this.stadt.breite + weit, x = rand + (halt - rand) * (1 - (1 - s) ** 2.2), [X, Z] = this.g.lege(x, zeile); this.zug.position.set(X, 0.03, Z); this.zug.rotation.y = this.g.dreh(x, zeile) + (von === 'west' ? Math.PI / 2 : -Math.PI / 2);
    if (this.zugAb! + 40 > t) this.wirkung.saeule(X - 0.25 * (von === 'west' ? 1 : -1), 0.42, Z, ruhig ? 0 : t, s < 1 ? 0.45 : 0.15, 0.05, 1.7);
  }

  /** Räumt alles ab. Danach hält nichts mehr Speicher der Grafikkarte. */
  weg(): void {
    const formen = new Set<BufferGeometry>(), stoffe = new Set<Material>(), bilder = new Set<Texture>();
    this.szene.traverse((o: Object3D) => { const m = o as Mesh; if (m.geometry) formen.add(m.geometry); for (const s of [m.material ?? []].flat()) { stoffe.add(s); const b = (s as MeshStandardMaterial).map; if (b) bilder.add(b); } if (o instanceof InstancedMesh) o.dispose(); });
    for (const x of [...formen, ...stoffe, ...bilder]) x.dispose(); this.netz.weg(); this.schleier.weg(); this.sonne.dispose(); this.szene.clear(); this.maler.renderLists.dispose(); this.maler.dispose(); this.maler.forceContextLoss(); this.leinwand.remove(); this.flach.remove();
  }
}

/** Lokomotive und Wagen in einer Form, Spitze bei 0, Fahrtrichtung +z */
function zugform(): BufferGeometry {
  const teile = [lokomotive(), personenwagen(), personenwagen(), personenwagen(), gueterwagen(), gueterwagen()], pos: number[][] = [[], [], [], []], namen = ['position', 'normal', 'color', 'licht'] as const, gross = 1.4;
  teile.forEach((m, i) => { const f = m.geometrie(); namen.forEach((n, j) => { const a = f.attributes[n].array; for (let q = 0; q < a.length; q++) pos[j].push(n === 'position' ? a[q] * gross - (q % 3 === 2 ? i * 0.57 + 0.3 : 0) : a[q]); }); f.dispose(); });
  const f = new BufferGeometry(); namen.forEach((n, j) => f.setAttribute(n, new BufferAttribute(new Float32Array(pos[j]), n === 'licht' ? 1 : 3))); f.computeBoundingSphere(); return f;
}
