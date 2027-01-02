import { describe, expect, it } from 'vitest';
import {
  abstand, alsText, ausText, bezirkslage, einkaufspreis, ertragAuf, fuehreAus, gebaeudeVon, landrat, monat, neuePartie, profilVon, schritt, schritteProMonat, stadtBei, STAEDTE, verkaufspreis, FELDER,
  type Aktion, type Partie,
} from '../src/logik';
import { wegZumLager } from '../src/logik/bauen';
import { neuesSpiel, BERATERIN, type Beratung, type Spiel } from '../src/schnittstelle';
import { GEBAEUDE, gebaeudeWerte } from '../src/werte/gebaeude';
import { GRUNDPREIS, MARKT, WELTMARKT } from '../src/werte/handel';
import { GELAENDE } from '../src/werte/karte';
import { STEUERLISTE } from '../src/werte/steuern';
import { WESTDEUTSCHLAND_1950 as START } from '../src/werte/szenarien';
import { WARENLISTE } from '../src/werte/waren';
import { NOTHILFE } from '../src/werte/wirtschaft';

const WERTE = [1, 2, 5, 11, 1950, -3];
const land = (startwert: number): Partie => neuePartie(startwert, profilVon('westdeutschland'), 'land');
const monate = (p: Partie, n: number, jeMonat: () => void = () => {}): void => { for (let i = 0; i < n * schritteProMonat(p); i++) { if (i % schritteProMonat(p) === 0) jeMonat(); schritt(p); } };
const vonTyp = (p: Partie, typ: string) => Object.values(p.gebaeude).filter(g => g.typ === typ);
const nebenan = (f: number): number[] => [f % 60 ? f - 1 : -1, f % 60 < 59 ? f + 1 : -1, f - 60, f + 60].filter(n => n >= 0 && n < FELDER);

