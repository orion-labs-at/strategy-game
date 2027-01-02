import { MeshDepthMaterial, MeshStandardMaterial, ShaderChunk } from 'three';

/* ---------- Farben der fünfziger Jahre ---------- */

const LEER = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
/** Etwas blasser, etwas wärmer und mit weichem Schwarz, wie auf einer alten Ansichtskarte. Gilt für alle Maler mit `CustomToneMapping`. */
export function stimmeFarbenAb(): void {
  if (!ShaderChunk.tonemapping_pars_fragment.includes(LEER)) return;
  ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(LEER, /* glsl */`
    vec3 CustomToneMapping( vec3 color ) {
      vec3 c = ACESFilmicToneMapping( color );
      float grau = dot( c, vec3( 0.3, 0.59, 0.11 ) );
      c = mix( vec3( grau ), c, 0.8 );
      return c * vec3( 1.03, 1.0, 0.92 ) + vec3( 0.014, 0.011, 0.01 ) * ( 1.0 - c );
    }`);
}

/* ---------- Tag und Nacht ---------- */

/** So viele echte Sekunden dauert ein Tag. Die Nacht ist kurz, damit das Land meist hell zu sehen ist. */
export const TAGESDAUER = 90;
const ABEND = 0.66, NACHT = 0.76, MORGEN = 0.93;
const sanft = (von: number, bis: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - von) / (bis - von))); return t * t * (3 - 2 * t); };

/** nacht: 0 Tag, 1 tiefe Nacht. glut: Abend- und Morgenrot. stand: Lauf der Sonne von -1 bis 1 */
export interface Tagesstand { nacht: number; glut: number; stand: number }
export const MITTAG: Tagesstand = { nacht: 0, glut: 0, stand: 0 };

/** Himmel zu einem Anteil des Tages. 0 ist der Morgen. */
export function tagesstand(anteil: number): Tagesstand {
  const t = anteil - Math.floor(anteil), nacht = Math.min(sanft(ABEND, NACHT, t), 1 - sanft(MORGEN, 1, t)), frueh = t < 0.5 ? t + 1 : t;
  const glut = sanft(ABEND - 0.1, ABEND + 0.02, t) * (1 - sanft(ABEND + 0.03, NACHT, t)) + sanft(MORGEN, 0.98, frueh) * (1 - sanft(1, 1.07, frueh));
  return { nacht, glut, stand: t < NACHT ? t / ABEND * 2 - 1 : 0 };
}

/** Zählt den Tag weiter. In der Pause wird es ruhig wieder Morgen, damit man immer etwas sieht. */
export class Tageslauf {
  private zeit = 0.12;
  private gezeigt = MITTAG;
  weiter(sekunden: number, laeuft: boolean, an: boolean): Tagesstand {
    if (laeuft && an) this.zeit = (this.zeit + sekunden / TAGESDAUER) % 1;
    else if (this.zeit > ABEND - 0.1) this.zeit = 0.06;
    const ziel = an ? tagesstand(this.zeit) : MITTAG, zug = 1 - Math.exp(-sekunden * 2.4), nah = (a: number, b: number) => Math.abs(b - a) < 0.0005 ? b : a + (b - a) * zug;
    return this.gezeigt = { nacht: nah(this.gezeigt.nacht, ziel.nacht), glut: nah(this.gezeigt.glut, ziel.glut), stand: nah(this.gezeigt.stand, ziel.stand) };
  }
  /** Für Bilder: springt sofort an eine Stelle des Tages */
  stelle(anteil: number): void { this.zeit = anteil; this.gezeigt = tagesstand(anteil); }
}

/* ---------- Stoff, der nachts leuchtet ---------- */

/** uGross: Rathäuser und Regierungssitz wachsen beim Herauszoomen etwas, damit man Städte von weitem erkennt. */
export interface Licht { uNacht: { value: number }; uGross: { value: number } }

