import { BackSide, BufferGeometry, DoubleSide, Euler, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type Material } from 'three';
import { GELAENDE, type GebaeudeAnsicht, type GebaeudeTyp, type Karte, type Stadtgesicht, type Stadtstil, type Uebersicht } from '../schnittstelle';
import { bauwerk, brueckenmodell, geruest, GRUNDART, varianten, type Bauart, type Bauwerk } from './gebaeudemodelle';
import { baustellenschatten, leuchtstoff, wahrzeichenschatten, type Licht } from './licht';
import { streu, type Relief } from './relief';

type Ort = [number, number, number];
interface Form { netz: BufferGeometry; hoehe: number; rauch: Ort[]; teile: { netz: BufferGeometry; art: Bauwerk['teile'][number]['art']; ort: Ort }[] }
interface Haus {
  nr: number; typ: GebaeudeTyp; form: Form; reihe: Reihe; platz: number;
  x: number; y: number; z: number; winkel: number;
  /** Laufzeit der beweglichen Teile, zählt nur bei Betrieb */
  lauf: number;
  /** Anteil heller Fenster, folgt weich dem Ziel */
  an: number;
  /** Wie weit die Innenstadt zuletzt gezeichnet wurde */
  bau: number;
}

const HOCH = new Vector3(0, 1, 0), EINS = new Vector3(1, 1, 1), M = new Matrix4(), M2 = new Matrix4(), Q = new Quaternion(), V = new Vector3(), EULER = new Euler();
const aufstellen = (x: number, y: number, z: number, winkel: number): Matrix4 => M.compose(V.set(x, y, z), Q.setFromAxisAngle(HOCH, winkel), EINS);

/** Alle Häuser gleicher Form in einem Zug: der Körper und jedes bewegliche Teil als eigene Instanzen */
class Reihe {
  readonly netze: InstancedMesh[] = [];
  private haus!: InstancedBufferAttribute;
  private platz = 0;
  zahl = 0;

  constructor(private readonly gruppe: Group, private readonly form: Form, private readonly stoff: Material, private readonly schatten: Material | null, private readonly mitTeilen: boolean) {}

  /** Schafft Platz für so viele Häuser. Die Formen selbst bleiben auf der Grafikkarte. */
  beginne(zahl: number): void {
    if (zahl > this.platz) {
      this.raeume();
      this.platz = Math.max(4, Math.ceil(zahl * 1.5));
      this.haus = new InstancedBufferAttribute(new Float32Array(this.platz * 2), 2);
      for (const netz of [this.form.netz, ...this.mitTeilen ? this.form.teile.map(t => t.netz) : []]) {
        const g = new BufferGeometry();
        for (const [name, wert] of Object.entries(netz.attributes)) g.setAttribute(name, wert);
        g.setAttribute('aHaus', this.haus);
        const m = new InstancedMesh(g, this.stoff, this.platz);
        m.frustumCulled = false;
        m.castShadow = m.receiveShadow = true;
        if (this.schatten) m.customDepthMaterial = this.schatten;
        this.netze.push(m);
        this.gruppe.add(m);
      }
    }
    this.zahl = 0;
    for (const m of this.netze) { m.count = zahl; m.visible = zahl > 0; m.instanceMatrix.needsUpdate = true; }
  }

  setze(m: Matrix4, an: number, schnitt: number): number {
    for (const n of this.netze) n.setMatrixAt(this.zahl, m);
    this.wert(this.zahl, an, schnitt);
    return this.zahl++;
  }

  wert(i: number, an: number, schnitt: number): void { this.haus.setXY(i, an, schnitt); this.haus.needsUpdate = true; }

  raeume(): void { for (const m of this.netze) { this.gruppe.remove(m); m.geometry.dispose(); m.dispose(); } this.netze.length = 0; }
}