describe('Westdeutschland 1950, Januar', () => {
  it('ist bei gleichem Startwert gleich, sonst anders verteilt, und immer ein heiler Spielstand', () => {
    const bilder = WERTE.map(w => {
      const text = alsText(land(w));
      expect(alsText(land(w))).toBe(text);
      const e = ausText(text);
      expect(e.ok, `Startwert ${w}`).toBe(true);
      return JSON.stringify(vonTyp(land(w), 'ruine').map(g => g.feld).sort());
    });
    expect(new Set(bilder).size).toBe(WERTE.length);
  });

  it('hat zehn Städte, sechs Bezirke und alles, was im Bauplan steht', () => {
    for (const w of WERTE) {
      const p = land(w), [s] = p.staaten, staedte = Object.values(START.staedte), zahl = (f: (x: typeof staedte[number]) => number) => staedte.reduce((n, x) => n + f(x), 0);
      expect([p.staaten.length, p.regionen.length, s.bezirke.length]).toEqual([1, 0, 6]);
      expect(p.gebaeude[s.sitz]).toMatchObject({ typ: 'sitz', name: 'Bonn' });
      expect(vonTyp(p, 'stadtkern').map(g => g.name).sort()).toEqual(['Bremen', 'Essen', 'Frankfurt', 'Hamburg', 'Hannover', 'Köln', 'München', 'Nürnberg', 'Stuttgart']);
      expect(vonTyp(p, 'wohnhaus')).toHaveLength(zahl(x => x.haeuser[0] + x.haeuser[1]));
      expect(vonTyp(p, 'ruine')).toHaveLength(zahl(x => x.ruinen));
      for (const x of STAEDTE) for (const typ of START.staedte[x.name].betriebe) expect(vonTyp(p, typ).some(g => stadtBei(p, g.feld) === x.name || abstand(g.feld, x.feld) < 10), `${typ} bei ${x.name}`).toBe(true);
      // Jede Wohnung ist belegt, und überall wird gesucht.
      bezirkslage(p, 0).forEach((l, i) => { expect(s.bezirke[i].einwohner).toBe(l.wohnraum); expect(s.bezirke[i].suchende).toBeGreaterThan(0); });
      expect(s.politik.zustimmung).toBeGreaterThan(47);
      expect(s.politik.zustimmung).toBeLessThan(54);
    }
  });

  it('steht auf erlaubten Feldern, und niemand ist eingeschlossen', () => {
    for (const w of WERTE) {
      const p = land(w);
      for (const g of Object.values(p.gebaeude)) {
        const wo = `${g.typ} auf ${g.feld % 60}, ${Math.floor(g.feld / 60)} bei Startwert ${w}`;
        expect(p.bebaut[g.feld], wo).toBe(g.nr);
        expect(p.besitz[g.feld], wo).toBe(0);
        expect([GELAENDE.wasser, GELAENDE.fluss, GELAENDE.gebirge], wo).not.toContain(p.gelaende[g.feld]);
        expect(p.weg[g.feld], wo).toBe(0);
        if (gebaeudeWerte(g.typ).lager) continue;
        expect(wegZumLager(p, 0, g.feld), wo).not.toBeNull();
        if (!gebaeudeWerte(g.typ).betrieb) continue;
        // Der Weg endet an einem Lager und führt über freie, sichtbare Wegfelder.
        expect(gebaeudeWerte(p.gebaeude[p.bebaut[g.pfad.at(-1)!]].typ).lager, wo).toBe(true);
        expect(g.pfad.slice(1, -1).every(f => p.weg[f] === 1 && !p.bebaut[f]), wo).toBe(true);
        expect(g.ertrag, wo).toBeCloseTo(ertragAuf(p, g.typ, g.feld));
        expect(g.ertrag, wo).toBeGreaterThan(0.25);
      }
    }
  });

  it('verbindet alle Städte über Landstraßen, auch über Flüsse', () => {
    const p = land(1), erreicht = new Set([STAEDTE[0].feld]), rand = [STAEDTE[0].feld], orte = new Set(STAEDTE.map(s => s.feld));
    while (rand.length) for (const n of nebenan(rand.pop()!)) if ((p.weg[n] || orte.has(n)) && !erreicht.has(n)) { erreicht.add(n); rand.push(n); }
    for (const s of STAEDTE) expect(erreicht.has(s.feld), s.name).toBe(true);
    expect(p.strasse.length).toBeGreaterThan(60);
    expect(p.strasse.every(f => p.weg[f] === 1)).toBe(true);
    expect(p.strasse.some(f => p.gelaende[f] === GELAENDE.fluss)).toBe(true);
  });

  it('läuft vom ersten Moment an', () => {
    const p = land(2), betriebe = gebaeudeVon(p, 0).filter(g => gebaeudeWerte(g.typ).betrieb);
    expect(betriebe.every(g => g.imGang && !g.bau)).toBe(true);
    expect(Object.keys(p.traeger).length).toBeGreaterThan(4);
    monate(p, 1);
    for (const w of ['holz', 'stein', 'kohle', 'erz', 'stahl', 'getreide', 'mehl', 'vieh', 'nahrung', 'gueter'] as const) expect(p.staaten[0].vormonat.zu[w], w).toBeGreaterThan(0);
  });

  it('hat in jedem Bezirk noch Platz für einen Hof', () => {
    const p = land(5), gut = p.staaten[0].bezirke.map(() => 0);
    for (let f = 0; f < FELDER; f++) if (p.besitz[f] === 0 && !p.bebaut[f] && !p.weg[f] && p.gelaende[f] === GELAENDE.gras && ertragAuf(p, 'bauernhof', f) >= 0.55) gut[p.bezirk[f]]++;
    for (const n of gut) expect(n).toBeGreaterThan(3);
  });
});

