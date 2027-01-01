import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handlungZu, richteEingabeEin, tasteZu } from '../src/oberflaeche/gefecht/eingabe';
import { FUNKREGEL, Funktisch } from '../src/oberflaeche/gefecht/funk';
import type { Gefecht } from '../src/oberflaeche/gefecht/gefecht';
import { funkklang, jubelt, KLANGREGEL, Klangwahl } from '../src/oberflaeche/gefecht/geraeusch';
import { Gefechtslauf, ortInRichtung } from '../src/oberflaeche/gefecht/lauf';
import { brennpunkt, lagewort, leitzeile, zeitmarken } from '../src/oberflaeche/gefecht/rat';
import * as texte from '../src/oberflaeche/gefecht/texte';
import { alsText, BEFEHLSTEXTE, befiehl, DAUER, menuetexte, schlussbericht, SCHRITT, sprengungIn, type Befehlsart, type Ereignis, type Funkspruch, type Gefechtsauftrag, type Punkt, type Seite, verbandsansichten } from '../src/schlachtsicht';

const SEITEN: readonly Seite[] = [0, 1];
const im = (wir: Seite, startwert = 7): Gefechtslauf => { const l = new Gefechtslauf(startwert, wir); l.beginne(); return l; };
const nr = (l: Gefechtslauf, name: string): number => l.eigene().find(v => v.name === name)!.nr;
/** Spielt zu Ende. Fragen beantwortet der Spieler mit Nein. */
const zuEnde = (l: Gefechtslauf): void => { for (let i = 0; i < DAUER * 8 && l.phase !== 'ende'; i++) { if (l.frage) l.antworte(false); l.vergehe(0.25); } };
const spruch = (text: string, rang: number): Funkspruch => ({ takt: 0, sekunde: 0, text, art: 'x', rang, schwer: false, wo: null });

describe('Ablauf des Gefechts', () => {
  it('führt von der Besprechung über die Aufstellung ins Gefecht und zum Bericht', () => {
    for (const wir of SEITEN) {
      const l = new Gefechtslauf(3, wir);
      expect([l.phase, l.general, l.steht]).toEqual(['besprechung', false, true]);
      l.vergehe(5); expect(l.k.takt).toBe(0);
      l.stelleAuf(); expect(l.phase).toBe('aufstellung');
      l.beginne(); expect([l.phase, l.steht]).toEqual(['gefecht', false]);
      l.gibAuf(); expect(l.phase).toBe('ende');
      expect(schlussbericht(l.k, wir)).toMatchObject({ gewonnen: false });
    }
  });

  it('läuft mit dem General von selbst bis zu einem Bericht mit zwei Gründen', () => {
    for (const wir of SEITEN) {
      const l = new Gefechtslauf(11, wir);
      l.setzeGeneral(true); l.beginne();
      for (let i = 0; i < DAUER * 5 && l.phase !== 'ende'; i++) { expect(l.frage, 'der General antwortet selbst').toBeNull(); l.vergehe(0.25); }
      expect(l.phase).toBe('ende');
      expect(schlussbericht(l.k, wir)!.gruende).toHaveLength(2);
    }
  });

  it('meldet jeden Schritt der Regeln genau einmal, in jeder Bildrate und jedem Tempo', () => {
    const endstand = [[1 / 60, 1], [0.13, 1], [0.25, 2]].map(([dt, tempo]) => {
      const l = im(0), takte: number[] = []; l.tempo = tempo as 1 | 2;
      let vorher = -1;
      while (l.k.takt < 200) { l.vergehe(dt, () => takte.push(l.k.takt)); expect(l.rest).toBeGreaterThanOrEqual(0); expect(l.rest).toBeLessThanOrEqual(1); expect(l.sekunden).toBeGreaterThanOrEqual(vorher); vorher = l.sekunden; }
      expect(takte).toEqual(takte.map((_, i) => i + 1));
      while (l.k.takt < 210) l.vergehe(dt);
      return takte.length >= 200;
    });
    expect(endstand).toEqual([true, true, true]);
  });

  it('steht in der Pause, und Befehle kommen trotzdem an', () => {
    const l = im(0); l.vergehe(3); const { takt } = l.k;
    l.pause = true; l.vergehe(10); expect(l.k.takt).toBe(takt);
    l.waehle([nr(l, 'Lerche')]); expect(l.schicke(l.feld(l.stadt.orte.kai)).ok).toBe(true);
    expect(l.gewaehlte()[0].befehl).toBe('vorruecken');
    l.pause = false; l.vergehe(1); expect(l.k.takt).toBeGreaterThan(takt);
  });

  it('hält bei einer offenen Frage an und geht nach der Antwort weiter', () => {
    let gefragt = 0;
    for (const wir of SEITEN) for (let start = 1; start <= 12 && gefragt < 2; start++) {
      const l = im(wir, start);
      for (let i = 0; i < DAUER * 4 && !l.frage && l.phase !== 'ende'; i++) l.vergehe(0.25);
      if (!l.frage) continue;
      gefragt++;
      const { takt } = l.k; l.vergehe(20); expect([l.k.takt, l.steht]).toEqual([takt, true]);
      expect(l.antworte(false).ok).toBe(true); l.vergehe(1); expect(l.k.takt).toBeGreaterThan(takt);
    }
    expect(gefragt).toBeGreaterThan(0);
  });
});

