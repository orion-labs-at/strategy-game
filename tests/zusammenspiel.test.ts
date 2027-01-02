import { describe, expect, it } from 'vitest';
import {
  alsText, ausText, baukosten, besterPlatz, bezirkslage, buerger, fuehreAus, ganzeProzent, haltungen, landesgruende, landrat, monat, neuanfang, neuePartie, noetig, profilVon, reichtText, schritt, schritteProMonat, stadtlagen, stadtruinen, strom, stromzustand, umfrage,
  umsturzIn, ursachen, verkaufspreis, versprechenProblem, versprechenStand, vorratslage, vorschau, wahlstand, wahlversprechen, wortfolgen, zielaussicht, zielauswahl, type Aktion, type Partie,
} from '../src/logik';
import { stelleHin } from '../src/logik/bauen';
import { zaehleVolk } from '../src/logik/bezirke';
import { entscheide, ereignisMonat } from '../src/logik/ereignisse';
import { weltlageFuer } from '../src/logik/weltlage';
import { kassiere, steuereinnahme, steuerlaune } from '../src/logik/haushalt';
import { drucke } from '../src/logik/presse';
import { wohnraum } from '../src/logik/kennzahlen';
import { brotsoll } from '../src/logik/politik';
import { fuehle, stoss } from '../src/logik/stimmung';
import { waehle } from '../src/logik/wahl';
import { ampel, vergleich, wahlabend, warum, zeitleiste } from '../src/lagesicht';
import { wasFehlt } from '../src/oberflaeche/baumenue';
import { neuesSpiel, type Spiel } from '../src/schnittstelle';
import { WUNSCH } from '../src/werte/amtszeit';
import { ANLAESSE, type Anlass } from '../src/werte/presse';
import { EREIGNISSE, EREIGNISREGEL, ereigniswerte, WELTLAGE_REGEL, WELTLAGEN } from '../src/werte/ereignisse';
import { gebaeudeWerte } from '../src/werte/gebaeude';
import { WELTMARKT } from '../src/werte/handel';
import { GESETZE, GRUPPEN, GRUPPENLISTE, PARLAMENT, STIMMUNG, VERSPRECHEN_REGEL, WAHL, WAHLVERSPRECHEN, type Versprechen } from '../src/werte/politik';
import { LANDRAT } from '../src/werte/rat';
import { STROM } from '../src/werte/regionen';
import { STEUERREGEL, steuerwerte } from '../src/werte/steuern';
import { bezirksworte, satz, THEMEN, zitat } from '../src/werte/themen';
import { WAREN, WARENLISTE } from '../src/werte/waren';
import { ABRISS } from '../src/werte/wirtschaft';
import { entscheidungen } from '../src/weltsicht';
import { setzeStimmung } from './hilfen';

const land = (startwert = 7): Partie => neuePartie(startwert, profilVon('westdeutschland'), 'land');
const monate = (p: Partie, n: number, jeMonat: () => void = () => {}): void => { for (let i = 0; i < n * schritteProMonat(p); i++) { if (i % schritteProMonat(p) === 0) jeMonat(); schritt(p); } };
const satt = (p: Partie) => (): void => { const { vorrat } = p.staaten[0]; vorrat.nahrung = vorrat.kohle = 500; };
const vergehe = (spiel: Spiel, n: number, jeMonat: (m: number) => void = () => {}): void => { for (let i = 0; i < n * 96 && !spiel.lage().ende; i++) { if (i % 96 === 0) jeMonat(i / 96); spiel.vergehe(0.25); } };
/** Setzt den besten Rat um, den die Kasse hergibt. Zu Innenstädten rät die Beraterin nicht, dafür gibt es `innenstadt.test.ts`. */
const folge = (spiel: Spiel): void => {
  const [frage] = spiel.entscheidungen().filter(e => e.art !== 'innenstadt'), wahl = frage?.wahlen.find(w => !w.grund);
  if (wahl && frage.art !== 'versprechen') spiel.befehl(wahl.aktion);
  const rat = spiel.berater().find(b => b.aktion && !b.fehlt);
  if (rat) spiel.befehl(rat.aktion!);
};

