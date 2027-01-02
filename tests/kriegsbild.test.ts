import { InstancedMesh, Matrix4, Vector3, type BufferGeometry, type Material, type Mesh } from 'three';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { STUFEN, type Grafikstufe } from '../src/ansicht/grafikstufen';
import { Kamera } from '../src/ansicht/kamera';
import { Kriegsbild } from '../src/ansicht/krieg/kriegsbild';
import { Landhaut, Zug } from '../src/ansicht/krieg/kriegsland';
import { fahne, geschuetz, graben, lager, laster, mahnmal, ORTSBAUTEN, ortsmodell, panzer, posten, trupp, verhau, zielwimpel } from '../src/ansicht/krieg/kriegsmodelle';
import { abstand, type Kriegstafel } from '../src/ansicht/krieg/kriegsschilder';
import { aufzuege, Leben } from '../src/ansicht/leben';
import type { Wirkung } from '../src/ansicht/schlacht/wirkung';
import { Relief } from '../src/ansicht/relief';
import { amGleis, gleisnetz } from '../src/ansicht/strecken';
import { kriegsbild, type Kriegsauftrag, type Kriegsbildlage } from '../src/feldzugsicht';
import { fuehreAus, neuePartie, profilVon, schritt, type Partie } from '../src/logik';
import { antworten, laufe, type Feldzug } from '../src/logik/feldzug';
import { beginneKrieg } from '../src/logik/krieg';
import { neuesSpiel, type Karte } from '../src/schnittstelle';
import { ZEIT } from '../src/werte/feldzug';
import { HEIMAT } from '../src/werte/krieg';
import { KRIEGSANTEIL, KRIEGSBILD, KRIEGSSCHILD } from '../src/werte/kriegsbild';
import { mitArmee, spieleWeg } from './nachhallhilfen';

/* Ohne Browser: Eine Leinwand, die alles schluckt und nur Schrift misst */
const leinwand = (): CanvasRenderingContext2D => { let px = 12; return new Proxy({}, { get: (_, n) => n === 'measureText' ? (t: string) => ({ width: t.length * px * 0.56 }) : () => ({ addColorStop: () => {} }), set: (_, n, w) => { if (n === 'font') px = Number(/(\d+)px/.exec(String(w))?.[1] ?? 12); return true; } }) as CanvasRenderingContext2D; };
vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: leinwand }) }); vi.stubGlobal('Path2D', class {}); afterAll(() => { vi.unstubAllGlobals(); });

