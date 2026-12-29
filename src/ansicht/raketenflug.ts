import type { Vector3Like } from 'three';

/*
 * Der Start der Mondrakete als Ablauf über die Zeit. Alles hängt nur von `t` in Sekunden ab, nichts wird mitgezählt.
 * So zeigt jede Sekunde immer dasselbe Bild, und wer weniger Bewegung will, bekommt einfach ein stehendes.
 */

export interface Flugbild {
  x: number; y: number; z: number;
  /** Wohin die Spitze zeigt, ungefähr Länge 1 */
  dx: number; dy: number; dz: number;
  /** Drehung um die eigene Achse */
  rolle: number;
  groesse: number;
  /** Feuerstrahl von 0 bis etwa 1 */
  flamme: number;
}
/** Kugel aus Rauch, Wasser oder Funken. `farbe` mischt sich von dunkel (0) nach hell (1). */
export interface Wolke { x: number; y: number; z: number; r: number; hell: number; art: 'rauch' | 'glut' | 'russ' | 'wasser' }

/** Sekunden: Zündung, Ende der beiden Abläufe und die Stellen beim Sturz in den Rhein */
export const ABLAUF = { zuendung: 1.5, oben: 7.1, mond: 8, rhein: 10.2, stottern: 4.2, aus: 4.7, aufschlag: 6.4, auftauchen: 7.6 } as const;
/** Zeitpunkt des stehenden Bildes für alle, die weniger Bewegung wollen, und wie lange es bleibt */
export const STANDBILD = { mond: 4.1, rhein: 4.1, dauer: 5 } as const;
/** Abwurf der vier Blechtonnen */
const ABWURF = [2.9, 3.15, 3.5, 3.7];
/** So tief steckt die Rakete am Ende im Rhein, und so schief. Der Pilot kann noch hinausschauen. */
export const RUHE = { tief: 0.8, schief: 0.2 } as const;
const SCHEITEL = 4.7, HOCH = 5.9, G = 6, WASSERFALL = 9.5;

