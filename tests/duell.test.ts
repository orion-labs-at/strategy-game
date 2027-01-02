import { describe, expect, it } from 'vitest';
import { alsText, amWahltag, ausText, duellprobe, duellstand, fuehreAus, kommtAn, monat, neuePartie, profilVon, schritt, schritteProMonat, ursachen, zehntelProzent, type Aktion, type Gegenlauf, type Partie, type Staat, type Vorwurf } from '../src/logik';
import { gegner, kundgebung, type Duellansicht } from '../src/gegnersicht';
import { klangZurMeldung } from '../src/klang/lage';
import { wahlabend, zeitleiste } from '../src/lagesicht';
import { gegnerMonat, istStation, radiofragen, vorwurfsgrund } from '../src/logik/gegner';
import { politikMonat } from '../src/logik/politik';
import { drucke } from '../src/logik/presse';
import { waehle, wahltag as urnen } from '../src/logik/wahl';
import { neuesSpiel } from '../src/schnittstelle';
import { entscheidungen } from '../src/weltsicht';
import { EREIGNISLISTE, ereigniswerte } from '../src/werte/ereignisse';
import { GEGNER, OHNE_FLUNKERN } from '../src/werte/gegner';
import { DUELLRAHMEN, DUELLTEXTE, gegnerfigur, GEGNERFIGUREN, GEGNERRAHMEN, istDuellfrage, ZUKUNFTTEXTE, type Duellfrage, type Duelltext, type Vorwurfsart } from '../src/werte/gegnertexte';
import { GRUPPEN, GRUPPENLISTE, STIMMUNG, WAHL, type Gruppe, type Oppositionspartei } from '../src/werte/politik';
import { ANLAESSE, type Anlass } from '../src/werte/presse';
import { BERATERIN } from '../src/werte/rat';
import { bezirksworte, fuelle } from '../src/werte/themen';
import { setzeStimmung } from './hilfen';

const PARTEIEN = Object.keys(GEGNERFIGUREN) as Oppositionspartei[], SENDUNG = WAHL.erste - GEGNER.duell, FERTIG = { ok: true };
const kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const LAND = JSON.stringify(neuePartie(7, profilVon('westdeutschland'), 'land')), land = (): Partie => JSON.parse(LAND);
const zumMonat = (p: Partie, m: number): void => { p.takt = m * schritteProMonat(p); };
const nurGegner = (p: Partie, m = monat(p)): void => { zumMonat(p, m); const [s] = p.staaten; gegnerMonat(p, s, ursachen(p, s), s.politik.wahl - m); };
const duell = (p: Partie, runde: number, antwort: number) => fuehreAus(p, 0, { art: 'duell', runde, antwort });
const WORT: Vorwurf = { art: 'wort', was: 'brot', war: 12, damals: 1 }, WEG: Vorwurf = { art: 'steuer', was: 'gewinn', war: 18, damals: 45, weg: 24 }, /** Noch offen, aber halb so schlimm, also mit Beleg */ HALB: Vorwurf = { art: 'wohnungsnot', war: 18, damals: 40 }, ZEUGE: Vorwurf = { art: 'zeuge', was: 'gewerkschafter', war: 12, damals: 1 }, KURIOS: Vorwurf = { art: 'kurios', war: 18, damals: 1 }, NOT: Vorwurf[] = [{ art: 'hunger', war: 12, damals: 1 }, { art: 'kaelte', war: 13, damals: 1 }];
/** Der Monat der Sendung. Alle Gruppen stehen bei 60, damit nichts am Rand hängen bleibt. 20 Menschen suchen eine Wohnung. */
function sendung(vorwuerfe: Vorwurf[], partei: Oppositionspartei = 'arbeiterpartei', mehr: (g: Gegenlauf, p: Partie) => void = () => {}): Partie {
  const p = land();
  p.staaten[0].gegner = { wahl: WAHL.erste, partei, seit: 18, vorwuerfe: kopie(vorwuerfe), versprechen: { gesetz: 'arbeitszeit', stufe: 2 }, reise: [{ bezirk: 1, monat: 28, leer: true }, { bezirk: 2, monat: 29 }] };
  setzeStimmung(p, 60);
  p.staaten[0].bezirke.forEach((b, i) => { b.suchende = i ? 0 : 20; });
  mehr(p.staaten[0].gegner, p);
  zumMonat(p, SENDUNG);
  return p;
}
/** Hingehen und der Reihe nach antworten */
function studio(p: Partie, ...antworten: number[]): Partie { for (const [i, a] of [1, ...antworten].entries()) expect(duell(p, i, a), `Runde ${i}`).toEqual(FERTIG); return p; }
const ansicht = (p: Partie, nuechtern = false): Duellansicht => gegner(p, nuechtern)!.duell!;
const gesamt = (s: Staat, g: Gruppe): number => s.politik.stimmung[g];
/** Was die Gegenseite sagt und was aus dem Radio kommt, gilt überall gleich. Ein Bezirk reicht deshalb. */
const nachhall = (s: Staat, text: string, g: Gruppe): number => s.bezirke[0].nachhall.find(x => x.text === text)?.wert[g] ?? 0;

describe('Fragen', () => {
  it('erst eine, bei der du etwas vorzuweisen hast, dann eine, bei der es wehtut, zuletzt ihr Versprechen', () => {
    const fragen = (vorwuerfe: Vorwurf[], mehr?: (g: Gegenlauf, p: Partie) => void) => { const p = studio(sendung(vorwuerfe, 'hofbund', mehr)), { fragen, belege } = p.staaten[0].gegner!.duell!; return [fragen, belege]; };
    expect(fragen([WORT, HALB, KURIOS])).toEqual([['wohnungsnot', 'wort', 'zukunft'], [true, false, true]]);
    expect(fragen([WORT, ZEUGE]), 'ohne Beleg der erste offene').toEqual([['wort', 'zeuge', 'zukunft'], [false, false, true]]);
    expect(fragen([WEG, WORT]), 'Erledigtes kommt nicht dran, solange etwas offen ist').toEqual([['wort', 'stolz', 'zukunft'], [false, false, true]]);
    expect(fragen([WEG, KURIOS]), 'auch keine Kleinigkeit').toEqual([['kurios', 'stolz', 'zukunft'], [true, false, true]]);
    expect(fragen([{ ...WORT, weg: 20 }, WEG]), 'alles erledigt').toEqual([['wort', 'stolz', 'zukunft'], [true, false, true]]);
    expect(fragen([{ art: 'steuer', was: 'gewinn', war: 18, damals: 45 }, WORT], (_, p) => { p.staaten[0].steuern.gewinn = 0; }), 'erledigt, auch wenn es erst am Monatsende gestrichen wird').toEqual([['wort', 'stolz', 'zukunft'], [false, false, true]]);
    expect(fragen([WORT]), 'ein einziger Vorwurf').toEqual([['wort', 'stolz', 'zukunft'], [false, false, true]]);
    expect(fragen([KURIOS])).toEqual([['kurios', 'stolz', 'zukunft'], [true, false, true]]);
    expect(fragen([WORT, HALB], (_, p) => { p.staaten[0].politik.gesetze.arbeitszeit = 2; })).toEqual([['wohnungsnot', 'wort', 'uebernommen'], [true, false, true]]);
    expect(fragen([WORT, HALB], g => { delete g.versprechen; }), 'ohne Versprechen').toEqual([['wohnungsnot', 'wort', 'stolz'], [true, false, false]]);
    expect(fragen([WORT], g => { delete g.versprechen; })).toEqual([['wort', 'stolz', 'kurios'], [false, false, true]]);
    expect(fragen([KURIOS], g => { delete g.versprechen; })).toEqual([['kurios', 'stolz', 'ausblick'], [true, false, true]]);
  });

  it('nach nichts wird zweimal gefragt, was auch auf dem Tisch liegt', () => {
    const alle: Vorwurf[] = [WORT, WEG, KURIOS, ...NOT];
    for (let x = 1; x < 32; x++) for (const mit of [true, false]) {
      const liste = alle.filter((_, i) => x >> i & 1);
      if (liste.length > 3) continue;
      const p = sendung(liste, 'wirtschaft', g => { if (!mit) delete g.versprechen; }), { fragen } = radiofragen(p, p.staaten[0], p.staaten[0].gegner!);
      expect(new Set(fragen).size, fragen.join()).toBe(GEGNER.studio.runden);
      for (const f of fragen) expect(istDuellfrage(f)).toBe(true);
    }
  });

  it('eine Sorge ist belegt, sobald sie halb so groß ist, und stolz bist du auf neue Wohnhäuser', () => {
    for (const [suchende, belegt] of [[20, true], [21, false]] as const) {
      const p = sendung([{ art: 'wohnungsnot', war: 18, damals: 40 }], 'arbeiterpartei', (_, p) => p.staaten[0].bezirke.forEach((b, i) => { b.suchende = i ? 0 : suchende; }));
      expect(studio(p).staaten[0].gegner!.duell!.belege[0], `${suchende}`).toBe(belegt);
      expect(ansicht(p).antworten[0].satz === `Im Juli 1951 suchten 40 Menschen eine Wohnung, heute noch ${suchende}.`).toBe(belegt);
    }
    const p = sendung([KURIOS], 'arbeiterpartei', gebaut);
    expect(studio(p, 1).staaten[0].gegner!.duell!.belege[1]).toBe(true);
    expect(ansicht(p).antworten[0].satz).toMatch(/^Aus \d+ Wohnhäusern sind \d+ geworden\.$/);
  });
  const gebaut = (_: Gegenlauf, p: Partie): void => { p.anfang.wohnungen[0]--; };

  it('hättest du zu allen dreien einen Beleg, gibt es zur letzten keinen, und die Moderation sagt, warum', () => {
    for (const [liste, mehr, letzte, text] of [[[HALB], () => {}, 'zukunft', 'Zahlen hatten wir heute genug. Und was sagt die Regierung dazu?'], [[KURIOS], (g: Gegenlauf) => { delete g.versprechen; }, 'ausblick', 'Zahlen hatten wir heute genug. Und was kommt nach der Wahl?'], [[HALB], (_: Gegenlauf, p: Partie) => { p.staaten[0].politik.gesetze.arbeitszeit = 2; }, 'ausblick', 'Zahlen hatten wir heute genug. Und was kommt nach der Wahl?']] as const) {
      const p = studio(sendung([...liste], 'wirtschaft', (g, p) => { gebaut(g, p); mehr(g, p); }), 0, 0), { fragen, belege } = p.staaten[0].gegner!.duell!, { frage, antworten, stand } = ansicht(p);
      expect([fragen[2], belege, stand]).toEqual([letzte, [true, true, false], '2 zu 0']);
      expect(frage!.danach ?? frage!.text).toBe(text);
      expect(antworten.map(a => a.art)).toEqual(['ausweichen', 'zu', 'dick']);
    }
    expect(ansicht(studio(sendung([WORT]), 0, 0)).frage!.danach, 'sonst wird wie immer gefragt').toBe('Und was sagt die Regierung dazu?');
  });

  it('Fragen und Belege stehen fest, sobald du das Studio betrittst', () => {
    const p = studio(sendung([WORT, HALB])), [s] = p.staaten, d = kopie(s.gegner!.duell!);
    s.bezirke[0].suchende = 99;
    s.politik.gesetze.arbeitszeit = 2;
    s.gegner!.vorwuerfe[0].weg = SENDUNG;
    expect(s.gegner!.duell).toEqual(d);
    s.gegner!.vorwuerfe[1].weg = 24;
    expect(ansicht(p).antworten[0], 'die Zahl von heute spräche dagegen').toMatchObject({ art: 'beleg', satz: 'Im Januar 1952 war das erledigt. Schürkamp hat es selbst gestrichen.' });
    studio2(p, 0);
    expect(ansicht(p).frage).toMatchObject({ art: 'wort' });
    expect(ansicht(p).antworten[0].art).toBe('ausweichen');
  });
  const studio2 = (p: Partie, antwort: number): void => expect(duell(p, p.staaten[0].gegner!.duell!.antworten.length + 1, antwort)).toEqual(FERTIG);
});

