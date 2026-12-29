import { GELAENDE, type Karte } from '../schnittstelle';
import type { Punkt } from './kamera';

/** Linie zwischen zwei Gebieten. `links` und `rechts` sind ihre Nummern in Laufrichtung. */
export interface Grenzzug { punkte: Punkt[]; links: number; rechts: number }
export interface Gebiete { zuege: Grenzzug[]; /** Geschlossene Umrisse je Gebiet, Löcher eingeschlossen. Mit der Regel „evenodd“ füllen. */ umrisse: Map<number, Punkt[][]> }
export const AUSLAND = -1, MEER = -2, JENSEITS = -9;

/** Rundet einen Linienzug ab. Anfang und Ende bleiben fest, damit sich Nachbarn genau treffen. */
export function runde(p: Punkt[], ring: boolean, mal = 2): Punkt[] {
  for (; mal > 0 && p.length > 2; mal--) {
    const q: Punkt[] = ring ? [] : [p[0]], bis = ring ? p.length : p.length - 1;
    for (let i = 0; i < bis; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      if (ring || i > 0) q.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
      if (ring || i < bis - 1) q.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
    }
    if (!ring) q.push(p[p.length - 1]);
    p = q;
  }
  return p;
}

/** Sucht alle Grenzen zwischen Feldern mit verschiedenem Wert und glättet die Treppen. Feldmitten liegen auf ganzen Zahlen. */
export function findeGebiete(n: number, wert: (x: number, y: number) => number): Gebiete {
  interface Kante { von: number; nach: number; links: number; rechts: number; weg: boolean }
  const w = n + 1, ecken = new Map<number, Kante[]>(), kanten: Kante[] = [];
  const setze = (von: number, nach: number, links: number, rechts: number) => {
    if (links === rechts) return;
    const k = { von, nach, links, rechts, weg: false };
    kanten.push(k);
    for (const e of [von, nach]) { const l = ecken.get(e); if (l) l.push(k); else ecken.set(e, [k]); }
  };
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) {
    const e = y * w + x;
    if (y < n) setze(e, e + w, wert(x, y), wert(x - 1, y));
    if (x < n) setze(e, e + 1, wert(x, y - 1), wert(x, y));
  }
  const ort = (e: number): Punkt => ({ x: e % w - 0.5, y: Math.floor(e / w) - 0.5 }), zuege: Grenzzug[] = [], enden: { a: number; b: number }[] = [];
  const laufe = (start: Kante, ab: number) => {
    const vorwaerts = start.von === ab, zug: Grenzzug = { punkte: [], links: vorwaerts ? start.links : start.rechts, rechts: vorwaerts ? start.rechts : start.links }, mitten: Punkt[] = [];
    let k: Kante | undefined = start, e = ab;
    while (k) {
      k.weg = true;
      const ziel: number = k.von === e ? k.nach : k.von, a = ort(e), b = ort(ziel);
      mitten.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      e = ziel;
      const hier: Kante[] = ecken.get(e)!;
      k = hier.length === 2 ? hier.find(x => !x.weg) : undefined;
    }
    const ring = e === ab && ecken.get(e)!.length === 2;
    zug.punkte = ring ? runde(mitten, true) : runde([ort(ab), ...mitten, ort(e)], false);
    if (ring) zug.punkte.push(zug.punkte[0]);
    zuege.push(zug);
    enden.push({ a: ab, b: e });
  };
  for (const [e, l] of ecken) if (l.length !== 2) for (const k of l) if (!k.weg) laufe(k, e);
  for (const k of kanten) if (!k.weg) laufe(k, k.von);

  // Umrisse: Züge aneinanderhängen, bis sich jeder Ring schließt
  const umrisse = new Map<number, Punkt[][]>(), offen = new Map<string, { punkte: Punkt[]; bis: number }[]>();
  zuege.forEach((z, i) => {
    const { a, b } = enden[i];
    for (const [nr, von, bis, punkte] of [[z.links, a, b, z.punkte], [z.rechts, b, a, [...z.punkte].reverse()]] as const) {
      const name = `${nr}:${von}`, l = offen.get(name);
      if (l) l.push({ punkte, bis }); else offen.set(name, [{ punkte, bis }]);
    }
  });
  for (const [name, liste] of offen) while (liste.length) {
    const [nr, start] = name.split(':').map(Number), ring: Punkt[] = [];
    let s = liste.pop();
    while (s) { ring.push(...s.punkte); s = s.bis === start ? undefined : offen.get(`${nr}:${s.bis}`)?.pop(); }
    const l = umrisse.get(nr);
    if (l) l.push(ring); else umrisse.set(nr, [ring]);
  }
  return { zuege, umrisse };
}

