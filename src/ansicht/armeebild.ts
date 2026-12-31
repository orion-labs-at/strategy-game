import { DoubleSide, Group, InstancedBufferAttribute, type InstancedMesh, type Material } from 'three';
import type { Armeefeld, Karte } from '../schnittstelle';
import { BAHN, BAUSTELLE_BIS, kaserne, LAEUFER, MAST, pfloecke, sportplatz, TURNER } from './armeemodelle';
import type { Aufzug } from './leben';
import { baustellenschatten, leuchtstoff, type Licht } from './licht';
import type { Relief } from './relief';
import { rohbau } from './werke';

/* Das Feld bei Bremen auf der Karte: vier Pflöcke, ein Sportplatz oder die Kaserne. Was dort steht, sagt `Armeefeld`. Je Zustand ein einziges Netz, auch mit Fahne, Lastern und Zuschauern. */

export interface Armeeauftrag { armee: Armeefeld | null; karte: Karte; farbe: string; sekunden: number; uhr: number; ruhig: boolean }

/** So schnell folgt das Bild der Sicht. Der Sportplatz steht damit in wenigen Sekunden. */
const FOLGT = 1.1;
/** So viele treten je Division an. */
const TRUPP = 6;
/** Bis hierhin ist auch nachts zu sehen, ob jemand da ist: Anteil der hellen Fenster je Division */
const HELL = [0.06, 0.4, 0.65, 0.9];

/** Vom Aufbau zum Stand des Modells: bis 1 wird gebaut, danach zählen die Divisionen weiter. */
export const feldstand = ({ steht, bau, divisionen }: Armeefeld): number => steht !== 'kaserne' ? 1 : bau < 1 ? bau : Math.max(1, divisionen);

const zahl = (n: number): string => n.toFixed(4);
/** Dasselbe wie `oval` in armeemodelle.ts, dazu die Richtung, in die es geht */
const RUNDE = `
  vec3 runde(float t, float r) {
    float g = ${zahl(BAHN.gerade)}, b = 3.14159265 * r, s = fract(t) * (4.0 * g + 2.0 * b);
    if (s < 2.0 * g) return vec3(s - g, r, 1.5707963);
    if ((s -= 2.0 * g) < b) return vec3(g + sin(s / r) * r, cos(s / r) * r, 1.5707963 + s / r);
    if ((s -= b) < 2.0 * g) return vec3(g - s, -r, 4.712389);
    s -= 2.0 * g;
    return vec3(-g - sin(s / r) * r, -cos(s / r) * r, 4.712389 + s / r);
  }`;
/** Auf dem Sportplatz: Wer unter dem Rasen wartet, läuft seine Runde, und wer auf der Wiese steht, hüpft. Einer ist immer zu spät dran. */
const TURNEN = `
  if (uTurnt > 0.5 && transformed.y > ${zahl(LAEUFER.ab - 0.01)} && transformed.y < ${zahl(LAEUFER.ab + 0.2)}) {
    float nr = floor(transformed.x / ${zahl(LAEUFER.abstand)} + ${zahl(LAEUFER.zahl / 2)}), quer = transformed.x - (nr - ${zahl((LAEUFER.zahl - 1) / 2)}) * ${zahl(LAEUFER.abstand)}, hoch = transformed.y - ${zahl(LAEUFER.ab)}, takt = uUhr * 10.0 + nr * 1.7;
    float vor = transformed.z + sin(takt + (quer > 0.0 ? 3.14159 : 0.0)) * (hoch < 0.04 ? (0.045 - hoch) * 0.8 : abs(quer) > 0.0185 && hoch < 0.09 ? -0.012 : 0.0);
    vec3 o = runde(nr * 0.23 + uUhr * (0.034 + nr * 0.0021), mix(${zahl(BAHN.innen)}, ${zahl(BAHN.aussen)}, mod(nr, 2.0) < 0.5 ? 0.75 : 0.25));
    transformed = vec3(o.x + cos(o.z) * quer + sin(o.z) * vor, 0.023 + hoch + abs(cos(takt)) * 0.008, ${zahl(BAHN.z)} + o.y - sin(o.z) * quer + cos(o.z) * vor);
  } else if (uTurnt > 0.5 && abs(transformed.x) < ${zahl(TURNER.x)} && transformed.z > ${zahl(TURNER.von)} && transformed.z < ${zahl(TURNER.bis)} && transformed.y > ${zahl(TURNER.ab)})
    transformed.y += max(0.0, sin(uUhr * 4.2 - step(0.2, transformed.x) * step(transformed.z, 0.14) * 1.3)) * 0.045;`;
/** Über der Kaserne weht die Fahne: Je weiter vom Mast, desto mehr. */
const WEHEN = `
  if (uTurnt < 0.5 && transformed.y > ${zahl(MAST.ab)} && transformed.x > ${zahl(MAST.x + 0.0079)} && abs(transformed.z - ${zahl(MAST.z)}) < 0.003) { float weg = transformed.x - ${zahl(MAST.x)}; transformed.z += sin(weg * 24.0 - uUhr * 4.5) * weg * 0.16; transformed.y -= weg * weg * 0.25; }`;

export class Armeebild {
  readonly gruppe = new Group();
  private readonly stoff: Material;
  private readonly schatten: Material;
  private readonly wind = { value: 0 };
  private readonly turnt = { value: 0 };
  private readonly schnitt = new InstancedBufferAttribute(new Float32Array(2), 2);
  private netz: InstancedMesh | null = null;
  private ecken = Infinity;
  private zeigt: Armeefeld | null = null;
  private fuer = '';
  private stand = 0;
  private erst = true;
  private breite = 1;

