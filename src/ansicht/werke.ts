import { DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, type Material } from 'three';
import type { Karte, Werk, Werkbild } from '../schnittstelle';
import { baustellenschatten, leuchtstoff, type Licht } from './licht';
import { Modell } from './modell';
import type { Relief } from './relief';
import { strassen } from './strecken';
import { fernsehturm, kran, messe, messebaustelle, schalung, strassenbau, TURM, turmbaustelle } from './werkmodelle';

/* Die großen Werke auf der Karte. Hier entsteht nur das Bild: Wie weit eines ist, sagt `Werkbild`, und eine Zahl schneidet das Modell zu. */

export interface Werkauftrag {
  werke: readonly Werkbild[];
  karte: Karte;
  /** Echte Sekunden seit dem letzten Bild und Spielsekunden, die dabei vergangen sind */
  sekunden: number; spielsekunden: number;
  /** Wenig Bewegung erwünscht: Nichts wächst sichtbar, und nichts dreht sich. */
  ruhig: boolean;
}

/** Was sich auf der Baustelle bewegt. `stelle` sagt, ob es bei diesem Fortschritt noch zu sehen ist. */
interface Geraet { modell: Modell; stelle(netz: Mesh, fortschritt: number, lauf: number): boolean }
interface Bauplan {
  /** null: Vom Werk selbst ist noch nichts zu sehen */
  werk: ((m: Modell) => void) | null;
  baustelle: (m: Modell) => Geraet | null;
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
      return { modell: schalung(), stelle: (n, f, lauf) => { n.position.y = f < 0.64 ? (f - 0.07) / 0.57 * TURM.korb : TURM.korb + (f < 0.84 ? 0.02 + (f - 0.64) * 1.5 : 0.34); n.rotation.y = lauf * 0.12; return f > 0.07 && f < 0.95; } };
    },
  },
  messe: {
    werk: messe, bis: 0.86, hoehe: 1.45, breite: 1.4,
    baustelle: m => { messebaustelle(m); const modell = kran(m, -0.95, -0.02, 1.15); return { modell, stelle: (n, f, lauf) => { n.position.set(-0.95, 1.1, -0.02); n.rotation.y = 0.9 + Math.sin(lauf * 0.21) * 0.8; return f < 0.72; } }; },
  },
  autobahn: { werk: null, bis: 1, hoehe: 0.3, breite: 0.5, baustelle: m => { strassenbau(m); return null; } },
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
/** Die Autobahn beginnt so viele Stützpunkte hinter der Stadt, so weit neben der alten Straße. */
const ANFANG = 9, NEBEN = 0.42;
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

/** Mitte der Baustelle in Feldern. Die Autobahn beginnt neben der alten Straße von Hannover nach Frankfurt. */
export function werkort(w: Werkbild, karte: Karte): { x: number; y: number } {
  const n = karte.breite, seite = Math.sqrt(w.felder.length);
  if (w.feld >= 0) return { x: w.feld % n + (seite - 1) / 2, y: Math.floor(w.feld / n) + (seite - 1) / 2 };
  const [von, nach] = ['Hannover', 'Frankfurt'].map(name => karte.staedte.find(s => s.name === name)!.feld), s = strassen(karte).find(({ felder }) => [von, nach].every(f => f === felder[0] || f === felder.at(-1)));
  const punkte = s ? s.felder[0] === von ? s.punkte : [...s.punkte].reverse() : [{ x: von % n + 1, y: Math.floor(von / n) + 1 }, { x: von % n + 1, y: Math.floor(von / n) + 2 }], i = Math.min(ANFANG, punkte.length - 2), a = punkte[i], b = punkte[i + 1], l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: a.x + (b.y - a.y) / l * NEBEN, y: a.y - (b.x - a.x) / l * NEBEN };
}

interface Stand { was: Werk; feld: number; gruppe: Group; netz: InstancedMesh | null; schnitt: InstancedBufferAttribute; baustelle: Mesh; geraet: { netz: Mesh; stelle: Geraet['stelle'] } | null; zeigt: number; lauf: number; fertig: boolean }

export class Werke {
  readonly gruppe = new Group();
  private readonly beton: Material;
  private readonly bretter: Material;
  private readonly schatten: Material;
  private readonly alle: Stand[] = [];
  private erst = true;
  private breite = 1;

