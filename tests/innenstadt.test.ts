import { beforeEach, describe, expect, it } from 'vitest';
import {
  alsText, ausText, baukosten, datum, einkaufspreis, eintraege, fuehreAus, gebaeudeVon, innenstadtProblem, landesgruende, landrat, monat, neuePartie, offeneStaedte, profilVon, raumVon, schritt, schritteProMonat, STAEDTE, stadtBei, stadtgesicht, stadtlagen, ursachen, wohnraum,
  type Aktion, type Gebaeude, type Partie, type Staat,
} from '../src/logik';
import { raeumeBezirk } from '../src/logik/bauen';
import { imBau } from '../src/logik/bauplatz';
import { chronik, faeden, zeitleiste } from '../src/lagesicht';
import { neuesSpiel } from '../src/schnittstelle';
import { gebaeudeWerte } from '../src/werte/gebaeude';
import { INNENSTAEDTE, innenstadtpreis, STADTGROESSEN, STADTSTILE, STILLISTE, type Stadtgroesse, type Stadtstil } from '../src/werte/innenstadt';
import { GRUPPENLISTE } from '../src/werte/politik';
import { WESTDEUTSCHLAND_1950 } from '../src/werte/szenarien';
import { WARENLISTE } from '../src/werte/waren';
import { entscheidungen } from '../src/weltsicht';

/* Alt oder neu aufbauen: einmal je Stadt, für immer. */

const land = (startwert = 7): Partie => neuePartie(startwert, profilVon('westdeutschland'), 'land');
const monate = (p: Partie, n: number): void => { for (let i = 0; i < n * schritteProMonat(p); i++) schritt(p); };
const stadt = (name: string) => STAEDTE.find(x => x.name === name)!;
const kern = (p: Partie, name: string): Gebaeude => p.gebaeude[p.bebaut[stadt(name).feld]];
const ruinen = (p: Partie, name: string): Gebaeude[] => gebaeudeVon(p, 0).filter(g => g.typ === 'ruine' && stadtBei(p, g.feld) === name);
const offen = (p: Partie): string[] => offeneStaedte(p).map(x => x.name);
const waehle = (p: Partie, name: string, stil: Stadtstil) => fuehreAus(p, 0, { art: 'innenstadt', stadt: name, stil });
const reich = (s: Staat): void => { s.geld = 5000; for (const w of WARENLISTE) s.vorrat[w] = 500; };
/** Räumt eine Stadt so, wie es der Spieler täte */
const raeume = (p: Partie, name: string): void => { for (let i = 0; i < 20 && ruinen(p, name).length; i++) for (const g of ruinen(p, name)) if (fuehreAus(p, 0, { art: 'raeumeStadt', gebaeude: g.nr }).ok) break; };
const punkte = (p: Partie, bezirk: number, stil: Stadtstil, groesse: Stadtgroesse): number => GRUPPENLISTE.reduce((n, g) => n + p.staaten[0].bezirke[bezirk].anteile[g] * STADTGROESSEN[groesse][stil].stimmung[g], 0);
const gruende = (p: Partie): string[] => ursachen(p, p.staaten[0]).flatMap(b => GRUPPENLISTE.flatMap(g => b[g])).filter(u => u.thema === 'innenstadt').map(u => u.text);

let p: Partie, s: Staat;
beforeEach(() => { p = land(); [s] = p.staaten; reich(s); });

