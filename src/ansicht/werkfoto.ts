import { DoubleSide, Group, InstancedBufferAttribute, Mesh, PerspectiveCamera } from 'three';
import type { GebaeudeTyp, Stadtstil, Werk } from '../schnittstelle';
import { auto, baum } from './bauteile';
import { baustellenschatten, leuchtstoff } from './licht';
import { Modell } from './modell';
import { studio } from './stadtfoto';
import { trassiere } from './trasse';
import { rohbau, WERKPLAN } from './werke';
import { autobahn, baggerstelle, raststaette, streckenbaustelle, ueberfuehrung } from './werkmodelle';

/* Die Entwürfe für die Projektwahl: jedes Werk in seiner Umgebung, fertig oder im Bau, aus denselben Modellen wie auf der Karte. */

/** Ort und Blick der Kamera, dazu ihr Öffnungswinkel */
const KAMERA: Record<Werk, readonly [number, number, number, number, number, number, number]> = { autobahn: [-0.5, 2.2, 5.6, -0.05, 0.05, 0.1, 30], fernsehturm: [1.5, 2.6, 7.4, 0, 1.5, 0, 25], messe: [1.3, 3, 5.2, -0.02, 0.42, 0.05, 23] };
type Haus = readonly [typ: GebaeudeTyp, stufe: number, variante: number, x: number, z: number, stil?: Stadtstil];
const HAEUSER: Record<Werk, readonly Haus[]> = {
  autobahn: [['wohnhaus', 2, 0, -2.5, -0.9], ['wohnhaus', 2, 1, -3.4, -1.4], ['wohnhaus', 2, 0, -2.9, -2.3], ['wohnhaus', 1, 1, -3.8, -0.4], ['wohnhaus', 2, 1, 3.3, -3.4], ['wohnhaus', 2, 0, 4.1, -2.9], ['wohnhaus', 3, 0, 3.2, -2.3], ['bauernhof', 1, 0, -2.9, 0.5]],
  fernsehturm: [['wohnhaus', 2, 0, -1.05, 0.1, 'neu'], ['wohnhaus', 3, 1, 1.1, -0.15, 'neu'], ['wohnhaus', 2, 0, -1.1, -1.05, 'neu'], ['wohnhaus', 3, 0, 1.15, 1, 'neu'], ['wohnhaus', 2, 1, 0.1, -1.4, 'neu'], ['wohnhaus', 3, 0, -2.2, -0.4, 'neu'], ['wohnhaus', 2, 1, 2.2, -0.9, 'neu']],
  messe: [['wohnhaus', 3, 1, -1.6, 0.4, 'neu'], ['wohnhaus', 2, 1, -1.65, -0.7, 'neu'], ['wohnhaus', 3, 0, 1.65, 0.5, 'neu'], ['wohnhaus', 2, 0, 1.7, -0.6, 'neu'], ['wohnhaus', 2, 0, 0.5, -1.7, 'neu'], ['stadtkern', 2, 0, -0.7, -1.75, 'neu']],
};
const huegel = (x: number, y: number): number => 0.18 * Math.sin(x * 0.55 + 0.6) * Math.cos(y * 0.4) + 0.12 * Math.sin(x * 1.1 + y * 0.7), eben = (): number => 0;
const WIESE = ['#9caa66', '#a5ad6c', '#94a562', '#b3ae72', '#9aa765'], WAGEN = ['#5b8fa3', '#b4482f', '#e8dfc6', '#6f8f6a', '#33383a'];
const LAENGE = 64, STRECKE = Array.from({ length: LAENGE + 1 }, (_, i) => { const u = i / LAENGE; return { x: -2.6 + u * 3.2 + 1.5 * Math.sin(u * 3.4), y: 4.6 - u * 11.5 }; });

