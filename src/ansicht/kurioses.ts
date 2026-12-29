import { Group, InstancedMesh, Matrix4, Mesh, Raycaster, Sphere, Vector3, type Ray } from 'three';
import type { Kuriosum } from '../schnittstelle';
import type { Kamera } from './kamera';
import { aufGleis, dampferberg, drehort, elefant, fassbock, FASSORT, FASSWINKEL, gleisring, holzfass, ortsschild, RUNDE, spielzeuglok, spielzeugwagen, tuer, type Hang } from './kuriosmodelle';
import { leuchtstoff, type Licht } from './licht';
import type { Modell } from './modell';
import type { Relief } from './relief';
import { istSatire, Satirebilder } from './satirebilder';

/**
 * Was die Karte über ein Easter Egg wissen muss. `haus` ist 0 oder die Nummer des Hauses auf dem Feld, dann gehört das Bild rund um dieses Haus.
 * Steigt `klicks`, hat gerade jemand draufgehauen, etwa auf das Fass. `fertig` heißt, dass es in dieser Partie schon alles gezeigt hat. Dann läuft das Fass.
 */
export interface Kuriosbild { name: Kuriosum; feld: number; haus: number; klicks: number; fertig: boolean }

export interface Kuriosblick {
  kamera: Kamera;
  /** Uhr für die Bahn. Sie steht still, wenn Bewegung unerwünscht ist. */
  uhr: number;
  sekunden: number;
  ruhig: boolean;
  /** Feld, auf dem die Maus gerade ein neues Haus zeigt, oder -1. Das Ei macht dort Platz. */
  frei: number;
  /** Wo Spuren und Fundstücke verschwinden, weil dort gebaut werden kann oder gerade eine Rakete startet */
  weicht: (feld: number) => boolean;
}

/** Ein aufgestelltes Ei. `lebe` läuft nur, solange es im Bild ist. */
interface Stueck { feld: number; gruppe: Group; lebe?: (bild: Kuriosbild, blick: Kuriosblick) => void }

/** Sekunden für eine Runde der Bahn. So lange dauert ein Monat bei einfachem Tempo, sie ist ja pünktlich. */
const RUNDENZEIT = 24;
/** Abstand der Wagen hinter der Lok und wie groß der Zug gegenüber seinem Modell ist. Breiter passt er nicht zwischen Gleis und Bürgerhäuser. */
const KETTE = [0.13, 0.24], ZUGGROESSE = 1.2;
/** Ein Schlag auf das Fass: Sekunden, größter Ausschlag, Takt und wie schnell es sich beruhigt */
const SCHLAG = { dauer: 0.9, weit: 0.13, takt: 26, ruhe: 5 };

/** Easter Eggs auf der Karte. Sie werfen keinen Schatten und werden auf keiner Grafikstufe ausgedünnt. Gebaut wird nur, was gerade gilt, und danach gleich wieder abgeräumt. Fundstücke und Spuren der Satire teilen sich ein Netz in `satirebilder.ts`. */
export class Fundstuecke {
  readonly gruppe = new Group();
  private readonly stoff;
  private readonly stuecke = new Map<Kuriosum, Stueck>();
  private readonly satire: Satirebilder;
  private liste: readonly Kuriosbild[] = [];

  constructor(private readonly relief: Relief, private readonly breite: number, private readonly licht: Licht) {
    this.stoff = leuchtstoff(licht, 'fahrzeug');
    this.satire = new Satirebilder(this.gruppe, this.stoff, breite, (x, y) => this.boden(x, y));
  }

  zeichne(liste: readonly Kuriosbild[], blick: Kuriosblick): void {
    if (liste !== this.liste) this.stelleAuf(this.liste = liste);
    this.satire.zeichne(blick.weicht, blick.uhr);
    for (const bild of liste) {
      const stueck = this.stuecke.get(bild.name);
      if (!stueck) continue;
      const { gruppe, lebe } = stueck;
      gruppe.visible = bild.haus > 0 || bild.feld !== blick.frei;
      if (lebe && gruppe.visible && imBild(blick.kamera, gruppe.position)) lebe(bild, blick);
    }
  }

  /** Feld des Eis, das der Sehstrahl vor `weit` trifft, oder -1. Es zählt nur, was vom Modell zu sehen ist. Was um ein Haus herum steht, gehört zum Haus. */
  unter(strahl: Ray, weit: number): number {
    const vorn = this.satire.unter(strahl, weit);
    let feld = vorn?.feld ?? -1;
    STRAHL.set(strahl.origin, strahl.direction); STRAHL.far = vorn?.weit ?? weit;
    for (const { name, haus } of this.liste) {
      const s = this.stuecke.get(name), treffer = haus || !s?.gruppe.visible ? null : STRAHL.intersectObject(s.gruppe)[0];
      if (s && treffer) { feld = s.feld; STRAHL.far = treffer.distance; }
    }
    return feld;
  }

  /** Partiewechsel: Formen und Stoff braucht die Grafikkarte nicht mehr. */
  gibFrei(): void { for (const s of this.stuecke.values()) this.raeume(s); this.stuecke.clear(); this.satire.gibFrei(); this.stoff.dispose(); }

  /** Lampen und Fenster, die nachts auf den Boden scheinen */
  lichter(): ReturnType<Satirebilder['lichter']> { return this.satire.lichter(); }

