import { beforeEach, describe, expect, it, vi } from 'vitest';
import { alsText, neuePartie, profilVon, schritteProMonat, type Gegenlauf, type Partie } from '../src/logik';
import type { Buero } from '../src/oberflaeche/buero/blatt';
import { Wahlkampf } from '../src/oberflaeche/buero/wahlkampf';
import { Duell } from '../src/oberflaeche/duell';
import { Entscheidungskarte } from '../src/oberflaeche/entscheidungskarte';
import { Leitstand } from '../src/oberflaeche/leitstand';
import { studiobild } from '../src/oberflaeche/portraet';
import { neuesSpiel, zitat, type Spiel } from '../src/schnittstelle';
import { GEGNER } from '../src/werte/gegner';
import { DUELLRAHMEN, GEGNERRAHMEN } from '../src/werte/gegnertexte';
import { WAHL } from '../src/werte/politik';

/** Gerade so viel Seite, dass sich ein Fenster angleichen, bedienen und lesen lässt */
class Knoten {
  parentNode: Element | null = null; nodeValue: string | null = null; readonly childNodes: Knoten[] = [];
  constructor(readonly nodeName: string, readonly nodeType = 1) {}
  get nextSibling(): Knoten | null { const reihe = this.parentNode?.childNodes ?? []; return reihe[reihe.indexOf(this) + 1] ?? null; }
  get text(): string { return this.nodeValue ?? this.childNodes.map(k => k.text).join(' '); }
  remove(): void { const reihe = this.parentNode?.childNodes; reihe?.splice(reihe.indexOf(this), 1); this.parentNode = null; }
}
class Element extends Knoten {
  private readonly merkmale = new Map<string, string>(); private readonly hoerer = new Map<string, ((e: object) => void)[]>();
  innerHTML = ''; scrollTop = 0; open = false; onclick: (() => void) | null = null;
  get attributes(): { name: string; value: string }[] { return [...this.merkmale].map(([name, value]) => ({ name, value })); }
  get firstChild(): Knoten | null { return this.childNodes[0] ?? null; }
  getAttribute(k: string): string | null { return this.merkmale.get(k) ?? null; }
  hasAttribute(k: string): boolean { return this.merkmale.has(k); }
  setAttribute(k: string, v: string): void { this.merkmale.set(k, v); }
  removeAttribute(k: string): void { this.merkmale.delete(k); }
  get hidden(): boolean { return this.hasAttribute('hidden'); }
  set hidden(an: boolean) { this.toggleAttribute('hidden', an); }
  toggleAttribute(k: string, an: boolean): void { if (an) this.setAttribute(k, ''); else this.removeAttribute(k); }
  readonly classList = { toggle: (): void => {} };
  append(...neue: (Knoten | string)[]): void { for (const k of neue) this.insertBefore(typeof k === 'string' ? Object.assign(new Knoten('#text', 3), { nodeValue: k }) : k, null); }
  insertBefore(k: Knoten, vor: Knoten | null): void { k.remove(); k.parentNode = this; this.childNodes.splice(vor ? this.childNodes.indexOf(vor) : this.childNodes.length, 0, k); }
  cloneNode(): Element { const k = new Element(this.nodeName); for (const a of this.attributes) k.setAttribute(a.name, a.value); k.innerHTML = this.innerHTML; return k; }
  contains(k: Knoten | null): boolean { return !!k && (k === this || this.contains(k.parentNode)); }
  alle(klasse: string): Element[] { return this.childNodes.flatMap(k => k instanceof Element ? [...` ${k.getAttribute('class')} ${k.nodeName} `.includes(` ${klasse} `) ? [k] : [], ...k.alle(klasse)] : []); }
  /** Versteht nur Klassen, durch Kommas getrennt. */
  querySelector(wahl: string): Element | null { return wahl.split(', ').flatMap(w => this.alle(w.replace(/^\./, '').replace(/:not.*$/, '')))[0] ?? null; }
  querySelectorAll(wahl: string): Element[] { return this.alle(wahl.replace(/^\./, '')); }
  focus(): void { seite.activeElement = this; }
  addEventListener(art: string, f: (e: object) => void): void { this.hoerer.set(art, [...this.hoerer.get(art) ?? [], f]); }
  melde(art: string, e: object = {}): void { for (const f of this.hoerer.get(art) ?? []) f(e); }
  showModal(): void { this.open = true; }
  close(): void { this.open = false; this.melde('close'); }
}
const seite = { body: new Element('body'), activeElement: null as Element | null, createElement: (n: string) => new Element(n), createElementNS: (_: string, n: string) => new Element(n) };
let jetzt = 0;
beforeEach(() => { seite.body = new Element('body'); seite.activeElement = seite.body; jetzt = 1e4; vi.stubGlobal('document', seite); vi.stubGlobal('Element', Element); vi.stubGlobal('HTMLElement', Element); vi.stubGlobal('window', new Element('window')); vi.stubGlobal('ResizeObserver', class { observe(): void {} }); vi.spyOn(performance, 'now').mockImplementation(() => jetzt); });