/** Was unter -2 reif ist, gehört zur Baustelle und verschwindet, sobald so weit gebaut ist. */
const REIFE = 'reife > -1.5 ? reife : aHaus.y < -2.0 - reife ? -1.0 : 9.0';

/**
 * Stoff für Modelle aus `Modell`. Fenster und Lampen tragen dort das Merkmal `licht`.
 * Bei Häusern sagt `aHaus.x`, wie viele Fenster hell sind, und bei Baustellen `aHaus.y`, bis zu welcher Höhe gebaut ist.
 * `kernbau` ist die Innenstadt im Bau: ein Wahrzeichen, bei dem `aHaus.y` der Baufortschritt ist. Jeder Punkt weiß mit `reife`, ab wann er zu sehen ist.
 */
export function leuchtstoff(licht: Licht, art: 'haus' | 'wahrzeichen' | 'baustelle' | 'kernbau' | 'fahrzeug'): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.02 }), kern = art === 'kernbau';
  m.defines = { ...m.defines, ...(art !== 'fahrzeug' && { HAUS: '' }), ...((kern || art === 'baustelle') && { BAUSTELLE: '' }), ...((kern || art === 'wahrzeichen') && { WAHRZEICHEN: '' }), ...(kern && { REIFE: '' }) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, licht);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float uGross; attribute float licht; varying float vLicht; varying float vAn; varying vec2 vBau;
      #ifdef HAUS
        attribute vec2 aHaus;
      #endif
      #ifdef REIFE
        attribute float reife;
      #endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vLicht = licht; vAn = 1.0; vBau = vec2(0.0);
      #ifdef HAUS
        vAn = aHaus.x; vBau = vec2(position.y, aHaus.y);
      #endif
      #ifdef REIFE
        vBau.x = ${REIFE};
      #endif
      #ifdef WAHRZEICHEN
        transformed *= uGross;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLicht; varying float vAn; varying vec2 vBau; uniform float uNacht;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      #ifdef BAUSTELLE
        if (vBau.x > vBau.y) discard;
      #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (vLicht > 1.5) totalEmissiveRadiance += diffuseColor.rgb * (0.7 + uNacht);
      else if (vLicht > 0.001) {
        float rang = vLicht > 0.995 ? 0.0 : vLicht;
        float hell = step(rang + 0.001, vAn) * smoothstep(rang * 0.5, rang * 0.5 + 0.4, uNacht);
        totalEmissiveRadiance += vec3(1.0, 0.5, 0.13) * hell * 1.05;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.07, 0.1), uNacht * (1.0 - hell) * 0.75);
      }`);
  };
  m.customProgramCacheKey = () => `leuchtstoff:${art}`;
  return m;
}

/** Schatten eines Wahrzeichens, so groß wie es selbst */
export function wahrzeichenschatten(licht: Licht): MeshDepthMaterial {
  const m = new MeshDepthMaterial();
  m.onBeforeCompile = s => { Object.assign(s.uniforms, licht); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uGross;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= uGross;'); };
  m.customProgramCacheKey = () => 'wahrzeichenschatten';
  return m;
}

/** Schatten einer Baustelle: nur so hoch, wie schon gebaut ist. Mit `licht` der einer Innenstadt im Bau */
export function baustellenschatten(licht?: Licht): MeshDepthMaterial {
  const m = new MeshDepthMaterial();
  m.customProgramCacheKey = () => licht ? 'kernbauschatten' : 'baustellenschatten';
  m.onBeforeCompile = s => {
    if (licht) Object.assign(s.uniforms, licht);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aHaus; varying vec2 vBau; ${licht ? 'uniform float uGross; attribute float reife;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvBau = vec2(${licht ? REIFE : 'position.y'}, aHaus.y); ${licht ? 'transformed *= uGross;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBau;').replace('#include <map_fragment>', '#include <map_fragment>\nif (vBau.x > vBau.y) discard;');
  };
  return m;
}