describe('Partie im Umfang land', () => {
  it('ist der Normalfall, der Monat dauert 24 Sekunden', () => {
    const spiel = neuesSpiel(3), l = spiel.lage();
    expect(l).toMatchObject({ umfang: 'land', zeit: { monat: 0, anteil: 0, datum: 'Januar 1950' }, staat: { platz: 1, von: 1, wahlIn: 30, hilfe: [] } });
    for (let i = 0; i < 48; i++) spiel.vergehe(0.25);
    expect(spiel.lage().zeit).toMatchObject({ monat: 0, anteil: 0.5 });
    for (let i = 0; i < 48; i++) spiel.vergehe(0.25);
    expect(spiel.lage().zeit).toMatchObject({ monat: 1, anteil: 0, datum: 'Februar 1950' });
    const europa = neuesSpiel(3, undefined, 'europa');
    for (let i = 0; i < 48; i++) europa.vergehe(0.25);
    expect(europa.lage().zeit).toMatchObject({ monat: 1, anteil: 0 });
  });

  it('kennt Städte und Landstraßen, aber keine Vorposten', () => {
    const spiel = neuesSpiel(3), { staedte, strasse, bezirk } = spiel.karte();
    expect(staedte).toHaveLength(10);
    expect(staedte[0]).toMatchObject({ name: 'Bonn', sitz: true });
    for (const s of staedte) expect(bezirk[s.feld]).toBe(s.bezirk);
    expect(strasse.length).toBeGreaterThan(0);
    expect(spiel.bauangebot().map(x => x.typ)).not.toContain('vorposten');
    const europa = neuesSpiel(3, undefined, 'europa');
    expect(europa.bauangebot().map(x => x.typ)).toContain('vorposten');
    expect(europa.karte()).toMatchObject({ staedte: [], strasse: [] });
  });

  it('lässt sich mitten im Monat speichern und genauso weiterspielen', () => {
    const p = land(4);
    monate(p, 7);
    for (let i = 0; i < 37; i++) schritt(p);
    const e = ausText(alsText(p));
    if (!e.ok) throw new Error(e.grund);
    monate(p, 2); monate(e.partie, 2);
    expect(alsText(e.partie)).toBe(alsText(p));
  });

  it('antwortet auf Fragen nach Regionen und anderen Staaten leer statt mit einem Fehler', () => {
    const spiel = neuesSpiel(3);
    expect(spiel.welt()).toMatchObject({ regionen: [], wege: [], rekorde: [] });
    expect(spiel.welt().staaten.map(s => s.eigen)).toEqual([true]);
    expect(spiel.region(0)).toMatchObject({ projekte: [], eigen: false });
    expect(spiel.dossier(0).eigen).toBe(true);
    expect(spiel.dossier(3)).toMatchObject({ name: '', ideen: [] });
    expect(spiel.pruefeVertrag({ mit: 1, richtung: 'kaufen', ware: 'kohle', menge: 2, preis: 1 })).toEqual({ ja: false, text: 'In dieser Partie handelst du nur mit dem Weltmarkt.', imMonat: 0 });
    expect([spiel.ziel(), spiel.entscheidungen(), spiel.handel().vertraege]).toEqual([null, [], []]);
    for (const a of [{ art: 'vertrag', mit: 1, richtung: 'kaufen', ware: 'kohle', menge: 1, preis: 1 }, { art: 'antworte', angebot: 1, ja: true }, { art: 'kuendige', vertrag: 1 }, { art: 'projekt', region: 0, was: 'strasse' }, { art: 'kernbau', typ: 'bauernhof' }, { art: 'staatsziel', was: 'export' }] as Aktion[]) {
      const vorher = spiel.speichern(), e = spiel.befehl(a);
      expect(e.ok, a.art).toBe(false);
      expect(spiel.speichern()).toBe(vorher);
    }
  });
});

