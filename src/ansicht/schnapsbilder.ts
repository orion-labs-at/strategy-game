import {
  AdditiveBlending, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, RingGeometry, SphereGeometry, Vector3, type Material,
} from 'three';
import { GELAENDE, ROHSTOFF, type Karte, type Schauplatz, type Schnapslage, type Schnapsort, type Stadtgesicht } from '../schnittstelle';
import { kernart } from './bauten';
import type { Punkt } from './kamera';
import { Schwarm } from './leben';
import { leuchtstoff, type Licht } from './licht';
import type { Modell } from './modell';
import { ABLAUF, blinken, dauer, flugbild, STANDBILD, tonnenfall, wellen, wolken, type Flugbild } from './raketenflug';
import { WASSERSPIEGEL, type Relief } from './relief';
import { angler, aufstockung, ausflugsboot, blechtonne, blinkstern, festzelt, KRUGHOEHE, masskrug, RAKETENHOEHE, raketenteile, RAMPE, riesenzwerg, startplatz, strahl, TONNEN, TONNENKREIS, ZELTFARBE, ZWERGHOEHE, ZWERGPLATZ } from './schnapsmodelle';

/* Schnapsideen auf der Karte. Alles hier ist nur Bild: Kein Feld ist belegt, kein Klick bleibt hängen, und wo gebaut wird, weicht es aus. */

export interface Schnapsauftrag {
  schnaps: Schnapslage | undefined;
  /** Gesicht der Stadt, in der der Riesenzwerg steht */
  zwergstadt?: Stadtgesicht | null;
  karte: Karte;
  /** Nummer des eigenen Staates */
  staat: number;
  /** Spielmonat mit Nachkommastellen */
  monat: number;
  /** Echte Sekunden seit dem letzten Bild */
  sekunden: number;
  uhr: number; nacht: number;
  /** Wenig Bewegung erwünscht: Nichts wächst, und statt des Flugs steht ein Bild. */
  ruhig: boolean;
  gleise: readonly (readonly Punkt[])[];
  /** Felder, auf die das gewählte Gebäude passt. Dort tritt jedes Bild zurück. */
  bauplaetze: readonly number[];
  /** Felder der Easter Eggs. Hier stellt sich kein Bild davor. */
  eier?: readonly number[];
  /** Kein Fenster liegt über dem Land. */
  frei: boolean;
  /** Ist dieser Ort gerade gut im Bild? */
  zuSehen: (x: number, hoehe: number, y: number) => boolean;
}

const OBEN = new Vector3(0, 1, 0), M = new Matrix4(), M2 = new Matrix4(), Q = new Quaternion(), Q2 = new Quaternion(), V = new Vector3(), G = new Vector3(), EINS = new Vector3(1, 1, 1), FARBE = new Color();
/** Wartet der Start auf Zuschauer, dann höchstens so viele Sekunden */
const GEDULD = 14;
/** Eine zweite Rakete braucht so viele Monate, bis sie ganz dasteht. */
const ZWEITBAU = 4;

/** Liegt hier freie, eigene Wiese ohne Haus, Weg, Gleis und Vorkommen? */
export function istWiese(karte: Karte, staat: number, f: number, gleise: readonly (readonly Punkt[])[]): boolean {
  const x = f % karte.breite, y = Math.floor(f / karte.breite);
  return karte.gelaende[f] === GELAENDE.gras && karte.besitz[f] === staat && karte.rohstoff[f] === ROHSTOFF.keiner && !karte.bebaut[f] && !karte.weg[f] && !gleise.some(g => g.some(p => Math.abs(p.x - x) < 0.72 && Math.abs(p.y - y) < 0.72));
}

/** Nächste freie Wiese um eine Stadt, am liebsten eine, vor der nichts Hohes steht. -1, wenn es keine gibt */
export function freieWiese(karte: Karte, staat: number, um: Punkt, von: number, gleise: readonly (readonly Punkt[])[], besetzt: ReadonlySet<number>): number {
  const n = karte.breite, hoch = (x: number, y: number) => { const f = y * n + x; return x >= 0 && y >= 0 && x < n && y < n && (karte.bebaut[f] || karte.gelaende[f] === GELAENDE.wald || karte.gelaende[f] === GELAENDE.gebirge) ? 1 : 0; };
  let best = -1, wert = Infinity;
  for (let y = Math.max(0, um.y - 9); y <= Math.min(n - 1, um.y + 9); y++) for (let x = Math.max(0, um.x - 9); x <= Math.min(n - 1, um.x + 9); x++) {
    const weit = Math.hypot(x - um.x, y - um.y), w = weit + hoch(x, y + 1) * 1.3 + hoch(x + 1, y + 1) * 0.4 + hoch(x - 1, y) * 0.2 + hoch(x + 1, y) * 0.2;
    if (weit < von || w >= wert || besetzt.has(y * n + x) || !istWiese(karte, staat, y * n + x, gleise)) continue;
    wert = w; best = y * n + x;
  }
  return best;
}

