import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { inMonaten, mitZeichen, nochMonate, zehntel } from '../src/oberflaeche/buero/baustein';
import { kettensatz } from '../src/oberflaeche/ketten';
import { istFrau } from '../src/oberflaeche/portraet';
import { freierEigener, hebeAuf, jahrDavor, platzzustand, PLAETZE, rettung, speichere, type Ablage } from '../src/oberflaeche/speicher';
import { akteZu, kurz } from '../src/oberflaeche/zeitleiste';
import type { Buero } from '../src/oberflaeche/buero/blatt';
import { draengendster, nachEile, vonSelbst, wartend } from '../src/oberflaeche/buero/drang';
import { vorschau } from '../src/oberflaeche/buero/folgen';
import { Presse } from '../src/oberflaeche/buero/presse';
import { auffaellig, unterlage } from '../src/oberflaeche/buero/schreibtisch';
import { Tendenz, type Bezirksstand } from '../src/oberflaeche/buero/tendenz';
import { neuesSpiel, type Entscheidung, type GebaeudeTyp, type Termin } from '../src/schnittstelle';
import { BERUFE } from '../src/werte/buerger';
import { INNENSTAEDTE } from '../src/werte/innenstadt';

const GRUPPEN = ['Arbeiter', 'Bauern', 'Unternehmer'];
const gut = (text: string): { text: string; gut: boolean } => ({ text, gut: true }), schlecht = (text: string): { text: string; gut: boolean } => ({ text, gut: false });

describe('Vorschau der Folgen', () => {
  it('trennt Kosten, Ertrag, Fürsprecher und Gegner', () => {
    const v = vorschau([schlecht('−60 Geld'), gut('+24 Holz'), gut('+3 Arbeiter in Hessen'), schlecht('−4 Unternehmer'), gut('14 Menschen weniger suchen dort eine Wohnung')], GRUPPEN);
    expect(v.kostet.map(f => f.text)).toEqual(['−60 Geld']);
    expect(v.bringt.map(f => f.text)).toEqual(['+24 Holz']);
    expect(v.dafuer.map(f => f.text)).toEqual(['+3 Arbeiter in Hessen']);
    expect(v.dagegen.map(f => f.text)).toEqual(['−4 Unternehmer']);
    expect(v.sonst.map(f => f.text)).toEqual(['14 Menschen weniger suchen dort eine Wohnung']);
  });

  it('sagt „kostet“ nicht doppelt und lässt „keine Folgen“ weg', () => {
    const v = vorschau([schlecht('kostet 21,4 Geld im Monat'), gut('keine Folgen')], GRUPPEN);
    expect(v.kostet.map(f => f.text)).toEqual(['21,4 Geld im Monat']);
    expect([v.bringt, v.dafuer, v.dagegen, v.sonst, v.wenn].flat()).toEqual([]);
  });

  it('macht aus Bedingungen eigene Zeilen', () => {
    const v = vorschau([gut('sofort +3 bei allen'), gut('gehalten +5'), schlecht('gebrochen −10')], GRUPPEN);
    expect(v.wenn.map(w => [w.wann, w.folge.text, w.folge.gut])).toEqual([['Sofort', '+3 bei allen', true], ['Gehalten', '+5', true], ['Gebrochen', '−10', false]]);
    expect(v.kostet).toEqual([]);
  });

  it('verliert keine Folge aus dem echten Spiel', () => {
    const spiel = neuesSpiel(4);
    let gesehen = 0;
    const pruefe = (folgen: readonly { text: string; gut: boolean }[]): void => {
      const v = vorschau(folgen, GRUPPEN), alle = [...v.kostet, ...v.bringt, ...v.dafuer, ...v.dagegen, ...v.sonst, ...v.wenn.map(w => w.folge)];
      expect(alle).toHaveLength(folgen.filter(f => f.text !== 'keine Folgen').length);
      for (const f of v.kostet) expect(f.gut, f.text).toBe(false);
      for (const f of v.sonst) expect(f.text).not.toMatch(/^[+−]\d/);
      gesehen += alle.length;
    };
    for (let monat = 0; monat < 20; monat++) {
      for (let i = 0; i < 24 * 4; i++) spiel.vergehe(0.25);
      for (const e of spiel.entscheidungen()) for (const w of e.wahlen) pruefe(w.folgen);
    }
    for (const g of spiel.politik().gesetze) for (const s of g.stufen) pruefe(s.folgen);
    for (const s of spiel.politik().haushalt.steuern) for (const um of [-s.schritt, s.schritt]) if (s.satz + um >= s.min && s.satz + um <= s.max) pruefe(spiel.pruefeSteuer(s.nr, s.satz + um).folgen);
    expect(gesehen).toBeGreaterThan(20);
  });
});