/** Kerne mit eigenem Gesicht: Köln hat den Dom, München zwei Zwiebeltürme, der Norden Backstein und Kupfer. */
const STADTBILD: Record<string, number> = { Köln: 1, München: 2, Hamburg: 3, Bremen: 3, Hannover: 3, Nürnberg: 4, Frankfurt: 4 };
/** Diese Städte bauen hoch, wenn sie neu bauen. */
const HOCHHAUS = new Set(['Hamburg', 'Essen', 'Frankfurt']);
/** Welcher Kern zu einer Stadt gehört. Bonn hat statt Rathaus und Kirche das Bundeshaus. */
export const kernart = (stadt: string, stil: Stadtgesicht['art'], waechst = false): Bauart => ({ stufe: 1, variante: STADTBILD[stadt] ?? (stadt === 'Bonn' ? 1 : 0), stil, hoch: stil === 'neu' && HOCHHAUS.has(stadt), waechst });
/** Steht auf der Karte schon das neue Gesicht? Solange gebaut wird, noch nicht. */
export const fertigerStil = (g: Pick<GebaeudeAnsicht, 'stil'>): Stadtstil | null => g.stil && g.stil.bau === null && g.stil.art !== 'offen' ? g.stil.art : null;

/** Rand eines Grundstücks und wie weit ein Haus am Hang höchstens angehoben wird */
const RAND = 0.44, HANG = 0.14;