describe('Der Befehl', () => {
  /** Abgelehnt wird mit Grund und mit dem, was stattdessen geht. Die Partie bleibt, wie sie war. */
  const nein = (p: Partie, runde: number, antwort: number, grund: string): void => { const vorher = alsText(p); expect(duell(p, runde, antwort)).toEqual({ ok: false, grund }); expect(alsText(p)).toBe(vorher); };
  it('falsche Runde, zweimal dieselbe Runde und falscher Monat werden mit Grund abgelehnt', () => {
    const p = sendung([WORT, HALB]), N = DUELLRAHMEN.nein;
    for (const n of [1, 2, 3]) nein(p, n, 1, N.draussen);
    for (const a of [2, -1, 0.5, NaN, '1' as never, undefined as never]) nein(p, 0, a, N.unbekannt);
    expect(duell(p, 0, 1)).toEqual(FERTIG);
    for (const a of [0, 1]) nein(p, 0, a, 'Du sitzt schon im Studio. Weiter geht es mit Frage 1.');
    nein(p, 2, 0, 'So weit ist die Sendung noch nicht. Erst kommt Frage 1.');
    for (const a of [3, -1, 1.5, NaN, '1' as never, null as never]) nein(p, 1, a, N.unbekannt);
    expect(duell(p, 1, 0)).toEqual(FERTIG);
    nein(p, 1, 0, 'Diese Frage ist schon beantwortet. Weiter geht es mit Frage 2.');
    for (const n of [NaN, 1.5, '2' as never, 9]) expect(duell(p, n, 0).ok, `${n}`).toBe(false);
    for (const n of [2, 3]) expect(duell(p, n, 1)).toEqual(FERTIG);
    for (const n of [0, 1, 3, 4]) nein(p, n, 1, N.fertig);
    const q = sendung([WORT]);
    expect(duell(q, 0, 0)).toEqual(FERTIG);
    for (const n of [0, 1]) nein(q, n, 1, N.vertreten);
    for (const [m, grund] of [[17, N.zu], [SENDUNG - 1, 'Das Studio ist noch zu. Eingeladen wirst du im Mai 1952.'], [SENDUNG + 1, N.zu], [WAHL.erste, N.zu]] as const) {
      const r = sendung([WORT]);
      if (m === 17) delete r.staaten[0].gegner;
      zumMonat(r, m);
      nein(r, 0, 1, grund);
    }
    const europa = neuePartie(7);
    expect(fuehreAus(europa, 0, { art: 'duell', runde: 0, antwort: 1 })).toEqual({ ok: false, grund: N.zu });
    for (const t of Object.values(N)) expect(t, 'Grund und Ausweg').toMatch(/^[^.]+[.,] [^.]+\.$/);
  });

  const leer = (_: Gegenlauf, p: Partie): void => { p.staaten[0].vorrat.nahrung = p.staaten[0].vorrat.kohle = 0; };
  it('kein Flunkern bei Hunger und Kälte, weder als Knopf noch als Befehl', () => {
    for (const partei of PARTEIEN) for (const nuechtern of [true, false]) for (const weg of [undefined, 20]) {
      const p = studio(sendung(NOT.map(v => ({ ...v, ...(weg && { weg }) })), partei, leer));
      // Ist beides erledigt, geht es danach um etwas anderes.
      for (const runde of weg ? [1] : [1, 2]) {
        const a = ansicht(p, nuechtern);
        expect(OHNE_FLUNKERN).toContain(a.frage!.art);
        expect(a.antworten.map(x => x.art)).toEqual([a.antworten[0].art, 'zu']);
        nein(p, runde, 2, a.antworten[0].art === 'beleg' ? 'Darüber wird nicht geflunkert. Belege es oder gib es zu.' : 'Darüber wird nicht geflunkert. Gib es zu oder weich aus.');
        // Auch wer ausweicht, macht darüber keine Witze.
        if (a.antworten[0].art === 'ausweichen') expect(DUELLRAHMEN.ausweichenNuechtern).toContain(a.antworten[0].satz);
        expect(duell(p, runde, 0)).toEqual(FERTIG);
        expect(Object.values(DUELLRAHMEN.saalNuechtern).flat()).toContain(ansicht(p, nuechtern).letzte!.saal);
      }
      expect(ansicht(p).antworten).toHaveLength(3);
    }
  });

  it('jede Antwort bewegt sofort genau das, was auf der Karte steht, mit und ohne Presseaufsicht', () => {
    for (const partei of PARTEIEN) for (const presse of [0, 1]) for (const belegt of [true, false]) for (const antwort of [0, 1, 2]) {
      const p = studio(sendung(belegt ? [WEG] : [WORT], partei, (_, p) => { p.staaten[0].politik.gesetze.presse = presse; })), [s] = p.staaten, a = ansicht(p, true).antworten[antwort], { gruppe, andere } = gegnerfigur(partei);
      const vorher = { ...s.politik.stimmung };
      expect(fuehreAus(p, 0, a.aktion)).toEqual(FERTIG);
      const bewegt = GRUPPENLISTE.filter(g => Math.abs(gesamt(s, g) - vorher[g]) > 1e-9).map(g => `${GRUPPEN[g].name} ${gesamt(s, g) > vorher[g] ? '+' : '−'}${(Math.round(Math.abs(gesamt(s, g) - vorher[g]) * 10) / 10).toString().replace('.', ',')}`);
      expect(a.folgen.map(f => f.text.replace(/^Das (ärgert die andere|gefällt der anderen) Seite: /, '')).filter(t => / [+−]\d/.test(t) && !t.includes('Vorwurf')).sort(), `${partei} ${antwort}`).toEqual(bewegt.sort());
      for (const f of a.folgen) { expect(f.text.startsWith('Das ärgert die andere Seite: '), f.text).toBe(!f.gut); expect(f.text.startsWith('Das gefällt der anderen Seite: ')).toBe(a.art === 'ausweichen'); }
      expect(a.folgen.length).toBeGreaterThan(0);
      // Unter Aufsicht kommt Ärger nur gedämpft an, Beifall ganz.
      const soll: Partial<Record<Gruppe, number>> = antwort ? { [gruppe]: antwort === 1 ? 1 : 3 } : belegt ? { [gruppe]: 2, [andere]: kommtAn(s, -2) } : { [andere]: 2 };
      for (const g of GRUPPENLISTE) expect(gesamt(s, g) - vorher[g], `${partei} ${g}`).toBeCloseTo(soll[g] ?? 0);
      expect(kommtAn(s, -2) > -2).toBe(!!presse);
      expect(a.spaeter.length > 0, 'später kommt nur beim Flunkern etwas').toBe(antwort === 2);
      expect(ansicht(p).letzte).toMatchObject({ runde: 1, art: a.art, rolle: a.rolle, wer: a.runde.wer });
    }
  });
});