describe('Schreibtisch', () => {
  it('Vergleich zeigt Trümmer und Zustimmung immer, sonst die größten Veränderungen in alter Reihenfolge', () => {
    const z = (name: string, damals: number, heute: number): { name: string; damals: number; heute: number; besser: null } => ({ name, damals, heute, besser: null });
    const liste = auffaellig([z('Trümmerfelder', 47, 47), z('Einwohner', 506, 510), z('Kohle im Lager', 60, 5), z('Güter im Lager', 12, 40), z('Zustimmung', 51, 51)], 4);
    expect(liste.map(x => x.name)).toEqual(['Trümmerfelder', 'Kohle im Lager', 'Güter im Lager', 'Zustimmung']);
  });

  it('eine Innenstadt nimmt weder dem Leserbrief noch dem Kalender den Platz', () => {
    const e = (art: Entscheidung['art']): Entscheidung => ({ art, schluessel: art }) as Entscheidung, sieht = (brief: boolean, ...art: Entscheidung['art'][]) => { const u = unterlage(art.map(e), brief); return [u.zeigt.map(x => x.art).join(), u.termine]; };
    expect(sieht(false)).toEqual(['', 3]);
    expect(sieht(true)).toEqual(['', 3]);
    expect(sieht(false, 'innenstadt')).toEqual(['innenstadt', 2]);
    expect(sieht(true, 'innenstadt')).toEqual(['innenstadt', 1]);
    expect(sieht(true, 'ziel', 'innenstadt')).toEqual(['ziel,innenstadt', 0]);
    expect(sieht(false, 'ereignis', 'ziel', 'innenstadt')).toEqual(['ereignis,ziel,innenstadt', 0]);
    expect(sieht(true, 'ereignis', 'ziel', 'innenstadt')).toEqual(['ereignis,ziel', 0]);
    // Wie bisher: Drei Akten mit Frist gehen dem Brief vor.
    expect(sieht(true, 'ereignis', 'angebot', 'ziel', 'innenstadt')).toEqual(['ereignis,angebot,ziel', 0]);
  });

  it('nennt zuerst den Streik, dann den drohenden Streik, dann wo es gärt, dann das Problem mit der schlechtesten Stimmung', () => {
    const streik = (ab: number): never => ({ in: ab } as never), problem = { text: 'x', hilft: 'y' } as never;
    const ruhig = { streik: null, gaerung: null, problem: null, zustimmung: 20 }, klage = { streik: null, gaerung: null, problem, zustimmung: 45 }, schlimmer = { streik: null, gaerung: null, problem, zustimmung: 38 }, droht = { streik: streik(2), gaerung: null, problem: null, zustimmung: 60 }, laeuft = { streik: streik(0), gaerung: null, problem: null, zustimmung: 70 }, gaert = { streik: null, gaerung: 'x', problem: null, zustimmung: 55 };
    expect(draengendster([ruhig])).toBeNull();
    expect(draengendster([ruhig, klage, schlimmer])).toBe(schlimmer);
    expect(draengendster([schlimmer, gaert])).toBe(gaert);
    expect(draengendster([gaert, droht])).toBe(droht);
    expect(draengendster([schlimmer, droht])).toBe(droht);
    expect(draengendster([schlimmer, droht, laeuft])).toBe(laeuft);
  });
});

