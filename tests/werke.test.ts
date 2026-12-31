import { describe, expect, it } from 'vitest';
import * as sicht from '../src/amtszeitsicht';
import { besucher, besucherzahl, festband, festgast, gaestezahl, type Festplatz } from '../src/ansicht/gaeste';
import { Modell } from '../src/ansicht/modell';
import { BRUECKENHOEHE, Relief } from '../src/ansicht/relief';
import { gleisbruecken, gleishoehe, gleisnetz } from '../src/ansicht/strecken';
import { DAMM, linie, plaetze, trasse, trassiere } from '../src/ansicht/trasse';
import { baggerstelle, betonBis, messefahnen } from '../src/ansicht/werkmodelle';
import { alsText, ausText, datum, fuehreAus, laufendesWerk, ministerVon, monat, neuanfang, schritt, schritteProMonat, werkbezirk, werkstoff, type Aktion, type Partie, type Staat } from '../src/logik';
import { GELAENDE, neuesSpiel, type Karte } from '../src/schnittstelle';
import { EINWEIHUNG, WERKLISTE, WERKREGEL, WERKTEXTE, WUNSCHZETTEL, type Werk } from '../src/werte/amtszeit';
import { beginneKrieg } from '../src/logik/krieg';
import { zeitleiste } from '../src/lagesicht';
import { SCHERZ } from '../src/werte/scherz';
import { regiere, westpartie } from './amtszeithilfen';

const JE = schritteProMonat(westpartie(1));
const NACH_DEM_SIEG = alsText(regiere(westpartie(2), 'KB', 30 + 1 / JE));
const lade = (text: string): Partie => { const e = ausText(text); if (!e.ok) throw new Error(e.grund); return e.partie; };
const mach = (p: Partie, a: Aktion): string | null => { const e = fuehreAus(p, 0, a); return e.ok ? null : e.grund; };
const warte = (p: Partie, monate: number): void => { const [s] = p.staaten; for (let i = 0; i < monate * JE && !p.ende; i++) { s.geld = Math.max(s.geld, 500); s.vorrat.stein = Math.max(s.vorrat.stein, 40); s.vorrat.stahl = Math.max(s.vorrat.stahl, 40); schritt(p); } };
const mitWerk = (was: Werk, monate = 0): [Partie, Staat] => { const p = lade(NACH_DEM_SIEG), s = p.staaten[0]; s.geld = 500; expect(mach(p, { art: 'grosswerk', was })).toBeNull(); warte(p, monate); return [p, s]; };
/** So kurz vor dem Ende, dass gleich das Band hängt */
const FERTIG = Object.fromEntries(WERKLISTE.map(was => { const [p, s] = mitWerk(was); for (let i = 0; i < 90 && s.werke![0].fertig === undefined; i++) warte(p, 1); return [was, alsText(p)]; })) as Record<Werk, string>;
const amBand = (was: Werk): [Partie, Staat] => { const p = lade(FERTIG[was]); return [p, p.staaten[0]]; };
const spielMit = (text: string) => { const spiel = neuesSpiel(1); const e = spiel.laden(text); if (!e.ok) throw new Error(e.grund); return spiel; };

