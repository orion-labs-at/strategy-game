import { describe, expect, it } from 'vitest';
import { amtstermine, amtszeit } from '../src/amtszeitsicht';
import { gegner } from '../src/gegnersicht';
import { alsText, ausText, fuehreAus, landrat, monat, schritt, schritteProMonat, ursachen, type Partie, type Staat, type Vorwurf } from '../src/logik';
import { gegnerMonat, istErledigt } from '../src/logik/gegner';
import { zielauswahl, zielMonat } from '../src/logik/rang';
import { wortMonat } from '../src/logik/wort';
import { WORT } from '../src/werte/amtszeit';
import { LANDRAT } from '../src/werte/rat';
import { GEGNER } from '../src/werte/gegner';
import { ERINNERUNG, gegnerfigur, SPRUCH_NUECHTERN } from '../src/werte/gegnertexte';
import { GRUPPENLISTE, VERSPRECHEN, VERSPRECHEN_REGEL, WAHLVERSPRECHEN, type Oppositionspartei, type Versprechen } from '../src/werte/politik';
import { ZIELE, ZIELLISTE, zielwerte, type Zielart } from '../src/werte/ziele';
import { regiere, westpartie } from './amtszeithilfen';

const JE = schritteProMonat(westpartie(1));
const lade = (text: string): Partie => { const e = ausText(text); if (!e.ok) throw new Error(e.grund); return e.partie; };
/** Startwert 2 gewinnt die erste Wahl in Monat 30 mit großem Abstand. */
const IM_WAHLKAMPF = alsText(regiere(westpartie(2), 'KB', 26)), NACH_DEM_SIEG = alsText(regiere(westpartie(2), 'KB', 30 + 1 / JE));
const gewonnen = (): [Partie, Staat] => { const p = lade(NACH_DEM_SIEG); return [p, p.staaten[0]]; };
const satt = (s: Staat): void => { s.vorrat.nahrung = s.vorrat.kohle = 900; s.hunger = 0; };
const zustimmung = (s: Staat, text: string): number => { const n = s.bezirke[0].nachhall.find(x => x.text === text); return n ? Object.values(n.wert)[0]! : 0; };
/** Ein Wort von der letzten Wahl, ein Jahr später: geprüft wird genau jetzt. */
function einJahrSpaeter(was: Versprechen, stand: number, hielt: boolean, lage: (s: Staat, p: Partie) => void): [Partie, Staat] {
  const [p, s] = gewonnen();
  s.amtszeit!.wort = { was, stand, hielt, bis: 42 };
  p.takt = 41 * JE;
  wortMonat(p, s);
  expect(s.amtszeit!.wort).toBeDefined();
  p.takt = 42 * JE;
  s.politik.glaubwuerdig = 0.8;
  p.chronik = p.chronik.filter(x => x.anlass !== 'gehalten' && x.anlass !== 'gebrochen');
  lage(s, p);
  wortMonat(p, s);
  expect(s.amtszeit).not.toHaveProperty('wort');
  return [p, s];
}
const steuern = (n: number) => (s: Staat): void => { Object.assign(s.steuern, { lohn: n, gewinn: n, verbrauch: n }); };