/** Stelle im Fluss bei einer Stadt, am Rand und nicht unter einer Brücke. `ufer` ist die Seite, an der noch Platz für einen Angler ist, `innen` zeigt zur Flussmitte. */
export function flussstelle(karte: Karte, um: Punkt, gleise: readonly (readonly Punkt[])[]): { x: number; y: number; ufer: Punkt | null; laengs: number; innen: Punkt } | null {
  const n = karte.breite, nass = (x: number, y: number) => karte.gelaende[y * n + x] === GELAENDE.fluss;
  let best: { x: number; y: number } | null = null, wert = Infinity;
  for (let y = Math.max(1, um.y - 9); y < Math.min(n - 1, um.y + 9); y++) for (let x = Math.max(1, um.x - 9); x < Math.min(n - 1, um.x + 9); x++) {
    if (!nass(x, y) || karte.weg[y * n + x] || gleise.some(g => g.some(p => Math.hypot(p.x - x, p.y - y) < 0.95))) continue;
    // Steht südlich etwas Hohes, sieht man die Spitze nicht.
    const w = Math.hypot(x - um.x, y - um.y) + (karte.bebaut[(y + 1) * n + x] ? 2 : 0) + (karte.bebaut[Math.min(n - 1, y + 2) * n + x] ? 1.2 : 0) + (karte.weg[(y + 1) * n + x] ? 0.5 : 0);
    if (w < wert) { wert = w; best = { x, y }; }
  }
  if (!best) return null;
  // Bei gleicher Wahl liegt sie rechts, denn die Kamera schaut ein wenig von dort.
  // Richtung des Flusses aus seinen Nachbarn, der Rand liegt quer dazu.
  let xx = 0, yy = 0, xy = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && nass(best.x + dx, best.y + dy)) { xx += dx * dx; yy += dy * dy; xy += dx * dy; }
  const laengs = 0.5 * Math.atan2(2 * xy, xx - yy), quer = { x: -Math.sin(laengs), y: Math.cos(laengs) };
  const seite = (s: number) => { const x = Math.round(best!.x + quer.x * s), y = Math.round(best!.y + quer.y * s), f = y * n + x; return nass(x, y) ? 0 : karte.bebaut[f] ? 1 : karte.weg[f] ? 2 : 3; }, rechts = quer.x >= 0 ? 1 : -1, s = seite(-rechts) > seite(rechts) ? -rechts : rechts;
  return { x: best.x + quer.x * s * 0.28, y: best.y + quer.y * s * 0.28, ufer: seite(s) > 1 ? { x: best.x + quer.x * s * 0.66, y: best.y + quer.y * s * 0.66 } : null, laengs, innen: { x: -quer.x * s, y: -quer.y * s } };
}

/** Kommt und geht mit einem kleinen Hüpfer, statt aufzuploppen */
class Auftritt {
  readonly gruppe = new Group();
  private da = 0;
  constructor(eltern: Group) { this.gruppe.visible = false; eltern.add(this.gruppe); }
  get sichtbar(): boolean { return this.da > 0; }
  folge(soll: boolean, sekunden: number, sofort: boolean, gross = 1): void {
    this.da = sofort ? +soll : Math.min(1, Math.max(0, this.da + (soll ? sekunden / 0.7 : -sekunden / 0.3)));
    const t = this.da, s = t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
    this.gruppe.visible = t > 0;
    this.gruppe.scale.setScalar(Math.max(0.001, s) * gross);
  }
  raeume(): void {
    this.gruppe.traverse(o => { if (o instanceof Mesh) o.geometry.dispose(); if (o instanceof InstancedMesh) o.dispose(); });
    this.gruppe.removeFromParent();
  }
}

interface Zelt { stadt: string; ort: Punkt; feld: number; auftritt: Auftritt; krug: Mesh }
interface Fluggeraet { gruppe: Group; teile: Mesh[]; tonnen: InstancedMesh }