describe('Die Strecke der Autobahn', () => {
  const karten: [string, Karte][] = [...[1, 2, 7, 614, 4711].map((n): [string, Karte] => [`am Anfang, Startwert ${n}`, neuesSpiel(n).karte()]), ['nach dem Bau', spielMit(FERTIG.autobahn).karte()]];
  it.each(karten)('weicht Häusern aus und liegt fest auf dem Boden: %s', (_, karte) => {
    const relief = new Relief(karte), weg = linie(karte), t = trasse(karte, relief, weg, gleisnetz(karte).linien.map(l => l.punkte)), n = karte.breite;
    expect(t.punkte.length).toBeGreaterThan(40);
    t.punkte.forEach((p, i) => {
      const q = t.quer[i];
      // Nie unter dem Gelände, auch nicht am Rand, und wo sie höher liegt, trägt ein Damm oder eine Brücke.
      for (const s of [-DAMM, 0, DAMM]) expect(t.h[i]).toBeGreaterThan(relief.gehhoehe(p.x + q[0] * s, p.y + q[1] * s) - 0.04);
      expect(t.boden[i]).toBeLessThan(t.h[i] + 0.04);
      if (i) expect(Math.abs(t.h[i] - t.h[i - 1])).toBeLessThan(0.1);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = Math.round(p.x) + dx, y = Math.round(p.y) + dy;
        if (karte.bebaut[y * n + x]) expect(Math.hypot(Math.max(0, Math.abs(p.x - x) - 0.45), Math.max(0, Math.abs(p.y - y) - 0.45))).toBeGreaterThan(DAMM);
      }
    });
    // An beiden Enden rollt man auf die alte Straße, nicht über eine Kante.
    for (const i of [0, t.h.length - 1]) expect(t.h[i] - relief.gehhoehe(t.punkte[i].x, t.punkte[i].y)).toBeLessThan(0.05);
  });
  it('steigt über Flüsse und Gleise auf Brücken', () => {
    const karte = neuesSpiel(7).karte(), relief = new Relief(karte), n = karte.breite, nass = (x: number, y: number): boolean => karte.gelaende[y * n + x] === GELAENDE.fluss, land = (x: number, y: number): boolean => karte.bezirk[y * n + x] >= 0 && !nass(x, y);
    // Auf dem echten Weg liegt kein Fluss. Also quer durch die erste Stelle, an der einer ein Feld breit ist.
    let ort: [number, number] | null = null;
    for (let y = 8; y < n - 8 && !ort; y++) for (let x = 8; x < n - 8 && !ort; x++) if (nass(x, y) && [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].every(d => land(x + d, y))) ort = [x, y];
    const [fx, fy] = ort!, weg = Array.from({ length: 51 }, (_, i) => ({ x: fx - 5 + i * 0.2, y: fy })), t = trasse(karte, relief, weg, []);
    const ueber = t.punkte.map((p, i) => [Math.round(p.x) === fx, t.h[i], t.frei[i]] as const).filter(x => x[0]);
    expect(ueber.length).toBeGreaterThan(3);
    for (const [, h, frei] of ueber) { expect(h).toBeGreaterThan(BRUECKENHOEHE); expect(frei).toBe(true); }
    expect(t.frei.slice(0, 5).some(x => x)).toBe(false);
    // Ein Gleis quer darüber: Dort passt ein Zug durch, zehn Punkte weiter liegt sie wieder unten.
    const g = trassiere(Array.from({ length: 61 }, (_, i) => ({ x: i * 0.2, y: 0 })), () => 0, p => Math.abs(p.x - 6) < 0.3 ? 0.33 : -Infinity);
    expect(g.h[30]).toBeGreaterThanOrEqual(0.33);
    expect([g.frei[30], g.frei[10], g.frei[50]]).toEqual([true, false, false]);
  });
  it('stellt Raststätte und Überführung nur auf freie Felder, und dort bleiben sie', () => {
    const karte = neuesSpiel(7).karte(), weg = linie(karte), platz = plaetze(karte, weg, { rast: -1, bruecke: [] }), felder = [platz.rast, ...platz.bruecke.slice(0, 2)];
    expect(platz.rast).toBeGreaterThan(0);
    // Neben der Fahrbahn zwei Felder, dazu die Ausläufer der Rampen und die Mitte
    expect(new Set(platz.bruecke).size).toBe(5);
    for (const f of platz.bruecke) expect(karte.bebaut[f]).toBe(0);
    expect(new Set(felder).size).toBe(3);
    for (const f of felder) expect([karte.bebaut[f], karte.weg[f], karte.bezirk[f] >= 0]).toEqual([0, 0, true]);
    expect(plaetze(karte, weg, platz)).toEqual(platz);
    // Baut dort jemand, rückt nur dieses eine Stück.
    const bebaut = [...karte.bebaut]; bebaut[platz.rast] = 1;
    expect(plaetze({ ...karte, bebaut }, weg, platz).rast).not.toBe(platz.rast);
  });
  it.each(karten)('hält Gleise von der Überführung fern, und kein Zug fährt durch die Luft: %s', (_, karte) => {
    const n = karte.breite, relief = new Relief(karte), boden = (x: number, y: number): number => relief.hoehe(x, y), weg = linie(karte), { rast, bruecke } = plaetze(karte, weg, { rast: -1, bruecke: [] });
    const linien = gleisnetz(karte, gleisnetz(karte), [rast, ...bruecke]).linien.map(l => ({ punkte: l.punkte, h: gleishoehe(l.punkte, boden) })), stuecke = gleisbruecken(linien, boden), mitte = bruecke[4];
    expect([linien.length, stuecke.length > 20]).toEqual([3, true]);
    for (const { punkte, h } of linien) punkte.forEach((p, i) => {
      expect(Math.hypot(p.x - mitte % n, p.y - Math.floor(mitte / n))).toBeGreaterThan(0.7);
      for (const f of bruecke.slice(0, 4)) expect(Math.hypot(p.x - f % n, p.y - Math.floor(f / n))).toBeGreaterThan(0.5);
      if (h[i] - boden(p.x, p.y) > 0.1) expect(Math.min(...stuecke.flatMap(s => [s.von, s.nach]).map(q => Math.hypot(q.x - p.x, q.y - p.y)))).toBeLessThan(0.11);
    });
  });
  it('wächst von Hannover aus, erst der Bagger, dann der Beton', () => {
    let vorher = -1;
    for (let i = 0; i <= 20; i++) { const b = betonBis(i / 20); expect(b).toBeGreaterThanOrEqual(vorher); expect(b).toBeLessThanOrEqual(baggerstelle(i / 20)); vorher = b; }
    expect([betonBis(0), betonBis(1)]).toEqual([0, 1]);
  });
});