describe('Die Frage', () => {
  it('kommt mit dem letzten Feld, das einzeln geräumt wird, keins früher', () => {
    expect(offen(p)).toEqual([]);
    while (ruinen(p, 'Bonn').length) {
      expect(offen(p)).not.toContain('Bonn');
      expect(ruinen(p, 'Bonn').some(g => fuehreAus(p, 0, { art: 'abreissen', gebaeude: g.nr }).ok)).toBe(true);
    }
    expect(offen(p)).toEqual(['Bonn']);
  });

  it('kommt auch nach dem Räumen der ganzen Stadt und wenn ein anderer den Bezirk räumt', () => {
    raeume(p, 'Hamburg');
    expect(offen(p)).toEqual(['Hamburg']);
    raeumeBezirk(p, s, p.bezirk[stadt('Essen').feld], 99);
    expect(offen(p)).toEqual(['Hamburg', 'Essen']);
  });

  it('steht von Anfang an offen, wenn eine Stadt ohne Trümmer beginnt', () => {
    for (const g of ruinen(p, 'Köln')) { p.bebaut[g.feld] = 0; delete p.gebaeude[g.nr]; }
    p.anfang.ruinen[STAEDTE.findIndex(x => x.name === 'Köln')] = 0;
    expect(offen(p)).toEqual(['Köln']);
    expect(waehle(p, 'Köln', 'alt')).toEqual({ ok: true });
  });

  it('gibt es nicht im Testlauf Europa', () => {
    const e = neuePartie(7);
    expect([offeneStaedte(e), entscheidungen(e).filter(x => x.art === 'innenstadt')]).toEqual([[], []]);
    expect(waehle(e, 'Bonn', 'neu')).toEqual({ ok: false, grund: innenstadtProblem(e, e.staaten[0], 'Bonn', 'neu') });
    expect(Object.values(e.gebaeude).every(g => stadtgesicht(e, g) === null)).toBe(true);
    expect(neuesSpiel(7, undefined, 'europa').lage().gebaeude.every(g => g.stil === null)).toBe(true);
  });

  it('kostet nichts, solange sie offen bleibt, und keine Abfrage ändert die Partie', () => {
    for (const { name } of STAEDTE) raeume(p, name);
    const text = alsText(p), mit = ausText(text), ohne = ausText(text);
    if (!mit.ok || !ohne.ok) throw new Error('lädt nicht');
    const frage = (q: Partie): void => { offeneStaedte(q); entscheidungen(q); zeitleiste(q); faeden(q); stadtlagen(q, 0); for (const g of Object.values(q.gebaeude)) stadtgesicht(q, g); };
    frage(p);
    expect(alsText(p)).toBe(text);
    for (let m = 0; m < 12 && !mit.partie.ende; m++) { frage(mit.partie); monate(mit.partie, 1); monate(ohne.partie, 1); }
    expect(offen(mit.partie)).toHaveLength(10);
    expect(gruende(mit.partie)).toEqual([]);
    expect(alsText(mit.partie)).toBe(alsText(ohne.partie));
  });
});

describe('Die Akte', () => {
  it('liegt je Stadt hinten in der Liste, ohne Frist und mit allem, was man wissen muss', () => {
    for (const { name } of STAEDTE) raeume(p, name);
    s.ereignis = { art: 'wiederaufbau', bis: 9, bezirk: 1, ort: 'Bonn', weil: [] };
    const alle = entscheidungen(p), staedte = alle.filter(e => e.art === 'innenstadt');
    expect(alle.map(e => e.art).slice(0, 2)).toEqual(['ereignis', 'innenstadt']);
    expect(staedte.map(e => e.schluessel)).toEqual(STAEDTE.map(x => `i-${x.name}`));
    for (const e of staedte) {
      expect([e.in, e.erinnerung]).toEqual([null, null]);
      expect(e.wahlen.map(w => w.name)).toEqual(STILLISTE.map(x => STADTSTILE[x].name));
      for (const w of e.wahlen) { expect(w.folgen.some(f => !f.gut) && w.folgen.some(f => f.gut), e.titel).toBe(true); expect(w.grund).toBeNull(); expect(w.folgen.at(-1)!.text).toMatch(/^fertig in \d+ Monaten$/); }
      expect(e.absender!.ort).toBe(e.schluessel.slice(2));
    }
    const koeln = staedte.find(e => e.schluessel === 'i-Köln')!;
    expect(koeln.absender).toEqual({ name: 'Wilhelmine Kessenich', amt: 'Bürgermeisterin', ort: 'Köln', figur: 'buergermeisterin' });
    expect(koeln.wahlen.map(w => w.folgen.map(f => f.text))).toEqual([
      ['−30 Stein', 'Arbeiter im Rheinland +1,5', 'Bauern im Rheinland +1,5', 'fertig in 12 Monaten'], ['−60 Geld', '+24 Wohnraum', 'Unternehmer im Rheinland +1,5', 'fertig in 9 Monaten'],
    ]);
  });

  it('sagt, wie viele dort eine Wohnung suchen und was vor der Wahl nicht mehr fertig wird', () => {
    raeume(p, 'Köln');
    const b = s.bezirke[p.bezirk[stadt('Köln').feld]], sagt = (suchende: number, m = 0): string => { b.suchende = suchende; p.takt = m * schritteProMonat(p); return entscheidungen(p).find(e => e.schluessel === 'i-Köln')!.ursache!; };
    expect(sagt(14.6)).toBe('Im Rheinland suchen 14 Menschen eine Wohnung.');
    expect(sagt(1.2)).toBe('Im Rheinland sucht noch ein Mensch eine Wohnung.');
    expect(sagt(0.4)).toBe('Im Rheinland hat jeder ein Dach über dem Kopf.');
    expect(sagt(0, s.politik.wahl - 12)).toBe('Im Rheinland hat jeder ein Dach über dem Kopf. Das alte Stadtbild wird erst nach der Wahl fertig.');
    expect(sagt(0, s.politik.wahl - 6)).toBe('Im Rheinland hat jeder ein Dach über dem Kopf. Vor der Wahl wird beides nicht mehr fertig.');
    p.frei = true;
    expect(sagt(0, s.politik.wahl - 6)).toBe('Im Rheinland hat jeder ein Dach über dem Kopf.');
    // Bonn liegt im selben Bezirk. Was dort entsteht, muss bei Köln niemand noch einmal bauen.
    raeume(p, 'Bonn');
    waehle(p, 'Bonn', 'neu');
    expect(sagt(14)).toBe('Im Rheinland suchen 14 Menschen eine Wohnung. Für 8 wird dort schon gebaut.');
    expect(sagt(8)).toBe('Im Rheinland suchen 8 Menschen eine Wohnung. Dort wird schon genug gebaut.');
    expect(sagt(0)).toBe('Im Rheinland hat jeder ein Dach über dem Kopf.');
  });
});