/** Eigene Bezirke mit ihrer Nummer, dazu Ausland und Meer */
export function gebieteVon(karte: Karte, staat: number): Gebiete {
  const n = karte.breite, land = karte.staedte.length > 0;
  return findeGebiete(n, (x, y) => {
    if (x < 0 || y < 0 || x >= n || y >= n) return JENSEITS;
    const f = y * n + x;
    if (karte.besitz[f] === staat) return land ? Math.max(0, karte.bezirk[f]) : 0;
    return karte.gelaende[f] === GELAENDE.wasser ? MEER : AUSLAND;
  });
}

export function zieheUmriss(ringe: readonly Punkt[][], px: (v: number) => number): Path2D {
  const p = new Path2D();
  for (const r of ringe) { r.forEach((q, i) => i ? p.lineTo(px(q.x), px(q.y)) : p.moveTo(px(q.x), px(q.y))); p.closePath(); }
  return p;
}
export function zieheLinien(zuege: readonly Grenzzug[], px: (v: number) => number): Path2D {
  const p = new Path2D();
  for (const z of zuege) z.punkte.forEach((q, i) => i ? p.lineTo(px(q.x), px(q.y)) : p.moveTo(px(q.x), px(q.y)));
  return p;
}
/** Innen zwischen zwei Bezirken, außen zum Ausland. Küsten brauchen keine Linie. */
export const innere = (g: Gebiete): Grenzzug[] => g.zuege.filter(z => z.links >= 0 && z.rechts >= 0);
export const aeussere = (g: Gebiete): Grenzzug[] => g.zuege.filter(z => Math.max(z.links, z.rechts) >= 0 && Math.min(z.links, z.rechts) === AUSLAND);

/** Stellen in jedem Bezirk, an denen eine Beschriftung Platz hat, die beste zuerst. So steht ein Name auch dann im richtigen Bezirk, wenn er ausweichen muss. */
export function schriftplaetze(karte: Karte): Punkt[][] {
  const n = karte.breite, felder: number[][] = [];
  karte.bezirk.forEach((b, f) => { if (b >= 0) (felder[b] ??= []).push(f); });
  return Array.from(felder, (liste, b) => {
    if (!liste) return [];
    const mx = liste.reduce((s, f) => s + f % n, 0) / liste.length, my = liste.reduce((s, f) => s + Math.floor(f / n), 0) / liste.length;
    const frei = (x: number, y: number, dx: number, dy: number) => { let k = 1; while (k < 12 && x + dx * k >= 0 && x + dx * k < n && y + dy * k >= 0 && y + dy * k < n && karte.bezirk[(y + dy * k) * n + x + dx * k] === b) k++; return k; };
    return liste.map(f => {
      const x = f % n, y = Math.floor(f / n), rand = Math.min(frei(x, y, 1, 0), frei(x, y, -1, 0), 6) + 0.6 * Math.min(frei(x, y, 0, 1), frei(x, y, 0, -1), 4);
      return { x, y, wert: rand - 0.3 * Math.hypot(x - mx, y - my) };
    }).sort((p, q) => q.wert - p.wert).slice(0, 60).map(({ x, y }) => ({ x, y }));
  });
}