const start = neuePartie(7, profilVon('westdeutschland'), 'land'), karte = neuesSpiel(7).karte(), relief = new Relief(karte), n = karte.breite, STUFENLISTE: readonly Grafikstufe[] = ['schoen', 'mittel', 'einfach'];
const licht = { uNacht: { value: 0 }, uGross: { value: 1 } }, imLand = (x: number, y: number): boolean => karte.bezirk[Math.round(y) * n + Math.round(x)] >= 0;
/** Ganze Kriege, General gegen General, in Bildern. Sechs im Monat, damit auch kurze Kämpfe dabei sind. */
function krieg(startwert: number, monate: number, frieden = false, je = Math.round(ZEIT.schritte / 6)): Kriegsbildlage[] {
  const p = JSON.parse(JSON.stringify(start)) as Partie; p.startwert = startwert; const f: Feldzug = beginneKrieg(p), l: Kriegsbildlage[] = [];
  for (let i = 0; i < monate * ZEIT.schritte; i++) { if (f.offen) { const a = antworten(f, 0, f.offen); fuehreAus(p, 0, { art: 'krieg', befehl: { art: 'antwort', frage: f.offen.id, wahl: f.offen.id === 'frieden' && !frieden ? 'weiter' : a.wahl[a.rat] } }); } laufe(f); if (i % je === 0) l.push(kriegsbild(p)!); if (f.frieden) { l.push(kriegsbild(p)!); break; } }
  return l;
}
const kriege = [20001, 20002, 20003, 6].map(s => krieg(s, 12)), alle = kriege.flat(), auftrag = (lage: Kriegsbildlage, mehr: Partial<Kriegsauftrag> = {}): Kriegsauftrag => ({ lage, schwebt: -1, wahl: -1, verbaende: [], ruhig: false, ...mehr });
interface Innen { figuren: Map<string, { art: string; x: number; y: number }>; stellung: { x: number; y: number }[]; boegen: Map<string, Zug>; wege: Map<string, Zug | null>; wirkung: Wirkung; land: { haut: Landhaut }; tafeln: { tafeln: Kriegstafel[]; merk: Map<string, { platz: number; sicht: number }> } }
const innen = (b: Kriegsbild): Innen => b as unknown as Innen;
/** Baut alles fertig, was sonst auf mehrere Bilder verteilt wird */
function zeige(b: Kriegsbild, l: Kriegsbildlage, uhr: number, mehr: Partial<Kriegsauftrag> = {}, k: Karte = karte): void { for (let i = 0; i < 6; i++) b.stelle(l, k); b.zeichne(auftrag(l, mehr), uhr, 0.4, 0); }
const neu = (stufe: Grafikstufe = 'schoen', k: Karte = karte): Kriegsbild => new Kriegsbild(relief, k, licht, stufe);
function aufwand(b: Kriegsbild, stufe: Grafikstufe): { aufrufe: number; dreiecke: number } {
  let aufrufe = 0, dreiecke = 0;
  b.gruppe.traverse(o => { const m = o as Mesh; if (!m.isMesh || !m.visible) return; const f = m.geometry, z = Math.min(f.drawRange.count, f.index?.count ?? f.attributes.position?.count ?? 0) / 3 * (m instanceof InstancedMesh ? m.count : 1), mal = m.castShadow && STUFEN[stufe].schatten ? 2 : 1; if (!z) return; aufrufe += mal; dreiecke += z * mal; });
  return { aufrufe, dreiecke };
}

describe('Land und Linie', () => {
  const h = new Landhaut(karte, alle[0].fenster), [x0, y0, x1, y1] = alle[0].fenster;
  it('Kein fremdes Feld bekommt Farbe, kein eigenes geht leer aus', () => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) expect(h.drin(x, y) > 0, `${x} ${y}`).toBe(imLand(x, y));
    // Die gemalte Grenze läuft weich um die Ecken der Felder. Weiter als ein halbes Feld greift sie nie hinaus.
    for (let y = y0; y < y1 - 1; y += 0.25) for (let x = x0; x < x1 - 1; x += 0.25) if (h.drin(x, y) > 0) expect([[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0, 0]].some(([a, b]) => imLand(x + a, y + b)), `${x} ${y}`).toBe(true);
  });
  it('Jeder Ort liegt auf der Seite dessen, der ihn hält, auch bei zwei Linien und bei keiner', () => {
    const viele = new Set<number>();
    for (const l of alle) { viele.add(l.linien.length); h.ziehe(l.linien.map(q => new Zug(q).reihe(0.2)), l.orte); for (const o of l.orte) expect(h.seite(...o.ort) > 0, o.id).toBe(o.wer === 'die'); }
    expect(viele.has(1) && viele.has(2)).toBe(true);
    const o = alle[0].orte.map(q => ({ ...q, wer: 'wir' as const })); h.ziehe([], o); for (const q of o) expect(h.seite(...q.ort)).toBeLessThan(0);
  });
});