describe('Die Antwort', () => {
  it('geht nur, wenn die Trümmer weg sind, einmal je Stadt, und nur mit genug Stein oder Geld', () => {
    const nein = (name: string, stil: Stadtstil): string => { const vorher = alsText(p), r = waehle(p, name, stil); expect(r.ok).toBe(false); expect(alsText(p)).toBe(vorher); return r.ok ? '' : r.grund; };
    expect(nein('Köln', 'alt')).toMatch(/^In Köln (liegen noch \d+ Trümmerfelder|liegt noch ein Trümmerfeld)\.$/);
    expect(nein('Atlantis', 'alt')).toBe('Diese Stadt gibt es nicht.');
    raeume(p, 'Köln');
    expect(nein('Köln', 'barock' as Stadtstil)).toBe('Diese Stadt gibt es nicht.');
    s.vorrat.stein = 25; s.geld = 59;
    expect(nein('Köln', 'alt')).toBe('Es fehlt: 5 Stein.');
    expect(nein('Köln', 'neu')).toBe('Es fehlt: 1 Geld.');
    s.geld = 60;
    expect(waehle(p, 'Köln', 'neu')).toEqual({ ok: true });
    reich(s);
    expect(nein('Köln', 'alt')).toBe('Über Köln ist schon entschieden. Das bleibt so.');
    monate(p, 7);
    expect(nein('Köln', 'neu')).toBe('Über Köln ist schon entschieden. Das bleibt so.');
  });

  it.each(STILLISTE)('%s: bezahlt sofort, wirkt erst mit der Fertigstellung', stil => {
    raeume(p, 'Hannover');
    const w = innenstadtpreis('Hannover', stil), g = kern(p, 'Hannover'), b = p.bezirk[g.feld], raum = raumVon(g), { bauen } = s.buch.ausgaben, { stein } = s.buch.ab, stand = p.kartenstand, bald = imBau(p, 0)[b].wohnraum, meldung = p.nummer;
    expect(waehle(p, 'Hannover', stil)).toEqual({ ok: true });
    expect([5000 - s.geld - bauen, s.buch.ausgaben.bauen - bauen, 500 - s.vorrat.stein, s.buch.ab.stein - stein]).toEqual([w.geld, w.geld, w.stein, w.stein]);
    expect(p.kartenstand).toBeGreaterThan(stand);
    expect(p.meldungen.at(-1)).toMatchObject({ text: `Hannover baut auf. Fertig im ${datum(w.monate)}.`, feld: g.feld });
    expect(zeitleiste(p).find(t => t.titel === 'Hannover ist fertig')).toMatchObject({ art: 'bau', in: w.monate, feld: g.feld, bezirk: b });
    expect(faeden(p).filter(x => x.includes('Hannover'))).toEqual([`In ${w.monate} Monaten ist Hannover fertig. ${STADTSTILE[stil].termin}`]);
    expect(offen(p)).toEqual([]);
    for (let m = 0; m < w.monate; m++) {
      // Ein Haus im selben Bezirk könnte dazukommen, hier baut aber niemand.
      expect([raumVon(g), imBau(p, 0)[b].wohnraum - bald, gruende(p), stadtgesicht(p, g)!.art, g.innenstadt!.fertig]).toEqual([raum, w.wohnraum, [], stil, false]);
      expect(stadtgesicht(p, g)!.bau).toBeCloseTo(m / w.monate, 6);
      reich(s); monate(p, 1);
    }
    expect(monat(p)).toBe(w.monate);
    expect([raumVon(g), imBau(p, 0)[b].wohnraum - bald, g.innenstadt!.fertig, stadtgesicht(p, g)]).toEqual([raum + w.wohnraum, 0, true, { art: stil, bau: null }]);
    expect(new Set(gruende(p))).toEqual(new Set([STADTSTILE[stil].grund]));
    expect(p.meldungen.some(m => m.nr > meldung && m.art === 'gut' && m.feld === g.feld && m.text.startsWith(stil === 'alt' ? 'Hannover hat sein altes Gesicht wieder.' : 'Hannover ist neu.'))).toBe(true);
    // Als Wende, nicht als Entscheidung: Sonst erklärt die Beraterin die erste Depesche nicht mehr.
    expect(chronik(p).filter(x => /Hannover (hat sein|ist neu)/.test(x.text)).map(x => [x.art, x.bezirk])).toEqual([['wende', b]]);
  });

  it('gibt der Stadt ihr Gesicht: Rathaus sofort, Wohnhäuser mit der Fertigstellung, spätere gleich mit', () => {
    raeume(p, 'Essen');
    const haeuser = (): Gebaeude[] => Object.values(p.gebaeude).filter(g => g.typ === 'wohnhaus' && stadtBei(p, g.feld) === 'Essen'), art = (g: Gebaeude) => stadtgesicht(p, g)?.art ?? null;
    expect(art(kern(p, 'Essen'))).toBe('offen');
    waehle(p, 'Essen', 'neu');
    expect(haeuser().map(art)).toEqual(haeuser().map(() => null));
    for (let m = 0; m < innenstadtpreis('Essen', 'neu').monate; m++) { reich(s); monate(p, 1); }
    const { nr } = haeuser()[0], neu = { ...haeuser()[0], feld: haeuser()[0].feld };
    expect(new Set(haeuser().map(art))).toEqual(new Set(['neu']));
    expect([art(neu), art(kern(p, 'Köln')), stadtgesicht(p, Object.values(p.gebaeude).find(g => g.typ === 'zeche')!)]).toEqual(['neu', 'offen', null]);
    expect(p.gebaeude[nr].innenstadt).toBeUndefined();
    // Beim Bauen zeigt schon die Vorschau unter der Maus den Stil der Stadt.
    const spiel = neuesSpiel(7);
    expect(spiel.laden(alsText(p)).ok).toBe(true);
    const vorschau = (typ: 'wohnhaus' | 'zeche', stadt: string) => spiel.pruefeBau(typ, kern(p, stadt).feld + 1).stil;
    expect([vorschau('wohnhaus', 'Essen'), vorschau('wohnhaus', 'Köln'), vorschau('zeche', 'Essen')]).toEqual(['neu', null, null]);
  });

  it('fasst mehrere Städte im Bezirk zu einer Zeile je Stil zusammen', () => {
    for (const [name, stil] of [['Hamburg', 'alt'], ['Hannover', 'alt'], ['Bremen', 'neu']] as const) kern(p, name).innenstadt = { stil, seit: 0, bis: 1, fertig: true };
    const b = ursachen(p, s)[p.bezirk[stadt('Hamburg').feld]], zeilen = (g: 'arbeiter' | 'bauern' | 'unternehmer') => b[g].filter(u => u.thema === 'innenstadt').map(u => [u.text, u.wert]);
    expect([zeilen('arbeiter'), zeilen('bauern'), zeilen('unternehmer')]).toEqual([[['Das alte Stadtbild', 2.5]], [['Das alte Stadtbild', 2.5]], [['Die neue Innenstadt', 0.5]]]);
  });
});