describe('Runden und Ausgang', () => {
  it('zwei Runden für dich sind gewonnen, zwei für sie verloren, alles andere bleibt offen', () => {
    const wer = (belegt: boolean, a: number | undefined) => a === 2 || a === 0 && belegt ? 1 : a === 0 ? -1 : 0;
    for (let b = 0; b < 8; b++) for (let n = 0; n <= 3; n++) for (let x = 0; x < 3 ** n; x++) {
      const belege = [0, 1, 2].map(i => !!(b >> i & 1)), antworten = Array.from({ length: n }, (_, i) => Math.floor(x / 3 ** i) % 3), punkte = belege.map((beleg, i) => wer(beleg, antworten[i])), du = punkte.filter(z => z > 0).length, sie = punkte.filter(z => z < 0).length;
      expect(duellstand({ fragen: ['wort', 'stolz', 'zukunft'], belege, antworten })).toEqual({ du, sie, ausgang: du >= 2 ? 'gut' : sie >= 2 ? 'schlecht' : 'offen' });
    }
  });

  it('wer zwei Runden hat, bekommt das ganze Land: einmal, sofort und mit Ansage auf der Karte', () => {
    for (const partei of PARTEIEN) for (const presse of [0, 1]) for (let x = 0; x < 27; x++) {
      const p = studio(sendung([WORT, HALB], partei, (_, p) => { p.staaten[0].politik.gesetze.presse = presse; })), [s] = p.staaten, echo = () => GRUPPENLISTE.map(g => nachhall(s, GEGNERRAHMEN.zugehoert, g)), minus = kommtAn(s, -2), angesagt: string[] = [];
      for (let n = 0; n < 3; n++) {
        const vorher = echo(), { stand } = ansicht(p), a = ansicht(p).antworten[Math.floor(x / 3 ** n) % 3], ansage = a.folgen.find(f => /^Damit/.test(f.text))?.text;
        expect(fuehreAus(p, 0, a.aktion)).toEqual(FERTIG);
        const neu = echo().map((z, i) => z - vorher[i]), soll = a.runde.wer === 'du' && stand.startsWith('1 ') ? 2 : a.runde.wer === 'sie' && stand.endsWith(' 1') ? minus : 0;
        for (const z of neu) expect(z, `${partei} ${x} ${n}`).toBeCloseTo(soll);
        expect(ansage).toBe(soll ? `Damit ${soll > 0 ? 'gewinnst' : 'verlierst'} du, überall ${soll > 0 ? '+2' : `−${String(-soll).replace('.', ',')}`}` : undefined);
        if (ansage) angesagt.push(ansage);
      }
      const { ausgang, bilanz } = ansicht(p), zeile = bilanz.filter(f => f.text.startsWith('Das Land hat zugehört'));
      expect(angesagt).toHaveLength(ausgang === 'offen' ? 0 : 1);
      expect(zeile).toEqual(ausgang === 'offen' ? [] : [{ text: angesagt[0].replace(/^Damit \w+ du/, 'Das Land hat zugehört'), gut: ausgang === 'gut' }]);
    }
  });

  it('gewonnen: keine letzte Rede. Verloren, offen oder vertreten: letzte Rede', () => {
    const danach = (antworten: number[] | null, vorwuerfe = [WORT]) => {
      const p = sendung(vorwuerfe), [s] = p.staaten;
      if (antworten) studio(p, ...antworten); else expect(duell(p, 0, 0)).toEqual(FERTIG);
      const vorher = { station: istStation(s, 2, SENDUNG), podest: kundgebung(p)?.bezirk ?? null, leiste: zeitleiste(p).some(t => t.titel.startsWith('Rede von')), reise: gegner(p, true)!.reise.at(-1)!.wie, naechste: gegner(p, true)!.naechste?.bezirk ?? null };
      nurGegner(p, SENDUNG + 1);
      return { ...vorher, geredet: s.bezirke[2].nachhall.some(x => x.gegner === 'rede'), jetzt: istStation(s, 2, SENDUNG + 1), danach: gegner(p, true)!.reise.at(-1)!.wie, laune: gegner(p, true)!.laune };
    };
    const redet = { station: true, podest: 1, leiste: true, reise: 'kommt', naechste: 2, geredet: true, jetzt: true, danach: 'voll', laune: 'zuversichtlich' };
    expect(danach([0, 0, 0]), 'zwei Runden an sie').toEqual(redet);
    expect(danach([1, 1, 1]), 'alles offen').toEqual(redet);
    expect(danach(null), 'vertreten').toEqual(redet);
    expect(danach([2, 1, 0]), 'zwei Runden für dich').toEqual({ station: false, podest: 1, leiste: false, reise: 'abgesagt', naechste: null, geredet: false, jetzt: false, danach: 'abgesagt', laune: 'geknickt' });
  });

  it('ein Besuch in dem Bezirk ist nach der Absage ein ganz gewöhnlicher', () => {
    const p = studio(sendung([WORT]), 2, 1, 0), [s] = p.staaten;
    nurGegner(p, SENDUNG + 1);
    s.geld = 100; s.politik.besuchAb = 0;
    expect(fuehreAus(p, 0, { art: 'besuch', bezirk: 2 })).toEqual(FERTIG);
    expect(p.meldungen.at(-1)!.text).not.toMatch(/Schürkamp|leeren Bänken/);
    expect(s.gegner!.reise[1].beantwortet).toBeUndefined();
  });

  it('wer vertreten lässt oder gar nicht antwortet, hat dieselbe Partie', () => {
    const [mit, ohne] = [true, false].map(geschickt => {
      const p = sendung([WORT, HALB]), vorher = kopie(p);
      if (geschickt) { expect(duell(p, 0, 0)).toEqual(FERTIG); expect(p.staaten[0].gegner!.duell).toEqual({ fragen: [], belege: [], antworten: [], vertreten: true }); vorher.staaten[0].gegner!.duell = p.staaten[0].gegner!.duell; expect(p).toEqual(vorher); }
      nurGegner(p, SENDUNG + 1);
      nurGegner(p, WAHL.erste);
      return p;
    });
    expect(mit).toEqual(ohne);
    expect(mit.staaten[0].gegner!.duell!.vertreten).toBe(true);
    expect(gegner(mit, false)?.duell ?? null).toBeNull();
  });

  it('was am Monatsende fehlt, bleibt offen und kostet nichts', () => {
    const p = studio(sendung([WORT, HALB]), 0), [s] = p.staaten, vorher = { ...s.politik.stimmung };
    expect(ansicht(p)).toMatchObject({ laeuft: true, runde: 2, rundenzahl: 'Runde 2 von 3', stand: '1 zu 0', verlauf: ['du', null, null], ausgang: null, schluss: null });
    zumMonat(p, SENDUNG + 1);
    expect(ansicht(p)).toMatchObject({ laeuft: false, runde: 2, stand: '1 zu 0', verlauf: ['du', null, null], ausgang: 'offen', antworten: [], frage: null, schluss: '1 zu 0. Du warst vor dem Ende weg. Die Sendung lief mit Musik weiter.' });
    expect(ansicht(p, true).schluss).toBe('1 zu 0. Du warst vor dem Ende weg. Die übrigen Fragen blieben offen.');
    expect(s.politik.stimmung).toEqual(vorher);
    nurGegner(p);
    expect(s.gegner!.duell).toEqual({ fragen: ['wohnungsnot', 'wort', 'zukunft'], belege: [true, false, true], antworten: [0], vorher: 60 });
    expect(ansicht(p).land, 'einen Monat später zählt längst auch anderes').toBeNull();
    expect(nachhall(s, GEGNERRAHMEN.geprueft, 'arbeiter')).toBe(0);
  });
});