describe('Ein Gefecht, das zählt', () => {
  const auftrag = { startwert: 77, stadt: 'dreiwasser', general: 'Polterauer', truppen: [[{ art: 'infanterie', name: 'Ahorn', staerke: 90 }, { art: 'infanterie', name: 'Linde' }, { art: 'panzer', name: 'Ulme' }], [{ art: 'infanterie', name: 'Granit' }, { art: 'infanterie', name: 'Zollwache', staerke: 35 }]] } satisfies Gefechtsauftrag;
  it('kommt mit eigener Stadt, eigenen Verbänden und eigenem General', () => {
    const l = new Gefechtslauf(77, 0, auftrag); expect(l.stadt.name).toBe('Dreiwasser'); expect(l.eigene().map(v => [v.name, v.staerke])).toEqual([['Ahorn', 90], ['Linde', 100], ['Ulme', 100]]); expect(menuetexte(l.k).titel).toBe('Gefecht um Dreiwasser');
    l.stelleAuf(); expect(l.planwege().length).toBeGreaterThan(0); l.beginne(); l.setzeGeneral(true); expect(leitzeile(l)!.zeile[0]).toBe('Polterauer führt.'); expect(new Gefechtslauf(7, 0).stadt.name).toBe('Wien');
  });
  it('„Dem General überlassen“ spielt in einem Zug zu Ende, genau wie wenn man ihm zusieht', () => {
    for (const nach of [0, 90]) {
      const a = new Gefechtslauf(77, 0, auftrag), b = new Gefechtslauf(77, 0, auftrag); for (const l of [a, b]) { l.beginne(); for (let i = 0; i < nach * 4; i++) { if (l.frage) l.antworte(false); l.vergehe(0.25); } }
      a.ueberlasse(); b.setzeGeneral(true); zuEnde(b); expect(a.phase).toBe('ende'); expect(alsText(a.k)).toBe(alsText(b.k)); expect(a.gefuehrt).toBeCloseTo(b.gefuehrt, 0); expect(a.auswahl).toEqual([]);
      const vorher = alsText(a.k); a.ueberlasse(); expect(alsText(a.k)).toBe(vorher);
    }
  });
  it('auch mit offener Frage und in der Pause', () => {
    for (let start = 1; start < 30; start++) {
      const l = new Gefechtslauf(start, 0, auftrag); l.beginne(); for (let i = 0; i < DAUER * 4 && !l.frage && l.phase === 'gefecht'; i++) { if (i % 20 === 0) l.nachPlan(); l.vergehe(0.25); } if (!l.frage) continue;
      l.pause = true; l.ueberlasse(); expect(l.phase).toBe('ende'); return;
    }
    throw new Error('Nie eine Frage');
  });
});

describe('Befehle des Spielers', () => {
  it('sagen den Grund, wenn niemand gewählt ist oder die Artillerie fehlt', () => {
    const l = im(0);
    for (const b of Object.keys(BEFEHLSTEXTE) as Befehlsart[]) { const e = l.druecke(b); expect(e.ok, b).toBe(false); if (!e.ok) expect(e.grund.length).toBeGreaterThan(5); expect(l.befehl).toBeNull(); }
    l.waehle([nr(l, 'Hecht')]);
    expect(l.druecke('unterstuetzen')).toEqual({ ok: false, grund: 'Das kann nur die Artillerie.' });
  });

  it('Halten und Zurückziehen gelten sofort, die anderen warten auf ein Ziel', () => {
    const l = im(0); l.waehle([nr(l, 'Lerche')]);
    expect(l.druecke('halten').ok).toBe(true); expect([l.befehl, l.befohlen]).toEqual([null, true]);
    l.druecke('umgehen'); expect(l.befehl).toBe('umgehen'); expect(l.gewaehlte()[0].befehl).toBe('halten');
    l.druecke('umgehen'); expect(l.befehl, 'noch einmal gedrückt bricht ab').toBeNull();
    l.druecke('umgehen'); expect(l.schicke(l.feld(l.stadt.orte.hafen)).ok).toBe(true); expect([l.befehl, l.gewaehlte()[0].befehl]).toEqual([null, 'umgehen']);
  });

  it('ohne Befehl rücken Leute und Panzer vor, und die Artillerie schießt', () => {
    const l = im(0); l.alle(); expect(l.auswahl).toHaveLength(6);
    expect(l.schicke(l.feld(l.stadt.orte.brueckenkopf)).ok).toBe(true);
    for (const v of l.eigene()) expect(v.befehl, v.name).toBe(v.art === 'artillerie' ? 'unterstuetzen' : 'vorruecken');
  });

  it('die Vorschau verrät Weg und Zeit und ändert nichts', () => {
    const l = im(0); l.waehle([nr(l, 'Lerche')]); const vorher = alsText(l.k), p = l.probe(l.feld(l.stadt.orte.kai))!;
    expect(p.pfeil).toMatchObject({ art: 'vorruecken', geht: true }); expect(p.pfeil.text).toMatch(/^Vorrücken, \d+ s$/);
    expect(p.pfeil.wege[0].punkte[0]).toEqual(l.gewaehlte()[0].lage);
    expect(l.probe(0)!.pfeil.text.length).toBeGreaterThan(5);
    expect(alsText(l.k)).toBe(vorher);
  });

  it('kann einer nicht mit, steht sein Name samt Grund da, vor dem Klick und danach', () => {
    const l = im(0); l.alle(); const halle = l.feld(l.stadt.orte.halle);
    expect(l.probe(halle)!.pfeil.geht).toBe(true); expect(l.probe(halle)!.hinweis).toMatch(/^Uhu bleibt hier\. Zu weit weg/);
    const e = l.schicke(halle); expect(e.ok).toBe(true); expect(e.bleibt).toMatch(/^Uhu bleibt hier\. Zu weit weg/);
    expect(l.schicke(l.feld(l.stadt.orte.brueckenkopf)).bleibt).toBeUndefined();
  });

  it('Zurückziehen zeigt vorher, wohin es geht, und ändert nichts', () => {
    const l = im(0); l.waehle([nr(l, 'Lerche')]); l.schicke(l.feld(l.stadt.orte.dom)); l.vergehe(14);
    const vorher = alsText(l.k), p = l.rueckwege()!; expect(alsText(l.k)).toBe(vorher);
    expect(p.pfeil).toMatchObject({ art: 'zurueck', geht: true }); expect(p.pfeil.wege[0].punkte.length).toBeGreaterThan(1);
    l.druecke('zurueck'); expect(l.gewaehlte()[0].weg.at(-1)).toEqual(p.pfeil.ziel);
    expect(l.rueckwege(), 'wer schon zurückgeht, braucht keinen Pfeil').toBeNull();
  });

  it('wer trotz General selbst befiehlt, führt diesen Verband', () => {
    const l = im(0); l.setzeGeneral(true); l.waehle([nr(l, 'Dachs')]); l.schicke(l.feld(l.stadt.orte.kai));
    const v = l.gewaehlte()[0]; expect([l.general, v.vonDir]).toEqual([true, true]); expect(lagewort(v)).toMatch(/du führst$/);
  });

  it('wer nicht mehr dabei ist, fällt aus der Auswahl', () => {
    const l = im(1, 5); l.alle(); zuEnde(l);
    const da = new Set(l.eigene().map(v => v.nr));
    expect(l.auswahl.every(n => da.has(n))).toBe(true);
  });
});

