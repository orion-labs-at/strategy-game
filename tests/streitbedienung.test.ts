import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bilanz, kriegsfrage } from '../src/feldzugsicht';
import { alsText, ausText, fuehreAus, schritt, schritteProMonat, type Kriegsbefehl, type Partie } from '../src/logik';
import { Ansichtskarte } from '../src/oberflaeche/ansichtskarte';
import { bilanzblatt } from '../src/oberflaeche/feldzug/bilanzblatt';
import type { Leitstand } from '../src/oberflaeche/leitstand';
import { Schlange } from '../src/oberflaeche/schlange';
import { steinblatt } from '../src/oberflaeche/streit/stein';
import { Streittafel } from '../src/oberflaeche/streit/streit';
import { streitblatt } from '../src/oberflaeche/streit/streitblatt';
import { streitkarte } from '../src/oberflaeche/streit/streitkarte';
import { streitzettel } from '../src/oberflaeche/streit/streitzettel';
import { neuesSpiel } from '../src/schnittstelle';
import { MAHNMAL, STEINFELD, stein, streit, streitblatt as blattsicht, STREITBLATT, STREITKARTE, type Streitblattsicht } from '../src/streitsicht';
import { ereigniswerte } from '../src/werte/ereignisse';
import { satz, zitat } from '../src/werte/themen';
import { regiere, westpartie } from './amtszeithilfen';
import { Element, seite } from './seite';

const zettelfach = new Map<string, string>(); let uhr = 0;
beforeEach(() => {
  seite.body = new Element('body'); seite.activeElement = seite.body; zettelfach.clear();
  for (const [name, wert] of Object.entries({ document: seite, Element, HTMLElement: Element, HTMLButtonElement: Element, window: new Element('window'), performance: { now: () => uhr }, matchMedia: () => ({ matches: false }), requestAnimationFrame: (f: () => void) => f(), getComputedStyle: () => ({ fontSize: '10px' }), localStorage: { getItem: (k: string) => zettelfach.get(k) ?? null, setItem: (k: string, v: string) => { zettelfach.set(k, v); } } })) vi.stubGlobal(name, wert);
  Object.assign(seite.documentElement, { style: { setProperty() {} } }); Object.assign(Element.prototype, { offsetWidth: 0, offsetHeight: 0, offsetTop: 0, isConnected: true }); Object.defineProperty(Element.prototype, 'offsetLeft', { configurable: true, get(this: Element) { return this.getAttribute('class')?.includes('fz-blatt') ? 970 : 10; } });
});

/* ---------- Stände aus der Logik, wie in kriegsvorlauf.test.ts ---------- */

const JE = schritteProMonat(westpartie(1)), NACH_DEM_SIEG = alsText(regiere(westpartie(2), 'KB', 30 + 1 / JE));
const lade = (text: string): Partie => { const e = ausText(text); if (!e.ok) throw new Error(e.grund); return e.partie; };
const befiehl = (p: Partie, befehl: Kriegsbefehl) => expect(fuehreAus(p, 0, { art: 'krieg', befehl })).toEqual({ ok: true });
const satt = ({ staaten: [s] }: Partie): void => { s.geld = Math.max(s.geld, 500); for (const w of ['stahl', 'nahrung', 'gueter'] as const) s.vorrat[w] = Math.max(s.vorrat[w], 300); };
const bis = (p: Partie, wann: (p: Partie) => boolean): Partie => { for (let i = 0; i < 40 * JE && !p.ende && !wann(p); i++) { satt(p); schritt(p); } expect(wann(p)).toBe(true); return p; };
function armee(): Partie {
  const p = lade(NACH_DEM_SIEG), [s] = p.staaten, { titel, wahlen } = ereigniswerte('wiederaufbau'); satt(p);
  p.chronik = p.chronik.filter(x => x.anlass !== 'gebrochen'); p.chronik.push({ nr: ++p.nummer, monat: 6, text: `${satz(titel)} Deine Antwort: ${zitat(wahlen[2].name)}.`, art: 'entscheidung', bezirk: -1, wichtig: true, ton: 'beides' });
  s.politik.gesetze.presse = 0; s.naht = s.kabinett!.akte = null; s.nachspiel = []; s.ereignisAb = 999;
  expect(fuehreAus(p, 0, { art: 'armee', form: 'pflicht' })).toEqual({ ok: true }); return p;
}
const stufe = (p: Partie) => p.krieg?.vorlauf?.stufe;
const BLATT1 = alsText(bis(armee(), p => !!p.krieg?.vorlauf));
const weiter = (text: string, ...tu: ((p: Partie) => void)[]): string => { const p = lade(text); for (const f of tu) f(p); return alsText(p); };
const RUHE = weiter(BLATT1, p => befiehl(p, { art: 'kurs', kurs: 'reden' }));
const BLATT2 = weiter(BLATT1, p => befiehl(p, { art: 'kurs', kurs: 'fordern' }), p => bis(p, q => stufe(q) === 'mobil'));
const MOBIL = weiter(BLATT2, p => befiehl(p, { art: 'mobil', wahl: 'beobachten' }));
const BLATT3 = weiter(BLATT2, p => befiehl(p, { art: 'mobil', wahl: 'reserve' }), p => bis(p, q => stufe(q) === 'ultimatum'));

