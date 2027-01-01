import { describe, expect, it } from 'vitest';
import {
  alsText, anlaesse, ausText, befiehl, besprechung, ereignisse, frage, funk, gefragt, granaten, kraftstand, menuetexte, neueSchlacht, planschritt, schlussbericht, schritt, SCHRITT, sprengungIn, stadtansicht, stadtstand, stadtzustand, verbandsansichten, viertelstaende, vorschau, zeitleiste, zone,
  type Befehl, type Schlacht, type Seite,
} from '../src/schlachtsicht';
import { werteAus } from '../src/logik/schlacht/auswertung';
import { plane } from '../src/logik/schlacht/befehle';
import { feldVon, karteVon, ort, punkt, viertelNr, viertelVon, weit, weitZu } from '../src/logik/schlacht/feld';
import { imGefecht, istSichtbar, kaempft, sekunde, takte } from '../src/logik/schlacht/lage';
import { drueben, naechsterSchritt } from '../src/logik/schlacht/plan';
import { darfSchutt, kostenfeld, offen, suche } from '../src/logik/schlacht/wege';
import { ARTILLERIE, BODEN, SCHLACHT, UEBLICH, WENDE, type Ankunft } from '../src/werte/schlacht';
import { DREIWASSER, STAEDTE, WIEN } from '../src/werte/schlachtstadt';
import * as TEXTE from '../src/werte/schlachttexte';
import { spiele } from './schlachthilfen';

const F = (x: number, y: number): number => y * WIEN.zeilen[0].length + x;
const laufe = (k: Schlacht, sekunden: number, je?: () => void): void => { for (let i = 0; i < sekunden / SCHRITT && k.phase === 'gefecht'; i++) { schritt(k); je?.(); } };
/** Ein Gefecht, in dem niemand von selbst etwas tut */
const still = (startwert = 5, mehr: Partial<Parameters<typeof neueSchlacht>[0]> = {}): Schlacht => { const k = neueSchlacht({ startwert, ...mehr }); for (const s of [0, 1] as const) befiehl(k, s, { art: 'general', an: false }); befiehl(k, 0, { art: 'los' }); return k; };
const grund = (k: Schlacht, s: Seite, b: Befehl): string => { const e = befiehl(k, s, b); if (e.ok) throw new Error('ging durch'); return e.grund; };
const setzeHin = (k: Schlacht, nr: number, x: number, y: number): void => { const v = k.verbaende[nr]; v.x = x; v.y = y; v.vor = [x, y]; v.weg = []; v.steht = 0; };
const [LERCHE, , , , WISENT, UHU, V1] = [0, 1, 2, 3, 4, 5, 6];

describe('Stadtschlacht: ein Gefecht ist festgelegt', () => {
  it('Gleicher Startwert und gleiche Befehle ergeben dasselbe Gefecht, ein anderer Startwert ein anderes', () => {
    expect(alsText(spiele(7))).toBe(alsText(spiele(7)));
    expect(alsText(spiele(7, { a: 'aussen' }))).toBe(alsText(spiele(7, { a: 'aussen' })));
    expect(alsText(spiele(7))).not.toBe(alsText(spiele(8)));
  });
  it('Mittendrin gespeichert und geladen geht es genauso weiter', () => {
    const k = neueSchlacht({ startwert: 3 }); befiehl(k, 0, { art: 'los' }); laufe(k, 200);
    const l = ausText(alsText(k))!;
    expect(l).toEqual(k);
    laufe(k, 400); laufe(l, 400);
    expect(k.phase).toBe('ende'); expect(alsText(l)).toBe(alsText(k));
  });
  it('Kaputte und fremde Spielstände werden abgelehnt', () => {
    const k = neueSchlacht({ startwert: 3 });
    for (const text of ['', '{}', 'null', '[]', alsText({ ...k, version: 99 }), alsText({ ...k, stadt: 'nirgends' }), alsText({ ...k, haeuser: [1] }), alsText({ ...k, verbaende: [{ ...k.verbaende[0], x: 999 }] })]) expect(ausText(text)).toBeNull();
  });
  it('Abfragen ändern nichts', () => {
    const k = neueSchlacht({ startwert: 4, selbst: 0 }); befiehl(k, 0, { art: 'los' });
    befiehl(k, 0, { art: 'vorruecken', verbaende: [0, 1, 2, 3, 4], ziel: F(45, 24) }); laufe(k, 90);
    const vorher = alsText(k);
    for (const s of [0, 1] as const) {
      stadtansicht(k); stadtzustand(k, s); viertelstaende(k, s); verbandsansichten(k, s); granaten(k, s); ereignisse(k, s); funk(k, s); zeitleiste(k, s); zone(k, s); anlaesse(k, s); besprechung(k, s); menuetexte(k); frage(k, s); sprengungIn(k); schlussbericht(k, s); stadtstand(k);
      for (const art of ['vorruecken', 'umgehen', 'halten', 'zurueck', 'unterstuetzen'] as const) vorschau(k, s, { art, verbaende: k.verbaende.map(v => v.nr), ziel: F(19, 25) });
    }
    expect(alsText(k)).toBe(vorher);
  });
});