describe('Aufstellung', () => {
  it('rastet neben einem verbotenen Feld ein und nennt sonst den Grund', () => {
    const l = new Gefechtslauf(7, 0); l.stelleAuf();
    const n = nr(l, 'Lerche'), hier = l.feld(l.eigene()[0].lage), haus = l.stadt.haeuser.find(h => h.y < 9 && h.breit * h.tief < 7)!;
    expect(l.platzBei(n, hier)).toEqual({ feld: hier, geht: true, grund: '' });
    const p = l.platzBei(n, l.feld([haus.x, haus.y])); expect(p.geht).toBe(true);
    const drueben = l.feld(l.stadt.orte.dom), e = l.stelleHin(n, drueben); expect(e.ok).toBe(false); if (!e.ok) expect(e.grund).toBeTruthy();
    expect(l.stelleHin(n, p.feld).ok).toBe(true); expect(l.feld(l.eigene()[0].lage)).toBe(p.feld);
    l.nimmPlan(); expect(l.feld(l.eigene()[0].lage)).toBe(hier);
  });

  it('der Verteidiger setzt Barrikaden auf markierte Straßen, der Angreifer hat keine', () => {
    const l = new Gefechtslauf(7, 1); l.stelleAuf();
    expect(new Gefechtslauf(7, 0).barrikaden()).toEqual([]);
    const alt = l.barrikaden(); expect(alt).toHaveLength(3);
    const frei = l.stadt.stellen.find(s => !alt.some(b => b.stelle === s.nr) && l.stelleBarrikade(0, s.nr).ok)!;
    expect(frei).toBeDefined(); expect(l.barrikaden()[0].stelle).toBe(frei.nr);
    expect(l.stelleBei(l.feld(frei.felder[0]))).toBe(frei.nr);
  });
});

describe('Alles nur mit der Tastatur', () => {
  it('jeder Ort der Stadt ist mit den Pfeiltasten zu erreichen, von beiden Seiten aus', () => {
    const l = im(0), orte = Object.values(l.stadt.orte);
    for (const start of orte) {
      const da = new Set([orte.indexOf(start)]), offen = [...da];
      for (let i = offen.pop(); i !== undefined; i = offen.pop()) for (const r of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Punkt[]) { const n = ortInRichtung(orte, orte[i], r); if (n >= 0 && !da.has(n)) { da.add(n); offen.push(n); } }
      expect(da.size).toBe(orte.length);
    }
  });

  it('gibt einen ganzen Befehl: Verband, Befehl, Ziel, Eingabe', () => {
    const l = im(0); l.naechster(1); expect(l.auswahl).toEqual([l.eigene()[0].nr]); expect(l.zielt).toBe(false);
    l.druecke('vorruecken'); expect(l.zielt).toBe(true); l.ruecke([0, 1]); expect(l.marke).toBeGreaterThanOrEqual(0); expect(leitzeile(l)!.zeile).toEqual(texte.RAT.tasten);
    const { marke } = l; expect(l.bestaetige().ok).toBe(true); expect([l.marke, l.befehl]).toEqual([-1, null]);
    const { ziel } = l.gewaehlte()[0]; expect(Math.hypot(ziel![0] - l.punkt(marke)[0], ziel![1] - l.punkt(marke)[1])).toBeLessThan(6);
  });

  it('stellt Verbände und Barrikaden um', () => {
    const l = new Gefechtslauf(7, 1); l.stelleAuf(); l.naechster(1);
    const vorher = l.gewaehlte()[0].lage; for (let i = 0; i < 3; i++) l.ruecke([1, 0]);
    expect(l.punkt(l.marke)[0] - Math.round(vorher[0])).toBe(3); l.bestaetige(); expect(l.marke).toBe(-1);
    l.waehle([]); l.naechster(-1); expect(l.barrikade).toBe(2);
    const stelle = l.barrikaden()[2].stelle, neu = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as Punkt[]).some(r => { l.marke = -1; l.ruecke(r); return l.marke >= 0 && l.bestaetige().ok && l.barrikaden()[2].stelle !== stelle; });
    expect(neu).toBe(true);
  });

  it('hat für jede Handlung genau eine Taste', () => {
    const taste = (key: string, mehr = {}) => handlungZu({ key, code: '', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, ...mehr });
    expect(taste(' ')).toEqual({ art: 'pause' }); expect(taste('V')).toEqual({ art: 'befehl', befehl: 'vorruecken' });
    expect(taste('Tab', { shiftKey: true })).toEqual({ art: 'naechster', schritt: -1 }); expect(taste('a', { ctrlKey: true })).toEqual({ art: 'alle' });
    expect([taste('l'), taste('r', { ctrlKey: true }), taste('F5'), taste('a')]).toEqual([null, null, null, null]);
    expect((Object.keys(BEFEHLSTEXTE) as Befehlsart[]).map(tasteZu)).toEqual(['V', 'H', 'U', 'F', 'Z']);
  });
});

