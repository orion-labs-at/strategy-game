import { MeshBasicMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { STUFEN } from '../src/ansicht/grafikstufen';
import { Heer, type Heereslage } from '../src/ansicht/schlacht/heer';
import { hausmodell, hausschatten, type Stufe } from '../src/ansicht/schlacht/haeuser';
import { stuecke } from '../src/ansicht/schlacht/stadtaufbau';
import { Kamera } from '../src/ansicht/kamera';
import { ruecke, schildplatz, Schlachtschilder, teilung } from '../src/ansicht/schlacht/schlachtschilder';
import { begehbar, Grundriss, stadtteile, type Haustyp } from '../src/ansicht/schlacht/stadtbild';
import { Stadtnetz } from '../src/ansicht/schlacht/stadtnetz';
import { barrikade, beinchen, gefangener, haufen, kaempfer, lafette, rohr, stange, tuch, turm, wanne } from '../src/ansicht/schlacht/truppen';
import { gondel, riesenrad } from '../src/ansicht/schlacht/wahrzeichen';
import type { Wirkung } from '../src/ansicht/schlacht/wirkung';
import { befiehl, neueSchlacht, OBERGRENZEN, SCHLACHTBILD, SCHRITT, schritt, STADTBILDER, stadtansicht, stadtzustand, verbandsansichten, viertelstaende, VORRAT, type Seite } from '../src/schlachtsicht';

const k = neueSchlacht({ startwert: 1 }), stadt = stadtansicht(k), bild = STADTBILDER.wien, ids = stadt.viertel.map(v => v.name.toLowerCase()), g = new Grundriss(stadt, bild.krumm);
const teile = (natur: number): ReturnType<typeof stadtteile> => stadtteile(g, bild, ids, natur), dreiecke = (n: Stadtnetz): number => n.formen.reduce((s, f) => s + f.drawRange.count / 3, 0);

describe('Bild der Stadt im Gefecht', () => {
  it('Jedes Viertel der Regeln hat ein Aussehen', () => { expect(ids.filter(id => !bild.viertel[id])).toEqual([]); });

  it('Feld und Bild finden zueinander zurück, für jedes Feld', () => {
    let weit = 0;
    for (let y = 0; y < stadt.hoehe; y++) for (let x = 0; x < stadt.breite; x++) { const [u, v] = g.feld(...g.lege(x, y)); weit = Math.max(weit, Math.hypot(u - x, v - y)); expect(g.nummer(...g.feld(...g.lege(x, y)))).toBe(y * stadt.breite + x); }
    expect(weit).toBeLessThan(0.05);
  });

  it('Jedes Hausfeld ist bebaut, genau einmal, und nichts steht auf Straße, Gleis oder Wasser', () => {
    const t = teile(1), belegt = new Map<number, number>(); for (const h of [...t.haeuser, ...t.bauten]) for (const f of h.felder) { belegt.set(f, (belegt.get(f) ?? 0) + 1); expect(stadt.haeuser[h.haus].felder).toContain(f); }
    const soll = stadt.haeuser.flatMap(h => h.felder);
    expect(soll.filter(f => belegt.get(f) !== 1)).toEqual([]); expect(belegt.size).toBe(soll.length);
    for (const b of t.baeume) expect('~=').not.toContain(g.zeichen(Math.round(b.x), Math.round(b.y)));
    // Die Kräne stehen im Wasser. Am Ufer liefen die Leute mitten durch sie hindurch.
    for (const [art, x, y] of bild.schmuck) if (art === 'kran' || art === 'kahn') expect(g.zeichen(Math.round(x), Math.round(y)), `${art} ${x} ${y}`).toBe('~');
  });

  it('Gleicher Plan gibt gleiche Stadt', () => { expect(teile(1)).toEqual(teile(1)); });

  it('Figuren gehen durch Straßen und Trümmer, nicht durch heile Häuser', () => {
    const heil = begehbar(g, new Array<Stufe>(stadt.haeuser.length).fill(0), true), weg = begehbar(g, new Array<Stufe>(stadt.haeuser.length).fill(2), false);
    for (const h of stadt.haeuser) for (const f of h.felder) expect(heil[f]).toBe(0);
    for (const f of stadt.bruecke) { expect(heil[f]).toBe(1); expect(weg[f]).toBe(0); }
  });

  it('Jede Form hat Farbe, Richtung und keine kaputten Punkte', () => {
    const typen: Haustyp[] = ['erker', 'laden', 'schlicht', 'ecke', 'eckturm', 'hinter'], formen = typen.flatMap(t => ([0, 1, 2] as const).flatMap(s => [hausmodell(t, 1, s), hausschatten(t, 1, s)]));
    for (const m of [...formen, kaempfer(false), kaempfer(true), gefangener(), beinchen(), wanne(), turm(), lafette(), rohr(), stange(), tuch(0), tuch(1), tuch(2), barrikade(), haufen(), riesenrad(), gondel()]) {
      const f = m.geometrie(), p = f.attributes.position; expect(p.count).toBeGreaterThan(0); expect(p.count % 3).toBe(0);
      for (const n of ['position', 'normal', 'color'] as const) { expect(f.attributes[n].count).toBe(p.count); expect((f.attributes[n].array as Float32Array).every(Number.isFinite)).toBe(true); }
    }
  });

  it('Die Stadt bleibt unter der Grenze, heil und ganz in Trümmern', () => {
    for (const s of ['schoen', 'mittel', 'einfach'] as const) {
      const liste = stuecke(g, teile(STUFEN[s].natur), bild.gerade), alle = (stufe: Stufe): Stufe[] => stadt.haeuser.map(() => stufe), schatten = (n: Stadtnetz): number => STUFEN[s].schatten ? n.schatten.attributes.position.count / 3 : 0;
      const heil = new Stadtnetz(g, liste, alle(0)); expect(heil.formen.length).toBeLessThanOrEqual(6); expect(dreiecke(heil) + schatten(heil)).toBeLessThan(OBERGRENZEN[s].dreiecke / 2);
      // In einem Gefecht fallen vierzig bis fünfzig Häuser. Hier fällt jedes dritte.
      for (let nr = 0; nr < stadt.haeuser.length; nr += 3) heil.setze(nr, 2);
      expect(dreiecke(heil) + schatten(heil)).toBeLessThan(OBERGRENZEN[s].dreiecke * 0.75);
      for (const f of heil.formen) { const p = f.attributes.position; expect(f.drawRange.count).toBeLessThanOrEqual(p.count); expect((p.array as Float32Array).every(Number.isFinite)).toBe(true); }
    }
  });

  it('Ein Haus, das fällt, lässt alle anderen stehen', () => {
    const liste = stuecke(g, teile(1), bild.gerade), a = new Stadtnetz(g, liste, []), b = new Stadtnetz(g, liste, []), flaeche = (n: Stadtnetz): number => n.formen.reduce((s, f) => { const p = f.attributes.position.array, ende = f.drawRange.count * 3; for (let i = 0; i < ende; i += 9) { const u = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]], v = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]]; s += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); } return s; }, 0);
    const vorher = flaeche(a); for (const nr of [3, 40, 41, 90]) { a.setze(nr, 1); a.setze(nr, 2); a.setze(nr, 0); } expect(flaeche(a)).toBeCloseTo(vorher, 1);
    for (let nr = 0; nr < 60; nr++) b.setze(nr, 2); const c = new Stadtnetz(g, liste, stadt.haeuser.map((_, nr): Stufe => nr < 60 ? 2 : 0)); expect(flaeche(b)).toBeCloseTo(flaeche(c), 0);
  });

  it('Die Vorräte reichen für das größte Gefecht', () => {
    for (const wir of [0, 1] as Seite[]) {
      const s = neueSchlacht({ startwert: 8 }); befiehl(s, 0, { art: 'los' }); let meiste = 0;
      while (s.phase === 'gefecht') { schritt(s); if (s.takt % 8 === 0) meiste = Math.max(meiste, verbandsansichten(s, wir).length); }
      expect(meiste).toBeLessThanOrEqual(SCHLACHTBILD.verbaende); expect(stadtzustand(s, wir).schutt.length).toBeLessThanOrEqual(VORRAT.schutt); expect(stadtzustand(s, wir).barrikaden.length).toBeLessThanOrEqual(stadt.stellen.length);
    }
  });
});