  constructor(private readonly relief: Relief, licht: Licht) {
    const l = { uNacht: licht.uNacht, uGross: { value: 1 } }, stoff = leuchtstoff(l, 'kernbau'), bisher = stoff.onBeforeCompile;
    stoff.shadowSide = DoubleSide;
    // Fahne, Turner und Läufer stecken im selben Netz. Der Shader kennt sie an ihrem Ort: Neben dem Mast hängt sonst nichts so hoch, und auf dem Rasen steht sonst niemand.
    stoff.customProgramCacheKey = () => 'armeefeld';
    stoff.onBeforeCompile = (s, maler) => {
      bisher.call(stoff, s, maler);
      s.uniforms.uUhr = this.wind; s.uniforms.uTurnt = this.turnt;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uUhr; uniform float uTurnt;${RUNDE}`).replace('#include <begin_vertex>', `#include <begin_vertex>${TURNEN}${WEHEN}`);
    };
    this.stoff = stoff;
    this.schatten = baustellenschatten(l);
  }

  zeichne({ armee: a, karte, farbe, sekunden, uhr, ruhig }: Armeeauftrag): void {
    const sofort = this.erst || ruhig, fuer = a ? `${a.steht}/${a.feld}/${farbe}` : '';
    this.wind.value = uhr;
    this.breite = karte.breite;
    this.erst = false;
    if (fuer !== this.fuer) { this.fuer = fuer; this.raeume(); if (a) this.baue(a, farbe); this.stand = -1; }
    this.zeigt = a;
    if (!a || !this.netz) return;
    const soll = feldstand(a), von = Math.max(0, this.stand), neu = sofort || Math.abs(soll - von) < 0.002 ? soll : von + (soll - von) * (1 - Math.exp(-sekunden * FOLGT)), hell = a.steht === 'kaserne' ? HELL[Math.min(a.divisionen, HELL.length - 1)] : 0.7;
    if (neu !== this.stand || hell !== this.schnitt.getX(0)) { this.stand = neu; this.schnitt.setXY(0, hell, neu); this.schnitt.needsUpdate = true; this.netz.geometry.setDrawRange(0, neu < BAUSTELLE_BIS ? Infinity : this.ecken); }
  }

  private baue({ steht, feld, felder }: Armeefeld, farbe: string): void {
    const { relief, breite: n } = this, x = feld % n + (Math.sqrt(felder.length) - 1) / 2, y = Math.floor(feld / n) + (Math.sqrt(felder.length) - 1) / 2, mitte = relief.hoehe(x, y);
    let hoch = mitte;
    this.turnt.value = steht === 'sportplatz' ? 1 : 0;
    // Wer baut, macht das Feld erst eben. Vermessen wird es, wie es ist.
    if (steht !== 'pfloecke') { for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) hoch = Math.max(hoch, relief.hoehe(x + dx * 0.47, y + dy * 0.47)); hoch = Math.min(hoch, mitte + 0.24); }
    this.gruppe.position.set(x, hoch, y);
    this.ecken = Infinity;
    this.netz = rohbau(m => { if (steht === 'kaserne') this.ecken = kaserne(m, farbe); else if (steht === 'sportplatz') sportplatz(m); else pfloecke(m, (a, b) => relief.hoehe(x + a, y + b) - mitte); }, this.stoff, this.schatten, this.schnitt);
    this.gruppe.add(this.netz);
  }

  auf(feld: number): boolean { return feld >= 0 && !!this.zeigt?.felder.includes(feld); }

  /** Wer in der Kaserne antritt. Gezeichnet werden sie mit allen anderen Leuten. */
  leute(): Aufzug[] {
    const a = this.zeigt, { x, y, z } = this.gruppe.position;
    return a?.steht === 'kaserne' && a.divisionen && this.stand > 0.94 ? [{ form: 'antreten', x, y: z, boden: y + 0.024, zahl: a.divisionen * TRUPP }] : [];
  }

  /** Was die Ortsschilder nicht verdecken sollen und was beim Anklicken zählt, auch wo eine Wand im Weg ist */
  hohes(): { feld: number; x: number; y: number; fuss: number; hoehe: number; breite: number }[] {
    const a = this.zeigt, { x, y: fuss, z } = this.gruppe.position;
    return a && a.steht !== 'pfloecke' ? [{ feld: a.feld, x, y: z, fuss, hoehe: a.steht === 'kaserne' ? 0.15 + 0.4 * Math.min(1, this.stand) : 0.42, breite: 1.8 }] : [];
  }

  /** Nachts brennt auf dem Sportplatz und in der fertigen Kaserne Licht. */
  lichter(): { x: number; y: number; z: number; staerke: number }[] {
    const a = this.zeigt, { x, y, z } = this.gruppe.position;
    return a && a.steht !== 'pfloecke' && this.stand >= 0.94 ? [{ x, y, z, staerke: a.steht === 'kaserne' ? 0.7 + 0.25 * a.divisionen : 1.3 }] : [];
  }

  private raeume(): void {
    if (!this.netz) return;
    this.gruppe.remove(this.netz);
    this.netz.geometry.dispose();
    this.netz.dispose();
    this.netz = null;
  }

  /** Neue Partie: alles weg, auch von der Grafikkarte */
  gibFrei(): void { this.raeume(); this.gruppe.removeFromParent(); this.stoff.dispose(); this.schatten.dispose(); }
}