describe('Die Zeile, die sagt, was zu tun ist', () => {
  it('führt einen Neuling vom ersten Klick zum ersten Befehl', () => {
    const l = new Gefechtslauf(7, 0); expect(leitzeile(l)).toBeNull();
    l.stelleAuf(); expect(leitzeile(l)!.zeile[0]).toBe('Alles steht nach Plan.');
    l.waehle([nr(l, 'Uhu')]); expect(leitzeile(l)!.zeile.join(' ')).toMatch(/Uhu.*Artillerie/);
    l.waehle([]); l.beginne(); expect(leitzeile(l)).toMatchObject({ zeile: ['Der Plan:', 'Als Nächstes alle zum Hafen.'], plan: true });
    l.waehle([nr(l, 'Lerche')]); expect(leitzeile(l)!.zeile[0]).toBe('Zieh von Lerche zum Ziel.');
    l.druecke('vorruecken'); expect(leitzeile(l)!.zeile[0]).toBe('Vorrücken: Klick auf das Ziel.');
    l.schicke(l.feld(l.stadt.orte.kai)); expect(leitzeile(l)?.zeile[0] ?? '').not.toMatch(/^Zieh/);
    l.waehle([]); l.setzeGeneral(true); expect(leitzeile(l)!.zeile[0]).toBe('Rettensteiner führt.');
  });

  it('sagt dem Verteidiger nur so lange, dass seine Leute bereitstehen, bis der erste kämpft', () => {
    const l = im(1); expect(leitzeile(l)!.zeile).toEqual(texte.RAT.warte); let gekaempft = 0;
    for (let i = 0; i < 960 && l.phase === 'gefecht'; i++) { if (l.frage) l.antworte(false); l.vergehe(0.25); if (l.phase !== 'gefecht' || !l.eigene().some(v => v.feuertAuf)) continue; gekaempft++; expect(leitzeile(l)?.zeile).not.toEqual(texte.RAT.warte); }
    expect(gekaempft).toBeGreaterThan(50);
  });

  it('sagt beim Warten auf die Artillerie nicht jede Sekunde etwas Neues', () => {
    const zeilen: string[] = [];
    for (const start of [8, 11, 13]) {
      const l = new Gefechtslauf(start, 0); l.nimmPlan('zange'); l.beginne();
      for (let i = 0; i < DAUER * 4 && l.phase === 'gefecht'; i++) { if (l.frage) l.antworte(false); if (i % 20 === 0) l.nachPlan(); const r = leitzeile(l), z = r?.plan === undefined ? '' : r.zeile[1]; if (/Sekunden/.test(z) && zeilen.at(-1) !== z) zeilen.push(z); l.vergehe(0.25); }
    }
    // Je Warten höchstens vier Zeilen (40, 30, 20, 10), je Gefecht wartet der Zangenplan bis zu dreimal.
    expect(zeilen.length).toBeGreaterThan(5); expect(zeilen.length).toBeLessThanOrEqual(3 * 3 * 4); for (const z of zeilen) expect(z).toMatch(/[1-9]0 Sekunden/);
  });
  it('führt mit „Nach Plan“ Schritt für Schritt durch den Plan und lässt Wartende in Ruhe', () => {
    const l = im(0, 3), gesagt: string[] = []; let gedrueckt = 0, gebraucht = 0;
    for (let i = 0; i < DAUER * 4 && l.phase === 'gefecht'; i++) {
      if (l.frage) l.antworte(false);
      const vorher = alsText(l.k), r = leitzeile(l); expect(alsText(l.k)).toBe(vorher);
      if (r?.plan !== undefined && gesagt.at(-1) !== r.zeile[1].replace(/\d+/, 'n')) gesagt.push(r.zeile[1].replace(/\d+/, 'n'));
      if (r?.anlass) { gebraucht++; expect(l.eigene().some(v => v.nr === r.anlass!.nr)).toBe(true); }
      if (r?.plan) { const e = l.nachPlan(); expect(e, r.zeile[1]).toEqual({ ok: true }); gedrueckt++; } l.vergehe(0.25);
    }
    expect(gesagt[0]).toBe('Als Nächstes alle zum Hafen.'); expect(gesagt.some(t => /^Als Nächstes .* zum Werk\.$/.test(t))).toBe(true); expect(gesagt.some(t => t === 'Lass erst Uhu auf das Werk schießen.')).toBe(true);
    expect(gedrueckt).toBeGreaterThan(3); expect(gedrueckt).toBeLessThan(25);
    expect(gebraucht, 'wer in Not ist, geht vor').toBeGreaterThan(10);
    expect(l.nachPlan().ok, 'am Ende gibt es nichts mehr zu tun').toBe(false);
  });

  it('der Plan schweigt für den, der hält oder den General führen lässt', () => {
    const l = im(1); expect([l.naechstes(), l.planpfeil()]).toEqual([null, []]);
    const m = im(0), [mx, my] = m.planmitte()!; expect(mx).toBeGreaterThan(30); expect(my).toBeLessThan(16); expect(m.planpfeil().length).toBeGreaterThan(5); m.setzeGeneral(true); expect([m.naechstes(), m.planpfeil(), m.planmitte()]).toEqual([null, [], null]);
  });

  it('warnt vor allem anderen, wenn die Brücke gleich fliegt', () => {
    for (let start = 1; start < 40; start++) {
      const l = im(1, start);
      for (let i = 0; i < DAUER * 4 && l.phase !== 'ende' && sprengungIn(l.k) === null; i++) { if (l.frage) l.antworte(l.frage.art === 'sprengen'); l.vergehe(0.25); }
      if (sprengungIn(l.k) === null) continue;
      l.alle(); l.druecke('vorruecken'); expect(leitzeile(l)).toMatchObject({ eilt: true }); expect(leitzeile(l)!.zeile[0]).toMatch(/^Die Brücke fliegt in \d+ Sekunden/);
      return;
    }
    throw new Error('In 40 Gefechten wurde nie gesprengt.');
  });

  it('auf der Zeitleiste liegt nie Schrift über Schrift', () => {
    for (const wir of SEITEN) for (const breite of [1024, 1440]) {
      const l = im(wir, 2); l.setzeGeneral(true); zuEnde(l);
      const m = zeitmarken(l, breite, 8); expect(m.length).toBeGreaterThan(0);
      const von = (x: typeof m[number]): number => x.bei * breite - (x.links ? (x.text.length + 4) * 8 : 0), bis = (x: typeof m[number]): number => x.bei * breite + (x.links || x.knapp ? 16 : (x.text.length + 4) * 8), da = m.filter(x => !x.knapp).sort((a, b) => von(a) - von(b));
      da.forEach((x, i) => { expect(von(x)).toBeGreaterThanOrEqual(i ? bis(da[i - 1]) - 16 : 0); expect(x.links ? x.bei * breite : bis(x)).toBeLessThanOrEqual(breite); });
      expect(m.filter(x => ['genommen', 'gesprengt'].includes(x.art) && x.knapp).length).toBeLessThanOrEqual(1);
    }
  });
  it('was einmal auf der Zeitleiste steht, verschwindet nicht, nur weil die Uhr weiterläuft', () => {
    const l = im(0, 3); l.setzeGeneral(true); let vorher: string[] = [], weg = 0;
    for (let i = 0; l.phase === 'gefecht'; i++) {
      if (l.frage) l.antworte(false);
      const m = zeitmarken(l, 1440, 8), jetzt = m.filter(x => !x.knapp).map(x => x.sekunde + x.text);
      weg += vorher.filter(x => !jetzt.includes(x)).length; vorher = jetzt; l.vergehe(0.25);
    }
    expect(vorher.length).toBeGreaterThan(2); expect(weg).toBeLessThanOrEqual(2);
  });
});