const PARTEIEN = ['arbeiterpartei', 'hofbund', 'wirtschaft'] as const, SENDUNG = WAHL.erste - GEGNER.duell, LAND = JSON.stringify(neuePartie(7, profilVon('westdeutschland'), 'land'));
/** Ein Land im Monat der Sendung, die Uhr läuft. `drin`: Du bist schon ins Studio gegangen. */
function land(partei: Gegenlauf['partei'] = 'arbeiterpartei', drin = true, hunger = 0): Spiel {
  const p: Partie = JSON.parse(LAND), [s] = p.staaten, spiel = neuesSpiel(7);
  s.gegner = { wahl: WAHL.erste, partei, seit: 18, vorwuerfe: [hunger ? { art: 'hunger', war: 12, damals: 1 } : { art: 'wort', was: 'brot', war: 12, damals: 1 }, { art: 'steuer', was: 'gewinn', war: 18, damals: 45, weg: 24 }], versprechen: { gesetz: 'arbeitszeit', stufe: 2 }, reise: [{ bezirk: 2, monat: 29 }] };
  s.hunger = hunger;
  p.takt = SENDUNG * schritteProMonat(p);
  expect(spiel.laden(alsText(p))).toEqual({ ok: true });
  spiel.befehl({ art: 'pause', an: false });
  if (drin) expect(spiel.befehl({ art: 'duell', runde: 0, antwort: 1 }).ok).toBe(true);
  return spiel;
}
/** Der Teil des Leitstands, den das Studio braucht. Uhr und Befehle sind die echten. */
function studio(spiel = land(), satire = true) {
  const wege: unknown[][] = [], l: Leitstand = Object.create(Leitstand.prototype), wurzel = new Element('main');
  Object.assign(l, { spiel, wurzel, einstellungen: { satire }, menue: { offen: false }, ende: { offen: false }, staat: { offen: false }, welt: { offen: false }, markt: { offen: false }, lagekarte: { gross: false }, gefecht: { offen: false }, akte: { haeltUhrAn: false }, berater: { fuehrtEin: false }, buehne: { startLaeuft: false }, ton: { zuBefehl: () => {} }, warum: { zeige: () => {} }, zeigeAn: () => { l.lage = spiel.lage(); }, schalteStaat: (...a: unknown[]) => { wege.push(a); } });
  l.zeigeAn();
  const duell = new Duell(l), dialog = seite.body.childNodes.at(-1) as Element;
  Object.assign(l, { duell });
  return {
    l, duell, dialog, wurzel, wege, sendung: () => l.gegner!.duell!,
    /** So viele Sekunden vergehen auf dem Schirm. Gerechnet wird nur, wenn die Uhr läuft. */
    warte: (sekunden: number) => { jetzt += sekunden * 1000; for (let i = 0; i < sekunden * 4; i++) if (l.laeuft) spiel.vergehe(0.25); l.zeigeAn(); },
    taste: (key: string, repeat = false) => { let gehalten = false; dialog.melde('keydown', { key, repeat, preventDefault: () => { gehalten = true; } }); return gehalten; },
    knopf: (name: string) => dialog.alle('button').find(k => k.text === name)!,
  };
}