describe('Kriegsbild', () => {
  it('Jede Form hat Farbe, Licht, Richtung und keine kaputten Punkte', () => {
    const formen: BufferGeometry[] = [trupp(false), trupp(true), posten(false), posten(true), panzer(), geschuetz(), laster(), fahne(0), fahne(1), fahne(2), zielwimpel(), graben().geometrie(), verhau().geometrie(), lager().geometrie(), mahnmal().geometrie(), ...ORTSBAUTEN.map(id => ortsmodell(id)!.geometrie())];
    for (const f of formen) for (const m of ['position', 'normal', 'color', 'licht']) { const a = f.attributes[m]; expect(a.count).toBe(f.attributes.position.count); expect((a.array as Float32Array).every(Number.isFinite)).toBe(true); }
    expect(ortsmodell('nuernberg')).toBeNull();
  });
  it('Truppen, Gräben, Pfeile und Nachschub bleiben im eigenen Land', () => {
    for (const k of kriege) {
      const b = neu(); let uhr = 0;
      for (const l of k) { zeige(b, l, uhr += 0.25); const i = innen(b); for (const [name, f] of i.figuren) expect(imLand(f.x, f.y), `Figur ${name} ${f.x} ${f.y}`).toBe(true); for (const s of i.stellung) expect(imLand(s.x, s.y)).toBe(true); }
      for (const m of [innen(b).boegen, innen(b).wege]) for (const [name, z] of m) for (const q of z?.reihe(0.1) ?? []) expect(imLand(q.x, q.y), `Zug ${name} ${q.x} ${q.y}`).toBe(true);
      b.gibFrei();
    }
  });
  it('Der Wimpel über dem Ziel steht bei jedem Ort im Land, und es ist nie die Fahne einer Seite', () => {
    const b = neu(), l = alle[0], r = (b as unknown as { r: Record<string, { netz: InstancedMesh }> }).r, da = (x: string): number => r[x].netz.count; zeige(b, { ...l, auftrag: null }, 0); const [wir, die] = [da('wir'), da('die')]; expect(da('ziel')).toBe(0);
    for (const o of l.orte) { zeige(b, { ...l, auftrag: o.nr }, 0); const a = r.ziel.netz.instanceMatrix.array; expect([da('ziel'), da('wir'), da('die')]).toEqual([1, wir, die]); expect(innen(b).land.haut.drin(a[12], a[14]), o.id).toBeGreaterThan(0); }
    b.gibFrei();
  });
  it('Auch wenn überall gestürmt wird, brennt nichts jenseits der gemalten Grenze', () => {
    const b = neu(), w = innen(b).wirkung as unknown as Record<string, (...a: number[]) => void>, weg: string[] = []; let n = 0;
    for (const [art, z] of [['brand', 2], ['einschlag', 1], ['trichter', 1]] as const) { const alt = w[art].bind(w); w[art] = (...a) => { n++; if (!imLand(a[0], a[z]) || innen(b).land.haut.drin(a[0], a[z]) <= 0) weg.push(`${art} ${a[0].toFixed(1)} ${a[z].toFixed(1)}`); alt(...a); }; }
    const l = alle[0], sturm = { ...l, orte: l.orte.map(o => ({ ...o, umkaempft: true, sturm: true })) }; for (let i = 0; i < 40; i++) zeige(b, sturm, i * 0.7);
    expect(n).toBeGreaterThan(1000); expect(weg).toEqual([]); b.gibFrei();
  });
  it('Bleibt auf jeder Stufe unter seiner Grenze', () => {
    for (const s of STUFENLISTE) {
      const b = neu(s); let a = 0, d = 0, uhr = 0;
      for (const l of alle) { zeige(b, l, uhr += 0.25, { wahl: 3, schwebt: 4 }); const w = aufwand(b, s); a = Math.max(a, w.aufrufe); d = Math.max(d, w.dreiecke); }
      expect(a, s).toBeLessThanOrEqual(KRIEGSANTEIL[s].aufrufe); expect(d, s).toBeLessThanOrEqual(KRIEGSANTEIL[s].dreiecke); expect(d, s).toBeGreaterThan(KRIEGSANTEIL[s].dreiecke * 0.3); b.gibFrei();
    }
  });
  it('Vom Gegner steht da, was die Lage sagt, mehr nicht', () => {
    const b = neu(); let geschaetzt = 0;
    for (const l of kriege[1]) { zeige(b, l, 0, { ruhig: true }); for (const g of l.gruppen) { const f = [...innen(b).figuren].filter(([name]) => name.startsWith(`${g.nr} `)); expect(f.length).toBeGreaterThan(0); expect(f.length).toBeLessThanOrEqual(Math.min(KRIEGSBILD.hoechstens, g.zahl * KRIEGSBILD.jeVerband.schoen)); if (!g.genau) { geschaetzt++; for (const [, x] of f) expect(x.art).toBe('infanterie'); } } }
    expect(geschaetzt).toBeGreaterThan(5); b.gibFrei();
  });
  it('Truppen stehen nebeneinander, nicht ineinander', () => {
    const b = neu(); let zusammen = 0, eng = 0;
    for (const l of alle) { zeige(b, l, 0, { ruhig: true }); const f = [...innen(b).figuren.values()]; zusammen += f.length; eng += f.filter((p, i) => f.some((q, j) => j < i && Math.hypot(p.x - q.x, p.y - q.y) < 0.2)).length; }
    expect(zusammen).toBeGreaterThan(5000); expect(eng / zusammen).toBeLessThan(0.01); b.gibFrei();
  });
  it('In Ruhe steht jedes Bild still', () => {
    const l = kriege[1][15], b = neu(), bild = (): number[] => { const z: number[] = []; b.gruppe.traverse(o => { if (o instanceof InstancedMesh && o.visible) z.push(o.count, ...o.instanceMatrix.array.slice(0, o.count * 16)); }); return z; };
    zeige(b, l, 1, { ruhig: true }); const eins = bild(); zeige(b, l, 7.3, { ruhig: true }); expect(bild()).toEqual(eins); b.gibFrei();
  });
  it('Baut nur neu, was sich geändert hat, und je Bild höchstens ein Stück', () => {
    const b = neu(), w = b as unknown as Record<string, unknown>, l = kriege[0][3]; b.stelle(l); const land = w.land as Record<string, (...a: unknown[]) => unknown>; let zieht = 0, haus = 0; const z = land.ziehe.bind(land), h = (w.stelleHaeuser as (...a: unknown[]) => void).bind(b); land.ziehe = (...a) => { zieht++; return z(...a); }; w.stelleHaeuser = (...a: unknown[]) => { haus++; h(...a); };
    b.stelle(l); expect([zieht, haus]).toEqual([1, 0]); b.stelle(l); expect([zieht, haus]).toEqual([1, 1]); for (let i = 0; i < 9; i++) b.stelle(l); expect([zieht, haus]).toEqual([1, 1]); b.gibFrei();
  });
  it('Häuser im Wald stehen nur auf freien Feldern und bleiben auch nach dem Vertrag stehen', () => {
    const l = alle[0], feld = (id: string): number => { const [x, y] = l.orte.find(o => o.id === id)!.ort; return Math.round(y) * n + Math.round(x); }, b = neu(); zeige(b, l, 0); expect(b.felder.length).toBe(ORTSBAUTEN.length); for (const f of b.felder) { expect(karte.bezirk[f]).toBeGreaterThanOrEqual(0); expect(karte.bebaut[f] + karte.weg[f]).toBe(0); } expect(b.felder.filter(f => ORTSBAUTEN.some(id => feld(id) === f)).length).toBe(4); b.gibFrei();
    const bebaut = [...karte.bebaut]; bebaut[feld('zollhaus')] = 1; const c = neu('schoen', { ...karte, bebaut } as Karte); zeige(c, l, 0, {}, { ...karte, bebaut } as Karte); expect(c.felder).not.toContain(feld('zollhaus')); expect(c.felder.length).toBe(ORTSBAUTEN.length - 1); c.gibFrei();
    const ende = krieg(20004, 24, true, 1e9).at(-1)!; expect(ende.zustand).toBe(2); const d = neu(); zeige(d, ende, 0); expect(d.felder.length).toBe(ORTSBAUTEN.length); expect(innen(d).figuren.size + innen(d).stellung.length).toBe(0); d.gibFrei();
  });
  it('Gibt alles wieder her', () => {
    const b = neu(), da = new Map<object, string>(), weg = new Set<object>(), merke = (x: BufferGeometry | Material | InstancedMesh, was: string): void => { if (da.has(x)) return; da.set(x, was); (x as BufferGeometry).addEventListener('dispose', () => weg.add(x)); };
    let uhr = 0; for (const l of alle.slice(0, 120)) { zeige(b, l, uhr += 0.25); b.gruppe.traverse(o => { const m = o as Mesh; if (!m.isMesh) return; merke(m.geometry, 'Form'); for (const s of [m.material].flat()) merke(s, `Stoff ${s.type}`); if (m instanceof InstancedMesh) merke(m, 'Reihe'); }); }
    b.gibFrei(); expect([...da].filter(([x]) => !weg.has(x)).map(([, was]) => was)).toEqual([]); expect(b.gruppe.children.length).toBe(0); expect(da.size).toBeGreaterThan(30);
  });
});