  constructor(private readonly relief: Relief, licht: Licht) {
    // Ein Werk steht fest auf seinem Feld und wächst beim Herauszoomen nicht mit.
    const l = { uNacht: licht.uNacht, uGross: { value: 1 } };
    this.beton = leuchtstoff(l, 'kernbau');
    // Im Rohbau fehlt die Rückwand. Ohne beide Seiten wäre sein Schatten hohl.
    this.beton.shadowSide = DoubleSide;
    this.bretter = leuchtstoff(l, 'fahrzeug');
    this.schatten = baustellenschatten(l);
  }

  zeichne({ werke, karte, sekunden, spielsekunden, ruhig }: Werkauftrag): void {
    this.breite = karte.breite;
    for (const w of werke) {
      const s = this.alle.find(x => x.was === w.was && x.feld === w.feld) ?? this.baue(w, karte), plan = WERKPLAN[w.was], soll = modellstand(w.was, w.fortschritt), sofort = this.erst || ruhig;
      const weg = soll - s.zeigt, neu = sofort || Math.abs(weg) < 0.0004 ? soll : s.zeigt + weg * (1 - Math.exp(-sekunden * FOLGT)), fertig = w.fertig !== null && w.fortschritt >= 1;
      if (neu !== s.zeigt || fertig !== s.fertig) { s.zeigt = neu; s.fertig = fertig; s.schnitt.setXY(0, fertig ? 0.9 : 0.15, neu); s.schnitt.needsUpdate = true; }
      s.baustelle.visible = neu < plan.bis;
      if (!s.geraet) continue;
      if (!w.ruht && !ruhig) s.lauf += spielsekunden;
      s.geraet.netz.visible = s.geraet.stelle(s.geraet.netz, neu, s.lauf);
    }
    this.erst = false;
  }

  /** Welches Werk auf diesem Feld steht. Bei der Autobahn ist es das Bauschild. */
  auf(feld: number): Werk | null {
    const x = feld % this.breite, y = Math.floor(feld / this.breite);
    return this.alle.find(({ gruppe: { position: p } }) => feld >= 0 && Math.max(Math.abs(p.x - x), Math.abs(p.z - y)) < 0.55)?.was ?? null;
  }

  /** Hohe Dinge, denen die Ortsschilder ausweichen */
  hohes(): { x: number; y: number; fuss: number; hoehe: number; breite: number }[] {
    return this.alle.map(({ was, gruppe: { position: p }, zeigt }) => ({ x: p.x, y: p.z, fuss: p.y, hoehe: Math.max(0.3, WERKPLAN[was].hoehe * Math.min(1, zeigt * 1.2)), breite: WERKPLAN[was].breite }));
  }

  /** Helle Flecken am Boden bei Nacht. Auf der Baustelle ist Feierabend. */
  lichter(): { x: number; y: number; z: number; staerke: number }[] { return this.alle.filter(s => s.fertig).map(({ gruppe: { position: p } }) => ({ x: p.x, y: p.y, z: p.z, staerke: 1.5 })); }

  private baue(w: Werkbild, karte: Karte): Stand {
    const plan = WERKPLAN[w.was], gruppe = new Group(), schnitt = new InstancedBufferAttribute(new Float32Array([0.15, 0]), 2), bretter = new Modell(), geraet = plan.baustelle(bretter);
    const fest = (m: Modell, schatten: boolean): Mesh => { const n = new Mesh(m.geometrie(), this.bretter); n.castShadow = schatten; n.receiveShadow = true; gruppe.add(n); return n; };
    const netz = plan.werk && rohbau(plan.werk, this.beton, this.schatten, schnitt);
    if (netz) gruppe.add(netz);
    this.stelle(gruppe, w, karte);
    this.gruppe.add(gruppe);
    const s: Stand = { was: w.was, feld: w.feld, gruppe, netz, schnitt, baustelle: fest(bretter, !plan.werk), geraet: geraet && { netz: fest(geraet.modell, true), stelle: geraet.stelle }, zeigt: 0, lauf: 0, fertig: false };
    this.alle.push(s);
    return s;
  }

  /** Auf den höchsten Punkt des Grundstücks, damit am Hang nichts im Boden steckt */
  private stelle({ position }: Group, w: Werkbild, karte: Karte): void {
    const { x, y } = werkort(w, karte), weit = Math.sqrt(w.felder.length) / 2 - 0.06;
    let hoch = -Infinity;
    if (w.feld >= 0) for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) hoch = Math.max(hoch, this.relief.hoehe(x + dx * weit / 2, y + dy * weit / 2));
    position.set(x, w.feld < 0 ? this.relief.hoehe(x, y) : Math.min(hoch, this.relief.hoehe(x, y) + 0.24), y);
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