describe('Die Leute am Werk', () => {
  const platz: Festplatz = { x: 10, y: 20, winkel: 0, band: 0.3, breit: 0.36, reihen: 2, boden: () => 0 };
  it('stehen vor dem Band, und einer hält die Schere', () => {
    const alle = Array.from({ length: gaestezahl(platz) }, (_, i) => festgast(platz, i, 3, false));
    expect(alle.length).toBeGreaterThan(12);
    expect(alle.slice(0, 3).every(g => g.y < platz.y)).toBe(true);
    for (const g of alle.slice(3)) { expect(g.y).toBeGreaterThan(platz.y + 0.08); expect(Math.abs(g.x - platz.x)).toBeLessThan(platz.breit + 0.06); }
    // Gedreht stehen sie genauso, nur eben gedreht.
    const [a, b] = [festgast(platz, 5, 3, false), festgast({ ...platz, winkel: Math.PI / 2 }, 5, 3, false)];
    expect(Math.hypot(b.x - 10, b.y - 20)).toBeCloseTo(Math.hypot(a.x - 10, a.y - 20), 6);
    expect(b.x - 10).toBeCloseTo(a.y - 20, 6);
  });
  it('springen erst, wenn das Band durch ist', () => {
    const hoch = (offen: boolean): number => Math.max(...Array.from({ length: 40 }, (_, k) => festgast(platz, 7, k * 0.1, offen).hopp!));
    expect(hoch(true)).toBeGreaterThan(hoch(false) * 4);
  });
  it('gehen als Besucher auf dem Grundstück und nie durch die Halle', () => {
    for (const was of ['messe', 'fernsehturm'] as const) for (let i = 0; i < besucherzahl(was); i++) {
      let alt = besucher(was, { x: 0, y: 0 }, i, 0);
      for (let t = 0.2; t < 120; t += 0.2) {
        const g = besucher(was, { x: 0, y: 0 }, i, t);
        expect(Math.hypot(g.x - alt.x, g.y - alt.y)).toBeLessThan(0.09);
        expect(Math.max(Math.abs(g.x), Math.abs(g.y))).toBeLessThan(was === 'messe' ? 0.98 : 0.5);
        if (was === 'messe') expect(g.y).toBeGreaterThan(0.2); else expect(Math.hypot(g.x, g.y)).toBeGreaterThan(0.2);
        alt = g;
      }
    }
    expect(besucherzahl('autobahn')).toBe(0);
  });
  it('sehen ein rotes Band, das nach dem Schnitt am Boden liegt', () => {
    const mitte = (offen: boolean): number => { const g = festband(0.3, offen).geometrie(), p = g.getAttribute('position'); let hoch = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 0.05 && p.getZ(i) > 0.02) hoch = Math.max(hoch, p.getY(i)); return hoch; };
    expect(mitte(false)).toBeGreaterThan(0.1);
    expect(mitte(true)).toBeLessThan(0.05);
    const m = new Modell(); messefahnen(m);
    expect(m.geometrie().getAttribute('position').count).toBeGreaterThan(50);
  });
});