describe('Kriegsschilder', () => {
  const trifft = (a: Kriegstafel, b: Kriegstafel): boolean => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2, c = leinwand();
  const kamera = (breite: number, hoehe: number, e: number, x = 42.5, y = 45.5): Kamera => { const k = new Kamera(n); k.groesse(breite, hoehe); k.richteAus(true); k.fahreZu(x, y, e, true); k.aktualisiere(1, true); return k; };
  it('Decken sich nie zu, bleiben im Bild, nah an ihrem Ort und machen Platz für die Leisten', () => {
    const verdeckt = [{ x: 720, y: 20, w: 900, h: 60 }];
    for (const [w, h] of [[1440, 810], [1024, 768]]) for (const e of [14, 30, 55, 95]) {
      const k = kamera(w, h, e), b = neu(); let uhr = 0;
      for (const l of kriege[3]) {
        zeige(b, l, uhr += 0.25); b.schilder(c, k, auftrag(l), verdeckt, 0.25); const t = innen(b).tafeln.tafeln;
        t.forEach((x, i) => { for (const y of t.slice(i + 1)) expect(trifft(x, y), `${x.auf} ${y.auf}`).toBe(false); expect(x.x - x.w / 2 >= 0 && x.x + x.w / 2 <= w && x.y - x.h / 2 >= 0 && x.y + x.h / 2 <= h).toBe(true); expect(abstand(x, x.an)).toBeLessThanOrEqual(KRIEGSSCHILD.umkreis + 0.01); expect(verdeckt.some(v => trifft(x, { ...v, auf: '', ort: 0, gruppe: null, an: x }))).toBe(false); });
        // Umkämpfte Orte stehen vorn in der Reihe. Ihr Schild fällt nie weg, solange der Ort frei im Bild liegt.
        if (e === 30) for (const o of l.orte.filter(q => q.umkaempft)) expect(t.some(x => x.auf === `o${o.nr}`), o.id).toBe(true);
      }
      b.gibFrei();
    }
  });
  it('Springen nicht: Wer zu sehen ist, bleibt an seinem Platz oder blendet erst aus', () => {
    const k = kamera(1440, 810, 30), b = neu(); let uhr = 0, umzuege = 0, gezeigt = 0; const war = new Map<string, { platz: number; sicht: number }>();
    for (const l of kriege[0].slice(0, 40)) for (let i = 0; i < 12; i++) {
      zeige(b, l, uhr += 1 / 30); b.schilder(c, k, auftrag(l), [], 1 / 30); const m = innen(b).tafeln.merk;
      for (const [auf, w] of m) { const v = war.get(auf); if (v && v.sicht > 0 && w.sicht > 0) expect(w.platz, auf).toBe(v.platz); if (v && v.sicht > 0 && v.platz !== w.platz) umzuege++; gezeigt += w.sicht > 0 ? 1 : 0; }
      war.clear(); for (const [auf, w] of m) war.set(auf, { ...w });
    }
    // Zwischen zwei Lagen liegt ein Sechstel Monat, das sind mindestens vier Sekunden. Da zieht im Schnitt höchstens eins von zehn um.
    expect(gezeigt / 480).toBeGreaterThan(12); expect(umzuege).toBeLessThan(gezeigt / 12 / 10); b.gibFrei();
  });
  it('Ein Klick auf Tafel, Figur oder Ort findet das Richtige, daneben nichts', () => {
    const k = kamera(1440, 810, 24), b = neu(), l = kriege[1][15]; zeige(b, l, 1, { ruhig: true }); b.schilder(c, k, auftrag(l, { ruhig: true }), [], 1); const t = innen(b).tafeln.tafeln; expect(t.length).toBeGreaterThan(8);
    for (const x of t) expect(b.treffer(x.x, x.y)).toEqual({ ort: x.ort, gruppe: x.gruppe });
    for (const o of l.orte) { const p = k.aufSchirm(o.ort[0], Math.max(0.03, relief.hoehe(...o.ort)) + 0.15, o.ort[1]); if (p.vorn && p.x > 0 && p.y > 0 && p.x < 1440 && p.y < 810) expect(b.treffer(p.x, p.y)).not.toBeNull(); }
    expect(b.treffer(1400, 60)).toBeNull(); b.gibFrei();
  });
  it('Danach kommt wieder Leben an die Waage: Wagen, Marktbuden und Leute, und die Schranke ist nur offen, wenn es Frieden gibt', () => {
    const war = spieleWeg(mitArmee(), 'krieg', 0), e = war.krieg!.ende!, nach = (monate: number, art: 'sieg' | 'waffenstillstand'): Kriegsbildlage => { const q = structuredClone(war); q.takt = (e.monat + monate) * ZEIT.schritte; Object.assign(q.krieg!.ende!.friede!, { art, sieger: art === 'sieg' ? 0 : -1 }); q.krieg!.ende!.gelesen = true; return kriegsbild(q)!; };
    expect(war.krieg!.feldzug!.frieden ?? e.friede).toBeTruthy(); expect(nach(0, 'sieg').alltag).toBeUndefined(); expect(nach(4, 'sieg').alltag).toMatchObject({ offen: true }); expect(nach(4, 'waffenstillstand').alltag).toMatchObject({ offen: false });
    const zaehle = (l: Kriegsbildlage): number => { const b = neu(); zeige(b, l, 1, { ruhig: true }); const n = b.schlote.length; expect((b as unknown as { leute: unknown[] }).leute.length > 0).toBe(!!l.alltag); b.gibFrei(); return n; };
    expect(zaehle(nach(0, 'sieg'))).toBe(0); expect(zaehle(nach(4, 'sieg'))).toBeGreaterThan(0);
  });
  it('Im Frieden zeigen nur die fünf Orte im Wald Fahne und Schild, im Streit auch die vier an der Linie', () => {
    const k = kamera(1440, 810, 30), p = spieleWeg(mitArmee(), 'uebergabe', 0, () => {}, q => q.krieg?.vorlauf?.stufe === 'mobil'), fahnen = (b: Kriegsbild): number => { const { r } = b as unknown as { r: Record<'wir' | 'die' | 'laster', { netz: InstancedMesh }> }; return r.wir.netz.count + r.die.netz.count; };
    const pruefe = (still: readonly string[]): void => {
      const l = kriegsbild(p)!, b = neu(); zeige(b, l, 1, { ruhig: true }); b.schilder(c, k, auftrag(l, { ruhig: true }), [], 1); const t = innen(b).tafeln.tafeln;
      expect(l.orte.filter(o => !o.leise).map(o => o.id).sort()).toEqual([...WALD, ...still].sort()); expect(fahnen(b)).toBe(5 + still.length);
      for (const o of l.orte) { expect(b.traegt(...o.ort), o.id).toBe(!o.leise); if (o.leise) { expect(t.some(x => x.ort === o.nr), o.id).toBe(false); const q = k.aufSchirm(o.ort[0], Math.max(0.03, relief.hoehe(...o.ort)) + 0.15, o.ort[1]); if (q.vorn) expect(b.treffer(q.x, q.y)?.ort).not.toBe(o.nr); } }
      for (const id of WALD) { const o = l.orte.find(x => x.id === id)!, q = k.aufSchirm(o.ort[0], Math.max(0.03, relief.hoehe(...o.ort)) + 0.15, o.ort[1]); expect(b.treffer(q.x, q.y)?.ort, id).toBe(o.nr); }
      b.gibFrei();
    }, WALD = ['burg', 'dreiwasser', 'fuchsgrund', 'sperre', 'zollhaus'];
    pruefe(['landau', 'regensburg', 'schwandorf', 'straubing']);
    for (let i = 0; i < 12 * ZEIT.schritte && !p.krieg?.ende; i++) { if (p.krieg?.vorlauf?.frage === 'ultimatum') fuehreAus(p, 0, { art: 'krieg', befehl: { art: 'ultimatum', wahl: 'ablehnen' } }); else if (p.krieg?.vorlauf?.frage) fuehreAus(p, 0, { art: 'krieg', befehl: { art: 'mobil', wahl: 'reserve' } }); p.staaten[0].geld = 500; schritt(p); }
    expect(p.krieg?.ende?.ohne).toBe('uebergabe'); expect(fuehreAus(p, 0, { art: 'krieg', befehl: { art: 'gelesen' } }).ok).toBe(true); pruefe([]);
  });
});