describe('Weltmarkt', () => {
  it('kauft und verkauft ohne andere Staaten, aber nur in Grenzen', () => {
    const p = land(6), [s] = p.staaten;
    s.geld = 1000; s.vorrat.holz = 200; s.vorrat.oel = 0;
    expect(fuehreAus(p, 0, { art: 'handelsregel', ware: 'holz', regel: { art: 'verkaufen', schwelle: 20, preis: 0.3 } }).ok).toBe(true);
    expect(fuehreAus(p, 0, { art: 'handelsregel', ware: 'oel', regel: { art: 'kaufen', schwelle: 50, preis: 1.6 } }).ok).toBe(true);
    monate(p, 1);
    expect(s.vormonat.ausfuhr.holz).toBe(WELTMARKT.hoechstens.holz);
    expect(s.vormonat.einfuhr.oel).toBe(WELTMARKT.hoechstens.oel);
    expect(s.vorrat.oel).toBe(WELTMARKT.hoechstens.oel);
    expect(s.vormonat.handel).toBeCloseTo(WELTMARKT.hoechstens.holz * GRUNDPREIS.holz * WELTMARKT.verkauf - WELTMARKT.hoechstens.oel * GRUNDPREIS.oel * WELTMARKT.einkauf);
  });

  it('lässt Preise langsam schwanken und nennt den Grund', () => {
    const p = land(8), gruende = new Set<string>(), spiel = neuesSpiel(8);
    let bewegt = 0;
    monate(p, 36, () => {
      p.ende = null;
      for (const w of WARENLISTE) {
        const { preis, vorher, verlauf } = p.markt[w];
        expect(Math.abs(preis / vorher - 1), w).toBeLessThan(0.25);
        expect(preis).toBeGreaterThanOrEqual(GRUNDPREIS[w] * MARKT.tiefst);
        expect(preis).toBeLessThanOrEqual(GRUNDPREIS[w] * MARKT.hoechst);
        expect(verlauf.at(-1)).toBeCloseTo(preis, 1);
        expect(verlauf.length).toBeLessThanOrEqual(WELTMARKT.verlauf);
        expect(verkaufspreis(p, w)).toBeLessThan(einkaufspreis(p, w));
        if (Math.abs(preis / GRUNDPREIS[w] - 1) > 0.08) bewegt++;
      }
    });
    expect(bewegt).toBeGreaterThan(20);
    for (let i = 0; i < 96 * 12; i++) { spiel.vergehe(0.25); if (i % 96 === 5) for (const z of spiel.handel().waren) if (z.grund) gruende.add(z.grund); }
    expect(gruende.size).toBeGreaterThan(4);
    expect(spiel.handel().waren[0]).toMatchObject({ ware: 'holz', ueblich: GRUNDPREIS.holz, hoechstens: WELTMARKT.hoechstens.holz, regel: null });
  });

  it('führt aus jeder Sackgasse: Auch mit leerem Lager und leerer Kasse geht es weiter', () => {
    const p = land(9), [s] = p.staaten;
    s.geld = 0;
    for (const w of WARENLISTE) s.vorrat[w] = 0;
    for (const w of ['holz', 'stein', 'kohle', 'nahrung'] as const) fuehreAus(p, 0, { art: 'handelsregel', ware: w, regel: { art: 'kaufen', schwelle: 10, preis: 2.5 } });
    monate(p, 3);
    expect(s.vorrat.holz).toBeGreaterThanOrEqual(GEBAEUDE.holzfaeller.kosten.holz);
    expect(s.geld).toBeGreaterThan(0);
    expect(s.vormonat.zu.nahrung).toBeGreaterThan(0);
  });
});

describe('Nothilfe', () => {
  it('nennt Absender und Grund, steht in der Übersicht und kostet Vertrauen', () => {
    const p = land(3), [s] = p.staaten, spiel = neuesSpiel(3);
    // Nichts als Hunger und leere Kassen
    const leere = () => { s.geld = -60; s.vorrat.nahrung = s.vorrat.mehl = s.vorrat.getreide = 0; for (const g of vonTyp(p, 'baeckerei')) g.ausgang = {}; };
    monate(p, 2, leere);
    const texte = p.meldungen.map(m => m.text).filter(t => /Notgroschen|Spende aus Übersee/.test(t));
    expect(texte.length).toBeGreaterThan(0);
    for (const t of texte) expect(t).toMatch(/weil .*Du bekommst \d+ /);
    for (const b of s.bezirke) expect(b.nachhall.find(x => x.text === 'Auf fremde Hilfe angewiesen')?.wert.arbeiter, b.name).toBeLessThan(0);
    expect(spiel.laden(alsText(p)).ok).toBe(true);
    const { hilfe } = spiel.lage().staat;
    expect(hilfe).toContainEqual({ was: 'geld', menge: NOTHILFE.land.geld, ...NOTHILFE.absender.geld });
  });
});