describe('Stadtschlacht: Befehle', () => {
  it('Was nicht geht, nennt einen Grund, und nichts ändert sich', () => {
    const k = still(), vorher = alsText(k);
    expect(grund(k, 0, { art: 'vorruecken', verbaende: [], ziel: 5 })).toContain('Verband');
    expect(grund(k, 0, { art: 'vorruecken', verbaende: [V1], ziel: 5 })).toContain('Verband');
    expect(grund(k, 0, { art: 'vorruecken', verbaende: [LERCHE] })).toContain('Ziel');
    expect(grund(k, 0, { art: 'vorruecken', verbaende: [LERCHE], ziel: 1e9 })).toContain('Ziel');
    expect(grund(k, 0, { art: 'unterstuetzen', verbaende: [LERCHE], ziel: F(19, 20) })).toContain('Artillerie');
    expect(grund(k, 0, { art: 'unterstuetzen', verbaende: [UHU], ziel: F(19, 40) })).toContain('weit');
    expect(grund(k, 0, { art: 'unterstuetzen', verbaende: [UHU], ziel: feldVon(k, k.verbaende[UHU]) })).toContain('nah');
    expect(grund(k, 0, { art: 'antwort', ja: true })).toContain('nichts');
    expect(grund(k, 0, { art: 'los' })).toContain('läuft');
    expect(grund(k, 0, { art: 'aufstellen', verband: 0, ziel: F(20, 6) })).toContain('vor dem Gefecht');
    expect(grund(k, 1, { art: 'barrikade', nr: 0, stelle: 0 })).toContain('vor dem Gefecht');
    expect(alsText(k)).toBe(vorher);
  });
  it('Zurück geht es nach hinten, ins eigene Viertel, nie tiefer in die Stadt des Gegners', () => {
    let wege = 0;
    for (const startwert of [1, 2, 3, 8]) {
      const k = neueSchlacht({ startwert }); befiehl(k, 0, { art: 'los' });
      laufe(k, SCHLACHT.dauer, () => {
        if (k.takt % 20) return;
        for (const v of k.verbaende) if (kaempft(v) && v.art === 'infanterie' && k.takt - v.getroffen < 12) {
          const p = plane(k, v.seite, { art: 'zurueck', verbaende: [v.nr] });
          if (!p.ok || !p.wege[0].weg.length) continue;
          const hin = p.wege[0].ziel, eigen = k.besitzer[viertelVon(k, hin)] === v.seite, tiefer = (punkt(k, hin)[1] - v.y) * (v.seite ? -1 : 1);
          wege++; expect(eigen || tiefer <= 3, `${startwert} ${k.takt} ${v.name}`).toBe(true);
        }
      });
    }
    expect(wege).toBeGreaterThan(200);
    /* Gerade über den Fluss gekommen: zurück über die Brücke und nicht hinter den Dom */
    const k = still(); setzeHin(k, LERCHE, 19, 19); setzeHin(k, V1, 17, 23); laufe(k, 1);
    expect(befiehl(k, 0, { art: 'zurueck', verbaende: [LERCHE] }).ok).toBe(true);
    expect(k.besitzer[viertelVon(k, k.verbaende[LERCHE].ziel)]).toBe(0);
  });
  it('Niemand verliert aus heiterem Himmel: Wer weichen muss, wurde vorher gewarnt, und die letzte Minute wird angesagt', () => {
    let weicht = 0, zeit = 0;
    for (let n = 1; n <= 10; n++) {
      const k = spiele(n, { a: n % 2 ? 'frontal' : 'general' }), a = k.ausgang!, hier = (was: string, s: Seite): number => k.meldungen.find(e => e.was === was && (e.an === s || e.an === 2))?.takt ?? Infinity;
      if (a.durch === 'weicht') { weicht++; const s = a.sieger ? 0 : 1; expect(k.takt - hier('schwach', s), `${n}`).toBeGreaterThan(takte(5)); expect(kraftstand(k, s).kraft).toBeLessThan(kraftstand(k, s).weicht); }
      if (a.durch === 'zeit') { zeit++; expect(k.takt - hier('schluss', 0)).toBe(takte(60)); }
      for (const s of [0, 1] as const) expect(funk(k, s).filter(f => f.art === 'schwach').length).toBeLessThanOrEqual(1);
    }
    expect(weicht).toBeGreaterThan(2); expect(zeit).toBeGreaterThan(0);
  }, 60_000);
  it('Verliert man ein Viertel, haben es die Anwohner vorher gemeldet, und Gegner in Sicht hört man höchstens alle anderthalb Minuten je Viertel', () => {
    let verloren = 0, meldungen = 0, dauer = 0;
    for (let n = 1; n <= 8; n++) {
      const k = spiele(n); dauer += sekunde(k) / 60;
      k.meldungen.forEach((e, i) => { if (e.was === 'genommen' || e.was === 'zurueckerobert') { verloren++; expect(k.meldungen.slice(0, i).filter(x => x.viertel === e.viertel && x.was !== 'gesehen' && x.was !== 'barrikade').at(-1)?.was, `${n} ${e.takt}`).toBe('gewinnt'); } });
      for (const s of [0, 1] as const) {
        const gesehen = k.meldungen.filter(e => e.was === 'gesehen' && e.an === s); meldungen += gesehen.length;
        for (const e of gesehen) expect(gesehen.filter(x => x.viertel === e.viertel && x.takt > e.takt && x.takt - e.takt < takte(90))).toEqual([]);
      }
    }
    expect(verloren).toBeGreaterThan(5); expect(meldungen / 2 / dauer).toBeLessThan(1.5);
  }, 60_000);
  it('Die Aussicht vor dem Klick stimmt: Gute Aussicht heißt meist gewonnen, stärker heißt verloren', () => {
    const wie: Record<string, boolean[]> = { gut: [], eng: [], schlecht: [] };
    for (const [ziel, gegner] of [['werk', 1], ['werk', 2], ['halle', 1], ['halle', 2]] as const) for (let n = 1; n <= 5; n++) for (const uhu of [false, true]) {
      const k = still(); k.barrikaden = [];
      const f = ort(k, ziel), [x, y] = [f % 60, Math.floor(f / 60)], leute = [0, 1, 2, 3, 4].slice(0, n), wehr = [V1, V1 + 1].slice(0, gegner);
      k.verbaende.forEach((_, i) => {
        if (leute.includes(i)) setzeHin(k, i, x + 6 + i % 3 * 2, y - 6 + Math.floor(i / 3) * 2);
        else if (wehr.includes(i)) setzeHin(k, i, x + (i - V1) * 2, y);
        else setzeHin(k, i, i === UHU ? 52 : 2 + i * 2, i === UHU ? 12 : i < V1 ? 1 : 42);
      });
      laufe(k, 1);
      if (uhu) { if (!befiehl(k, 0, { art: 'unterstuetzen', verbaende: [UHU], ziel: f }).ok) continue; laufe(k, 45); }
      /* Alle wissen, wer dort sitzt. */
      for (const nr of wehr) { const g = k.verbaende[nr]; k.gesehen[0] = [...k.gesehen[0].filter(e => e.nr !== nr), { nr, art: g.art, x: g.x, y: g.y, staerke: g.staerke, takt: k.takt }]; }
      const b: Befehl = { art: 'vorruecken', verbaende: leute, ziel: f }, p = vorschau(k, 0, b);
      if (!p.ok || !p.aussicht) throw new Error('keine Aussicht');
      befiehl(k, 0, b); laufe(k, 240);
      /* Gewonnen heißt: Dort ist kaum noch jemand übrig. */
      wie[p.aussicht].push(wehr.every(nr => k.verbaende[nr].staerke < 25));
    }
    const quote = (l: boolean[]): number => l.filter(x => x).length / l.length;
    expect(wie.gut.length).toBeGreaterThan(5); expect(quote(wie.gut)).toBeGreaterThan(0.85);
    expect(wie.schlecht.length).toBeGreaterThan(5); expect(quote(wie.schlecht)).toBeLessThan(0.15);
  }, 60_000);
  it('Wer beim Vorrücken ankommt und den Gegner nicht sieht, geht bis zu einem Platz mit Sicht auf ihn', () => {
    const k = still(); k.barrikaden = []; const f = ort(k, 'halle'), [x, y] = [f % 60, Math.floor(f / 60)], vier = [0, 1, 2, 3];
    k.verbaende.forEach((_, i) => setzeHin(k, i, i < 4 ? x + 6 + i % 3 * 2 : i === V1 ? x : 2 + i * 2, i < 4 ? y - 6 + Math.floor(i / 3) * 2 : i === V1 ? y : i < V1 ? 1 : 42));
    befiehl(k, 0, { art: 'vorruecken', verbaende: vier, ziel: f }); laufe(k, 45);
    expect(vier.filter(nr => k.verbaende[nr].feuert === V1)).toHaveLength(4);
  });
  it('Eigene Verbände stehen nicht ineinander und laufen nicht lange durcheinander hindurch', () => {
    let steht = 0, geht = 0, zeit = 0;
    for (const a of ['general', 'skizzeAussen']) for (let n = 1; n <= 4; n++) spiele(n, { a, zeige: k => {
      const da = k.verbaende.filter(imGefecht); zeit++;
      for (const v of da) for (const x of da) if (v.nr < x.nr && v.seite === x.seite && weit(v, x) < 1) if (v.steht >= 0 && x.steht >= 0) steht++; else if (v.steht < 0 && x.steht < 0) geht++;
    } });
    expect(steht / zeit).toBeLessThan(0.02);
    expect(geht / zeit).toBeLessThan(0.15);
  }, 60_000);
  it('Aufgestellt wird nur in der eigenen Zone, Barrikaden höchstens drei an markierten Stellen', () => {
    const k = neueSchlacht({ startwert: 5, selbst: 1 });
    expect(grund(k, 1, { art: 'aufstellen', verband: V1, ziel: F(20, 6) })).toContain('Zone');
    expect(grund(k, 1, { art: 'aufstellen', verband: LERCHE, ziel: F(20, 6) })).toContain('nicht dein');
    expect(grund(k, 0, { art: 'aufstellen', verband: WISENT, ziel: F(12, 2) })).toContain('zu Fuß');
    expect(grund(k, 0, { art: 'aufstellen', verband: WISENT, ziel: F(24, 3) })).toContain('zu Fuß');
    expect(grund(k, 1, { art: 'aufstellen', verband: V1, ziel: F(5, 28) })).toContain('niemand');
    expect(zone(k, 1)[F(5, 28)]).toBe(0);
    expect(grund(k, 0, { art: 'barrikade', nr: 0, stelle: 0 })).toContain('verteidigt');
    expect(grund(k, 1, { art: 'barrikade', nr: 3, stelle: 0 })).toContain('3');
    expect(grund(k, 1, { art: 'barrikade', nr: 0, stelle: 99 })).toContain('markierten');
    const frei = WIEN.stellen.findIndex((_, i) => !k.barrikaden.some(b => b.stelle === i));
    expect(befiehl(k, 1, { art: 'barrikade', nr: 0, stelle: frei }).ok).toBe(true);
    expect(grund(k, 1, { art: 'barrikade', nr: 1, stelle: frei })).toContain('schon');
    expect(k.barrikaden).toHaveLength(3);
    const felder = zone(k, 1), f = felder.findIndex((n, i) => n === 1 && k.verbaende.every(v => weitZu(k, v, i) > 3));
    expect(befiehl(k, 1, { art: 'aufstellen', verband: V1, ziel: f }).ok).toBe(true);
    expect(feldVon(k, k.verbaende[V1])).toBe(f);
  });
  it('Jeder Befehl tut, was er sagt, und die Vorschau stimmt', () => {
    const k = still(), hin = F(36, 11), v = k.verbaende[WISENT], plan = vorschau(k, 0, { art: 'vorruecken', verbaende: [WISENT], ziel: hin });
    if (!plan.ok) throw new Error(plan.grund);
    befiehl(k, 0, { art: 'vorruecken', verbaende: [WISENT], ziel: hin });
    const ab = k.takt; while (v.weg.length) schritt(k);
    expect(Math.abs((k.takt - ab) * SCHRITT - plan.sekunden)).toBeLessThan(2);
    expect(plan.wege[0].weg.at(-1)).toEqual([v.x, v.y]);
    expect(weitZu(k, v, hin)).toBeLessThan(4);
    befiehl(k, 0, { art: 'vorruecken', verbaende: [LERCHE], ziel: F(36, 11) }); laufe(k, 3);
    befiehl(k, 0, { art: 'halten', verbaende: [LERCHE] }); laufe(k, 15);
    expect(k.verbaende[LERCHE].weg).toHaveLength(0);
    befiehl(k, 0, { art: 'unterstuetzen', verbaende: [UHU], ziel: F(19, 20) }); laufe(k, 6); expect(k.granaten.length).toBeGreaterThan(0);
  });
  it('Umgehen macht einen Bogen um bekannte Gegner', () => {
    const k = still(5, { plaene: [undefined, 'riegel'] });
    for (let nr = V1 + 1; nr < k.verbaende.length; nr++) setzeHin(k, nr, 2, 40);
    setzeHin(k, V1, 45, 21); setzeHin(k, LERCHE, 46, 16); setzeHin(k, 1, 52, 22);
    schritt(k); expect(istSichtbar(k, 0, V1)).toBe(true);
    const nah = (art: 'vorruecken' | 'umgehen'): number => { const p = vorschau(k, 0, { art, verbaende: [LERCHE], ziel: F(45, 31) }); if (!p.ok) throw new Error(p.grund); return p.wege[0].weg.filter(([x, y]) => weit({ x, y }, k.verbaende[V1]) < 6).length; };
    expect(nah('umgehen')).toBeLessThan(nah('vorruecken'));
  });
  it('Panzer brauchen Infanterie, um durch eine Barrikade zu kommen', () => {
    const k = still(5, { plaene: [undefined, 'riegel'] });
    for (let nr = V1; nr < k.verbaende.length; nr++) setzeHin(k, nr, 2, 40);
    const b = k.barrikaden.find(x => x.stelle === 1)!, [x, y] = WIEN.stellen[1].felder[0];
    setzeHin(k, LERCHE, x, y - 2); laufe(k, 1); expect(b.bekannt).toBe(true); expect(b.heil).toBe(100);
    setzeHin(k, LERCHE, x, y - 1); laufe(k, 12);
    expect(k.barrikaden).not.toContain(b);
  });
});