describe('Leserbrief', () => {
  it('Nach einer Antwort geht der Fokus auf den Postkorb, der dann an derselben Stelle steht. Geht sie nicht, bleibt er am Knopf', () => {
    // Das Büro zeichnet in `tue` neu, erst danach wird der Postkorb gesucht.
    for (const klappt of [true, false]) {
      let da = 'Brief', fokus = 'Knopf';
      const buero = { tue: () => { if (klappt) da = 'Postkorb'; return klappt; } } as unknown as Buero, seite = { querySelector: (q: string) => q === '.bu-brief' ? { focus: () => { fokus = da; } } : null };
      (new Presse(buero) as unknown as { antworte(a: unknown, text: string, knopf: unknown): void }).antworte({ art: 'leserbrief', antwort: 0 }, 'Antwort ist in der Post.', { closest: () => seite });
      expect(fokus).toBe(klappt ? 'Postkorb' : 'Knopf');
    }
  });
});

describe('Pfeile', () => {
  const stand = (wert: number, einwohner = 100): Bezirksstand => ({ stimmung: { arbeiter: wert, bauern: wert, unternehmer: wert }, anteile: { arbeiter: 0.5, bauern: 0.3, unternehmer: 0.2 }, einwohner, zustimmung: wert });

  it('vergleichen mit dem Vormonat, für Bezirke und das gewichtete Land', () => {
    const t = new Tendenz();
    t.merke('a', 3, [stand(40), stand(60, 300)]);
    expect(t.wert(0)).toBeNull();
    t.merke('a', 4, [stand(48), stand(60, 300)]);
    expect(t.wert(0)).toBeCloseTo(8);
    expect(t.wert(1, 'bauern')).toBeCloseTo(0);
    expect(t.wert(-1)).toBeCloseTo(2);
    expect(t.wert(-1, 'arbeiter')).toBeCloseTo(2);
    // Im selben Monat bleibt der Vergleich stehen.
    t.merke('a', 4, [stand(10), stand(10)]);
    expect(t.wert(0)).toBeCloseTo(8);
  });

  it('fangen bei einer anderen Partie, nach Rücksprung und nach einer Lücke neu an', () => {
    for (const [partie, monat] of [['b', 5], ['a', 1], ['a', 9]] as const) {
      const t = new Tendenz();
      t.merke('a', 3, [stand(40)]);
      t.merke('a', 4, [stand(44)]);
      t.merke(partie, monat, [stand(70)]);
      expect(t.wert(0), `${partie}/${monat}`).toBeNull();
    }
  });
});