describe('Funk', () => {
  it('legt höchstens zwei Zettel hin, Wichtiges zuerst und nie schneller als alle vier Sekunden', () => {
    const f = new Funktisch(); for (const [t, r] of [['c', 9], ['a', 1], ['b', 5]] as const) f.kommt(spruch(t, r));
    const kam: [number, string][] = []; for (let s = 0; s < 14; s += 0.25) { const n = f.vergehe(0.25); if (n) kam.push([s, n.text]); expect(f.zettel.length).toBeLessThanOrEqual(FUNKREGEL.zugleich); }
    expect(kam.map(k => k[1])).toEqual(['a', 'b', 'c']); expect(kam[1][0] - kam[0][0]).toBeGreaterThanOrEqual(FUNKREGEL.abstand);
  });
  it('wirft Veraltetes weg und sagt nichts doppelt', () => {
    const f = new Funktisch(); f.kommt(spruch('a', 1)); f.vergehe(0.25); f.kommt(spruch('a', 1)); f.kommt(spruch('alt', 9)); f.kommt(spruch('b', 1)); f.kommt(spruch('c', 2));
    const kam: string[] = []; for (let s = 0; s < 30; s += 0.25) { const n = f.vergehe(0.25); if (n) kam.push(n.text); }
    expect(kam).toEqual(['b', 'c']); expect(f.zettel).toEqual([]);
  });
});

