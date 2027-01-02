import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bilanz, dauerwort, FELDZUGSMENUE, gefechtFuer, gefechtsfolge, gefechtsmoment, GEFECHTSWORTE, gelegenheit, GENERALSNAMEN, haltevorschau, KRIEGSWORTE, kriegsbild, kriegsfaden, kriegsfrage, kriegsleiste, kriegsstube, tisch, vorschau } from '../src/feldzugsicht';
import { alsText, fuehreAus, neuePartie, profilVon, type Kriegsbefehl, type Partie } from '../src/logik';
import { antworten, laufe, schlachtort, type Feldzug } from '../src/logik/feldzug';
import { beginneKrieg } from '../src/logik/krieg';
import { bilanzblatt } from '../src/oberflaeche/feldzug/bilanzblatt';
import { Feldzugseinsatz } from '../src/oberflaeche/feldzug/einsatz';
import { danachblatt, davorblatt } from '../src/oberflaeche/feldzug/gefechtsblatt';
import { generalskarte, type Kartenstand } from '../src/oberflaeche/feldzug/generalskarte';
import { kopfbild, type Kopf } from '../src/oberflaeche/feldzug/koepfe';
import { kriegsblatt } from '../src/oberflaeche/feldzug/kriegsblatt';
import { kriegsleiste as leistenbild } from '../src/oberflaeche/feldzug/kriegsleiste';
import { Tafel } from '../src/oberflaeche/feldzug/feldzug';
import { haupttat, ortszettel, type Zettelstand } from '../src/oberflaeche/feldzug/ortszettel';
import { tischblatt } from '../src/oberflaeche/feldzug/tisch';
import type { Leitstand } from '../src/oberflaeche/leitstand';
import type { Einsatz } from '../src/oberflaeche/gefecht/einsatz';
import { Schlange } from '../src/oberflaeche/schlange';
import { befiehl as imGefecht, besprechung, neueSchlacht, schritt } from '../src/schlachtsicht';
import { fuelle, neuesSpiel } from '../src/schnittstelle';
import { Element, seite } from './seite';

beforeEach(() => { seite.body = new Element('body'); seite.activeElement = seite.body; vi.stubGlobal('document', seite); vi.stubGlobal('Element', Element); vi.stubGlobal('HTMLElement', Element); });

const start = neuePartie(7, profilVon('westdeutschland'), 'land');
const befiehl = (p: Partie, befehl: Kriegsbefehl) => fuehreAus(p, 0, { art: 'krieg', befehl });
/** Ein Krieg nur mit dem Rat der Generäle, bis `halt` zutrifft oder er vorbei ist. Am Tisch wird erst nach `monate` unterschrieben. */
function krieg(halt: (p: Partie, f: Feldzug) => boolean, unterschreibe = false): Partie {
  const p = JSON.parse(JSON.stringify(start)) as Partie, f = beginneKrieg(p); laufe(f);
  for (let i = 0; i < 6000 && !f.frieden && !halt(p, f); i++) { if (f.offen) { const a = antworten(f, 0, f.offen); befiehl(p, { art: 'antwort', frage: f.offen.id, wahl: f.offen.id === 'frieden' ? unterschreibe ? a.wahl[0] : 'weiter' : a.wahl[a.rat] } as Kriegsbefehl); } laufe(f); }
  return p;
}
const bau = (e: unknown): Element => e as Element, knopf = (e: Element, merk: string): Element => e.alle('button').find(k => k.getAttribute('data-merk') === merk)!;
/** Merkt sich, welcher Griff wie gezogen wurde. */
function griff<T extends object>(): { tu: T; rufe: unknown[][] } { const rufe: unknown[][] = []; return { rufe, tu: new Proxy({}, { get: (_, name) => (...a: unknown[]) => { rufe.push([name, ...a]); } }) as T }; }
const ruhe: Kartenstand = { offen: -1, mehr: false, wartet: null, funk: 0, ansage: '', neu: false, fehler: '' };