describe('Eine Zahl für dieselbe Sache', () => {
  it('Kopfleiste, Handel und Vorschau rechnen für Nahrung und Kohle gleich', () => {
    const spiel = neuesSpiel(5);
    vergehe(spiel, 8, () => {
      folge(spiel);
      const { staat } = spiel.lage(), waren = spiel.handel().waren;
      for (const w of ['nahrung', 'kohle'] as const) expect(waren.find(x => x.ware === w)!.fluss, w).toBeCloseTo(staat.imMonat[w], 5);
    });
  });

  it('Ampel, Beraterin und Meldung sehen dieselbe Lage', () => {
    const p = land();
    monate(p, 3);
    const v = vorschau(p, 0), lage = vorratslage(p, p.staaten[0], v), versorgung = ampel(p).find(a => a.wert === 'versorgung')!;
    expect(versorgung).toMatchObject({ zustand: lage.zustand, text: lage.text });
    // Drei Monate nur mit dem, was im Lager liegt: Ohne jeden Betrieb sinkt die Reichweite, und alle sagen es.
    p.staaten[0].vorrat.nahrung = 4;
    for (const g of Object.values(p.gebaeude)) if (['bauernhof', 'muehle', 'baeckerei', 'viehhof', 'schlachthof'].includes(g.typ)) { p.bebaut[g.feld] = 0; delete p.gebaeude[g.nr]; }
    const knapp = vorratslage(p, p.staaten[0]);
    expect(knapp).toMatchObject({ zustand: 'schlecht', ware: 'nahrung', text: reichtText('Die Nahrung', vorschau(p, 0).reicht.nahrung) });
    expect(ampel(p).find(a => a.wert === 'versorgung')).toMatchObject({ zustand: 'schlecht', text: knapp.text });
    expect(landrat(p).some(r => r.dringend && r.problem === 'nahrung')).toBe(true);
  });

  it('die Ampel nennt die Ware, um die es geht, und lobt kein leeres Kohlelager', () => {
    const p = land(), lage = () => ampel(p).find(a => a.wert === 'versorgung')!;
    monate(p, 13, satt(p));
    const s = p.staaten[0]; s.vorrat.nahrung = 500; s.vorrat.kohle = 0;
    expect(lage()).toMatchObject({ zustand: 'schlecht', ware: 'kohle', text: expect.stringMatching(/Kohle/) });
    // Gerade genug für den Rest des Winters
    s.vorrat.kohle = Math.ceil(vorschau(p, 0).winter) + 1;
    expect(lage()).toMatchObject({ zustand: 'gut', text: 'Die Kohle reicht gerade bis zum Frühling.' });
    s.vorrat.kohle = 500; expect(lage()).toMatchObject({ zustand: 'gut', ware: null, text: 'Nahrung und Kohle reichen.' });
  });

  it('zu jeder roten oder gelben Ampel für Versorgung und Strom gibt es einen Rat', () => {
    for (const w of [3, 8]) {
      const spiel = neuesSpiel(w);
      vergehe(spiel, 20, () => {
        folge(spiel);
        const p = JSON.parse(spiel.speichern()) as Partie, { zustand, ware } = vorratslage(p, p.staaten[0]), rat = landrat(p);
        if (zustand === 'schlecht' && !rat.some(r => ['nahrung', 'kohle'].includes(r.problem ?? ''))) expect(p.staaten[0].regeln[ware!]?.art, `Monat ${monat(p)}: ${ware}`).toBe('kaufen');
      });
    }
  });

  it('die Stromampel steht auf Gelb, wenn es gerade so reicht, und auf Rot, wenn es fehlt', () => {
    expect(stromzustand({ erzeugt: 40, bedarf: 20, deckung: 1 })).toBe('gut');
    expect(stromzustand({ erzeugt: 20, bedarf: 20, deckung: 1 })).toBe('achtung');
    expect(stromzustand({ erzeugt: 10, bedarf: 20, deckung: 0.5 })).toBe('schlecht');
    const p = land(), lage = strom(p, 0), zeile = ampel(p).find(a => a.wert === 'strom')!;
    expect(zeile.zustand).toBe(stromzustand(lage));
  });

  it('die Gründe der Stimmung ergeben zusammen die Zustimmung, in der Warum-Karte wie am Wahlabend', () => {
    const p = land();
    monate(p, 7, satt(p));
    const { zeilen } = warum(p, 'stimmung');
    expect(zeilen.reduce((n, z) => n + z.zahl, 0)).toBeCloseTo(p.staaten[0].politik.zustimmung, 0);
    const { gruende, grundwert, unterwegs } = landesgruende(p, p.staaten[0]);
    expect(gruende.reduce((n, g) => n + g.zahl, grundwert + unterwegs)).toBeCloseTo(p.staaten[0].politik.zustimmung, 5);
    expect(wahlabend(p)).toBeNull();
    waehle(p, p.staaten[0]);
    const abend = wahlabend(p)!;
    expect(abend.zeilen.reduce((n, z) => n + z.zahl, 0)).toBeCloseTo(abend.anteil, 0);
    expect(abend.kurve.length).toBeGreaterThan(5);
    // Was am meisten schadet, ist auch der Satz für die nächste Partie.
    expect(abend.lehre).toContain(gruende.find(g => g.zahl < 0)!.text);
  });

  it('am Wahlabend erklärt keine schlechte Nachricht einen Aufstieg und keine Umfrage irgendetwas', () => {
    const p = land(), q = p.staaten[0].politik;
    monate(p, 12, satt(p));
    q.verlauf = Array.from({ length: 13 }, (_, i) => i < 5 ? 45 : 55);
    q.zustimmung = 55;
    waehle(p, p.staaten[0]);
    const eintrag = (text: string, ton: 'gut' | 'schlecht' | 'keiner', nr: number) => ({ nr, monat: 4, text, art: 'schlagzeile' as const, bezirk: -1, wichtig: false, ton });
    p.chronik = [eintrag('Ohne Arbeit im Rheinland', 'schlecht', 1), eintrag('Umfrage: 54 % für die Regierung', 'keiner', 2)];
    expect(wahlabend(p)!.wendepunkte).toEqual([]);
    p.chronik.push(eintrag('Volle Regale im Rheinland', 'gut', 3));
    expect(wahlabend(p)!.wendepunkte).toMatchObject([{ text: 'Volle Regale im Rheinland', um: 10, von: 45, nach: 55 }]);
  });

  it('am Wahlabend trägt ein neuer Wunsch die Schuld, nicht der Streik im Monat danach', () => {
    const p = land(), s = p.staaten[0], q = s.politik;
    monate(p, 12, satt(p));
    q.verlauf = Array.from({ length: 13 }, (_, i) => i < 6 ? 60 : i < 7 ? 55 : 48);
    q.zustimmung = 48;
    waehle(p, s);
    p.chronik = [{ nr: 1, monat: 7, text: 'Streik im Ruhrgebiet', art: 'wende', bezirk: -1, wichtig: true, ton: 'schlecht' }];
    expect(wahlabend(p)!.wendepunkte.map(x => x.text)).toEqual(['Streik im Ruhrgebiet']);
    s.amtszeit = { nr: 2, seit: 6 - WUNSCH.laeden.ab, erste: 6 - WUNSCH.laeden.ab, themen: [], akten: 0, antworten: {}, dank: {}, geschlagen: [], erfolge: 0 };
    // Ein Wunsch, der bis zur Wahl erfüllt wurde, ist nicht schuld.
    expect(wahlabend(p)!.wendepunkte.map(x => x.text)).toEqual(['Streik im Ruhrgebiet']);
    q.letzteWahl!.rechnung.gruende.push([WUNSCH.laeden.grund, -5]);
    expect(wahlabend(p)!.wendepunkte).toMatchObject([{ text: 'Neuer Wunsch: Volle Läden', monat: 6, von: 60, nach: q.letzteWahl!.anteil }]);
  });

  it('am Wahlabend steht ein Krieg immer dabei, vom ersten Schuss bis zum Vertrag. Ein Streit ohne Schuss nicht', () => {
    const p = land(), s = p.staaten[0], q = s.politik;
    monate(p, 12, satt(p));
    q.verlauf = Array.from({ length: 13 }, (_, i) => i < 4 ? 60 : 57);
    q.zustimmung = 57;
    waehle(p, s);
    p.chronik = [];
    const ende = { friede: { sieger: 0 as const, art: 'teilerfolg' as const, ziele: ['frei'] }, monat: 9, dauer: 5, gefallen: [1, 2] as [number, number], zivil: 0, kosten: 0, zoll: null, heimkehrer: [], gelesen: true };
    p.krieg = { kasse: 1, ende };
    expect(wahlabend(p)!.wendepunkte).toMatchObject([{ text: 'Krieg im Zwischenland', monat: 4, von: 60, nach: 57 }]);
    p.krieg = { kasse: 1, ende: { ...ende, dauer: 20 } };
    expect(wahlabend(p)!.wendepunkte).toMatchObject([{ monat: wahlabend(p)!.kurve[0].monat + 1 }]);
    p.krieg = { kasse: 1, ende: { ...ende, friede: null, ohne: 'uebergabe', dauer: 0 } };
    expect(wahlabend(p)!.wendepunkte).toEqual([]);
  });

  it('49,8 sind noch keine 50, und der Rückstand steht als Zahl da', () => {
    expect([49.4, 49.8, 50, 50.4].map(ganzeProzent)).toEqual([49, 49, 50, 50]);
    const p = land();
    expect(wahlstand(p, p.staaten[0])).toBeNull();
    p.takt = 22 * schritteProMonat(p);
    setzeStimmung(p, 46);
    expect(wahlstand(p, p.staaten[0])).toMatchObject({ in: 8, heute: 46, fehlt: 4 });
    setzeStimmung(p, 49.8);
    expect(wahlstand(p, p.staaten[0])).toMatchObject({ heute: 49, fehlt: 1, knapp: true, text: expect.stringMatching(/^Dir fehlt noch ein Punkt zum Wahlsieg\. So knapp zählt, wer wählen geht\. Bleibt alles so, sind es am Wahltag rund \d+ %\.$/) });
    expect(vergleich(p).zeilen.find(z => z.name === 'Zustimmung')!.heute).toBe(49);
  });

  it('„Genug zu essen“ steht nur da, wenn auch etwas im Lager liegt', () => {
    const p = land(), hat = () => ursachen(p, p.staaten[0])[0].arbeiter.some(u => u.text === 'Genug zu essen');
    p.staaten[0].vorrat.nahrung = 500;
    expect(hat()).toBe(true);
    p.staaten[0].vorrat.nahrung = 3;
    expect(hat()).toBe(false);
  });
});

