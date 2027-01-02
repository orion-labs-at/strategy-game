import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { STUFEN } from '../src/ansicht/grafikstufen';
import { aufzuege, Leben, redegroesse, type Aufzug } from '../src/ansicht/leben';
import { Relief } from '../src/ansicht/relief';
import { PODEST, podest } from '../src/ansicht/satiremodelle';
import { kundgebung } from '../src/gegnersicht';
import { geltende, kuriosstand, umzug } from '../src/kuriosesicht';
import { fuehreAus, hoehepunktVon, neuePartie, profilVon, schritteProMonat, vereinsort, type Partie } from '../src/logik';
import type { Buero } from '../src/oberflaeche/buero/blatt';
import { Wahlkampf } from '../src/oberflaeche/buero/wahlkampf';
import { fasseZusammen } from '../src/oberflaeche/depeschen';
import { gegnerbild } from '../src/oberflaeche/portraet';
import { istNachricht, naechsteAusgabe } from '../src/oberflaeche/titelblatt';
import { neuesSpiel, type Gegenkandidat, type Kundgebung, type Spiel } from '../src/schnittstelle';
import { GEGNERRAHMEN } from '../src/werte/gegnertexte';
import { VEREINSLISTE } from '../src/werte/vereine';

/** Gerade so viel Seite, dass sich die Bauteile zusammensetzen und lesen lassen */
class Knoten {
  readonly merkmale: Record<string, string> = {}; readonly kinder: (Knoten | string)[] = []; innerHTML = ''; onclick?: () => void;
  constructor(readonly name: string) {}
  setAttribute(k: string, v: string): void { this.merkmale[k] = v; }
  append(...k: (Knoten | string)[]): void { this.kinder.push(...k); }
  cloneNode(): Knoten { const k = new Knoten(this.name); Object.assign(k.merkmale, this.merkmale); k.innerHTML = this.innerHTML; return k; }
  get text(): string { return this.kinder.map(k => typeof k === 'string' ? k : k.text).join(' '); }
  alle(passt: (k: Knoten) => boolean): Knoten[] { return [...passt(this) ? [this] : [], ...this.kinder.flatMap(k => typeof k === 'string' ? [] : k.alle(passt))]; }
  merk(m: string): Knoten[] { return this.alle(k => k.merkmale['data-merk'] === m); }
}
beforeAll(() => { vi.stubGlobal('document', { createElement: (n: string) => new Knoten(n), createElementNS: (_: string, n: string) => new Knoten(n), querySelector: () => null }); });