describe('Post aus der fertigen Stadt', () => {
  it('kommt erst mit der Fertigstellung, von derselben Person, und nennt genau das, was die Akte versprochen hat', () => {
    for (const stil of STILLISTE) {
      const q = land(), spiel = neuesSpiel(7), post = (name: string) => spiel.staedte().find(x => x.name === name)!.innenstadt.post, versprochen = new Map<string, { von: string; bringt: string[] }>();
      reich(q.staaten[0]);
      for (const { name } of STAEDTE) { raeume(q, name); reich(q.staaten[0]); }
      for (const e of entscheidungen(q).filter(x => x.art === 'innenstadt')) {
        const w = e.wahlen.find(x => (x.aktion as Extract<Aktion, { art: 'innenstadt' }>).stil === stil)!;
        versprochen.set(e.absender!.ort, { von: e.absender!.name, bringt: w.folgen.filter(f => f.gut).map(f => f.text) });
        expect(fuehreAus(q, 0, w.aktion).ok, e.titel).toBe(true);
      }
      expect(versprochen.size).toBe(10);
      expect(spiel.laden(alsText(q)).ok).toBe(true);
      for (const { name } of STAEDTE) expect(post(name), name).toBeNull();
      monate(q, 12);
      expect(spiel.laden(alsText(q)).ok).toBe(true);
      for (const { name } of STAEDTE) expect(post(name), name).toMatchObject({ text: INNENSTAEDTE[name].post[stil], ...versprochen.get(name) });
    }
  });

  it('passt auf die Karte: höchstens 110 Zeichen, jede anders', () => {
    const alle = Object.values(INNENSTAEDTE).flatMap(x => Object.values(x.post));
    expect(new Set(alle).size).toBe(20);
    for (const t of alle) expect(t.length, t).toBeLessThanOrEqual(110);
  });
});

