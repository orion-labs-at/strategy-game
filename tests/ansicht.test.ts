import { readdirSync, readFileSync } from 'node:fs';
import { Mesh, Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { kernart } from '../src/ansicht/bauten';
import { istTreffbar } from '../src/ansicht/blick';
import { ton } from '../src/ansicht/farben';
import { lastwagen, lokomotive } from '../src/ansicht/fahrzeuge';
import { bauwerk, geruest, varianten, warenmodell, type Bauart } from '../src/ansicht/gebaeudemodelle';
import { AUSLAND, gebieteVon, innere, MEER, schriftplaetze } from '../src/ansicht/grenzen';
import { ENTFERNUNG, Kamera } from '../src/ansicht/kamera';
import { Fundstuecke, type Kuriosbild, type Kuriosblick } from '../src/ansicht/kurioses';
import { aufGleis, dampferberg, drehort, elefant, fassbock, gleisring, holzfass, ortsschild, RUNDE, spielzeuglok, spielzeugwagen, tuer } from '../src/ansicht/kuriosmodelle';
import { Tageslauf, tagesstand } from '../src/ansicht/licht';
import { BRUECKENHOEHE, Relief } from '../src/ansicht/relief';
import { buendle, freierPlatz, ortsplatz, type Kasten } from '../src/ansicht/schilder';
import { laune, launenfarbe } from '../src/ansicht/stimmungsbild';
import { gleisnetz, schiffsweg, SCHRITT, strassen, verkehrsmenge } from '../src/ansicht/strecken';
import { GELAENDE, neuesSpiel, WARENLISTE, type GebaeudeTyp, type Kuriosum } from '../src/schnittstelle';

const kamera = (): Kamera => {
  const k = new Kamera(60);
  k.groesse(1200, 800);
  k.springeZu(30, 30, true);
  return k;
};
const laufe = (k: Kamera): void => { for (let i = 0; i < 200; i++) k.aktualisiere(1 / 60, false); };

const STADTNAMEN = neuesSpiel(7).karte().staedte.map(s => s.name);

describe('Kamera', () => {
  it('fährt nah dran bis an den Kartenrand, von weit weg aber nicht ins Leere', () => {
    const k = new Kamera(60), rechts = (entfernung: number): number => { k.richteAus(true); k.fahreZu(30, 30, entfernung, true); k.schiebe(1e6, 0); laufe(k); return k.x; };
    k.groesse(1440, 900);
    expect(rechts(ENTFERNUNG.min)).toBeCloseTo(59);
    expect(rechts(ENTFERNUNG.max)).toBeLessThan(50);
    // Wer am Rand steht und herauszoomt, landet wieder über dem Land, ohne Sprung danach.
    rechts(ENTFERNUNG.min); k.zoome(0.01); laufe(k);
    const { x } = k; k.schiebe(0, 0);
    expect(x).toBeLessThan(50); expect(k.x).toBeCloseTo(x, 3);
    k.springeZu(59, 59); laufe(k);
    expect(k.x).toBeLessThan(50); expect(k.wohin.x).toBeCloseTo(k.x, 3);
  });
  it('rechnet Felder in Bildpunkte und wieder zurück', () => {
    const k = kamera();
    for (const [x, y] of [[30, 30], [25.5, 33], [34, 27.25]]) {
      const s = k.aufSchirm(x, 0.3, y), f = k.feldUnter(s.x, s.y);
      expect(s.vorn).toBe(true);
      expect(f.x).toBeCloseTo(x);
      expect(f.y).toBeCloseTo(y);
    }
  });

  it('hält beim Zoomen und Ziehen den Punkt unter der Maus fest', () => {
    const k = kamera(), vorher = k.feldUnter(300, 600);
    k.zoome(1.6, 300, 600);
    laufe(k);
    expect(k.entfernung).toBeLessThan(ENTFERNUNG.start * 0.7);
    const nachher = k.feldUnter(300, 600);
    expect(nachher.x).toBeCloseTo(vorher.x, 1);
    expect(nachher.y).toBeCloseTo(vorher.y, 1);
    k.ziehe({ x: 300, y: 600 }, { x: 420, y: 520 });
    expect(k.feldUnter(420, 520).x).toBeCloseTo(nachher.x);
    expect(k.feldUnter(420, 520).y).toBeCloseTo(nachher.y);
  });

  it('begrenzt Entfernung und Kartenrand und dreht in Achteln', () => {
    const k = kamera();
    k.zoome(1000);
    laufe(k);
    expect(k.entfernung).toBeCloseTo(ENTFERNUNG.min, 1);
    k.springeZu(-500, 900, true);
    expect([k.x, k.y]).toEqual([0, 59]);
    k.kreise(3);
    k.drehe(1);
    laufe(k);
    expect(Math.sin(k.drehung * 4)).toBeCloseTo(0, 1);
  });

  it('zeigt zu Beginn Bonn, Köln und Essen und passt weit weg das ganze Land ins Bild', () => {
    const spiel = neuesSpiel(7), { staedte } = spiel.karte(), k = new Kamera(60), mitte = { x: 28.5, y: 31 };
    k.groesse(1440, 900);
    k.beginne(staedte.find(s => s.sitz)!, true);
    for (const name of ['Bonn', 'Köln', 'Essen']) {
      const s = staedte.find(s => s.name === name)!, p = k.aufSchirm(s.x, 0.2, s.y);
      expect(p.vorn && p.x > 150 && p.x < 1290 && p.y > 110 && p.y < 740, name).toBe(true);
    }
    k.springeZu(mitte.x, mitte.y, true);
    k.zoome(0.001);
    laufe(k);
    for (const s of staedte) { const p = k.aufSchirm(s.x, 0.2, s.y); expect(p.x > 60 && p.x < 1380 && p.y > 60 && p.y < 840, s.name).toBe(true); }
    // Ganz weit weg liegt das Land gerade: Hamburg genau so weit rechts wie auf der Karte.
    expect(Math.sin(k.winkel)).toBeCloseTo(0, 1);
  });
});

describe('Empfohlener Bauplatz', () => {
  const spiel = neuesSpiel(7), karte = spiel.karte(), relief = new Relief(karte), n = karte.breite;
  const bei = (feld: number, entfernung: number): Kamera => { const k = new Kamera(n); k.groesse(1280, 720); return k.dort(feld % n, Math.floor(feld / n), entfernung); };

  it('zählt nur als treffbar, wenn ein Klick auf die Feldmitte auch dieses Feld meint', () => {
    const plaetze = [...new Set((['wohnhaus', 'bauernhof', 'zeche', 'holzfaeller'] as const).flatMap(t => spiel.bauplaetze(t)))];
    const frei = plaetze.filter(f => istTreffbar(relief, bei(f, 27), f));
    // Das meiste Land liegt offen da, aber hinter Bergen gibt es Felder, die kein Klick erreicht.
    expect(frei.length / plaetze.length).toBeGreaterThan(0.8);
    expect(frei.length).toBeLessThan(plaetze.length);
  });

  it('die vorausgeschaute Kamera steht genau dort, wo die Fahrt endet', () => {
    const k = kamera(), ziel = k.dort(12, 40, 27);
    expect([k.x, k.y]).toEqual([30, 30]);
    k.fahreZu(12, 40, 27);
    expect([k.wohin.x, k.wohin.y, k.wohin.entfernung]).toEqual([ziel.x, ziel.y, ziel.entfernung]);
    laufe(k);
    expect([k.x, k.y, k.entfernung].map(v => Math.round(v * 10))).toEqual([ziel.x, ziel.y, ziel.entfernung].map(v => Math.round(v * 10)));
  });
});

describe('Relief', () => {
  it('legt Wasser unter und Land über den Wasserspiegel, Berge ragen heraus', () => {
    for (const s of [1, 7, 42]) {
      const karte = neuesSpiel(s).karte(), r = new Relief(karte), n = karte.breite;
      let land = 0, berg = 0, berge = 0, felder = 0;
      karte.gelaende.forEach((g, f) => {
        const h = r.hoehe(f % n, Math.floor(f / n));
        if (g === GELAENDE.wasser || g === GELAENDE.fluss) expect(h).toBeLessThan(-0.1);
        else expect(h).toBeGreaterThan(0.03);
        if (g === GELAENDE.gebirge) { berg += h; berge++; } else if (g === GELAENDE.gras) { land += h; felder++; }
      });
      expect(berg / berge).toBeGreaterThan((land / felder) * 2);
    }
  });

  it('hebt Träger auf der Brücke über den Fluss', () => {
    const karte = neuesSpiel(7).karte(), n = karte.breite, f = karte.gelaende.indexOf(GELAENDE.fluss), weg = [...karte.weg];
    weg[f] = 1;
    const r = new Relief({ ...karte, weg });
    expect(r.hoehe(f % n, Math.floor(f / n))).toBeLessThan(0);
    expect(r.gehhoehe(f % n, Math.floor(f / n))).toBeCloseTo(BRUECKENHOEHE);
  });
});

describe('Modelle', () => {
  it('gibt es für jedes Gebäude in jeder Stufe und Variante, und Häuser bleiben auf ihrem Feld', () => {
    const typen = new Set<GebaeudeTyp>(['sitz', 'stadtkern', 'ruine', ...neuesSpiel(1).bauangebot().map(b => b.typ), ...neuesSpiel(1, undefined, 'europa').bauangebot().map(b => b.typ)]);
    expect(typen.size).toBeGreaterThan(18);
    for (const typ of typen) for (const stufe of typ === 'wohnhaus' ? [1, 2, 3] : [1]) for (let variante = 0; variante < varianten(typ); variante++) {
      const name = `${typ} ${stufe} ${variante}`, { modell } = bauwerk(typ, '#2f6f9f', { stufe, variante }), g = modell.geometrie(), licht = g.getAttribute('licht');
      g.computeBoundingBox();
      const { min, max } = g.boundingBox!;
      expect(max.y, name).toBeGreaterThan(0.3);
      for (const w of [-min.x, -min.z, max.x, max.z]) expect(w, name).toBeLessThan(0.53);
      expect(g.getAttribute('position').array.every(Number.isFinite), name).toBe(true);
      expect(g.getAttribute('position').count / 3, name).toBeLessThan(2100);
      expect(licht.count, name).toBe(g.getAttribute('position').count);
      expect(geruest(modell.hoehe).hoehe).toBeGreaterThan(0.3);
    }
    expect([varianten('wohnhaus'), varianten('ruine'), varianten('stadtkern')]).toEqual([3, 3, 5]);
    for (const m of [lastwagen(), lokomotive()]) expect(m.geometrie().getAttribute('position').count).toBeGreaterThan(60);
    for (const w of WARENLISTE) expect(warenmodell(w).geometrie().getAttribute('position').count, w).toBeGreaterThan(10);
  });

  const masse = (typ: GebaeudeTyp, art: Bauart) => { const { modell, teile } = bauwerk(typ, '#2f6f9f', art), g = modell.geometrie(true); g.computeBoundingBox(); return { modell, teile, g, ...g.boundingBox! }; };
  const reifen = (g: BufferGeometry): number[] => [...g.getAttribute('reife').array];

  it('zeigen jede Stadt offen, alt und neu, dazu die Baustelle. Um den Markt bleibt Platz für die kleine Eisenbahn', () => {
    for (const stadt of STADTNAMEN) for (const stil of ['offen', 'alt', 'neu'] as const) for (const waechst of stil === 'offen' ? [false] : [false, true]) {
      const art = kernart(stadt, stil, waechst), name = `${stadt} ${stil} ${waechst}`, sitz = stadt === 'Bonn', { g, min, max, teile } = masse(sitz ? 'sitz' : 'stadtkern', art), ort = g.getAttribute('position');
      expect(max.y, name).toBeGreaterThan(0.7);
      expect(ort.array.every(Number.isFinite), name).toBe(true);
      expect(ort.count / 3, name).toBeLessThan(2700);
      for (const w of [-min.x, -min.z, max.x, max.z]) expect(w, name).toBeLessThan(0.51);
      // Die Bodenplatte darf bis an den Rand, Dächer auch. Dazwischen, auf Höhe der kleinen Lok, bleibt das Gleis frei.
      if (!sitz) for (let i = 0; i < ort.count; i++) if (ort.getY(i) > 0.05 && ort.getY(i) < 0.24) expect(Math.max(Math.abs(ort.getX(i)), Math.abs(ort.getZ(i))), name).toBeLessThan(0.482);
      expect(teile.filter(t => t.art === 'kran'), name).toHaveLength(waechst ? 1 : 0);
      // Auf der Baustelle erscheint Punkt für Punkt nach und nach, und am Ende steht alles.
      const reif = reifen(g), da = (bau: number) => reif.filter(r => r <= bau).length;
      expect(Math.max(...reif), name).toBeLessThanOrEqual(waechst ? 1 : 1.0001);
      if (waechst) { expect(da(0.05), name).toBeLessThan(da(0.5)); expect(da(0.5), name).toBeLessThan(da(1)); expect(da(1), name).toBe(reif.length); }
    }
    // Vor der Antwort und im alten Stil steht das Rathaus, im neuen nicht mehr. Die Kirche bleibt immer.
    expect(new Set(STADTNAMEN.map(s => kernart(s, 'alt').variante)).size).toBe(5);
    expect(STADTNAMEN.filter(s => kernart(s, 'neu').hoch)).toEqual(['Hamburg', 'Essen', 'Frankfurt']);
    expect(STADTNAMEN.some(s => kernart(s, 'alt').hoch)).toBe(false);
  });

  it('zeigen Wohnhäuser je Stil: Ziegeldächer in der alten, Flachdächer in der neuen Stadt', () => {
    for (const stil of ['alt', 'neu'] as const) {
      expect(varianten('wohnhaus', stil)).toBe(2);
      for (const stufe of [1, 2, 3]) for (let variante = 0; variante < 2; variante++) {
        const name = `${stil} ${stufe} ${variante}`, { g, min, max } = masse('wohnhaus', { stufe, variante, stil }), ort = g.getAttribute('position'), farbe = g.getAttribute('color');
        expect(max.y, name).toBeGreaterThan(0.3);
        for (const w of [-min.x, -min.z, max.x, max.z]) expect(w, name).toBeLessThan(0.5);
        expect(ort.count / 3, name).toBeLessThan(1000);
        // Von oben gesehen: Wie viel der Dachfläche ist ziegelrot?
        let rot = 0, alle = 0;
        for (let i = 0; i < ort.count; i += 3) {
          const [u, v, w] = [0, 1, 2].map(j => new Vector3().fromBufferAttribute(ort, i + j)), von = (w.x - u.x) * (v.z - u.z) - (w.z - u.z) * (v.x - u.x);
          if (von > 1e-6 && Math.min(u.y, v.y, w.y) > 0.2) { alle += von; if (farbe.getX(i) > 2.5 * Math.max(farbe.getY(i), farbe.getZ(i))) rot += von; }
        }
        if (stil === 'alt') expect(rot / alle, name).toBeGreaterThan(0.6); else expect(rot / alle, name).toBeLessThan(0.25);
      }
    }
    expect(varianten('wohnhaus', 'offen')).toBe(3);
  });

  it('kann Farbabstufungen verketten', () => {
    expect(ton(ton('#808080', 0.5), -0.5)).toBe('rgb(95,95,95)');
  });
});

describe('Bezirke', () => {
  const spiel = neuesSpiel(7), karte = spiel.karte(), { nr } = spiel.lage().staat;

  it('haben geschlossene Umrisse, die zusammen genau das eigene Land bedecken', () => {
    const g = gebieteVon(karte, nr), flaeche = (r: { x: number; y: number }[]) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + (p.x * q.y - q.x * p.y) / 2; }, 0);
    for (let b = 0; b < 6; b++) {
      const ringe = g.umrisse.get(b)!, felder = karte.bezirk.filter((x, f) => x === b && karte.besitz[f] === nr).length;
      for (const r of ringe) expect(Math.hypot(r[0].x - r[r.length - 1].x, r[0].y - r[r.length - 1].y)).toBeLessThan(0.8);
      expect(Math.abs(ringe.reduce((s, r) => s + flaeche(r), 0)) / felder).toBeCloseTo(1, 1);
    }
    expect(g.umrisse.has(AUSLAND) && g.umrisse.has(MEER)).toBe(true);
    expect(innere(g).length).toBeGreaterThan(4);
  });

  it('bekommen Schriftplätze, die im Bezirk selbst liegen', () => {
    const plaetze = schriftplaetze(karte);
    expect(plaetze).toHaveLength(6);
    plaetze.forEach((l, b) => { expect(l.length).toBeGreaterThan(10); for (const p of l) expect(karte.bezirk[p.y * karte.breite + p.x]).toBe(b); });
  });

  it('zeigen ihre Stimmung mit Farbe und Muster', () => {
    expect([10, 41, 45, 49, 50, 90].map(laune)).toEqual([0, 0, 1, 1, 2, 2]);
    expect(new Set([20, 46, 70].map(launenfarbe)).size).toBe(3);
  });
});