describe('Kasse und Gesetze', () => {
  it('ein Gesetz wirkt nur, soweit es bezahlt ist', () => {
    const p = land(), [s] = p.staaten;
    s.politik.gesetze.schule = GESETZE.schule.stufen.length - 1;
    const wert = () => ursachen(p, s).flatMap(b => b.arbeiter).filter(u => u.thema === 'gesetz' && u.wert > 0).reduce((n, u) => n + u.wert, 0);
    const voll = wert();
    expect(voll).toBeGreaterThan(0);
    s.geld = 0;
    for (const was of ['lohn', 'gewinn', 'verbrauch'] as const) s.steuern[was] = steuerwerte(was).min;
    kassiere(p, s, 0);
    expect(s.politik.bezahlt).toBeLessThan(0.5);
    expect(wert()).toBeLessThan(voll * 0.6);
    expect(p.meldungen.some(m => /Für die Gesetze fehlt Geld/.test(m.text))).toBe(true);
    expect(ursachen(p, s).some(b => b.arbeiter.some(u => u.thema === 'unbezahlt' && u.wert < 0))).toBe(true);
  });

  it('leere Kasse und alle Gesetze gewinnen keine Wahl mehr', () => {
    const spiel = neuesSpiel(3);
    vergehe(spiel, 31, () => {
      const { haushalt, antrag, gesetze } = spiel.politik();
      for (const x of haushalt.steuern) if (x.satz > steuerwerte(x.nr).min) spiel.befehl({ art: 'steuer', was: x.nr, satz: x.satz - STEUERREGEL.schritt });
      if (!antrag) for (const g of gesetze) if (spiel.befehl({ art: 'antrag', gesetz: g.nr, stufe: GESETZE[g.nr].stufen.length - 1 }).ok) break;
      const [frage] = spiel.entscheidungen().filter(e => e.art !== 'innenstadt'), wahl = frage?.wahlen.find(w => !w.grund);
      if (wahl) spiel.befehl(wahl.aktion);
    });
    expect(spiel.politik().letzteWahl?.gewonnen ?? false).toBe(false);
  });

  it('Gewinnsteuer zahlt nur, was hier hergestellt wurde: keine Einfuhr, keine Geschenke', () => {
    const p = land(), [s] = p.staaten, b = JSON.parse(JSON.stringify(s.vormonat)) as typeof s.vormonat;
    b.zu.stahl = 10;
    const eigen = steuereinnahme(p, s, 'gewinn', 35, b);
    expect(eigen).toBeGreaterThan(0);
    b.einfuhr.stahl = 10;
    expect(steuereinnahme(p, s, 'gewinn', 35, b)).toBe(0);
    b.einfuhr.stahl = 0; b.fremd.stahl = 10;
    expect(steuereinnahme(p, s, 'gewinn', 35, b)).toBe(0);
    // Und ein Ereignis, das Waren schenkt, bucht sie auch so.
    const { art, wahl } = schenkt();
    s.ereignis = { art, bezirk: -1, ort: 'Bonn', weil: [], bis: 9 };
    s.geld = 1000;
    expect(entscheide(p, s, wahl).ok).toBe(true);
    const zu = Object.entries(s.buch.fremd).filter(([, n]) => n > 0);
    expect(zu.length).toBeGreaterThan(0);
    for (const [w, n] of zu) expect(s.buch.zu[w as 'stahl']).toBeGreaterThanOrEqual(n);
  });

  it('die Steuervorschau trennt den ersten Schreck von der Dauer und kennt die Gewinnsteuer schon im Januar', () => {
    const spiel = neuesSpiel(7), mehr = spiel.pruefeSteuer('gewinn', 40);
    expect(mehr.mehr).toBeGreaterThan(0);
    expect(mehr.folgen.some(f => /auf Dauer.*sofort/.test(f.text))).toBe(true);
    // Der Schreck, der dasteht, ist genau der, der kommt.
    const p = land(), [s] = p.staaten, vorher = s.politik.stimmung.unternehmer;
    expect(fuehreAus(p, 0, { art: 'steuer', was: 'gewinn', satz: 40 })).toEqual({ ok: true });
    const schreck = Math.round(s.politik.stimmung.unternehmer - vorher), text = mehr.folgen.find(f => f.text.startsWith('Unternehmer'))!.text;
    expect(schreck).toBeLessThan(0);
    expect(text).toContain(`sofort −${-schreck}`);
  });

  it('weit über das Übliche gehobene Steuern ärgern je Punkt mehr', () => {
    expect(STEUERREGEL.ueberzogen.mal).toBeGreaterThan(1.1);
    for (const [was, g] of [['lohn', 'arbeiter'], ['gewinn', 'unternehmer']] as const) {
      const u = steuerwerte(was).ueblich, laune = (um: number) => steuerlaune(was, u + um, g) - steuerlaune(was, u, g);
      expect(laune(5)).toBeLessThan(0);
      expect(laune(10)).toBeCloseTo(laune(5) * 2);
      expect(laune(15)).toBeCloseTo(laune(5) * (2 + STEUERREGEL.ueberzogen.mal));
    }
  });

  it('ein Abriss bringt die Hälfte von dem zurück, was bezahlt wurde, auch wenn der Preis heute ein anderer ist', () => {
    const p = land(), [s] = p.staaten;
    s.geld = 500; s.vorrat.holz = s.vorrat.stein = 100;
    const bezahlt = baukosten(p, s, 'holzfaeller').geld, feld = besterPlatz(p, 0, 'holzfaeller');
    expect(fuehreAus(p, 0, { art: 'bauen', typ: 'holzfaeller', feld })).toEqual({ ok: true });
    expect(s.geld).toBe(500 - bezahlt);
    expect(fuehreAus(p, 0, { art: 'abreissen', gebaeude: p.bebaut[feld] })).toEqual({ ok: true });
    expect(s.geld).toBe(500 - bezahlt + Math.floor(bezahlt * ABRISS.erstattung));
    expect(ABRISS.erstattung).toBe(0.5);
    // Ein Wohnhaus zum vollen Preis, danach wird der Bau billiger: Erstattet wird der alte Preis.
    const haus = besterPlatz(p, 0, 'wohnhaus'), voll = baukosten(p, s, 'wohnhaus');
    expect(fuehreAus(p, 0, { art: 'bauen', typ: 'wohnhaus', feld: haus })).toEqual({ ok: true });
    s.politik.gesetze.wohnungsbau = GESETZE.wohnungsbau.stufen.length - 1;
    expect(baukosten(p, s, 'wohnhaus').geld).toBeLessThan(voll.geld);
    const vorher = s.geld;
    fuehreAus(p, 0, { art: 'abreissen', gebaeude: p.bebaut[haus] });
    expect(s.geld).toBe(vorher + Math.floor(voll.geld * ABRISS.erstattung));
  });
});

/** Das erste Ereignis in `land`, bei dem eine Antwort Waren schenkt */
function schenkt(): { art: keyof typeof EREIGNISSE; wahl: number } {
  for (const art of Object.keys(EREIGNISSE) as (keyof typeof EREIGNISSE)[]) {
    const w = ereigniswerte(art), wahl = w.wahlen.findIndex(x => Object.values(x.folgen.vorrat ?? {}).some(n => n! > 0));
    if (w.umfang === 'land' && wahl >= 0) return { art, wahl };
  }
  throw new Error('Kein Ereignis schenkt Waren.');
}

