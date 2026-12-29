import { Color, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from 'three';
import { GELAENDE, ROHSTOFF, type Karte } from '../schnittstelle';
import { Modell } from './modell';
import { rausch, streu, type Relief } from './relief';

const HOCH = new Vector3(0, 1, 0);
/** Halbmesser einer Lichtung in Feldern, zum Quadrat */
const LICHTUNG = 1.15 ** 2;

function nadelbaum(): Modell {
  return new Modell().rohr(0, 0, 0, 0.028, 0.02, 0.14, '#5b412a', 4, '')
    .rohr(0, 0.1, 0, 0.17, 0.05, 0.24, '#2f5a38', 6, '').rohr(0, 0.27, 0, 0.135, 0.035, 0.22, '#376641', 6, '').rohr(0, 0.43, 0, 0.095, 0, 0.23, '#42734a', 6);
}
function laubbaum(): Modell {
  return new Modell().rohr(0, 0, 0, 0.03, 0.022, 0.2, '#6a4c30', 4, '').klumpen(0, 0.15, 0, 0.17, 0.32, '#ffffff', 6).klumpen(0.08, 0.2, 0.05, 0.12, 0.23, '#f0f0f0', 5);
}

/** Wald, Erzbrocken und Ölquellen. Gezeichnet in wenigen Zügen, auch bei Tausenden Bäumen. */
export class Natur {
  readonly gruppe = new Group();
  private readonly stoff = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  private readonly formen: Record<'nadel' | 'laub' | 'erz' | 'kohle' | 'fels' | 'oel', BufferGeometry> = {
    nadel: nadelbaum().geometrie(), laub: laubbaum().geometrie(),
    erz: new Modell().klumpen(0, 0, 0, 0.13, 0.2, '#a9552f', 6).klumpen(0.12, 0, 0.05, 0.08, 0.12, '#cf8550', 5).geometrie(),
    kohle: new Modell().klumpen(0, 0, 0, 0.13, 0.17, '#2b2d30', 6).klumpen(0.12, 0, 0.05, 0.08, 0.11, '#44494e', 5).geometrie(),
    fels: new Modell().klumpen(0, 0, 0, 0.12, 0.16, '#9d968a', 6).geometrie(),
    oel: new Modell().rohr(0, 0, 0, 0.16, 0.15, 0.012, '#191716', 12, '#2a2726').rohr(0.03, 0.01, 0.02, 0.05, 0.02, 0.03, '#3b3634', 8).geometrie(),
  };
  private readonly uhr = { value: 0 };
  private laubfarben: { netz: InstancedMesh; toene: number[] } | null = null;
  private herbst = -1;
  private stand = '';
  /** Anteil der Bäume, die gerade stehen */
  menge = 1;

  constructor(private readonly relief: Relief, ebene: Record<string, { value: unknown }>) {
    this.stoff.onBeforeCompile = s => {
      Object.assign(s.uniforms, ebene, { uUhr: this.uhr });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uUhr; attribute float aFremd; varying float vFremd; varying vec2 vPlatz;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float wind = sin(uUhr * 1.4 + instanceMatrix[3].x * 0.9 + instanceMatrix[3].z * 0.6) * 0.022 * transformed.y;
          transformed.x += wind; transformed.z += wind * 0.6;
          vFremd = aFremd; vPlatz = (instanceMatrix[3].xz + 0.5) / ${relief.breite}.0;
        #endif`);
      // Bäume im Ausland verblassen, und in der Stimmungsebene nehmen alle die Farbe ihres Bezirks an.
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFremd; varying vec2 vPlatz; uniform sampler2D uEbene; uniform float uEbeneAn;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        float grau = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(grau) * 0.8 + vec3(0.2, 0.19, 0.155), vFremd * 0.72);
        vec4 ebene = texture2D(uEbene, vPlatz);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(grau), ebene.rgb * (0.45 + grau), ebene.a), uEbeneAn * 0.82);`);
    };
  }

  /** Stellt Bäume neu auf, wenn Wald gerodet, ein Weg gebaut oder die Grafikstufe gewechselt wurde. Vor den Feldern in `sicht` bleibt eine kleine Lichtung. */
  stelle(karte: Karte, staat: number, menge: number, sicht: readonly number[] = []): void {
    const n = karte.breite, land = karte.staedte.length > 0, stand = karte.gelaende.map((g, f) => g === GELAENDE.wald && !karte.weg[f] && !karte.bebaut[f] ? 1 : karte.rohstoff[f] && !karte.bebaut[f] && !karte.weg[f] ? 2 : 0).join('') + sicht.join();
    if (stand === this.stand && menge === this.menge) return;
    this.stand = stand;
    this.menge = menge;
    const orte: Record<keyof typeof this.formen, { m: Matrix4; ton: number; fremd: number }[]> = { nadel: [], laub: [], erz: [], kohle: [], fels: [], oel: [] };
    let fremd = false;
    // Stehen weniger Bäume, sind sie etwas größer. So bleibt der Wald von weitem ein Wald.
    const dick = 1 + (1 - menge) * 0.45;
    const setze = (art: keyof typeof this.formen, x: number, y: number, groesse: number, dreh: number, ton = 0, tiefer = 0.03) =>
      orte[art].push({ ton, fremd: +fremd, m: new Matrix4().compose(new Vector3(x, this.relief.hoehe(x, y) - tiefer, y), new Quaternion().setFromAxisAngle(HOCH, dreh), new Vector3(groesse, groesse * (0.9 + 0.25 * streu(x * 97, y * 89, 3)), groesse)) });
    // Vorn ist Süden. Dort verdeckt ein Baum, was auf dem Feld steht, dahinter ist er ein schöner Hintergrund.
    const lichtung = (x: number, y: number) => sicht.some(f => { const dx = x - f % n, dy = y - Math.floor(f / n); return dy > -0.24 && dx * dx + dy * dy < LICHTUNG; });
    for (let f = 0; f < n * n; f++) {
      const x = f % n, y = Math.floor(f / n), frei = !karte.bebaut[f] && !karte.weg[f];
      if (!frei) continue;
      fremd = land && karte.besitz[f] !== staat;
      if (karte.gelaende[f] === GELAENDE.wald) {
        const nadel = rausch(x / 7, y / 7, 51), zahl = Math.round((fremd ? 2 + Math.floor(streu(x, y, 1) * 1.6) : 4 + Math.floor(streu(x, y, 1) * 2.4)) * menge);
        for (let i = 0; i < zahl; i++) {
          const w = (i + streu(x, y, 10 + i) * 0.7) / zahl * Math.PI * 2, r = i ? 0.2 + 0.24 * streu(x, y, 20 + i) : 0.06;
          const art = streu(x, y, 30 + i) < nadel * 1.5 - 0.25 ? 'nadel' : 'laub';
          if (!lichtung(x + Math.cos(w) * r, y + Math.sin(w) * r)) setze(art, x + Math.cos(w) * r, y + Math.sin(w) * r, (0.78 + 0.55 * streu(x, y, 40 + i)) * dick, w * 3, streu(x, y, 50 + i));
        }
      }
      const brocken = karte.rohstoff[f] === ROHSTOFF.erz ? 'erz' : karte.rohstoff[f] === ROHSTOFF.kohle ? 'kohle' : null;
      if (brocken) for (let i = 0; i < 3; i++) setze(brocken, x + (streu(x, y, 60 + i) - 0.5) * 0.8, y + (streu(x, y, 63 + i) - 0.5) * 0.8, 0.8 + streu(x, y, 66 + i) * 0.7, i * 2.1);
      else if (karte.rohstoff[f] === ROHSTOFF.oel) for (let i = 0; i < 2; i++) setze('oel', x + (streu(x, y, 70 + i) - 0.5) * 0.6, y + (streu(x, y, 73 + i) - 0.5) * 0.6, 0.8 + streu(x, y, 76 + i) * 0.8, i, 0, -0.012);
      else if (karte.gelaende[f] === GELAENDE.gebirge && streu(x, y, 80) < 0.45 && !sicht.includes(f)) setze('fels', x + (streu(x, y, 81) - 0.5) * 0.9, y + (streu(x, y, 82) - 0.5) * 0.9, 0.7 + streu(x, y, 83), streu(x, y, 84) * 6);
    }
    for (const alt of [...this.gruppe.children] as InstancedMesh[]) { alt.geometry.dispose(); alt.dispose(); this.gruppe.remove(alt); }
    for (const [art, liste] of Object.entries(orte) as [keyof typeof this.formen, { m: Matrix4; ton: number; fremd: number }[]][]) {
      if (!liste.length) continue;
      const netz = new InstancedMesh(this.formen[art], this.stoff, liste.length);
      netz.geometry.setAttribute('aFremd', new InstancedBufferAttribute(new Float32Array(liste.map(o => o.fremd)), 1));
      liste.forEach((o, i) => netz.setMatrixAt(i, o.m));
      netz.castShadow = art !== 'oel';
      netz.receiveShadow = true;
      netz.frustumCulled = false;
      if (art === 'laub') this.laubfarben = { netz, toene: liste.map(o => o.ton) };
      if (art === 'nadel') liste.forEach((o, i) => netz.setColorAt(i, new Color().setScalar(0.85 + o.ton * 0.4)));
      this.gruppe.add(netz);
    }
    this.herbst = -1;
  }

  /** Laub färbt sich im Herbst und wird im Winter kahl grau. */
  zeit(uhr: number, herbst: number, winter: number): void {
    this.uhr.value = uhr;
    const jetzt = Math.round(herbst * 24) + Math.round(winter * 24) * 100;
    if (jetzt === this.herbst || !this.laubfarben) return;
    this.herbst = jetzt;
    const gruen = new Color(), bunt = new Color(), kahl = new Color('#8b7c66');
    this.laubfarben.toene.forEach((t, i) => {
      gruen.set('#6d9440').lerp(bunt.set('#4f7d3a'), t);
      bunt.set(t < 0.4 ? '#c9782e' : t < 0.75 ? '#d6a53a' : '#a94f2b');
      this.laubfarben!.netz.setColorAt(i, gruen.lerp(bunt, Math.min(1, herbst * (0.6 + t))).lerp(kahl, winter * 0.75));
    });
    this.laubfarben.netz.instanceColor!.needsUpdate = true;
  }
}