describe('Figuren im Bild', () => {
  const wirkung = new Proxy({}, { get: () => () => undefined }) as unknown as Wirkung;
  const lage = (mehr: Partial<Heereslage>): Heereslage => ({ rest: 1, sekunden: 0, vergangen: 0, ruhig: false, frei: begehbar(g, stadt.haeuser.map(() => 0), true), auswahl: [], zeiger: -1, ...mehr });
  interface Innen { staende: Map<number, { fahne: [number, number]; leute: { x: number; y: number }[] }> }
  const mitte = (h: Heer, nr: number): number[] => { const { leute } = (h as unknown as Innen).staende.get(nr)!; return [leute.reduce((s, f) => s + f.x, 0) / leute.length, leute.reduce((s, f) => s + f.y, 0) / leute.length]; };

  it('Wer vor dem Gefecht zwei Felder weiter gestellt wird, steht sofort dort', () => {
    const heer = new Heer(g, new MeshBasicMaterial(), false, wirkung), p = neueSchlacht({ startwert: 1 }), v = p.verbaende[0], [a, b] = stadt.orte.nordufer;
    const zeige = (x: number, y: number): number[] => { v.x = x; v.y = y; v.vor = [x, y]; heer.zeichne(verbandsansichten(p, 0), [], lage({ stellt: true })); return mitte(heer, v.nr); };
    const vorher = zeige(a, b), nachher = zeige(a + 2, b);
    expect(nachher[0] - vorher[0]).toBeGreaterThan(1.2); expect(Math.hypot(nachher[0] - a - 2, nachher[1] - b)).toBeLessThan(1.2);
  });
  it('Die Fahne springt nicht um Hausecken', () => {
    const heer = new Heer(g, new MeshBasicMaterial(), false, wirkung), p = neueSchlacht({ startwert: 1 }), alt = new Map<number, [number, number]>(); for (const s of [0, 1] as const) befiehl(p, s, { art: 'general', an: true }); befiehl(p, 0, { art: 'los' });
    let weiteste = 0;
    for (let i = 0; i < 6000; i++) {
      if (i % 5 === 0) schritt(p);
      heer.zeichne(verbandsansichten(p, 0), [], lage({ rest: i % 5 / 5, sekunden: i / 20, vergangen: 1 / 20 }));
      for (const [nr, { fahne: [x, y], leute }] of (heer as unknown as Innen).staende) { const [a, b] = alt.get(nr) ?? [x, y]; if (leute.length && p.verbaende[nr].seite === 0) weiteste = Math.max(weiteste, Math.hypot(x - a, y - b)); alt.set(nr, [x, y]); }
    }
    expect(weiteste).toBeLessThan(0.3);
  });
});