describe('Wiederaufbau', () => {
  it('räumt eine ganze Stadt auf einmal und meldet, wenn sie frei ist', () => {
    const p = land(), [s] = p.staaten, stadt = stadtlagen(p, 0).find(x => x.ruinen > 2)!, stand = () => stadtlagen(p, 0).find(x => x.name === stadt.name)!;
    const ruine = Object.values(p.gebaeude).find(g => g.typ === 'ruine' && stadtruinen(p, 0, g.nr)?.stadt === stadt.name)!;
    expect(stadt.damals).toBe(stadt.ruinen);
    s.geld = 1000;
    const plan = stadtruinen(p, 0, ruine.nr)!;
    expect(plan).toEqual({ stadt: stadt.name, ruinen: stadt.ruinen, bezahlbar: stadt.ruinen, geld: stadt.ruinen * gebaeudeWerte('ruine').raeumen!.geld });
    expect(fuehreAus(p, 0, { art: 'raeumeStadt', gebaeude: ruine.nr })).toEqual({ ok: true });
    expect(stand()).toMatchObject({ damals: stadt.damals, ruinen: 0 });
    expect(s.geld).toBe(1000 - plan.geld);
    expect(p.meldungen.some(m => m.text.startsWith(`${stadt.name} ist wieder frei.`))).toBe(true);
  });

  it('räumt mit wenig Geld nur, was es bezahlen kann, und sagt sonst warum nicht', () => {
    const p = land(), [s] = p.staaten, { geld } = gebaeudeWerte('ruine').raeumen!, stadt = stadtlagen(p, 0).find(x => x.ruinen > 3)!, vorher = stadt.ruinen;
    const ruine = Object.values(p.gebaeude).find(g => g.typ === 'ruine' && stadtruinen(p, 0, g.nr)?.stadt === stadt.name)!;
    s.geld = geld * 2;
    expect(fuehreAus(p, 0, { art: 'raeumeStadt', gebaeude: ruine.nr })).toEqual({ ok: true });
    expect(stadtlagen(p, 0).find(x => x.name === stadt.name)!.ruinen).toBe(vorher - 2);
    const rest = Object.values(p.gebaeude).find(g => g.typ === 'ruine')!;
    expect(fuehreAus(p, 0, { art: 'raeumeStadt', gebaeude: rest.nr })).toMatchObject({ ok: false, grund: expect.stringMatching(/Es fehlt: \d+ Geld/) });
    expect(fuehreAus(p, 0, { art: 'raeumeStadt', gebaeude: s.sitz })).toMatchObject({ ok: false });
  });

  it('ohne Arbeiter liefert ein Kraftwerk keinen Strom', () => {
    const p = land(), [s] = p.staaten;
    s.vorrat.kohle = 500; s.vorrat.holz = s.vorrat.stein = s.vorrat.stahl = 200;
    const ohne = strom(p, 0).erzeugt, werk = stelleHin(p, 0, 'kraftwerk', besterPlatz(p, 0, 'kraftwerk'));
    werk.imGang = true;
    expect(strom(p, 0).erzeugt).toBeGreaterThan(ohne + 5);
    for (const b of s.bezirke) b.einwohner = 0;
    zaehleVolk(s);
    expect(bezirkslage(p, 0).every(b => b.besetzung === 0)).toBe(true);
    // Übrig bleibt, was der Regierungssitz selbst erzeugt.
    expect(strom(p, 0).erzeugt).toBe(STROM.sitz);
  });

  it('ein Lagerhaus gibt es in Westdeutschland nicht, in Europa schon', () => {
    const p = land(), feld = besterPlatz(p, 0, 'holzfaeller');
    expect(fuehreAus(p, 0, { art: 'bauen', typ: 'lagerhaus', feld })).toMatchObject({ ok: false, grund: expect.stringMatching(/lagert jede Stadt selbst/) });
    expect(neuesSpiel(7).bauangebot().some(b => b.typ === 'lagerhaus')).toBe(false);
    expect(neuesSpiel(7, undefined, 'europa').bauangebot().some(b => b.typ === 'lagerhaus')).toBe(true);
    // Dann darf auch niemand dazu raten.
    expect(Object.values(THEMEN).some(t => /Lagerhaus/.test(t.hilft))).toBe(false);
  });

  it('Öl lohnt sich, weil die Beraterin gleich an den Verkauf erinnert', () => {
    const p = land(11), [s] = p.staaten;
    stelleHin(p, 0, 'oelfoerderung', besterPlatz(p, 0, 'oelfoerderung'));
    monate(p, 2, satt(p));
    const rat = landrat(p).find(r => r.aktion.art === 'handelsregel' && r.aktion.ware === 'oel')!;
    expect(rat).toMatchObject({ text: 'Öl verkaufen', aktion: { regel: { art: 'verkaufen', schwelle: 0 } } });
    expect(fuehreAus(p, 0, rat.aktion as Aktion)).toEqual({ ok: true });
    let verkauft = 0;
    monate(p, 10, () => { satt(p)(); verkauft += s.vormonat.ausfuhr.oel; });
    // Bezahlt sich in weniger als einem Jahr.
    expect(verkauft * verkaufspreis(p, 'oel')).toBeGreaterThan(gebaeudeWerte('oelfoerderung').geld);
    expect(verkauft).toBeLessThanOrEqual(WELTMARKT.hoechstens.oel * 10);
  });
});