describe('Stadtschlacht: Gelände, Sicht und Schaden', () => {
  it('Ein Haus schützt, die Brücke nicht, und Artillerie nimmt der Stellung ihren Wert', () => {
    const verlust = (x: number, y: number, beschuss = false): number => {
      const k = still(5); k.barrikaden = [];
      for (let nr = 0; nr < k.verbaende.length; nr++) setzeHin(k, nr, nr < V1 ? 57 : 2, nr < V1 ? 2 : 40);
      setzeHin(k, V1, x, y); setzeHin(k, LERCHE, x + 3, y); laufe(k, 4);
      const v = k.verbaende[V1], ab = v.staerke; laufe(k, 20, () => { if (beschuss) v.beschossen = k.takt; k.verbaende[LERCHE].staerke = k.verbaende[LERCHE].moral = v.moral = 100; });
      return ab - v.staerke;
    };
    const strasse = verlust(18, 26), haus = verlust(17, 28);
    expect(haus).toBeGreaterThan(0); expect(strasse).toBeGreaterThan(1.2 * haus);
    expect(verlust(17, 28, true)).toBeGreaterThan(1.05 * haus);
  });
  it('Niemand schießt auf einen Gegner, den seine Seite nicht sieht, und die Sicht zeigt ihn nicht', () => {
    for (const startwert of [1, 2, 3]) spiele(startwert, { zeige: k => {
      for (const v of k.verbaende) if (v.feuert >= 0) expect(istSichtbar(k, v.seite, v.feuert) || !kaempft(k.verbaende[v.feuert])).toBe(true);
      if (k.takt % 40) return;
      for (const s of [0, 1] as const) for (const a of verbandsansichten(k, s)) if (!a.deiner) {
        expect(a.weg).toHaveLength(0); expect(a.befehl).toBeNull(); expect(a.zustand).toBeNull();
        const e = k.gesehen[s].find(x => x.nr === a.nr);
        if (e) expect(a.lage).toEqual(a.gesehenVor ? [e.x, e.y] : [k.verbaende[a.nr].x, k.verbaende[a.nr].y]); else expect(a.haltung).toBe('ergeben');
      }
    } });
  });
  it('„Nach Plan“ geht nach der Sprengung weiter und schickt niemanden ans eigene Ufer zurück', () => {
    const danach: string[] = [];
    for (const plan of ['bruecke', 'zange']) for (let startwert = 5100; startwert < 5110; startwert++) spiele(startwert, { a: 'knopf', plaene: [plan, 'riegel'], zeige: k => {
      const p = k.takt % 4 || k.bruecke ? null : naechsterSchritt(k, 0);
      if (p && drueben(k, p.leute.map(nr => k.verbaende[nr]))) { danach.push(p.ort); expect(planschritt(k, 0)!.text).not.toContain('über die Brücke'); }
    } });
    expect(danach).toContain('dom'); expect(danach).not.toContain('nordufer');
  });
  it('Was niemand gesehen hat, verrät auch keine andere Abfrage', () => {
    const k = neueSchlacht({ startwert: 5, selbst: 0, plaene: [undefined, 'vorn'] }), l = neueSchlacht({ startwert: 5, selbst: 0, plaene: [undefined, 'kern'] });
    const bild = (x: Schlacht): string => { const b = besprechung(x, 0); return JSON.stringify([b, verbandsansichten(x, 0), stadtzustand(x, 0), viertelstaende(x, 0), menuetexte(x), funk(x, 0), vorschau(x, 0, { art: 'vorruecken', verbaende: [0, 1, 2, 3, 4], ziel: F(24, 24) }), vorschau(x, 0, { art: 'umgehen', verbaende: [2], ziel: F(45, 24) })]); };
    expect(k.barrikaden).not.toEqual(l.barrikaden);
    expect(bild(k)).toBe(bild(l));
  });
  it('Schutt sperrt nie die Brücke und nie den letzten Weg, auch wenn alles in Trümmern liegt', () => {
    const k = still(), m = karteVon(k), vorher = offen(k, true); let gelegt = 0;
    for (let f = 0; f < m.felder; f++) if (darfSchutt(k, f)) { k.schutt.push(f); gelegt++; }
    expect(gelegt).toBeGreaterThan(50);
    const jetzt = offen(k, true); let orte = 0;
    for (const o of Object.keys(WIEN.orte)) if (vorher[ort(k, o)]) { orte++; expect(jetzt[ort(k, o)], o).toBe(1); }
    expect(orte).toBeGreaterThan(8);
    for (let f = 0; f < m.felder; f++) if (m.zeichen[f] === '=' || m.zufahrt[f]) expect(k.schutt).not.toContain(f);
  });
  it('Beschuss zerstört Häuser, kostet Leben in der Stadt und lässt den Dom stehen', () => {
    const k = still(); setzeHin(k, UHU, 19, 12);
    befiehl(k, 0, { art: 'unterstuetzen', verbaende: [UHU], ziel: F(14, 24) }); laufe(k, 300);
    const s = stadtzustand(k, 0), dom = stadtansicht(k).haeuser.find(h => h.zeichen === 'k' && h.felder.includes(F(14, 24)))!;
    expect(s.haeuser.filter(n => n === 2).length).toBeGreaterThan(0); expect(s.haeuser[dom.nr]).toBeLessThan(2);
    expect(k.opfer).toBeGreaterThan(0); expect(s.schutt.length).toBeGreaterThan(0);
  });
  it('Geschütze brauchen nach dem Stellungswechsel einen Moment', () => {
    const k = still(), b = { art: 'unterstuetzen', verbaende: [UHU], ziel: F(19, 20) } as const, warte = (): number => { const p = vorschau(k, 0, b); return p.ok ? p.sekunden : NaN; };
    laufe(k, 10); expect(warte()).toBe(0);
    befiehl(k, 0, { art: 'vorruecken', verbaende: [UHU], ziel: F(28, 11) }); laufe(k, 2); expect(warte()).toBe(ARTILLERIE.bereit);
    befiehl(k, 0, b); laufe(k, ARTILLERIE.bereit - 1); expect(k.granaten).toHaveLength(0); laufe(k, 2); expect(k.granaten.length).toBeGreaterThan(0);
  });
  it('Geschütze schweigen, solange eigene Leute am Ziel sind, und die Vorschau sagt es', () => {
    const k = still(); setzeHin(k, LERCHE, 19, 17);
    const b = { art: 'unterstuetzen', verbaende: [UHU], ziel: F(19, 19) } as const, p = vorschau(k, 0, b);
    expect(p.ok && p.hinweise).toContain(TEXTE.HINWEISE.eigene);
    befiehl(k, 0, b); laufe(k, 1); setzeHin(k, LERCHE, 19, 18); k.verbaende[LERCHE].moral = 100; laufe(k, 10); expect(k.granaten).toHaveLength(0);
  });
});