describe('Das Material', () => {
  it('steht vor dem ersten Klick im Buch und am Bauplatz für die nächste Stufe', () => {
    const p = lade(NACH_DEM_SIEG), s = p.staaten[0];
    s.vorrat.stahl = 1; s.vorrat.stein = 90;
    const [bahn] = sicht.werkangebot(p);
    expect(bahn.stoff.waren.map(w => [w.ware, w.menge, w.lager])).toEqual([['stein', 8, 90], ['stahl', 3, 1]]);
    // Gekauft wird nur, was fehlt, und es kostet, was in der Auskunft steht.
    expect(bahn.stoff.kauf).toBe(Math.ceil(werkstoff(p, s, 'autobahn').reduce((n, w) => n + w.kauf, 0)));
    s.vorrat.stahl = 50;
    expect(sicht.werkangebot(p)[0].stoff.kauf).toBe(0);
  });
  it('kündigt jede Stufe in dem Monat an, in dem sie es wirklich holt', () => {
    const [p, s] = mitWerk('messe');
    for (let i = 0; i < 12; i++) {
      const w = sicht.werke(p)[0], stand = s.werke![0].stand;
      expect(w.naechste).not.toBeNull();
      const vorher = s.werke![0].stand;
      warte(p, 1);
      expect(s.werke![0].stand - vorher).toBeGreaterThanOrEqual(0);
      if (stand % 8 === 0) expect(w.naechste!.name).toBe(w.stufenname);
    }
    s.werke![0].stand = 39;
    expect(sicht.werke(p)[0].naechste).toBeNull();
  });
});

describe('Anhalten und Weiterbauen', () => {
  it('hält den Bau an, sagt es und verliert nichts', () => {
    const [p, s] = mitWerk('fernsehturm', 9), vorher = sicht.werke(p)[0];
    expect(vorher.fertig).not.toBeNull();
    expect(mach(p, { art: 'werkHalt', an: true })).toBeNull();
    expect(sicht.werke(p)[0]).toMatchObject({ halt: true, ruht: WERKTEXTE.halt, fertig: null, fortschritt: vorher.fortschritt });
    const { bezahlt } = s.werke![0];
    warte(p, 3);
    expect([s.werke![0].bezahlt, sicht.werke(p)[0].fortschritt]).toEqual([bezahlt, vorher.fortschritt]);
    expect(mach(p, { art: 'werkHalt', an: false })).toBeNull();
    warte(p, 2);
    expect(laufendesWerk(s)!.stand).toBeGreaterThan(vorher.fortschritt * 40);
  });
  it('gibt nach der Pause nicht dem Geld die Schuld', () => {
    const [p] = mitWerk('messe', 9);
    mach(p, { art: 'werkHalt', an: true });
    warte(p, 2);
    mach(p, { art: 'werkHalt', an: false });
    expect(sicht.werke(p)[0]).toMatchObject({ halt: false, ruht: null });
    expect(sicht.werke(p)[0].fertig).not.toBeNull();
    expect(sicht.amtstermine(p).some(t => t.art === 'werk')).toBe(true);
  });
});