export const dauer = (fliegt: boolean): number => fliegt ? ABLAUF.mond : ABLAUF.rhein;
const klemme = (w: number): number => Math.min(1, Math.max(0, w));
const streu = (i: number, n: number): number => Math.abs(Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1;

/** Ort der Rakete im Flug, ohne Eintauchen */
function bahn(t: number, von: Vector3Like, nach: Vector3Like, fliegt: boolean): [number, number, number] {
  const u = Math.max(0, t - ABLAUF.zuendung);
  // Zum Mond: Sie wird immer schneller, und weit oben scheint sie fast zu stehen, weil sie sich vom Betrachter entfernt.
  if (fliegt) { const w = Math.min(1, u / (ABLAUF.oben - ABLAUF.zuendung)), s = w * w * (3 - 2 * w); return [von.x + 1.3 * s * s + 0.05 * Math.sin(u * 2.6) * w, von.y + HOCH * s, von.z - 0.4 * s * s]; }
  const w = Math.min(1.05, u / (ABLAUF.aufschlag - ABLAUF.zuendung)), s = w ** 1.7, p = s ** 1.7, eiert = 0.1 * Math.sin(u * 4.6) * w * Math.max(0, 1 - w);
  return [von.x + (nach.x - von.x) * p + eiert, von.y * (1 - p) + 4 * SCHEITEL * s * (1 - s), von.z + (nach.z - von.z) * p + eiert * 0.7];
}

export function flugbild(t: number, von: Vector3Like, nach: Vector3Like, fliegt: boolean): Flugbild {
  const A = ABLAUF, flackern = 0.86 + 0.14 * Math.sin(t * 43) * Math.sin(t * 29);
  if (t < A.zuendung) {
    const an = klemme((t - 0.35) / 0.9), bebt = 0.006 * an;
    return { x: von.x + Math.sin(t * 71) * bebt, y: von.y, z: von.z + Math.sin(t * 59) * bebt, dx: 0, dy: 1, dz: 0, rolle: 0, groesse: 1, flamme: an * 0.55 * flackern };
  }
  if (!fliegt && t >= A.aufschlag) return imWasser(t, von, nach);
  const [x, y, z] = bahn(t, von, nach, fliegt), a = bahn(t - 0.05, von, nach, fliegt), b = bahn(t + 0.05, von, nach, fliegt), u = t - A.zuendung;
  // Am Anfang zeigt sie sicher nach oben, danach dorthin, wohin sie fliegt.
  const halt = Math.max(0, 1 - u / 0.8) * 2 + 0.02, dx = b[0] - a[0], dy = b[1] - a[1] + halt, dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1;
  const klein = fliegt ? t >= A.oben ? 0 : 1 - 0.94 * klemme((u - 1.9) / 3.7) ** 0.9 : 1, stottert = t < A.stottern ? 1 : t < A.aus ? (Math.sin(t * 26) > 0 ? 0.75 : 0.05) : 0;
  return { x, y, z, dx: dx / l, dy: dy / l, dz: dz / l, rolle: u * (fliegt ? 0.5 : 0.9), groesse: klein, flamme: (fliegt ? 1 : stottert) * flackern };
}

/** Kopfüber hinein, kurz nichts, dann schnellt sie hoch wie ein Korken und dümpelt mit der Spitze nach oben. */
function imWasser(t: number, von: Vector3Like, nach: Vector3Like): Flugbild {
  const A = ABLAUF, seite = Math.sign(nach.x - von.x) || 1;
  if (t < A.auftauchen) return { x: nach.x, y: -(t - A.aufschlag) * 6.5, z: nach.z, dx: 0.12 * seite, dy: -1, dz: 0, rolle: 0, groesse: 1, flamme: 0 };
  const v = t - A.auftauchen, ruhe = klemme((A.rhein - t) / 0.6), welle = Math.exp(-2.1 * v) * ruhe, n = -RUHE.schief * seite + 0.5 * welle * Math.sin(v * 5.2);
  return { x: nach.x, y: nach.y - RUHE.tief - 1.05 * welle * Math.cos(v * 6.4), z: nach.z, dx: Math.sin(n), dy: Math.cos(n), dz: 0.1 * welle * Math.sin(v * 4), rolle: 0, groesse: 1, flamme: 0 };
}

/** Blechtonne Nummer i: fällt nach der Reihe ab, trudelt zu Boden und ist dann weg. null, solange sie noch an der Rakete hängt */
export function tonnenfall(i: number, t: number, von: Vector3Like, nach: Vector3Like, fliegt: boolean, boden: number): { x: number; y: number; z: number; winkel: number; da: boolean } | null {
  const s = t - ABWURF[i];
  if (s < 0) return null;
  const [x, y, z] = bahn(ABWURF[i], von, nach, fliegt), w = Math.PI / 4 + i * Math.PI / 2, h = y + 0.25 + 0.6 * s - G / 2 * s * s;
  return { x: x + Math.sin(w) * (0.22 + s * 0.55), y: Math.max(boden, h), z: z + Math.cos(w) * (0.22 + s * 0.55), winkel: s * (5 + i), da: h > boden };
}

/** Rauch am Boden, Schweif, Husten und Fontäne. Ruft `setze` für jede sichtbare Kugel auf. */
export function wolken(t: number, von: Vector3Like, nach: Vector3Like, fliegt: boolean, boden: number, setze: (w: Wolke) => void): void {
  const A = ABLAUF, ende = klemme((dauer(fliegt) - t) / 0.8);
  // Qualm, der unter der Rampe hervorquillt
  for (let i = 0; i < 54; i++) {
    const s = t - 0.25 - i / 54 * 2.3, lang = 2.6 + streu(i, 1) * 1.6;
    if (s < 0 || s > lang) continue;
    const w = i * 2.39996, weit = 0.18 + (0.75 + streu(i, 2) * 0.8) * (1 - Math.exp(-1.7 * s)), k = s / lang;
    setze({ x: von.x + Math.cos(w) * weit, y: boden + 0.07 + k * k * 1.1 + streu(i, 3) * 0.12, z: von.z + Math.sin(w) * weit, r: (0.9 + k * 3) * Math.min(1, s * 5) * Math.min(1, (1 - k) * 3), hell: 0.86 + streu(i, 4) * 0.14, art: s < 0.22 ? 'glut' : 'rauch' });
  }
  // Schweif: Jede Kugel bleibt, wo die Düse gerade war.
  const bis = fliegt ? A.oben : A.aus, takt = 0.042, k0 = Math.max(0, Math.floor((t - 3.4 - A.zuendung) / takt));
  for (let i = k0; A.zuendung + i * takt < Math.min(t, bis); i++) {
    const b = A.zuendung + i * takt, s = t - b, lang = 2.1 + streu(i, 5) * 1.2, k = s / lang;
    if (k >= 1 || (!fliegt && b > A.stottern && Math.sin(b * 26) <= 0)) continue;
    const f = flugbild(b, von, nach, fliegt), g = f.groesse, weg = 0.25 * g + s * 0.1;
    setze({ x: f.x - f.dx * weg + (streu(i, 6) - 0.5) * (0.12 + s * 0.24) * g, y: f.y - f.dy * weg, z: f.z - f.dz * weg + (streu(i, 7) - 0.5) * (0.12 + s * 0.24) * g, r: g * (0.95 + k * 2.1) * Math.min(1, (1 - k) * 2.6) * (fliegt ? ende : 1), hell: 0.92 + streu(i, 8) * 0.08, art: s < 0.1 ? 'glut' : 'rauch' });
  }
  if (fliegt) return;
  // Dann geht ihr die Puste aus: schwarze Wölkchen bis zum Wasser
  for (let i = 0; A.stottern + i * 0.13 < Math.min(t, A.aufschlag); i++) {
    const b = A.stottern + i * 0.13, k = (t - b) / 1.7;
    if (k >= 1) continue;
    const f = flugbild(b, von, nach, false);
    setze({ x: f.x - f.dx * 0.1, y: f.y - f.dy * 0.1 + k * 0.35, z: f.z - f.dz * 0.1, r: (0.8 + k * 1.8) * Math.min(1, (1 - k) * 2.6), hell: 0.2 + streu(i, 9) * 0.15, art: 'russ' });
  }
  // Fontäne beim Aufschlag, ein kleiner Schwapp beim Auftauchen
  for (const [start, zahl, hoch, breit] of [[A.aufschlag, 130, 6.8, 1.2], [A.auftauchen + 0.08, 34, 3.2, 0.9]] as const) for (let i = 0; i < zahl; i++) {
    const s = t - start - streu(i, 10) * 0.22;
    if (s < 0) continue;
    const mitte = i % 3 === 0, w = i * 2.39996, v = hoch * (mitte ? 0.72 + 0.28 * streu(i, 11) : 0.35 + 0.4 * streu(i, 11)), q = breit * (mitte ? 0.12 : 0.35 + 0.55 * streu(i, 12)), y = v * s - WASSERFALL / 2 * s * s;
    if (y > -0.05) setze({ x: nach.x + Math.cos(w) * (0.08 + q * s), y: nach.y + y, z: nach.z + Math.sin(w) * (0.08 + q * s), r: (mitte ? 1.6 : 0.95) * (0.6 + 0.6 * streu(i, 13)) * Math.min(1, s * 12), hell: 0.9 + 0.1 * streu(i, 14), art: 'wasser' });
  }
}

/** Kurzes Blinken ganz oben, dann ist sie weg. 0 bis 1 */
export const blinken = (t: number): number => t > ABLAUF.oben - 0.15 && t < ABLAUF.mond ? Math.sin(Math.PI * klemme((t - ABLAUF.oben + 0.15) / (ABLAUF.mond - ABLAUF.oben + 0.15))) : 0;

/** Ringe auf dem Wasser: Halbmesser und Deckkraft, solange sie laufen */
export function wellen(t: number): { r: number; an: number }[] {
  return [ABLAUF.aufschlag, ABLAUF.aufschlag + 0.35, ABLAUF.auftauchen + 0.1, ABLAUF.auftauchen + 0.5].map(s => (t - s) / 1.8).filter(k => k > 0 && k < 1).map(k => ({ r: 0.15 + 0.5 * Math.sqrt(k), an: (1 - k) ** 1.5 }));
}
