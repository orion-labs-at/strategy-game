import { DataTexture, LinearFilter, MeshStandardMaterial, RedFormat, UnsignedByteType, Vector2 } from 'three';

/** Was eigene Leute gerade einsehen, als kleines Bild über der Stadt. Alles andere wird blasser, aber nie schwarz, denn die Stadt kennt jeder. */
export class Sichtschleier {
  private readonly jetzt: Float32Array; private readonly ziel: Float32Array; private readonly bild: DataTexture;
  readonly werte: { uSicht: { value: DataTexture }; uStadt: { value: Vector2 }; uSchleier: { value: number } };
  constructor(private readonly breite: number, private readonly hoehe: number, feld: number) {
    this.jetzt = new Float32Array(breite * hoehe); this.ziel = new Float32Array(breite * hoehe);
    this.bild = new DataTexture(new Uint8Array(breite * hoehe), breite, hoehe, RedFormat, UnsignedByteType);
    this.bild.magFilter = this.bild.minFilter = LinearFilter; this.bild.unpackAlignment = 1; this.bild.needsUpdate = true;
    this.werte = { uSicht: { value: this.bild }, uStadt: { value: new Vector2(breite * feld, hoehe * feld) }, uSchleier: { value: 1 } };
  }
  /** Nimmt eine neue Sicht an und zeichnet ihren Rand über drei Felder weich. */
  setze(hell: Uint8Array, sofort: boolean): void {
    const { breite: b, hoehe: h } = this;
    for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
      let s = 0, n = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const u = x + i, v = y + j, g = (i ? 1 : 2) * (j ? 1 : 2); if (u >= 0 && v >= 0 && u < b && v < h) { s += hell[v * b + u] * g; n += g; } }
      this.ziel[y * b + x] = hell[y * b + x] ? Math.max(0.7, s / n) : s / n * 0.8;
    }
    if (sofort) { this.jetzt.set(this.ziel); this.male(); }
  }
  weiter(sekunden: number): void {
    const zug = 1 - Math.exp(-sekunden * 4); let neu = false;
    for (let i = 0; i < this.jetzt.length; i++) { const d = this.ziel[i] - this.jetzt[i]; if (Math.abs(d) > 0.004) { this.jetzt[i] += d * zug; neu = true; } }
    if (neu) this.male();
  }
  private male(): void { const d = this.bild.image.data as Uint8Array; for (let i = 0; i < d.length; i++) d[i] = 255 * this.jetzt[i]; this.bild.needsUpdate = true; }
  weg(): void { this.bild.dispose(); }
}

const FRAGMENT = `
  { float s = mix(1.0, texture2D(uSicht, vOrt / uStadt).r, uSchleier); float g = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
    diffuseColor.rgb = mix(mix(vec3(g), diffuseColor.rgb, 0.82) * vec3(0.81, 0.85, 0.91), diffuseColor.rgb * vec3(1.05, 1.03, 0.99), s); }`;
/** `boden` ist ein Bild, `stadt` das gebackene Stadtnetz, `teil` alles Übrige aus `Modell`. Alle liegen unter demselben Sichtschleier. */
export function stadtstoff(schleier: Sichtschleier, art: 'boden' | 'stadt' | 'teil'): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ vertexColors: art !== 'boden', roughness: art === 'boden' ? 0.96 : 0.88, metalness: art === 'boden' ? 0 : 0.02 }), marken = art !== 'boden';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, schleier.werte);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vOrt;${art === 'stadt' ? ' attribute vec4 anstrich;' : ''}${art === 'teil' ? ' attribute float licht;' : ''}${marken ? ' varying float vLicht;' : ''}`)
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n{ vec4 w = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n vOrt = (modelMatrix * w).xz; }')
      .replace('#include <color_vertex>', art === 'stadt' ? 'vColor = vec4(anstrich.rgb * anstrich.rgb, 1.0); vLicht = anstrich.a * 4.0;' : `#include <color_vertex>${marken ? '\nvLicht = licht;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vOrt; uniform sampler2D uSicht; uniform vec2 uStadt; uniform float uSchleier;${marken ? ' varying float vLicht;' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>${FRAGMENT}`)
      .replace('#include <emissivemap_fragment>', marken ? '#include <emissivemap_fragment>\nif (vLicht > 1.5 && vLicht < 2.5) totalEmissiveRadiance += diffuseColor.rgb * 1.6;' : '#include <emissivemap_fragment>');
  };
  m.customProgramCacheKey = () => `schlacht-${art}`;
  return m;
}