describe('Leute am Gleis', () => {
  const gleise = gleisnetz(karte).linien.map(g => g.punkte), [x, y] = alle[0].orte.find(o => o.id === 'regensburg')!.ort, boden = (a: number, b: number): number => relief.hoehe(a, b), halt = amGleis(gleise, { x, y }, karte, boden)!;
  it('Sie stehen nur im ersten Monat des Kriegs und in dem Monat da, in dem die Verwundeten heimkommen', () => {
    const da: number[] = []; let beginn = -1; const p = spieleWeg(mitArmee(), 'krieg', 14, q => { const m = Math.floor(q.takt / ZEIT.schritte); if (beginn < 0 && q.krieg?.feldzug) beginn = m; if (kriegsbild(q)?.amGleis && da.at(-1) !== m) da.push(m); }), heim = p.krieg!.ende!.monat + HEIMAT.verwundete;
    expect(p.krieg!.ende!.friede).not.toBeNull(); expect(da).toContain(heim); expect(da.filter(m => m !== heim && m !== beginn && m !== beginn + 1)).toEqual([]); expect(da.length).toBeGreaterThan(1);
  });
  it('Der Platz liegt auf festem Boden in der Nähe von Regensburg, und niemand steht im Weg des Zuges', () => {
    expect(Math.hypot(halt.x - x, halt.y - y)).toBeLessThan(7); expect(boden(halt.x, halt.y)).toBeGreaterThan(0.06); expect(amGleis([], { x, y }, karte, boden)).toBeNull();
    // Wo gebaut ist, weichen sie aus.
    const bebaut = [...karte.bebaut]; bebaut[Math.round(halt.y) * n + Math.round(halt.x)] = 1; const woanders = amGleis(gleise, { x, y }, { breite: n, bebaut }, boden)!; expect(Math.hypot(woanders.x - halt.x, woanders.y - halt.y)).toBeGreaterThan(0.5);
    const a = aufzuege({ gebaeude: [], staat: { zustimmung: 80, unruhe: false } } as never, karte, null, 1, () => false, null, halt), l = new Leben(relief, '#c0392b'), stehen = (uhr: number): Vector3[] => { l.zeichne([], [], 0, 0, a, uhr, 1, 1); const m = new Matrix4(); return l.gruppe.children.flatMap(o => o instanceof InstancedMesh ? Array.from({ length: o.count }, (_, i) => { o.getMatrixAt(i, m); return new Vector3().setFromMatrixPosition(m); }) : []); }, erst = stehen(1);
    expect(a.map(z => z.form)).toEqual(['gleis']); expect(erst.length).toBe(a[0].zahl * 3); expect(stehen(4.3)).toEqual(erst); expect(l.lichter()).toEqual([]);
    for (const q of erst) { const d = Math.min(...gleise.flat().map(g => Math.hypot(g.x - q.x, g.y - q.z))); expect(d).toBeGreaterThan(0.2); expect(d).toBeLessThan(0.55); }
  });
});