/** Die echte Streittafel an einem Leitstand, der nur das Nötigste kann */
function amTisch(text: string, mehr: { mitreden?: string; anhalten?: boolean; warte?: boolean } = {}) {
  const spiel = neuesSpiel(1); expect(spiel.laden(text).ok).toBe(true);
  const wurzel = new Element('main'), kopf = new Element('div'), getan: string[] = [], fahrten: number[][] = []; kopf.setAttribute('class', 'kopf'); wurzel.append(kopf);
  const l = {
    spiel, wurzel, get lage() { return spiel.lage(); }, get karte() { return spiel.karte(); }, einstellungen: { anhalten: mehr.anhalten ?? true }, mitreden: mehr.mitreden ?? 'normal', ruhig: { matches: true }, gefangen: null as unknown, schwebt: -1,
    akte: { offen: false, verschiebe() { this.offen = false; getan.push('akte weg'); } }, menue: { offen: false }, ende: { offen: false }, buch: { offen: false }, staat: { offen: false }, markt: { offen: false }, lagekarte: { gross: false }, warum: { wert: null, zeige() { this.wert = null; } }, leiste: { offen: null, oeffne() { this.offen = null; }, bedarf: 0 },
    get fensterOffen() { return this.staat.offen || this.markt.offen; }, schalteStaat() { this.staat.offen = false; getan.push('büro zu'); }, schalteHandel() { this.markt.offen = false; }, schalteKarte() { this.lagekarte.gross = false; }, schalteStimmung() { this.stimmung = false; }, waehleBau() { this.bauTyp = null; },
    bauTyp: null as string | null, stimmung: false, auswahl: 0, werkwahl: null, get schautHin() { return !!this.auswahl || !!this.werkwahl; }, waehle(nr: number) { this.auswahl = nr; }, schlange: new Schlange(() => false, () => false, () => 0), fangeFokus(e?: Element) { this.gefangen = e; e?.focus(); },
    kamera: { wohin: { x: 0, y: 0, entfernung: 30 }, fahreZu(x: number, y: number, entfernung: number) { fahrten.push([x, y, entfernung]); this.wohin = { x, y, entfernung }; }, breite: 1440, hoehe: 900, massstab: 20, entfernung: 30 }, buehne: { kriegUnter: () => null }, get krieg() { return { an: !!spiel.krieg.leiste() }; }, befiehl: spiel.befehl, zeigeAn() {},
  };
  const tafel = new Streittafel(l as unknown as Leitstand), da = (klasse: string) => wurzel.alle(klasse).some(x => !x.hidden); l.zeigeAn = () => tafel.aktualisiere();
  const taste = (key: string) => tafel.taste({ key, preventDefault() {} } as unknown as KeyboardEvent), knopf = (merk: string) => wurzel.alle('button').find(k => k.getAttribute('data-merk') === merk)!;
  tafel.aktualisiere(); if (mehr.warte ?? true) uhr += 1000;
  return { l, spiel, tafel, da, taste, knopf, getan, fahrten, wurzel, kurs: () => spiel.streit.ansicht()?.kurs.id, liegt: () => ({ karte: da('streitkarte'), klein: da('klein'), zettel: da('streitzettel'), blatt: da('streitblatt'), stein: da('steinblatt') }) };
}
const bau = (e: unknown): Element => e as Element, stumm = (): void => {};
const ROH = /undefined|NaN|null|\{\w+\}|[–—]/;

