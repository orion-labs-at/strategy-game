import { beforeEach, describe, expect, it } from 'vitest';
import { fuehreAus, monat, nachspielart, neuePartie, schritt, type Partie } from '../src/logik';
import { drucke } from '../src/logik/presse';
import { GESETZE, GESETZLISTE } from '../src/werte/politik';
import { ANLAESSE, BLAETTER, BLATTLISTE, GESETZTEXTE, PRESSE, type Anlass } from '../src/werte/presse';
import { STEUERLISTE } from '../src/werte/steuern';
import { THEMEN } from '../src/werte/themen';
import { HEIMAT } from '../src/werte/krieg';
import { NACHSPIEL } from '../src/werte/streittexte';
import { kriegsfrage } from '../src/feldzugsicht';
import { brief, streitblatt } from '../src/streitsicht';
import { NUR_BERICHT, UNVERGESSEN, WENDEPUNKTE } from '../src/werte/chronik';
import { setzeStimmung, teile, testspieler } from './hilfen';
import { mitArmee, spieleWeg, type Weg } from './nachhallhilfen';

let p: Partie;
beforeEach(() => { p = neuePartie(7); p.frei = true; });
const zeitung = (x = p) => x.staaten[0].politik.zeitung;
const monate = (n: number): void => { for (let i = 0; i < n * 48; i++) { p.staaten[0].vorrat.nahrung = p.staaten[0].vorrat.kohle = 100; schritt(p); } };
const alleTexte: [string, string][] = [
  ...Object.entries(ANLAESSE).flatMap(([k, a]) => Object.entries(a.texte).flatMap(([b, t]) => (t as readonly string[]).map((x): [string, string] => [`${k}/${b}`, x]))),
  ...Object.entries(GESETZTEXTE).flatMap(([k, stufen]) => Object.entries(stufen!).flatMap(([i, t]) => Object.entries(t!).map(([b, x]): [string, string] => [`${k}/${i}/${b}`, x as string]))),
];

describe('Texte', () => {
  it('sind kurz, ohne Gedankenstriche und nur mit bekannten Platzhaltern', () => {
    expect(alleTexte.length).toBeGreaterThan(300);
    for (const [wo, t] of alleTexte) {
      expect(t, wo).not.toMatch(/[–—]/);
      expect(t.length, `${wo}: ${t}`).toBeLessThan(95);
      for (const [, k] of t.matchAll(/\{(\w+)\}/g)) expect(['bezirk', 'wer', 'wen', 'wem', 'im', 'aus', 'n', 'ware', 'titel', 'p', 'chef', 'satz', 'wahl', 'pwer', 'pwen', 'pwem', 'ganz', 'kurz', 'von', 'rede', 'werk', 'schlagzeile', 'stadt', 'wort'], `${wo}: ${k}`).toContain(k);
    }
    for (const t of Object.values(THEMEN)) for (const x of [t.satz, t.hilft]) expect(x).not.toMatch(/[–—]/);
  });

  it('gibt es zu jedem Anlass in allen drei Blättern der Gruppen, und keinen doppelt', () => {
    for (const [k, a] of Object.entries(ANLAESSE)) for (const b of ['schicht', 'feld', 'boerse'] as const) expect((a.texte as Record<string, readonly string[]>)[b]?.length, `${k}/${b}`).toBeGreaterThan(0);
    for (const g of GESETZLISTE) for (let i = 0; i < GESETZE[g].stufen.length; i++) if (i !== GESETZE[g].start) expect(GESETZTEXTE[g]?.[i], `${g} ${i}`).toBeDefined();
    expect(new Set(alleTexte.map(([, t]) => t)).size).toBe(alleTexte.length);
    expect(BLATTLISTE.map(b => BLAETTER[b].gruppe).filter(Boolean).sort()).toEqual(['arbeiter', 'bauern', 'unternehmer']);
  });

  it('setzen alle Platzhalter ein', () => {
    teile(p, 20, 20);
    p.staaten[0].bezirke[1].name = 'Ruhrgebiet';
    for (const art of Object.keys(ANLAESSE) as Anlass[]) for (let i = 0; i < 9; i++) {
      drucke(p, p.staaten[0], art, i % 2 ? 1 : -1, { n: 12, ware: 'Erz', titel: 'Brot für alle', p: 47, satz: 25, pwer: 'der Hofbund', pwen: 'den Hofbund', pwem: 'dem Hofbund', ganz: 'Vitus Weidacher', kurz: 'Weidacher', von: 'vom Hofbund', rede: 'Damit wäre alles gesagt', probe: 'Es möchte niemand', stadt: 'Bremen' });
      for (const { text } of [...zeitung().at(-1)!.texte, { text: zeitung().at(-1)!.anlass }]) { expect(text, art).not.toMatch(/[{}]|undefined|NaN| {2}/); expect(text.charAt(0), text).toBe(text.charAt(0).toUpperCase()); }
    }
  });
});