export class Schnapsbilder {
  readonly gruppe = new Group();
  private readonly stoff: Material;
  private zelte: Zelt[] = [];
  private zwerg: { feld: number; auftritt: Auftritt; netze: Mesh[]; stand: string } | null = null;
  private platz: { feld: number; auftritt: Auftritt; vorher: Mesh; nachher: Mesh } | null = null;
  private rakete: Fluggeraet | null = null;
  private zweite: Fluggeraet | null = null;
  private ziel: { auftritt: Auftritt; x: number; y: number; laengs: number; innen: Punkt; boot: Mesh } | null = null;
  private feuer: { gruppe: Group; aussen: Mesh; innen: Mesh; schein: Mesh; stern: Mesh; rauch: Schwarm; tropfen: Schwarm; ringe: InstancedMesh } | null = null;
  /** Sekunden seit der Zündung, null = noch nicht gezündet */
  private flug: number | null = null;
  private gewartet = 0;
  private baustufe = 0;
  private stand = -1;
  private erst = true;
  private gleise: Schnapsauftrag['gleise'] = [];
  private eier: Schnapsauftrag['eier'];
  /** Städte zu den Feldern unter den Bildern, für den Text an der Maus */
  private readonly orte = new Map<number, Schnapsort>();

  constructor(private readonly relief: Relief, private readonly licht: Licht) { this.stoff = leuchtstoff(licht, 'fahrzeug'); }

  /** Was auf diesem Feld zu sehen ist, oder null */
  auf(feld: number): Schnapsort | null { return this.orte.get(feld) ?? null; }

  /** Hohe Dinge, denen die Ortsschilder ausweichen */
  hohes(): { x: number; y: number; fuss: number; hoehe: number; breite: number }[] {
    const alle: ReturnType<Schnapsbilder['hohes']> = [], g = this.licht.uGross.value;
    if (this.zwerg?.auftritt.sichtbar) { const p = this.zwerg.auftritt.gruppe.position; alle.push({ x: p.x + ZWERGPLATZ.x * g, y: p.z + ZWERGPLATZ.z * g, fuss: p.y, hoehe: ZWERGHOEHE * g, breite: 0.45 * g }); }
    if (this.platz?.auftritt.sichtbar) { const p = this.platz.auftritt.gruppe.position; alle.push({ x: p.x, y: p.z, fuss: p.y, hoehe: RAMPE + RAKETENHOEHE, breite: 0.9 }); }
    return alle;
  }

  /** Helle Flecken am Boden bei Nacht */
  lichter(): { x: number; y: number; z: number; staerke: number }[] {
    return [...this.zelte.map(z => z.auftritt), ...(this.platz ? [this.platz.auftritt] : [])].filter(a => a.sichtbar).map(({ gruppe: { position: p } }) => ({ x: p.x, y: p.y, z: p.z, staerke: 1.3 }));
  }

  /** Der Start läuft vor den Augen des Spielers oder steht unmittelbar bevor. */
  moment = false;
  /** Von der Vorfreude bis kurz nach dem Beginn, die Zündung selbst kommt erst danach */
  get beginnt(): boolean { return this.moment && (this.flug ?? 0) < 0.5; }

  /** Wohin die Kamera schauen soll. Der Flug braucht Himmel, deshalb liegt der Startplatz unten im Bild. */
  blick(was: Schauplatz): { x: number; y: number; entfernung: number } | null {
    if (was === 'zwerg') { const p = this.zwerg?.auftritt.gruppe.position; return p ? { x: p.x, y: p.z - 0.6, entfernung: 15 } : null; }
    if (was === 'biergarten') { const p = this.zelte[0]?.auftritt.gruppe.position; return p ? { x: p.x, y: p.z - 0.4, entfernung: 14 } : null; }
    const p = this.platz?.auftritt.gruppe.position ?? this.ziel;
    return p ? { x: p.x + ((this.ziel?.x ?? p.x) - p.x) * 0.5, y: ('z' in p ? p.z : p.y) - 2.6, entfernung: 27 } : null;
  }

  /** Den Start noch einmal zeigen, von der Zündung an. Geht nur, solange der Startplatz steht. */
  zeigeStart(): void { if (!this.platz) return; if (this.flug !== null) this.flug = 0; else this.gewartet = GEDULD; this.moment = this.bestellt = true; }
  private bestellt = false;