describe('Die drei Blätter', () => {
  it('zeigen jede Folge vorher, eine Ziffer je Antwort und keinen rohen Platzhalter', () => {
    for (const text of [BLATT1, BLATT2, BLATT3]) {
      const q = blattsicht(lade(text))!, e = bau(streitblatt(q, true, '', { waehle: stumm, spaeter: stumm })), k = e.alle('fz-antworten')[0].alle('button');
      expect(k).toHaveLength(q.wahl.length); q.wahl.forEach((w, i) => { expect(k[i].text).toContain(w.folge); expect(k[i].alle('kbd')[0].text).toBe(String(i + 1)); });
      expect(e.text).not.toMatch(ROH); expect(e.text).toContain(q.steht); expect(e.alle('ministerbild')).toHaveLength(1);
      expect(bau(streitblatt(q, false, '', { waehle: stumm, spaeter: stumm })).text).toContain(q.laeuft);
    }
  });
  it('nennen eine gesperrte Antwort mit Grund und lassen sie nicht durch', () => {
    const rufe: string[] = [], q = blattsicht(lade(BLATT2))!, zu: Streitblattsicht = { ...q, wahl: q.wahl.map((w, i) => i ? w : { ...w, grund: 'Dir fehlen 12 Geld.' }) }, e = bau(streitblatt(zu, true, '', { waehle: w => { rufe.push(w.id); }, spaeter: stumm })), k = e.alle('fz-antworten')[0].alle('button');
    expect(k[0].getAttribute('aria-disabled')).toBe('true'); expect(k[0].text).toContain('Dir fehlen 12 Geld.'); k[0].onclick!(); k[1].onclick!(); expect(rufe).toEqual([q.wahl[1].id]);
  });
});

describe('Streitkarte und Zettel', () => {
  it('sagt die Karte die Stufe als Wort und den Groll auch ohne Farbe', () => {
    const a = streit(lade(RUHE))!, tu = { auf: stumm, klappe: stumm }, e = bau(streitkarte(a, false, false, false, tu)), klein = bau(streitkarte(a, true, false, false, tu));
    expect(e.text).toContain(a.wort); expect(e.text).toContain(a.kurs.name); expect(e.alle('fz-balken')[0].getAttribute('aria-label')).toContain(String(a.groll!.wert));
    expect(klein.text).toContain(a.wort); expect(klein.text).not.toContain(a.kommt); expect(klein.alle('fz-balken')).toHaveLength(1);
    expect(bau(streitkarte(streit(lade(MOBIL))!, false, false, false, tu)).alle('fz-balken')).toHaveLength(0);
  });
  it('zeigt der Zettel, was gilt, was ihn reizt und was sonst geht', () => {
    const tu = { waehle: stumm, blatt: stumm, zeige: stumm, zu: stumm }, a = streit(lade(RUHE))!, e = bau(streitzettel(a, '', tu)), k = e.alle('fz-antworten')[0].alle('button');
    expect(k.map(x => x.getAttribute('aria-pressed'))).toEqual(a.kurse.map(w => String(w.an))); expect(k.filter(x => x.text.includes(STREITKARTE.gilt))).toHaveLength(1);
    for (const g of a.gruende) expect(e.text).toContain(g.text); expect(e.text).not.toMatch(ROH);
    const m = streit(lade(MOBIL))!; expect(bau(streitzettel(m, '', tu)).alle('fz-antworten')[0].alle('button')).toHaveLength(m.taten.length);
  });
});