describe('Zugeben und Flunkern', () => {
  it('zugegeben wirkt ein Vorwurf ab sofort und bis zur Wahl genau halb, und die Hälfte steht vorher da', () => {
    const lauf = (antwort: number) => {
      const p = sendung([WORT], 'arbeiterpartei', (g, p) => { g.reise.forEach(r => { r.leer = true; }); nurGegner(p, SENDUNG); }), [s] = p.staaten, grund = vorwurfsgrund(s.gegner!, WORT), kostet = () => -GRUPPENLISTE.reduce((n, g) => n + nachhall(s, grund, g), 0), liste = [kostet()];
      studio(p);
      const karte = ansicht(p).antworten[1].folgen.map(f => f.text), zustimmung = s.politik.verlauf.at(-1)!;
      studio2(p, antwort);
      liste.push(kostet());
      const welle = s.politik.verlauf.at(-1)! - zustimmung;
      nurGegner(p, SENDUNG + 1);
      liste.push(kostet());
      return { liste, karte, welle, v: gegner(p, true)!.vorwuerfe[0], s };
    };
    const voll = lauf(0), halb = lauf(1);
    expect(halb.liste[0]).toBeCloseTo(voll.liste[0]);
    expect(voll.liste[1]).toBeCloseTo(voll.liste[0]);
    for (const i of [1, 2]) expect(halb.liste[i], `Schritt ${i}`).toBeCloseTo(voll.liste[i] * GEGNER.zugegeben);
    expect(halb.karte).toEqual(['Arbeiter +1', expect.stringMatching(/^Sein Vorwurf wirkt nur noch halb, das sind heute \+0,\d Punkte$/)]);
    expect(halb.welle, 'was zurückkommt, ist keine Welle im Land').toBeGreaterThan(0);
    expect([voll.v.zugegeben, halb.v.zugegeben]).toEqual([null, GEGNERRAHMEN.halb]);
    expect([voll.s.gegner!.vorwuerfe[0].zu, halb.s.gegner!.vorwuerfe[0].zu]).toEqual([undefined, true]);
  });
  const studio2 = (p: Partie, antwort: number): void => expect(duell(p, p.staaten[0].gegner!.duell!.antworten.length + 1, antwort)).toEqual(FERTIG);

  it('auch wo der Vorwurf an der Untergrenze ungleich trifft, bekommt jede Gruppe in jedem Bezirk genau die Hälfte zurück', () => {
    const p = sendung([WORT], 'arbeiterpartei', (_, p) => { p.staaten[0].bezirke.forEach((b, i) => GRUPPENLISTE.forEach((g, j) => { b.stimmung[g] = GEGNER.boden + (i + j) * 0.4; })); nurGegner(p, SENDUNG); }), [s] = p.staaten, grund = vorwurfsgrund(s.gegner!, WORT);
    const je = () => s.bezirke.map(b => GRUPPENLISTE.map(g => b.nachhall.find(x => x.text === grund)?.wert[g] ?? 0)), stimmung = () => s.bezirke.map(b => ({ ...b.stimmung }));
    studio(p);
    const vorher = je(), damals = stimmung();
    expect(new Set(vorher.flat().map(x => x.toFixed(3))).size, 'die Untergrenze greift').toBeGreaterThan(2);
    studio2(p, 1);
    je().forEach((z, i) => z.forEach((x, j) => expect(x, `Bezirk ${i} ${GRUPPENLISTE[j]}`).toBeCloseTo(vorher[i][j] * GEGNER.zugegeben)));
    stimmung().forEach((b, i) => GRUPPENLISTE.forEach(g => expect(b[g]).toBeGreaterThanOrEqual(damals[i][g])));
  });

  it('auch eine Sorge wirkt danach nur halb, und erledigt bleibt erledigt', () => {
    const lauf = (zu: boolean) => { const p = land(), [s] = p.staaten; s.bezirke.forEach((b, i) => { b.suchende = i ? 0 : 60; }); s.gegner = { wahl: WAHL.erste, partei: 'arbeiterpartei', seit: 18, vorwuerfe: [{ art: 'wohnungsnot', war: 18, damals: 40, ...(zu && { zu }) }], reise: [] }; nurGegner(p, SENDUNG + 1); return -nachhall(s, vorwurfsgrund(s.gegner, s.gegner.vorwuerfe[0]), 'arbeiter'); };
    expect(lauf(true)).toBeCloseTo(lauf(false) * GEGNER.zugegeben);
    expect(lauf(true)).toBeGreaterThan(0);
    const p = studio(sendung([WEG]), 1), [s] = p.staaten;
    expect(s.gegner!.vorwuerfe[0], 'was schon vom Tisch ist, braucht niemand zuzugeben').toEqual(WEG);
    const q = studio(sendung([KURIOS]), 1);
    expect(q.staaten[0].gegner!.vorwuerfe[0].zu).toBeUndefined();
  });

  it('wer immer flunkert, steht am Wahltag bei der betroffenen Gruppe schlechter da als mit Zugeben oder Belegen, mit und ohne Presseaufsicht', () => {
    for (const partei of PARTEIEN) for (const presse of [0, 1]) for (const vorwurf of [WORT, WEG, KURIOS]) for (const runden of [1, 2, 3]) {
      const { gruppe } = gegnerfigur(partei);
      const uebrig = (antwort: number): number => {
        const p = sendung([vorwurf], partei, (g, p) => { g.reise.forEach(r => { r.leer = true; }); p.staaten[0].politik.gesetze.presse = presse; }), [s] = p.staaten;
        studio(p, ...Array.from({ length: runden }, () => antwort));
        // Die Monatswenden bis zur Wahl: Am Wahltag selbst verklingt nichts mehr.
        zumMonat(p, SENDUNG + 1);
        politikMonat(p, s, 1);
        return nachhall(s, GEGNERRAHMEN.duell, gruppe) + nachhall(s, GEGNERRAHMEN.zugehoert, gruppe) + nachhall(s, GEGNERRAHMEN.geprueft, gruppe) + nachhall(s, vorwurfsgrund(s.gegner!, vorwurf), gruppe);
      };
      const [erste, zu, dick] = [0, 1, 2].map(uebrig);
      expect(dick, `${partei} ${vorwurf.art} ${runden}`).toBeLessThan(zu);
      if (vorwurf !== WORT) expect(dick).toBeLessThan(erste);
      expect(dick).toBeLessThan(0);
      if (vorwurf !== WORT) expect(dick, 'genau das steht vorher auf der Karte').toBeCloseTo(amWahltag(runden, 3 * runden, runden > 1 ? 2 : 0));
    }
    expect(amWahltag(1, 3)).toBeCloseTo(3 * STIMMUNG.nachhallGut - 4);
    expect(amWahltag(0, 1, -2), 'Ärger verklingt langsamer').toBeCloseTo(STIMMUNG.nachhallGut - 2 * STIMMUNG.nachhallSchlecht);
  });

  it('eine geflunkerte zweite Runde lohnt sich fürs Land, bei ihren Leuten bleibt auch dann ein Minus. Ohne sie lohnt es sich nirgends', () => {
    const rest = (gruppe: 'arbeiter' | 'bauern', ...antworten: number[]): number => { const p = sendung([HALB], 'arbeiterpartei', g => { g.reise.forEach(r => { r.leer = true; }); }), [s] = p.staaten; studio(p, ...antworten); zumMonat(p, SENDUNG + 1); politikMonat(p, s, 1); return [GEGNERRAHMEN.duell, GEGNERRAHMEN.zugehoert, GEGNERRAHMEN.geprueft].reduce((n, x) => n + nachhall(s, x, gruppe), 0); };
    expect(rest('bauern', 0, 2, 1)).toBeCloseTo(amWahltag(0, GEGNER.studio.land));
    expect(rest('bauern', 0, 1, 1)).toBe(0);
    expect(rest('arbeiter', 0, 2, 1)).toBeLessThan(rest('arbeiter', 0, 1, 1));
    expect(amWahltag(1, GEGNER.studio.dick, GEGNER.studio.land)).toBeLessThan(0);
    expect([rest('bauern', 1, 2, 1), rest('arbeiter', 1, 2, 1) < rest('arbeiter', 1, 1, 1)]).toEqual([0, true]);
  });

  it('geprüft wird einmal, einen Monat später, im ganzen Land und mit Ansage', () => {
    const p = sendung([WORT, HALB], 'wirtschaft', (_, p) => { p.staaten[0].politik.gesetze.presse = 1; }), [s] = p.staaten;
    studio(p, 2, 2, 1);
    expect(nachhall(s, GEGNERRAHMEN.geprueft, 'unternehmer')).toBe(0);
    nurGegner(p, SENDUNG + 1);
    expect(s.gegner!.duell!.geprueft).toBe(true);
    for (const b of s.bezirke) expect(b.nachhall.find(x => x.text === GEGNERRAHMEN.geprueft)).toEqual({ text: GEGNERRAHMEN.geprueft, wert: { unternehmer: -8 } });
    expect(p.meldungen.at(-1)).toMatchObject({ text: 'Die Presse hat nachgerechnet, was du im Radio gesagt hast. Unternehmer −8.', art: 'warnung' });
    expect(klangZurMeldung(p.meldungen.at(-1)!)).toBe('eilmeldung');
    const stand = kopie(s.bezirke);
    nurGegner(p, SENDUNG + 1);
    expect(s.bezirke.map(b => b.nachhall.filter(x => x.text === GEGNERRAHMEN.geprueft))).toEqual(stand.map(b => b.nachhall.filter(x => x.text === GEGNERRAHMEN.geprueft)));
    expect(p.meldungen.filter(m => m.text.includes('nachgerechnet'))).toHaveLength(1);
    expect(duellprobe(s.gegner!, false)).toBe('Gesucht hat noch keine Wohnung');
    expect(duellprobe(studio(sendung([WORT]), 1, 1, 1).staaten[0].gegner!, false)).toBeNull();
  });

  it('nach einem Sieg gratuliert niemand, der belogen wurde: Die Partei stimmt eine Weile gegen dich', () => {
    const abend = (antworten: number[], groll?: number) => { const p = studio(sendung([WORT], 'hofbund'), ...antworten), [s] = p.staaten; if (groll) s.politik.groll.hofbund = groll; setzeStimmung(p, 80); zumMonat(p, WAHL.erste); politikMonat(p, s, 1, urnen(p, s)); return { s, g: wahlabend(p)!.gegner! }; };
    const fair = abend([0, 1, 0], WAHL.erste + 3), falsch = abend([2, 1, 0]), lang = abend([2, 2, 2], WAHL.erste + 20);
    expect([fair.s.politik.groll.hofbund, fair.s.gegner!.versoehnt]).toEqual([undefined, true]);
    expect([falsch.s.politik.groll.hofbund, falsch.s.gegner!.versoehnt]).toEqual([WAHL.erste + GEGNER.groll, undefined]);
    expect(lang.s.politik.groll.hofbund, 'ein längerer Groll bleibt').toBe(WAHL.erste + 20);
    expect(falsch.g.sagt).not.toBe(fair.g.sagt);
    expect(falsch.g.saetze).toContain('Weil du im Radio geflunkert hast, grollt dir der Hofbund sechs Monate im Parlament.');
    expect([fair, falsch].map(x => x.g.saetze.find(t => t.includes('Radioduell')))).toEqual(['Das Radioduell endete 1 zu 1, ohne Sieger.', 'Das Radioduell hast du 2 zu 0 gewonnen, seine letzte Rede fiel aus.']);
    for (const g of [fair.g, falsch.g]) expect(JSON.stringify(g)).not.toMatch(/undefined|NaN|[–—]|\{\w+\}/);
  });
});

describe('Am Wahlabend', () => {
  const abend = (nuechtern: boolean, vorwuerfe: Vorwurf[], ...antworten: number[]) => { const p = sendung(vorwuerfe), [s] = p.staaten; for (const [i, a] of antworten.entries()) expect(duell(p, i, a)).toEqual(FERTIG); for (const m of [SENDUNG + 1, WAHL.erste]) { zumMonat(p, m); politikMonat(p, s, 1, urnen(p, s)); } return wahlabend(p, nuechtern)!; };
  const punkte = (n: number): number => Math.round(n * 10), summe = (liste: readonly { zahl: number }[]): number => liste.reduce((n, x) => n + punkte(x.zahl), 0);

  it('steht immer eine Zeile da, wie das Duell ausging und was davon übrig war, und sie geht auf', () => {
    for (const [stand, posten, ...antworten] of [['2 zu 0', ['Das Land hat zugehört', 'Deine Antworten'], 1, 0, 1, 0], ['3 zu 0', ['Deine Antworten', 'Die Presse rechnet nach', 'Das Land hat zugehört'], 1, 2, 2, 2], ['0 zu 0', [], 1], ['1 zu 0', [], 1, 0], ['1 zu 0', ['Deine Antworten', 'Die Presse rechnet nach'], 1, 2]] as [string, string[], ...number[]][]) for (const nuechtern of [true, false]) {
      const { zeilen, anteil, gegner: g } = abend(nuechtern, [HALB, WORT], ...antworten), [zeile, ...mehr] = zeilen.filter(z => /Radioduell|zugehört|rechnet nach/.test(z.text));
      expect([zeile.text, mehr]).toEqual([`Radioduell: ${stand}`, []]);
      expect(zeile.posten!.map(x => x.text).sort()).toEqual([...posten].sort());
      if (posten.length) expect(summe(zeile.posten!)).toBe(punkte(zeile.zahl));
      expect(zeile.anzeige).toMatch(stand === '0 zu 0' ? /^±0$/ : /^[+−]\d/);
      expect(summe(zeilen), 'mit dieser Zeile stimmt die Rechnung immer noch').toBe(punkte(zehntelProzent(anteil)));
      expect(g!.saetze.filter(t => t.includes('Radioduell'))).toHaveLength(1);
    }
    const verloren = abend(true, [WORT], 1, 0, 0, 1).zeilen.find(z => z.text === 'Radioduell: 0 zu 2')!;
    expect([verloren.zahl < 0, verloren.posten!.find(x => x.text === 'Das Land hat zugehört')!.zahl < 0]).toEqual([true, true]);
  });

  it('auch im Text ist das Radioduell ein Posten: Beifall und Nachprüfung stehen nie einzeln da', () => {
    const p = sendung([WORT, HALB]), [s] = p.staaten;
    studio(p, 2, 2, 2);
    setzeStimmung(p, 40);
    for (const m of [SENDUNG + 1, WAHL.erste]) { zumMonat(p, m); politikMonat(p, s, 1, urnen(p, s)); }
    const w = wahlabend(p)!, schlimm = w.zeilen.filter(z => z.art === 'grund' && z.zahl < 0).map(z => z.text.split(': ')[0]);
    expect(p.ende!.gruende.map(([t]) => t)).toEqual(schlimm.slice(0, 3));
    expect(p.ende!.text).toContain('„Radioduell“');
    expect(p.ende!.text).not.toMatch(/rechnet nach|zugehört/);
  });

  it('wer nicht im Studio war, liest das in einem Satz', () => {
    for (const antworten of [[], [0]]) {
      const { zeilen, gegner: g } = abend(true, [WORT], ...antworten);
      expect(zeilen.some(z => z.text.startsWith('Radioduell'))).toBe(false);
      expect(g!.saetze).toContain('Beim Radioduell warst du nicht im Studio. Es hat nichts verschoben.');
    }
  });
});