describe('Schilder', () => {
  it('überdecken sich nicht, auch wenn alle an dieselbe Stelle wollen', () => {
    const belegt: Kasten[] = [];
    for (let i = 0; i < 9; i++) belegt.push(freierPlatz(80, 20, [{ x: 400, y: 300 }, { x: 400, y: 330 }], belegt).kasten);
    belegt.forEach((a, i) => belegt.slice(i + 1).forEach(b => expect(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2).toBe(true)));
    // Der Platz vom vorigen Bild hat Vorrang, damit Schilder nicht springen.
    expect(freierPlatz(80, 20, [{ x: 0, y: 0 }, { x: 0, y: 50 }], [], 1).kasten.y).toBe(50);
  });

  it('weichen Fenstern aus und fehlen ganz, bevor sie halb darunter stecken', () => {
    const orte = [{ x: 400, y: 300 }, { x: 400, y: 250 }], unter = (oben: number): Kasten => ({ x: 400, y: oben + 200, w: 900, h: 400 });
    expect(ortsplatz(80, 20, orte, [], [unter(320)])).toEqual({ kasten: { ...orte[0], w: 80, h: 20 }, wahl: 0 });
    expect(ortsplatz(80, 20, orte, [], [unter(305)])!.wahl).toBe(1); expect(ortsplatz(80, 20, orte, [], [], 1)!.wahl).toBe(1);
    // Ein Eckchen darf fehlen, mehr als ein Viertel nicht.
    expect(ortsplatz(80, 20, orte.slice(0, 1), [], [unter(306)])!.kasten.y).toBe(300); expect(ortsplatz(80, 20, orte.slice(0, 1), [], [unter(304)])).toBeNull();
  });

  it('fassen gleiche Hinweise in der Nähe zusammen und halten verschiedene auseinander', () => {
    const h = buendle([{ x: 0, y: 0, ware: 'mehl' }, { x: 12, y: 0, ware: 'mehl' }, { x: 4, y: 2, ware: 'kohle' }, { x: 300, y: 0, ware: 'mehl' }], 40, 24);
    expect(h.map(x => x.zahl)).toEqual([2, 1, 1]);
    expect(Math.abs(h[0].x - h.find(x => x.ware === 'kohle')!.x)).toBeGreaterThan(20);
  });
});