describe('Die Streittafel', () => {
  it('legt Blatt 1 auf, hält die Uhr an und klappt die Karte nach der Antwort klein', () => {
    const t = amTisch(BLATT1); expect(t.liegt()).toEqual({ karte: true, klein: false, zettel: false, blatt: true, stein: false }); expect([t.tafel.haelt, t.tafel.deckt]).toEqual([true, true]);
    expect(t.taste('3')).toBe(true); expect(t.kurs()).toBe('fordern'); expect(t.liegt()).toEqual({ karte: true, klein: true, zettel: false, blatt: false, stein: false }); expect([t.tafel.haelt, t.tafel.deckt]).toEqual([false, false]);
    expect(t.taste('1'), 'ohne Blatt gehören die Ziffern dem Tempo').toBe(false); expect(t.kurs()).toBe('fordern');
  });
  it('nimmt keine Antwort an, solange das Blatt noch ganz frisch ist. Die Ziffer galt wohl dem Tempo', () => {
    const t = amTisch(BLATT1, { warte: false }); expect(t.taste('3')).toBe(true); expect(t.da('streitblatt')).toBe(true); uhr += 1000; t.taste('3'); expect(t.da('streitblatt')).toBe(false);
  });
  it('fährt für ein Blatt einmal hin und danach zurück, außer du hast die Karte selbst bewegt', () => {
    const t = amTisch(BLATT1); expect(t.fahrten).toHaveLength(1); t.taste('1'); expect(t.fahrten.at(-1)).toEqual([0, 0, 30]);
    const u = amTisch(BLATT1); u.l.kamera.wohin = { x: 9, y: 9, entfernung: 12 }; u.taste('1'); expect(u.fahrten).toHaveLength(1);
  });
  it('liegt klein da, solange die Beraterin und die Minister darunter sonst nicht ausreden könnten', () => {
    vi.stubGlobal('innerHeight', 900); const spruch = weiter(RUHE, p => bis(p, q => stufe(q) === 'spannung')), t = amTisch(spruch), rat = new Element('div'); rat.setAttribute('class', 'berater'); t.wurzel.append(rat);
    t.tafel.aktualisiere(); expect(t.liegt()).toMatchObject({ karte: true, klein: false });
    t.l.leiste.bedarf = 880; t.tafel.aktualisiere(); expect(t.liegt()).toMatchObject({ karte: true, klein: true });
    t.l.leiste.bedarf = 300; t.tafel.aktualisiere(); expect(t.liegt(), 'und geht von selbst wieder auf').toMatchObject({ karte: true, klein: false });
  });
  it('wartet ein weggelegtes Blatt auf der Karte, und nur beim Ultimatum steht die Uhr weiter', () => {
    for (const [text, steht] of [[BLATT1, false], [BLATT2, false], [BLATT3, true]] as const) {
      const t = amTisch(text); expect(t.tafel.zu()).toBe(true); expect(t.da('streitblatt')).toBe(false); expect(t.tafel.haelt).toBe(steht);
      const ruf = t.wurzel.alle('streitruf')[0].text; expect(ruf).toContain(STREITKARTE.ruft); expect(ruf.includes(STREITBLATT.wartet)).toBe(steht);
      t.tafel.aktualisiere(); expect(t.da('streitblatt'), 'kommt nicht von selbst wieder').toBe(false); t.knopf('auf').onclick!(); expect(t.da('streitblatt')).toBe(true);
    }
  });
  it('hält bei Regler Wenig und ohne Anhalten nur das Ultimatum an', () => {
    for (const mehr of [{ mitreden: 'wenig' }, { anhalten: false }]) expect([BLATT1, BLATT2, BLATT3].map(x => { const t = amTisch(x, mehr); return [t.tafel.deckt, t.tafel.haelt]; })).toEqual([[true, false], [true, false], [true, true]]);
  });
  it('kommt ein Blatt nie über eine offene Akte und geht, wenn du bauen willst', () => {
    const spiel = amTisch(RUHE); spiel.l.akte.offen = true; expect(spiel.spiel.laden(BLATT2).ok).toBe(true); spiel.tafel.aktualisiere(); expect(spiel.da('streitblatt')).toBe(false); expect(spiel.tafel.haelt).toBe(true);
    spiel.l.akte.offen = false; spiel.tafel.aktualisiere(); expect(spiel.da('streitblatt')).toBe(true);
    spiel.l.bauTyp = 'wohnhaus'; spiel.tafel.aktualisiere(); expect(spiel.da('streitblatt')).toBe(false);
  });
  it('lässt beim Aufschlagen keine Akte dazwischen, auch wenn gerade eine hereinwill', () => {
    const t = amTisch(BLATT2), waehle = t.l.waehle; t.tafel.zu(); t.l.akte.offen = true; t.l.waehle = function (nr) { waehle.call(this, nr); if (!t.tafel.deckt) this.akte.offen = true; };
    t.tafel.oeffne(); expect(t.getan).toEqual(['akte weg']); expect([t.l.akte.offen, t.da('streitblatt')]).toEqual([false, true]);
  });
  it('wechselt auf dem Zettel mit einem Klick den Kurs und hält dabei nichts an', () => {
    const t = amTisch(RUHE); t.l.staat.offen = true; t.tafel.oeffne(); expect(t.getan).toEqual(['büro zu']); expect(t.liegt()).toMatchObject({ zettel: true, blatt: false }); expect(t.tafel.haelt).toBe(false); expect(t.tafel.deckt).toBe(false);
    t.knopf('zahlen').onclick!(); expect(t.kurs()).toBe('zahlen'); expect(t.da('streitzettel')).toBe(true);
    expect(t.tafel.zu()).toBe(true); expect(t.da('streitzettel')).toBe(false); expect(t.tafel.zu()).toBe(false); expect((seite.activeElement as Element).getAttribute('data-merk')).toBe('auf');
  });
  it('macht die Karte auf, wenn er ernster wird, und merkt sich deine Wahl bis dahin auch über das Laden', () => {
    const t = amTisch(RUHE); expect(t.da('klein')).toBe(true); t.knopf('klappe').onclick!(); expect(t.da('klein')).toBe(false); expect(amTisch(RUHE).da('klein'), 'geladen').toBe(false);
    t.knopf('klappe').onclick!(); expect(t.da('klein')).toBe(true); expect(t.spiel.laden(MOBIL).ok).toBe(true); t.tafel.aktualisiere(); expect(t.da('klein')).toBe(false); expect(amTisch(MOBIL).liegt()).toEqual(t.liegt());
  });
  it('räumt nach einem Nein alles weg, im selben Bild', () => {
    const t = amTisch(BLATT3); t.taste('2'); expect(t.l.krieg.an).toBe(true); expect(t.liegt()).toEqual({ karte: false, klein: false, zettel: false, blatt: false, stein: false }); expect([t.tafel.haelt, t.tafel.deckt]).toEqual([false, false]); expect(t.fahrten, 'jetzt fährt der Krieg').toHaveLength(1);
  });
  it('verschluckt Klicks auf die Karte, solange ein Blatt daliegt, und vergisst bei einer neuen Partie alles', () => {
    const t = amTisch(BLATT2); expect(t.tafel.klick(1, 1)).toBe(true); expect(t.tafel.rechts()).toBe(false); expect(t.da('streitblatt')).toBe(true); t.tafel.vergiss(); expect(Object.values(t.liegt()).some(Boolean)).toBe(false); expect(t.tafel.deckt).toBe(false);
  });
});