describe('Stadtschlacht: Moral und Ende', () => {
  it('Wer mürbe ist, geht zurück, wer am Ende ist, läuft, und wer umstellt ist, gibt auf', () => {
    const k = still(), v = k.verbaende[V1]; setzeHin(k, V1, 19, 22); laufe(k, 1);
    v.moral = 25; laufe(k, 1); expect(v.zustand).toBe('weicht');
    expect(grund(k, 1, { art: 'halten', verbaende: [V1] })).toContain('zurück');
    v.moral = 60; laufe(k, 1); expect(v.zustand).toBe('kaempft');
    v.moral = 10; laufe(k, 1); expect(v.zustand).toBe('flieht');
    laufe(k, 120); expect(v.zustand).toBe('geflohen');
    const w = k.verbaende[V1 + 1]; w.moral = 10; w.kessel = true; laufe(k, 1); expect(w.zustand).toBe('ergeben');
  });
  it('Nur wer die Altstadt ganz hat, gewinnt sofort. Sonst entscheidet, wem sie am Schluss gehört', () => {
    const k = still(), ziel = viertelNr(k, 'altstadt'); k.anteil[ziel] = 100; laufe(k, 1); expect(k.ausgang).toEqual({ sieger: 0, durch: 'ziel' });
    const l = still(); laufe(l, 600, () => { if (gefragt(l) !== null) befiehl(l, gefragt(l)!, { art: 'antwort', ja: false }); });
    expect(l.ausgang).toEqual({ sieger: 1, durch: 'zeit' }); expect(sekunde(l)).toBe(SCHLACHT.dauer);
    expect(grund(l, 0, { art: 'halten', verbaende: [0] })).toContain('vorbei');
  });
  it('Aufgeben beendet es sofort, ohne Gründe', () => {
    const k = still(); befiehl(k, 0, { art: 'aufgeben' });
    expect(schlussbericht(k, 0)).toMatchObject({ gewonnen: false, gruende: [] }); expect(schlussbericht(k, 1)!.gewonnen).toBe(true);
  });
  it('Das nächste Gefecht beginnt in der Stadt, wie das vorige sie hinterließ', () => {
    const k = spiele(6), stand = stadtstand(k), l = neueSchlacht({ startwert: 9, stand });
    expect(l.haeuser).toEqual(k.haeuser); expect(l.schutt).toEqual(k.schutt); expect(l.bruecke).toBe(k.bruecke);
    expect(l.besitzer[viertelNr(l, 'altstadt')]).toBe(1);
    befiehl(l, 0, { art: 'los' }); laufe(l, 600); expect(l.phase).toBe('ende'); expect(sekunde(l)).toBeGreaterThan(60);
    expect(k.haeuser).toEqual(stand.haeuser);
  });
});