  zeichne(a: Schnapsauftrag): void {
    const l = a.schnaps, da = !!l && (!!l.zwerg || !!l.rakete || l.biergaerten.length > 0);
    // Ohne Schnapsidee kostet das alles nur diese Zeile.
    if (!da && !this.zelte.length && !this.zwerg && !this.platz && !this.ziel) { this.erst = false; return; }
    if (a.karte.stand !== this.stand || a.gleise !== this.gleise || a.eier !== this.eier) { this.stand = a.karte.stand; this.gleise = a.gleise; this.eier = a.eier; this.prueft = true; }
    this.orte.clear();
    this.zeigeZelte(l?.biergaerten ?? [], a);
    this.zeigeZwerg(l?.zwerg ?? null, a);
    this.zeigeRakete(l?.rakete ?? null, a);
    this.prueft = false;
    this.erst = false;
  }
  private prueft = false;

  private netz(m: Modell, eltern: Group): Mesh {
    const n = new Mesh(m.geometrie(), this.stoff);
    n.castShadow = n.receiveShadow = true;
    eltern.add(n);
    return n;
  }
  private besetzt(ausser: number): Set<number> { return new Set([...[...this.zelte.map(z => z.feld), this.platz?.feld ?? -1].filter(f => f >= 0 && f !== ausser), ...this.eier ?? []]); }

  /** Bleibt auf seinem Feld, bis dort jemand baut oder ein Easter Egg auftaucht. Dann zieht es auf die nächste Wiese um. */
  private sucheFeld(feld: number, um: Punkt, von: number, a: Schnapsauftrag): number {
    if (feld >= 0 && (!this.prueft || istWiese(a.karte, a.staat, feld, a.gleise) && !a.eier?.includes(feld))) return feld;
    return freieWiese(a.karte, a.staat, um, von, a.gleise, this.besetzt(feld));
  }
  private stelle(auf: Auftritt, feld: number, breite: number): void { const x = feld % breite, y = Math.floor(feld / breite); auf.gruppe.position.set(x, this.relief.hoehe(x, y), y); }

  /* ---------- Bierpreisbremse ---------- */

  private zeigeZelte(staedte: Schnapslage['biergaerten'], a: Schnapsauftrag): void {
    const n = a.karte.breite;
    for (const { stadt, feld } of staedte) {
      if (this.zelte.some(z => z.stadt === stadt)) continue;
      const auftritt = new Auftritt(this.gruppe);
      this.netz(festzelt(ZELTFARBE[stadt] ?? ZELTFARBE.München), auftritt.gruppe);
      const krug = this.netz(masskrug(), auftritt.gruppe);
      krug.position.set(0, KRUGHOEHE, -0.2);
      this.zelte.push({ stadt, ort: { x: feld % n, y: Math.floor(feld / n) }, feld: -1, auftritt, krug });
      this.prueft = true;
    }
    for (const z of this.zelte) {
      const an = staedte.some(s => s.stadt === z.stadt), feld = an ? this.sucheFeld(z.feld, z.ort, 1.2, a) : z.feld;
      if (feld !== z.feld && feld >= 0) this.stelle(z.auftritt, feld, n);
      z.feld = feld;
      if (feld >= 0) this.orte.set(feld, 'biergarten');
      z.auftritt.folge(an && feld >= 0 && !a.bauplaetze.includes(feld), a.sekunden, this.erst || a.ruhig);
      z.krug.rotation.y = a.uhr * 0.55;
    }
    if (!staedte.length) this.zelte = this.zelte.filter(z => z.auftritt.sichtbar || void z.auftritt.raeume());
  }

  /* ---------- Gartenzwerg ---------- */

  private zeigeZwerg(z: Schnapslage['zwerg'], a: Schnapsauftrag): void {
    if (z && this.zwerg && this.zwerg.feld !== z.feld) { this.zwerg.auftritt.raeume(); this.zwerg = null; }
    if (z && !this.zwerg) {
      const auftritt = new Auftritt(this.gruppe);
      this.stelle(auftritt, z.feld, a.karte.breite);
      this.zwerg = { feld: z.feld, auftritt, netze: [], stand: '' };
    }
    const w = this.zwerg;
    if (!w) return;
    if (z) this.stelleZwerg(w, z, a);
    // Er wächst beim Herauszoomen mit dem Rathaus, sonst wäre er von weitem nicht mehr der Größte.
    w.auftritt.folge(!!z, a.sekunden, this.erst || a.ruhig, this.licht.uGross.value);
    if (z) this.orte.set(z.feld, 'zwerg');
    else if (!w.auftritt.sichtbar) { w.auftritt.raeume(); this.zwerg = null; }
  }