describe('Das Dilemma', () => {
  const groessen = Object.keys(STADTGROESSEN) as Stadtgroesse[];

  it('gilt in jeder Größe und jedem Bezirk: Alt ist beliebter, neu ist schneller und schafft Wohnungen', () => {
    for (const k of groessen) {
      const { alt, neu } = STADTGROESSEN[k];
      s.bezirke.forEach((b, i) => expect(punkte(p, i, 'alt', k), `${k} in ${b.name}`).toBeGreaterThan(punkte(p, i, 'neu', k) * 1.2));
      expect(neu.monate).toBeLessThan(alt.monate);
      expect([alt.geld, alt.wohnraum, neu.stein]).toEqual([0, 0, 0]);
      expect(neu.wohnraum).toBeGreaterThan(0);
      expect(alt.aufbau).toBeGreaterThanOrEqual(neu.aufbau);
    }
  });

  it('macht neu nie zum Geschäft: Es kostet mehr als die Notwohnungen, die es erspart', () => {
    const { kosten, geld } = baukosten(p, s, 'wohnhaus'), haus = geld + eintraege(kosten).reduce((n, [w, menge]) => n + menge * einkaufspreis(p, w), 0), { wohnraum } = gebaeudeWerte('wohnhaus');
    for (const k of groessen) { const { neu } = STADTGROESSEN[k]; expect(neu.geld, k).toBeGreaterThan(neu.wohnraum / (wohnraum ?? 14) * haus * 1.2); }
  });

  it('lässt sich mit den eigenen Trümmern bezahlen: höchstens 7 Stein je Feld', () => {
    const { stein } = gebaeudeWerte('ruine').raeumen!.bringt;
    for (const { name } of STAEDTE) expect(innenstadtpreis(name, 'alt').stein, name).toBeLessThanOrEqual(WESTDEUTSCHLAND_1950.staedte[name].ruinen * stein!);
    expect(Object.keys(INNENSTAEDTE).sort()).toEqual(STAEDTE.map(x => x.name).sort());
  });

  it.each(STILLISTE)('entscheidet allein keine Wahl: alle zehn %s bringen höchstens 1,6 Punkte', stil => {
    for (const { name } of STAEDTE) kern(p, name).innenstadt = { stil, seit: 0, bis: 1, fertig: true };
    const zeile = landesgruende(p, s).gruende.filter(x => x.thema === 'innenstadt');
    expect(zeile.map(x => x.text)).toEqual([STADTSTILE[stil].grund]);
    expect(zeile[0].zahl).toBeGreaterThan(0.3);
    expect(zeile[0].zahl).toBeLessThanOrEqual(1.6);
  });
});