describe('Stadtschlacht: Wendepunkte', () => {
  const bruecke = (selbst: Seite): Schlacht => {
    const k = neueSchlacht({ startwert: 5, selbst, plaene: ['bruecke', 'riegel'] }); befiehl(k, 0, { art: 'los' }); k.barrikaden = [];
    for (const v of k.verbaende) setzeHin(k, v.nr, v.seite ? 2 : 50, v.seite ? 40 : 3);
    k.takt = takte(SCHLACHT.dauer * WENDE.frueh); setzeHin(k, V1, 19, 21); setzeHin(k, 0, 19, 18); setzeHin(k, 1, 18, 13); setzeHin(k, 2, 20, 11); setzeHin(k, 3, 17, 12);
    return k;
  };
  it('Eine Frage an den Spieler hält das Gefecht an. Gesprengt wird mit Vorwarnung, dann ist die Brücke weg', () => {
    const k = bruecke(1); laufe(k, 2);
    expect(frage(k, 1)?.art).toBe('sprengen'); expect(frage(k, 0)).toBeNull();
    const takt = k.takt; laufe(k, 5); expect(k.takt).toBe(takt);
    expect(befiehl(k, 0, { art: 'antwort', ja: false }).ok).toBe(false);
    befiehl(k, 1, { art: 'antwort', ja: true }); laufe(k, 1);
    expect(sprengungIn(k)).toBeGreaterThan(WENDE.vorlauf - 2); expect(stadtzustand(k, 0).bruecke).toBe('geladen'); expect(funk(k, 0).some(f => f.art === 'kabel')).toBe(true);
    laufe(k, WENDE.vorlauf + 1);
    expect(k.bruecke).toBe(false); expect(stadtzustand(k, 0).bruecke).toBe('weg'); expect(k.verbaende.every(v => !WIEN.zeilen[Math.round(v.y)][Math.round(v.x)].includes('='))).toBe(true);
    const p = vorschau(k, 1, { art: 'vorruecken', verbaende: [V1], ziel: F(19, 12) }); expect(!p.ok || p.wege[0].weg.every(([x, y]) => WIEN.zeilen[y][x] !== '=')).toBe(true);
  });
  it('Führt der General, antwortet er nach wenigen Sekunden selbst', () => {
    const k = bruecke(0); laufe(k, 1 + WENDE.bedenkzeit + 1);
    expect(k.wende?.art).toBe('sprengung'); expect(k.wende!.stand).not.toBe('frage'); expect(frage(k, 0)).toBeNull();
  });
  it('Freier Abzug: Der Angreifer bietet an, der Verteidiger entscheidet', () => {
    const lage = (): Schlacht => { const k = still(); k.barrikaden = []; laufe(k, 1); k.takt = takte(SCHLACHT.dauer * WENDE.ab); k.besitzer[viertelNr(k, 'bahnhof')] = 0; for (const v of k.verbaende) if (v.seite) v.moral = 45; for (const v of k.verbaende) v.getroffen = k.takt; laufe(k, 1); return k; };
    const k = lage(); expect(frage(k, 0)?.art).toBe('anbieten');
    befiehl(k, 0, { art: 'antwort', ja: true }); laufe(k, 1); expect(frage(k, 1)?.art).toBe('annehmen');
    befiehl(k, 1, { art: 'antwort', ja: true }); laufe(k, 1); expect(k.ausgang).toEqual({ sieger: 0, durch: 'abzug' });
    const l = lage(); befiehl(l, 0, { art: 'antwort', ja: false }); laufe(l, 5); expect(l.phase).toBe('gefecht'); expect(gefragt(l)).toBeNull();
  });
  it('Der Zug kommt nur, wenn der Bahnhof noch dem Verteidiger gehört', () => {
    for (const besitzer of [1, 0] as const) {
      const k = still(); k.takt = takte(SCHLACHT.dauer * WENDE.halb); k.besitzer[viertelNr(k, 'bahnhof')] = besitzer; const n = k.verbaende.length; laufe(k, 2);
      expect(k.wende?.art).toBe(besitzer ? 'entsatz' : 'keinZug'); expect(k.verbaende).toHaveLength(n + besitzer);
    }
  });
});