describe('Tag und Nacht', () => {
  it('hat einen langen Tag, eine kürzere Nacht und keine Sprünge', () => {
    const t = Array.from({ length: 900 }, (_, i) => tagesstand(i / 900));
    expect(t.filter(x => x.nacht < 0.05).length / 900).toBeGreaterThan(0.5);
    expect(t.filter(x => x.nacht > 0.95).length / 900).toBeGreaterThan(0.1);
    t.forEach((x, i) => { expect(Math.abs(x.nacht - t[(i + 1) % 900].nacht)).toBeLessThan(0.04); expect(x.glut).toBeGreaterThanOrEqual(0); });
  });

  it('bleibt abgeschaltet beim hellen Tag und wird in der Pause ruhig wieder hell', () => {
    const l = new Tageslauf();
    for (let i = 0; i < 900; i++) expect(l.weiter(0.1, true, false).nacht).toBeLessThan(0.05);
    l.stelle(0.85);
    const vorher = l.weiter(0, true, true).nacht;
    expect(vorher).toBeGreaterThan(0.5);
    expect(l.weiter(0.05, false, true).nacht).toBeGreaterThan(vorher - 0.2);
    for (let i = 0; i < 50; i++) l.weiter(0.1, false, true);
    expect(l.weiter(0.1, false, true).nacht).toBeLessThan(0.05);
  });
});