describe('Schilder der Verbände im Bild', () => {
  const W = 90, H = 35, q = { x: 600, y: 400 }, feld = (o: { x: number; y: number }) => ({ x: q.x + o.x, y: q.y - H / 2 - 6 + o.y, w: W, h: H }), deckt = (a: { x: number; y: number; w: number; h: number }, b: typeof a): boolean => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
  it('Wer Platz hat, trägt sein Schild gleich über sich', () => { expect(schildplatz(q, W, H, 1440, [], [])).toEqual({ x: 0, y: 0 }); });

  it('Kein Schild liegt auf der Bedienung, auf Figuren oder auf einem anderen Schild', () => {
    const leiste = { x: 600, y: 330, w: 260, h: 90 }, leute = [{ x: 600, y: 400, w: 84, h: 54 }, { x: 660, y: 420, w: 84, h: 54 }], belegt = [leiste];
    for (let i = 0; i < 6; i++) { const k = feld(schildplatz(q, W, H, 1440, belegt, leute)); expect([...belegt, ...leute].filter(b => deckt(k, b))).toEqual([]); belegt.push(k); }
  });

  it('Es zittert nicht: Ein ausgewichenes Schild bleibt, bis etwas viel Besseres frei ist', () => {
    const im = [{ x: 600, y: 376, w: 100, h: 40 }], weg = schildplatz(q, W, H, 1440, im, []);
    expect(schildplatz(q, W, H, 1440, im, [], weg)).toBe(weg);
    expect(schildplatz(q, W, H, 1440, [], [], weg, false)).toBe(weg);
    expect(schildplatz(q, W, H, 1440, [], [], weg, true)).toEqual({ x: 0, y: 0 });
  });

  it('Steht ein Verband hinter der Liste links, kommt sein Schild daneben hervor', () => {
    const liste = [{ x: 137, y: 214, w: 250, h: 236 }, { x: 137, y: 310, w: 250, h: 50 }, { x: 720, y: 32, w: 1440, h: 64 }];
    for (const v of [{ x: 120, y: 200 }, { x: 60, y: 365 }, { x: 30, y: 280 }]) { const o = schildplatz(v, W, H, 1440, liste, [{ x: v.x, y: v.y, w: 84, h: 54 }]), k = { x: v.x + o.x, y: v.y + o.y - H / 2 - 6, w: W, h: H }; expect(liste.filter(b => deckt(k, b))).toEqual([]); expect(k.x - W / 2).toBeGreaterThan(0); }
  });

  it('Am Rand bleibt es ganz im Bild', () => { const o = schildplatz({ x: 20, y: 400 }, W, H, 1440, [], []); expect(20 + o.x - W / 2).toBeGreaterThan(0); });

  it('Stehen alle auf einem Fleck, rücken die Schilder auseinander, und keines rutscht unter die Kopfleiste', () => {
    for (const y of [90, 400]) {
      const liste = Array.from({ length: 10 }, (_, i) => ({ k: { x: 600 + i * 3, y: y + i % 3, w: W, h: H }, rang: i % 3 })); ruecke(liste, 68);
      for (const [i, a] of liste.entries()) { expect(a.k.y - H / 2).toBeGreaterThanOrEqual(68); for (const b of liste.slice(0, i)) expect(teilung(a.k, b.k)).toBeLessThanOrEqual(0.25); }
    }
  });

  it('Ganze Gefechte bei 1280 mal 720: Nie decken sich zwei Schilder zu mehr als einem Viertel, und keines macht einen Satz', () => {
    vi.stubGlobal('Path2D', class {});
    const stift = new Proxy({} as Record<string, unknown>, { get: (_, n) => n === 'measureText' ? (t: string) => ({ width: t.length * 7.2 }) : () => undefined, set: () => true }), leinwand = { getContext: () => stift } as unknown as HTMLCanvasElement, sekunden = 1 / 15;
    let deckt = 0, satz = 0, umzuege = 0, minuten = 0;
    for (const [startwert, wir, weit, tempo] of [[7919, 0, SCHLACHTBILD.start, 1], [15838, 1, SCHLACHTBILD.dabei, 2], [23757, 0, 48, 2]] as const) {
      const k = neueSchlacht({ startwert }), kamera = new Kamera(g.B, { tief: g.T, min: SCHLACHTBILD.nah, max: SCHLACHTBILD.fern }); kamera.groesse(1280, 720); kamera.richteAus(true); if (!wir) kamera.drehung += Math.PI; kamera.dreheUm(wir ? 0 : Math.PI); kamera.fahreZu(...g.lege(23, 21), weit, true); kamera.aktualisiere(1, true);
      const schilder = new Schlachtschilder(leinwand, kamera, g, 1), innen = schilder as unknown as { treffer: { nr: number; x: number; y: number; w: number; h: number }[]; versatz: Map<number, { soll: object; ist: { x: number; y: number }; q: { x: number; y: number } }> }; schilder.groesse(1280, 720, 1); befiehl(k, 0, { art: 'los' });
      let vor = new Map<number, { soll: object; ist: { x: number; y: number }; q: { x: number; y: number } }>();
      for (let t = 0; k.phase === 'gefecht'; t++) {
        schritt(k); const alle = verbandsansichten(k, wir), n = Math.max(1, Math.round(SCHRITT / tempo / sekunden)), auswahl = Math.floor(t * SCHRITT / 20) % 3 === 1 ? alle.filter(v => v.deiner).slice(0, 2).map(v => v.nr) : [];
        for (let b = 1; b <= n; b++) {
          schilder.zeichne({ verbaende: alle.map(v => ({ ...v, lage: [v.vorher[0] + (v.lage[0] - v.vorher[0]) * b / n, v.vorher[1] + (v.lage[1] - v.vorher[1]) * b / n] })), viertel: viertelstaende(k, wir).map(v => ({ ...v, mitte: stadt.viertel[v.nr].mitte })), auswahl, zeiger: -1, pfeil: null, vorhaben: [], rahmen: null, zieht: null, reichweite: null, schilde: [], stellen: [], grenze: null, eile: 1 - Math.exp(-sekunden * 9), vergangen: sekunden });
          const da = innen.treffer.map(t => ({ x: t.x + t.w / 2, y: t.y + t.h / 2, w: t.w, h: t.h })); da.forEach((a, i) => { for (const e of da.slice(0, i)) deckt = Math.max(deckt, teilung(a, e)); });
          minuten += da.length * sekunden / 60;
          for (const [nr, v] of innen.versatz) { const alt = vor.get(nr); if (!alt || Math.hypot(alt.q.x - v.q.x, alt.q.y - v.q.y) > 60) continue; if (alt.soll !== v.soll) umzuege++; satz = Math.max(satz, Math.hypot(alt.ist.x - v.ist.x, alt.ist.y - v.ist.y)); }
          vor = new Map(innen.versatz);
        }
      }
    }
    vi.unstubAllGlobals();
    expect(deckt).toBeLessThanOrEqual(0.25);
    // Bei 15 Bildern je Sekunde sind 60 Bildpunkte das Tempo beim Umziehen. Dazu kommt, was ein anderes Schild gerade schiebt.
    expect(satz).toBeLessThan(130); expect(umzuege / minuten).toBeLessThan(9);
  }, 60_000);
});