describe('Danach', () => {
  const frieden = (): Partie => { const p = lade(BLATT3); befiehl(p, { art: 'ultimatum', wahl: 'ablehnen' }); return bis(p, q => { const f = kriegsfrage(q); if (f) befiehl(q, f.wahl[f.rat ?? 0].befehl); return !!stein(q); }); };
  it('steht bei einer Übergabe keine Opferzahl auf dem Blatt', () => {
    const p = bis(lade(RUHE), q => q.staaten[0].wehr!.divisionen >= 3); befiehl(p, { art: 'kurs', kurs: 'fordern' }); bis(p, q => stufe(q) === 'mobil'); befiehl(p, { art: 'mobil', wahl: 'reserve' }); bis(p, q => !!q.krieg?.ende);
    const b = bilanz(p)!, e = bau(bilanzblatt(b, null, { heim: stumm, rueckblick: stumm })); expect(b.ohneSchuss).toBe(true); expect(e.alle('fz-opfer')).toHaveLength(0); expect(e.alle('button')).toHaveLength(1); expect(e.text).toContain(b.satz);
    expect(b.danach).toHaveLength(1); expect(e.alle('dt').map(x => x.text)).toEqual(['Danach']); expect(e.text).toContain(b.danach[0]);
  });
  it('öffnet ein Klick auf den Stein drei gleich große Zahlen, und nur dort', () => {
    const p = frieden(), s = stein(p)!, e = bau(steinblatt(s, stumm)); expect(e.alle('li')).toHaveLength(3); expect(e.text).toContain(s.inschrift); expect(e.text).toContain(MAHNMAL.zu); expect(e.text).not.toMatch(ROH);
    const t = amTisch(alsText(p)); expect(t.spiel.befehl({ art: 'krieg', befehl: { art: 'gelesen' } }).ok).toBe(true); t.tafel.aktualisiere();
    t.l.schwebt = STEINFELD + 3; expect(t.tafel.klick(0, 0)).toBe(false); t.l.schwebt = STEINFELD; expect(t.tafel.unter(0, 0)).toBe(true); expect(t.tafel.klick(0, 0)).toBe(true); expect(t.da('steinblatt')).toBe(true); t.knopf('weiter').onclick!(); expect(t.da('steinblatt')).toBe(false);
  });
});