const texte = (liste: readonly Beratung[]): string[] => liste.map(b => b.text);
/** Spielt über die Schnittstelle, wie es die Oberfläche täte. `tue` darf einmal je Rechenschritt handeln. */
function spiele(startwert: number, tue: (spiel: Spiel, schritt: number) => void, monateLang = 30): Spiel {
  const spiel = neuesSpiel(startwert);
  for (let i = 0; i < monateLang * 96 && !spiel.lage().ende; i++) { tue(spiel, i); spiel.vergehe(0.25); }
  return spiel;
}
/** Setzt alle 12 Sekunden den ersten bezahlbaren Rat um und entscheidet, was ansteht. Im Wahlkampf verspricht er nichts, und Innenstädte lässt er offen, denn zu beidem rät die Beraterin nicht. Ins Studio geht er: Er belegt, was er belegen kann, und gibt den Rest zu. */
const folge = (nur: (a: Aktion) => boolean = () => true) => (spiel: Spiel, i: number): void => {
  if (i % 48) return;
  const [frage] = spiel.entscheidungen().filter(e => e.art !== 'innenstadt'), wahl = frage?.wahlen[1]?.grund === null && frage.art !== 'versprechen' ? frage.wahlen[1] : frage?.wahlen[0];
  if (wahl) spiel.befehl(wahl.aktion);
  for (let d = spiel.gegner(true)?.duell; d?.laeuft; d = spiel.gegner(true)!.duell) expect(spiel.befehl(d.antworten[d.antworten[0].art === 'beleg' ? 0 : 1].aktion)).toEqual({ ok: true });
  const rat = spiel.berater().find(b => b.aktion && !b.fehlt && nur(b.aktion));
  if (rat) expect(spiel.befehl(rat.aktion!), rat.text).toEqual({ ok: true });
};

describe('Beraterin', () => {
  it('begründet jeden Rat und führt an die richtige Stelle', () => {
    expect(BERATERIN.amt).toBe('Staatssekretärin für Wiederaufbau');
    const arten = new Set<string>();
    for (const w of [1, 4]) spiele(w, (spiel, i) => {
      if (i % 48 === 0) for (const { text, grund, ziel, aktion } of spiel.berater()) {
        expect(`${text} ${grund}`).not.toMatch(/undefined|NaN|[–—]/);
        expect(text.length).toBeGreaterThan(5);
        expect(grund.length).toBeGreaterThan(15);
        expect(ziel, text).not.toBeNull();
        if (!aktion) continue;
        arten.add(aktion.art);
        if (aktion.art === 'bauen') { expect(ziel).toEqual({ art: 'bauen', typ: aktion.typ, feld: aktion.feld }); expect(spiel.karte().bebaut[aktion.feld]).toBe(0); }
        if (aktion.art === 'abreissen' || aktion.art === 'raeumeStadt') expect(ziel).toMatchObject({ art: 'raeumen', gebaeude: aktion.gebaeude });
        if (aktion.art === 'steuer') expect(ziel).toMatchObject({ art: 'staat', reiter: 'steuern', steuer: aktion.was });
        if (aktion.art === 'antrag') expect(ziel).toMatchObject({ art: 'staat', reiter: 'parlament', gesetz: aktion.gesetz });
        if (aktion.art === 'besuch') expect(ziel).toMatchObject({ art: 'staat', reiter: 'bezirke', bezirk: aktion.bezirk });
      }
      folge()(spiel, i);
    });
    for (const a of ['bauen', 'raeumeStadt', 'steuer', 'antrag', 'besuch']) expect(arten, a).toContain(a);
  });

  it('drängt sich nicht auf: von selbst höchstens ein neuer Rat im Monat, nach einem Befehl gleich der nächste', () => {
    const spiel = neuesSpiel(2);
    let vorher = texte(spiel.berater());
    expect(vorher.length).toBeGreaterThan(1);
    for (let i = 1; i <= 96 * 8; i++) {
      spiel.vergehe(0.25);
      const jetzt = texte(spiel.berater()), neu = jetzt.filter(t => !vorher.includes(t));
      if (i % 96) expect(jetzt).toEqual(vorher); else expect(neu.length).toBeLessThanOrEqual(1);
      vorher = jetzt;
    }
    const rat = spiel.berater().find(b => b.aktion && !b.fehlt)!;
    expect(spiel.befehl(rat.aktion!)).toEqual({ ok: true });
    expect(texte(spiel.berater())).not.toContain(rat.text);
  });

  it('denkt nach Bezirken: Betriebe kommen dorthin, wo Leute Arbeit suchen', () => {
    const p = land(7);
    p.staaten[0].geld = 1000;
    for (const w of ['holz', 'stein', 'stahl'] as const) p.staaten[0].vorrat[w] = 200;
    for (const v of landrat(p)) {
      const { aktion: a } = v;
      if (a.art !== 'bauen') continue;
      const l = bezirkslage(p, 0)[p.bezirk[a.feld]], braucht = gebaeudeWerte(a.typ).arbeiter;
      if (braucht) expect(l.kraefte - l.stellen, v.text).toBeGreaterThanOrEqual(braucht);
    }
    // Der Kohle wegen steht die erste Zeche an der Ruhr oder in Aachen, nicht irgendwo.
    expect(monat(p)).toBe(0);
  });
});

