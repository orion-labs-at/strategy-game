import { InstancedBufferAttribute, Mesh, PerspectiveCamera } from 'three';
import type { Stadtstil } from '../schnittstelle';
import { kernart } from './bauten';
import { auto } from './bauteile';
import { baustellenschatten, leuchtstoff } from './licht';
import { Modell } from './modell';
import { studio } from './stadtfoto';
import { mensch } from './stadtmodelle';
import { rohbau } from './werke';
import { fernsehturm, kinoschild } from './werkmodelle';

/* Dieselbe Straße damals und heute, für das Urteil im Geschichtsbuch. Sie zeigt das Land in Klein: Von elf Plätzen sind so viele Ruine, Notwohnung oder gutes Haus wie im ganzen Land. */

export interface Strasse { ruinen: number; /** Wohnhäuser je Stufe */ wohnungen: readonly number[]; verkehr: Verkehr; stil?: Stadtstil; /** Der Fernsehturm am Horizont */ turm?: boolean }
/** 0 kein Auto, 1 das des Arztes, 2 einige, 3 kein Parkplatz mehr */
export type Verkehr = 0 | 1 | 2 | 3;
const AUTOS = [0, 1, 6, 10] as const, LACK = ['#5b8fa3', '#b4482f', '#e8dfc6', '#6f8f6a', '#33383a'];
/** Autos kommen mit den Jahren, aber nur, wo auch die Häuser besser werden. */
export function verkehrIm(jahr: number, wohnungen: readonly number[]): Verkehr {
  const alle = wohnungen.reduce((n, x) => n + x, 0), gut = alle ? 1 - wohnungen[0] / alle : 0;
  return Math.min(jahr < 1952 ? 0 : jahr < 1954 ? 1 : jahr < 1956 ? 2 : 3, gut < 0.25 ? 1 : gut < 0.6 ? 2 : 3) as Verkehr;
}

const PLAETZE = [[-1, 0], [1.02, 0], [-2.02, -0.25], [2.05, -0.25], [-1.02, -1.05], [0.02, -1.1], [1.05, -1.05], [-2.1, -1.35], [2.1, -1.35], [-3.05, -0.7], [3.1, -0.7]] as const;
/** Was auf den Plätzen steht: 0 Ruine, sonst die Stufe des Hauses */
function belegung({ ruinen, wohnungen: [s1, s2, s3] }: Strasse): number[] {
  const n = PLAETZE.length, summe = Math.max(1, ruinen + s1 + s2 + s3), arten = [[s3, 3], [s2, 2], [s1, 1], [ruinen, 0]] as const;
  const liste = arten.flatMap(([w, art]) => new Array<number>(Math.round(w / summe * n)).fill(art));
  while (liste.length < n) liste.push([...arten].sort((a, b) => b[0] - a[0])[0][1]);
  return PLAETZE.map((_, i) => liste[i * 4 % n]);
}
const antenne = (m: Modell, x: number, y: number, z: number): void => { m.balken([x, y, z], [x, y + 0.26, z], 0.011, '#3b3f3f'); for (const [h, w] of [[0.255, 0.055], [0.22, 0.07], [0.185, 0.085]]) m.balken([x - w, y + h, z], [x + w, y + h, z], 0.01, '#3b3f3f'); };

/** Ein Bild je Straße, alle mit demselben Blick */
export function fotografiereStrasse(farbe: string, breite: number, hoehe: number, strassen: readonly Strasse[]): HTMLCanvasElement[] {
  const { szene, bauten, knipse, ende } = studio(farbe, '#ffedcb', breite, hoehe, 4.5), licht = { uNacht: { value: 0 }, uGross: { value: 1 } }, beton = leuchtstoff(licht, 'kernbau'), schatten = baustellenschatten(licht), kamera = new PerspectiveCamera(17, breite / hoehe, 0.5, 40);
  kamera.position.set(1.5, 2.5, 7.9);
  kamera.lookAt(0.02, 0.62, -0.2);
  const bilder = strassen.map(s => {
    const netze: Mesh[] = [], eigene: Mesh[] = [], stelle = (m: Mesh, x = 0, z = 0): void => { m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; szene.add(m); netze.push(m); };
    const setze = (m: Modell): void => { const n = new Mesh(m.geometrie(), bauten.stoff); eigene.push(n); stelle(n); };
    const grund = new Modell().quader(0, -0.05, 0, 18, 0.05, 11, s.ruinen > 2 ? '#a9a077' : '#a3ad72').quader(0, -0.045, 0.72, 18, 0.05, 0.42, s.verkehr ? '#7d8284' : '#bfa67a'), leben = new Modell();
    for (let i = 0; i < 34; i++) grund.klumpen(-7 + i * 0.42, -0.12, -4.6 + (i % 2) * 0.12, 0.32 + (i % 4) * 0.03, 0.34 + (i % 5) * 0.06, ['#7f9a5c', '#8aa263', '#74905a'][i % 3], 6);
    if (s.verkehr) for (let i = 0; i < 24; i++) grund.quader(-6 + i * 0.5, 0.0052, 0.72, 0.2, 0.002, 0.014, '#e8e2d0');
    belegung(s).forEach((stufe, i) => {
      const [x, z] = PLAETZE[i], form = bauten.form(stufe ? 'wohnhaus' : 'ruine', { stufe: stufe || 1, variante: i % 3, ...(s.stil && { stil: s.stil }) });
      stelle(new Mesh(form.netz, bauten.stoff), x, z);
      if (stufe > 1 && s.verkehr > i % 3) antenne(leben, x + (i % 2 ? 0.09 : -0.09), form.hoehe - 0.08, z - 0.09);
      if (stufe > 1 && s.verkehr > 2 && i % 2) auto(leben, x + 0.24, z + 0.5, Math.PI / 2, LACK[i % 5], 1.45);
    });
    stelle(new Mesh(bauten.form('stadtkern', kernart('Köln', s.stil ?? 'offen')).netz, bauten.stoff), 0.02);
    if (s.verkehr > 1) kinoschild(leben, -0.43, 0.46);
    for (let i = 0; i < AUTOS[s.verkehr]; i++) auto(leben, (s.verkehr === 1 ? 1.1 : -2.6) + i * 0.61 + (i % 3) * 0.13, i % 2 ? 0.64 : 0.82, i % 2 ? Math.PI / 2 : -Math.PI / 2, LACK[i % 5], 1.35);
    for (let i = 0; i < 9; i++) mensch(leben, -1.9 + i * 0.47, 0.46 + (i % 2) * 0.03, ['#94452f', '#3f5f73', '#7a4c33'][i % 3]);
    setze(grund); setze(leben);
    if (s.turm) { const t = rohbau(fernsehturm, beton, schatten, new InstancedBufferAttribute(new Float32Array([0.85, 1]), 2)); eigene.push(t); stelle(t, 1.62, -3.6); t.scale.setScalar(0.55); }
    const bild = knipse(kamera, ['#bcd3d8', '#f1e8cc']);
    szene.remove(...netze);
    for (const m of eigene) m.geometry.dispose();
    return bild;
  });
  beton.dispose(); schatten.dispose(); ende();
  return bilder;
}