describe('Dein Wort vor der Wahl', () => {
  it('nimmt der Wahlabend mit, samt dem Stand vom Tag, an dem du es gabst', () => {
    for (const bricht of [false, true]) {
      const p = lade(IM_WAHLKAMPF), [s] = p.staaten, q = s.politik;
      q.versprechen = { was: 'keineSteuer', bis: 29, stand: 60, wahl: true };
      steuern(20)(s);
      while (monat(p) < 29) { satt(s); steuern(20)(s); if (bricht) s.steuern.lohn = 25; schritt(p); }
      expect(q.wahlwort).toEqual({ was: 'keineSteuer', stand: 60, hielt: !bricht });
      const q2 = lade(alsText(p)).staaten[0].politik;
      expect(q2.wahlwort).toEqual(q.wahlwort);
      while (monat(p) < 30) { satt(s); if (bricht) s.steuern.lohn = 25; for (const b of s.bezirke) for (const g of GRUPPENLISTE) b.stimmung[g] = 80; schritt(p); }
      expect(q).not.toHaveProperty('wahlwort');
      expect(s.amtszeit!.wort).toEqual({ was: 'keineSteuer', stand: 60, hielt: !bricht, bis: 30 + WORT.nach });
      expect(amtszeit(p)!.wort).toMatchObject({ titel: 'Keine neue Steuer', steht: !bricht });
      lade(alsText(p));
    }
  });
  it('steht nicht im Stand, wenn es nichts zu merken gibt', () => {
    expect(NACH_DEM_SIEG).not.toMatch(/"wahlwort"|"wort":\{/);
    const [p, s] = gewonnen();
    for (const kaputt of [{ was: 'freibier', stand: 1, hielt: true }, { was: 'brot', stand: null, hielt: true }, { was: 'brot', stand: 1, hielt: 'ja' }]) { s.politik.wahlwort = kaputt as never; expect(ausText(alsText(p)).ok).toBe(false); }
  });
});

describe('Ein Jahr nach der Wahl', () => {
  it('zählt, was dann noch stimmt', () => {
    const faelle = [[true, 20, 'gilt', 'gehalten'], [true, 25, 'vorbei', 'gebrochen'], [false, 20, 'spaet', 'gehalten']] as const;
    for (const [hielt, satz, wie, anlass] of faelle) {
      const [p, s] = einJahrSpaeter('keineSteuer', 60, hielt, steuern(satz)), { wert, grund, text } = WORT[wie];
      expect(zustimmung(s, grund), wie).toBeCloseTo(wert, 9);
      expect(p.meldungen.at(-1)!.text).toBe(text.replace('{titel}', 'Keine neue Steuer'));
      expect(p.chronik.at(-1)).toMatchObject({ anlass, was: 'keineSteuer', monat: 42 });
      expect(s.politik.zeitung.at(-1)!.monat).toBe(42);
      expect(s.politik.glaubwuerdig).toBeCloseTo(wie === 'vorbei' ? 0.8 + WORT.glaube : 0.8, 9);
    }
    expect([WORT.gilt.wert, WORT.vorbei.wert, WORT.spaet.wert]).toEqual([3, -6, 4]);
  });
  it('kostet nichts mehr, wer es schon gebrochen hat und es dabei lässt', () => {
    const [q, s] = einJahrSpaeter('keineSteuer', 60, false, steuern(25));
    expect(q.meldungen.at(-1)!.text).toBe('Ein Jahr nach der Wahl, und immer noch nicht wahr: Keine neue Steuer. Mehr kostet es dich nicht.');
    expect([q.meldungen.at(-1)!.art, q.chronik.some(x => x.anlass === 'gebrochen'), s.politik.glaubwuerdig]).toEqual(['info', false, 0.8]);
  });
  it('bleibt fertig, was einmal fertig war, und nachholen lässt es sich auch', () => {
    for (const was of WORT.einmal) {
      expect(zustimmung(einJahrSpaeter(was, 9999, true, () => {})[1], WORT.gilt.grund), was).toBeCloseTo(3, 9);
      expect(zustimmung(einJahrSpaeter(was, 9999, false, () => {})[1], WORT.spaet.grund), was).toBe(0);
    }
    const [, s] = einJahrSpaeter('truemmer', 4, false, x => { x.zaehler.geraeumt = 4 + VERSPRECHEN_REGEL.truemmer; });
    expect(zustimmung(s, WORT.spaet.grund)).toBeCloseTo(4, 9);
  });
  it('steht vier Monate vorher in der Zeitleiste', () => {
    const [p, s] = gewonnen(), da = () => amtstermine(p).filter(t => t.art === 'versprechen');
    s.amtszeit!.wort = { was: 'brot', stand: 0, hielt: true, bis: 42 };
    p.takt = 37 * JE;
    expect(da()).toEqual([]);
    p.takt = 38 * JE;
    s.vorrat.nahrung = 900;
    expect(da()).toMatchObject([{ wann: 42, titel: 'Ein Jahr nach der Wahl: Gilt „Volle Speisekammern“ noch?', text: 'Stand heute hältst du es.' }]);
    s.vorrat.nahrung = 0;
    expect(da()[0].text).toBe(`Stand heute nicht. ${VERSPRECHEN.brot.text} Sonst kostet es dich ${-WORT.vorbei.wert} Punkte bei allen.`);
    s.amtszeit!.wort.hielt = false;
    expect(da()[0].titel).toBe('Ein Jahr nach der Wahl: Ist „Volle Speisekammern“ nachgeholt?');
  });
  it('lohnt sich zu halten: Brechen kostet mehr, als Nachholen wieder bringt', () => {
    expect(WAHLVERSPRECHEN.gebrochen + WORT.spaet.wert).toBeLessThan(WAHLVERSPRECHEN.gehalten + WORT.vorbei.wert);
  });
});

/** Zwölf Monate vor der zweiten Wahl. Diese Gruppe ist am weitesten unter dem Üblichen, also tritt ihre Partei an. */
function antritt(partei: Oppositionspartei, lage: (s: Staat, p: Partie) => void = () => {}): [Partie, Staat] {
  const [p, s] = gewonnen(), { gruppe } = gegnerfigur(partei);
  p.takt = 66 * JE;
  satt(s);
  s.gegner = undefined;
  for (const b of s.bezirke) { b.nachhall = []; b.streik = null; b.suchende = 0; for (const g of GRUPPENLISTE) b.stimmung[g] = g === gruppe ? 30 : 70; }
  for (const g of GRUPPENLISTE) s.politik.stimmung[g] = g === gruppe ? 30 : 70;
  s.gedaechtnis = {}; s.schnaps = []; s.politik.gesetze.presse = 0; steuern(20)(s);
  p.chronik = p.chronik.filter(x => x.monat < 30);
  lage(s, p);
  gegnerMonat(p, s, ursachen(p, s), 12);
  return [p, s];
}
const vorwuerfe = (s: Staat): Vorwurf[] => s.gegner!.vorwuerfe;

describe('Die Gegenseite lernt', () => {
  it('wer zweimal verloren hat, überlässt es einer anderen Partei, solange es eine gibt', () => {
    const wer = (geschlagen: Oppositionspartei[]) => antritt('hofbund', s => { s.amtszeit!.geschlagen = geschlagen; })[1].gegner!.partei;
    expect([wer([]), wer(['hofbund'])]).toEqual(['hofbund', 'hofbund']);
    expect(wer(['hofbund', 'wirtschaft', 'hofbund'])).not.toBe('hofbund');
    expect(wer(['hofbund', 'wirtschaft', 'hofbund', 'wirtschaft'])).toBe('arbeiterpartei');
    expect(wer(['hofbund', 'wirtschaft', 'hofbund', 'wirtschaft', 'arbeiterpartei', 'arbeiterpartei'])).toBe('hofbund');
  });
  it('sucht ab der zweiten Amtszeit im ganzen Land, bevor sie sich mit einer Kleinigkeit begnügt', () => {
    // Den Bauern macht die Wohnungsnot wenig aus. Dem Land schon.
    const not = (s: Staat): void => { for (const b of s.bezirke) b.suchende = Math.round(b.einwohner * 0.12); };
    const [, s] = antritt('hofbund', not), [, ohne] = antritt('hofbund', x => { not(x); delete x.amtszeit; });
    expect(vorwuerfe(ohne).map(v => v.art)).not.toContain('wohnungsnot');
    if (vorwuerfe(ohne)[0].art === 'kurios') expect(vorwuerfe(s)).toHaveLength(1);
    expect(vorwuerfe(s).map(v => v.art)).not.toContain('kurios');
  });
  it('fängt mit dem an, was dich beim letzten Mal am meisten gekostet hat', () => {
    const lage = (s: Staat): void => { s.politik.gesetze.presse = 1; s.steuern.lohn = 45; }, [, neu] = antritt('arbeiterpartei', lage), [p, s] = antritt('arbeiterpartei', x => { lage(x); x.amtszeit!.lehre = { art: 'zensur' }; });
    expect(vorwuerfe(neu).slice(0, 2).map(v => v.art)).toEqual(['steuer', 'zensur']);
    expect(vorwuerfe(s).slice(0, 2).map(v => v.art)).toEqual(['zensur', 'steuer']);
    const [erster, zweiter] = gegner(p, false)!.vorwuerfe;
    expect(erster.text).toMatch(/^Schon wieder: \S/);
    expect(zweiter.text).not.toMatch(/^Schon wieder/);
    // Eine andere Steuer ist nicht dasselbe.
    s.amtszeit!.lehre = { art: 'steuer', was: 'gewinn' };
    expect(gegner(p, false)!.vorwuerfe.some(v => v.text.startsWith('Schon wieder'))).toBe(false);
  });
  it('merkt sich am Wahlabend den teuersten offenen Vorwurf', () => {
    const p = lade(IM_WAHLKAMPF), [s] = p.staaten;
    s.steuern.lohn = 45;
    s.gegner = { wahl: 30, partei: 'arbeiterpartei', seit: 18, reise: [], vorwuerfe: [{ art: 'zensur', war: 18, damals: 1, weg: 20 }, { art: 'wort', was: 'brot', war: 12, damals: 1, zu: true }, { art: 'steuer', was: 'lohn', war: 18, damals: 45 }] };
    s.gegner.duell = { fragen: ['wort', 'steuer', 'stolz'], belege: [false, false, false], antworten: [1, 0, 0] };
    while (monat(p) < 30) { satt(s); s.steuern.lohn = 45; for (const b of s.bezirke) for (const g of GRUPPENLISTE) b.stimmung[g] = 80; schritt(p); }
    expect(s.amtszeit!.lehre).toEqual({ art: 'steuer', was: 'lohn' });
  });
  it('zeigt auf den stehenden Kran, bis die nächste Rate bezahlt ist', () => {
    const werk = (ruht: number, halt?: true) => (s: Staat): void => { s.werke = [{ was: 'autobahn', seit: 40, feld: -1, stand: 9, bezahlt: 90, stufen: [48], ruht, ...(halt && { halt }) }]; };
    expect(vorwuerfe(antritt('arbeiterpartei', werk(5))[1]).map(v => v.art)).not.toContain('baustelle');
    const [p, s] = antritt('arbeiterpartei', werk(6, true)), v = vorwuerfe(s).at(-1)!, zeile = () => gegner(p, false)!.vorwuerfe.find(x => x.art === 'baustelle')!;
    expect(v).toEqual({ art: 'baustelle', war: 60, damals: 10 });
    expect(zeile().text).toBe('Seit 6 Monaten steht der Kran. Die Leute stehen auch, aber beim Arbeitsamt.');
    expect(zeile().loesung).toBe(`Sorg dafür, dass am großen Werk weitergebaut wird. Es fehlt ${ERINNERUNG.ja}.`);
    // Weiterbauen sagen und gleich wieder anhalten hilft nicht.
    expect(fuehreAus(p, 0, { art: 'werkHalt', an: false }).ok).toBe(true);
    expect([istErledigt(p, s, v), v.weg]).toEqual([false, undefined]);
    expect(zeile().loesung).toMatch(/Es fehlt Geld, \d+ müssen dafür in der Kasse liegen\.$/);
    s.werke![0].stand = 10;
    expect(istErledigt(p, s, v)).toBe(true);
  });
  it('kennt dein Wort noch', () => {
    const nach = (anlass: 'gehalten' | 'gebrochen') => antritt('arbeiterpartei', (s, p) => { p.chronik.push({ nr: ++p.nummer, monat: 42, text: anlass, art: 'wende', bezirk: -1, wichtig: true, ton: 'beides', anlass, was: 'brot' }); s.amtszeit!.geschlagen = []; });
    const [p, s] = nach('gehalten'), [q, t] = nach('gebrochen'), { antritt: satz } = gegnerfigur('arbeiterpartei');
    expect(vorwuerfe(s).map(v => v.art)).not.toContain('wort');
    expect(gegner(p, false)!.spruch).toBe(`${satz} Na gut. „Volle Speisekammern“ hat geklappt. Reden wir über den Rest.`);
    expect(vorwuerfe(t)[0]).toMatchObject({ art: 'wort', was: 'brot', war: 42 });
    expect(gegner(q, false)!.vorwuerfe[0].text).toBe('„Volle Speisekammern“ hieß es 1952. Ich habe den Zettel noch. Er ist vergilbt, das Versprechen auch.');
    expect(gegner(q, true)!.vorwuerfe[0].text).toBe('„Volle Speisekammern“ hieß es 1952. Ich habe den Zettel noch.');
    expect(gegner(q, true)!.spruch).toBe(SPRUCH_NUECHTERN);
    t.amtszeit!.geschlagen = ['arbeiterpartei'];
    expect([gegner(q, false)!.spruch, gegner(q, true)!.spruch]).toEqual([`${ERINNERUNG.zurueck} ${ERINNERUNG.zurueckWitz}`, ERINNERUNG.zurueck]);
  });
  it('bleibt bei höchstens drei Vorwürfen, und der Stand lädt', () => {
    const [p, s] = antritt('arbeiterpartei', x => { x.politik.gesetze.presse = 1; x.steuern.lohn = 45; x.amtszeit!.lehre = { art: 'baustelle' }; x.werke = [{ was: 'autobahn', seit: 40, feld: -1, stand: 9, bezahlt: 90, stufen: [48], ruht: 8 }]; for (const b of x.bezirke) b.suchende = 60; });
    expect(vorwuerfe(s)).toHaveLength(GEGNER.vorwuerfe);
    expect(vorwuerfe(s)[0].art).toBe('baustelle');
    // Der Zeitsprung hat die neuen Innenstädte nicht fertig gebaut.
    for (const g of Object.values(p.gebaeude)) if (g.innenstadt) g.innenstadt.fertig = true;
    lade(alsText(p));
  });
});

describe('Neue Ziele', () => {
  const SPAETER = ZIELLISTE.filter(z => zielwerte(z).spaeter);
  it('stehen erst nach dem ersten Sieg zur Wahl', () => {
    expect(SPAETER).toEqual(['kuehlschrank', 'fliesen', 'werkbank']);
    const [p, s] = gewonnen(), alle = (): Set<Zielart> => { const da = new Set<Zielart>(); for (let i = 0; i < 12; i++) { s.zielAb = i; for (const z of zielauswahl(p, s)) da.add(z); } return da; };
    s.zielZuletzt = null;
    expect([...alle()]).toEqual(expect.arrayContaining(['kuehlschrank', 'werkbank']));
    delete s.amtszeit;
    for (const z of alle()) expect(SPAETER).not.toContain(z);
  });
  it('zählen ab dem Tag, an dem du sie ausrufst, und bringen fünf Punkte', () => {
    const wirkt: Record<string, (p: Partie, s: Staat) => void> = {
      kuehlschrank: (_, s) => { s.zaehler.gueter += 400; },
      fliesen: p => { let n = 0; for (const g of Object.values(p.gebaeude)) if (g.typ === 'wohnhaus' && !g.bau && (g.stufe ?? 1) < 3 && n++ < 6) g.stufe = 3; },
      werkbank: p => { let n = 0; for (const g of Object.values(p.gebaeude)) if (g.typ === 'wohnhaus' && !g.bau && n++ < 10) g.typ = 'fabrik'; },
    };
    for (const was of SPAETER) {
      const [p, s] = gewonnen();
      s.zielZuletzt = null; s.ziel = null;
      for (s.zielAb = 0; s.zielAb < 12 && !zielauswahl(p, s).includes(was); s.zielAb++);
      expect(fuehreAus(p, 0, { art: 'staatsziel', was }), was).toEqual({ ok: true });
      expect(s.ziel).toMatchObject({ was, bis: 30 + ZIELE[was].monate });
      p.takt += JE;
      zielMonat(p, s);
      expect(s.ziel, was).not.toBeNull();
      wirkt[was](p, s);
      zielMonat(p, s);
      expect([s.ziel, zustimmung(s, 'Ziel erreicht')], was).toEqual([null, 5]);
    }
  });
});

describe('Die Beraterin', () => {
  it('baut für einen Wunsch vor, solange er noch nicht zählt', () => {
    const [p, s] = gewonnen(), rat = (gueter: number, vorher = 0): [number, string] => { p.takt = (36 - vorher) * JE; satt(s); s.geld = 500; s.politik.gueter = gueter; s.ziel = null; const v = landrat(p).find(x => x.problem === 'gueter' && x.aktion.art === 'bauen')!; return [v.wert, v.grund]; };
    const [frueh, satzFrueh] = rat(0.3, 6), a = s.amtszeit!;
    expect(satzFrueh).toMatch(/„Volle Läden“ zählt in 6 Monaten\.$/);
    // Ohne zweite Amtszeit und wenn der Laden schon fast voll genug ist, bleibt es beim alten Gewicht.
    s.amtszeit = { ...a, erste: 31 };
    expect(rat(0.3, 6)[1]).not.toContain('Volle Läden');
    expect(frueh / rat(0.3, 6)[0]).toBeCloseTo(LANDRAT.wunsch.gewicht, 9);
    s.amtszeit = a;
    expect(rat(0.3, 1)[1]).toMatch(/„Volle Läden“ zählt in einem Monat\.$/);
    expect(rat(0.45, 6)[1]).not.toContain('Volle Läden');
    expect(rat(0.3)[1]).not.toContain('Volle Läden');
  });
});