describe('In der Zeitung', () => {
  /** Politik von Monat zu Monat. Gibt zurück, was dabei über die Gegenseite gedruckt wurde. */
  const ausgaben = (p: Partie) => p.staaten[0].politik.zeitung.filter(a => /^(gegner|duell)/.test(a.art)), arten = (p: Partie, m: number): string[] => ausgaben(p).filter(a => a.monat === m).map(a => a.art);
  const danach = (p: Partie, m = SENDUNG + 1): Partie => { zumMonat(p, m); politikMonat(p, p.staaten[0], 1); return p; };

  it('nach der dritten Antwort steht einmal da, wie es ausging, und das bleibt in der Chronik', () => {
    for (const [antworten, art, titel] of [[[0, 1, 0], 'duellGut', 'Radioduell: Die Regierung gewinnt'], [[1, 1, 1], 'duellOffen', 'Radioduell ohne Sieger'], [[0, 0, 0], 'duellSchlecht', 'Radioduell: Schürkamp gewinnt']] as const) {
      const p = studio(sendung(art === 'duellSchlecht' ? [WORT] : [HALB, WORT]), ...antworten.slice(0, 2));
      expect(ausgaben(p), 'die Sendung läuft noch').toEqual([]);
      const q = kopie(p);
      for (const x of [p, q]) expect(duell(x, 3, antworten[2])).toEqual(FERTIG);
      expect(q, 'nach dem Laden dieselbe Ausgabe').toEqual(p);
      expect(ausgaben(p)).toEqual([expect.objectContaining({ art, anlass: titel, monat: SENDUNG, bezirk: -1, schlecht: art === 'duellSchlecht' })]);
      expect(p.chronik.at(-1)).toMatchObject({ anlass: art, art: 'wende', wichtig: true, ton: 'keiner', text: titel });
      expect(duell(p, 4, 0).ok).toBe(false);
      expect(ausgaben(p)).toHaveLength(1);
    }
  });

  it('am Wahlabend bekommt das Duell nicht die Schuld am gebrochenen Wahlversprechen einen Monat später', () => {
    const p = danach(studio(sendung([WORT]), 0, 0, 1)), [s] = p.staaten, q = s.politik;
    drucke(p, s, 'gebrochen', -1, { titel: 'Volle Regale' }, 'gueter');
    zumMonat(p, WAHL.erste);
    q.verlauf = [...Array.from({ length: 28 }, () => 61), 49, 45];
    q.zustimmung = 45;
    waehle(p, s);
    expect(wahlabend(p)!.wendepunkte.map(x => x.text)).toEqual(['Versprechen gebrochen']);
  });

  it('wer vertreten ließ, nicht antwortet oder nicht fertig wird, steht nicht darin', () => {
    const geschickt = sendung([HALB, WORT]), halb = studio(sendung([HALB, WORT]), 1, 0);
    expect(duell(geschickt, 0, 0)).toEqual(FERTIG);
    for (const p of [geschickt, sendung([HALB, WORT]), halb]) { danach(p); expect(ausgaben(p).map(a => a.art)).toEqual(['gegnerRede']); }
  });

  it('einen Monat vor der Wahl genau eine: erst die Nachprüfung, dann die Absage, sonst die Rede', () => {
    const art = (...antworten: number[]) => { const p = danach(studio(sendung([HALB, WORT]), ...antworten)); return arten(p, SENDUNG + 1); };
    expect(art(2, 2, 1), 'geflunkert und gewonnen').toEqual(['duellGeprueft']);
    expect(art(1, 2, 1), 'geflunkert und offen').toEqual(['duellGeprueft']);
    expect(art(0, 1, 0), 'ehrlich gewonnen').toEqual(['duellAbsage']);
    expect(art(0, 1, 1), 'offen').toEqual(['gegnerRede']);
    expect(arten(danach(studio(sendung([WORT]), 0, 0, 1)), SENDUNG + 1), 'verloren').toEqual(['gegnerRede']);
    // Auch wer mittendrin aufhört, hat gesagt, was er gesagt hat.
    expect(art(2)).toEqual(['duellGeprueft']);
    expect(art(0, 2)).toEqual(['duellGeprueft']);
    const p = danach(studio(sendung([HALB, WORT], 'wirtschaft'), 2, 2, 1)), a = ausgaben(p).at(-1)!, q = danach(studio(sendung([HALB, WORT], 'wirtschaft'), 0, 1, 0)), b = ausgaben(q).at(-1)!;
    expect(a).toMatchObject({ anlass: `Die Presse rechnet nach: ${duellprobe(p.staaten[0].gegner!, false)}`, schlecht: true, bezirk: -1 });
    expect(b).toMatchObject({ anlass: 'Dr. Stüven sagt die letzte Rede ab', bezirk: 2 });
    expect([p, q].map(x => x.chronik.findLast(c => c.monat === SENDUNG + 1 && c.anlass?.startsWith('duell'))?.ton)).toEqual(['schlecht', 'keiner']);
  });

  it('von Anfang bis Ende höchstens eine im Monat und sieben im Ganzen, und keine Zeile zweimal', () => {
    for (const antworten of [[0, 0, 0], [1, 1, 1], [2, 2, 2]]) for (const partei of PARTEIEN) {
      const p = land(), [s] = p.staaten;
      for (let m = 14; m < WAHL.erste; m++) {
        danach(p, m);
        if (m === 18) s.gegner!.partei = partei;
        if (m === SENDUNG) for (const [i, a] of [1, ...antworten].entries()) expect(duell(p, i, a)).toEqual(FERTIG);
      }
      const alle = ausgaben(p), zeilen = alle.flatMap(a => [a.anlass, ...a.texte.map(t => t.text)]);
      expect(alle).toHaveLength(7);
      expect(new Set(alle.map(a => a.monat)).size).toBe(7);
      expect(new Set(zeilen).size, zeilen.join(' | ')).toBe(zeilen.length);
    }
  });

  it('in der Not nüchtern, und unter Aufsicht ohne die Blätter, die etwas dagegen hätten', () => {
    for (const not of [0, 0.5]) for (const presse of [0, 1]) for (const [liste, ...antworten] of [[[HALB, WORT], 0, 1, 0], [[WORT], 1, 1, 1], [[WORT], 0, 0, 1], [[WORT], 2, 2, 1]] as const) {
      const p = sendung([...liste], 'hofbund', (_, p) => { p.staaten[0].hunger = not; p.staaten[0].politik.gesetze.presse = presse; });
      danach(studio(p, ...antworten));
      for (const a of ausgaben(p).filter(x => x.art.startsWith('duell'))) {
        expect(a.texte.map(t => t.blatt).sort(), a.art).toEqual(!presse ? ['boerse', 'feld', 'rundfunk', 'schicht'] : a.schlecht ? ['flugblatt', 'rundfunk'] : ['boerse', 'flugblatt', 'rundfunk']);
        const nuechtern = Object.values(ANLAESSE[a.art as Anlass].texte).flat().map(t => fuelle(t, { kurz: 'Weidacher', ...bezirksworte(p.staaten[0].bezirke[a.bezirk]?.name) }));
        for (const { text } of a.texte) if (not) expect(nuechtern).toContain(text);
        if (!not) expect(a.texte.some(t => !nuechtern.includes(t.text))).toBe(true);
        for (const text of [a.anlass, ...a.texte.map(t => t.text)]) expect(text).not.toMatch(/undefined|NaN|[–—{}]| {2}/);
      }
    }
  });

  it('im Büro steht der Monat der Sendung im Kalender, bis der letzte Satz gesagt ist', () => {
    const p = sendung([HALB, WORT]), radio = () => gegner(p, true)!.radio;
    zumMonat(p, SENDUNG - 2);
    expect(radio()).toBeNull();
    zumMonat(p, SENDUNG - 1);
    expect(radio()).toBe('Mai');
    zumMonat(p, SENDUNG);
    studio(p, 0, 0);
    expect(radio()).toBe('Mai');
    expect(duell(p, 3, 0)).toEqual(FERTIG);
    expect(radio()).toBeNull();
    zumMonat(p, SENDUNG + 1);
    delete p.staaten[0].gegner!.duell;
    expect(radio()).toBeNull();
  });
});