describe('Beraterin', () => {
  it('nennt nie zwei Räte zum selben Problem, und kurz vor der Wahl keine höhere Steuer', () => {
    for (const w of [2, 4, 6]) {
      const spiel = neuesSpiel(w), gehoben = new Map<number, number>();
      vergehe(spiel, 29, m => {
        const p = JSON.parse(spiel.speichern()) as Partie, themen = spiel.berater().filter(b => b.aktion).map(b => landrat(p).find(r => r.text === b.text)?.problem).filter(Boolean);
        expect(new Set(themen).size, `Startwert ${w}, Monat ${m}: ${themen}`).toBe(themen.length);
        for (const { aktion: a } of landrat(p)) if (a.art === 'steuer' && a.satz > p.staaten[0].steuern[a.was]) {
          gehoben.set(m, (gehoben.get(m) ?? 0) + 1);
          if (WAHL.erste - m <= LANDRAT.steuerruhe) expect(p.staaten[0].politik.bezahlt, `Startwert ${w}, Monat ${m}`).toBeLessThan(1);
        }
        folge(spiel);
      });
      for (const [m, n] of gehoben) expect(n, `Startwert ${w}, Monat ${m}`).toBe(1);
    }
  });

  it('verliert die Kasse Geld, rät sie zu einer höheren Steuer, nur nicht in den letzten Monaten vor der Wahl', () => {
    const p = land(), [s] = p.staaten, steuerrat = (vorDerWahl: number) => {
      p.takt = (WAHL.erste - vorDerWahl) * schritteProMonat(p);
      return landrat(p).filter(r => r.aktion.art === 'steuer' && r.aktion.satz > s.steuern[r.aktion.was]);
    };
    monate(p, 1, satt(p));
    s.geld = 5;
    s.vormonat.verkauf = s.vormonat.handel = 0;
    s.vormonat.steuern = { lohn: 0, gewinn: 0, verbrauch: 0 };
    s.steuern.lohn = s.steuern.verbrauch = 5;
    s.vormonat.ausgaben.verwaltung = 80;
    expect(steuerrat(LANDRAT.steuerruhe + 4)).toHaveLength(1);
    expect(steuerrat(LANDRAT.steuerruhe)).toHaveLength(0);
    expect(steuerrat(2)).toHaveLength(0);
  });

  it('rät nicht in einem Monat zum Kauf und im nächsten zum Gegenteil', () => {
    for (const w of [1, 5, 9]) {
      const spiel = neuesSpiel(w), letzte = new Map<string, { monat: number; kauf: boolean }>();
      vergehe(spiel, 29, m => {
        for (const { aktion: a } of spiel.berater()) if (a?.art === 'handelsregel') {
          const kauf = a.regel?.art === 'kaufen', alt = letzte.get(a.ware);
          if (alt && alt.kauf !== kauf) expect(m - alt.monat, `Startwert ${w}, Monat ${m}: ${a.ware}`).toBeGreaterThanOrEqual(LANDRAT.regelruhe);
        }
        const vorher = JSON.stringify((JSON.parse(spiel.speichern()) as Partie).staaten[0].regeln);
        const rat = spiel.berater().find(b => b.aktion && !b.fehlt);
        folge(spiel);
        if (rat?.aktion?.art === 'handelsregel' && JSON.stringify((JSON.parse(spiel.speichern()) as Partie).staaten[0].regeln) !== vorher) letzte.set(rat.aktion.ware, { monat: m, kauf: rat.aktion.regel?.art === 'kaufen' });
      });
    }
  });

  it('setzt an erste oder zweite Stelle, was gegen den größten Ärger hilft, und nennt ihn mit Zahl', () => {
    const p = land(), rat = landrat(p), genannt = rat.filter(r => /kostet dich .* Punkt/.test(r.grund));
    expect(genannt.length).toBeGreaterThan(0);
    expect(rat.some(r => r.vorn)).toBe(true);
    const schlimm = landesgruende(p, p.staaten[0]).gruende.filter(g => g.zahl < 0).map(g => g.text);
    expect(genannt.some(r => schlimm.some(t => r.grund.includes(t)))).toBe(true);
  });

  it('fehlt für das Dringendste die Ware, steht erst der Einkauf da', () => {
    const p = land(), [s] = p.staaten;
    s.geld = 200;
    for (const w of ['holz', 'stein', 'stahl'] as const) s.vorrat[w] = 0;
    s.vorrat.nahrung = 4;
    const [erster] = landrat(p).filter(r => r.dringend);
    expect(erster.aktion).toMatchObject({ art: 'handelsregel', regel: { art: 'kaufen' } });
    for (const r of landrat(p)) if (r.dringend && r.aktion.art === 'bauen') for (const [w, n] of Object.entries(r.kosten)) if (s.vorrat[w as 'holz'] < n!) expect(s.regeln[w as 'holz']?.art, r.text).toBe('kaufen');
  });

  it('rät zu Gütern, solange Häuser nur noch darauf warten', () => {
    const p = land(), [s] = p.staaten;
    monate(p, 5, satt(p));
    s.geld = 400; s.vorrat.gueter = 0; s.politik.gueter = 0.2;
    expect(landrat(p).some(r => r.problem === 'gueter' && /Siedlungshäuser/.test(r.grund))).toBe(true);
  });

  it('sagt dazu, wenn ein Rat dem ausgerufenen Ziel hilft', () => {
    const p = land(), [s] = p.staaten;
    s.geld = 300;
    monate(p, 2, satt(p));
    s.ziel = { was: 'raeumen', seit: 2, bis: 14, stand: s.zaehler.geraeumt };
    const hilft = landrat(p).filter(r => r.problem === 'truemmer');
    expect(hilft.length).toBeGreaterThan(0);
    for (const r of hilft) expect(r.grund).toMatch(/deinem Ziel näher\.$/);
  });
});

describe('Ein fast leeres Lager', () => {
  it('gilt als knapp, auch wenn die Rechnung im Schnitt aufgeht, und die Beraterin sagt es zuerst', () => {
    const p = land(5), s = p.staaten[0];
    monate(p, 3);
    // Der Einkauf gleicht genau aus, was fehlt. Im Lager liegt trotzdem nur Brot für ein paar Tage.
    const v = vorschau(p, 0);
    s.vorrat.nahrung = v.ab.nahrung * 0.3;
    s.regeln.nahrung = { art: 'kaufen', schwelle: s.vorrat.nahrung, preis: 3 };
    s.geld = 500;
    const lage = vorratslage(p, s);
    expect(lage).toEqual({ zustand: 'achtung', ware: 'nahrung', text: 'Im Lager liegt nur Nahrung für zwei Wochen.' });
    const [erster] = landrat(p).filter(r => r.dringend);
    expect(erster.problem).toBe('nahrung');
    expect(erster.grund).toContain('Im Lager liegt nur Nahrung für zwei Wochen.');
    s.vorrat.nahrung = v.ab.nahrung * 2;
    expect(vorratslage(p, s).text).not.toContain('Wochen');
  });
});

describe('Beraterin und dein Wort', () => {
  const versprochen = (was: 'truemmer' | 'keineSteuer', rest: number): Partie => {
    const p = land(5);
    monate(p, 4);
    p.staaten[0].politik.versprechen = { was, bis: monat(p) + rest, stand: was === 'truemmer' ? p.staaten[0].zaehler.geraeumt : 0, wahl: false };
    return p;
  };

  it('erinnert an ein offenes Versprechen und drängt, wenn die Abrechnung näher rückt', () => {
    const frueh = landrat(versprochen('truemmer', 8)).find(r => r.problem === 'truemmer')!, spaet = landrat(versprochen('truemmer', 2)).find(r => r.problem === 'truemmer')!;
    expect(frueh.grund).toContain('„Weg mit dem Schutt“ hast du versprochen, und in 8 Monaten wird abgerechnet.');
    expect(frueh.dringend).toBe(false);
    expect(spaet.dringend).toBe(true);
  });

  it('erinnert nicht mehr, wenn das Wort schon gehalten ist', () => {
    const p = versprochen('truemmer', 2);
    p.staaten[0].zaehler.geraeumt += 5;
    expect(landrat(p).some(r => r.grund.includes('hast du versprochen'))).toBe(false);
  });

  it('warnt beizeiten, wenn die Nahrung für dein Wort nicht reicht, und rät bis dahin nie vom Einkauf ab', () => {
    for (const was of ['brot', 'brotpreis'] as const) {
      const p = land(5), [s] = p.staaten;
      monate(p, 4, satt(p));
      s.geld = 200;
      const wort = (rest: number): void => { s.politik.versprechen = { was, bis: monat(p) + rest, stand: s.steuern.verbrauch, wahl: false }; }, soll = brotsoll(p, s, was), handelsrat = () => landrat(p).filter(r => r.aktion.art === 'handelsregel' && r.aktion.ware === 'nahrung');
      // Knapp darüber reicht nicht, denn bis zur Abrechnung wird weiter gegessen.
      for (const da of [soll * 0.9, soll * 1.02]) {
        s.vorrat.nahrung = da;
        wort(6);
        expect(handelsrat().some(r => r.dringend)).toBe(false);
        wort(2);
        const [r] = handelsrat();
        expect(r, `${was} ${da}`).toMatchObject({ text: 'Nahrung einkaufen', dringend: true, aktion: { regel: { art: 'kaufen', schwelle: Math.ceil(soll * LANDRAT.wortPuffer) } } });
        expect(r.grund).toContain(`hast du versprochen, und in 2 Monaten wird abgerechnet. Im Lager liegen ${Math.floor(da)} Nahrung, nötig sind ${Math.ceil(soll)}.`);
      }
      // Läuft der Einkauf schon hoch genug, ist alles gesagt. Abbestellt wird erst, wenn das Wort eingelöst ist.
      s.regeln.nahrung = { art: 'kaufen', schwelle: Math.ceil(soll * LANDRAT.wortPuffer), preis: LANDRAT.notpreis };
      s.regelSeit.nahrung = -99;
      s.vormonat.einfuhr.nahrung = 10;
      expect(handelsrat()).toEqual([]);
      for (const da of [soll * 0.9, 500]) { s.vorrat.nahrung = da; wort(6); expect(handelsrat()).toEqual([]); }
      expect(versprechenStand(p, s, was)).toBe(`Heute liegen 500 Nahrung im Lager, nötig sind ${Math.ceil(soll)}.`);
    }
  });

  it('ein laufendes Versprechen sagt, wie weit du bist', () => {
    const p = versprochen('truemmer', 5), [s] = p.staaten, stand = (was: Versprechen, vorher: number) => { s.politik.versprechen = { was, bis: monat(p) + 5, stand: vorher, wahl: true }; return versprechenStand(p, s, was); };
    s.zaehler.geraeumt += 2;
    expect(versprechenStand(p, s, 'truemmer')).toBe('Bisher sind 2 von 5 Feldern geräumt.');
    const { lohn, gewinn, verbrauch } = s.steuern, summe = lohn + gewinn + verbrauch;
    expect(stand('keineSteuer', summe - 5)).toBe(`Heute sind es zusammen ${summe} %, erlaubt sind ${summe - 5} %.`);
    expect(stand('brotpreis', verbrauch - 5)).toBe(`Die Verbrauchsteuer liegt bei ${verbrauch} %, erlaubt sind ${verbrauch - 5} %.`);
    expect(stand('neubau', wohnraum(p, 0) - 14)).toBe('Bisher ist Wohnraum für 14 von 45 Menschen dazugekommen.');
  });

  it('rät nie zu einer höheren Steuer, wenn du keine neue versprochen hast', () => {
    const p = versprochen('keineSteuer', 6);
    p.staaten[0].geld = 0;
    p.staaten[0].politik.bezahlt = 0.4;
    const hebt = (): boolean => landrat(p).some(r => r.aktion.art === 'steuer' && r.aktion.satz > p.staaten[0].steuern[r.aktion.was]);
    expect(hebt()).toBe(false);
    p.staaten[0].politik.versprechen = null;
    expect(hebt()).toBe(true);
  });
});

