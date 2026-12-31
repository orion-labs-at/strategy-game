import { beforeEach, describe, expect, it } from 'vitest';
import { fuehreAus, monat, neuePartie, schritt, type Partie } from '../src/logik';
import { drucke } from '../src/logik/presse';
import { GESETZE, GESETZLISTE } from '../src/werte/politik';
import { ANLAESSE, BLAETTER, BLATTLISTE, GESETZTEXTE, PRESSE, type Anlass } from '../src/werte/presse';
import { STEUERLISTE } from '../src/werte/steuern';
import { THEMEN } from '../src/werte/themen';
import { setzeStimmung, teile, testspieler } from './hilfen';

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
      for (const [, k] of t.matchAll(/\{(\w+)\}/g)) expect(['bezirk', 'wer', 'wen', 'wem', 'im', 'aus', 'n', 'ware', 'titel', 'p', 'chef', 'satz', 'wahl', 'pwer', 'pwen', 'pwem', 'ganz', 'kurz', 'von', 'rede', 'werk', 'schlagzeile', 'stadt'], `${wo}: ${k}`).toContain(k);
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