describe('Kriegsrat', () => {
  const p = krieg((_, f) => f.offen?.id === 'kriegsrat'), q = kriegsfrage(p)!;
  it('zeigt zwei Köpfe mit je einem Plan und höchstens drei Ziele', () => {
    const { tu, rufe } = griff<Parameters<typeof kriegsblatt>[5]>(), e = bau(kriegsblatt(q, null, q.ziele!.filter(z => z.vorgabe).map(z => z.id), true, '', tu)), plaene = e.alle('fz-plan');
    expect(plaene).toHaveLength(2); expect(plaene.every(x => x.alle('ministerbild').length === 1)).toBe(true);
    expect(q.ziele!.filter(z => z.vorgabe).length).toBeLessThanOrEqual(3);
    (plaene[1].onclick ?? plaene[1].alle('button')[0].onclick)!();
    expect(rufe.at(-1)).toEqual(['waehle', 1]);
  });
  it('sperrt das vierte Ziel und das letzte, das noch da ist', () => {
    const { tu } = griff<Parameters<typeof kriegsblatt>[5]>(), ids = q.ziele!.map(z => z.id), zu = (an: string[]) => bau(kriegsblatt(q, null, an, true, '', tu)).alle('fz-haken').map(x => x.hasAttribute('disabled') || x.getAttribute('aria-disabled') === 'true');
    expect(zu(ids.slice(0, 3))).toEqual(ids.map((_, i) => i >= 3)); expect(zu(ids.slice(0, 1))[0]).toBe(true);
  });
});