describe('Stadtschlacht: General', () => {
  it('Er übernimmt mittendrin und gibt wieder ab, ohne laufende Befehle zu vergessen', () => {
    const k = neueSchlacht({ startwert: 5, selbst: 0 }); befiehl(k, 0, { art: 'los' }); laufe(k, 20);
    expect(k.verbaende.filter(v => v.seite === 0).every(v => !v.weg.length)).toBe(true);
    befiehl(k, 0, { art: 'general', an: true }); laufe(k, 6); expect(k.verbaende.some(v => v.seite === 0 && v.weg.length)).toBe(true);
    const wege = k.verbaende.map(v => v.ziel); befiehl(k, 0, { art: 'general', an: false }); expect(k.verbaende.map(v => v.ziel)).toEqual(wege);
  });
  it('Wer vom Spieler einen Befehl hat, folgt dem Spieler, bis der General wieder übernimmt', () => {
    const k = neueSchlacht({ startwert: 5 }); befiehl(k, 0, { art: 'los' });
    befiehl(k, 0, { art: 'vorruecken', verbaende: [LERCHE], ziel: F(10, 11) }); const ziel = k.verbaende[LERCHE].ziel; laufe(k, 10);
    expect(k.verbaende[LERCHE].ziel).toBe(ziel); expect(verbandsansichten(k, 0)[LERCHE].vonDir).toBe(true);
  });
});