  /** Zwerg und aufgestocktes Rathaus passen zum Gesicht der Stadt. Entsteht sie gerade neu, ist das alte Rathaus schon weg und das neue noch nicht hoch genug. */
  private stelleZwerg(w: NonNullable<typeof this.zwerg>, z: NonNullable<Schnapslage['zwerg']>, a: Schnapsauftrag): void {
    const sitz = !!a.karte.staedte.find(s => s.feld === z.feld)?.sitz, { art, bau } = a.zwergstadt ?? { art: 'offen', bau: null }, neu = !sitz && art === 'neu', hoch = z.rathausHoeher && !(neu && bau !== null), stand = `${neu}:${hoch}`;
    if (stand === w.stand) return;
    w.stand = stand;
    for (const n of w.netze) { n.geometry.dispose(); n.removeFromParent(); }
    const k = kernart(z.stadt, art);
    w.netze = [riesenzwerg(neu), ...hoch ? [aufstockung(sitz ? -1 : k.variante, neu ? k.hoch ? 'hochhaus' : 'stadthaus' : null)] : []].map(m => this.netz(m, w.auftritt.gruppe));
  }

  /* ---------- Mondrakete ---------- */

  private baueRakete(vorhang: boolean): Fluggeraet {
    const gruppe = new Group(), tonnen = new InstancedMesh(blechtonne().geometrie(), this.stoff, TONNEN.length);
    this.gruppe.add(gruppe);
    TONNEN.forEach((f, i) => tonnen.setColorAt(i, FARBE.set(f)));
    tonnen.castShadow = true;
    tonnen.frustumCulled = false;
    this.gruppe.add(tonnen);
    return { gruppe, teile: raketenteile(vorhang).map(m => this.netz(m, gruppe)), tonnen };
  }
  private raeumeRakete(r: Fluggeraet): void { for (const t of r.teile) t.geometry.dispose(); r.gruppe.removeFromParent(); r.tonnen.geometry.dispose(); r.tonnen.dispose(); r.tonnen.removeFromParent(); }

  /** Stellt die Rakete samt Tonnen auf die Rampe, bis zur Baustufe 0 bis 4 */
  private aufRampe(r: Fluggeraet, stufe: number): void {
    const { position: p, scale, visible } = this.platz!.auftritt.gruppe;
    r.gruppe.position.set(p.x, p.y + RAMPE * scale.y, p.z);
    r.gruppe.quaternion.identity();
    r.gruppe.scale.copy(scale);
    r.gruppe.visible = visible;
    r.teile.forEach((t, i) => { t.visible = i <= stufe; });
    this.haengeTonnen(r, stufe >= 2 && visible);
  }
  private haengeTonnen(r: Fluggeraet, da: boolean, faellt?: (i: number) => Matrix4 | null): void {
    r.tonnen.visible = da;
    if (!da) return;
    M2.compose(r.gruppe.position, r.gruppe.quaternion, r.gruppe.scale);
    for (let i = 0; i < TONNEN.length; i++) {
      const w = Math.PI / 4 + i * Math.PI / 2, frei = faellt?.(i);
      r.tonnen.setMatrixAt(i, frei ?? M.makeTranslation(Math.sin(w) * TONNENKREIS, 0.05, Math.cos(w) * TONNENKREIS).premultiply(M2));
    }
    r.tonnen.instanceMatrix.needsUpdate = true;
  }
  private richte(r: Fluggeraet, f: Flugbild): void {
    r.gruppe.visible = f.groesse > 0.001;
    r.gruppe.position.set(f.x, f.y, f.z);
    r.gruppe.quaternion.setFromUnitVectors(OBEN, V.set(f.dx, f.dy, f.dz).normalize()).multiply(Q2.setFromAxisAngle(OBEN, f.rolle));
    r.gruppe.scale.setScalar(f.groesse);
  }