describe('Schlagzeilen', () => {
  it('folgen auf jede Steuer, nach oben wie nach unten, aus drei Sichtweisen', () => {
    for (const was of STEUERLISTE) for (const um of [5, -5]) {
      const vorher = zeitung().length, satz = p.staaten[0].steuern[was] + um;
      expect(fuehreAus(p, 0, { art: 'steuer', was, satz }).ok).toBe(true);
      expect(zeitung()).toHaveLength(vorher + 1);
      const neu = zeitung().at(-1)!;
      expect(neu.art).toBe(`${was}${um > 0 ? 'Hoch' : 'Tief'}`);
      expect(neu.texte.map(t => t.blatt)).toEqual(expect.arrayContaining(['schicht', 'feld', 'boerse']));
      expect(new Set(neu.texte.map(t => t.text)).size).toBe(neu.texte.length);
      monate(3);
    }
  });

  it('erzählen von dem Bezirk, in dem etwas los ist', () => {
    teile(p, 20, 60);
    p.staaten[0].bezirke[1].name = 'Ruhrgebiet';
    fuehreAus(p, 0, { art: 'besuch', bezirk: 1 });
    expect(zeitung().at(-1)).toMatchObject({ art: 'besuch', bezirk: 1 });
    p.staaten[0].bezirke[1].streik = { gruppe: 'arbeiter', ab: monat(p) + 1, bis: monat(p) + 4 };
    setzeStimmung(p, { arbeiter: 5 }, 1);
    monate(1);
    const streik = zeitung().find(a => a.art === 'streik')!;
    expect(streik.bezirk).toBe(1);
    expect(streik.texte.map(t => t.text).join(' ')).toMatch(/Ruhrgebiet/);
  });

  it('erscheinen mindestens alle drei Monate und wiederholen sich in 30 Monaten kaum', { timeout: 60_000 }, () => {
    for (const sw of [1, 7, 23]) {
      const x = testspieler(sw, 30).p, alle = zeitung(x), zeiten = [0, ...alle.map(a => a.monat), 30], texte = alle.flatMap(a => a.texte.map(t => t.text));
      for (let i = 1; i < zeiten.length; i++) expect(zeiten[i] - zeiten[i - 1], `${sw}: Lücke vor Monat ${zeiten[i]}`).toBeLessThanOrEqual(PRESSE.lageAlle);
      expect(alle.length, String(sw)).toBeGreaterThan(9);
      expect(new Set(texte).size / texte.length, String(sw)).toBeGreaterThan(0.9);
    }
  });

  it('schreibt niemand für Bots', () => {
    monate(12);
    for (const s of p.staaten) if (s.kern) expect(s.politik.zeitung).toEqual([]);
  });
});

