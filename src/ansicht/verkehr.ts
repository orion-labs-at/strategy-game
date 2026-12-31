import { BufferGeometry, Color, Group, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import type { Karte, Uebersicht } from '../schnittstelle';
import { GELAENDE } from '../schnittstelle';
import { gueterwagen, kahn, kleinwagen, kohlewagen, lastwagen, lokomotive, personenwagen } from './fahrzeuge';
import type { Punkt } from './kamera';
import { Schwarm } from './leben';
import { leuchtstoff, type Licht } from './licht';
import { Modell } from './modell';
import { BRUECKENHOEHE, streu, type Relief } from './relief';
import { gleisnetz, schiffsweg, SCHRITT, strassen, verkehrsmenge, type Gleisnetz, type Strecke } from './strecken';
import { DECKE, naechster, SPUR, type Trasse } from './trasse';

/** Strecke mit Fahrbahnhöhe an jedem Stützpunkt. Auf Straßen dazu, wie weit rechts dort gefahren wird und ob überhaupt: 0 heißt gesperrt. */
interface Bahn extends Strecke { h: Float32Array; seite?: Float32Array; offen?: Float32Array }
interface Ort { x: number; y: number; h: number; blick: number; neigung: number; seite: number; offen: number }

const LACK = ['#8c3b2e', '#3f6f8f', '#5f7f52', '#c9a24a', '#6f6a60', '#d8cfb8'].map(f => new Color(f)), WAGENLACK = ['#5b8fa3', '#b4482f', '#e8dfc6', '#6f8f6a', '#33383a'].map(f => new Color(f)), HELL = new Color('#ffffff');
const RECHTS = 0.085, SCHNELL = 26;
const TEMPO = { laster: 0.62, autobahn: 1.7, zug: 1.15, kahn: 0.22 }, WAGEN = 7, ABSTAND = 0.37;
const HOCH = new Vector3(0, 1, 0), QUER = new Vector3(1, 0, 0), M = new Matrix4(), Q = new Quaternion(), Q2 = new Quaternion(), V = new Vector3(), G = new Vector3();

/** Lastwagen, Züge und Kähne. Zahl und Menge folgen den echten Werten des letzten Monats, die Fahrt selbst ist nur Bild. */
export class Verkehr {
  readonly gruppe = new Group();
  private readonly laster: Schwarm;
  private readonly wagen: Schwarm;
  private readonly lok: Schwarm;
  private readonly anhaenger: Schwarm[];
  private readonly kaehne: Schwarm[];
  private readonly brueckenstoff;
  private bruecken: Mesh | null = null;
  /** Die alten Straßen und was daraus wird, wo die Autobahn auf ihnen liegt */
  private alte: Bahn[] = [];
  private strassen: Bahn[] = [];
  private autobahn: { lage: Trasse; beton: number; erde: number; offen: boolean; /** Hier hängt gerade ein Band. */ sperre: readonly [number, number] | null; bahn: Bahn } | null = null;
  private netz: Gleisnetz | undefined;
  private linien: Bahn[] = [];
  private fluss: Bahn | null = null;
  private stand = -1;
  /** Gefahrene Zeit in Spielsekunden */
  private zeit = 400;
  private menge = { laster: 0, zuege: 0, kaehne: 0 };
  /** Schornsteine der Loks, für den Rauch */
  dampf: { nr: number; x: number; y: number; z: number; stark: boolean }[] = [];

  constructor(private readonly relief: Relief, licht: Licht) {
    const stoff = leuchtstoff(licht, 'fahrzeug'), schwarm = (m: Modell, platz: number) => new Schwarm(this.gruppe, m.geometrie(), stoff, platz);
    this.brueckenstoff = stoff;
    this.laster = schwarm(lastwagen(), 48);
    this.wagen = schwarm(kleinwagen(), 48);
    this.lok = schwarm(lokomotive(), 10);
    this.anhaenger = [kohlewagen(), gueterwagen(), personenwagen()].map(m => schwarm(m, 40));
    this.kaehne = ['#2e3032', '#c9a94e', '#a59c88'].map(f => schwarm(kahn(f), 4));
  }

  /** Mittellinien der Gleise, zum Malen auf den Boden */
  get gleise(): Punkt[][] { return this.linien.map(l => l.punkte); }

  /** Sucht die Strecken neu. Nur nötig, wenn sich die Karte oder die Felder in `belegt` geändert haben, und immer vor dem Bemalen des Bodens. */
  verlege(karte: Karte, belegt: readonly number[] = []): void {
    if (!karte.staedte.length) return;
    if (this.stand < 0) { const f = schiffsweg(karte); this.fluss = f && { ...f, h: new Float32Array(f.punkte.length) }; }
    this.stand = karte.stand;
    this.strassen = this.alte = strassen(karte).map(s => ({ ...s, h: Float32Array.from(s.punkte, p => this.relief.gehhoehe(p.x, p.y) + 0.012) }));
    this.autobahn = null;
    this.netz = gleisnetz(karte, this.netz, belegt);
    this.linien = this.netz.linien.map(s => ({ ...s, h: this.schienenhoehe(s, karte) }));
    this.baueBruecken();
  }

  /** Über Wasser liegt das Gleis auf einer Brücke, davor und dahinter steigt es sanft an. */
  private schienenhoehe(s: Strecke, karte: Karte): Float32Array {
    const n = karte.breite, roh = s.punkte.map(p => karte.gelaende[Math.round(p.y) * n + Math.round(p.x)] === GELAENDE.fluss || this.relief.hoehe(p.x, p.y) < 0.1 ? BRUECKENHOEHE + 0.05 : this.relief.hoehe(p.x, p.y));
    return Float32Array.from(roh, (_, i) => { let a = 0, z = 0; for (let k = Math.max(0, i - 4); k <= Math.min(roh.length - 1, i + 4); k++) { a += roh[k]; z++; } return Math.max(a / z, this.relief.hoehe(s.punkte[i].x, s.punkte[i].y)) + 0.02; });
  }

  private baueBruecken(): void {
    const m = new Modell(), da: { x: number; y: number; l: Bahn }[] = [];
    const luft = (l: Bahn, i: number) => { const p = l.punkte[i]; return p ? l.h[i] - this.relief.hoehe(p.x, p.y) : 0; };
    for (const l of this.linien) for (let i = 1; i < l.punkte.length; i++) {
      const a = l.punkte[i - 1], b = l.punkte[i], frei = luft(l, i), nass = [-3, -2, -1, 0, 1, 2, 3].some(k => { const p = l.punkte[i + k]; return p && this.relief.hoehe(p.x, p.y) < 0.06; });
      // Am Ufer keine einzelnen Stücke, und wo zwei Linien dieselbe Brücke nehmen, baut die zweite erst wieder, wo sie abzweigt.
      if (!nass || Math.max(luft(l, i - 1), frei, luft(l, i + 1)) < 0.09 || da.some(d => d.l !== l && Math.hypot(d.x - b.x, d.y - b.y) < 0.16)) continue;
      da.push({ x: b.x, y: b.y, l });
      m.balken([a.x, l.h[i - 1] - 0.04, a.y], [b.x, l.h[i] - 0.04, b.y], 0.06, '#6b6f70');
      const dx = (b.y - a.y) / SCHRITT * 0.085, dy = -(b.x - a.x) / SCHRITT * 0.085;
      for (const s of [-1, 1]) m.balken([a.x + dx * s, l.h[i - 1] + 0.0, a.y + dy * s], [b.x + dx * s, l.h[i] + 0.0, b.y + dy * s], 0.03, '#8c4a38');
      if (i % 2 && frei > 0.2) m.quader(b.x, l.h[i] - 0.06 - Math.min(0.9, frei), b.y, 0.08, Math.min(0.9, frei), 0.08, '#9d968a');
    }
    if (this.bruecken) { this.gruppe.remove(this.bruecken); this.bruecken.geometry.dispose(); }
    const g: BufferGeometry = m.geometrie();
    this.bruecken = new Mesh(g, this.brueckenstoff);
    this.bruecken.castShadow = this.bruecken.receiveShadow = true;
    if (m.hoehe) this.gruppe.add(this.bruecken);
  }

  /** Wo die Autobahn liegt, rollt alles auf ihr: höher, weiter rechts und auf ihrer Linie. Um den Bagger herum fährt niemand. */
  private lege(f: Omit<NonNullable<Verkehr['autobahn']>, 'bahn'>): void {
    const { punkte, h } = f.lage, bahn = { punkte: [...punkte], laenge: (punkte.length - 1) * SCHRITT, felder: [], h: Float32Array.from(h, w => w + DECKE + 0.004) };
    this.autobahn = { ...f, bahn };
    this.strassen = this.alte.map(s => {
      const seite = new Float32Array(s.punkte.length).fill(RECHTS), offen = new Float32Array(s.punkte.length).fill(1), hoehe = s.h.slice();
      const neu = s.punkte.map((p, k) => {
        const i = naechster(punkte, p.x, p.y), weit = Math.hypot(punkte[i].x - p.x, punkte[i].y - p.y);
        if (weit > 0.8 || (i === 0 || i === punkte.length - 1) && weit > 0.11) return p;
        offen[k] = (i <= f.beton || i > f.erde + 3) && !(f.sperre && i >= f.sperre[0] && i <= f.sperre[1]) ? 1 : 0;
        if (i > f.erde + 1) return p;
        seite[k] = SPUR.aussen; hoehe[k] = bahn.h[i];
        // Auf die Linie der Autobahn geschoben, ohne vor oder zurück zu springen
        const a = punkte[Math.max(0, i - 1)], b = punkte[Math.min(punkte.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, t = ((p.x - punkte[i].x) * (b.x - a.x) + (p.y - punkte[i].y) * (b.y - a.y)) / l;
        return { x: punkte[i].x + (b.x - a.x) / l * t, y: punkte[i].y + (b.y - a.y) / l * t };
      });
      return { ...s, punkte: neu, h: hoehe, seite, offen };
    });
  }

  private bei(b: Bahn, s: number): Ort {
    const t = Math.max(0, Math.min(b.punkte.length - 1.001, s / SCHRITT)), i = Math.floor(t), u = t - i, p = b.punkte[i], q = b.punkte[i + 1];
    // Über drei Stützpunkte hinweg gepeilt, damit sich nichts ruckartig dreht
    const v = b.punkte[Math.max(0, i - 1)], w = b.punkte[Math.min(b.punkte.length - 1, i + 2)], dh = b.h[Math.min(b.h.length - 1, i + 2)] - b.h[Math.max(0, i - 1)];
    return { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u, h: b.h[i] + (b.h[i + 1] - b.h[i]) * u, blick: Math.atan2(w.x - v.x, w.y - v.y), neigung: Math.atan2(dh, Math.hypot(w.x - v.x, w.y - v.y)),
      seite: b.seite ? b.seite[i] + (b.seite[i + 1] - b.seite[i]) * u : RECHTS, offen: b.offen ? b.offen[i] + (b.offen[i + 1] - b.offen[i]) * u : 1 };
  }

  /** Setzt ein Fahrzeug, `seite` nach rechts versetzt. `zurueck` fährt gegen die Laufrichtung der Strecke. */
  private stelle(schwarm: Schwarm, o: Ort, zurueck: boolean, seite: number, groesse: number, farbe: Color): void {
    const blick = o.blick + (zurueck ? Math.PI : 0), x = o.x - Math.cos(blick) * seite, y = o.y + Math.sin(blick) * seite;
    Q.setFromAxisAngle(HOCH, blick).multiply(Q2.setFromAxisAngle(QUER, (zurueck ? 1 : -1) * o.neigung));
    schwarm.setze(M.compose(V.set(x, o.h, y), Q, G.setScalar(groesse)), farbe);
  }

  /** `anteil` dünnt auf schwachen Rechnern nur die Lastwagen aus. */
  zeichne(lage: Uebersicht, sekunden: number, anteil: number, fahrbahn: Omit<NonNullable<Verkehr['autobahn']>, 'bahn'> | null = null): void {
    const f0 = this.autobahn;
    if (fahrbahn && !(f0 && f0.lage === fahrbahn.lage && f0.beton === fahrbahn.beton && f0.erde === fahrbahn.erde && f0.offen === fahrbahn.offen && !f0.sperre === !fahrbahn.sperre)) this.lege(fahrbahn);
    const alle = [this.laster, this.wagen, this.lok, ...this.anhaenger, ...this.kaehne], ziel = this.strassen.length ? verkehrsmenge(lage.staat) : { laster: 0, zuege: 0, kaehne: 0 };
    ziel.laster = Math.round(ziel.laster * anteil);
    this.zeit += sekunden;
    this.dampf = [];
    for (const s of alle) s.beginne();
    // Neue Fahrzeuge wachsen langsam ins Bild, statt aufzuploppen.
    for (const k of ['laster', 'zuege', 'kaehne'] as const) this.menge[k] = Math.abs(ziel[k] - this.menge[k]) < 0.01 || this.zeit < 401 ? ziel[k] : this.menge[k] + Math.sign(ziel[k] - this.menge[k]) * Math.min(Math.abs(ziel[k] - this.menge[k]), sekunden * 2);
    const da = (i: number, menge: number) => Math.max(0, Math.min(1, menge - i));

    if (this.strassen.length) {
      // Lange Strecken bekommen mehr Wagen, damit überall ähnlich viel los ist.
      const enden: number[] = [];
      this.strassen.reduce((a, s, i) => enden[i] = a + s.laenge, 0);
      const gesamt = enden[enden.length - 1];
      for (let i = 0; i < Math.ceil(this.menge.laster); i++) {
        const wurf = (i * 0.618034 + 0.31) % 1 * gesamt, b = this.strassen[enden.findIndex(e => e > wurf)], tempo = TEMPO.laster * (0.85 + 0.3 * streu(i, 1, 200)), weg = (this.zeit * tempo + streu(i, 2, 200) * 2 * b.laenge) % (2 * b.laenge);
        const zurueck = weg > b.laenge, s = zurueck ? 2 * b.laenge - weg : weg, rand = Math.min(1, Math.max(0, (Math.min(s, b.laenge - s) - 0.55) * 4)), klein = i % 4 === 3;
        const o = this.bei(b, s);
        if (rand * o.offen > 0) this.stelle(klein ? this.wagen : this.laster, o, zurueck, o.seite, rand * o.offen * da(i, this.menge.laster) * (klein ? 1.15 : 1.2), klein ? WAGENLACK[i % WAGENLACK.length] : LACK[i % LACK.length]);
      }
    }
    // Nach der Einweihung: Kleinwagen auf der linken Spur, alle gleich schnell, sonst führen sie ineinander.
    const a = this.autobahn;
    if (a?.offen) for (let i = 0; i < Math.round(SCHNELL * anteil); i++) {
      const lang = a.bahn.laenge, zurueck = i % 2 > 0, je = Math.round(SCHNELL * anteil) / 2, weg = (this.zeit * TEMPO.autobahn + (Math.floor(i / 2) + streu(i, 3, 200) * 0.6) / je * lang) % lang, s = zurueck ? lang - weg : weg, rand = Math.min(1, Math.max(0, Math.min(s, lang - s) * 3));
      if (rand > 0) this.stelle(this.wagen, this.bei(a.bahn, s), zurueck, SPUR.innen, rand * 1.15, WAGENLACK[(i * 3 + (i >> 2)) % WAGENLACK.length]);
    }
    for (let i = 0; i < Math.ceil(this.menge.zuege) && this.linien.length; i++) {
      const b = this.linien[[0, 1, 0, 1, 2, 0, 1][i % 7] % this.linien.length], lang = b.laenge - 0.2, weg = (this.zeit * TEMPO.zug * (0.9 + 0.2 * streu(i, 4, 200)) + (i * 0.37 + 0.1) % 1 * 2 * lang) % (2 * lang), zurueck = weg > lang, kopf = zurueck ? 2 * lang - weg : weg, art = i % 3, groesse = da(i, this.menge.zuege) * 1.15;
      for (let k = 0; k <= WAGEN - (i % 2) * 2; k++) {
        const s = kopf + (zurueck ? 1 : -1) * k * ABSTAND * 1.12, rand = Math.min(1, Math.max(0, Math.min(s, lang - s) * 3));
        if (rand <= 0) continue;
        const o = this.bei(b, s);
        this.stelle(k ? this.anhaenger[k === 1 ? 0 : art] : this.lok, o, zurueck, 0, rand * groesse, HELL);
        if (!k && rand > 0.9) this.dampf.push({ nr: -1 - i, x: o.x, y: o.h + 0.22, z: o.y, stark: true });
      }
    }
    const f = this.fluss;
    if (f) for (let i = 0; i < Math.ceil(this.menge.kaehne); i++) {
      const weg = (this.zeit * TEMPO.kahn * (0.85 + 0.3 * streu(i, 6, 200)) + ((i * 0.382 + 0.17) % 1) * 2 * f.laenge) % (2 * f.laenge), zurueck = weg > f.laenge, s = zurueck ? 2 * f.laenge - weg : weg, rand = Math.min(1, Math.max(0, Math.min(s, f.laenge - s) * 0.8));
      if (rand > 0) this.stelle(this.kaehne[i % this.kaehne.length], this.bei(f, s), zurueck, 0.1, rand * da(i, this.menge.kaehne) * 0.95, HELL);
    }
    for (const s of alle) s.beende();
  }

  /** Für Tests und Messungen */
  get zahlen(): { strassen: number; linien: number; fluss: boolean } { return { strassen: this.strassen.length, linien: this.linien.length, fluss: !!this.fluss }; }
}