describe('Brief aus dem Waagehaus', () => {
  /** Die echte Karte am Rand. `monat` und `brief` stellt der Test. */
  const amRand = (mitreden = 'normal') => {
    const l = { wurzel: new Element('main'), lage: { zeit: { monat: 40 } }, entlastet: true, mitreden, selbst: { staedte: new Set<string>() }, verdeckt: false, menue: { offen: false }, ende: { offen: false }, akte: { offen: false }, bericht: { liegt: false }, schlange: new Schlange(() => false, () => false, () => 0), spiel: { staedte: () => [], krieg: { leiste: () => null }, streit: { brief: () => l.lage.zeit.monat === 41 ? { kopf: 'Brief', von: 'Halmstätt', text: 'Das Waagehaus steht noch.', hin: 'hin', weg: 'weg', feld: 1 } : null } } };
    const karte = new Ansichtskarte(l as unknown as Leitstand), liegt = () => { uhr += 7000; karte.aktualisiere(); karte.aktualisiere(); return karte.zeigtSich; };
    return { l, karte, liegt };
  };
  it('liegt in seinem Monat da, auch wenn du genau dann lädst, und sonst nie', () => {
    const { l, karte, liegt } = amRand(); expect(liegt()).toBe(false); l.lage.zeit.monat = 41; expect(liegt()).toBe(true); expect(l.wurzel.text).toContain('Das Waagehaus steht noch.');
    karte.vergiss(); expect(karte.zeigtSich).toBe(false); expect(liegt()).toBe(true); karte.vergiss(); l.lage.zeit.monat = 42; expect(liegt()).toBe(false);
    const wenig = amRand('wenig'); wenig.l.lage.zeit.monat = 41; expect(wenig.liegt()).toBe(false);
  });
});
