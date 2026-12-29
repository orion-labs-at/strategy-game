import { CustomToneMapping, DirectionalLight, HemisphereLight, Mesh, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer, type Color } from 'three';
import { STILLISTE, type GebaeudeTyp, type Stadtstil } from '../schnittstelle';
import { Bauten, kernart } from './bauten';
import type { Bauart } from './gebaeudemodelle';
import { stimmeFarbenAb } from './licht';
import { Modell } from './modell';
import type { Relief } from './relief';

/** Kleines Studio für Aufnahmen der Modelle: eigener Zeichner, Sonne von links vorn. `ende` gibt alles wieder frei. */
export function studio(farbe: string, licht: Color | string, breite: number, hoehe: number, weit = 1) {
  stimmeFarbenAb();
  const maler = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), szene = new Scene(), sonne = new DirectionalLight(licht, 3.4), bauten = new Bauten({ hoehe: () => 0 } as unknown as Relief, farbe);
  maler.setSize(breite, hoehe, false);
  maler.outputColorSpace = SRGBColorSpace;
  maler.toneMapping = CustomToneMapping;
  maler.toneMappingExposure = 1.08;
  maler.shadowMap.enabled = true;
  sonne.position.set(-3, 5, 2);
  sonne.castShadow = true;
  Object.assign(sonne.shadow.camera, { left: -weit, right: weit, top: weit, bottom: -weit, near: 0.5, far: 14 });
  sonne.shadow.mapSize.setScalar(weit > 1 ? 1024 : 512);
  sonne.shadow.bias = -0.002;
  szene.add(sonne, new HemisphereLight('#dcebf2', '#8a7c58', 1.7));
  return {
    szene, bauten,
    /** Was gerade zu sehen ist, als Bild. `himmel` malt einen Hintergrund darunter. */
    knipse(kamera: PerspectiveCamera, himmel?: readonly [string, string]): HTMLCanvasElement {
      maler.render(szene, kamera);
      const l = document.createElement('canvas'), c = l.getContext('2d')!;
      l.width = breite; l.height = hoehe;
      if (himmel) { const v = c.createLinearGradient(0, 0, 0, hoehe * 0.6); v.addColorStop(0, himmel[0]); v.addColorStop(1, himmel[1]); c.fillStyle = v; c.fillRect(0, 0, breite, hoehe); }
      c.drawImage(maler.domElement, 0, 0);
      return l;
    },
    ende(): void { bauten.gibFrei(); sonne.shadow.map?.dispose(); maler.dispose(); maler.forceContextLoss(); },
  };
}

/** Häuser rund um den Markt: Stufe, Variante, Ort */
const NACHBARN = [[2, 0, -1, 0], [3, 1, 1, 0], [3, 0, -1.02, -1], [2, 1, 0, -1.02], [2, 0, 1.02, -1.02], [2, 1, -2, -0.4], [2, 0, 2, -0.4], [2, 0, -2.05, -1.42], [2, 1, 2.05, -1.42]] as const;

/** Dieselbe Stadt einmal alt und einmal neu, aus denselben Modellen wie auf der Karte. Mit `stile` nur, was davon gebraucht wird */
export function fotografiereStadt(stadt: string, farbe: string, breite: number, hoehe: number, stile: readonly Stadtstil[] = STILLISTE): Record<Stadtstil, HTMLCanvasElement> {
  const { szene, bauten, knipse, ende } = studio(farbe, '#ffedcb', breite, hoehe, 3.4), kamera = new PerspectiveCamera(13, breite / hoehe, 0.5, 40), aus = {} as Record<Stadtstil, HTMLCanvasElement>;
  kamera.position.set(1.7, 2.7, 7.4);
  kamera.lookAt(0.02, 0.46, -0.1);
  for (const stil of stile) {
    const netze: Mesh[] = [], stelle = (m: Mesh, x: number, z: number, schatten = true): void => { m.position.set(x, 0, z); m.castShadow = schatten; m.receiveShadow = true; szene.add(m); netze.push(m); };
    const haus = (typ: GebaeudeTyp, art: Bauart, x: number, z: number): void => stelle(new Mesh(bauten.form(typ, art).netz, bauten.stoff), x, z);
    // Wiese und Waldrand stehen quer zum Blick, damit der Horizont gerade liegt.
    const wiese = new Modell().quader(0, -0.05, 0, 16, 0.05, 9, stil === 'alt' ? '#a9ad72' : '#a3ad7c'), weg = new Modell().quader(0, -0.045, 0.62, 16, 0.05, 0.3, stil === 'alt' ? '#c2a97c' : '#7d8284');
    for (let i = 0; i < 26; i++) wiese.klumpen(-5 + i * 0.4 + (i % 3) * 0.07, -0.12, -4.3 + (i % 2) * 0.12, 0.3 + (i % 4) * 0.03, 0.34 + (i % 5) * 0.05, ['#7f9a5c', '#8aa263', '#74905a'][i % 3], 6);
    const grund = [wiese, weg].map(m => new Mesh(m.geometrie(), bauten.stoff));
    grund.forEach(m => stelle(m, 0, 0, false));
    grund[0].rotation.y = Math.atan2(kamera.position.x - 0.02, kamera.position.z + 0.1);
    haus(stadt === 'Bonn' ? 'sitz' : 'stadtkern', kernart(stadt, stil), 0, 0);
    for (const [stufe, variante, x, z] of NACHBARN) haus('wohnhaus', { stufe, variante, stil }, x, z);
    aus[stil] = knipse(kamera, ['#bcd3d8', '#f1e8cc']);
    szene.remove(...netze);
    for (const m of grund) m.geometry.dispose();
  }
  ende();
  return aus;
}