  private zeigeRakete(l: Schnapslage['rakete'], a: Schnapsauftrag): void {
    if (!l) { if (this.rakete) this.vergissRakete(); return; }
    const n = a.karte.breite, stadt = { x: l.feld % n, y: Math.floor(l.feld / n) }, ende = dauer(l.fliegt), sofort = this.erst || a.ruhig;
    // Nach dem Laden ist der Start schon vorbei. Nur wer dabei war, sieht ihn.
    if (this.erst && l.gestartet) this.flug = ende;
    if (!l.gestartet) { this.flug = null; this.gewartet = 0; }
    const vorbei = this.flug !== null && this.flug >= ende, platzSteht = l.geruest || !vorbei;

    if (platzSteht && !this.platz) {
      const auftritt = new Auftritt(this.gruppe), vorher = this.netz(startplatz(false), auftritt.gruppe), nachher = this.netz(startplatz(true), auftritt.gruppe);
      this.platz = { feld: -1, auftritt, vorher, nachher };
      this.prueft = true;
    }
    if (!this.ziel) {
      const s = flussstelle(a.karte, stadt, a.gleise) ?? { ...stadt, ufer: null, laengs: 0, innen: { x: 0, y: 0 } }, auftritt = new Auftritt(this.gruppe);
      if (s.ufer) { const m = this.netz(angler(), auftritt.gruppe); m.position.set(s.ufer.x - s.x, Math.max(0, this.relief.hoehe(s.ufer.x, s.ufer.y)) - 0.02, s.ufer.y - s.y); m.rotation.y = Math.atan2(s.x - s.ufer.x, s.y - s.ufer.y); m.scale.setScalar(1.15); }
      const boot = this.netz(ausflugsboot(), auftritt.gruppe);
      auftritt.gruppe.position.set(s.x, WASSERSPIEGEL, s.y);
      this.ziel = { auftritt, x: s.x, y: s.y, laengs: s.laengs, innen: s.innen, boot };
    }
    const p = this.platz;
    if (p) {
      const feld = this.flug !== null && !vorbei ? p.feld : this.sucheFeld(p.feld, stadt, 2.4, a);
      if (feld !== p.feld && feld >= 0) this.stelle(p.auftritt, feld, n);
      p.feld = feld;
      p.auftritt.folge(platzSteht && feld >= 0 && !a.bauplaetze.includes(feld), a.sekunden, sofort);
      // Hinter dem Qualm wird aus dem Startplatz ein angekokelter. Für die zweite Rakete räumt man wieder auf.
      const verkohlt = this.flug !== null && this.flug > ABLAUF.zuendung + 0.6 && !(vorbei && l.zweite !== null);
      p.vorher.visible = !verkohlt; p.nachher.visible = verkohlt;
      if (feld >= 0) this.orte.set(feld, l.zweite !== null ? 'zweite' : l.gestartet ? 'rampe' : 'startplatz');
      if (!platzSteht && !p.auftritt.sichtbar) { p.auftritt.raeume(); this.platz = null; }
    }

    if (!this.rakete && !(vorbei && l.fliegt)) this.rakete = this.baueRakete(false);
    if (this.flug === null && this.platz) {
      const teil = (a.monat - l.seit) / Math.max(1, l.start - l.seit);
      this.baustufe = l.gestartet ? 4 : Math.max(this.erst ? 0 : this.baustufe, Math.min(4, Math.floor(teil * 4.6)));
      this.aufRampe(this.rakete!, this.baustufe);
      // Der große Moment wartet, bis jemand hinschaut, aber nicht ewig.
      if (l.gestartet && (a.frei || this.bestellt)) {
        const hier = this.imBlick(a);
        this.gewartet += a.sekunden;
        this.moment = hier || this.bestellt;
        if (this.gewartet >= GEDULD || (this.gewartet > 0.5 && hier)) { this.flug = 0; this.baustufe = 0; }
      } else this.moment = false;
    } else if (this.flug !== null && this.flug < ende) this.fliege(l.fliegt, a);
    else if (this.rakete) this.liege(l, a);

    if (l.zweite !== null && vorbei && this.platz) {
      this.zweite ??= this.baueRakete(true);
      this.aufRampe(this.zweite, Math.min(4, Math.floor((a.monat - l.zweite) / ZWEITBAU * 4.6)));
    }
    const boot = this.ziel.boot, faehrt = l.ausflug && vorbei;
    this.ziel.auftritt.folge(vorbei && !l.fliegt && !l.geborgen, a.sekunden, sofort);
    boot.visible = faehrt;
    if (faehrt) {
      // Vor der Spitze, damit man beide sieht
      const { innen, laengs } = this.ziel, s = Math.sin(laengs), w = (s < 0 ? -1 : 1) * (0.6 + 0.14 * Math.sin(a.uhr * 0.12));
      boot.position.set(Math.cos(laengs) * w + innen.x * 0.16, 0.012 + 0.008 * Math.sin(a.uhr * 1.7), s * w + innen.y * 0.16);
      boot.rotation.set(0, Math.PI / 2 - this.ziel.laengs, 0.04 * Math.sin(a.uhr * 1.3));
    }
    if (vorbei && !l.fliegt && !l.geborgen) this.orte.set(Math.round(this.ziel.y) * n + Math.round(this.ziel.x), 'spitze');
  }