describe('Ankündigung und Einladung', () => {
  it('drei Monate vorher eine Meldung und ein Termin, zwei Monate vorher eine Akte, danach nichts mehr', () => {
    const p = sendung([WORT, KURIOS]), termin = () => zeitleiste(p).filter(t => t.titel.startsWith('Radioduell')), akte = () => entscheidungen(p).filter(e => e.art === 'duell');
    zumMonat(p, SENDUNG - 2);
    expect([termin(), akte()]).toEqual([[], []]);
    nurGegner(p, SENDUNG - 1);
    expect(p.meldungen.at(-1)).toMatchObject({ text: 'Nächsten Monat lädt der Landesrundfunk zum Radioduell. Gegen dich: Jupp Schürkamp.', art: 'info' });
    expect(termin()).toEqual([expect.objectContaining({ art: 'ankuendigung', in: 1, titel: 'Radioduell gegen Schürkamp', text: GEGNERRAHMEN.terminDuellText })]);
    expect(akte()).toEqual([]);
    zumMonat(p, SENDUNG);
    expect(akte()).toEqual([expect.objectContaining({ in: 1, titel: 'Radioduell', bezirk: -1, wahlen: [expect.objectContaining({ name: `${BERATERIN.name} schicken`, grund: null }), expect.objectContaining({ name: 'Ins Studio gehen', grund: null })] })]);
    expect(termin()).toHaveLength(1);
    const [weg, hin] = akte()[0].wahlen, geschickt = kopie(p);
    expect(fuehreAus(geschickt, 0, weg.aktion)).toEqual(FERTIG);
    expect(entscheidungen(geschickt).filter(e => e.art === 'duell')).toEqual([]);
    expect(zeitleiste(geschickt).some(t => t.titel.startsWith('Radioduell'))).toBe(false);
    expect(fuehreAus(p, 0, hin.aktion)).toEqual(FERTIG);
    expect(akte()).toEqual([]);
    expect(termin(), 'du sitzt noch drin').toHaveLength(1);
    for (const n of [1, 2, 3]) expect(duell(p, n, 1)).toEqual(FERTIG);
    expect(termin()).toEqual([]);
    zumMonat(p, SENDUNG + 1);
    expect([termin(), akte()]).toEqual([[], []]);
  });

  it('die Einladung sagt vorher, was auf dem Spiel steht, und unten im Studio steht derselbe Satz', () => {
    const text = (partei: Oppositionspartei, mehr?: (g: Gegenlauf, p: Partie) => void) => { const p = sendung([WORT], partei, mehr), { text, wahlen } = entscheidungen(p).find(e => e.art === 'duell')!; expect(text).toContain(ansicht(studio(p)).regel); return [text, wahlen[1].folgen.map(f => f.text).join()]; };
    expect(text('arbeiterpartei')).toEqual(['Der Landesrundfunk lädt dich und Jupp Schürkamp ins Studio. Drei Fragen, die Uhr steht so lange still. Zwei Runden für dich: überall +2, und seine letzte Rede im Rheinland fällt aus. Zwei für ihn: überall −2.', 'gewonnen +2 bei allen,verloren −2 bei allen']);
    expect(text('wirtschaft', (_, p) => { p.staaten[0].politik.gesetze.presse = 1; }), 'unter Aufsicht kommt Ärger gedämpft an').toEqual([expect.stringMatching(/ihre letzte Rede im Rheinland fällt aus\. Zwei für sie: überall −1\.$/), 'gewonnen +2 bei allen,verloren −1 bei allen']);
    expect(text('hofbund', g => { g.reise[1].leer = true; })[0], 'du warst schon dort').toMatch(/Zwei Runden für dich: überall \+2\. Zwei für ihn: überall −2\. Seine letzte Rede im Rheinland zieht ohnehin nicht mehr, denn du warst dort\.$/);
  });

  it('ab der Ankündigung steht im Büro, wozu du im Radio einen Beleg hast, und im Studio stimmt es', () => {
    const p = sendung([{ art: 'wohnungsnot', war: 18, damals: 40 }, WORT, WEG], 'arbeiterpartei', (_, p) => { p.staaten[0].bezirke[0].suchende = 21; }), radio = () => gegner(p, true)!.vorwuerfe.map(v => v.radio);
    zumMonat(p, SENDUNG - 2);
    expect(radio()).toEqual([null, null, null]);
    for (const m of [SENDUNG - 1, SENDUNG]) { zumMonat(p, m); expect(radio()).toEqual(['Fürs Radio reicht es als Beleg, wenn nur noch 20 übrig sind.', 'Fürs Radio fehlt dir dazu ein Beleg.', null]); }
    p.staaten[0].bezirke[0].suchende = 20;
    expect(radio()[0]).toBe('Fürs Radio hast du dazu einen Beleg.');
    studio(p);
    expect(p.staaten[0].gegner!.duell!.belege[0]).toBe(true);
    expect(radio()).toEqual([null, null, null]);
    expect(gegner(sendung([KURIOS]), true)!.vorwuerfe[0].radio).toBeNull();
  });

  it('die Beraterin nennt nur, wer gerade am unzufriedensten ist, und rät nie zu etwas', () => {
    for (const wer of GRUPPENLISTE) {
      const p = sendung([WORT]);
      setzeStimmung(p, { arbeiter: 60, bauern: 60, unternehmer: 60, [wer]: 41 });
      const [akte] = entscheidungen(p).filter(e => e.art === 'duell');
      expect(akte.ursache).toBe(`${BERATERIN.name} hat nachgesehen: Am unzufriedensten sind gerade die ${GRUPPEN[wer].name}. 41 von 100 sind für dich.`);
      expect(JSON.stringify(akte)).not.toMatch(/flunker|lüg|dick auftragen|undefined|NaN|[–—]|\{\w+\}/i);
    }
  });
});