describe('Im Krieg', () => {
  const p = krieg((_, f) => !f.offen && f.takt > 60), l = kriegsleiste(p)!, lage = kriegsbild(p)!;
  const zettel = (nr: number, mehr: Partial<Zettelstand> = {}): Zettelstand => { const ort = lage.orte[nr]; return { ort, vorschau: ort.wer === 'die' ? vorschau(p, nr) : null, halt: haltevorschau(p, nr), dran: false, hier: 0, wahl: 0, da: false, waehlbar: false, fehler: '', ...mehr }; };

  it('steht der eigene Wille genau da und seiner nur geschätzt', () => {
    const text = bau(leistenbild(l, false, false, false, { tisch() {}, waren() {} })).text;
    expect(text).toContain(String(l.wir.wert)); expect(text).toContain(`${KRIEGSWORTE.leiste.wohl} ${l.die.wert}`);
  });
  it('bleibt daheim nur der Weg zurück, mit Ausrufezeichen, wenn dort etwas wartet', () => {
    const { tu, rufe } = griff<{ tisch(): void; waren(): void }>(), e = bau(leistenbild(l, true, true, false, tu));
    expect(e.alle('button')).toHaveLength(1); expect(e.text).toContain('!'); knopf(e, 'waren').onclick!(); expect(rufe).toEqual([['waren']]);
  });
  it('hat der Zettel genau einen großen Knopf, und Enter tut dasselbe', () => {
    const ziele = lage.orte.filter(o => o.wer === 'die' && !vorschau(p, o.nr).geht); expect(ziele.length).toBeGreaterThan(0);
    for (const o of ziele) {
      const { tu, rufe } = griff<Parameters<typeof ortszettel>[1]>(), z = zettel(o.nr), e = bau(ortszettel(z, tu)), haupt = e.alle('button').filter(k => ` ${k.getAttribute('class')} `.includes(' haupt '));
      expect(haupt).toHaveLength(1); expect(haupt[0].text).toContain(`Nimm ${o.name}`); haupt[0].onclick!(); haupttat(z, tu)!.tu(); expect(rufe).toEqual([['nimm'], ['nimm']]);
      expect(e.text).not.toMatch(/undefined|NaN|\{\w+\}/); expect(e.alle('fz-urteil')).toHaveLength(1);
    }
  });
  it('hat auch ein eigener Ort an der Linie einen großen Knopf: Halte ihn', () => {
    const o = lage.orte.find(x => haltevorschau(p, x.nr))!, { tu, rufe } = griff<Parameters<typeof ortszettel>[1]>(), e = bau(ortszettel(zettel(o.nr), tu));
    expect(knopf(e, 'nimm').text).toContain(`Halte ${o.name}`); expect(e.text).toContain('Hält wohl'); knopf(e, 'nimm').onclick!(); expect(rufe).toEqual([['nimm']]);
    const dran = bau(ortszettel(zettel(o.nr, { dran: true }), tu)); expect(knopf(dran, 'nimm')).toBeUndefined(); expect(knopf(dran, 'loeschen')).toBeTruthy();
    const unser = { ...lage.orte.find(x => x.wer === 'die' && !vorschau(p, x.nr).geht)!, umkaempft: true, greiftAn: 'wir' as const }, k = bau(ortszettel({ ...zettel(unser.nr), ort: unser, dran: true }, tu)); knopf(k, 'abbrechen').onclick!(); expect(rufe.at(-1)).toEqual(['abbrechen']); expect(knopf(k, 'loeschen')).toBeUndefined();
  });
  it('merkt ein Knopf vor, wofür das Geld noch fehlt', () => {
    const q = JSON.parse(JSON.stringify(p)) as Partie; q.krieg!.feldzug!.mittel[0].geld = 3; const s = kriegsstube(q)!, { tu, rufe } = griff<Parameters<typeof generalskarte>[3]>(), e = bau(generalskarte(l, { ...ruhe, mehr: true }, s, tu));
    expect(knopf(e, 'panzer').hasAttribute('disabled')).toBe(false); expect(e.text).toContain('Es fehlen'); knopf(e, 'panzer').onclick!(); expect(rufe).toEqual([['befiehl', { art: 'wunsch', was: 'panzer' }]]);
    befiehl(q, { art: 'wunsch', was: 'panzer' }); const w = kriegsstube(q)!.waffen.find(x => x.was === 'panzer')!; expect([w.wunsch, w.befehl]).toEqual([true, { art: 'wunsch', was: null }]);
    expect(e.text).toContain('Alles: Kostet einmal 4 Kriegswillen.');
  });
  it('sagt der Zettel, warum ein Ort nicht geht, statt einen Knopf ohne Wirkung zu zeigen', () => {
    for (const o of lage.orte.filter(x => x.wer === 'die')) { const v = vorschau(p, o.nr); if (!v.geht) continue; const z = zettel(o.nr); expect(haupttat(z, griff<Parameters<typeof ortszettel>[1]>().tu)).toBeNull(); expect(bau(ortszettel(z, griff<Parameters<typeof ortszettel>[1]>().tu)).text).toContain(v.geht); }
  });
  it('steht links eine Karte mit Kopf und drei Abschnitten, und „Mehr“ tauscht sie aus', () => {
    const { tu, rufe } = griff<Parameters<typeof generalskarte>[3]>(), e = bau(generalskarte(l, ruhe, null, tu));
    expect(e.alle('ministerbild')).toHaveLength(1); expect(e.alle('fz-abschnitt')).toHaveLength(l.abschnitte.length); e.alle('fz-abschnitt')[1].onclick!(); expect(rufe[0]).toEqual(['klappe', l.abschnitte[1].nr]);
    const m = bau(generalskarte(l, { ...ruhe, mehr: true }, kriegsstube(p), tu)); expect(m.alle('fz-abschnitt')).toHaveLength(0); expect(m.alle('fz-waffen')[0].alle('button')).toHaveLength(3); expect(m.text).not.toMatch(/undefined|NaN|\{\w+\}/);
  });
  it('fehlt am Tisch ohne Angebot die Unterschrift, aufstehen geht immer', () => {
    const { tu, rufe } = griff<Parameters<typeof tischblatt>[4]>(), t = tisch(p)!, e = bau(tischblatt(t, 'Polterauer', '', '', tu));
    expect(knopf(e, 'unterschreiben').hasAttribute('disabled')).toBe(!t.angebot); knopf(e, 'aufstehen').onclick!(); expect(rufe).toEqual([['steheAuf']]);
  });
  it('sagt der Tisch vorher, was ein Nein kostet, und nur weglegen kostet nichts', () => {
    const { tu, rufe } = griff<Parameters<typeof tischblatt>[4]>(), t = { ...tisch(p)!, kostet: 8 }, e = bau(tischblatt(t, 'Polterauer', 'Er will reden.', '', tu));
    expect(knopf(e, 'aufstehen').text).toContain('Kostet 8 Kriegswillen'); knopf(e, 'spaeter').onclick!(); expect(rufe).toEqual([['spaeter']]);
    expect(knopf(bau(tischblatt(t, 'Polterauer', '', '', tu)), 'aufstehen').text).not.toContain('Kostet');
    const zu = bau(tischblatt({ ...t, kostet: null }, 'Polterauer', 'Er will reden.', '', tu)); expect(knopf(zu, 'aufstehen')).toBeUndefined(); expect(zu.text).toContain('will niemand mehr kämpfen'); expect(knopf(zu, 'unterschreiben')).toBeDefined();
    const z = t.deine.find(x => x.streichbar); if (z) { knopf(e, `streichen ${z.id}`).onclick!(); expect(rufe.at(-1)).toEqual(['streiche', z.id]); }
  });
  it('heißen Zeiten Wochen oder Monate', () => { expect([dauerwort(3), dauerwort(15), dauerwort(56), dauerwort(90)]).toEqual(['eine Woche', '2 Wochen', '8 Wochen', '3 Monate']); });
});