  private stelleAuf(liste: readonly Kuriosbild[]): void {
    for (const [name, s] of this.stuecke) if (!liste.some(b => b.name === name && b.feld === s.feld)) { this.raeume(s); this.stuecke.delete(name); }
    for (const b of liste) if (!istSatire(b.name) && !this.stuecke.has(b.name)) this.stuecke.set(b.name, this.baue(b));
    this.satire.stelleAuf(liste);
  }

  private raeume({ gruppe }: Stueck): void { gruppe.traverse(o => { if (o instanceof Mesh) o.geometry.dispose(); if (o instanceof InstancedMesh) o.dispose(); }); this.gruppe.remove(gruppe); }

  private baue({ name, feld }: Kuriosbild): Stueck {
    const x = feld % this.breite, y = Math.floor(feld / this.breite), fuss = this.boden(x, y), h: Hang = (dx, dz) => this.boden(x + dx, y + dz) - fuss, gruppe = new Group();
    gruppe.position.set(x, fuss, y);
    this.gruppe.add(gruppe);
    const setze = (m: Modell): Mesh => { const netz = new Mesh(m.geometrie(), this.stoff); netz.receiveShadow = true; gruppe.add(netz); return netz; };
    const lebe = AUFBAU[name]?.({ gruppe, h, setze, stoff: this.stoff, licht: this.licht });
    return { feld, gruppe, ...lebe && { lebe } };
  }

  /** Höhe des gezeichneten Bodens. Er ist nur an jedem Viertelfeld genau und dazwischen gerade, sonst schwebt an Hängen alles oder versinkt. */
  private boden(x: number, y: number): number {
    const a = Math.floor(x * 4) / 4, b = Math.floor(y * 4) / 4, u = (x - a) * 4, v = (y - b) * 4, r = this.relief;
    return (r.hoehe(a, b) * (1 - u) + r.hoehe(a + 0.25, b) * u) * (1 - v) + (r.hoehe(a, b + 0.25) * (1 - u) + r.hoehe(a + 0.25, b + 0.25) * u) * v;
  }
}

/** Mit etwas Rand, damit am Bildrand nichts stehen bleibt */
function imBild(k: Kamera, { x, y, z }: Vector3): boolean { const p = k.aufSchirm(x, y, z), rand = k.massstab; return p.vorn && p.x > -rand && p.y > -rand && p.x < k.breite + rand && p.y < k.hoehe + rand; }

interface Baustelle { gruppe: Group; h: Hang; setze: (m: Modell) => Mesh; stoff: InstancedMesh['material']; licht: Licht }
const M = new Matrix4(), STRAHL = new Raycaster(), GROSS = new Vector3().setScalar(ZUGGROESSE);

/** Je Ei: aufbauen und, wenn sich etwas bewegt, sagen wie */
const AUFBAU: Partial<Record<Kuriosum, (b: Baustelle) => Stueck['lebe'] | void>> = {
  nichts: b => void b.setze(ortsschild(b.h)),
  tuer: b => void b.setze(tuer(b.h)),
  elefant: b => void b.setze(elefant(b.h)),
  heide: b => void b.setze(drehort(b.h)),
  schiff: b => void b.setze(dampferberg(b.h)),
  bahn({ gruppe, setze, stoff, licht }) {
    setze(gleisring());
    const lok = setze(spielzeuglok()), wagen = new InstancedMesh(spielzeugwagen().geometrie(), stoff, KETTE.length);
    lok.scale.setScalar(ZUGGROESSE);
    wagen.receiveShadow = true;
    // Die Wagen bleiben immer auf dem Rundkurs. So muss niemand nachrechnen, ob sie im Bild sind.
    wagen.boundingSphere = new Sphere(new Vector3(), 1);
    gruppe.add(wagen);
    return (_, { uhr }) => {
      // Die Bahn gehört zum Rathaus und wächst beim Herauszoomen mit ihm.
      gruppe.scale.setScalar(licht.uGross.value);
      const weg = uhr / RUNDENZEIT * RUNDE, vorn = aufGleis(weg);
      lok.position.set(vorn.x, vorn.y, vorn.z); lok.rotation.y = vorn.winkel;
      KETTE.forEach((k, i) => { const { x, y, z, winkel } = aufGleis(weg - k); wagen.setMatrixAt(i, M.makeRotationY(winkel).scale(GROSS).setPosition(x, y, z)); });
      wagen.instanceMatrix.needsUpdate = true;
    };
  },
  fass({ h, setze }) {
    const bock = setze(fassbock(h, false)), fass = setze(holzfass()), [x, y, z] = FASSORT;
    let voll = false, klicks = 0, seit = SCHLAG.dauer;
    fass.position.set(x, h(x, z) + y, z);
    fass.rotation.set(0, FASSWINKEL, 0, 'YXZ');
    return (bild, { sekunden, ruhig }) => {
      if (bild.fertig !== voll) { voll = bild.fertig; bock.geometry.dispose(); bock.geometry = fassbock(h, voll).geometrie(); }
      if (bild.klicks > klicks && !ruhig) seit = 0;
      klicks = bild.klicks;
      if (seit >= SCHLAG.dauer) return;
      seit = Math.min(SCHLAG.dauer, seit + sekunden);
      const schwung = seit < SCHLAG.dauer ? SCHLAG.weit * Math.exp(-seit * SCHLAG.ruhe) : 0;
      fass.rotation.z = Math.sin(seit * SCHLAG.takt) * schwung;
      fass.rotation.x = -Math.sin(seit * SCHLAG.takt * 0.7) * schwung * 0.6;
      fass.position.y = h(x, z) + y + Math.abs(Math.sin(seit * SCHLAG.takt)) * schwung * 0.12;
    };
  },
};