const PARTEIEN = ['arbeiterpartei', 'hofbund', 'wirtschaft'] as const;
describe('Porträts', () => {
  it('drei Figuren, zwei Launen, sechs verschiedene Bilder, und keins bringt eine Kennung doppelt auf die Seite', () => {
    const bilder = PARTEIEN.flatMap(p => (['zuversichtlich', 'geknickt'] as const).map(l => gegnerbild(p, l) as unknown as Knoten));
    expect(new Set(bilder.map(b => b.innerHTML)).size).toBe(6);
    expect(new Set(bilder.map(b => b.merkmale['data-fest'])).size).toBe(6);
    for (const b of bilder) { expect(b.innerHTML).not.toMatch(/ id=|url\(|undefined|NaN/); expect(b.merkmale['aria-hidden']).toBe('true'); }
  });
  it('mit Namen wird es ein Bild zum Vorlesen', () => { expect((gegnerbild('hofbund', 'geknickt', 'Vitus Weidacher') as unknown as Knoten).merkmale).toMatchObject({ role: 'img', 'aria-label': 'Vitus Weidacher' }); });
});

describe('Reiter Wahlkampf', () => {
  /** Das Blatt, dazu eine Liste, wohin seine Knöpfe führen */
  function blatt(spiel: Spiel, g: Gegenkandidat): { seite: Knoten; wege: unknown[][]; neu(): Knoten } {
    const wege: unknown[][] = [], merke = (was: string) => (...a: unknown[]): boolean => { wege.push([was, ...a]); return true; };
    const leitstand = { gegner: g, karte: spiel.karte(), lage: spiel.lage(), zeigeBezirk: merke('bezirk'), zeigeRat: merke('rat') };
    const w = new Wahlkampf({ leitstand, politik: spiel.politik(), tue: merke('tue'), besuche: merke('besuche'), schlageAuf: merke('blatt'), neu: merke('neu') } as unknown as Buero);
    const zeige = (): Knoten => w.zeige() as unknown as Knoten;
    return { seite: zeige(), wege, neu: zeige };
  }

  it('zeigt jeden Monat bis zur Wahl ganze Sätze, und jeder Knopf führt irgendwohin', { timeout: 60_000 }, () => {
    const spiel = neuesSpiel(1227);
    let blaetter = 0;
    for (let m = 0; m < 30; m++) {
      for (const nuechtern of [false, true]) {
        const g = spiel.gegner(nuechtern);
        if (!g) continue;
        blaetter++;
        const { seite, wege, neu } = blatt(spiel, g), zettel = seite.merk('zettel')[0].kinder as Knoten[];
        expect(seite.text).not.toMatch(/undefined|NaN|null|[–—{}]/);
        expect(zettel.length).toBe(g.vorwuerfe.length);
        expect(zettel.length).toBeLessThanOrEqual(3);
        expect(seite.merk('ruhe').length > 0).toBe(g.schonzeit && g.vorwuerfe.some(v => !v.stempel && v.art !== 'kurios'));
        for (const k of seite.alle(k => k.name === 'button' && !('disabled' in k.merkmale))) { const n = wege.length; k.onclick!(); expect(wege.length, k.text).toBe(n + 1); }
        // Was man zählen kann, behebt man auf der Karte: dorthin, nicht auf ein Blatt mit Zahlen.
        expect(wege.filter(w => w[0] === 'bezirk').length).toBe(g.vorwuerfe.filter(v => v.balken && v.ziel?.art === 'staat').length);
        expect(wege.filter(w => w[0] === 'rat').length).toBe(g.vorwuerfe.filter(v => v.ziel && !(v.balken && v.ziel.art === 'staat')).length);
        // Die Rechnung ist jetzt aufgeklappt und geht auf.
        const posten = neu().merk('posten').flatMap(p => p.kinder as Knoten[]).map(z => Number((z.kinder[1] as Knoten).text.replace('−', '').replace(',', '.')));
        expect(Math.round(posten.reduce((n, x) => n + x, 0) * 10)).toBe(Math.round(g.punkte * 10));
      }
      for (let i = 0; i < 96; i++) spiel.vergehe(0.25);
    }
    expect(blaetter).toBeGreaterThan(20);
  });

  it('Erledigtes trägt einen Stempel und weder Knopf noch Balken', () => {
    const spiel = neuesSpiel(1227);
    for (let i = 0; i < 96 * 19; i++) spiel.vergehe(0.25);
    const g = spiel.gegner(false)!, [v] = g.vorwuerfe;
    const { seite } = blatt(spiel, { ...g, vorwuerfe: [{ ...v, stempel: 'Erledigt', ziel: null, balken: null, loesung: '', punkte: 0 }] }), [z] = seite.merk('zettel')[0].kinder as Knoten[];
    expect(z.merkmale.class).toBe('bu-vorwurf weg');
    expect(z.text).toMatch(/Erledigt$/);
    expect(z.alle(k => k.name === 'button')).toEqual([]);
  });

  it('hat Schürkamp gerade geredet, führt der Knopf dorthin, und die nächste Rede steht darunter', () => {
    const spiel = neuesSpiel(1227);
    for (let i = 0; i < 96 * 19; i++) spiel.vergehe(0.25);
    const g = spiel.gegner(false)!, termin = { bezirk: 0, ort: 'Rheinland', datum: 'März 1952', in: 0, danach: 'Danach: Bayern, April 1952', heute: 9, spaeter: 5, problem: null };
    const { seite, wege } = blatt(spiel, { ...g, naechste: termin }), [karte] = seite.merk('naechste'), [knopf] = karte.merk('fahrt');
    expect(karte.text).toMatch(/^Rede von Schürkamp im Rheinland, März 1952 +Fahr noch diesen Monat hin, .+ Danach: Bayern, April 1952$/);
    expect(knopf.text).toBe('Hinfahren: Rheinland (25 Geld)');
    knopf.onclick!();
    expect(wege).toEqual([['besuche', 0, 'Rheinland']]);
    expect(blatt(spiel, { ...g, naechste: { ...termin, in: 1, danach: null } }).seite.merk('naechste')[0].text).toMatch(/^Nächste Rede: Rheinland, März 1952 +Bist du im Monat davor oder danach dort/);
  });

  it('sagt vorher und nachher, was es bringt, das Versprechen selbst zu beschließen', () => {
    const spiel = neuesSpiel(1227);
    for (let i = 0; i < 96 * 23 && !spiel.gegner(false)?.versprechen; i++) spiel.vergehe(0.25);
    const g = spiel.gegner(false)!, v = g.versprechen!, zeige = (mehr: Partial<typeof v>): Knoten => blatt(spiel, { ...g, versprechen: { ...v, problem: null, ...mehr } }).seite.merk('versprechen')[0];
    expect(v.folge).toMatch(/^Gilt es vor der Wahl, wirken (seine|ihre) Reden nur noch halb\.$/);
    expect(zeige({}).text).toContain(v.folge);
    const da = zeige({ uebernommen: true, folge: 'Halb.' });
    expect(da.text).toMatch(/Halb\. +Übernommen$/);
    expect(da.alle(k => k.name === 'button')).toEqual([]);
  });
});

describe('Zeitung und Meldungen am Rand', () => {
  it('eine ungelesene Ausgabe über die Gegenseite kommt vor allem anderen, aber nicht Monate später', () => {
    const alle = [{ nr: 9, monat: 20, art: 'entscheidung' }, { nr: 7, monat: 20, art: 'gegnerAntritt' }, { nr: 5, monat: 19, art: 'besuch' }], nr = (gezeigt: number, monat = 20): number | undefined => naechsteAusgabe(alle, gezeigt, monat)?.nr;
    expect([nr(5), nr(7), nr(9), nr(5, 21), nr(5, 22)]).toEqual([7, 9, undefined, 7, undefined]);
    expect(naechsteAusgabe([{ nr: 9, monat: 28, art: 'steuerGut' }, { nr: 8, monat: 28, art: 'duellGut' }], 5, 28)?.nr, 'das Radioduell auch').toBe(8);
    expect(['entscheidung', 'gegnerRede', 'duellGeprueft', 'besuch'].map(art => istNachricht({ art }))).toEqual([true, true, true, false]);
  });

  it('gleiche Meldungen mit Ort sind ein Streifen, alles andere bleibt einzeln', () => {
    const m = (text: string, feld = -1): { text: string; feld: number } => ({ text, feld });
    expect(fasseZusammen([m('Wohnhaus fertig.', 3), m('Beschlossen: Filterpflicht.'), m('Wohnhaus fertig.', 8), m('Du warst da.'), m('Du warst da.'), m('Wohnhaus fertig.', 5)]).map(x => [x.text, x.feld, x.mal]))
      .toEqual([['Beschlossen: Filterpflicht.', -1, 1], ['Du warst da.', -1, 1], ['Du warst da.', -1, 1], ['Wohnhaus fertig.', 5, 3]]);
  });
});

describe('Kundgebung auf der Karte', () => {
  const karte = neuesSpiel(7).karte(), relief = new Relief(karte), n = karte.breite, feld = 40 * n + 30, frei = (): boolean => false;
  const lage = (zustimmung: number): Parameters<typeof aufzuege>[0] => ({ gebaeude: [{ typ: 'sitz', x: 16, y: 33 }], staat: { zustimmung, unruhe: false } }) as never;
  const rede = (mehr: Partial<Kundgebung> = {}): Kundgebung => ({ partei: 'arbeiterpartei', feld, bezirk: 1, leer: false, schild: false, aufschrift: '', blase: '', fahnen: true, hund: false, ...mehr });
  const KOMMT = rede({ schild: true }), VOLL = rede(), LEER = rede({ leer: true, hund: true });
  const zuege = (r: Kundgebung | null, leben = 1, zustimmung = 80, weicht: (f: number) => boolean = frei): Aufzug[] => aufzuege(lage(zustimmung), karte, null, leben, weicht, r);
  /** Zeichnet und gibt die Orte aller Figuren zurück */
  const zeichne = (l: Leben, a: readonly Aufzug[], uhr = 2, nacht = 0): string[] => {
    l.zeichne([], [], 0, 0, a, uhr, nacht, 1);
    const m = new Matrix4(), v = new Vector3();
    return l.gruppe.children.flatMap(o => o instanceof InstancedMesh ? Array.from({ length: o.count }, (_, i) => { o.getMatrixAt(i, m); return v.setFromMatrixPosition(m).toArray().map(x => x.toFixed(4)).join(); }) : []);
  };
  const stuecke = (l: Leben): Mesh[] => l.gruppe.children.filter((o): o is Mesh => o instanceof Mesh && !(o instanceof InstancedMesh));

  it('erst ein leeres Podest, dann ein voller Platz, oder vier Leute', () => {
    expect([KOMMT, VOLL, LEER].map(r => zuege(r)[0].zahl)).toEqual([0, 19, 4]);
    expect(redegroesse(VOLL)).toBeGreaterThanOrEqual(14);
    expect(redegroesse(VOLL)).toBeLessThanOrEqual(20);
    for (const { leben } of Object.values(STUFEN)) { expect(zuege(VOLL, leben)[0].zahl).toBe(Math.round(19 * leben)); expect(zuege(LEER, leben)[0].zahl).toBe(4); }
    expect(zuege(null)).toEqual([]);
  });

  it('nicht neben echten Demonstranten und nicht, wo gerade gebaut werden kann', () => {
    const nah = rede({ feld: 32 * n + 13 });
    expect(zuege(nah).map(a => a.form)).toEqual(['kundgebung']);
    expect(zuege(nah, 1, 30).map(a => a.form)).toEqual(['menge']);
    expect(zuege(VOLL, 1, 30).map(a => a.form)).toEqual(['menge', 'kundgebung']);
    expect(zuege(VOLL, 1, 80, f => f === feld)).toEqual([]);
  });

  it('alle bleiben auf ihrem Feld, und steht die Uhr, steht jeder still', () => {
    for (const r of [KOMMT, VOLL, LEER]) {
      const l = new Leben(relief, '#c0392b'), a = zuege(r), erst = zeichne(l, a);
      for (const ort of erst) { const [x, , y] = ort.split(',').map(Number); expect(Math.abs(x - 30)).toBeLessThan(0.5); expect(Math.abs(y - 40)).toBeLessThan(0.5); }
      expect(erst.length).toBe(a[0].zahl * 3);
      expect(zeichne(l, a)).toEqual(erst);
      if (r === VOLL) expect(zeichne(l, a, 3.1)).not.toEqual(erst);
      // Nachts brennt am Podest Licht, aber erst, wenn jemand redet.
      const lampen = zeichne(l, a, 2, 1).length - erst.length;
      expect([lampen, l.lichter().length]).toEqual(r === KOMMT ? [0, 0] : [2, 1]);
    }
  });

  it('jedes Podest ist ein kleines Modell auf seinem Feld, und in der Not hängen keine Fahnen', () => {
    const bilder = new Set<string>();
    for (const partei of PARTEIEN) for (const r of [KOMMT, VOLL, LEER]) {
      const g = podest({ ...r, partei }).geometrie(), ernst = podest({ ...r, partei, fahnen: false, hund: false }).geometrie();
      for (const x of [g, ernst]) x.computeBoundingBox();
      const { min, max } = g.boundingBox!;
      for (const x of [min.x, max.x, min.z, max.z]) expect(Math.abs(x), partei).toBeLessThan(0.5);
      expect(g.attributes.position.count / 3).toBeLessThan(2600);
      expect(max.y).toBeGreaterThan(PODEST.fahne.ab + PODEST.fahne.hoch);
      expect(ernst.boundingBox!.max.y).toBeLessThan(PODEST.fahne.ab);
      bilder.add([...g.attributes.color.array].map(x => x.toFixed(2)).join());
    }
    expect(bilder.size).toBe(9);
    expect(podest(LEER).geometrie().attributes.position.count).toBeGreaterThan(podest({ ...LEER, hund: false }).geometrie().attributes.position.count);
  });

  it('das Podest ist ein Einzelstück und gibt seinen Speicher frei, wenn sich etwas ändert oder es verschwindet', () => {
    const l = new Leben(relief, '#c0392b'), weg = vi.fn();
    zeichne(l, zuege(KOMMT));
    const [erstes] = stuecke(l);
    erstes.geometry.addEventListener('dispose', weg);
    zeichne(l, zuege(KOMMT), 3);
    expect([stuecke(l), weg.mock.calls.length]).toEqual([[erstes], 0]);
    zeichne(l, zuege(VOLL));
    expect([stuecke(l).length, stuecke(l)[0] === erstes, weg.mock.calls.length]).toEqual([1, false, 1]);
    stuecke(l)[0].geometry.addEventListener('dispose', weg);
    zeichne(l, []);
    expect([stuecke(l).length, weg.mock.calls.length]).toEqual([0, 2]);
  });

  /** Eine Partie, in der die Gegenseite in diesem Monat in diesem Bezirk redet */
  function partie(bezirk: number, monat = 26, vorher = 0): Partie {
    const p = neuePartie(7, profilVon('westdeutschland'), 'land');
    p.staaten[0].gegner = { wahl: 30, partei: 'hofbund', seit: 18, vorwuerfe: [], reise: [{ bezirk, monat }] };
    p.takt = (monat - vorher) * schritteProMonat(p);
    return p;
  }

  it('teilt sich kein Feld mit Umzügen, Spuren, Fundstücken und Easter Eggs', () => {
    let geprueft = 0;
    for (const verein of VEREINSLISTE) {
      const p = partie(0), [s] = p.staaten, { bezirk } = vereinsort(p, verein);
      s.gegner!.reise[0].bezirk = bezirk;
      s.vereine = [{ art: verein, seit: 6, stand: 80, vormonat: 78, ende: 'gross', da: 26, bezirk }];
      s.ereignis = { art: hoehepunktVon(verein), bis: 999, bezirk, ort: 'Essen', weil: [] };
      const u = umzug(p), k = kundgebung(p)!;
      expect([...u?.felder ?? [], ...geltende(p).map(x => x.feld)], verein).not.toContain(k.feld);
      geprueft += +!!u;
    }
    expect(geprueft).toBeGreaterThan(5);
  });

  it('die Blase sagt, was los ist, und ohne Scherze steht dort nichts zum Lachen', () => {
    const p = partie(1), [s] = p.staaten;
    expect(kundgebung(p)).toMatchObject({ blase: 'Weidacher spricht. Man hört ihn auch so.', fahnen: true, hund: false });
    expect(kundgebung(p, true)).toMatchObject({ blase: 'Weidacher spricht im Ruhrgebiet.', fahnen: true });
    s.gegner!.reise[0].leer = true;
    expect(kundgebung(p)).toMatchObject({ blase: GEGNERRAHMEN.blaseLeer, hund: true });
    expect(kundgebung(p, true)).toMatchObject({ blase: 'Weidacher spricht im Ruhrgebiet.', hund: false });
    s.hunger = 0.5;
    expect(kundgebung(p)).toMatchObject({ blase: 'Weidacher spricht im Ruhrgebiet.', hund: false, fahnen: false });
    expect(kundgebung(partie(1, 26, 1))).toMatchObject({ schild: true, aufschrift: 'Nächsten Monat: Weidacher', blase: 'Rede von Weidacher im Ruhrgebiet. Bist du im Monat davor oder danach dort, zieht sie nicht.' });
  });

  it('nach einem Besuch sucht die Oberfläche neu, denn der Platz ist jetzt leer', () => {
    const p = partie(1, 26, 1), vorher = kuriosstand(p);
    p.staaten[0].geld = 100;
    expect(fuehreAus(p, 0, { art: 'besuch', bezirk: 1 }).ok).toBe(true);
    expect(kuriosstand(p)).not.toBe(vorher);
    expect(kundgebung(p)).toMatchObject({ leer: true, blase: GEGNERRAHMEN.schonDa });
  });
});