describe('Bilanz', () => {
  const p = krieg(() => false, true), b = bilanz(p)!;
  it('beginnt mit drei Opferzahlen und hat zwei Knöpfe', () => {
    const { tu, rufe } = griff<Parameters<typeof bilanzblatt>[2]>(), e = bau(bilanzblatt(b, null, tu));
    expect(b.neu).toBe(true); expect(e.text).not.toMatch(/Sieg|undefined|NaN|\{\w+\}/); expect(e.alle('b')).toHaveLength(3);
    knopf(e, 'rueckblick').onclick!(); knopf(e, 'heim').onclick!(); expect(rufe).toEqual([['rueckblick'], ['heim']]);
  });
  it('zeigt der Rückblick jeden Monat, und die Partie bleibt dabei, wie sie ist', () => {
    const vorher = JSON.stringify(p), linien = b.verlauf.map((_, i) => JSON.stringify(kriegsbild(p, null, i)!.orte.map(o => o.wer)));
    expect(b.verlauf.length).toBeGreaterThan(3); expect(new Set(linien).size).toBeGreaterThan(1); expect(JSON.stringify(p)).toBe(vorher);
  });
});

describe('Köpfe', () => {
  it('haben Namen und drei Mienen, die verschieden aussehen', () => {
    for (const wer of Object.keys(GENERALSNAMEN) as Kopf[]) { const l = (['ruhig', 'froh', 'schlecht'] as const).map(m => bau(kopfbild(wer, m))); expect(new Set(l.map(e => e.innerHTML)).size).toBe(3); expect(l[0].getAttribute('aria-label')).toBe(GENERALSNAMEN[wer]); }
  });
});

/** Die echte Tafel an einem Leitstand, der nur das Nötigste kann */
function amTisch(p: Partie) {
  const nichts = (): void => {}, spiel = neuesSpiel(1); expect(spiel.laden(alsText(p)).ok).toBe(true);
  Object.assign(Element.prototype, { style: { setProperty: nichts }, prepend(this: Element, k: Element) { this.insertBefore(k, this.firstChild); }, offsetWidth: 0, offsetHeight: 0, offsetLeft: 0, offsetTop: 0 });
  vi.stubGlobal('matchMedia', () => ({ matches: false })); vi.stubGlobal('requestAnimationFrame', nichts); vi.stubGlobal('getComputedStyle', () => ({ fontSize: '16px' })); vi.stubGlobal('window', new Element('window')); vi.stubGlobal('HTMLButtonElement', Element);
  const wurzel = new Element('main'), platz = new Element('div'), schirm = () => ({ x: 800, y: 450, vorn: true }), l = {
    spiel, wurzel, get lage() { return spiel.lage(); }, karte: spiel.karte(), einstellungen: { anhalten: true, satire: true }, mitreden: 'normal', akte: { offen: false }, menue: { offen: false }, ende: { offen: false }, buch: { offen: false }, warum: { wert: null }, leiste: { offen: null }, get fensterOffen() { return this.gefecht.offen; }, gespeichert: 0, sichere() { this.gespeichert++; return null; }, gefecht: { offen: false, einsatz: null as Einsatz | null, beginneEinsatz(e: Einsatz) { this.offen = true; this.einsatz = e; } }, bauTyp: null, stimmung: false,
    auswahl: 0, werkwahl: null as string | null, get schautHin() { return !!this.auswahl || !!this.werkwahl; }, waehle(nr: number, werk: string | null = null) { this.auswahl = nr; this.werkwahl = werk; }, schlange: new Schlange(() => false, () => false, () => 0), ruhig: { matches: true }, maus: null, gefangen: null,
    kamera: { wohin: { x: 0, y: 0, entfernung: 30 }, dort: () => ({ aufSchirm: schirm }), aufSchirm: schirm, fahreZu: nichts, breite: 1600, hoehe: 900, massstab: 20, entfernung: 30 }, buehne: { kriegUnter: () => null }, ton: { spiele: nichts }, befiehl: spiel.befehl, tue: spiel.befehl, zeigeAn: nichts,
  };
  wurzel.querySelector = () => platz;
  const tafel = new Tafel(l as unknown as Leitstand), [zettel, blatt] = ['fz-zettel', 'fz-blatt'].map(k => () => wurzel.alle(k).some(x => !x.hidden)), taste = (key: string) => tafel.taste({ key, shiftKey: false, target: {}, preventDefault: nichts } as unknown as KeyboardEvent);
  tafel.aktualisiere();
  return { l, tafel, zettel, blatt, taste, wurzel, text: () => wurzel.alle('fz-blatt').filter(x => !x.hidden).map(x => x.text).join(' ') };
}

