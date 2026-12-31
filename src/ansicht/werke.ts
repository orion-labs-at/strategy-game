import { DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, type Material } from 'three';
import type { Karte, Werk, Werkbild } from '../schnittstelle';
import { besucherzahl, gaestezahl, type Festplatz } from './gaeste';
import type { Aufzug } from './leben';
import { baustellenschatten, leuchtstoff, type Licht } from './licht';
import { Modell } from './modell';
import type { Punkt } from './kamera';
import type { Relief } from './relief';
import { DECKE, linie, naechster, plaetze, trasse, type Platz, type Trasse } from './trasse';
import { autobahn, baggerstelle, betonBis, FAHNEN, fernsehturm, kran, messe, messebaustelle, messefahnen, raststaette, schalung, streckenbaustelle, TURM, turmbaustelle, ueberfuehrung } from './werkmodelle';

/* Die großen Werke auf der Karte. Hier entsteht nur das Bild: Wie weit eines ist, sagt `Werkbild`, und eine Zahl schneidet das Modell zu. */

export interface Werkauftrag {
  werke: readonly Werkbild[];
  karte: Karte;
  /** Echte Sekunden seit dem letzten Bild und Spielsekunden, die dabei vergangen sind */
  sekunden: number; spielsekunden: number;
  /** Uhr für den Wind */
  uhr: number;
  /** Wenig Bewegung erwünscht: Nichts wächst sichtbar, und nichts dreht sich. */
  ruhig: boolean;
}

/** Was sich auf der Baustelle bewegt. `stelle` sagt, ob es bei diesem Fortschritt noch zu sehen ist. */
interface Geraet { modell: Modell; stelle(netz: Mesh, fortschritt: number, lauf: number): boolean }
interface Bauplan {
  /** null: liegt auf keinem Feld, siehe `trasse.ts` */
  werk: ((m: Modell) => void) | null;
  baustelle: (m: Modell) => Geraet | null;
  /** Was am fertigen Werk im Wind weht */
  fahnen?: (m: Modell) => void;
  /** Bis zu diesem Fortschritt liegen Bretter und Bagger da. */
  bis: number;
  hoehe: number; breite: number;
  /** So weit ist das Modell am Ende jeder Stufe, damit zu sehen ist, was in der Auskunft steht. Ohne Angabe in gleichen Schritten */
  stufen?: readonly number[];
}
export const WERKPLAN: Record<Werk, Bauplan> = {
  fernsehturm: {
    werk: fernsehturm, bis: 0.9, hoehe: TURM.hoch, breite: 0.45, stufen: [0.1, 0.64, 0.86, 0.95, 1],
    baustelle: m => {
      turmbaustelle(m);
      // Die Schalung sitzt auf dem obersten Beton, danach trägt sie erst den Korb und dann den Mast.
      return { modell: schalung(), stelle: (n, f, lauf) => { n.position.y = f < 0.64 ? (f - 0.07) / 0.57 * TURM.korb : TURM.korb + Math.min(0.33, (f - 0.64) * 1.75); n.rotation.y = lauf * 0.12; return f > 0.07 && f < 0.95; } };
    },
  },
  messe: {
    werk: messe, fahnen: messefahnen, bis: 0.86, hoehe: 1.45, breite: 1.4,
    baustelle: m => { messebaustelle(m); const modell = kran(m, -0.95, -0.02, 1.15); return { modell, stelle: (n, f, lauf) => { n.position.set(-0.95, 1.1, -0.02); n.rotation.y = 0.9 + Math.sin(lauf * 0.21) * 0.8; return f < 0.72; } }; },
  },
  autobahn: { werk: null, bis: 0.97, hoehe: 0.3, breite: 0.5, baustelle: m => { streckenbaustelle(m); return null; } },
};

/** Vom bezahlten Anteil zum Stand des Modells */
export function modellstand(was: Werk, anteil: number): number {
  const { stufen } = WERKPLAN[was];
  if (!stufen) return anteil;
  const x = Math.min(anteil, 1) * stufen.length, i = Math.min(Math.floor(x), stufen.length - 1), a = i ? stufen[i - 1] : 0;
  return a + (stufen[i] - a) * (x - i);
}