describe('Die Einweihung', () => {
  it('fragt genau einmal, und zwar erst am fertigen Werk', () => {
    const [bau] = mitWerk('messe', 4);
    expect(sicht.einweihung(bau)).toBeNull();
    const [p] = amBand('messe'), e = sicht.einweihung(p)!;
    expect(e.wahl.map(w => w.redner)).toEqual(['ich', 'minister', 'baustelle']);
    expect(e.titel).toBe('Messe Hannover ist fertig');
    expect(mach(p, { art: 'einweihung', redner: 'ich' })).toBeNull();
    expect(sicht.einweihung(p)).toBeNull();
    expect(mach(p, { art: 'einweihung', redner: 'baustelle' })).not.toBeNull();
    expect(sicht.werke(p)[0]).toMatchObject({ einweihen: false, redner: 'ich' });
  });
  it('hält, was auf den Knöpfen steht', () => {
    for (const redner of ['ich', 'minister', 'baustelle'] as const) {
      const [p, s] = amBand('fernsehturm'), b = s.bezirke[werkbezirk(p, s.werke![0])], treue = ministerVon(s, 'wirtschaft')!.treue, vorher = { ...b.stimmung };
      expect(mach(p, { art: 'einweihung', redner })).toBeNull();
      expect(Math.sign(ministerVon(s, 'wirtschaft')!.treue - treue)).toBe(redner === 'minister' ? 1 : 0);
      const auf = (['arbeiter', 'bauern', 'unternehmer'] as const).map(g => Math.round((b.stimmung[g] - vorher[g]) * 100) / 100);
      expect(auf).toEqual(redner === 'ich' ? [WERKREGEL.ich, WERKREGEL.ich, WERKREGEL.ich] : redner === 'baustelle' ? [WERKREGEL.baustelle.arbeiter ?? 0, 0, 0] : [0, 0, 0]);
    }
  });
  it('macht ohne Antwort jemand von der Baustelle, und niemand ist böse', () => {
    const [p, s] = amBand('autobahn'), [q, t] = amBand('autobahn');
    warte(p, WERKREGEL.einweihen + 1);
    expect(s.werke![0].redner).toBe('baustelle');
    expect(sicht.einweihung(p)).toBeNull();
    expect(mach(q, { art: 'einweihung', redner: 'baustelle' })).toBeNull();
    warte(q, WERKREGEL.einweihen + 1);
    expect(monat(p)).toBe(monat(q));
    for (const [i, b] of s.bezirke.entries()) expect(b.stimmung.arbeiter).toBeGreaterThan(t.bezirke[i].stimmung.arbeiter - 3.5);
  });
  it('macht nach einer Abwahl die Baustelle, wenn das Band noch hängt', () => {
    const [p, s] = amBand('messe');
    p.ende = { art: 'abgewaehlt', monat: monat(p), text: '', gruende: [] };
    expect(neuanfang(p).ok).toBe(true);
    expect(s.werke![0].redner).toBe('baustelle');
    expect(sicht.werke(p)[0]).toMatchObject({ einweihen: false, redner: 'baustelle' });
  });
  it('ruht im Krieg und einen Monat danach: kein Band, kein Fest, und danach bleibt so viel Zeit wie sonst', () => {
    const [p, s] = amBand('fernsehturm'), w = s.werke![0], termin = () => zeitleiste(p).filter(t => t.titel.startsWith('Einweihung'));
    expect(termin()).toHaveLength(1);
    beginneKrieg(p);
    expect(sicht.einweihung(p)).toBeNull();
    expect(sicht.werke(p)[0]).toMatchObject({ einweihen: false, wartet: true, redner: null });
    expect(mach(p, { art: 'einweihung', redner: 'ich' })).toBe(WERKTEXTE.nachKrieg);
    expect(termin()).toEqual([]);
    warte(p, WERKREGEL.einweihen + 1);
    expect(w.redner).toBeUndefined();
    // Der Frieden, wie ihn die Partie nach einem Vertrag kennt
    const ende = monat(p), ab = ende + SCHERZ.nachKrieg + 1;
    delete p.krieg!.feldzug;
    p.krieg!.ende = { friede: null, ohne: 'zollvertrag', monat: ende, dauer: 3, gefallen: [0, 0], zivil: 0, kosten: 0, zoll: null, heimkehrer: [], gelesen: true };
    expect(termin()[0]).toMatchObject({ monat: ab });
    while (monat(p) < ab) { expect(sicht.einweihung(p)).toBeNull(); warte(p, 1); }
    expect(sicht.werke(p)[0]).toMatchObject({ einweihen: true, wartet: false });
    expect(sicht.einweihung(p)!.warten).toContain(datum(ab + WERKREGEL.einweihen));
    warte(p, WERKREGEL.einweihen - 1);
    expect(w.redner).toBeUndefined();
    warte(p, 1);
    expect(w.redner).toBe('baustelle');
  });
  it('wird im Krieg in vier verschiedenen Sätzen gemeldet und fragt nicht nach dem Band', () => {
    const [p, s] = amBand('fernsehturm'), w = s.werke![0];
    Object.assign(w, { stand: WERKREGEL.monate - 1 }); delete w.fertig; w.stufen.pop();
    beginneKrieg(p); p.meldungen = []; warte(p, 1);
    expect(w.fertig).toBe(monat(p));
    const { texte } = s.politik.zeitung.find(a => a.art === 'einweihung' && a.monat === w.fertig)!;
    expect(new Set(texte.map(t => t.text)).size).toBe(texte.length);
    expect(p.meldungen.map(m => m.text).join()).toContain(WERKTEXTE.nachKrieg);
    expect(p.meldungen.map(m => m.text).join()).not.toContain(WERKTEXTE.band);
  });
  it('kommt ohne Minister mit zwei Vorschlägen aus und lässt die Witze, wenn jemand hungert', () => {
    const [p, s] = amBand('messe');
    // Eine ernste Akte auf dem Tisch verböte die Witze schon vorher.
    s.ereignis = s.naht = null; delete s.politik.druck.zaehler.ernst;
    expect(sicht.einweihung(p)!.wahl.every(w => w.witz)).toBe(true);
    s.hunger = 1;
    delete (s.kabinett as { wirtschaft?: unknown }).wirtschaft;
    const e = sicht.einweihung(p)!;
    expect(e.wahl.every(w => !w.witz && w.danach)).toBe(true);
  });
});