describe('Höchstens ein Fenster auf einmal', () => {
  const p = krieg((_, f) => !f.offen && f.takt > 60);
  it('geht der Ortszettel zu, sobald du ein Haus oder ein großes Werk ansiehst', () => {
    for (const [nr, werk] of [[3, null], [0, 'fernsehturm']] as const) {
      const { l, tafel, zettel, taste } = amTisch(p);
      taste('o'); tafel.aktualisiere(); expect(zettel()).toBe(true);
      l.waehle(nr, werk); tafel.aktualisiere(); expect(zettel(), String(werk)).toBe(false);
    }
  });
  it('räumt der Tisch die Auskunft weg, damit das erste Esc ihn schließt', () => {
    const { l, tafel, blatt, taste } = amTisch(p);
    l.waehle(0, 'fernsehturm'); taste('n'); tafel.aktualisiere();
    expect([blatt(), l.schautHin]).toEqual([true, false]);
    expect(tafel.zu()).toBe(true); tafel.aktualisiere(); expect(blatt()).toBe(false);
  });
  it('gilt das auch für eine Frage und für die Bilanz', () => {
    for (const q of [krieg((_, f) => f.offen?.id === 'kriegsrat'), krieg(() => false, true)]) {
      const { l, tafel, blatt } = amTisch(q); tafel.zu(); tafel.vergiss();
      l.waehle(0, 'fernsehturm'); tafel.aktualisiere();
      expect([blatt(), l.schautHin]).toEqual([true, false]);
    }
  });
});