/** So schnell folgt das Bild einer neuen Monatsrate. */
const FOLGT = 1.6;
const EINS = new Matrix4();

/** Ein Modell, das bis zu einem Fortschritt gebaut ist. Den Fortschritt trägt `schnitt`, das Modell selbst bleibt, wie es ist. */
export function rohbau(bau: (m: Modell) => void, stoff: Material, schatten: Material, schnitt: InstancedBufferAttribute): InstancedMesh {
  const m = new Modell();
  bau(m);
  const netz = new InstancedMesh(m.geometrie(true).setAttribute('aHaus', schnitt), stoff, 1);
  netz.setMatrixAt(0, EINS);
  netz.castShadow = netz.receiveShadow = true;
  netz.customDepthMaterial = schatten;
  return netz;
}

const LEER: Platz = { rast: -1, bruecke: [] };
/** Die Feier in echten Sekunden: wann die Schere zubeißt und wann alle wieder nach Hause gehen */
const FEIER = { schnitt: 2.2, ende: 16 };
/** Wo das Band hängt, von der Mitte des Grundstücks aus. Bei der Autobahn quer über beide Fahrbahnen */
const BAND: Record<Werk, Pick<Festplatz, 'band' | 'breit' | 'reihen'> & { x: number; z: number }> = {
  autobahn: { x: 0, z: 0, band: 0.27, breit: 0.24, reihen: 4 }, fernsehturm: { x: 0, z: 0.28, band: 0.17, breit: 0.3, reihen: 1 }, messe: { x: -0.2, z: 0.33, band: 0.3, breit: 0.36, reihen: 2 },
};
/** So viele Punkte vor der Raststätte ist die Autobahn am schönsten. Um das Band herum bleibt sie frei. */
const VOR_DER_RAST = 5, SPERRE = 6;
/** Mitte des Bauplatzes in Feldern. Die Autobahn zeigt erst, wo gebaggert wird, und am Ende ihr schönstes Stück vor der Raststätte. */
export function werkort(w: Werkbild, karte: Karte): Punkt {
  const n = karte.breite, seite = Math.sqrt(w.felder.length);
  if (w.feld >= 0) return { x: w.feld % n + (seite - 1) / 2, y: Math.floor(w.feld / n) + (seite - 1) / 2 };
  const weg = linie(karte), l = weg.length - 1, { rast } = plaetze(karte, weg, LEER), stadt = karte.staedte.find(s => s.name === 'Hannover');
  if (l < 1) return stadt ? { x: stadt.x, y: stadt.y + 1 } : { x: n / 2, y: n / 2 };
  return weg[w.fortschritt < 1 ? Math.round(baggerstelle(modellstand(w.was, w.fortschritt)) * l) : rast < 0 ? Math.round(l / 2) : Math.max(0, naechster(weg, rast % n, Math.floor(rast / n)) - VOR_DER_RAST)];
}

interface Stand { was: Werk; feld: number; gruppe: Group; netz: InstancedMesh | null; schnitt: InstancedBufferAttribute; /** Der Bautrupp der Autobahn zieht mit. Bei den anderen liegen Bretter und Bagger im Netz des Werks. */ baustelle: Mesh | null; geraet: { netz: Mesh; stelle: Geraet['stelle'] } | null; /** So viele Ecken bleiben, wenn die Baustelle weggeräumt ist. */ ecken: number; zeigt: number; lauf: number; fertig: boolean; einweihen: boolean; lage: Trasse | null }

export class Werke {
  readonly gruppe = new Group();
  private readonly beton: Material;
  private readonly bretter: Material;
  private readonly schatten: Material;
  private readonly wind = { value: 0 };
  private feier: { was: Werk; zeit: number; gefeiert: boolean } | null = null;
  private readonly alle: Stand[] = [];
  /** Der Weg der Autobahn, solange es eine gibt, und was an ihm steht */
  private weg: readonly Punkt[] = [];
  private platz = LEER;
  private lage: Trasse | null = null;
  private frei: readonly number[] = [];
  private stand = -1;
  private erst = true;
  private breite = 1;