describe('Stadtschlacht: Dreiwasser', () => {
  const inf = (n: number, wer: string, staerke = 90): Ankunft[] => Array.from({ length: n }, (_, i) => ({ art: 'infanterie', name: `${wer} ${i}`, staerke })), panzer: Ankunft = { art: 'panzer', name: 'Panzer', staerke: 90 }, rohr: Ankunft = { art: 'artillerie', name: 'Rohr', staerke: 90 };
  it('Jeder Stadtplan geht auf: Viertel, Orte, Plätze und Barrikaden liegen richtig, und jeder Plan kommt ans Ziel', () => {
    for (const [stadt, s] of Object.entries(STAEDTE)) {
      const k = neueSchlacht({ startwert: 1, stadt }), m = karteVon(k), da = (x: number, y: number): string => m.plan.viertel[m.viertel[y * m.breite + x]]?.id, zeichen = (x: number, y: number): string => s.zeilen[y][x];
      expect(new Set(s.zeilen.map(z => z.length)).size, stadt).toBe(1); for (const z of s.zeilen.join('')) expect(BODEN[z], z).toBeDefined();
      const erreicht = new Set<number>(); suche(k, ort(k, s.kern), kostenfeld(k, false, 1), f => { erreicht.add(f); return false; });
      expect(erreicht.size).toBeGreaterThan(1000); for (const f of erreicht) if (m.zeichen[f] !== '=' && m.viertel[f] < 0) throw new Error(`${stadt}: Feld ${f % m.breite} ${Math.floor(f / m.breite)} gehört zu keinem Viertel`);
      for (const v of s.viertel) expect(m.viertel.includes(s.viertel.indexOf(v)), v.id).toBe(true);
      for (const [o, [x, y]] of Object.entries(s.orte)) expect(m.fuss[y * m.breite + x], `${stadt} ${o}`).toBeGreaterThan(0);
      expect(da(...s.orte[s.kern])).toBe(s.ziel); expect(da(...s.orte[s.gleis.ort])).toBe(s.gleis.viertel); expect(da(...s.orte[s.bruecke!.kopf])).toBe(s.ziel);
      for (const x of s.stellen) for (const [a, b] of x.felder) expect(zeichen(a, b), x.name).toBe('.');
      s.seiten.forEach((seite, nr) => { for (const t of seite.truppen) { expect(seite.zone, t.name).toContain(da(t.x, t.y)); expect((t.art === 'infanterie' ? m.fuss : m.rad)[t.y * m.breite + t.x], t.name).toBeGreaterThan(0); } for (const o of seite.geschuetz ?? []) { const [x, y] = s.orte[o]; expect(m.rad[y * m.breite + x], `${nr} ${o}`).toBeGreaterThan(0); } });
      for (const p of Object.values(s.plaene)) {
        expect(p.schritte).toHaveLength(3); expect(p.trupps.every(x => x.etappen.every(o => s.orte[o]))).toBe(true); expect((p.barrikaden ?? []).length).toBeLessThanOrEqual(s.seiten[p.seite].barrikaden);
        if (!p.seite) for (const x of p.trupps) { expect(x.etappen.at(-1)).toBe(s.kern); for (const o of x.etappen.slice(0, -1)) expect(s.wohin[o], o).toBeDefined(); x.etappen.slice(1).forEach((o, i) => { const von = ort(k, x.etappen[i]), nach = ort(k, o); k.barrikaden = []; expect(suche(k, von, kostenfeld(k, false, 0), f => f === nach), `${x.etappen[i]} ${o}`).not.toBeNull(); }); }
      }
    }
  });
  it('Auch kleine und schiefe Besetzungen kämpfen zu Ende, unter ihren Namen, und mehr Leute helfen', () => {
    const quote = (an: Ankunft[], wehr: Ankunft[]): number => { let siege = 0; for (let i = 1; i <= 8; i++) { const k = spiele(i, { stadt: 'dreiwasser', a: 'aussen', truppen: [an, wehr] }); expect(k.ausgang).toBeDefined(); expect(k.verbaende.filter(v => !v.entsatz).map(v => v.name)).toEqual([...an, ...wehr].map(v => v.name)); expect(JSON.stringify([besprechung(k, 0), schlussbericht(k, 0), funk(k, 0)])).not.toMatch(/undefined|NaN/); siege += +!k.ausgang!.sieger; } return siege; };
    const viele = quote([...inf(4, 'Ahorn'), panzer, rohr], inf(2, 'Granit'));
    expect(viele).toBeGreaterThanOrEqual(6); expect(quote([...inf(2, 'Ahorn'), rohr], inf(2, 'Granit'))).toBeLessThan(viele);
    quote(inf(2, 'Ahorn'), inf(1, 'Granit')); quote([...inf(1, 'Ahorn'), rohr], [panzer, ...inf(1, 'Granit', 60)]); quote([...inf(4, 'Ahorn'), panzer, rohr], [...inf(4, 'Granit'), ...inf(1, 'Wache', 60)]);
  }, 60_000);
  it('Ist die Stadt abgeschnitten, kommt kein Zug, und niemand redet davon', () => {
    for (let i = 1; i <= 6; i++) { const k = spiele(i, { stadt: 'dreiwasser', ohneZug: true }); expect(['entsatz', 'keinZug']).not.toContain(k.wende?.art); expect(JSON.stringify([besprechung(k, 0), funk(k, 0), schlussbericht(k, 0)])).not.toMatch(/Zug\b/); }
    expect(besprechung(neueSchlacht({ startwert: 1, stadt: 'dreiwasser', selbst: 0 }), 0).text).toMatch(/Zug/);
  }, 30_000);
  it('Wer über die Brücke will, geht wirklich erst ins Bahnviertel, obwohl viele näher am Brückenkopf stehen', () => {
    const k = neueSchlacht({ startwert: 4, stadt: 'dreiwasser', selbst: 0, plaene: ['bahnhof'] }); befiehl(k, 0, { art: 'los' });
    expect(naechsterSchritt(k, 0)?.ort).toBe('chaussee'); expect(DREIWASSER.plaene.speicher.vorschlag).toBe(true);
  });
});