describe('Wahl, Versprechen und Ziele', () => {
  it('ein Versprechen bringt sofort wenig und wird immer vor der Wahl abgerechnet', () => {
    for (const m of [0, 12, 20, 24, 26]) {
      const p = land(), [s] = p.staaten;
      p.takt = m * schritteProMonat(p);
      const f = wortfolgen(p, s);
      expect(f.sofort).toBeLessThanOrEqual(3);
      expect(f.gehalten).toBeGreaterThan(f.sofort);
      expect(f.sofort + f.gebrochen).toBeLessThan(0);
      expect(m + f.in).toBeLessThan(WAHL.erste);
      expect(f.in).toBeLessThanOrEqual(VERSPRECHEN_REGEL.frist);
    }
  });

  it('bietet nicht an, was bis zur Wahl nicht mehr zu schaffen ist', () => {
    const p = land(), [s] = p.staaten;
    p.takt = (WAHL.erste - 2) * schritteProMonat(p);
    expect(versprechenProblem(p, s, 'truemmer')).toMatch(/nimmt dir das niemand mehr ab/);
    p.takt = (WAHL.erste - 5) * schritteProMonat(p);
    for (const was of wahlversprechen(p, s)) expect(versprechenProblem(p, s, was)).toBeNull();
    expect(wahlversprechen(p, s).length).toBeLessThanOrEqual(WAHLVERSPRECHEN.auswahl);
  });

  it('Ziele enden vor der Wahl und sagen, was sie verlangen', () => {
    for (const m of [2, 10, 18]) {
      const p = land(), [s] = p.staaten;
      p.takt = m * schritteProMonat(p);
      for (const z of zielauswahl(p, s)) {
        const { bis, aufwand } = zielaussicht(p, s, z);
        expect(bis, `${z} in Monat ${m}`).toBeLessThan(WAHL.erste);
        expect(aufwand, z).toMatch(/\d.*\.$|keine.*\.$/);
        expect(aufwand).not.toMatch(/NaN|undefined|[–—]/);
      }
    }
  });

  it('kündigt den Umsturz an, mit den Monaten bis dahin', () => {
    const p = land(), [s] = p.staaten;
    expect(umsturzIn(p, s)).toBeNull();
    for (let i = 0; i < 3 && !p.ende; i++) { setzeStimmung(p, 8); monate(p, 1, satt(p)); }
    const noch = umsturzIn(p, s);
    expect(noch).toBeGreaterThan(0);
    expect(ampel(p).find(a => a.wert === 'stimmung')).toMatchObject({ zustand: 'schlecht', text: expect.stringMatching(/droht der Umsturz/) });
  });

  it('nach dem Sturz ist Weiterspielen ein Neuanfang: ohne zweiten Sturz, ohne Wahl, mit Preis', () => {
    const p = land(), [s] = p.staaten;
    for (let i = 0; i < 12 && !p.ende; i++) { setzeStimmung(p, 8); monate(p, 1, satt(p)); }
    expect(p.ende).toMatchObject({ art: 'gestuerzt' });
    s.geld = 400;
    s.politik.zusagen = [{ partei: 'hofbund', gesetz: 'hoefe', stufe: 1, bis: 99 }];
    expect(neuanfang(p)).toEqual({ ok: true });
    expect(p).toMatchObject({ frei: true, ende: null });
    expect(s.geld).toBeLessThan(400);
    expect(s.politik).toMatchObject({ gefahr: 0, zusagen: [], versprechen: null });
    expect(s.politik.zustimmung).toBeGreaterThan(WAHL.umsturzUnter);
    const meldungen = p.meldungen.length;
    expect(p.meldungen.at(-1)!.text).toMatch(/^Neue Regierung, zweite Chance/);
    // Auch wenn ein Jahr lang niemand mehr hinter dir steht: Gestürzt wird im freien Spiel nicht.
    monate(p, 12, () => { satt(p)(); setzeStimmung(p, 5); });
    monate(p, 28, satt(p));
    expect(p.ende).toBeNull();
    expect(umfrage(p, 0)).toBeNull();
    expect(umsturzIn(p, s)).toBeNull();
    expect(p.meldungen.slice(meldungen).some(m => /gestürmt|gestürzt|In sechs Monaten wird gewählt|^Wahl/.test(m.text))).toBe(false);
    expect(neuanfang(p)).toMatchObject({ ok: false });
  });

  it('umstrittene Gesetze brauchen mehr als einen Antrag', () => {
    const p = land(), [s] = p.staaten, ja = (g: 'arbeitszeit' | 'mitbestimmung' | 'wohnungsbau' | 'schule' | 'auflagen', stufe: number) => haltungen(p, s, g, stufe).reduce((n, h) => n + h.ja, 0);
    for (const [g, stufe] of [['arbeitszeit', 0], ['arbeitszeit', 2], ['mitbestimmung', 1], ['mitbestimmung', 2]] as const) {
      expect(ja(g, stufe), `${g} ${stufe}`).toBeLessThan(noetig(g));
      // Unmöglich ist es nicht: Mit einer Zusage oder einer Rede ist die Mehrheit in Reichweite.
      expect(ja(g, stufe), `${g} ${stufe}`).toBeGreaterThan(noetig(g) - PARLAMENT.zusage);
    }
    for (const g of ['schule', 'wohnungsbau'] as const) expect(ja(g, 1), g).toBeGreaterThanOrEqual(noetig(g));
  });
});