describe('Verkehr', () => {
  const spiel = neuesSpiel(7), karte = spiel.karte(), n = karte.breite;

  it('fährt auf Landstraßen, Gleisen und dem Rhein', () => {
    const wege = strassen(karte), auf = new Set([...karte.strasse, ...karte.staedte.map(s => s.feld)]), netz = gleisnetz(karte), rhein = schiffsweg(karte)!;
    expect(wege.length).toBeGreaterThan(6);
    for (const w of wege) for (const f of w.felder) expect(auf.has(f)).toBe(true);
    expect(netz.linien).toHaveLength(3);
    // Bei diesem Startwert teilen sich zwei Städte den Bahnhof.
    expect(gleisnetz(neuesSpiel(23 * 7919).karte()).linien).toHaveLength(3);
    for (const l of netz.linien) l.punkte.forEach((p, i) => { if (i) expect(Math.hypot(p.x - l.punkte[i - 1].x, p.y - l.punkte[i - 1].y)).toBeLessThan(SCHRITT * 1.05); });
    for (const f of rhein.felder) expect(karte.gelaende[f]).toBe(GELAENDE.fluss);
    // Wo niemand baut, bleiben die Gleise liegen.
    expect(gleisnetz(karte, netz).linien.map(l => l.felder)).toEqual(netz.linien.map(l => l.felder));
  });

  it('Gleise machen einem Easter Egg Platz und bleiben danach liegen', () => {
    const netz = gleisnetz(karte), l = netz.linien[0].felder, feld = l.slice(20, -20).find(f => !karte.bebaut[f] && !karte.strasse.includes(f) && karte.gelaende[f] === GELAENDE.gras)!, neu = gleisnetz(karte, netz, [feld]);
    expect(neu.linien).toHaveLength(3);
    for (const x of neu.linien) expect(x.felder).not.toContain(feld);
    expect(gleisnetz(karte, neu).linien.map(x => x.felder)).toEqual(neu.linien.map(x => x.felder));
  });

  it('wächst mit Arbeit und Warenbewegung und bleibt begrenzt', () => {
    const { staat } = spiel.lage(), wenig = verkehrsmenge({ ...staat, stellen: 0 }), mehr = verkehrsmenge({ ...staat, stellen: 600, besetzung: 1 }), voll = verkehrsmenge({ ...staat, stellen: 1e6, besetzung: 1 });
    expect(mehr.laster).toBeGreaterThan(wenig.laster);
    expect(mehr.zuege).toBeGreaterThan(wenig.zuege);
    expect(voll.laster + voll.zuege + voll.kaehne).toBeLessThan(80);
  });

  it('gibt es nur in Westdeutschland', () => {
    const alt = neuesSpiel(7, undefined, 'europa').karte();
    expect([strassen(alt).length, gleisnetz(alt).linien.length, schiffsweg(alt)]).toEqual([0, 0, null]);
    expect(n).toBe(60);
  });
});