describe('Geräusche', () => {
  const nah = () => ({ seite: 0, fern: 0.2 });
  it('werden auch im dichtesten Feuer kein Geknatter', () => {
    const w = new Klangwahl(), salve = (i: number): Ereignis => ({ art: 'salve', womit: i % 3 ? 'infanterie' : 'panzer', wo: [i, 0], auf: [0, 0], deine: true }), viele: Ereignis[] = [...Array.from({ length: 10 }, (_, i) => salve(i)), { art: 'einschlag', wo: [1, 1] }, { art: 'einsturz', was: 'haus', nr: 1, wo: [1, 1] }];
    const zeiten: number[] = []; for (let t = 0; t < 20; t += SCHRITT) for (const _ of w.waehle(viele, t, nah)) zeiten.push(t);
    for (let t = 0; t < 19; t++) expect(zeiten.filter(z => z >= t && z < t + 1).length).toBeLessThanOrEqual(KLANGREGEL.jeSekunde + 1);
  });
  it('verraten nicht, woher ungesehene Geschütze feuern', () => {
    const [k] = new Klangwahl().waehle([{ art: 'abschuss', wo: null, deine: false }], 0, () => { throw new Error('nach dem Ort gefragt'); });
    expect(k).toMatchObject({ was: 'geschuetz', seite: 0, fern: 1 });
  });
  it('Jubel gibt es nur nach einem Sieg, bei dem in der Stadt niemand umkam', () => {
    const bei = (gewonnen: boolean, opfer: number): boolean => jubelt({ gewonnen, preis: { ruinen: 0, beschaedigt: 0, opfer, saetze: ['', ''] } });
    expect([bei(true, 0), bei(true, 1), bei(true, 80), bei(false, 0), jubelt(null)]).toEqual([true, false, false, false, false]);
  });
  it('nur der Zug pfeift', () => { expect(['entsatz', 'keinZug', 'genommen', 'gesehen'].map(funkklang)).toEqual(['pfiff', 'pfiff', 'funk', 'funk']); });
});

/* ---------- Maus und Tasten an einem flachen Bild: zehn Bildpunkte je Feld ---------- */

class Ding extends EventTarget { classList = { toggle: () => {}, remove: () => {} }; clientWidth = 600; clientHeight = 440; blur() {} setPointerCapture() {} matches() { return false; } getBoundingClientRect() { return { x: 0, y: 0 }; } closest() { return null; } }
function tisch(wir: Seite, stelltAuf = false) {
  const fenster = new EventTarget();
  vi.stubGlobal('addEventListener', fenster.addEventListener.bind(fenster)); vi.stubGlobal('HTMLElement', Ding); vi.stubGlobal('HTMLButtonElement', class {}); vi.stubGlobal('document', { activeElement: null });
  const lauf = new Gefechtslauf(7, wir); if (stelltAuf) lauf.stelleAuf(); else lauf.beginne();
  const feld = new Ding(), getan: unknown[] = [], geschoben: number[][] = [], ende = new AbortController(), alleV = () => lauf.eigene();
  const g = {
    lauf, feld, wurzel: new Ding(), gesperrt: false, maus: null, richtung: [0, 0], zieht: null, rahmen: null, leisten: { karte: new Ding(), ortAufKarte: (x: number, y: number) => [x, y] },
    buehne: {
      treffer: (x: number, y: number) => { const ort: Punkt = [x / 10, y / 10], v = alleV().find(e => Math.hypot(e.lage[0] - ort[0], e.lage[1] - ort[1]) < 0.7), s = lauf.stadt.stellen.find(e => e.felder.some(p => Math.hypot(p[0] - ort[0], p[1] - ort[1]) < 0.7)); return { feld: lauf.feld(ort), ort, verband: v?.nr ?? null, stelle: s?.nr ?? null }; },
      imRahmen: ([x, y, b, h]: number[]) => alleV().filter(v => v.lage[0] * 10 >= x && v.lage[0] * 10 <= x + b && v.lage[1] * 10 >= y && v.lage[1] * 10 <= y + h).map(v => v.nr),
      blick: { schiebe: (...a: number[]) => geschoben.push(a), drehe: (d: number) => geschoben.push([d]), zoome: () => {}, fahreZu: (p: number[]) => geschoben.push(p) },
    },
    zielfeld: (t: { feld: number }) => t.feld, imFeld: (p: Punkt) => p, zeigeAn: () => {}, gelenkt: () => {}, folgeMarke: () => {},
    schicke: (f: number) => getan.push(['schicke', [...lauf.auswahl], f]), stelleHin: (n: number, f: number) => getan.push(['stelle', n, f]), stelleBarrikade: (n: number, f: number) => getan.push(['barrikade', n, f]), klickeBoden: () => getan.push(['boden']), tue: (h: unknown) => getan.push(h),
  };
  richteEingabeEin(g as unknown as Gefecht, ende.signal);
  const maus = (art: string, [x, y]: Punkt, mehr = {}): void => { feld.dispatchEvent(Object.assign(new Event(art), { clientX: x * 10, clientY: y * 10, button: 0, pointerId: 1, shiftKey: false, ...mehr })); };
  const taste = (key: string, code = '', art = 'keydown'): boolean => { const e = Object.assign(new Event(art, { cancelable: true }), { key, code, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, repeat: false }); fenster.dispatchEvent(e); return e.defaultPrevented; };
  return { lauf, g, getan, geschoben, ende, maus, taste, klick: (p: Punkt, mehr = {}) => { maus('pointerdown', p, mehr); maus('pointerup', p, mehr); }, zieh: (a: Punkt, b: Punkt, mehr = {}) => { maus('pointerdown', a, mehr); maus('pointermove', [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], mehr); maus('pointermove', b, mehr); maus('pointerup', b, mehr); } };
}
const FREI: Punkt = [55.2, 40.3];