describe('Was im Studio zu lesen ist', () => {
  const VORRAT: Record<Vorwurfsart, Pick<Vorwurf, 'was' | 'damals'>> = {
    wort: { was: 'brot', damals: 1 }, hunger: { damals: 1 }, kaelte: { damals: 1 }, streik: { damals: 1 }, steuer: { was: 'gewinn', damals: 45 }, zensur: { damals: 1 }, schnaps: { was: 'mond', damals: 60 }, zeuge: { was: 'reporterin', damals: 1 },
    wohnungsnot: { damals: 128 }, arbeitslos: { damals: 40 }, truemmer: { damals: 47 }, hoefe: { damals: 5 }, werkstoff: { damals: 4 }, kurios: { damals: 1 }, baustelle: { damals: 7 }, krieg: { damals: 12400 }, zoll: { damals: 6 },
  };
  /** Eine Frage, wie sie im Spiel auch gestellt würde, mit und ohne Beleg */
  function frage(partei: Oppositionspartei, art: Duellfrage, belegt: boolean, versprechen: Gegenlauf['versprechen'] = { gesetz: 'arbeitszeit', stufe: 2 }): Partie {
    const p = sendung(art in VORRAT ? [{ art: art as Vorwurfsart, war: 16, ...VORRAT[art as Vorwurfsart], ...(belegt && art !== 'kurios' && { weg: 25 }) }] : [], partei), [s] = p.staaten, wahl = (a: (typeof EREIGNISLISTE)[number]) => ereigniswerte(a).wahlen.findIndex(w => w.gunst === -1);
    const vorfall = EREIGNISLISTE.find(a => ereigniswerte(a).figur === 'reporterin' && wahl(a) >= 0)!;
    s.gedaechtnis.reporterin = [{ art: vorfall, wahl: wahl(vorfall), monat: 16 }];
    s.gegner!.versprechen = versprechen;
    if (art === 'uebernommen') { s.politik.gesetze[versprechen!.gesetz] = versprechen!.stufe; s.politik.wechsel[versprechen!.gesetz] = { seit: 24, alt: 1, neu: versprechen!.stufe } as never; }
    s.gegner!.duell = { fragen: [art, 'stolz', 'zukunft'], belege: [belegt, false, true], antworten: [] };
    return p;
  }
  const FRAGEN = [...Object.keys(DUELLTEXTE), 'zukunft'] as Duellfrage[], heil = (t: string, was: string): void => { expect(t, was).not.toMatch(/undefined|NaN|[–—{}]| {2}/); expect(t, was).toMatch(/^[„\dA-ZÄÖÜ]/); expect(t, was).toMatch(/[.!?“…]$/); };

  it('jede Frage hat bei jeder Figur ganze Sätze, witzig wie nüchtern, belegt wie unbelegt, und nichts ist zu lang', () => {
    for (const partei of PARTEIEN) for (const art of FRAGEN) for (const belegt of [true, false]) for (const nuechtern of [true, false]) {
      const p = frage(partei, art, belegt), a = ansicht(p, nuechtern), was = `${partei} ${art} ${belegt} ${nuechtern}`;
      expect(a.frage!.art).toBe(art);
      expect(a.antworten.map(x => x.art)).toEqual([belegt ? 'beleg' : 'ausweichen', 'zu', ...(OHNE_FLUNKERN.includes(art) ? [] : ['dick'])]);
      expect(a.antworten.map(x => x.aktion)).toEqual(a.antworten.map((_, antwort): Aktion => ({ art: 'duell', runde: 1, antwort })));
      for (const t of [a.begruessung, a.frage!.text, a.frage!.nachsatz ?? 'Ja.', a.frage!.danach ?? 'Ja.', a.regel, ...a.antworten.map(x => x.satz)]) heil(t, was);
      for (const x of a.antworten) { expect(x.satz.split(' ').length, x.satz).toBeLessThanOrEqual(14); expect(x.satz.length, x.satz).toBeLessThanOrEqual(86); for (const f of [...x.folgen, ...x.spaeter]) expect(f.text, was).not.toMatch(/undefined|NaN|[–—{}]| {2}/); }
      expect(a.quelle).toBe('Zahlen aus deinem Land, Stand Mai 1952');
      expect(a.antworten[0].runde.text).toBe(belegt ? 'Runde für dich' : `Runde an ${gegnerfigur(partei).kurz}`);
      expect(new Set(a.antworten.map(x => x.satz)).size).toBe(a.antworten.length);
      // In der Not sind auch bei eingeschalteter Satire alle Texte nüchtern.
      p.staaten[0].hunger = 0.5;
      expect(ansicht(p, false)).toEqual(ansicht(p, true));
    }
  });

  it('Zahlen stimmen auch bei einem und bei keinem, und was heute nicht mehr stimmt, sagt niemand', () => {
    const satz = (n: number) => { const p = sendung([{ art: 'wohnungsnot', war: 18, damals: 40 }], 'arbeiterpartei', (_, p) => p.staaten[0].bezirke.forEach((b, i) => { b.suchende = i ? 0 : n; })); return ansicht(studio(p)).antworten[0].satz; };
    expect([7, 1, 0].map(satz)).toEqual(['Im Juli 1951 suchten 40 Menschen eine Wohnung, heute noch 7.', 'Im Juli 1951 suchten 40 Menschen eine Wohnung, heute nur noch einer.', 'Im Juli 1951 suchten 40 Menschen eine Wohnung, heute keiner mehr.']);
    const kasse = (geld: number) => { const p = frage('hofbund', 'schnaps', true); p.staaten[0].geld = geld; return ansicht(p).antworten[0].satz; };
    expect(kasse(GEGNER.schnapsKasse + 0.7)).toBe(`Das ist bezahlt. In der Kasse liegen heute ${GEGNER.schnapsKasse} Geld.`);
    expect(kasse(3)).not.toContain('Kasse');
  });

  it('zu jedem Versprechen passt eine Antwort: eigene, eine mit Kosten oder eine mit Stimmen', () => {
    const beleg = (gesetz: string, stufe: number) => ansicht(frage('wirtschaft', 'zukunft', true, { gesetz, stufe } as never)).antworten[0].satz;
    expect(beleg('schule', 1)).toMatch(/^Das kostet \d+ Geld im Monat\. Davon war heute keine Rede\.$/);
    expect(beleg('mitbestimmung', 1)).toMatch(/^Im Parlament zähle ich heute \d+ von 100 Stimmen dafür\. Nötig sind \d+\.$/);
    expect(beleg('arbeitszeit', 0)).toBe(ZUKUNFTTEXTE['arbeitszeit/0'].beleg);
  });

  it('kein Satz kommt zweimal vor, zu jedem Witz gibt es eine nüchterne Fassung, und die Schlagzeile hat Platz', () => {
    const texte = [...Object.values(DUELLTEXTE), ...Object.values(ZUKUNFTTEXTE).filter(x => x !== ZUKUNFTTEXTE.sonst)] as Duelltext[], alle = texte.flatMap(({ nuechtern, ...x }) => [...Object.values(x), ...Object.values(nuechtern ?? {})] as string[]);
    expect(new Set(alle).size, alle.filter((x, i) => alle.indexOf(x) !== i).join()).toBe(alle.length);
    for (const [art, x] of [...Object.entries(DUELLTEXTE), ...Object.entries(ZUKUNFTTEXTE)] as [string, Duelltext][]) {
      expect(!!x.dick, art).toBe(!OHNE_FLUNKERN.includes(art));
      expect(!!x.probe).toBe(!!x.dick);
      if (x.dick) expect([!!x.nuechtern?.dick, art === 'zeuge' || !!x.nuechtern?.probe], art).toEqual([true, true]);
      for (const probe of [x.probe, x.nuechtern?.probe]) if (probe) { expect(probe.length, probe).toBeLessThanOrEqual(46); expect(probe).not.toMatch(/[.!?]$/); }
    }
    for (const rahmen of [DUELLRAHMEN.saal, DUELLRAHMEN.saalNuechtern]) for (const x of Object.values(rahmen)) expect(x).toHaveLength(GEGNER.studio.runden);
    expect(new Set(Object.values(DUELLRAHMEN.saalNuechtern).flat()).size).toBe(4 * GEGNER.studio.runden);
    for (const x of [DUELLRAHMEN.ausweichen, DUELLRAHMEN.ausweichenNuechtern]) expect(x).toHaveLength(GEGNER.studio.runden);
    const flach = (x: object): string[] => Object.values(x).flatMap(y => typeof y === 'string' ? [y] : flach(y));
    for (const t of flach({ DUELLTEXTE, ZUKUNFTTEXTE, DUELLRAHMEN })) { expect(t).not.toMatch(/[–—]| {2}/); expect(t).not.toMatch(/(?<=[a-zäöüß,] )(Sie|Ihnen|Ihr(e[nmrs]?)?)\b/); }
  });

  it('der Knopf zeigt nie etwas, das der Befehl ablehnt, und am Ende steht, wie es ausging', () => {
    for (const partei of PARTEIEN) for (let x = 0; x < 27; x++) {
      const p = studio(sendung([WORT, HALB], partei)), worte: string[] = [];
      for (let n = 0; n < 3; n++) {
        const a = ansicht(p), k = a.antworten[Math.floor(x / 3 ** n) % 3];
        expect(a).toMatchObject({ laeuft: true, runde: n + 1, runden: 3, ausgang: null, schluss: null });
        worte.push(k.runde.wer);
        expect(fuehreAus(p, 0, k.aktion)).toEqual(FERTIG);
        expect(ansicht(p).letzte!.wer).toBe(k.runde.wer);
      }
      const a = ansicht(p), ausgang = duellstand(p.staaten[0].gegner!.duell!).ausgang;
      expect(a).toMatchObject({ laeuft: false, verlauf: worte, ausgang, frage: null, antworten: [] });
      heil(a.schluss!, partei);
      expect(a.schluss!.startsWith(a.stand)).toBe(true);
      expect(a.bilanz.some(f => f.text === 'Die letzte Rede im Juni fällt aus')).toBe(ausgang === 'gut');
      expect(a.beifall).toBeGreaterThanOrEqual(0); expect(a.beifall).toBeLessThanOrEqual(100);
      for (const f of a.bilanz) expect(f.text).not.toMatch(/undefined|NaN|[–—{}]| {2}/);
    }
  });

  it('unten steht immer, was noch zu holen ist, und das stimmt', () => {
    const nach = (...antworten: number[]) => ansicht(studio(sendung([WORT]), ...antworten)).regel, einsatz = 'Zwei Runden für dich: überall +2, und seine letzte Rede im Rheinland fällt aus. Zwei für ihn: überall −2.', { regel } = DUELLRAHMEN;
    expect([nach(), nach(1), nach(0), nach(0, 2)], 'beides ist noch möglich').toEqual([einsatz, einsatz, einsatz, einsatz]);
    expect([nach(1, 0), nach(1, 1), nach(2, 2), nach(0, 0)]).toEqual(['Gewinnen kannst du nicht mehr. Zwei Runden für ihn: überall −2.', regel.niemand, regel.gut, 'Zwei Runden für ihn: Das Duell ist verloren.']);
    for (let x = 0; x < 27; x++) { const p = studio(sendung([WORT, HALB]), ...[0, 1, 2].map(i => Math.floor(x / 3 ** i) % 3)); expect(ansicht(p).regel).toBe({ gut: regel.gut, offen: regel.niemand, schlecht: '' }[duellstand(p.staaten[0].gegner!.duell!).ausgang]); }
  });

  it('wer mit Flunkern gewinnt, geht nicht mit demselben Satz nach Hause wie ein ehrlicher Sieger', () => {
    const satz = (nuechtern: boolean, ...antworten: number[]) => ansicht(studio(sendung([HALB, WORT]), ...antworten), nuechtern).schluss;
    expect([satz(false, 2, 2, 2), satz(false, 0, 2, 1), satz(false, 0, 1, 0)]).toEqual(['3 zu 0. Schürkamp sagt die letzte Rede ab. In den Redaktionen brennt heute lange Licht.', '2 zu 0. Schürkamp sagt die letzte Rede ab. In den Redaktionen brennt heute lange Licht.', '2 zu 0. Schürkamp gratuliert und nennt es ein Unentschieden. Die letzte Rede fällt aus, wegen Heiserkeit.']);
    expect(satz(true, 2, 2, 2)).toBe('3 zu 0. Du gewinnst das Duell. Die Presse prüft, was du gesagt hast.');
  });

  it('das Ergebnis zeigt die Stimmung im Land vorher und nachher, und sie ist genau das, was in der Umfrage steht', () => {
    for (const partei of PARTEIEN) for (const presse of [0, 1]) for (const antworten of [[0, 0, 0], [0, 0, 1], [2, 2, 2]]) {
      const p = sendung([HALB, KURIOS], partei, (_, p) => { p.staaten[0].politik.gesetze.presse = presse; }), [s] = p.staaten, vorher = s.politik.zustimmung;
      expect(ansicht(studio(p, ...antworten.slice(0, 2))).land, 'solange gefragt wird, nicht').toBeNull();
      expect(duell(p, 3, antworten[2])).toEqual(FERTIG);
      const [davor, danach] = [vorher, s.politik.zustimmung].map(zehntelProzent), prozent = (n: number) => `${n.toFixed(1).replace('.', ',')} %`;
      expect(ansicht(p).land, `${partei} ${antworten}`).toEqual({ vorher: prozent(davor), jetzt: prozent(danach), gut: danach > davor });
    }
  });

  it('wer geflunkert hat, liest im Ergebnis, was am Wahltag davon bleibt, und so kommt es', () => {
    for (const antworten of [[2, 1, 1], [2, 2, 1], [2, 2, 2], [2, 0, 0]]) {
      const p = studio(sendung([HALB, KURIOS]), ...antworten), [s] = p.staaten, zeile = ansicht(p).bilanz.find(f => f.text.startsWith('Der Beifall verklingt'))!;
      zumMonat(p, SENDUNG + 1);
      politikMonat(p, s, 1);
      const da = nachhall(s, GEGNERRAHMEN.duell, 'arbeiter') + nachhall(s, GEGNERRAHMEN.zugehoert, 'arbeiter') + nachhall(s, GEGNERRAHMEN.geprueft, 'arbeiter');
      expect(zeile, antworten.join()).toEqual({ text: `Der Beifall verklingt, am Wahltag bleiben etwa: Arbeiter ${da < 0 ? '−' : '+'}${String(Math.round(Math.abs(da) * 10) / 10).replace('.', ',')}`, gut: da > 0 });
    }
    expect(ansicht(studio(sendung([WEG]), 0, 0, 1)).bilanz.some(f => f.text.includes('Wahltag'))).toBe(false);
  });

  it('die Figur nennt die Zahl von heute, und nur was erledigt ist, liest sie vom alten Zettel ab und merkt es selbst', () => {
    const frage = (suchende: number, weg?: number, partei: Oppositionspartei = 'arbeiterpartei') => studio(sendung([{ ...HALB, ...(weg && { weg }) }], partei, (_, p) => { p.staaten[0].bezirke[0].suchende = suchende; })), text = (p: Partie, nuechtern = true) => ansicht(p, nuechtern).frage!.text, p = frage(31);
    const damals = '40 Menschen suchen eine Wohnung. Das dauert zu lange.', gemerkt = `${damals} Ich sehe gerade: Das ist inzwischen anders.`;
    expect([31, 20, 14].map(n => text(frage(n)))).toEqual([31, 20, 14].map(n => `${n} Menschen suchen eine Wohnung. Das dauert zu lange.`));
    expect(gegner(p, true)!.vorwuerfe[0], 'im Büro bleibt der Satz vom Antritt, der Stand steht daneben').toMatchObject({ text: damals, balken: { jetzt: 31, damals: 40 } });
    expect([text(frage(13)), text(frage(35, 22))], 'erledigt, auch wenn es wieder schlimmer wurde').toEqual([gemerkt, gemerkt]);
    // Zwischen zwei Fragen kann die Zeit weiterlaufen. „1 Menschen suchen“ sagt trotzdem niemand.
    p.staaten[0].bezirke[0].suchende = 1;
    expect(text(p)).toBe(gemerkt);
    expect(PARTEIEN.map(x => text(frage(35, 22, x), false).split('. ').slice(-2).join('. '))).toEqual(['Der Zettel ist vom Juli 1951. Das ist ja erledigt! Wer hat das nicht abgehakt?', 'Ich korrigiere: Stand Juli 1951, inzwischen erledigt. Herr Pahl, den neuen Zettel bitte.', 'Der Zettel ist vom Juli 1951, und erledigt ist es auch. Ich hätte die Brille nehmen sollen.']);
    expect(text(studio(sendung([{ ...NOT[0], weg: 20 }])), false), 'darüber macht niemand einen Witz').toMatch(/Ich sehe gerade: Das ist inzwischen anders\.$/);
    expect(text(studio(sendung([KURIOS])), false), 'eine Kleinigkeit braucht keinen Zettel').not.toMatch(/Zettel|erledigt/);
  });

  it('in der Not und bei Hunger und Kälte lacht niemand, sonst schon, auch wenn die Satire aus ist', () => {
    expect(ansicht(studio(sendung([WORT])), true).still).toBe(false);
    expect(ansicht(studio(sendung(NOT))).still, 'die Frage ist ernst').toBe(true);
    expect(ansicht(studio(sendung([WORT], 'hofbund', (_, p) => { p.staaten[0].hunger = 0.5; }))).still).toBe(true);
    expect(ansicht(studio(sendung(NOT), 1, 1, 1)).still, 'nach der Sendung zählt nur noch die Lage').toBe(false);
  });

  it('ohne Studio gibt es keine Ansicht, nach der Wahl auch nicht', () => {
    const p = sendung([WORT]);
    expect(gegner(p, true)!.duell).toBeNull();
    expect(duell(p, 0, 0)).toEqual(FERTIG);
    expect(gegner(p, true)!.duell).toBeNull();
  });
});