describe('Streit und Krieg in der Zeitung', () => {
  const ARTEN = ['streitSpannung', 'streitUebergabe', 'streitVertrag', 'kriegBeginn', 'kriegZug', 'kriegPost', 'kriegHeimkehr', 'kriegGedenken', 'streitEinigung', 'waagehaus'] as const, davon = (x: string): boolean => /^(streit[SUVE]|krieg|friede|waagehaus)/.test(x);
  /** Geht einen Weg und schreibt mit, was wann gedruckt wird. Das Archiv wäre dafür zu kurz. */
  const spiele = (weg: Weg, nachher = 14): { p: Partie; l: [number, string][]; beginn: number } => {
    const l: [number, string][] = []; let nr = 0, beginn = -1;
    const x = spieleWeg(mitArmee(), weg, nachher, q => { if (q.krieg?.feldzug && beginn < 0) beginn = monat(q); for (const a of zeitung(q)) if (a.nr > nr) { nr = a.nr; if (davon(a.art)) { l.push([a.monat, a.art]); expect(a.texte.length, a.art).toBeGreaterThan(3); if (/^(krieg|waagehaus)/.test(a.art)) expect(a.anzeige, a.art).toBeUndefined(); } } });
    return { p: x, l, beginn };
  };
  it('berichtet nur, erklärt keine Stimmung und steht im Buch nicht als zweiter Wendepunkt', () => { for (const a of ARTEN) { expect(NUR_BERICHT).toContain(a); expect([...WENDEPUNKTE, ...UNVERGESSEN]).not.toContain(a); expect(a in THEMEN).toBe(false); } });
  it('kommt auf jedem Weg genau dann, wenn es so weit ist, und jedes nur einmal', () => {
    const u = spiele('uebergabe'), v = spiele('vertrag'), g = spiele('gekauft'), r = spiele('einigung'), k = spiele('krieg'), ende = (x: Partie): number => x.krieg!.ende!.monat;
    expect(u.l).toEqual([[expect.any(Number), 'streitSpannung'], [ende(u.p) + 1, 'streitUebergabe']]); expect(u.beginn).toBe(-1);
    expect(v.l).toEqual([[expect.any(Number), 'streitSpannung'], [ende(v.p) + 1, 'streitVertrag']]); expect(zeitung(v.p).find(a => a.art === 'streitVertrag')!.texte.find(t => t.blatt === 'boerse')!.text).toBe(`${v.p.krieg!.ende!.zoll!.geld} Geld im Monat für die Ruhe im Osten`);
    // Wer sich bis Groll 0 freikauft, hat keinen Vertrag unterschrieben.
    expect(g.l).toEqual([]);
    expect(r.l).toEqual([[expect.any(Number), 'streitSpannung'], [ende(r.p) + 1, 'streitEinigung']]); expect(r.p.krieg!.ende!.ohne).toBe('einigung');
    const friede = { '-1': 'friedeOffen', 0: 'friedeGut', 1: 'friedeSchlecht' }[k.p.krieg!.ende!.friede!.sieger];
    expect(k.p.krieg!.ende!.dauer).toBeGreaterThan(4);
    expect(k.l).toEqual([[expect.any(Number), 'streitSpannung'], [k.beginn + 1, 'kriegBeginn'], [k.beginn + 2, 'kriegZug'], [k.beginn + 4, 'kriegPost'], [ende(k.p) + 1, friede], [ende(k.p) + HEIMAT.verwundete, 'kriegHeimkehr'], [ende(k.p) + HEIMAT.gedenken, 'kriegGedenken']]);
    expect(zeitung(k.p).find(a => a.art === 'kriegHeimkehr')!.texte.find(t => t.blatt === 'boerse')!.text).toMatch(/^[\d.]*\d00 Heimkehrer suchen eine Stelle$/);
  });
  it('danach meldet sich Halmstätt zweimal, mit einem Brief und einmal in der Zeitung, passend zum Ausgang und nie als Frage', () => {
    for (const [weg, art] of [['uebergabe', 'uebergabe'], ['vertrag', 'zollvertrag'], ['gekauft', 'gekauft'], ['einigung', 'einigung'], ['krieg', null]] as const) {
      const briefe: [number, string][] = []; let fragen = 0; const x = spieleWeg(mitArmee(), weg, HEIMAT.besuch + 2, q => { const b = brief(q); if (q.krieg?.ende) fragen += +!!(streitblatt(q) ?? kriegsfrage(q)); if (b && !briefe.some(([m]) => m === monat(q))) briefe.push([monat(q), b.text]); });
      const e = x.krieg!.ende!, wie = art ?? nachspielart(e); expect(nachspielart(e), weg).toBe(wie);
      expect(briefe, weg).toEqual([[e.monat + HEIMAT.brief, NACHSPIEL.brief[wie]]]); expect(x.chronik.filter(c => c.text.includes(NACHSPIEL.brief[wie])).map(c => c.monat), weg).toEqual([e.monat + HEIMAT.brief]);
      const da = zeitung(x).filter(a => a.art === 'waagehaus'); expect(da.map(a => a.monat), weg).toEqual([e.monat + HEIMAT.besuch]); for (const t of da[0].texte) if (t.blatt !== 'flugblatt') expect(t.text, weg).toContain(NACHSPIEL.wort[wie]);
      expect(fragen, weg).toBe(0);
    }
  });
  it('seine Sätze siezen, bleiben kurz und kommen ohne Gedankenstrich aus', () => {
    expect(Object.keys(NACHSPIEL.wort).sort()).toEqual(Object.keys(NACHSPIEL.brief).sort());
    for (const t of [...Object.values(NACHSPIEL.brief), ...Object.values(NACHSPIEL.wort)]) { expect(t).not.toMatch(/[–—]|\bdu\b|\bdein/i); expect(t.length, t).toBeLessThan(200); } for (const t of Object.values(NACHSPIEL.wort)) expect(t.length, t).toBeLessThan(75);
  });
  it('meldet den Anfang einmal, ob der Krieg mitten im Monat beginnt oder am Monatswechsel von selbst', () => {
    for (const warte of [0, 30, 95, 96]) {
      const [x] = mitArmee(); spieleWeg([x, x.staaten[0]], 'krieg', 0, () => {}, q => q.krieg?.vorlauf?.frage === 'ultimatum');
      for (let i = 0; i < warte; i++) schritt(x);
      if (warte < 96) expect(fuehreAus(x, 0, { art: 'krieg', befehl: { art: 'ultimatum', wahl: 'ablehnen' } }).ok).toBe(true);
      expect(x.krieg!.feldzug, String(warte)).toBeDefined(); const m = monat(x); for (let i = 0; i < 4 * 96; i++) schritt(x);
      const da = zeitung(x).filter(a => a.art === 'kriegBeginn'); expect(da.map(a => a.monat), String(warte)).toEqual([warte < 96 ? m + 1 : m]);
    }
  });
  it('schwankt der Groll um die Schwelle, steht „Wem gehört der Wald?“ trotzdem nur einmal da', () => {
    const [x] = mitArmee(); spieleWeg([x, x.staaten[0]], 'uebergabe', 0, () => {}, q => q.krieg?.vorlauf?.stufe === 'spannung'); let wechsel = 0, war = 'spannung';
    for (let i = 0; i < 12 * 96; i++) { const v = x.krieg!.vorlauf!; if (v.stufe !== war) { war = v.stufe; wechsel++; } fuehreAus(x, 0, { art: 'krieg', befehl: { art: 'kurs', kurs: v.groll >= 45 ? 'zahlen' : 'fordern' } }); schritt(x); }
    expect(wechsel).toBeGreaterThan(4); expect(zeitung(x).filter(a => a.art === 'streitSpannung')).toHaveLength(1);
  });
});