describe('Spielstand', () => {
  const lade = (text: string): Partie => { const e = ausText(text); if (!e.ok) throw new Error(e.grund); return e.partie; };

  it('gleicher Startwert und gleiche Antworten ergeben die gleiche Partie, auch über Speichern hinweg', () => {
    const spiele = (speichern: boolean): string => {
      let q = land(3);
      for (let m = 0; m < 10; m++) {
        reich(q.staaten[0]);
        for (const { name } of STAEDTE.slice(m, m + 1)) raeume(q, name);
        for (const [i, name] of offen(q).entries()) waehle(q, name, i % 2 ? 'neu' : 'alt');
        monate(q, 1);
        if (speichern) q = lade(alsText(q));
      }
      expect(Object.values(q.gebaeude).filter(g => g.innenstadt)).toHaveLength(10);
      expect(Object.values(q.gebaeude).some(g => g.innenstadt?.fertig)).toBe(true);
      return alsText(q);
    };
    expect(spiele(true)).toBe(spiele(false));
  });

  it('alte Stände laden, beschädigte Einträge nicht', () => {
    expect(alsText(p)).not.toContain('innenstadt');
    expect(ausText(alsText(p)).ok).toBe(true);
    raeume(p, 'Bonn');
    waehle(p, 'Bonn', 'alt');
    expect(lade(alsText(p)).gebaeude[s.sitz].innenstadt).toEqual({ stil: 'alt', seit: 0, bis: 6, fertig: false });
    const mit = (nr: number, innenstadt: unknown): boolean => { const q = JSON.parse(alsText(p)) as Partie; (q.gebaeude[nr] as unknown as Record<string, unknown>).innenstadt = innenstadt; return ausText(JSON.stringify(q)).ok; };
    const heil = { stil: 'neu', seit: 0, bis: 6, fertig: false }, haus = gebaeudeVon(p, 0).find(g => g.typ === 'wohnhaus')!.nr;
    expect(mit(s.sitz, heil)).toBe(true);
    for (const kaputt of [null, {}, 'alt', { ...heil, stil: 'barock' }, { ...heil, bis: null }, { ...heil, bis: 0 }, { ...heil, seit: '0' }, { ...heil, fertig: 1 }]) expect(mit(s.sitz, kaputt), JSON.stringify(kaputt)).toBe(false);
    expect(mit(haus, heil)).toBe(false);
    // Fertig vor der Zeit, halbe Monate, Anfang in der Zukunft oder vor der Partie, ein Bau bis in alle Ewigkeit
    for (const kaputt of [{ ...heil, fertig: true }, { ...heil, bis: 6.5 }, { ...heil, seit: 1 }, { ...heil, seit: -3 }, { ...heil, bis: 1e9 }]) expect(mit(s.sitz, kaputt), JSON.stringify(kaputt)).toBe(false);
  });

  it('der Name einer entschiedenen Stadt gehört zu ihrem Feld', () => {
    raeume(p, 'Köln');
    waehle(p, 'Köln', 'neu');
    // `toString` steht in jedem Objekt. Damit lud der Stand früher und das Spiel stürzte beim ersten Bild ab.
    const als = (name: string): boolean => { const q = JSON.parse(alsText(p)) as Partie; q.gebaeude[kern(p, 'Köln').nr].name = name; return ausText(JSON.stringify(q)).ok; };
    expect(['Köln', 'München', 'toString', 'Atlantis', ''].map(als)).toEqual([true, false, false, false, false]);
  });

  it('übersteht Speichern und Laden in jedem Monat des Baus und danach', () => {
    for (const [name, stil] of [['Bonn', 'neu'], ['Bremen', 'alt'], ['München', 'neu']] as const) { raeume(p, name); expect(waehle(p, name, stil).ok).toBe(true); }
    let q = lade(alsText(p));
    for (let m = 0; m < 8; m++) { monate(p, 1); monate(q, 1); q = lade(alsText(q)); expect(alsText(q)).toBe(alsText(p)); }
    expect(['Bonn', 'Bremen', 'München'].map(x => kern(q, x).innenstadt?.fertig)).toEqual([true, true, true]);
  });
});