describe('Ereignisse', () => {
  it('jeder Bezirk hat ein eigenes Ereignis, und keiner geht leer aus', () => {
    const eigene = new Set((Object.keys(EREIGNISSE) as (keyof typeof EREIGNISSE)[]).map(a => ereigniswerte(a)).filter(w => w.umfang === 'land').map(w => w.wo).filter(w => typeof w === 'number'));
    for (let i = 0; i < 6; i++) expect(eigene.has(i), `Bezirk ${i}`).toBe(true);
    const je = [0, 0, 0, 0, 0, 0];
    // Zehn Partien, weil Vereinsakten einzelne Plätze einnehmen
    for (const w of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      const p = land(w), [s] = p.staaten;
      let letzte = '';
      monate(p, 40, () => {
        satt(p)(); setzeStimmung(p, 60);
        const jetzt = s.ereignis ? `${s.ereignis.art}${s.ereignis.bis}` : '';
        if (jetzt && jetzt !== letzte && s.ereignis!.bezirk >= 0) je[s.ereignis!.bezirk]++;
        letzte = jetzt;
        if (p.ende) { p.ende = null; p.frei = true; }
      });
    }
    for (const [i, n] of je.entries()) expect(n, `Bezirk ${i}: ${je}`).toBeGreaterThan(1);
  });

  it('kommen im Land nie später als vier Monate nach dem letzten', () => {
    expect(EREIGNISREGEL.land.bis).toBeLessThanOrEqual(4);
    for (const w of [1, 7]) {
      const p = land(w), [s] = p.staaten;
      let zuletzt = 0, war = false;
      monate(p, 36, () => {
        satt(p)(); setzeStimmung(p, 60);
        const da = !!s.ereignis;
        if (da && !war) { if (zuletzt) expect(monat(p) - zuletzt, `Startwert ${w}, Monat ${monat(p)}`).toBeLessThanOrEqual(5); zuletzt = monat(p); }
        war = da;
        if (da) entscheide(p, s, 0);
        if (p.ende) { p.ende = null; p.frei = true; }
      });
      expect(zuletzt).toBeGreaterThan(30);
    }
  });

  it('wer Trümmer verkauft, sieht sie danach verschwinden', () => {
    for (const art of Object.keys(EREIGNISSE) as (keyof typeof EREIGNISSE)[]) ereigniswerte(art).wahlen.forEach((w, nr) => {
      const n = w.folgen.raeumt;
      if (!n) return;
      const p = land(), [s] = p.staaten, bezirk = stadtlagen(p, 0).find(x => x.ruinen >= n)!.bezirk, zahl = () => stadtlagen(p, 0).filter(x => x.bezirk === bezirk).reduce((m, x) => m + x.ruinen, 0), vorher = zahl();
      s.geld = 500;
      s.ereignis = { art, bezirk, ort: '', weil: [], bis: 9 };
      expect(entscheide(p, s, nr).ok).toBe(true);
      expect(zahl(), `${art} ${nr}`).toBe(vorher - n);
    });
  });

  it('eine Weltlage kündigt sich zwei Monate vorher an und bewegt den Preis erst danach', () => {
    const p = land(8);
    let vorboten = 0;
    monate(p, WELTLAGE_REGEL.erste, () => {
      const l = p.weltlage;
      if (!l || monat(p) >= l.ab) return;
      vorboten++;
      const w = WELTLAGEN[l.nr], name = WAREN[w.ware].name;
      expect(weltlageFuer(p, w.ware)).toBeNull();
      expect(p.meldungen.some(m => m.text.includes(w.vorbote))).toBe(true);
      expect(zeitleiste(p).some(t => t.titel === `Weltmarkt: ${name} wird ${w.faktor > 1 ? 'teurer' : 'billiger'}` && t.monat === l.ab)).toBe(true);
    });
    expect(vorboten).toBeGreaterThan(0);
    const l = p.weltlage!;
    expect(monat(p)).toBe(l.ab);
    expect(weltlageFuer(p, WELTLAGEN[l.nr].ware)).toBe(WELTLAGEN[l.nr]);
  });

  it('ein angekündigtes Ereignis fällt aus, wenn sein Grund verschwindet', () => {
    const p = land(), [s] = p.staaten, art = (Object.keys(EREIGNISSE) as (keyof typeof EREIGNISSE)[]).find(a => { const w = ereigniswerte(a); return w.umfang === 'land' && w.reift?.braucht && 'kohleKnapp' in w.reift.braucht; })!;
    expect(art).toBeDefined();
    s.vorrat.kohle = 900;
    s.naht = { art, bezirk: 1, ort: 'Essen', weil: ['kohleKnapp'], ab: monat(p) };
    ereignisMonat(p, s);
    expect(s.ereignis).toBeNull();
    expect(p.meldungen.some(m => /^Entwarnung: /.test(m.text))).toBe(true);
  });

  it('die Karte verspricht genau, was ankommt, auch unter Aufsicht der Presse und bei leerem Lager', () => {
    const anfang = alsText(land());
    for (const presse of [0, 1]) for (const art of Object.keys(EREIGNISSE) as (keyof typeof EREIGNISSE)[]) {
      const w = ereigniswerte(art);
      if (w.umfang !== 'land') continue;
      w.wahlen.forEach((x, nr) => {
        const p = JSON.parse(anfang) as Partie, [s] = p.staaten;
        s.politik.gesetze.presse = presse;
        s.geld = 900;
        for (const ware of WARENLISTE) s.vorrat[ware] = x.folgen.verlust?.[ware] ? 2 : 100;
        // Unter Aufsicht der Presse tragen die Westmächte ein Ja nur mit, wenn du oft genug Wort gehalten hast.
        if (x.westen) for (let i = 0; i < 5; i++) drucke(p, s, 'gehalten', -1, { titel: 'x' });
        s.ereignis = { art, bezirk: 1, ort: '', weil: [], bis: 9 };
        const folgen = entscheidungen(p).find(e => e.art === 'ereignis')!.wahlen[nr].folgen.map(f => f.text), vorher = { ...s.vorrat }, laune = { ...s.bezirke[3].stimmung };
        expect(entscheide(p, s, nr).ok, `${art} ${nr}`).toBe(true);
        for (const [ware, n] of Object.entries(x.folgen.verlust ?? {})) {
          const weg = vorher[ware as 'holz'] - s.vorrat[ware as 'holz'];
          expect(weg).toBe(Math.min(n!, 2));
          expect(folgen, `${art} ${nr}`).toContain(`−${weg} ${WAREN[ware as 'holz'].name}`);
        }
        // Bezirk 3 ist nicht der Ort des Geschehens, dort wirkt nur, was im ganzen Land gilt.
        for (const g of GRUPPENLISTE) if (x.folgen.stimmung?.[g]) {
          const steht = folgen.map(f => new RegExp(`^${GRUPPEN[g].name} ([−+])([\\d,]+)$`).exec(f)).find(Boolean), um = s.bezirke[3].stimmung[g] - laune[g];
          expect(steht, `${art} ${nr} Presse ${presse}: ${folgen}`).toBeTruthy();
          expect(Math.abs(Number(steht![2].replace(',', '.')) * (steht![1] === '−' ? -1 : 1) - um), `${art} ${nr} Presse ${presse}: ${folgen}`).toBeLessThan(0.51);
        }
      });
    }
  });

  it('eine Antwort wirkt länger nach als eine gewöhnliche Meldung', () => {
    const rest = (antwort: boolean): number => {
      const p = land(), [s] = p.staaten;
      stoss(s, 'Probe', -10, undefined, antwort);
      for (let i = 0; i < 6; i++) fuehle(p, s);
      return s.bezirke[0].nachhall.find(x => x.text === 'Probe')?.wert.arbeiter ?? 0;
    };
    expect(rest(true)).toBeCloseTo(-10 * STIMMUNG.antwortSchlecht ** 6);
    expect(rest(true)).toBeLessThan(rest(false));
  });
});