  private imBlick(a: Schnapsauftrag): boolean { const { x, y, z } = this.platz!.auftritt.gruppe.position; return a.zuSehen(x, y + 0.8, z); }

  private vergissRakete(): void {
    for (const r of [this.rakete, this.zweite]) if (r) this.raeumeRakete(r);
    this.platz?.auftritt.raeume(); this.ziel?.auftritt.raeume();
    this.rakete = this.zweite = this.platz = this.ziel = null;
    this.flug = null;
    this.moment = this.bestellt = false;
    this.loesche();
  }

  /** Ort der Rampe und Stelle im Rhein */
  private strecke(): { von: Vector3; nach: Vector3; boden: number } {
    const p = this.platz!.auftritt.gruppe.position;
    return { von: VON.set(p.x, p.y + RAMPE, p.z), nach: NACH.set(this.ziel!.x, WASSERSPIEGEL, this.ziel!.y), boden: p.y };
  }

  private fliege(fliegt: boolean, a: Schnapsauftrag): void {
    this.flug! += a.sekunden;
    this.moment = this.bestellt || this.imBlick(a);
    const { von, nach, boden } = this.strecke(), r = this.rakete!, t = a.ruhig ? STANDBILD[fliegt ? 'mond' : 'rhein'] : this.flug!, f = flugbild(t, von, nach, fliegt), u = this.feuer ??= this.zuende();
    // Wer wenig Bewegung will, sieht ein paar Sekunden lang ein stehendes Bild und danach, was daraus wurde.
    if (a.ruhig && this.flug! >= STANDBILD.dauer) this.flug = dauer(fliegt);
    r.teile.forEach(x => { x.visible = true; });
    this.richte(r, f);
    this.haengeTonnen(r, true, i => {
      const x = tonnenfall(i, t, von, nach, fliegt, boden);
      return x && M.compose(V.set(x.x, x.y, x.z), Q.setFromAxisAngle(G.set(Math.cos(i * 2), 0, Math.sin(i * 2)), x.winkel), x.da ? EINS : G.setScalar(0.0001));
    });
    const dunkel = 1 - a.nacht * 0.6;
    u.gruppe.visible = true;
    for (const [k, s] of [[u.aussen, 1], [u.innen, 0.94]] as const) {
      k.visible = f.flamme > 0.03;
      k.position.copy(r.gruppe.position); k.quaternion.copy(r.gruppe.quaternion);
      k.scale.set(f.groesse * (0.75 + 0.3 * f.flamme), f.groesse * f.flamme * s * (t < ABLAUF.zuendung ? 0.55 : 1), f.groesse * (0.75 + 0.3 * f.flamme));
    }
    const nah = Math.max(0, 1 - (f.y - von.y) / 3) * f.flamme;
    u.schein.visible = nah > 0.01;
    u.schein.position.set(von.x, boden + 0.03, von.z);
    u.schein.scale.setScalar(0.9 + 0.5 * nah);
    (u.schein.material as MeshBasicMaterial).color.setScalar(nah * (0.3 + a.nacht * 0.3));
    const blinkt = fliegt ? blinken(t) : 0;
    u.stern.visible = blinkt > 0.01;
    u.stern.position.set(f.x, f.y, f.z);
    u.stern.rotation.set(-0.7, 0, blinkt * 0.9);
    u.stern.scale.setScalar(Math.max(0.001, blinkt * 1.1));
    u.rauch.beginne(); u.tropfen.beginne();
    wolken(t, von, nach, fliegt, boden, w => {
      M.compose(V.set(w.x, w.y, w.z), Q.identity(), G.setScalar(Math.max(0.001, w.r)));
      if (w.art === 'wasser') u.tropfen.setze(M, FARBE.set('#dff1f5').multiplyScalar(w.hell * dunkel));
      else u.rauch.setze(M, w.art === 'glut' ? FARBE.set('#ffb057') : FARBE.set(w.art === 'russ' ? '#c9c2b8' : '#fbf8f0').multiplyScalar(w.hell * dunkel));
    });
    u.rauch.beende(); u.tropfen.beende();
    const ringe = fliegt ? [] : wellen(t);
    u.ringe.count = ringe.length;
    ringe.forEach(({ r: weit, an }, i) => { u.ringe.setMatrixAt(i, M.makeScale(weit, 1, weit).setPosition(nach.x, WASSERSPIEGEL + 0.02, nach.z)); u.ringe.setColorAt(i, FARBE.setScalar(an * 0.8 * dunkel)); });
    u.ringe.instanceMatrix.needsUpdate = true;
    if (u.ringe.instanceColor) u.ringe.instanceColor.needsUpdate = true;
    if (this.flug! >= dauer(fliegt)) { this.loesche(); this.moment = this.bestellt = false; }
  }