describe('Selbst führen', () => {
  const p = krieg((_, f) => schlachtort(f) >= 0 && !!f.offen), g = gelegenheit(p)!, kopie = (q = p): Partie => JSON.parse(JSON.stringify(q)) as Partie, feldzug = (q: Partie): Feldzug => q.krieg!.feldzug!;
  const haupt = (e: Element): Element[] => e.alle('button').filter(k => ` ${k.getAttribute('class')} `.includes(' haupt '));
  /** Leitstand, der nur mitschreibt, was in der Partie geschieht */
  const stand = (q: Partie) => { const spiel = neuesSpiel(1), getan: string[] = []; expect(spiel.laden(alsText(q)).ok).toBe(true); return { spiel, getan, l: { spiel, befiehl: (b: Parameters<typeof spiel.befehl>[0]) => { const e = spiel.befehl(b); getan.push(`${b.art === 'krieg' ? b.befehl.art : b.art} ${e.ok}`); return e; }, sichere: () => { getan.push('gespeichert'); return null; } } }; };

  it('sagt vorher, worum es geht, wie lange es dauert, was auf dem Spiel steht und wer es sonst macht', () => {
    const { tu, rufe } = griff<Parameters<typeof davorblatt>[2]>(), e = bau(davorblatt(g, '', tu)), W = GEFECHTSWORTE.davor;
    expect(e.text).toContain('acht Minuten'); expect(e.text).toContain(g.worum); expect(e.text).toContain(fuelle(W.sonst, { g: g.general })); expect(e.text).toContain('nur einmal'); expect(e.text).toContain(W.fehlt); expect(e.text).toContain(W.bricht); expect(e.text).not.toMatch(/undefined|NaN|\{\w+\}/);
    expect(e.alle('li')).toHaveLength(g.wir); for (const v of g.leute) expect(e.text).toContain(v.name); expect(haupt(e)).toHaveLength(1);
    knopf(e, 'weiter').onclick!(); knopf(e, 'doch').onclick!(); expect(rufe).toEqual([['weiter'], ['doch']]);
    /* Wem Nachschub fehlt, steht mit der Stärke da, mit der er wirklich kämpft. */
    const q = kopie(), matt = feldzug(q).verbaende[g.leute[0].nr]; matt.mangel = 4; const m = gelegenheit(q)!, v = m.leute.find(x => x.nr === matt.nr)!; expect(v.matt).toBe(true); expect(v.staerke).toBe(gefechtFuer(q)!.truppen![0]!.find(t => t.name === v.name)!.staerke); expect(bau(davorblatt(m, '', tu)).text).toContain(W.schwach);
  });
  it('bietet auch der Ortszettel an und die Karte des Generals, aber nur dort und nur solange es geht', () => {
    const lage = kriegsbild(p)!, ort = lage.orte[g.ort], { tu, rufe } = griff<Parameters<typeof ortszettel>[1]>(), z = (q: Partie): Zettelstand => ({ ort, vorschau: vorschau(q, g.ort), halt: null, dran: false, hier: 0, wahl: 0, da: false, waehlbar: false, fehler: '' }), e = bau(ortszettel(z(p), tu));
    expect(knopf(e, 'selbst').text).toContain(fuelle(GEFECHTSWORTE.hier, { o: g.name })); expect(haupt(e).length).toBeLessThanOrEqual(1); knopf(e, 'selbst').onclick!(); expect(rufe).toEqual([['selbst']]);
    const q = kopie(); befiehl(q, g.befehl); expect(knopf(bau(ortszettel(z(q), tu)), 'selbst')).toBeUndefined();
    const { tu: t2, rufe: r2 } = griff<Parameters<typeof generalskarte>[3]>(), k = bau(generalskarte(kriegsleiste(p)!, { ...ruhe, selbst: g }, null, t2)); knopf(k, 'selbst').onclick!(); expect(r2).toEqual([['selbst']]); expect(knopf(bau(generalskarte(kriegsleiste(p)!, ruhe, null, t2)), 'selbst')).toBeUndefined();
  });

  it('schickt der Knopf in der Frage noch nichts weg: erst das Blatt, dann das Gefecht, und „Doch der General“ legt die Frage wieder hin', () => {
    for (const nummer of [String(kriegsfrage(p)!.wahl.length), 'f']) {
      const { l, tafel, taste, text, wurzel } = amTisch(kopie()), frage = (): boolean => wurzel.alle('fz-antworten').length > 0; expect(frage()).toBe(true); vi.spyOn(performance, 'now').mockReturnValue(1e6);
      taste(nummer); tafel.aktualisiere(); expect(text()).toContain(fuelle(GEFECHTSWORTE.davor.titel, { o: g.name })); expect([tafel.haelt, l.spiel.krieg.gelegenheit() === null, l.gefecht.offen]).toEqual([true, false, false]);
      vi.spyOn(performance, 'now').mockReturnValue(1e6 + 5000); expect(tafel.zu()).toBe(true); tafel.aktualisiere(); expect(frage()).toBe(true); expect(l.spiel.krieg.frage()).not.toBeNull();
      taste('f'); vi.spyOn(performance, 'now').mockReturnValue(1e6 + 9000); taste('Enter'); expect(l.gefecht.einsatz!.auftrag).toEqual(gefechtFuer(p));
      /* Aus der Besprechung wieder heraus: Nichts ist verbraucht, und die Frage liegt noch da. */
      l.gefecht.offen = false; l.gefecht.einsatz!.zurueck(''); tafel.aktualisiere(); expect(frage()).toBe(true); expect(l.spiel.krieg.gelegenheit()).not.toBeNull(); vi.restoreAllMocks();
    }
  });
  it('geht das Gefecht nicht auf, steht der Grund auf dem Blatt und nichts ist verloren', () => {
    const { l, tafel, taste, text } = amTisch(kopie()); vi.spyOn(performance, 'now').mockReturnValue(1e6); taste('f'); vi.spyOn(performance, 'now').mockReturnValue(1e6 + 2000); taste('Enter'); const e = l.gefecht.einsatz!;
    l.gefecht.offen = false; e.zurueck(e.worte.fehler); tafel.aktualisiere(); expect(text()).toContain(e.worte.fehler); expect(l.spiel.krieg.gelegenheit()).not.toBeNull(); vi.restoreAllMocks();
  });

  it('beginnt erst mit dem ersten Schuss, speichert sofort, meldet den Stand und das Ende genau einmal', () => {
    const { l, getan, spiel } = stand(p), danach: unknown[] = [], e = new Feldzugseinsatz(l as never, g, gefechtFuer(p)!, (...x) => danach.push(x)), k = neueSchlacht(e.auftrag);
    e.melde(k); e.schliesse(k); expect(getan).toEqual(['gespeichert']); expect(spiel.krieg.gelegenheit()).not.toBeNull();
    expect(e.beginne().ok).toBe(true); expect(e.beginne().ok).toBe(true); expect(getan.slice(1)).toEqual(['selbst true', 'gespeichert']); getan.length = 0;
    imGefecht(k, 0, { art: 'general', an: true }); imGefecht(k, 0, { art: 'los' }); for (let i = 0; i < 300; i++) schritt(k); e.melde(k); e.melde(k); expect(getan).toEqual(['gefechtsstand true', 'gespeichert']); getan.length = 0;
    imGefecht(k, 0, { art: 'aufgeben' }); e.schliesse(k); e.schliesse(k); e.melde(k); expect(getan).toEqual(['schlacht true', 'gespeichert']); e.zurueck(''); expect(danach).toHaveLength(1); expect(danach[0]).toMatchObject([{ gewonnen: false, abgebrochen: false, ort: g.ort, bis: 0 }, '']);
    expect(spiel.krieg.gelegenheit()).toBeNull(); expect(spiel.krieg.liegengeblieben()).toBeNull();
  });
  it('zeigt danach auf einen Blick, was es gebracht hat, ohne zu feiern', () => {
    for (const sieger of [0, 1] as const) {
      const q = kopie(); befiehl(q, g.befehl); const vorher = gefechtsmoment(q)!; expect(vorher.leute.map(v => v.name)).toEqual(g.leute.map(v => v.name)); befiehl(q, { art: 'schlacht', ort: g.ort, sieger, verlust: [0.5, 0.5] }); const f = gefechtsfolge(q, vorher)!, e = bau(danachblatt(f, () => {}));
      expect([f.gewonnen, f.von, f.bis]).toEqual([!sieger, vorher.fortschritt, sieger ? 0 : 100]); for (const v of f.leute) expect(v.staerke, v.name).toBeLessThan(v.vorher); /* Im Gefecht verlor vielleicht nur einer. Warum hier alle weniger haben, steht dabei. */ expect(e.text).toContain(fuelle(GEFECHTSWORTE.danach.verteilt, { g: f.general })); expect(bau(danachblatt({ ...f, leute: f.leute.map(v => ({ ...v, staerke: v.vorher })) }, () => {})).text).not.toContain('Lücken');
      expect(e.alle('tr')).toHaveLength(1 + f.leute.length); expect(e.text).not.toMatch(/undefined|NaN|\{\w+\}|[Hh]urra|Triumph|!/); expect(e.text).toContain(f.gewonnen ? `${f.name} fällt.` : 'abgebrochen'); expect(f.gefallen).toBeGreaterThan(0); expect(f.wille).toBeLessThan(0); expect(haupt(e)).toHaveLength(1);
      // Wer mittendrin geht, hat keinen Bericht gesehen. Dann beruft sich auch das Blatt auf keinen.
      expect(e.text).toContain(GEFECHTSWORTE.danach.bericht); expect(bau(danachblatt({ ...f, abgebrochen: true }, () => {})).text).not.toContain(GEFECHTSWORTE.danach.bericht);
    }
  });
  it('wer mitten im Gefecht die Seite schließt, liest nach dem Laden, dass es verloren ist, und die Partie geht weiter', () => {
    const q = kopie(); befiehl(q, g.befehl); befiehl(q, { art: 'gefechtsstand', verlust: [0.3, 0.1] }); const { l, tafel, text } = amTisch(q);
    expect(text()).toContain(fuelle(GEFECHTSWORTE.danach.abgebrochen, { o: g.name })); expect(text()).toContain(GEFECHTSWORTE.danach.zaehlt); expect(tafel.haelt).toBe(true); expect(l.gespeichert).toBe(1); expect([l.spiel.krieg.liegengeblieben(), l.spiel.krieg.gelegenheit()]).toEqual([null, null]);
    vi.spyOn(performance, 'now').mockReturnValue(1e9); expect(tafel.zu()).toBe(true); tafel.aktualisiere(); expect(text()).not.toContain(GEFECHTSWORTE.danach.zaehlt); vi.restoreAllMocks();
    /* Solange das Gefecht selbst noch offen ist, rührt die Tafel es nicht an. */
    const r = kopie(); befiehl(r, g.befehl); const t = amTisch(kopie()); t.l.spiel.laden(alsText(r)); t.l.gefecht.offen = true; t.tafel.aktualisiere(); expect(t.l.spiel.krieg.liegengeblieben()).not.toBeNull();
  });
  it('steht dein General auch in der Besprechung, mit deinen Verbänden', () => { const k = neueSchlacht(gefechtFuer(p)!); expect(besprechung(k, 0).general).toBe(g.general); expect(k.verbaende.filter(v => v.seite === 0).map(v => v.name)).toEqual(g.leute.map(v => v.name)); });
});