describe('Texte', () => {
  it('Schlagzeilen stimmen für 0, 1 und 2, in jedem Bezirk', () => {
    const p = land(), [s] = p.staaten;
    for (const art of Object.keys(ANLAESSE) as Anlass[]) for (const n of [0, 1, 2]) for (let i = 0; i < 6; i++) {
      drucke(p, s, art, i, { n, ware: 'Erz', titel: 'Brot für alle', p: 47, satz: 25, pwer: 'die Freie Wirtschaft', pwen: 'die Freie Wirtschaft', pwem: 'der Freien Wirtschaft', ganz: 'Dr. Leonore Stüven', kurz: 'Dr. Stüven', von: 'von der Freien Wirtschaft', rede: 'Ich bitte um jede Stimme', stadt: 'Bremen' });
      const { texte, anlass } = s.politik.zeitung.at(-1)!;
      for (const text of [anlass, ...texte.map(t => t.text)]) {
        expect(text, art).not.toMatch(/[{}|]|undefined|NaN|[–—]| {2}/);
        expect(text, art).not.toMatch(/(^|\s)1 (Felder|Trümmerfelder|Monate|Monaten|Stimmen|Punkte|Menschen)/);
        expect(text, art).not.toMatch(/\bin (Rheinland|Ruhrgebiet)|(?<!\. |^|: |„|\? |! )Das Land\b/);
      }
    }
  });

  it('Bezirke stehen im richtigen Fall, Titel mit genau einem Satzzeichen', () => {
    expect(bezirksworte('Ruhrgebiet')).toMatchObject({ wer: 'das Ruhrgebiet', wem: 'dem Ruhrgebiet', im: 'im Ruhrgebiet', aus: 'aus dem Ruhrgebiet' });
    expect(bezirksworte('Bayern')).toMatchObject({ wer: 'Bayern', wem: 'Bayern', im: 'in Bayern', aus: 'aus Bayern' });
    expect(satz('Wohnungen, aber welche?')).toBe('Wohnungen, aber welche?');
    expect(satz('Das Endspiel')).toBe('Das Endspiel.');
  });

  it('wer zitiert wird, bringt keine doppelten Anführungszeichen mit', () => {
    expect(zitat('Frag nach „Brot für alle“.')).toBe('„Frag nach ‚Brot für alle‘.“');
    const p = land(), [s] = p.staaten;
    // Alles, was einen Namen trägt: ein Gesetz und eine frische Entscheidung in jedem Bezirk.
    s.politik.gesetze.schule = 1;
    stoss(s, 'Die Ernte fällt aus', 12, undefined, true);
    const saetze = new Set<string>();
    for (let m = 0; m < 24; m++) { p.takt = m * schritteProMonat(p); for (const g of Object.values(p.gebaeude)) if (g.typ === 'wohnhaus') { const b = buerger(p, g.nr); if (b) saetze.add(b.meinung); } }
    expect([...saetze].filter(x => /‚.+‘/.test(x)).length).toBeGreaterThan(0);
    for (const x of saetze) expect(x).not.toMatch(/[„“]/);
  });

  it('das Baumenü nennt genau, was fehlt', () => {
    const staat = { vorrat: { ...land().staaten[0].vorrat, holz: 2, stein: 10 }, geld: 3 };
    expect(wasFehlt({ holz: 5, stein: 4 }, 23, staat)).toBe('Es fehlen 3 Holz und 20 Geld');
    expect(wasFehlt({ holz: 3 }, 0, staat)).toBe('Es fehlt 1 Holz');
    expect(wasFehlt({ holz: 2 }, 3, staat)).toBe('');
  });
});

describe('Befehle und Spielstände', () => {
  it('unsinnige Befehle werden abgelehnt, statt einen Fehler zu werfen', () => {
    const p = land(), vorher = alsText(p);
    for (const a of [{ art: 'bauen', typ: 'schloss', feld: 100 }, { art: 'bauen', typ: 'wohnhaus', feld: -1 }, { art: 'leserbrief' }, { art: 'entscheide' }, { art: 'raeumeStadt', gebaeude: 99999 }] as unknown as Aktion[]) {
      const e = fuehreAus(p, 0, a);
      expect(e.ok, JSON.stringify(a)).toBe(false);
      if (!e.ok) expect(e.grund.length).toBeGreaterThan(8);
    }
    expect(alsText(p)).toBe(vorher);
  });

  it('nach dem Laden zeigt der Rat nie auf ein besetztes Feld', () => {
    const spiel = neuesSpiel(7), stand = spiel.speichern(), feld = spiel.bestesFeld('wohnhaus');
    expect(spiel.befehl({ art: 'bauen', typ: 'wohnhaus', feld }).ok).toBe(true);
    const zweites = spiel.bestesFeld('wohnhaus');
    expect(zweites).not.toBe(feld);
    expect(spiel.laden(stand).ok).toBe(true);
    expect(spiel.befehl({ art: 'bauen', typ: 'wohnhaus', feld: zweites }).ok).toBe(true);
    const jetzt = spiel.bestesFeld('wohnhaus');
    expect(spiel.karte().bebaut[jetzt]).toBe(0);
  });

  it('gesunde Stände laden in jedem Monat, beschädigte nie', () => {
    const p = land(4);
    for (let i = 0; i < 24; i++) {
      monate(p, 1, satt(p));
      if (p.ende) neuanfang(p);
      expect(ausText(alsText(p)), `Monat ${i}`).toMatchObject({ ok: true });
    }
    expect(p.staaten[0].politik.zeitung.length).toBeGreaterThan(0);
    const kaputt = (aendere: (q: Partie) => void): boolean => { const q = JSON.parse(alsText(p)) as Partie; aendere(q); return ausText(alsText(q)).ok; };
    expect(kaputt(() => {})).toBe(true);
    expect(kaputt(q => { (q.staaten[0].politik.zeitung[0] as { texte: unknown }).texte = null; })).toBe(false);
    expect(kaputt(q => { delete (q.staaten[0].politik as Partial<Partie['staaten'][0]['politik']>).bezahlt; })).toBe(false);
    expect(kaputt(q => { delete (q.staaten[0].vormonat as Partial<Partie['staaten'][0]['vormonat']>).fremd; })).toBe(false);
    expect(kaputt(q => { delete (q as Partial<Partie>).markt; })).toBe(false);
    expect(kaputt(q => { delete (Object.values(q.gebaeude)[3] as Partial<Partie['gebaeude'][number]>).pfad; })).toBe(false);
  });
});