  constructor(private readonly relief: Relief, licht: Licht) {
    // Ein Werk steht fest auf seinem Feld und wächst beim Herauszoomen nicht mit.
    const l = { uNacht: licht.uNacht, uGross: { value: 1 } };
    const beton = this.beton = leuchtstoff(l, 'kernbau'), bisher = beton.onBeforeCompile;
    // Im Rohbau fehlt die Rückwand. Ohne beide Seiten wäre sein Schatten hohl.
    beton.shadowSide = DoubleSide;
    this.bretter = leuchtstoff(l, 'fahrzeug');
    this.schatten = baustellenschatten(l);
    // Die Fahnen der Messe hängen im selben Netz, und nur dort steht etwas so hoch in dieser Reihe. Je weiter vom Mast, desto mehr weht es.
    const alle = FAHNEN.alle.toFixed(3);
    beton.customProgramCacheKey = () => 'werke';
    beton.onBeforeCompile = (s, maler) => {
      bisher.call(beton, s, maler);
      s.uniforms.uUhr = this.wind;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uUhr;').replace('#include <begin_vertex>', `#include <begin_vertex>
        if (transformed.y > ${FAHNEN.ab - 0.005} && transformed.y < ${FAHNEN.bis} && abs(transformed.z - ${FAHNEN.z + 0.007}) < 0.013) { float von = transformed.x + ${(0.01 - FAHNEN.von).toFixed(3)}, weg = mod(von, ${alle}); transformed.z += sin(weg * 34.0 - uUhr * 4.0 + floor(von / ${alle}) * 1.9) * weg * 0.22; }`);
    };
  }

  /** Felder, die sich die Autobahn für Raststätte und Überführung wünscht. Bäume und Gleise machen dort Platz, gebaut werden darf trotzdem. */
  wuensche(werke: readonly Werkbild[], karte: Karte): readonly number[] {
    if (karte.stand === this.stand || !werke.some(w => w.feld < 0)) return this.frei;
    this.stand = karte.stand;
    const erst = !this.weg.length;
    this.weg = linie(karte);
    const { rast, bruecke } = this.platz = this.weg.length ? plaetze(karte, this.weg, this.platz) : LEER, neu = [...rast < 0 ? [] : [rast], ...bruecke];
    return this.frei = !erst && neu.join() === this.frei.join() ? this.frei : neu;
  }

  /** Legt die Autobahn neu über die Karte, immer nachdem sich Häuser oder Gleise geändert haben */
  verlege(karte: Karte, gleise: readonly (readonly Punkt[])[]): void { this.lage = this.weg.length ? trasse(karte, this.relief, this.weg, gleise) : null; }

  /** Was der Verkehr von der Autobahn wissen muss: Bis `beton` rollt es auf ihr, bis `erde` wird gebaut, und erst nach der Einweihung kommen die schnellen Wagen. */
  get fahrbahn(): { lage: Trasse; beton: number; erde: number; offen: boolean; sperre: readonly [number, number] | null } | null {
    const s = this.alle.find(x => x.feld < 0), l = (this.lage?.punkte.length ?? 0) - 1, zu = !!s && this.haengt(s), k = zu ? this.bandstelle() : 0;
    return s && this.lage ? { lage: this.lage, beton: Math.floor(betonBis(s.zeigt) * l), erde: Math.ceil(baggerstelle(s.zeigt) * l), offen: s.fertig && !zu, sperre: zu ? [k - SPERRE, k + SPERRE] : null } : null;
  }

  /* ---------- Einweihung und Gäste ---------- */

  weiheEin(was: Werk): void { this.feier = { was, zeit: 0, gefeiert: false }; }
  /** Hier hängt noch ein Band, oder es wird gerade gefeiert. */
  private haengt(s: Stand): boolean { return s.fertig && (s.einweihen || this.feier?.was === s.was); }
  /** Punkt der Autobahn, an dem gefeiert wird */
  private bandstelle(): number { const { rast } = this.platz; return rast < 0 ? Math.round((this.lage!.punkte.length - 1) / 2) : Math.max(0, this.stelleBei(rast) - VOR_DER_RAST); }

  private festplatz({ was, feld, gruppe: { position: p } }: Stand): Festplatz | null {
    const { x, z, ...rest } = BAND[was];
    if (feld >= 0) return { ...rest, x: p.x + x, y: p.z + z, winkel: 0, boden: () => p.y + 0.024 };
    if (!this.lage) return null;
    const { punkte, quer, h } = this.lage, k = this.bandstelle(), [a, b] = quer[k], v = a < 0 ? -1 : 1;
    return { ...rest, x: punkte[k].x, y: punkte[k].y, winkel: Math.atan2(-b * v, a * v), boden: (hx, hy) => {
      const i = Math.max(1, Math.min(punkte.length - 2, naechster(punkte, hx, hy))), q = punkte[i], r = punkte[i + 1], dx = r.x - q.x, dy = r.y - q.y, u = ((hx - q.x) * dx + (hy - q.y) * dy) / (dx * dx + dy * dy || 1);
      return h[i] + DECKE + 0.004 + u * (u > 0 ? h[i + 1] - h[i] : h[i] - h[i - 1]);
    } };
  }

  /** Die Schere hat gerade zugebissen: einmal der Ort, danach wieder null */
  schnitt(): Festplatz | null {
    const f = this.feier, s = f && !f.gefeiert && f.zeit >= FEIER.schnitt ? this.alle.find(x => x.was === f.was) : null;
    if (!f || !s) return null;
    f.gefeiert = true;
    return this.festplatz(s);
  }

  /** Band und Festgäste, danach der tägliche Besuch */
  leute(anteil: number): Aufzug[] {
    const f = this.feier;
    return this.alle.filter(s => s.fertig).flatMap((s): Aufzug[] => {
      const platz = this.haengt(s) ? this.festplatz(s) : null, { x, z } = s.gruppe.position, da = f?.was === s.was, zahl = besucherzahl(s.was);
      return [...platz ? [{ form: 'band', platz, offen: da && f!.zeit >= FEIER.schnitt, x: platz.x, y: platz.y, zahl: da ? Math.max(3, Math.round(gaestezahl(platz) * anteil)) : 0 } as const] : [],
        ...zahl && !platz ? [{ form: 'besuch', was: s.was, boden: s.gruppe.position.y + 0.024, x, y: z, zahl: Math.round(zahl * anteil) } as const] : []];
    });
  }

  zeichne({ werke, karte, sekunden, spielsekunden, uhr, ruhig }: Werkauftrag): void {
    this.breite = karte.breite;
    this.wind.value = uhr;
    if (this.feier && (this.feier.zeit += sekunden) > FEIER.ende) this.feier = null;
    for (const w of werke) {
      const s = this.alle.find(x => x.was === w.was && x.feld === w.feld) ?? this.baue(w, karte), plan = WERKPLAN[w.was], soll = modellstand(w.was, w.fortschritt), sofort = this.erst || ruhig;
      const weg = soll - s.zeigt, neu = sofort || Math.abs(weg) < 0.0004 ? soll : s.zeigt + weg * (1 - Math.exp(-sekunden * FOLGT)), fertig = w.fertig !== null && w.fortschritt >= 1;
      s.einweihen = w.einweihen;
      if (neu !== s.zeigt || fertig !== s.fertig) { s.zeigt = neu; s.fertig = fertig; s.schnitt.setXY(0, fertig ? 0.9 : 0.15, neu); s.schnitt.needsUpdate = true; }
      if (s.baustelle) s.baustelle.visible = neu < plan.bis;
      s.netz?.geometry.setDrawRange(0, neu < plan.bis ? Infinity : s.ecken);
      if (w.feld < 0 && this.lage) this.baueBahn(s, this.lage);
      if (!s.geraet) continue;
      if (!w.ruht && !ruhig) s.lauf += spielsekunden;
      s.geraet.netz.visible = s.geraet.stelle(s.geraet.netz, neu, s.lauf);
    }
    this.erst = false;
  }

  /** Welches Werk auf diesem Feld steht. Bei der Autobahn zählt jedes Feld, auf dem schon gebaut wird. */
  auf(feld: number): Werk | null {
    const x = feld % this.breite, y = Math.floor(feld / this.breite), f = this.fahrbahn;
    if (feld < 0) return null;
    if (f && (this.platz.rast === feld && f.beton >= this.stelleBei(feld) || f.lage.punkte.some((p, i) => i <= f.erde && Math.abs(p.x - x) < 0.5 && Math.abs(p.y - y) < 0.5))) return 'autobahn';
    return this.alle.find(({ feld: hier, gruppe: { position: p } }) => hier >= 0 && Math.max(Math.abs(p.x - x), Math.abs(p.z - y)) < 0.55)?.was ?? null;
  }
  private stelleBei(feld: number): number { return naechster(this.lage?.punkte ?? [], feld % this.breite, Math.floor(feld / this.breite)); }

  /** Hohe Dinge, denen die Ortsschilder ausweichen */
  hohes(): { feld: number; x: number; y: number; fuss: number; hoehe: number; breite: number }[] {
    const f = this.fahrbahn, ort = (x: number, y: number, hoehe: number, breite: number) => ({ feld: -1, x, y, fuss: this.relief.hoehe(x, y), hoehe, breite });
    return this.alle.flatMap(({ was, feld, baustelle, gruppe: { position: p }, zeigt }) => feld >= 0 ? [{ feld, x: p.x, y: p.z, fuss: p.y, hoehe: Math.max(0.3, WERKPLAN[was].hoehe * Math.min(1, zeigt * 1.2)), breite: WERKPLAN[was].breite }]
      : f ? [...baustelle?.visible ? [ort(baustelle.position.x, baustelle.position.z, 0.3, 0.5)] : [], ...this.frei.filter(x => f.beton >= this.stelleBei(x)).map(x => ort(x % this.breite, Math.floor(x / this.breite), 0.42, 0.5))] : []);
  }

  /** Helle Flecken am Boden bei Nacht. Auf der Baustelle ist Feierabend. */
  lichter(): { x: number; y: number; z: number; staerke: number }[] {
    const { rast } = this.platz, x = rast % this.breite, z = Math.floor(rast / this.breite);
    return this.alle.filter(s => s.fertig && (s.feld >= 0 || rast >= 0)).map(({ feld, gruppe: { position: p } }) => feld >= 0 ? { x: p.x, y: p.y, z: p.z, staerke: 1.5 } : { x, y: this.relief.hoehe(x, z), z, staerke: 1.1 });
  }

  /** Fahrbahn, Überführung und Raststätte in einem Netz. Neu gebaut wird es nur, wenn sich ihr Weg geändert hat. */
  private baueBahn(s: Stand, lage: Trasse): void {
    const { punkte, quer, h } = lage, l = punkte.length - 1, { rast, bruecke } = this.platz, n = this.breite, i = Math.round(baggerstelle(s.zeigt) * l);
    if (s.baustelle?.visible) { s.baustelle.position.set(punkte[i].x, h[i] + 0.03, punkte[i].y); s.baustelle.rotation.y = Math.atan2(-quer[i][1], quer[i][0]); }
    if (s.lage === lage) return;
    s.lage = lage;
    if (s.netz) { s.gruppe.remove(s.netz); s.netz.geometry.dispose(); s.netz.dispose(); }
    s.gruppe.add(s.netz = rohbau(m => {
      const x = rast % n, z = Math.floor(rast / n), k = rast < 0 ? -1 : naechster(punkte, x, z), seite = k < 0 ? 0 : (x - punkte[k].x) * quer[k][0] + (z - punkte[k].y) * quer[k][1], hoch = this.relief.hoehe(x, z) + 0.03, reife = Math.min(0.95, 0.1 + 0.9 * (k + 5) / l);
      autobahn(m, lage, k < 0 ? undefined : { rast: k, seite: Math.sign(seite), weit: Math.abs(seite) - 0.42, hoch: hoch + 0.02, reife });
      if (k >= 0) m.waechst(reife, reife + 0.04, hoch + 0.5, () => m.bei(x, hoch, z, Math.atan2(-quer[k][0] * seite, -quer[k][1] * seite), () => raststaette(m)), hoch);
      if (!bruecke.length) return;
      const [rechts, links] = bruecke, b = naechster(punkte, (rechts % n + links % n) / 2, (Math.floor(rechts / n) + Math.floor(links / n)) / 2), u = 0.88 * b / l, fuss = Math.min(...[-0.9, 0, 0.9].map(w => this.relief.hoehe(punkte[b].x + quer[b][0] * w, punkte[b].y + quer[b][1] * w)));
      m.waechst(u, u + 0.06, h[b] + 0.45, () => m.bei(punkte[b].x, fuss - 0.02, punkte[b].y, Math.atan2(-quer[b][1], quer[b][0]), () => ueberfuehrung(m, 0.33 + h[b] - fuss)), fuss - 0.02);
    }, this.beton, this.schatten, s.schnitt));
  }

  private baue(w: Werkbild, karte: Karte): Stand {
    const plan = WERKPLAN[w.was], gruppe = new Group(), schnitt = new InstancedBufferAttribute(new Float32Array([0.15, 0]), 2);
    const fest = (m: Modell, schatten: boolean): Mesh => { const n = new Mesh(m.geometrie(), this.bretter); n.castShadow = schatten; n.receiveShadow = true; gruppe.add(n); return n; };
    let geraet: Geraet | null = null, baustelle: Mesh | null = null, ecken = Infinity;
    const netz = plan.werk && rohbau(m => { plan.werk!(m); plan.fahnen?.(m); ecken = m.ecken; m.nurBis(plan.bis, () => { geraet = plan.baustelle(m); }); }, this.beton, this.schatten, schnitt);
    if (netz) gruppe.add(netz); else { const m = new Modell(); geraet = plan.baustelle(m); baustelle = fest(m, false); }
    this.stelle(gruppe, w, karte);
    this.gruppe.add(gruppe);
    const s: Stand = { was: w.was, feld: w.feld, gruppe, netz, schnitt, baustelle, geraet: this.bewegt(geraet, fest), ecken, zeigt: 0, lauf: 0, fertig: false, einweihen: false, lage: null };
    this.alle.push(s);
    return s;
  }

  private bewegt(g: Geraet | null, fest: (m: Modell, schatten: boolean) => Mesh): Stand['geraet'] { return g && { netz: fest(g.modell, true), stelle: g.stelle }; }


  /** Auf den höchsten Punkt des Grundstücks, damit am Hang nichts im Boden steckt. Die Autobahn bringt ihre Orte selbst mit. */
  private stelle({ position }: Group, w: Werkbild, karte: Karte): void {
    if (w.feld < 0) return;
    const { x, y } = werkort(w, karte), weit = Math.sqrt(w.felder.length) / 2 - 0.06;
    let hoch = -Infinity;
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) hoch = Math.max(hoch, this.relief.hoehe(x + dx * weit / 2, y + dy * weit / 2));
    position.set(x, Math.min(hoch, this.relief.hoehe(x, y) + 0.24), y);
  }

  /** Neue Partie: alles weg, auch von der Grafikkarte */
  gibFrei(): void {
    for (const s of this.alle) { s.gruppe.traverse(o => { if (o instanceof Mesh) o.geometry.dispose(); }); s.netz?.dispose(); }
    this.alle.length = 0;
    this.gruppe.clear();
    this.gruppe.removeFromParent();
    for (const m of [this.beton, this.bretter, this.schatten]) m.dispose();
  }
}