describe('Die Uhr', () => {
  it('steht, solange das Studio offen ist, auch zwischen den Fragen', () => {
    const { l, duell, sendung, warte, taste, knopf } = studio();
    expect(l.laeuft).toBe(true);
    duell.oeffne();
    expect([duell.offen, l.verdeckt, l.laeuft]).toEqual([true, true, false]);
    for (let n = 1; n <= 3; n++) {
      const vorher = l.spiel.speichern();
      warte(60);
      expect(l.spiel.speichern()).toBe(vorher);
      taste('1');
      expect(sendung().letzte!.runde).toBe(n);
      const danach = l.spiel.speichern();
      warte(60);
      expect(l.spiel.speichern()).toBe(danach);
      expect(l.lage.zeit.pause, 'niemand hat die Pause gedrückt').toBe(false);
      knopf(n < 3 ? DUELLRAHMEN.weiter : DUELLRAHMEN.ergebnis).onclick!();
    }
    knopf(DUELLRAHMEN.zurueck).onclick!();
    expect([duell.offen, l.laeuft]).toEqual([false, true]);
    warte(2);
    expect(l.lage.zeit.anteil).toBeGreaterThan(0);
  });

  it('steht schon, solange die Einladung offen vor dir liegt, bis du antwortest oder sie weglegst', () => {
    for (const weg of ['Später entscheiden', 'Elsbeth Wiegand schicken', 'Ins Studio gehen']) {
      const { l, duell, wurzel, warte } = studio(land('arbeiterpartei', false)), akte = new Entscheidungskarte(l), kasten = wurzel.alle('akte')[0];
      Object.assign(l, { akte, zeigeAn: () => { l.lage = l.spiel.lage(); akte.aktualisiere(); } });
      expect(l.laeuft, 'noch liegt sie nicht da').toBe(true);
      l.zeigeAn();
      expect([akte.offen, akte.haeltUhrAn, l.laeuft, l.lage.zeit.pause]).toEqual([true, true, false, false]);
      expect(kasten.text).toContain('Die Uhr steht so lange.');
      const vorher = l.spiel.speichern();
      warte(60);
      expect(l.spiel.speichern()).toBe(vorher);
      kasten.alle('button').find(k => k.text.startsWith(weg))!.onclick!();
      expect([duell.offen, l.laeuft], weg).toEqual([weg.startsWith('Ins'), !weg.startsWith('Ins')]);
      warte(2);
      expect(l.spiel.speichern() === vorher).toBe(false);
      expect(l.lage.zeit.anteil > 0).toBe(!duell.offen);
    }
  });

  it('steht auch, wenn du mitten in der Sendung gehst, und danach geht es bei derselben Frage weiter', () => {
    const { l, duell, dialog, sendung, warte, taste } = studio();
    duell.oeffne();
    warte(1);
    taste('2');
    dialog.close();
    expect([duell.wartet, l.laeuft, l.lage.zeit.pause]).toEqual([true, false, true]);
    const vorher = l.spiel.speichern(), { frage } = sendung();
    warte(60);
    duell.oeffne();
    expect(l.spiel.speichern()).toBe(vorher);
    expect([duell.offen, sendung().runde, sendung().frage]).toEqual([true, 2, frage]);
    expect(dialog.text).toContain(zitat(frage!.text));
  });
});