describe('Speichern und Fragen', () => {
  it('mitten im Duell gespeichert und geladen ergibt dieselbe Partie', { timeout: 60_000 }, () => {
    const spiele = (laden: boolean): Partie => {
      let p = land();
      const sichere = () => { if (!laden) return; const e = ausText(alsText(p)); if (!e.ok) throw new Error(e.grund); p = e.partie; };
      const satt = () => { p.staaten[0].vorrat.nahrung = p.staaten[0].vorrat.kohle = 200; };
      while (monat(p) < SENDUNG) { satt(); schritt(p); }
      for (const [runde, antwort] of [[0, 1], [1, 2], [2, 1], [3, 0]]) { sichere(); expect(duell(p, runde, antwort), `Runde ${runde}`).toEqual(FERTIG); sichere(); expect(ansicht(p)).toEqual(ansicht(p)); }
      while (monat(p) < WAHL.erste + 1 && !p.ende) { satt(); schritt(p); if (p.takt % 97 === 0) sichere(); }
      return p;
    };
    const a = spiele(false), b = spiele(true);
    expect(alsText(b)).toBe(alsText(a));
    expect(a.staaten[0].gegner!.duell).toMatchObject({ antworten: [2, 1, 0], geprueft: true });
  });

  it('über die Schnittstelle: Einladung, drei Antworten, Ergebnis, und Zusehen ändert nichts', { timeout: 60_000 }, () => {
    const spiel = neuesSpiel(7);
    while (spiel.lage().zeit.monat < SENDUNG && !spiel.lage().ende) spiel.vergehe(0.25);
    expect(spiel.lage().ende).toBeFalsy();
    const einladung = spiel.entscheidungen().find(e => e.art === 'duell')!;
    expect(spiel.befehl(einladung.wahlen[1].aktion)).toEqual(FERTIG);
    for (let n = 1; n <= 3; n++) {
      const vorher = spiel.speichern();
      for (const nuechtern of [true, false]) { const a = spiel.gegner(nuechtern)!.duell!; expect(JSON.stringify(a)).not.toMatch(/undefined|NaN|[–—]|\{\w+\}/); expect(a.runde).toBe(n); }
      spiel.entscheidungen(); spiel.zeitleiste(); spiel.kundgebung();
      expect(spiel.speichern()).toBe(vorher);
      expect(spiel.befehl(spiel.gegner(true)!.duell!.antworten[1].aktion)).toEqual(FERTIG);
    }
    expect(spiel.gegner(true)!.duell).toMatchObject({ laeuft: false, stand: '0 zu 0', ausgang: 'offen' });
  });

  it('ein älterer Stand ohne die Stimmung davor lädt mitten im Duell, danach und nach der Wahl, nur der Vergleich fehlt', () => {
    for (const wann of [SENDUNG, SENDUNG + 1, WAHL.erste]) {
      const alt = studio(sendung([WORT, HALB]), 0, 0, 0);
      if (wann > SENDUNG) zumMonat(alt, wann);
      delete alt.staaten[0].gegner!.duell!.vorher;
      const e = ausText(alsText(alt));
      expect(e.ok, `${wann}`).toBe(true);
      if (e.ok && wann === SENDUNG) expect(ansicht(e.partie)).toMatchObject({ laeuft: false, land: null });
    }
  });

  it('ein kaputtes Duell lädt nicht', () => {
    const laedt = (aendere: (g: Gegenlauf, p: Partie) => void): boolean => { const p = studio(sendung([WORT, HALB, KURIOS]), 2, 1); aendere(p.staaten[0].gegner!, p); return ausText(alsText(p)).ok; };
    expect(laedt(() => {})).toBe(true);
    expect(laedt(g => { g.duell = { fragen: [], belege: [], antworten: [], vertreten: true }; delete g.vorwuerfe[0].zu; }), 'vertreten').toBe(true);
    expect(laedt(g => { g.duell!.vorher = '60' as never; }), 'Stimmung als Wort').toBe(false);
    expect(laedt((g, p) => { g.duell!.geprueft = true; zumMonat(p, SENDUNG + 1); })).toBe(true);
    const kaputt: Record<string, (g: Gegenlauf, p: Partie) => void> = {
      'null': g => { g.duell = null as never; }, 'ein Wort': g => { g.duell = 'ja' as never; }, 'keine Liste': g => { g.duell!.fragen = 'wort' as never; }, 'Belege fehlen': g => { delete (g.duell as Partial<Gegenlauf['duell']> & object as Record<string, unknown>).belege; }, 'Antworten fehlen': g => { g.duell!.antworten = {} as never; },
      'zwei Fragen': g => { g.duell!.fragen.pop(); g.duell!.belege.pop(); }, 'vier Fragen': g => { g.duell!.fragen.push('stolz'); g.duell!.belege.push(true); }, 'zweimal dieselbe': g => { g.duell!.fragen[2] = 'wort'; }, 'fremde Frage': g => { g.duell!.fragen[2] = 'wetter' as never; }, 'geerbte Frage': g => { g.duell!.fragen[2] = 'toString' as never; },
      'Frage ohne Vorwurf': g => { g.duell!.fragen[2] = 'streik'; }, 'Zukunft ohne Versprechen': g => { delete g.versprechen; }, 'Beleg als Zahl': g => { g.duell!.belege[1] = 1 as never; }, 'Beleg zu wenig': g => { g.duell!.belege.pop(); },
      'vier Antworten': g => { g.duell!.antworten = [2, 1, 0, 0]; }, 'fremde Antwort': g => { g.duell!.antworten[0] = 3; }, 'halbe Antwort': g => { g.duell!.antworten[0] = 0.5; }, 'Antwort als Wort': g => { g.duell!.antworten[0] = '2' as never; }, 'Lücke': g => { g.duell!.antworten[0] = null as never; },
      'geflunkert beim Hunger': g => { g.vorwuerfe[1] = { ...NOT[0] }; g.duell!.fragen[0] = 'hunger'; }, 'vertreten und doch da': g => { g.duell!.vertreten = true; }, 'halb vertreten': g => { g.duell!.vertreten = false as never; }, 'halb geprüft': g => { g.duell!.geprueft = 1 as never; }, 'geprüft ohne Flunkern': (g, p) => { g.duell!.antworten = [0, 1]; g.duell!.geprueft = true; zumMonat(p, SENDUNG + 1); }, 'geprüft, bevor die Sendung vorbei ist': g => { g.duell!.geprueft = true; },
      'einen Monat später nicht geprüft': (_, p) => { zumMonat(p, SENDUNG + 1); }, 'nach der Wahl nicht geprüft': (_, p) => { zumMonat(p, WAHL.erste); },
      'zugegeben ohne Antwort': g => { g.duell!.antworten = [2]; }, 'zugegeben ohne Duell': g => { delete g.duell; }, 'halb zugegeben': g => { g.vorwuerfe[0].zu = false as never; }, 'etwas anderes zugegeben': g => { g.vorwuerfe[2].zu = true; },
      'zu früh': (_, p) => { zumMonat(p, SENDUNG - 1); },
    };
    for (const [was, aendere] of Object.entries(kaputt)) expect(laedt(aendere), was).toBe(false);
  });
});