describe('Stadtschlacht: Texte', () => {
  it('Alle Texte sind kurz und ohne Gedankenstriche, Platzhalter bleiben keine übrig', () => {
    const alle: string[] = [], sammle = (o: unknown): void => { if (typeof o === 'string') alle.push(o); else if (o && typeof o === 'object') Object.values(o).forEach(sammle); };
    sammle(TEXTE); for (const s of Object.values(STAEDTE)) { sammle(s.besprechung); sammle(Object.values(s.plaene).map(p => [p.name, p.schritte, p.ohneRohre])); }
    expect(alle.length).toBeGreaterThan(150);
    for (const t of alle) { expect(t).not.toMatch(/[–—]| - /); expect(t.length, t).toBeLessThan(170); }
    for (const startwert of [1, 2, 3, 4, 5, 6]) for (const stadt of Object.keys(STAEDTE)) { const k = spiele(startwert, { stadt }); for (const s of [0, 1] as const) expect(JSON.stringify([besprechung(k, s), funk(k, s), zeitleiste(k, s), schlussbericht(k, s), menuetexte(k)])).not.toMatch(/\{\w+[|}]|undefined|NaN/); }
  });
  it('Zu jedem Posten im Buch gibt es einen Satz, und jeder Schluss nennt zwei verschiedene Gründe', () => {
    /* Die Gründe behaupten nichts, was nicht war: „zu spät“ heißt es nur, wenn er früher nicht drin war, „kaum zum Schuss“ nur, wenn sie kaum schoss. */
    let zeit = 0;
    for (let n = 1; n <= 12; n++) for (const a of ['general', 'beschuss']) {
      const k = spiele(n, { a }), ids = werteAus(k)!.gruende.map(g => g.id), drin = k.meldungen.some(e => e.was === 'gewinnt' && e.wer === 0 && e.viertel === viertelNr(k, WIEN.ziel) && e.takt < takte(360));
      if (k.ausgang!.durch === 'zeit') { zeit++; expect(ids).not.toContain(drin ? 'zeit' : 'drin'); }
      expect(ids.filter(id => /bruecke|gesprengt/.test(id)).length, `${a} ${n}`).toBeLessThan(2);
      if (ids.includes('ohne artillerie')) expect(k.verbaende[UHU].salven ?? 0).toBeLessThan(20);
    }
    expect(zeit).toBeGreaterThan(2);
    for (const p of Object.keys(UEBLICH)) expect(TEXTE.GRUENDE[0][p] ?? TEXTE.GRUENDE[1][p], p).toBeDefined();
    for (const startwert of [1, 2, 3, 4, 5, 6]) for (const a of ['general', 'frontal']) { const b = schlussbericht(spiele(startwert, { a }), 0)!; expect(b.gruende).toHaveLength(2); expect(b.gruende[0].titel).not.toBe(b.gruende[1].titel); }
  });
  it('Funk und Ereignisse passen zusammen: Jede Zeile kommt genau einmal', () => {
    const k = neueSchlacht({ startwert: 5 }); befiehl(k, 0, { art: 'los' }); const zeilen: string[] = []; let salven = 0, einschlaege = 0;
    laufe(k, 600, () => { for (const e of ereignisse(k, 0)) { if (e.art === 'funk') zeilen.push(e.meldung.text); if (e.art === 'salve') salven++; if (e.art === 'einschlag') einschlaege++; } });
    expect(zeilen).toEqual(funk(k, 0, 1).map(f => f.text)); expect(salven).toBeGreaterThan(50); expect(einschlaege).toBeGreaterThan(20);
  });
});