  /** Nach dem Flug: Oben ist sie weg, im Rhein schaut die Spitze heraus und dümpelt. */
  private liege(l: NonNullable<Schnapslage['rakete']>, a: Schnapsauftrag): void {
    const r = this.rakete!;
    if (l.fliegt || (l.geborgen && !this.ziel!.auftritt.sichtbar)) { this.raeumeRakete(r); this.rakete = null; return; }
    const { x, y } = this.ziel!, f = flugbild(ABLAUF.rhein, VON.set(l.feld % a.karte.breite, 0, y), NACH.set(x, WASSERSPIEGEL, y), false), w = 0.022 * Math.sin(a.uhr * 1.1);
    this.richte(r, { ...f, y: f.y + 0.018 * Math.sin(a.uhr * 1.5), dx: f.dx + w, dz: f.dz + w * 0.7 });
    if (l.geborgen) r.gruppe.scale.setScalar(this.ziel!.auftritt.gruppe.scale.x);
    r.tonnen.visible = false;
  }

  private zuende(): NonNullable<Schnapsbilder['feuer']> {
    const gruppe = new Group(), glut = (dicht: number) => new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: dicht, depthWrite: false }), dunst = (dicht: number) => new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: dicht }), kugel = new SphereGeometry(0.1, 9, 7), oben = kugel.attributes.position;
    // Unten dunkler als oben: So sieht jede Kugel nach Wolke aus, ohne dass Licht gerechnet wird.
    kugel.setAttribute('color', new Float32BufferAttribute(Array.from({ length: oben.count }, (_, i) => { const h = 0.86 + 0.14 * Math.min(1, Math.max(-1, (oben.getY(i) + oben.getX(i) * -0.5) * 11)); return [h, h, h + 0.02]; }).flat(), 3));
    const aussen = new Mesh(strahl(false).geometrie(), glut(0.78)), innen = new Mesh(strahl(true).geometrie(), glut(0.95)), kreis = new RingGeometry(0, 1, 24, 6).rotateX(-Math.PI / 2), ort = kreis.attributes.position;
    kreis.setAttribute('color', new Float32BufferAttribute(Array.from({ length: ort.count }, (_, i) => { const h = Math.max(0, 1 - Math.hypot(ort.getX(i), ort.getZ(i))) ** 2.4; return [h, h * 0.55, h * 0.2]; }).flat(), 3));
    const schein = new Mesh(kreis, new MeshBasicMaterial({ vertexColors: true, blending: AdditiveBlending, transparent: true, depthWrite: false }));
    const ringe = new InstancedMesh(new RingGeometry(0.86, 1, 36).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#cfeaf0', blending: AdditiveBlending, transparent: true, depthWrite: false, side: DoubleSide }), 4);
    const stern = new Mesh(blinkstern().geometrie(), new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
    aussen.renderOrder = 3; innen.renderOrder = 4; schein.renderOrder = 3; ringe.renderOrder = 3;
    ringe.frustumCulled = false;
    gruppe.add(aussen, innen, schein, stern, ringe);
    this.gruppe.add(gruppe);
    const rauch = new Schwarm(gruppe, kugel, dunst(0.86), 192, false), tropfen = new Schwarm(gruppe, kugel, dunst(0.92), 192, false);
    return { gruppe, aussen, innen, schein, stern, rauch, tropfen, ringe };
  }
  private loesche(): void {
    const f = this.feuer;
    if (!f) return;
    f.gruppe.traverse(o => { if (o instanceof Mesh) { o.geometry.dispose(); (o.material as Material).dispose(); } if (o instanceof InstancedMesh) o.dispose(); });
    f.gruppe.removeFromParent();
    this.feuer = null;
  }

  /** Neue Partie: alles weg, auch von der Grafikkarte */
  gibFrei(): void {
    this.vergissRakete();
    for (const z of this.zelte) z.auftritt.raeume();
    this.zwerg?.auftritt.raeume();
    this.gruppe.removeFromParent();
    this.stoff.dispose();
  }

  /** Für Tests: Sekunden seit der Zündung */
  get flugzeit(): number | null { return this.flug; }
}
const VON = new Vector3(), NACH = new Vector3();