describe('Das Fenster', () => {
  it('zeigt jede Figur in jeder Runde mit ganzen Sätzen, und jede Karte sagt vorher alles, was sie bewegt', () => {
    for (const partei of PARTEIEN) for (const satire of [true, false]) for (const hunger of [0, 0.3]) for (const wahl of [0, 1, 2]) {
      const { duell, dialog, sendung, warte, taste, knopf } = studio(land(partei, true, hunger), satire);
      duell.oeffne();
      while (sendung().laeuft) {
        const { antworten, stand, frage } = sendung(), karten = dialog.alle('duell-karten')[0].childNodes as Element[];
        expect(dialog.text).toContain(zitat(frage!.text));
        expect(karten.length).toBe(antworten.length);
        antworten.forEach((a, i) => { for (const t of [a.rolle, a.satz, a.runde.text, ...a.folgen.map(f => f.text), ...a.spaeter.map(f => f.text)]) expect(karten[i].text.replaceAll('\u00a0', ' ')).toContain(t); });
        expect(dialog.alle('spielstand')[0].text).toBe(stand);
        expect(dialog.text).not.toMatch(/undefined|NaN|null|[–—{}]/);
        warte(1);
        const a = antworten[Math.min(wahl, antworten.length - 1)];
        taste(String(Math.min(wahl, antworten.length - 1) + 1));
        expect(dialog.text).toContain(zitat(a.satz));
        expect(dialog.alle('stempel')[0].text).toContain(a.runde.text);
        expect(dialog.text).toContain(sendung().letzte!.saal);
        expect(dialog.alle('duell-wirkung')[0].alle('li').length).toBe(Math.max(1, a.folgen.length) + a.spaeter.length);
        expect(dialog.text).not.toMatch(/undefined|NaN|null|[–—{}]/);
        warte(1);
        knopf(sendung().laeuft ? DUELLRAHMEN.weiter : DUELLRAHMEN.ergebnis).onclick!();
        warte(1);
        if (sendung().laeuft) expect(dialog.alle('duell-karten').length).toBe(1);
      }
      expect(dialog.text).toContain(sendung().schluss);
      expect(dialog.alle('duell-wirkung')[0].alle('li').length).toBe(Math.max(1, sendung().bilanz.length));
    }
  });

  it('nimmt 1 bis 3, aber nichts, was noch vom letzten Klick kommt oder nicht auf dem Tisch liegt', () => {
    const { duell, sendung, warte, taste, knopf } = studio();
    duell.oeffne();
    taste('1');
    expect(sendung().runde, 'in der Schonfrist').toBe(1);
    warte(1);
    for (const t of ['0', '4', 'x', 'Enter', ' ']) taste(t);
    expect(sendung().runde).toBe(1);
    expect(taste('Enter', true), 'gehaltene Eingabetaste').toBe(true);
    expect(taste('Enter')).toBe(false);
    taste('3');
    taste('3');
    warte(1);
    taste('3');
    expect(sendung().runde, 'erst weiter, dann antworten').toBe(2);
    knopf(DUELLRAHMEN.weiter).onclick!();
    taste('3');
    expect(sendung().verlauf[1], 'neue Frage, neue Schonfrist').toBeNull();
  });

  it('beim Hunger gibt es nur zwei Antworten, und die Taste 3 tut nichts', () => {
    const { duell, dialog, sendung, warte, taste, knopf } = studio(land('arbeiterpartei', true, 0.3));
    duell.oeffne();
    while (sendung().frage!.art !== 'hunger') { warte(1); taste('1'); warte(1); knopf(DUELLRAHMEN.weiter).onclick!(); }
    const { runde, antworten } = sendung();
    expect(antworten.length).toBe(2);
    expect(dialog.text).toMatch(/Taste 1 oder 2$/);
    warte(1);
    taste('3');
    expect(sendung().runde).toBe(runde);
    taste('2');
    expect(sendung().letzte).toMatchObject({ runde, art: 'zu' });
  });

  it('legt den Fokus auf die Frage, nach der Antwort auf den Knopf und beim Gehen ins Büro', () => {
    const { duell, dialog, wurzel, warte, taste, knopf } = studio(), buero = new Element('section'), klasse = () => seite.activeElement!.getAttribute('class');
    buero.setAttribute('class', 'buero');
    wurzel.append(buero);
    duell.oeffne();
    expect(klasse()).toBe('duell-frage');
    warte(1);
    taste('1');
    expect(seite.activeElement!.text).toBe(DUELLRAHMEN.weiter);
    warte(1);
    knopf(DUELLRAHMEN.weiter).onclick!();
    expect(klasse()).toBe('duell-frage');
    dialog.close();
    expect(seite.activeElement).toBe(buero);
  });

  it('ist zu, wenn niemand sendet, und eine neue Partie schließt es', () => {
    const { duell, l } = studio(land('hofbund', false));
    duell.oeffne();
    expect([duell.offen, duell.wartet]).toEqual([false, false]);
    l.spiel.befehl({ art: 'duell', runde: 0, antwort: 1 });
    duell.oeffne();
    expect(duell.offen).toBe(true);
    duell.vergiss();
    expect(duell.offen).toBe(false);
  });
});