describe('Der Wunschzettel', () => {
  it('nennt Stand und Hilfe und gibt die Aufgabe weiter', () => {
    const [p, s] = mitWerk('messe', 9);
    s.politik.gueter = 0.3;
    const offen = sicht.amtszeit(p)!.wuensche.find(w => w.was === 'laeden')!;
    expect([offen.gilt, offen.steht, offen.hilft.length > 0]).toEqual([true, false, true]);
    if (offen.aufgabe) {
      expect(mach(p, { art: 'auftrag', ...offen.aufgabe })).toBeNull();
      const danach = sicht.amtszeit(p)!.wuensche.find(x => x.was === 'laeden')!;
      expect([danach.aufgabe, !!danach.dran]).toEqual([null, true]);
    } else expect(offen.dran).toBeTruthy();
    s.politik.gueter = 0.9;
    expect(sicht.amtszeit(p)!.wuensche.find(x => x.was === 'laeden')).toMatchObject({ steht: true, hilft: '', aufgabe: null, dran: null });
  });
  it('lässt den Knopf in der Pause stehen und sagt, wann es weitergeht', () => {
    const [p, s] = mitWerk('messe', 9), x = ministerVon(s, 'wirtschaft')!;
    s.politik.gueter = 0.3; x.aufgabe = null; x.fertig.laeden = monat(p);
    expect(sicht.amtszeit(p)!.wuensche.find(w => w.was === 'laeden')).toMatchObject({ aufgabe: null, dran: null, warum: { amt: 'wirtschaft', grund: expect.stringMatching(/gerade erst gemacht\. Ab \S+ \d{4} geht es weiter\.$/) } });
    x.fertig.laeden = monat(p) - 4;
    expect(sicht.amtszeit(p)!.wuensche.find(w => w.was === 'laeden')).toMatchObject({ aufgabe: { amt: 'wirtschaft', was: 'laeden' }, warum: null });
  });
  it('macht im Krieg keinen Witz', () => {
    const [p] = mitWerk('messe', 9), saetze = (): string => sicht.amtszeit(p)!.wuensche.map(w => w.satz).join('');
    expect(saetze()).not.toBe('');
    beginneKrieg(p); expect(saetze()).toBe('');
  });
  it('gibt keinen Rat mehr, wenn das Gesetz schon beschlossen ist und nur noch anläuft', () => {
    const [p, s] = mitWerk('messe', 9), frei = () => sicht.amtszeit(p)!.wuensche.find(w => w.was === 'freizeit')!;
    s.politik.gesetze.arbeitszeit = 2; s.politik.wechsel.arbeitszeit = { von: 1, seit: monat(p) - 1 };
    expect(frei()).toMatchObject({ steht: false, kommt: true, satz: '', hilft: '', aufgabe: null, warum: null, dran: null });
    s.politik.wechsel.arbeitszeit = { von: 1, seit: monat(p) - 6 }; expect(frei()).toMatchObject({ steht: true, kommt: false });
    s.politik.gesetze.arbeitszeit = 1; delete s.politik.wechsel.arbeitszeit; expect(frei()).toMatchObject({ steht: false, kommt: false });
  });
});

it('Die neuen Texte kommen ohne Gedankenstrich und belastete Wörter aus', () => {
  const texte: string[] = [], sammle = (x: unknown): void => { if (typeof x === 'string') texte.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(sammle); };
  [EINWEIHUNG, WERKTEXTE, WUNSCHZETTEL].forEach(sammle);
  for (const t of texte) { expect(t).not.toMatch(/[\u2013\u2014]|\s-\s/); expect(t).not.toMatch(/Gastarbeiter|Wehrmacht|\bReich\b|Führer/); }
});