describe('Texte im Büro', () => {
  it('Zahlen und Fristen', () => {
    expect([mitZeichen(3.4), mitZeichen(-1234), mitZeichen(-0.2)]).toEqual(['+3', '−1.234', '0']);
    expect(zehntel(-153.42)).toBe('153,4');
    expect([inMonaten(0), inMonaten(1), inMonaten(4)]).toEqual(['diesen Monat', 'nächsten Monat', 'in 4 Monaten']);
    expect([nochMonate(0), nochMonate(1), nochMonate(3)]).toEqual(['letzter Monat', 'noch 1 Monat', 'noch 3 Monate']);
  });

  const dateien = ['src/oberflaeche/staatsbuero.ts', 'src/oberflaeche/entscheidungskarte.ts', ...readdirSync('src/oberflaeche/buero').map(d => `src/oberflaeche/buero/${d}`)];
  it('kommen ohne Gedankenstriche aus', () => { for (const d of dateien) expect(readFileSync(d, 'utf8'), d).not.toMatch(/[–—]/); });
  it('Das Büro liest das Spiel nur über die Schnittstelle', () => { for (const d of dateien) expect(readFileSync(d, 'utf8'), d).not.toMatch(/from '(\.\.\/)+(logik|werte)/); });
});

describe('Anzeigen passen zum Spiel', () => {
  it('Der Preis im Baumenü ist der Preis, der bezahlt wird, auch mit dem Gesetz zum Wohnungsbau', () => {
    const spiel = neuesSpiel(7), preis = (): { geld: number; sonst: unknown } => spiel.bauangebot().find(b => b.typ === 'wohnhaus')!;
    expect(preis().sonst).toBeNull();
    const vorher = preis().geld;
    for (let i = 0; i < 24 * 4 * 14 && preis().geld === vorher; i++) {
      const p = spiel.politik();
      if (!p.antrag) spiel.befehl({ art: 'antrag', gesetz: 'wohnungsbau', stufe: 1 });
      else if (p.antrag.ja < p.antrag.noetig) { spiel.befehl({ art: 'rede' }); for (const x of p.parteien) spiel.befehl({ art: 'zusage', partei: x.nr }); }
      spiel.vergehe(0.25);
    }
    const jetzt = spiel.bauangebot().find(b => b.typ === 'wohnhaus')!;
    expect(jetzt.geld).toBeLessThan(vorher);
    expect(jetzt.sonst?.geld).toBe(vorher);
    const kasse = spiel.lage().staat.geld;
    expect(spiel.befehl({ art: 'bauen', typ: 'wohnhaus', feld: spiel.bestesFeld('wohnhaus') })).toEqual({ ok: true });
    expect(kasse - spiel.lage().staat.geld).toBeCloseTo(jetzt.geld);
  });

  it('Bedenkzeit in der Zeitleiste öffnet die passende Akte, auch wenn ein Vertrag daneben liegt', () => {
    const e = (art: Entscheidung['art'], schluessel: string, titel: string, frist: number): Entscheidung => ({ art, schluessel, titel, in: frist }) as Entscheidung;
    const t = (titel: string, frist: number): Termin => ({ art: 'bedenkzeit', titel, in: frist }) as Termin;
    const fragen = [e('ereignis', 'denkmal', 'Ein Denkmal', 2), e('angebot', 'kohle', 'Polen schlägt einen Vertrag vor', 2), e('ereignis', 'messe', 'Messe in Hannover', 1)];
    expect(akteZu(t('Bedenkzeit: Vertrag über Kohle', 2), fragen)).toBe('kohle');
    expect(akteZu(t('Bedenkzeit: Ein Denkmal', 2), fragen)).toBe('denkmal');
    expect(akteZu(t('Bedenkzeit: Messe in Hannover', 1), fragen)).toBe('messe');
    expect(akteZu(t('Bedenkzeit: Messe in Hannover', 5), fragen)).toBeUndefined();
  });

  it('Zeitleiste nennt im schmalen Feld zuerst, was den Termin von anderen unterscheidet', () => {
    expect([kurz({ art: 'wunsch', titel: 'Neuer Wunsch: Volle Läden' }), kurz({ art: 'werk', titel: 'Messe Hannover: Das Tor' }), kurz({ art: 'werk', titel: 'Fernsehturm Stuttgart: Die erste Sendung' }), kurz({ art: 'werk', titel: 'Einweihung: Messe Hannover' }), kurz({ art: 'bedenkzeit', titel: 'Bedenkzeit: Die Bergleute fordern mehr Lohn' })])
      .toEqual(['Volle Läden', 'Tor', 'Die erste Sendung', 'Einweihung: Messe Hannover', 'Bergleute fordern mehr Lohn']);
  });

  it('zeigt von den Städten immer nur eine, und zwar eine, die noch niemand weggelegt hat', () => {
    const e = (art: Entscheidung['art'], schluessel: string): Entscheidung => ({ art, schluessel }) as Entscheidung, alle = [e('ereignis', 'e'), e('ziel', 'z'), e('innenstadt', 'i-Köln'), e('innenstadt', 'i-Bremen')];
    const weg = new Set<string>(), zeigt = (einfuehrung = false): string => wartend(alle, einfuehrung, x => !weg.has(x.schluessel)).map(x => x.schluessel).join();
    expect(zeigt()).toBe('e,z,i-Köln');
    weg.add('i-Köln');
    expect(zeigt()).toBe('e,z,i-Bremen');
    // Alle weggelegt: Auf dem Schreibtisch liegt die erste trotzdem noch.
    weg.add('i-Bremen');
    expect(zeigt()).toBe('e,z,i-Köln');
    expect(zeigt(true)).toBe('e');
  });

  it('von selbst kommt zuerst, was diesen Monat verfällt, auch gleich nach „Später“', () => {
    const e = (schluessel: string, frist: number | null): Entscheidung => ({ art: 'ereignis', schluessel, in: frist }) as Entscheidung, alle = [e('ziel', null), e('zeche', 3), e('radio', 1)];
    const weg = new Set<string>(), auf = (war?: string, ruhe = false, liste = alle): string | undefined => vonSelbst(liste, war, ruhe, x => !weg.has(x.schluessel))?.schluessel;
    expect(auf()).toBe('radio');
    expect(auf('zeche'), 'wer gerade liest, wird nicht unterbrochen').toBe('zeche');
    weg.add('zeche');
    expect(auf('zeche', true), 'die Einladung ins Radio wartet nicht bis zum nächsten Monat').toBe('radio');
    weg.clear();
    weg.add('radio');
    expect([auf('radio', true), auf('radio')], 'was Zeit hat, wartet die Ruhe ab').toEqual([undefined, 'zeche']);
    expect(nachEile(alle).map(x => x.schluessel)).toEqual(['radio', 'ziel', 'zeche']);
  });

  it('Passbilder passen zum Beruf', () => {
    for (const gruppe of Object.values(BERUFE)) for (const paare of Object.values(gruppe)) for (const [frau, mann] of paare) {
      expect(istFrau(frau), frau).toBe(true);
      expect(istFrau(mann), mann).toBe(false);
    }
    for (const { von } of Object.values(INNENSTAEDTE)) if (typeof von !== 'string') expect(istFrau(von.amt), von.name).toBe(['Apollonia', 'Gesine'].includes(von.name.split(' ')[0]));
  });

  it('Ketten sprechen von Nahrung wie der Rest des Spiels', () => {
    for (const typ of ['bauernhof', 'muehle', 'baeckerei', 'schlachthof'] as GebaeudeTyp[]) expect(kettensatz(typ)).not.toMatch(/Brot/);
  });
});

describe('Spielstände', () => {
  const ablage = (): Ablage & { inhalt: Map<string, string> } => { const inhalt = new Map<string, string>(); return { inhalt, getItem: n => inhalt.get(n) ?? null, setItem: (n, w) => void inhalt.set(n, w) }; };
  const auto = 'eiserne-jahre:stand:auto';

  it('sagen, ob sie leer, lesbar, veraltet oder beschädigt sind', () => {
    const a = ablage();
    expect(PLAETZE.map(p => platzzustand(p, a))).toEqual(PLAETZE.map(() => 'leer'));
    speichere('auto', neuesSpiel(5), a);
    expect(platzzustand('auto', a)).toBe('gut');
    const roh = a.inhalt.get(auto)!;
    a.inhalt.set(auto, roh.replace(/(version\\":)\d+/, '$11'));
    expect(platzzustand('auto', a)).toBe('alt');
    a.inhalt.set(auto, roh.slice(0, 500));
    expect(platzzustand('auto', a)).toBe('kaputt');
  });

  it('führen nach einer Niederlage vor die Wahl zurück, aber nie in eine andere Partie', () => {
    const a = ablage(), spiel = neuesSpiel(5);
    speichere('auto', spiel, a);
    for (let i = 0; i < 24 * 4 * 2; i++) spiel.vergehe(0.25);
    speichere('wahl', spiel, a);
    expect(rettung(5, 30, a)?.platz).toBe('wahl');
    expect(rettung(5, 1, a)?.platz).toBe('auto');
    expect(rettung(5, 0, a)).toBeNull();
    expect(rettung(6, 30, a)).toBeNull();
  });

  it('führen nach einer klaren Niederlage ein ganzes Jahr zurück', () => {
    const a = ablage(), spiel = neuesSpiel(5);
    for (let i = 0; i < 24 * 4 * 2; i++) spiel.vergehe(0.25);
    speichere('jahr', spiel, a);
    const heute = spiel.lage().zeit.monat;
    expect(jahrDavor(5, heute + 12, a)?.platz).toBe('jahr');
    expect([jahrDavor(5, heute + 60, a), jahrDavor(6, heute + 12, a)]).toEqual([null, null]);
  });

  it('bleiben erhalten, wenn eine neue Partie beginnt', () => {
    const a = ablage(), spiel = neuesSpiel(5);
    expect(freierEigener(a)).toBeNull();
    speichere('auto', spiel, a);
    expect(freierEigener(a)).toBe('1');
    hebeAuf(a);
    expect(a.inhalt.get('eiserne-jahre:stand:1')).toBe(a.inhalt.get(auto));
    expect(freierEigener(a)).toBeNull();
    for (const p of ['1', '2', '3'] as const) speichere(p, neuesSpiel(8), a);
    expect(freierEigener(a)).toBe('voll');
  });
});