describe('Easter Eggs auf der Karte', () => {
  const karte = neuesSpiel(7).karte(), relief = new Relief(karte), n = karte.breite, k = kamera();
  const ei = (name: Kuriosum, feld: number, mehr: Partial<Kuriosbild> = {}): Kuriosbild => ({ name, feld, haus: 0, klicks: 0, fertig: false, ...mehr });
  const blick = (mehr: Partial<Kuriosblick> = {}): Kuriosblick => ({ kamera: k, uhr: 2, sekunden: 0.05, ruhig: false, frei: -1, weicht: () => false, ...mehr });
  const mitte = 30 * n + 30, neu = (): Fundstuecke => new Fundstuecke(relief, n, { uNacht: { value: 0 }, uGross: { value: 1 } });
  const netze = (f: Fundstuecke): Mesh[] => { const r: Mesh[] = []; f.gruppe.traverse(o => { if (o instanceof Mesh) r.push(o); }); return r; };

  it('jedes Modell bleibt klein und auf seinem Feld', () => {
    const eben = () => 0, alle = { schild: ortsschild(eben), tuer: tuer(eben), elefant: elefant(eben), bock: fassbock(eben, false), laeuft: fassbock(eben, true), fass: holzfass(), drehort: drehort(eben), dampfer: dampferberg(eben), gleis: gleisring(), lok: spielzeuglok(), wagen: spielzeugwagen() };
    for (const [name, m] of Object.entries(alle)) {
      const g = m.geometrie(), { min, max } = (g.computeBoundingBox(), g.boundingBox!);
      expect(Math.max(-min.x, max.x, -min.z, max.z), name).toBeLessThan(0.6);
      expect(max.y, name).toBeLessThan(0.75);
      expect(g.attributes.position.count / 3, name).toBeLessThan(2000);
    }
  });

  it('die Bahn fährt im Kreis, ohne Sprung und immer am Rand des Felds', () => {
    let alt = aufGleis(0);
    for (let s = 0.01; s <= RUNDE + 0.01; s += 0.01) { const p = aufGleis(s); expect(Math.hypot(p.x - alt.x, p.z - alt.z)).toBeLessThan(0.011); expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeGreaterThan(0.45); alt = p; }
    expect(aufGleis(RUNDE).x).toBeCloseTo(aufGleis(0).x);
    expect(aufGleis(-0.1).z).toBeCloseTo(aufGleis(RUNDE - 0.1).z);
  });

  it('nichts bleibt liegen, wenn ein Ei verschwindet oder die Partie wechselt', () => {
    const f = neu(), weg = new Set<string>();
    f.zeichne([ei('fass', mitte), ei('bahn', mitte + 3, { haus: 9 }), ei('tuer', mitte + 6)], blick());
    const alle = netze(f);
    expect(alle).toHaveLength(6);
    for (const m of alle) m.geometry.addEventListener('dispose', () => weg.add(m.uuid));
    f.zeichne([ei('tuer', mitte + 6)], blick());
    expect([netze(f).length, weg.size]).toEqual([1, 5]);
    f.gibFrei();
    expect([f.gruppe.children.length, weg.size]).toEqual([0, 6]);
  });

  it('das Fass wackelt nur nach einem Schlag, wird wieder still und bleibt bei weniger Bewegung stehen', () => {
    for (const ruhig of [false, true]) {
      const f = neu(), schlag = [ei('fass', mitte, { klicks: 1 })];
      f.zeichne([ei('fass', mitte)], blick({ ruhig }));
      const fass = netze(f)[1];
      expect(fass.rotation.z).toBe(0);
      let weit = 0;
      for (let i = 0; i < 40; i++) { f.zeichne(schlag, blick({ ruhig })); weit = Math.max(weit, Math.abs(fass.rotation.z)); }
      expect(weit > 0.05, `ruhig ${ruhig}`).toBe(!ruhig);
      expect(Math.abs(fass.rotation.z)).toBe(0);
    }
  });

  it('außer Sicht steht die Bahn, und beim Bauen macht ein Ei unter der Maus Platz', () => {
    const f = neu(), fern = 2 * n + 2, liste = [ei('bahn', fern, { haus: 9 }), ei('elefant', mitte)];
    f.zeichne(liste, blick());
    const lok = netze(f)[1], ort = lok.position.clone();
    f.zeichne(liste, blick({ uhr: 9, frei: mitte }));
    expect(lok.position.equals(ort)).toBe(true);
    expect(f.gruppe.children[1].visible).toBe(false);
    f.zeichne([ei('bahn', mitte, { haus: 9 }), ei('elefant', mitte + 3)], blick({ uhr: 9 }));
    const nah = netze(f)[1], hier = nah.position.clone();
    f.zeichne([ei('bahn', mitte, { haus: 9 }), ei('elefant', mitte + 3)], blick({ uhr: 12 }));
    expect(nah.position.distanceTo(hier)).toBeGreaterThan(0.1);
  });
});

it('Ansicht und Oberfläche lesen das Spiel nur über die Schnittstelle', () => {
  for (const ordner of ['src/ansicht', 'src/oberflaeche']) for (const datei of readdirSync(ordner).filter(d => d.endsWith('.ts'))) {
    expect(readFileSync(`${ordner}/${datei}`, 'utf8'), datei).not.toMatch(/from '\.\.\/(logik|werte)/);
  }
});