describe('Die Beraterin rechnet die neue Innenstadt mit', () => {
  const haus = (bezirk: number) => landrat(p).find(v => v.aktion.art === 'bauen' && v.aktion.typ === 'wohnhaus' && p.bezirk[v.aktion.feld] === bezirk);
  /** Nur in diesem Bezirk sucht jemand, also will sie auch nur dort Häuser */
  const suchen = (bezirk: number, n: number): void => s.bezirke.forEach((b, i) => { b.suchende = i === bezirk ? n : 0; });
  const wort = (bis: number): void => { s.politik.versprechen = { was: 'neubau', bis, stand: wohnraum(p, 0), wahl: true }; };

  it('und sagt es dazu, sonst widerspräche ihre Zahl dem Bezirk', () => {
    raeume(p, 'Köln');
    const { bezirk: wo } = p, b = wo[stadt('Köln').feld];
    suchen(b, 40);
    expect(haus(b)?.grund).toMatch(/suchen 40 Menschen eine Wohnung\./);
    waehle(p, 'Köln', 'neu');
    p.kartenstand++;
    expect(haus(b)?.grund).toMatch(/bleiben 16 Menschen ohne Wohnung, auch wenn die neue Innenstadt fertig ist\./);
    // Das alte Stadtbild bringt keinen Wohnraum, da ändert sich auch kein Satz.
    kern(p, 'Köln').innenstadt!.stil = 'alt';
    expect(haus(b)?.grund).toMatch(/suchen 40 Menschen eine Wohnung\./);
  });

  it('und drängt nicht mehr, wenn das Versprechen vom Wohnungsbau damit rechtzeitig hält', () => {
    const draengt = (): boolean => landrat(p).some(v => v.grund.includes('hast du versprochen'));
    for (const name of ['Köln', 'Hamburg']) raeume(p, name);
    wort(12);
    expect(draengt()).toBe(true);
    waehle(p, 'Köln', 'neu');
    expect(draengt()).toBe(true);
    waehle(p, 'Hamburg', 'neu');
    expect(draengt()).toBe(false);
    // Einen Monat zu spät zählt nicht, im selben Monat schon.
    s.politik.versprechen!.bis = 8;
    expect(draengt()).toBe(true);
    s.politik.versprechen!.bis = 9;
    expect(draengt()).toBe(false);
  });

  it('und behält damit recht: Im Monat der Abrechnung fertig heißt gehalten', () => {
    for (const name of ['Köln', 'Hamburg']) { raeume(p, name); waehle(p, name, 'neu'); }
    wort(9);
    for (let m = 0; m < 9; m++) { expect(s.politik.versprechen).not.toBeNull(); reich(s); monate(p, 1); }
    expect(s.politik.versprechen).toBeNull();
    expect(p.meldungen.map(x => x.text).join(' ')).toMatch(/Versprechen gehalten/);
  });
});

describe('Bis zur Wahl', () => {
  // Wie `folge` in `szenario.test.ts`, dazu überall dieselbe Antwort, sobald sie sich bezahlen lässt.
  it.each(STILLISTE)('gewinnt, wer der Beraterin folgt und alles %s aufbaut', stil => {
    const spiel = neuesSpiel(7);
    let begonnen = 0;
    for (let i = 0; i < 30 * 96 && !spiel.lage().ende; i++) {
      if (i % 48 === 0) {
        const alle = spiel.entscheidungen(), frage = alle.find(e => e.art !== 'innenstadt'), wahl = frage?.wahlen[1]?.grund === null && frage.art !== 'versprechen' ? frage.wahlen[1] : frage?.wahlen[0];
        if (wahl) spiel.befehl(wahl.aktion);
        for (const e of alle) if (e.art === 'innenstadt') { const w = e.wahlen.find(x => (x.aktion as Extract<Aktion, { art: 'innenstadt' }>).stil === stil)!; if (!w.grund && spiel.befehl(w.aktion).ok) begonnen++; }
        const rat = spiel.berater().find(b => b.aktion && !b.fehlt);
        if (rat) spiel.befehl(rat.aktion!);
      }
      spiel.vergehe(0.25);
    }
    expect(begonnen).toBeGreaterThanOrEqual(6);
    expect(spiel.staedte().filter(x => x.innenstadt.stand === 'fertig' && x.innenstadt.stil === stil).length).toBeGreaterThanOrEqual(3);
    expect(spiel.politik().letzteWahl?.gewonnen).toBe(true);
  });
});