describe('Feierabend', () => {
  it('nennt zuerst den Krieg: Monat, Auftrag und offene Frage', () => {
    const p = krieg((_, f) => !f.offen && f.takt > 60), ziel = kriegsbild(p)!.orte.find(o => o.wer === 'die' && !vorschau(p, o.nr).geht)!;
    expect(kriegsfaden(start)).toBeNull(); expect(kriegsfaden(p)).toBe('Der Krieg ist im 1. Monat.');
    expect(befiehl(p, { art: 'auftrag', ort: ziel.nr }).ok).toBe(true); expect(kriegsfaden(p)).toBe(`Der Krieg ist im 1. Monat. Dein Auftrag: ${ziel.name} nehmen.`);
    expect(kriegsfaden(krieg((_, f) => f.offen?.id === 'kriegsrat'))).toContain(fuelle(FELDZUGSMENUE.frage, { a: 'Kriegsrat' }));
    expect(kriegsfaden(krieg(() => false, true))).toBeNull();
  });
});

describe('Die Schlange im Krieg', () => {
  const neu = (lage: () => 'nein' | 'ja' | 'zettel') => { let t = 0; const s = new Schlange(() => true, () => false, () => t, lage); return { s, frag: (art: Parameters<Schlange['bitte']>[0], was: string): string => { const gleich = s.bitte(art, was, 5); if (gleich !== 'warte') return gleich; t += 500; return s.bitte(art, was, 5); }, spaeter: (ms: number) => { t += ms; } }; };
  it('lässt daheim nur herein, was brennt', () => {
    const { frag, spaeter } = neu(() => 'ja');
    for (const art of ['akte', 'bericht', 'zeitung', 'post', 'blase'] as const) expect(frag(art, 'x'), art).toBe('warte');
    spaeter(2000); expect(frag('akte', 'streik!')).toBe('ja'); spaeter(7000); expect(frag('dringend', 'flut')).toBe('ja');
  });
  it('eine Kriegsfrage wartet die Ruhe nicht ab und geht allem vor', () => {
    const { s, frag } = neu(() => 'ja'); expect(frag('dringend', 'flut')).toBe('ja'); s.bitte('dringend', 'brand', 5); expect(frag('krieg', 'reserven:')).toBe('ja');
  });
  it('nach jeder Kriegsfrage ist erst Ruhe, dann darf eine Sache von daheim herein, aber nie neben einen Zettel', () => {
    let lage: 'ja' | 'zettel' = 'zettel'; const { s, frag, spaeter } = neu(() => lage); s.lassEinen();
    lage = 'ja'; expect(frag('akte', 'a')).toBe('warte'); spaeter(9000); lage = 'zettel'; expect(frag('akte', 'a')).toBe('warte'); lage = 'ja'; expect(frag('akte', 'a')).toBe('ja'); spaeter(9000); expect(frag('akte', 'b')).toBe('warte');
  });
  it('wer alles sehen will, bekommt es sofort, nur nicht neben einen Zettel', () => {
    let lage: 'ja' | 'zettel' = 'zettel'; const s = new Schlange(() => false, () => false, () => 0, () => lage);
    expect([s.bitte('zeitung', 'z', 5), s.bitte('dringend', 'flut', 5)]).toEqual(['warte', 'ja']); lage = 'ja'; expect(s.bitte('zeitung', 'z', 5)).toBe('ja');
  });
  it('ohne Krieg ändert sich nichts', () => { expect(neu(() => 'nein').frag('akte', 'a')).toBe('ja'); });
});