/** Ein Bild je Aufruf, damit das Fenster dazwischen weiterlebt. `ende` gibt alles wieder frei. */
export function werkstudio(farbe: string, breite: number, hoehe: number): { bild(was: Werk, fortschritt: number): HTMLCanvasElement; ende(): void } {
  const { szene, bauten, knipse, ende } = studio(farbe, '#ffedcb', breite, hoehe, 5.5), licht = { uNacht: { value: 0 }, uGross: { value: 1 } }, beton = leuchtstoff(licht, 'kernbau'), schatten = baustellenschatten(licht), eigene: Mesh[] = [];
  beton.shadowSide = DoubleSide;
  const stelle = (g: Group, m: Mesh, x: number, y: number, z: number, winkel = 0, wirft = true): void => { m.position.set(x, y, z); m.rotation.y = winkel; m.castShadow = wirft; m.receiveShadow = true; g.add(m); };
  const setze = (g: Group, m: Modell, x = 0, y = 0, z = 0, winkel = 0, wirft = true): Mesh => { const n = new Mesh(m.geometrie(), bauten.stoff); eigene.push(n); stelle(g, n, x, y, z, winkel, wirft); return n; };
  const ort = (u: number) => { const i = Math.round(u * LAENGE), p = STRECKE[i], a = STRECKE[Math.max(0, i - 1)], b = STRECKE[Math.min(LAENGE, i + 1)]; return { x: p.x, z: p.y, winkel: Math.atan2(b.x - a.x, b.y - a.y), y: Math.max(...[-0.3, 0, 0.3].map(s => huegel(p.x + s, p.y + s))) }; };

  function landschaft(was: Werk): Group {
    const g = new Group(), hoch = was === 'autobahn' ? huegel : eben, wiese = new Modell(), wald = new Modell(), halb = 0.5, weit = 22;
    for (let i = -weit; i < weit; i++) for (let k = -weit; k < weit; k++) { const x = i * halb, z = k * halb, p = (a: number, b: number): [number, number, number] => [a, hoch(a, b) - 0.002, b]; wiese.flaeche(p(x, z + halb), p(x + halb, z + halb), p(x + halb, z), p(x, z), WIESE[Math.abs(Math.floor(i / 3) * 7 + Math.floor(k / 2) * 3) % 5]); }
    setze(g, wiese, 0, 0, 0, 0, false);
    for (const [typ, stufe, variante, x, z, stil] of HAEUSER[was]) stelle(g, new Mesh(bauten.form(typ, { stufe, variante, ...(stil && { stil }) }).netz, bauten.stoff), x, hoch(x, z), z, was === 'autobahn' ? 0.3 : 0);
    if (was === 'autobahn') for (let i = 0; i < 90; i++) {
      const x = -7 + (i * 0.618 % 1) * 14, z = -8 + (i * 0.377 % 1) * 11;
      if (STRECKE.every(p => Math.hypot(p.x - x, p.y - z) > 0.75) && Math.hypot(x + 3, z + 1) > 1.9 && Math.hypot(x - 3.5, z + 2.8) > 1.4) wald.bei(0, huegel(x, z), 0, 0, () => baum(wald, x, z, 0.3 + (i % 4) * 0.04));
    } else if (was === 'fernsehturm') for (let i = 0; i < 26; i++) baum(wald, -2.4 + (i * 0.618 % 1) * 5, 0.75 + (i * 0.377 % 1) * 1.1 * (i % 2 ? 1 : -3.2), 0.28 + (i % 4) * 0.03);
    setze(g, wald);
    return g;
  }

  /** Bagger an der Spitze, dahinter Beton. Am Ende rollen Autos unter der Brücke durch. */
  function strecke(g: Group, f: number): void {
    const teil = (u: number, bau: (m: Modell) => void, um = 0, neben = 0, hoch = 0.03): void => { const o = ort(u), m = new Modell(); bau(m); setze(g, m, o.x + neben, o.y + hoch, o.z, neben ? 0 : o.winkel + um); };
    if (f > 0.4) teil(0.56, ueberfuehrung, 0, 0, 0.02);
    if (f < 0.8) teil(baggerstelle(f), streckenbaustelle, Math.PI);
    if (f < 1) return;
    teil(0.4, raststaette, 0, 0.92, -0.02);
    for (let i = 0; i < 13; i++) { const s = i % 2 ? 1 : -1; teil(0.05 + i * 0.072, m => auto(m, s * (i % 3 ? 0.085 : 0.185), 0, s > 0 ? Math.PI : 0, WAGEN[i % 5], 1.05), 0, 0, 0.035); }
  }

  const orte = new Map<Werk, Group>(), kamera = new PerspectiveCamera(25, breite / hoehe, 0.1, 60);
  return {
    bild(was, fortschritt) {
      const umgebung = orte.get(was) ?? landschaft(was), { werk, fahnen, baustelle, bis } = WERKPLAN[was], g = new Group(), [x, y, z, zx, zy, zz, winkel] = KAMERA[was];
      orte.set(was, umgebung);
      const netz = rohbau(m => { if (werk) werk(m); else autobahn(m, trassiere(STRECKE, huegel)); fahnen?.(m); }, beton, schatten, new InstancedBufferAttribute(new Float32Array([0.85, fortschritt]), 2));
      g.add(netz);
      if (was === 'autobahn') strecke(g, fortschritt);
      else if (fortschritt < bis) { const m = new Modell(), geraet = baustelle(m); setze(g, m); if (geraet) { const n = setze(g, geraet.modell); n.visible = geraet.stelle(n, fortschritt, 4); } }
      szene.add(umgebung, g);
      kamera.fov = winkel; kamera.position.set(x, y, z); kamera.lookAt(zx, zy, zz); kamera.updateProjectionMatrix();
      const bild = knipse(kamera, ['#b9cdd0', '#d9e0d4']);
      szene.remove(umgebung, g);
      netz.geometry.dispose(); netz.dispose();
      return bild;
    },
    ende() { for (const m of eigene) m.geometry.dispose(); beton.dispose(); schatten.dispose(); ende(); },
  };
}