describe('Der Weg dorthin', () => {
  it('„Ins Studio gehen“ in der Akte öffnet es, die andere Antwort nicht', () => {
    for (const antwort of [0, 1]) {
      const { duell, l } = studio(land('wirtschaft', false)), e = l.spiel.entscheidungen().find(e => e.art === 'duell')!, i = e.wahlen.findIndex(w => w.aktion.art === 'duell' && w.aktion.antwort === antwort);
      const akte = Object.assign(Object.create(Entscheidungskarte.prototype), { leitstand: l, frischBis: 0, nimmZurueck: () => {}, zeichne: () => {}, kasten: new Element('section') }) as { waehle(e: unknown, i: number): void };
      expect(i).toBeGreaterThanOrEqual(0);
      akte.waehle(e, i);
      expect(duell.offen).toBe(antwort === 1);
    }
  });

  it('im Reiter „Wahlkampf“ steht „Zurück ins Studio“, solange die Sendung läuft, danach das Ergebnis', () => {
    const { duell, l, sendung } = studio(), blatt = () => new Wahlkampf({ leitstand: Object.assign(l, { karte: l.spiel.karte() }), politik: l.spiel.politik() } as unknown as Buero).zeige() as unknown as Element;
    const zeile = () => blatt().alle('bu-naechste').find(k => k.getAttribute('data-merk') === 'studio')!;
    expect(zeile().text).toBe(`Radioduell: Runde 1 von 3 ${GEGNERRAHMEN.studio}`);
    zeile().alle('button')[0].onclick!();
    expect(duell.offen).toBe(true);
    while (sendung().laeuft) l.befiehl(sendung().antworten[1].aktion);
    expect(zeile().text).toBe(`Radioduell ${sendung().schluss}`);
    expect(zeile().alle('button')).toEqual([]);
    expect(new Wahlkampf({ leitstand: Object.assign(studio(land('hofbund', false)).l, { karte: l.spiel.karte() }), politik: l.spiel.politik() } as unknown as Buero).zeige()).toBeTruthy();
  });
});

it('Die Bilder im Studio unterscheiden sich, und keins bringt eine Kennung doppelt auf die Seite', () => {
  const bilder = [studiobild('du'), ...PARTEIEN.flatMap(p => (['zuversichtlich', 'geknickt'] as const).map(l => studiobild(p, l)))] as unknown as Element[];
  expect(new Set(bilder.map(b => b.innerHTML)).size).toBe(7);
  expect(new Set(bilder.map(b => b.getAttribute('data-fest'))).size).toBe(7);
  for (const b of bilder) { expect(b.innerHTML).not.toMatch(/ id=|url\(|undefined|NaN/); expect(b.getAttribute('aria-hidden')).toBe('true'); }
});