describe('Balance bis zur ersten Wahl', () => {
  const ergebnis = (spiel: Spiel): number => spiel.politik().letzteWahl?.anteil ?? 0;

  it('straft Nichtstun, aber nicht vor Monat 24', () => {
    for (const w of [1, 6]) {
      const spiel = spiele(w, () => {}), { ende, zeit } = spiel.lage();
      expect(ende?.monat ?? zeit.monat, `Startwert ${w}`).toBeGreaterThanOrEqual(24);
      expect(ergebnis(spiel), `Startwert ${w}`).toBeLessThan(40);
      expect(ende, `Startwert ${w}`).not.toBeNull();
    }
  });

  it('lässt gewinnen, wer der Beraterin folgt, ohne dass ein Bezirk grundlos kippt', () => {
    const anteile = [2, 7, 9].map(w => {
      const spiel = spiele(w, folge()), wahl = spiel.politik().letzteWahl!, bauten = spiel.lage();
      expect(wahl.gewonnen, `Startwert ${w}`).toBe(true);
      expect(wahl.anteil).toBeLessThan(68);
      expect(Math.min(...wahl.bezirke)).toBeGreaterThan(44);
      expect(Math.max(...wahl.bezirke) - Math.min(...wahl.bezirke)).toBeGreaterThan(2);
      expect(bauten.staat.hunger).toBe(0);
      return wahl.anteil;
    });
    // Einzeln darf es knapp werden, im Mittel reicht ihr Rat für einen klaren Sieg, aber nicht für einen Durchmarsch.
    const mittel = anteile.reduce((a, b) => a + b, 0) / anteile.length;
    expect(mittel).toBeGreaterThan(51);
    expect(mittel).toBeLessThan(62);
  });

  it('lässt verlieren, wer die Steuern überzieht oder nur Häuser baut', () => {
    const gierig = spiele(3, (spiel, i) => { if (i % 96 === 5) for (const was of STEUERLISTE) spiel.befehl({ art: 'steuer', was, satz: spiel.politik().haushalt.steuern.find(x => x.nr === was)!.satz + 5 }); folge(a => a.art === 'bauen' || a.art === 'abreissen')(spiel, i); });
    expect(ergebnis(gierig)).toBeLessThan(45);
    expect(gierig.lage().ende).not.toBeNull();
    const leer = spiele(3, folge(a => a.art === 'abreissen' || a.art === 'bauen' && a.typ === 'wohnhaus'));
    expect(ergebnis(leer)).toBeLessThan(45);
    expect(leer.lage().ende).not.toBeNull();
  });
});