describe('Maus', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('Klick wählt, mit Umschalt kommt einer dazu, ein Klick ins Leere wird weitergereicht', () => {
    const t = tisch(0), [a, b] = t.lauf.eigene();
    t.klick(a.lage); expect(t.lauf.auswahl).toEqual([a.nr]); t.klick(b.lage, { shiftKey: true }); expect(t.lauf.auswahl).toEqual([a.nr, b.nr]);
    t.klick(b.lage, { shiftKey: true }); expect(t.lauf.auswahl).toEqual([a.nr]); t.klick(FREI); expect(t.getan).toEqual([['boden']]);
  });
  it('Ziehen auf freiem Boden rahmt ein, Ziehen vom Verband schickt ihn los', () => {
    const t = tisch(0), [a] = t.lauf.eigene();
    t.zieh([0.2, 0.2], [59, 20]); expect(t.lauf.auswahl).toHaveLength(6);
    t.lauf.waehle([]); t.zieh(a.lage, FREI); expect(t.lauf.auswahl).toEqual([a.nr]); expect(t.getan).toEqual([['schicke', [a.nr], t.lauf.feld(FREI)]]); expect([t.g.zieht, t.g.rahmen]).toEqual([null, null]);
  });
  it('wer einen von mehreren Gewählten zieht, schickt alle', () => { const t = tisch(0), [a, b] = t.lauf.eigene(); t.lauf.waehle([a.nr, b.nr]); t.zieh(a.lage, FREI); expect(t.getan).toEqual([['schicke', [a.nr, b.nr], t.lauf.feld(FREI)]]); });
  it('nur mit links: Verband, Befehl, Ziel', () => { const t = tisch(0), [a, b] = t.lauf.eigene(); t.klick(a.lage); t.lauf.druecke('umgehen'); t.klick(b.lage); expect(t.lauf.auswahl).toEqual([a.nr]); expect(t.getan).toEqual([['schicke', [a.nr], t.lauf.feld(b.lage)]]); });
  it('rechts kurz ist das Ziel, rechts gezogen schiebt, mit Umschalt dreht es', () => {
    const t = tisch(0), [a] = t.lauf.eigene(); t.klick(FREI, { button: 2 }); expect(t.getan).toEqual([]);
    t.lauf.waehle([a.nr]); t.klick(FREI, { button: 2 }); expect(t.getan).toHaveLength(1);
    t.zieh(FREI, [50, 40], { button: 2 }); expect(t.getan).toHaveLength(1); expect(t.geschoben.reduce((n, p) => n + p[0], 0), 'Die Karte folgt der Hand nach links, der Blick geht nach rechts.').toBeGreaterThan(0);
    t.geschoben.length = 0; t.zieh(FREI, [50, 40], { button: 2, shiftKey: true }); expect(t.geschoben.every(p => p.length === 1)).toBe(true);
  });
  it('in der Aufstellung werden Verbände und Barrikaden gezogen', () => {
    const t = tisch(1, true), [a] = t.lauf.eigene(), { stelle } = t.lauf.barrikaden()[1], ort = t.lauf.stadt.stellen[stelle].felder[0];
    t.zieh(a.lage, FREI); t.zieh(ort, FREI); expect(t.getan).toEqual([['stelle', a.nr, t.lauf.feld(FREI)], ['barrikade', 1, t.lauf.feld(FREI)]]);
  });
  it('ein abgebrochener Griff und ein offenes Blatt lösen nichts aus', () => {
    const t = tisch(0), [a] = t.lauf.eigene(); t.maus('pointerdown', a.lage); t.maus('pointermove', FREI); t.maus('pointercancel', FREI); expect([t.getan, t.g.zieht]).toEqual([[], null]);
    t.g.gesperrt = true; t.klick(FREI); expect(t.taste(' ')).toBe(false); expect(t.getan).toEqual([]);
  });
});

describe('Tasten im Gefecht', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it('Pfeile schieben die Karte, mit offenem Befehl wandert das Ziel', () => {
    const t = tisch(0); t.taste('ArrowUp', 'ArrowUp'); expect(t.g.richtung).toEqual([0, -1]); t.taste('ArrowUp', 'ArrowUp', 'keyup'); expect(t.g.richtung).toEqual([0, 0]);
    t.lauf.waehle([0]); t.lauf.druecke('vorruecken'); t.taste('ArrowDown', 'ArrowDown'); expect(t.lauf.marke).toBeGreaterThanOrEqual(0); expect(t.g.richtung).toEqual([0, 0]);
    t.taste('w', 'KeyW'); expect(t.g.richtung, 'WASD schiebt immer').toEqual([0, -1]);
  });
  it('nach dem Ende hört keine Taste mehr zu', () => { const t = tisch(0); expect(t.taste('g')).toBe(true); t.ende.abort(); expect(t.taste('g')).toBe(false); expect(t.getan).toEqual([{ art: 'general' }]); });
});