/** Hält für jedes Gebäude der Partie ein 3D-Modell bereit. Gleiche Häuser teilen sich einen Zeichenaufruf. */
export class Bauten {
  readonly gruppe = new Group();
  readonly licht: Licht = { uNacht: { value: 0 }, uGross: { value: 1 } };
  readonly stoff = leuchtstoff(this.licht, 'haus');
  private readonly rohbau = Object.assign(leuchtstoff(this.licht, 'baustelle'), { side: DoubleSide, shadowSide: BackSide });
  private readonly rohbauschatten = baustellenschatten();
  private readonly wahrzeichen = leuchtstoff(this.licht, 'wahrzeichen');
  private readonly wahrzeichenschatten = wahrzeichenschatten(this.licht);
  private readonly kernbau = Object.assign(leuchtstoff(this.licht, 'kernbau'), { side: DoubleSide, shadowSide: BackSide });
  private readonly kernbauschatten = baustellenschatten(this.licht);
  private readonly schein = new MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false, roughness: 1 });
  private readonly formen = new Map<string, Form>();
  private readonly geruestformen = new Map<string, Form>();
  private readonly reihen = new Map<string, Reihe>();
  private haeuser = new Map<number, Haus>();
  private readonly brueckenform: Form;
  private readonly bruecken: Reihe;
  private readonly vorschau = new Mesh(undefined, this.schein);
  private kartenstand = -1;
  private bestand = '';
  /** Uhr des letzten Bildes. Steht sie, ist wenig Bewegung erwünscht. */
  private uhr = -1;

  constructor(private readonly relief: Relief, private readonly farbe: string) {
    this.vorschau.visible = false;
    this.brueckenform = { netz: brueckenmodell().geometrie(), hoehe: 0, rauch: [], teile: [] };
    this.bruecken = new Reihe(this.gruppe, this.brueckenform, this.stoff, null, false);
    this.gruppe.add(this.vorschau);
  }

  /** Welche Fassung ein Haus der Partie bekommt. Der Platz entscheidet, damit sie nach dem Laden gleich bleibt. */
  static art(g: GebaeudeAnsicht): Bauart {
    if (g.typ === 'sitz' && !g.stil) return GRUNDART;
    if (g.typ === 'sitz' || g.typ === 'stadtkern') return kernart(g.name, g.stil?.art ?? 'offen', (g.stil?.bau ?? null) !== null);
    return hausart(g.typ, g.x, g.y, g.stufe ?? 1, fertigerStil(g));
  }

  form(typ: GebaeudeTyp, art: Bauart = GRUNDART): Form {
    const name = formname(typ, art);
    let f = this.formen.get(name);
    if (!f) {
      const b = bauwerk(typ, this.farbe, art);
      this.formen.set(name, f = { netz: b.modell.geometrie(art.waechst), hoehe: b.modell.hoehe, rauch: b.rauch, teile: b.teile.map(t => ({ netz: t.modell.geometrie(art.waechst), art: t.art, ort: t.ort })) });
    }
    return f;
  }

  private geruestform(name: string, hoehe: number): Form {
    let f = this.geruestformen.get(name);
    if (!f) this.geruestformen.set(name, f = { netz: geruest(hoehe).geometrie(), hoehe, rauch: [], teile: [] });
    return f;
  }

  /** Höhe über dem Boden, bei der Schilder über dem Haus stehen */
  hoehe(g: GebaeudeAnsicht): number { return this.form(g.typ, Bauten.art(g)).hoehe * (g.typ === 'sitz' || g.typ === 'stadtkern' ? this.licht.uGross.value : 1); }

  /** Die Tür zeigt zum Weg. Häuser stehen immer gerade auf ihrem Feld, sonst stoßen Nachbarn aneinander. */
  private winkel(typ: GebaeudeTyp, pfad: readonly number[], karte: Karte, x: number, y: number): number {
    if (pfad.length < 2) {
      if (typ === 'ruine') return Math.floor(streu(x, y, 95) * 4) * Math.PI / 2;
      return karte.staedte.length || typ !== 'sitz' ? 0 : Math.PI / 4;
    }
    const n = karte.breite, dx = (pfad[1] % n) - (pfad[0] % n), dy = Math.floor(pfad[1] / n) - Math.floor(pfad[0] / n);
    if (dx && dy) return !karte.bebaut[pfad[0] + dy * n] ? Math.atan2(0, dy) : Math.atan2(dx, 0);
    return Math.atan2(dx, dy);
  }

  /** Wie viele Fenster abends hell werden: in Wohnungen nach Bewohnern und Strom, in Betrieben, solange sie laufen */
  private helligkeit(g: GebaeudeAnsicht, karte: Karte, staat: Uebersicht['staat']): number {
    if (g.bau || g.typ === 'ruine') return 0;
    if (g.typ === 'wohnhaus') {
      const b = staat.bezirke[karte.bezirk[g.feld]], bewohnt = b?.wohnraum ? Math.min(1, b.einwohner / b.wohnraum) : 0;
      return bewohnt * (0.32 + 0.4 * staat.strom.deckung);
    }
    if (g.typ === 'sitz' || g.typ === 'stadtkern') return 0.72;
    if (g.typ === 'lagerhaus' || g.typ === 'vorposten') return 0.5;
    return laeuft(g) ? 0.95 : 0;
  }

  gleicheAb(lage: Uebersicht, karte: Karte, sekunden: number, uhr: number): void {
    const { gebaeude, staat } = lage, bestand = gebaeude.map(g => `${g.nr}${g.typ}${g.stufe ?? ''}${g.bau ? 'b' : ''}`).join() + karte.stand;
    if (bestand !== this.bestand) { this.bestand = bestand; this.stelleAuf(gebaeude, karte, staat); }
    if (karte.stand !== this.kartenstand) { this.kartenstand = karte.stand; this.baueBruecken(karte); }
    for (const g of gebaeude) {
      const h = this.haeuser.get(g.nr)!;
      if (g.bau) { h.reihe.wert(h.platz, 0, 0.03 + g.bau.fortschritt * h.form.hoehe); continue; }
      const bau = g.stil?.bau ?? 99, ziel = this.helligkeit(g, karte, staat), zug = Math.max(-sekunden * 0.6, Math.min(sekunden * 0.6, ziel - h.an));
      // Der Baufortschritt ist nur eine Zahl je Haus. Neu aufgestellt wird erst wieder, wenn die Innenstadt fertig ist.
      if (Math.abs(zug) > 0.0005 || Math.abs(bau - h.bau) > 0.002) { h.an += zug; h.reihe.wert(h.platz, h.an, h.bau = bau); }
      if (laeuft(g) || g.typ === 'flusskraftwerk' || bau <= 1 && uhr !== this.uhr) h.lauf += sekunden;
      if (h.form.teile.length) this.bewege(h, uhr);
    }
    this.uhr = uhr;
  }

  private stelleAuf(gebaeude: readonly GebaeudeAnsicht[], karte: Karte, staat: Uebersicht['staat']): void {
    const vorher = this.haeuser, gruppen = new Map<string, GebaeudeAnsicht[]>();
    this.haeuser = new Map();
    for (const g of gebaeude) {
      const name = formname(g.typ, Bauten.art(g)) + (g.bau ? ':bau' : '');
      const liste = gruppen.get(name);
      if (liste) liste.push(g); else gruppen.set(name, [g]);
    }
    for (const [name, r] of this.reihen) if (!gruppen.has(name.replace(':geruest', ''))) { r.raeume(); this.reihen.delete(name); }
    for (const [name, liste] of gruppen) {
      const form = this.form(liste[0].typ, Bauten.art(liste[0])), bau = !!liste[0].bau, r = this.reihe(name, form, bau), stangen = bau ? this.reihe(`${name}:geruest`, this.geruestform(name, form.hoehe), false) : null;
      r.beginne(liste.length);
      stangen?.beginne(liste.length);
      for (const g of liste) {
        const alt = vorher.get(g.nr), winkel = this.winkel(g.typ, g.pfad, karte, g.x, g.y), y = this.boden(g) - 0.01, an = alt?.an ?? this.helligkeit(g, karte, staat), hoch = g.stil?.bau ?? 99, m = aufstellen(g.x, y, g.y, winkel);
        this.haeuser.set(g.nr, { nr: g.nr, typ: g.typ, form, reihe: r, platz: r.setze(m, an, hoch), x: g.x, y, z: g.y, winkel, lauf: alt?.lauf ?? g.nr * 1.7, an, bau: hoch });
        stangen?.setze(m, 0, 99);
      }
    }
  }

  /** Wohnhäuser stehen auf dem höchsten Punkt ihres Grundstücks, sonst stecken am Hang Autos und Vorgärten im Boden. Dicht an einem Berg zählt nur, was sich mit dem Sockel ausgleichen lässt. */
  private boden(g: GebaeudeAnsicht): number {
    const mitte = this.relief.hoehe(g.x, g.y);
    if (g.typ !== 'wohnhaus') return mitte;
    let hoch = mitte;
    for (let dx = -RAND; dx <= RAND; dx += RAND / 2) for (let dy = -RAND; dy <= RAND; dy += RAND / 2) hoch = Math.max(hoch, this.relief.hoehe(g.x + dx, g.y + dy));
    return Math.min(hoch, mitte + HANG);
  }

  private reihe(name: string, form: Form, bau: boolean): Reihe {
    let r = this.reihen.get(name);
    if (!r) {
      const [stoff, schatten] = bau ? [this.rohbau, this.rohbauschatten] : !/^(stadtkern|sitz):/.test(name) ? [this.stoff, null] : name.endsWith(WAECHST) ? [this.kernbau, this.kernbauschatten] : [this.wahrzeichen, this.wahrzeichenschatten];
      this.reihen.set(name, r = new Reihe(this.gruppe, form, stoff, schatten, !bau));
    }
    return r;
  }

  private bewege(h: Haus, uhr: number): void {
    h.form.teile.forEach((t, i) => {
      const netz = h.reihe.netze[i + 1];
      if (!netz) return;
      let x = 0, y = 0, z = 0, hoch = 1;
      if (t.art === 'pumpe') x = Math.sin(h.lauf * 2.2) * 0.32;
      else if (t.art === 'rad') x = Math.sin(h.lauf * 0.5) * 9;
      else if (t.art === 'wasserrad') x = h.lauf * 0.9;
      else if (t.art === 'fluegel') z = -h.lauf * 1.1 - h.nr;
      else if (t.art === 'saege') z = -h.lauf * 9;
      // Der Ausleger schwenkt über dem Markt und kommt weder an die Kirche noch an den Zwerg.
      else if (t.art === 'kran') y = -2.02 + Math.sin(h.lauf * 0.35) * 0.33;
      else { y = Math.sin(uhr * 1.7 + h.nr) * 0.28 + 0.5 - h.winkel; hoch = 1 + Math.sin(uhr * 3.1 + h.nr) * 0.05; }
      aufstellen(h.x, h.y, h.z, h.winkel);
      const g = h.typ === 'sitz' || h.typ === 'stadtkern' ? this.licht.uGross.value : 1;
      M2.makeRotationFromEuler(EULER.set(x, y, z)).setPosition(t.ort[0] * g, t.ort[1] * g, t.ort[2] * g);
      if (hoch !== 1) M2.scale(V.set(1, hoch, 1));
      netz.setMatrixAt(h.platz, M.multiply(M2));
      netz.instanceMatrix.needsUpdate = true;
    });
  }

  private baueBruecken(karte: Karte): void {
    const n = karte.breite, felder: number[] = [], seiten = [[0, -1], [0, 1], [-1, 0], [1, 0]] as const;
    karte.weg.forEach((w, f) => { if (w && karte.gelaende[f] === GELAENDE.fluss) felder.push(f); });
    this.bruecken.beginne(felder.length);
    for (const f of felder) {
      // Die Brücke verbindet zwei Wege. Häuser am Ufer zählen nur, wenn dort sonst nichts anschließt.
      const wege = seiten.filter(([x, y]) => karte.weg[f + y * n + x]), enden = wege.length > 1 ? wege : [...wege, ...seiten.filter(([x, y]) => karte.bebaut[f + y * n + x])];
      const a = enden[0] ?? seiten[0], b = enden.find(e => e[0] === -a[0] && e[1] === -a[1]) ?? enden[1] ?? [-a[0], -a[1]], ecke = (a[0] + b[0]) || (a[1] + b[1]) ? 0.16 : 0;
      this.bruecken.setze(aufstellen(f % n + (a[0] + b[0]) * ecke, 0, Math.floor(f / n) + (a[1] + b[1]) * ecke, Math.atan2(b[0] - a[0], b[1] - a[1])), 0, 99);
    }
  }

  /** Durchscheinendes Modell unter der Maus */
  zeigeVorschau(typ: GebaeudeTyp | null, x: number, y: number, pfad: readonly number[] | null, geht: boolean, karte: Karte, stil: Stadtstil | null): void {
    this.vorschau.visible = !!typ;
    if (!typ) return;
    this.vorschau.geometry = this.form(typ, hausart(typ, x, y, 1, stil)).netz;
    this.vorschau.position.set(x, Math.max(0, this.relief.hoehe(x, y)) + 0.01, y);
    this.vorschau.rotation.y = this.winkel(typ, pfad ?? [], karte, x, y);
    this.schein.color.set(geht ? '#e9ffd9' : '#ff8d78');
  }

  /** Stellen, an denen gerade Rauch aufsteigt. Steht ein Betrieb still, bleibt der Schlot kalt, und ohne Kohle auch der Ofen daheim. */
  schlote(gebaeude: readonly GebaeudeAnsicht[]): { nr: number; x: number; y: number; z: number; stark: boolean }[] {
    const orte: { nr: number; x: number; y: number; z: number; stark: boolean }[] = [];
    for (const g of gebaeude) {
      const h = this.haeuser.get(g.nr), haus = g.typ === 'wohnhaus';
      if (!h || g.bau || (haus ? g.lage.fehlt === 'kohle' : !laeuft(g))) continue;
      const s = Math.sin(h.winkel), c = Math.cos(h.winkel);
      h.form.rauch.forEach(([x, y, z], i) => orte.push({ nr: g.nr * 4 + i, x: h.x + x * c + z * s, y: h.y + y, z: h.z - x * s + z * c, stark: !haus }));
    }
    return orte;
  }

  /** Neue Partie: Formen, Reihen und Stoffe braucht die Grafikkarte nicht mehr. */
  gibFrei(): void {
    for (const r of [...this.reihen.values(), this.bruecken]) r.raeume();
    for (const f of [...this.formen.values(), ...this.geruestformen.values(), this.brueckenform]) for (const n of [f.netz, ...f.teile.map(t => t.netz)]) n.dispose();
    for (const s of [this.stoff, this.rohbau, this.rohbauschatten, this.wahrzeichen, this.wahrzeichenschatten, this.kernbau, this.kernbauschatten, this.schein]) s.dispose();
  }

  /** Lichtinseln auf dem Boden, damit Städte nachts von weitem leuchten */
  lichter(): { x: number; y: number; z: number; staerke: number }[] {
    return [...this.haeuser.values()].filter(h => h.an > 0.02).map(h => ({ x: h.x, y: h.y, z: h.z, staerke: h.an * (h.typ === 'stadtkern' || h.typ === 'sitz' ? 1.5 : 1) }));
  }
}

const WAECHST = ':waechst';
const formname = (typ: GebaeudeTyp, { stufe, variante, stil, hoch, waechst }: Bauart): string => `${typ}:${stufe}:${variante}${stil ? `:${stil}` : ''}${hoch ? ':hoch' : ''}${waechst ? WAECHST : ''}`;
const hausart = (typ: GebaeudeTyp, x: number, y: number, stufe: number, stil: Stadtstil | null): Bauart => ({ stufe, variante: Math.floor(streu(x, y, 90 + stufe) * varianten(typ, stil ?? undefined)), stil: stil ?? undefined });

/** Arbeitet der Betrieb gerade wirklich? */
const laeuft = (g: GebaeudeAnsicht): boolean => !g.bau && g.arbeit !== null && g.lage.art !== 'problem';