describe('Texte und Grenzen', () => {
  const alleTexte = (x: unknown): string[] => typeof x === 'string' ? [x] : typeof x === 'function' ? SEITEN.map(s => (x as (s: Seite) => string)(s)) : x && typeof x === 'object' ? Object.values(x).flatMap(alleTexte) : [];
  it('sind kurz, geduzt und ohne Gedankenstriche', () => {
    const liste = alleTexte({ ...texte }); expect(liste.length).toBeGreaterThan(90);
    for (const t of liste) { expect(t, t).not.toMatch(/[–—]| - |\.\.\.|[!?]{2}/); expect(t, t).not.toMatch(/\b(Sie|Ihnen|Ihre?[nmrs]?)\b/); expect(t.length, t).toBeLessThanOrEqual(130); }
    expect(new Set(liste.flatMap(t => t.match(/\{\w+\}/g) ?? []))).toEqual(new Set(['{g}', '{v}', '{b}', '{n}', '{m}', '{s}', '{alle}']));
  });
  it('die Bedienung liest nur schlachtsicht und sieht nie an der eigenen Seite vorbei', () => {
    for (const d of readdirSync('src/oberflaeche/gefecht').filter(n => n.endsWith('.ts'))) {
      const q = readFileSync(`src/oberflaeche/gefecht/${d}`, 'utf8');
      expect(q, d).not.toMatch(/from '[./]*\/(logik|werte)\//);
      expect(q, d).not.toMatch(/\bk\.(verbaende|gesehen|meldungen|barrikaden|granaten|einstuerze|haeuser|besitzer|anteil|wende|bruecke|buch)\b/);
      for (const [, seite] of q.matchAll(/generaele\[([^\]]+)\]/g)) expect(seite, d).toBe('this.wir');
    }
  });
  it('das Gefecht lädt erst, wenn es beginnt', () => {
    for (const d of ['leitstand.ts', 'menue.ts', 'eingabe.ts', 'gefecht/tor.ts']) expect(readFileSync(`src/oberflaeche/${d}`, 'utf8').replace(/import type .*/g, ''), d).not.toMatch(d.startsWith('gefecht/') ? /from '[./]*(\w+\/schlacht\/)?(gefecht|leiste|blatt|schlachtbuehne)'/ : /from '[./]*(gefecht|\w+\/schlacht)\/(gefecht|leiste|blatt|schlachtbuehne)'/);
    expect(readFileSync('src/oberflaeche/gefecht/tor.ts', 'utf8')).toContain("await import('./gefecht')");
  });
  it.each([0, 1] as const)('der General sagt kurz an, was er vorhat, und schweigt dazwischen (Seite %i)', wir => {
    const l = im(wir, 3), gesagt: string[] = []; l.setzeGeneral(true); let da = 0, n = 0;
    for (; l.phase === 'gefecht'; n++) {
      if (l.frage) l.antworte(false);
      const r = leitzeile(l); if (r && !r.eilt) { da++; if (gesagt.at(-1) !== r.zeile.join(' ')) gesagt.push(r.zeile.join(' ')); }
      l.vergehe(0.25);
    }
    expect(gesagt.slice(0, 2)).toEqual(['Rettensteiner führt. Du kannst jederzeit eingreifen.', wir ? 'Rettensteiner: Alle bleiben auf ihren Posten.' : 'Rettensteiner: Alle zum Hafen.']);
    expect(gesagt.length).toBeGreaterThan(4); expect(da / n, 'die Zeile steht nicht das ganze Gefecht').toBeLessThan(0.4);
    expect(gesagt.join()).not.toMatch(/undefined|\{/); expect(l.gefuehrt).toBeCloseTo(l.sekunden, 0);
  });
  it('wer zuschaut, sieht den Kampf und nicht die Artillerie weit dahinter', () => {
    const l = im(0, 3), d = (a: Punkt, b: Punkt): number => Math.hypot(a[0] - b[0], a[1] - b[1]); l.setzeGeneral(true); let mitte: Punkt = [28, 12], kampf = 0, dabei = 0;
    for (let i = 0; l.phase === 'gefecht'; i++) {
      if (l.frage) l.antworte(false);
      if (i % 28 === 0) {
        const alle = verbandsansichten(l.k, 0), wo = brennpunkt(alle, mitte), eigene = alle.filter(v => v.deiner && v.art !== 'artillerie' && (v.feuertAuf || v.unterBeschuss));
        if (wo) mitte = wo;
        if (eigene.length) { kampf++; if (eigene.filter(v => d(v.lage, mitte) <= 9).length * 2 >= eigene.length) dabei++; }
      }
      l.vergehe(0.25);
    }
    expect(kampf).toBeGreaterThan(15); expect(dabei / kampf).toBeGreaterThan(0.85);
  });
  it('zeigt in der Aufstellung die Wege des Plans über Straßen und Brücke, nicht quer durch Fluss und Häuser', () => {
    const l = new Gefechtslauf(3, 0), { orte } = l.stadt;
    for (const [plan, ueber, n] of [['aussen', ['hafen', 'werk', 'halle', 'dom'], 1], ['bruecke', ['brueckenkopf', 'dom'], 1], ['zange', ['brueckenkopf', 'dom'], 2]] as const) {
      l.nimmPlan(plan); const wege = l.planwege(); expect(wege).toHaveLength(n);
      for (const o of ueber) expect(wege[0].some(p => p[0] === orte[o][0] && p[1] === orte[o][1]), `${plan} über ${o}`).toBe(true);
      for (const w of wege) w.forEach((p, i) => { expect(l.stadt.zeilen[p[1]][p[0]]).not.toBe('~'); if (i) expect(Math.max(Math.abs(p[0] - w[i - 1][0]), Math.abs(p[1] - w[i - 1][1]))).toBe(1); });
    }
    expect(new Gefechtslauf(3, 1).planwege()).toEqual([]);
  });
  it('ein aufgegebenes Gefecht endet sofort und ohne Gründe', () => { const l = im(0); befiehl(l.k, 0, { art: 'aufgeben' }); expect([l.phase, schlussbericht(l.k, 0)!.gruende]).toEqual(['ende', []]); });
});
