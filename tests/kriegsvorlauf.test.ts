import { describe, expect, it } from 'vitest';
import { bilanz, kriegsbild, kriegsfrage, mitErstemSchuss, tisch } from '../src/feldzugsicht';
import { alsText, ausblick, ausText, darfScherzen, feldzugVon, fuehreAus, kriegsgruende, kriegszeit, datum, monat, nachwirkung, neuanfang, neuePartie, profilVon, schritt, schritteProMonat, streitkosten, type Kriegsbefehl, type Partie, type Staat } from '../src/logik';
import { kriegskasse, verbaende } from '../src/logik/streit';
import { prognose } from '../src/logik/wahlsorge';
import { brief, stein, streit, streitblatt, streitHaelt, streitrat, streittermine, streitzeile } from '../src/streitsicht';
import { WEHR } from '../src/werte/amtszeit';
import { ereigniswerte } from '../src/werte/ereignisse';
import { HEIMAT, KRIEGSGELD, STREIT, ZOLL } from '../src/werte/krieg';
import { GRUPPENLISTE, WAHL } from '../src/werte/politik';
import { satz, zitat } from '../src/werte/themen';
import { regiere, westpartie } from './amtszeithilfen';
import { readFileSync } from 'node:fs';

const JE = schritteProMonat(westpartie(1));
/** Startwert 2 gewinnt die erste Wahl in Monat 30 mit großem Abstand. */
const NACH_DEM_SIEG = alsText(regiere(westpartie(2), 'KB', 30 + 1 / JE));
const lade = (text: string): Partie => { const e = ausText(text); if (!e.ok) throw new Error(e.grund); return e.partie; };
const geladen = (p: Partie): Partie => lade(alsText(p));
const befiehl = (p: Partie, befehl: Kriegsbefehl) => fuehreAus(p, 0, { art: 'krieg', befehl });
const satt = (s: Staat): void => { s.geld = Math.max(s.geld, 500); for (const w of ['stahl', 'nahrung', 'gueter'] as const) s.vorrat[w] = Math.max(s.vorrat[w], 300); };
/** Am Tag nach dem Wahlsieg, mit dem Ja zur Armee und sonst nichts auf dem Tisch */
function mitArmee(): [Partie, Staat] {
  const p = lade(NACH_DEM_SIEG), [s] = p.staaten, { titel, wahlen } = ereigniswerte('wiederaufbau'); satt(s);
  p.chronik = p.chronik.filter(x => x.anlass !== 'gebrochen'); p.chronik.push({ nr: ++p.nummer, monat: 6, text: `${satz(titel)} Deine Antwort: ${zitat(wahlen[2].name)}.`, art: 'entscheidung', bezirk: -1, wichtig: true, ton: 'beides' });
  s.politik.gesetze.presse = 0; s.naht = s.kabinett!.akte = null; s.nachspiel = []; s.ereignisAb = 999;
  expect(fuehreAus(p, 0, { art: 'armee', form: 'pflicht' })).toEqual({ ok: true }); return [p, s];
}
const warte = (p: Partie, monate: number, jeden: (p: Partie) => void = () => {}): void => { const [s] = p.staaten; for (let i = 0; i < monate * JE && !p.ende; i++) { satt(s); jeden(p); schritt(p); } };
const bis = (p: Partie, wann: (p: Partie) => boolean, hoechstens = 40): number => { const m = monat(p); for (let i = 0; i < hoechstens * JE && !p.ende && !wann(p); i++) { satt(p.staaten[0]); schritt(p); } expect(wann(p)).toBe(true); return monat(p) - m; };
/** Am Tag, an dem Blatt 1 auf dem Tisch liegt */
function imStreit(kurs?: 'fordern' | 'reden' | 'zahlen'): [Partie, Staat] { const [p, s] = mitArmee(); bis(p, q => !!q.krieg?.vorlauf, 4); if (kurs) expect(befiehl(p, { art: 'kurs', kurs }).ok).toBe(true); return [p, s]; }
const stufe = (p: Partie) => p.krieg?.vorlauf?.stufe;
/** Bis zum Kriegsrat. Die Truppen stehen, wie sie in diesem Monat stehen. */
function imKrieg(): [Partie, Staat] { const [p, s] = imStreit('fordern'); bis(p, q => stufe(q) === 'mobil'); befiehl(p, { art: 'mobil', wahl: 'reserve' }); bis(p, q => stufe(q) === 'ultimatum'); expect(befiehl(p, { art: 'ultimatum', wahl: 'ablehnen' }).ok).toBe(true); return [p, s]; }
const antworte = (p: Partie): void => { const q = kriegsfrage(p); if (q) befiehl(p, q.wahl[q.rat ?? 0].befehl); };

describe('Der Streit', () => {
  it('beginnt zwei Monate nach dem Ja mit dem ersten Blatt. Ohne Antwort wird geredet, und beim Reden schießt nie jemand', () => {
    const [p, s] = mitArmee(), ja = monat(p); expect(bis(p, q => !!q.krieg?.vorlauf, 4)).toBe(STREIT.nach);
    expect(s.wehr!.ja).toBe(ja); expect(streitblatt(p)).toMatchObject({ id: 'zwischenland', wahl: [{ id: 'reden' }, { id: 'zahlen' }, { id: 'fordern' }] }); expect(streit(p)).toMatchObject({ stufe: 'ruhe', groll: { wert: STREIT.start, grenze: STREIT.mobil }, kurs: { id: 'reden' }, ruft: true }); expect(ausblick(p, s)?.was).toBe('einigung');
    expect([streitHaelt(p, 'wenig'), streitHaelt(p, 'normal')]).toEqual([false, true]);
    warte(p, STREIT.antwort + 0.1); expect(streitblatt(p)).toBeNull(); expect(p.krieg!.vorlauf!.kurs).toBe('reden'); expect(streitkosten(p)).toBe(STREIT.kurse.reden.geld);
    warte(p, STREIT.einigung - STREIT.antwort - 2); expect(s.wehr!.divisionen).toBe(WEHR.soll); expect(stufe(p)).toBe('spannung'); expect(feldzugVon(p)).toBeNull();
    // Selbst wenn er schon kurz davor war.
    p.krieg!.vorlauf!.groll = 99; warte(p, 1); expect(stufe(p)).toBe('spannung');
  });
  it('wer lange genug redet, einigt sich: Der Monat steht vorher da, danach kostet es nichts mehr, und die Depots behält er', () => {
    const [p, s] = imStreit('reden'), ab = monat(p), dann = ausblick(p, s)!; expect(dann).toMatchObject({ was: 'einigung', monat: ab + STREIT.einigung });
    expect(streit(p)!.kommt).toContain(datum(dann.monat)); expect(streit(p)!.kurse.find(k => k.id === 'reden')!.folge).toContain(datum(dann.monat));
    let vorher = 0; expect(bis(geladen(p), q => !!q.krieg!.ende)).toBe(STREIT.einigung); bis(p, q => { if (!q.krieg!.ende) { vorher = streitkosten(q); expect(ausblick(q, q.staaten[0])).toMatchObject({ was: 'einigung', monat: dann.monat }); } return !!q.krieg!.ende; });
    expect(vorher).toBe(STREIT.kurse.reden.geld); expect(monat(p)).toBe(dann.monat); expect(p.krieg!.ende).toMatchObject({ ohne: 'einigung', friede: null, zoll: null, gefallen: [0, 0] }); expect(p.krieg!.vorlauf).toBeUndefined(); expect(streitkosten(p)).toBe(0);
    expect(nachwirkung(p, p.krieg!.ende!)?.wert).toBe(HEIMAT.danach.einigung); expect(alsText(geladen(p))).toBe(alsText(p));
  });
  it('ein anderer Kurs fängt beim Reden wieder von vorn an', () => {
    const [p, s] = imStreit('reden'); warte(p, 5); befiehl(p, { art: 'kurs', kurs: 'zahlen' }); warte(p, 1); befiehl(p, { art: 'kurs', kurs: 'reden' });
    const ab = monat(p), dann = ausblick(p, s)!; expect(dann.was).toBe('einigung'); expect(dann.monat).toBe(ab + STREIT.einigung); expect(bis(p, q => !!q.krieg!.ende)).toBe(STREIT.einigung);
  });
  it('neben keinem seiner Blätter wird gescherzt, auch nicht neben dem ersten und neben der Bilanz', () => {
    const heiter = (x: Staat): void => { x.hunger = x.kaelte = 0; x.ereignis = x.naht = null; delete x.politik.druck.zaehler.ernst; }, [p, s] = imStreit(); heiter(s); const q = geladen(p); q.krieg!.vorlauf!.frage = undefined; expect([darfScherzen(p, s), darfScherzen(q, q.staaten[0])]).toEqual([false, true]);
    const [r, t] = imStreit('zahlen'); bis(r, x => !!x.krieg!.ende); heiter(t); r.krieg!.ende!.monat -= 9; r.krieg!.ende!.gelesen = false; expect(darfScherzen(r, t)).toBe(false); r.krieg!.ende!.gelesen = true; expect(darfScherzen(r, t)).toBe(true);
  });
  it('ohne Armee gibt es ihn nicht, und im Testlauf Europa auch nicht', () => {
    const p = lade(NACH_DEM_SIEG); warte(p, 20); expect('krieg' in p).toBe(false);
    const q = neuePartie(3, profilVon('westdeutschland')); for (let i = 0; i < 60; i++) schritt(q); expect('krieg' in q).toBe(false); expect(befiehl(q, { art: 'kurs', kurs: 'fordern' }).ok).toBe(false);
  });
  it('wer zahlt, kauft sich los: Bei Groll 0 ist er vorbei, und danach kostet es nichts mehr', () => {
    const [p] = imStreit('zahlen'); expect(streitkosten(p)).toBe(6); bis(p, q => !!q.krieg!.ende); expect(p.krieg!.ende).toMatchObject({ ohne: 'zollvertrag', zoll: null, gefallen: [0, 0] }); warte(p, 1); expect(streitkosten(p)).toBe(0); expect(kriegsgruende(p, 'Bayern')).toMatchObject([{ thema: 'nachkrieg', wert: HEIMAT.danach.zollvertrag }]);
  });
  it('der Tag, der beim Zahlen dasteht, rechnet Divisionen mit, für die gerade das Geld fehlt. Später als genannt wird es nie', () => {
    const [p, s] = imStreit('zahlen'), voll = ausblick(p, s)!; expect(voll.was).toBe('gekauft'); s.geld = 0; expect(ausblick(p, s)).toEqual(voll);
    s.wehr!.halt = true; expect(ausblick(p, s)!.monat).toBeLessThan(voll.monat); delete s.wehr!.halt;
    bis(p, q => !!q.krieg!.ende); expect(p.krieg!.ende!.monat).toBeLessThanOrEqual(voll.monat); expect(voll.monat - p.krieg!.ende!.monat).toBeLessThanOrEqual(3);
  });
  it('wer fordert, sieht ihn mobil machen. Mit drei Divisionen und Reservisten gibt er nach, ohne Reservisten stellt er trotzdem sein Ultimatum', () => {
    const [a] = imStreit('fordern'); bis(a, q => stufe(q) !== 'ruhe' && stufe(q) !== 'spannung'); expect(stufe(a)).toBe('mobil'); expect(a.krieg!.vorlauf!.seine).toBe(STREIT.seine);
    const [b, s] = imStreit('reden'); bis(b, () => s.wehr!.divisionen === 1); expect(streitrat(b)).toBeNull(); bis(b, () => s.wehr!.divisionen === 2); expect(streitrat(b)).toBeTruthy(); warte(b, 2); expect(streitrat(b)).toBeNull(); bis(b, () => s.wehr!.divisionen === WEHR.soll); expect(streitrat(b)).toBeTruthy(); befiehl(b, { art: 'kurs', kurs: 'fordern' }); bis(b, q => stufe(q) === 'mobil'); const c = geladen(b), m = monat(b);
    expect(streitblatt(b)!.wahl[0].folge).toContain('er gibt nach'); expect(ausblick(b, s)).toMatchObject({ was: 'ultimatum' }); expect(befiehl(b, { art: 'mobil', wahl: 'reserve' }).ok).toBe(true); expect(ausblick(b, s)).toEqual({ was: 'uebergabe', monat: m + 1, verbaende: 14 });
    bis(b, q => !!q.krieg!.ende); expect(b.krieg!.ende).toMatchObject({ ohne: 'uebergabe', monat: m + 1, zoll: null, gelesen: false }); expect(bilanz(b)!.neu).toBe(true); expect(kriegsbild(b)!.orte.every(o => o.wer === 'wir')).toBe(true); warte(b, 1); expect(kriegsgruende(b, 'Hessen')).toMatchObject([{ thema: 'nachkrieg', wert: HEIMAT.danach.uebergabe }]);
    warte(b, STREIT.wieder - 20); expect(b.krieg!.vorlauf).toBeUndefined();
    expect(befiehl(c, { art: 'mobil', wahl: 'beobachten' }).ok).toBe(true); bis(c, q => stufe(q) === 'ultimatum'); befiehl(c, { art: 'ultimatum', wahl: 'ablehnen' }); const f = feldzugVon(c)!; expect([0, 1].map(x => f.verbaende.filter(v => v.seite === x).length)).toEqual([12, 10]);
  });
  it('sagt den nächsten Schritt mit Monat voraus, und so kommt es', () => {
    for (const kurs of ['fordern', 'zahlen'] as const) { const [p, s] = imStreit(kurs), a = ausblick(p, s)!; bis(p, q => stufe(q) === 'mobil' || !!q.krieg!.ende); expect([monat(p), stufe(p) ?? 'gekauft']).toEqual([a.monat, a.was]); }
  });
  it('kurz vor der Wahl macht er nicht mobil, sondern wartet sie ab', () => {
    const [p, s] = imStreit('reden'); s.wehr!.halt = true; s.wehr!.divisionen = 1; p.krieg!.vorlauf!.divisionen = 1; p.takt = (s.politik.wahl - STREIT.vorDerWahl) * JE + 1; befiehl(p, { art: 'kurs', kurs: 'fordern' });
    expect(ausblick(p, s)).toMatchObject({ was: 'wahl', monat: s.politik.wahl }); warte(p, 10); expect(p.krieg!.vorlauf!.groll).toBeGreaterThan(STREIT.mobil); expect(stufe(p)).toBe('spannung');
  });
  it('mit erfundenen Gesprächsmonaten lädt der Stand ohne den Streit', () => { const [p] = imStreit('reden'); warte(p, 2); expect(geladen(p).krieg!.vorlauf!.geredet).toBe(2); for (const n of [-5, 1e9, 'x', null]) { const q = geladen(p); q.krieg!.vorlauf!.geredet = n as never; expect(geladen(q).krieg, String(n)).toBeUndefined(); } });
  it('steht der Aufbau still, wartet er, bis es eine Armee gibt', () => { const [p, s] = imStreit('fordern'); s.wehr!.halt = true; warte(p, 14); expect(s.wehr!.divisionen).toBe(0); expect(stufe(p)).toBe('spannung'); expect(p.krieg!.vorlauf!.groll).toBe(100); });
  it('endet mit der Abwahl, und wer frei weiterspielt, hört nichts mehr davon', () => {
    const [p, s] = imStreit('fordern'); s.politik.gefahr = WAHL.umsturzMonate; for (const b of s.bezirke) for (const g of GRUPPENLISTE) b.stimmung[g] = 0; for (let i = 0; i < 2 * JE && !p.ende; i++) schritt(p);
    expect(neuanfang(p).ok).toBe(true); warte(p, 12); expect(p.krieg?.vorlauf).toBeUndefined(); expect(streitkosten(p)).toBe(0); expect(feldzugVon(p)).toBeNull();
  });
});

describe('Mobilmachung und Ultimatum', () => {
  it('er ruft jeden Monat einen Verband mehr, und ohne Antwort gilt nach einem Monat der Rat des Generals, wenn das Geld da ist', () => {
    const [p, s] = imStreit('fordern'); bis(p, q => stufe(q) === 'mobil'); const q = geladen(p), [r] = q.staaten; expect(streitblatt(p)).toMatchObject({ id: 'mobil', rat: 0 }); expect(befiehl(p, { art: 'kurs', kurs: 'reden' }).ok).toBe(false); expect(kriegszeit(p)).toBe(true); expect(darfScherzen(p, s)).toBe(false);
    warte(p, 1); expect(p.krieg!.vorlauf).toMatchObject({ seine: STREIT.seine + 1, reserve: 2 }); expect(p.krieg!.vorlauf!.frage).toBeUndefined();
    for (let i = 0; i < JE; i++) { r.geld = 10; schritt(q); } expect(q.krieg!.vorlauf).toMatchObject({ reserve: 0 });
    bis(p, x => stufe(x) === 'ultimatum', 3); expect(p.krieg!.vorlauf!.seine).toBe(STREIT.hoechstens); expect(streitblatt(p)).toMatchObject({ id: 'ultimatum', rat: null }); expect(streitHaelt(p, 'wenig')).toBe(true);
  });
  it('nachgeben und unterschreiben beenden ihn mit einem Zollvertrag, der abläuft. Danach geht es frühestens nach vier Jahren wieder los', () => {
    for (const [wann, wahl, z] of [['mobil', 'nachgeben', ZOLL.nachgeben], ['ultimatum', 'vertrag', ZOLL.ultimatum]] as const) {
      const [p, s] = imStreit('fordern'); bis(p, q => stufe(q) === wann); expect(befiehl(p, { art: wann, wahl } as Kriegsbefehl).ok).toBe(true); const m = monat(p), e = p.krieg!.ende!; expect(e).toMatchObject({ ohne: 'zollvertrag', zoll: { geld: z.geld, bis: m + z.monate } });
      warte(p, 1); expect(streitkosten(p)).toBe(z.geld); s.politik.wahl = 999; p.takt = (m + STREIT.wieder - 1) * JE; warte(p, 0.5); expect(p.krieg!.vorlauf).toBeUndefined(); warte(p, 1); expect(p.krieg!.vorlauf).toMatchObject({ kurs: 'reden', frage: 'zwischenland' });
    }
  });
  it('fängt es nach einem Vertrag über vier Jahre wieder an, zahlt niemand den alten Zoll und den neuen Kurs zugleich', () => {
    const [p] = imStreit('fordern'); bis(p, q => stufe(q) === 'ultimatum'); befiehl(p, { art: 'ultimatum', wahl: 'vertrag' }); const e = p.krieg!.ende!, v = { ...imStreit()[0].krieg!.vorlauf! };
    expect(e.zoll!.bis).toBe(e.monat + STREIT.wieder); p.takt = e.zoll!.bis * JE + 1; expect(streitkosten(p)).toBe(ZOLL.ultimatum.geld); p.krieg!.vorlauf = v; expect(streitkosten(p)).toBe(STREIT.kurse.reden.geld);
  });
  it('unsinnige Befehle werden abgelehnt und ändern nichts', () => {
    const [p] = imStreit('fordern'), nie = (q: Partie, befehl: unknown) => { const vorher = alsText(q); expect(befiehl(q, befehl as Kriegsbefehl)).toEqual({ ok: false, grund: expect.any(String) }); expect(alsText(q)).toBe(vorher); };
    nie(p, { art: 'mobil', wahl: 'beobachten' }); bis(p, q => stufe(q) === 'mobil'); expect(befiehl(p, { art: 'mobil', wahl: 'beobachten' }).ok).toBe(true); nie(p, { art: 'mobil', wahl: 'beobachten' });
    const [q] = imKrieg(); for (const stufe of ['1', 'normal', 3, undefined, null]) nie(q, { art: 'kasse', stufe }); nie(q, { art: 'antwort', wahl: 'halten' });
    antworte(q); expect(kriegsfrage(q)).toBeNull(); for (const frage of [undefined, 'kriegsrat', 'frieden']) nie(q, { art: 'antwort', frage, wahl: 'halten' }); expect(geladen(q).krieg).toEqual(q.krieg);
  });
  it('läuft die Frist ab, ist Krieg, mit den Verbänden, die dann dastehen', () => { const [p, s] = imStreit('fordern'); bis(p, q => stufe(q) === 'ultimatum'); warte(p, STREIT.frist + 0.1); const f = feldzugVon(p)!; expect(f.verbaende.filter(v => v.seite === 0)).toHaveLength(4 * s.wehr!.divisionen + 2); expect(f.verbaende.filter(v => v.seite === 1)).toHaveLength(STREIT.hoechstens); expect(p.krieg!.vorlauf).toBeUndefined(); });
});

describe('Der Krieg im Land', () => {
  it('kostet jeden Monat aus der eigenen Kasse, nie die letzten 20, und wer nicht zahlen kann, hat an der Front weniger', () => {
    const [p, s] = imKrieg(), f = feldzugVon(p)!; for (let i = 0; i < JE; i++) { antworte(p); schritt(p); } const voll = f.zufuhr[0].geld; expect(voll).toBe(60); expect(s.buch.ausgaben.entscheidungen).toBe(KRIEGSGELD.stufen[1]);
    p.krieg!.kasse = 1; s.geld = KRIEGSGELD.reserve + 4; kriegskasse(p, s); expect([f.zufuhr[0].geld, f.zufuhr[0].material, s.geld]).toEqual([15, 1.5, KRIEGSGELD.reserve]); expect(p.krieg!.bezahlt).toBeGreaterThanOrEqual(STREIT.reserve.geld + 4); kriegskasse(p, s); expect(f.zufuhr[0].geld).toBe(0); expect(kriegsgruende(p, 'Bayern')[0].wert).toBe(HEIMAT.krieg + HEIMAT.front); expect(kriegsgruende(p, 'Hessen')[0].wert).toBe(HEIMAT.krieg);
    // Die Vorhersage zur Wahl rechnet nicht mit ewigem Krieg.
    const dabei = (n: number): boolean => prognose(p, s, n).gruende.some(x => x.text === 'Es ist Krieg'); expect([dabei(2), dabei(18)]).toEqual([true, false]); expect(feldzugVon(p)).toBe(f);
  });
  it('endet mit Vertrag, Heimkehrern, einer kleineren Armee und Stimmung bis zum nächsten Wahltag, und Speichern ändert in keiner Stufe etwas', () => {
    const [p, s] = imKrieg(), vorher = s.wehr!.divisionen; let q = geladen(p); expect(q).toEqual(p);
    for (let i = 0; i < 24 * JE && feldzugVon(p); i++) { for (const x of [p, q]) { satt(x.staaten[0]); antworte(x); schritt(x); } if (i % 200 === 0) q = geladen(q); } expect(q).toEqual(p);
    const e = p.krieg!.ende!; expect(e.friede).toBeTruthy(); expect(s.wehr!.divisionen).toBeLessThanOrEqual(vorher); expect(e.heimkehrer[0].monat).toBe(e.monat + HEIMAT.verwundete);
    const b = s.bezirke.find(x => x.name === 'Bayern')!, da = b.suchende; p.takt = (e.monat + HEIMAT.verwundete) * JE - 1; s.geld = 500; schritt(p); expect(b.suchende).toBeGreaterThan(da); expect(s.politik.letzteWahl!.monat).toBeLessThan(e.monat); expect(kriegsgruende(p, 'Hessen')).toHaveLength(1);
    s.politik.letzteWahl!.monat = e.monat + 2; expect(kriegsgruende(p, 'Hessen')).toEqual([]);
  }, 120_000);
  it('ein Sturz mitten im Krieg beendet ihn nicht: Im freien Spiel geht er weiter bis zum Vertrag', () => {
    const [p, s] = imKrieg(); s.politik.gefahr = WAHL.umsturzMonate; for (const b of s.bezirke) for (const g of GRUPPENLISTE) b.stimmung[g] = 0; for (let i = 0; i < 2 * JE && !p.ende; i++) { antworte(p); schritt(p); }
    expect(neuanfang(p).ok).toBe(true); expect(feldzugVon(p)).toBeTruthy(); for (let i = 0; i < 24 * JE && feldzugVon(p); i++) { satt(s); antworte(p); schritt(p); } expect(p.krieg!.ende!.friede).toBeTruthy(); let post = ''; warte(p, HEIMAT.brief + 1, q => { post = brief(q)?.text ?? post; }); expect(p.krieg!.vorlauf).toBeUndefined();
    // Auch der Nachfolger bekommt den Brief, und dann steht er genauso in der Chronik.
    expect(post).not.toBe(''); expect(p.chronik.filter(c => c.text.includes(post))).toHaveLength(1);
  }, 120_000);
  it('gewählt wird auch im Krieg. Er geht danach weiter, und sein Ende zählt bis zur übernächsten Wahl', () => {
    const [p, s] = imKrieg(); for (let i = 0; i < 1.5 * JE; i++) { antworte(p); schritt(p); } s.politik.wahl = monat(p) + 1; const wahl = s.politik.wahl; for (const b of s.bezirke) for (const g of GRUPPENLISTE) b.stimmung[g] = 90;
    for (let i = 0; i < JE; i++) { antworte(p); schritt(p); } expect(s.politik.letzteWahl).toMatchObject({ monat: wahl, gewonnen: true }); expect(feldzugVon(p)).toBeTruthy(); expect(s.amtszeit!.nr).toBe(3);
    for (let i = 0; i < 24 * JE && feldzugVon(p); i++) { satt(s); antworte(p); schritt(p); } expect(p.krieg!.ende!.monat).toBeGreaterThan(wahl); expect(kriegsgruende(p, 'Hessen')).toHaveLength(1); expect(p.krieg!.stein!.gefallen[0]).toBe(p.krieg!.ende!.gefallen[0]);
  }, 120_000);
  it('„Feldzug 1954“ aus dem Menü trifft dasselbe Land mit denselben Folgen', () => {
    const p = lade(mitErstemSchuss(readFileSync('src/oberflaeche/feldzug/feldzugstand.json', 'utf8'), 2600000)!), [s] = p.staaten; for (let i = 0; i < 24 * JE && feldzugVon(p); i++) { antworte(p); schritt(p); }
    expect(p.krieg!.ende!.heimkehrer).toHaveLength(1); expect(s.wehr!.divisionen).toBeGreaterThanOrEqual(0); expect(kriegsgruende(p, 'Bayern').length).toBe(1);
  }, 120_000);
});

describe('Was die Oberfläche liest', () => {
  const texte = (x: unknown): string[] => typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(texte) : [];
  const alles = (p: Partie) => [streit(p), streitblatt(p), streitzeile(p), streittermine(p), streitrat(p), stein(p)];
  it('ist in jeder Stufe fertig gefüllt, ohne Gedankenstriche, und ändert nichts', () => {
    const gesehen = new Set<string>(), schau = (p: Partie): void => { const vorher = alsText(p), l = alles(p); gesehen.add(`${stufe(p)}`); for (const t of texte(l)) expect(t).not.toMatch(/[{}–—]|undefined|NaN/); expect(alsText(p)).toBe(vorher); };
    const [p] = imStreit('fordern'); for (let i = 0; i < 12 && !feldzugVon(p); i++) { schau(p); warte(p, 1); } expect([...gesehen].sort()).toEqual(['mobil', 'ruhe', 'spannung', 'ultimatum']); schau(p);
    const [q] = imStreit('zahlen'); schau(q); bis(q, x => !!x.krieg!.ende); schau(q);
  });
  it('nennt auf den Blättern und im Haushalt, was es kostet, und was eine Division in Verbänden wert ist', () => {
    const [p] = imStreit(), K = STREIT.kurse; expect(streit(p)!.kurse.map(k => k.folge).slice(0, 2)).toEqual([expect.stringContaining(`Kostet ${K.reden.geld} Geld im Monat`), expect.stringContaining(`Kostet ${K.zahlen.geld} Geld im Monat bis`)]);
    expect(streit(p)!.uebermacht).toContain(`Eine Division bringt ${verbaende(1)}, Reservisten ${STREIT.reserve.verbaende}.`); expect(streitzeile(p)!.text).toContain(`Er kostet ${K.reden.geld} Geld im Monat.`);
    befiehl(p, { art: 'kurs', kurs: 'fordern' }); expect(streitzeile(p)!.text).toContain('Er kostet kein Geld.'); bis(p, q => stufe(q) === 'ultimatum');
    expect(streitblatt(p)!.wahl[1].folge).toContain(`${-HEIMAT.krieg} Punkte bei allen, in Bayern ${-HEIMAT.krieg - HEIMAT.front}`);
  });
  it('sagt am Ende, wer danach zahlt und bis wann die Leute davon reden, und so kommt es', () => {
    const [p, s] = imKrieg(); expect(bilanz(p)).toBeNull(); while (!p.krieg!.ende) { antworte(p); warte(p, 0.1); }
    const e = p.krieg!.ende!, n = nachwirkung(p, e)!, { danach } = bilanz(p)!; expect(danach).toHaveLength(e.zoll ? 2 : 1); expect(danach.join(' ')).not.toMatch(/[{}–—]|undefined|NaN/); expect(danach.at(-1)).toContain(datum(n.bis));
    if (e.zoll) expect(danach[0]).toBe(`${e.zoll.geld > 0 ? 'Du zahlst Halmstätt' : 'Halmstätt zahlt dir'} ${Math.abs(e.zoll.geld)} Geld im Monat bis ${datum(e.zoll.bis)}.`);
    const redet = (m: number, gewaehlt = false): boolean => { const q = geladen(p); q.takt = m * JE; if (gewaehlt) q.staaten[0].politik.letzteWahl = { ...s.politik.letzteWahl!, monat: m }; return kriegsgruende(q, 'Hessen').some(x => x.thema === 'nachkrieg' && x.wert === n.wert); };
    expect(n.bis).toBe(Math.min(s.politik.wahl, e.monat + HEIMAT.monate)); expect(redet(n.bis - 1)).toBe(true); expect(redet(n.bis + 1, n.bis === s.politik.wahl)).toBe(false);
  });
  it('am Tisch steht vor der Unterschrift, was danach in der Bilanz steht, bei jedem Ausgang', () => {
    const gesehen = new Set<string>();
    for (const wille of [[95, 5], [90, 20], [5, 90], [15, 15], [3, 3], [40, 20]]) {
      const [p] = imKrieg(); for (let i = 0; i < 5 * JE && !p.krieg!.ende; i++) { antworte(p); satt(p.staaten[0]); schritt(p); }
      if (!feldzugVon(p)) continue;
      const f = feldzugVon(p)!; f.wille = [wille[0], wille[1]]; if (wille[0] === 95) f.halter.fill(0); const a = tisch(p)!.angebot; if (!a) continue;
      gesehen.add(a.was); expect(a.danach.join(' ')).not.toMatch(/[{}–—]|undefined|NaN/); expect(befiehl(p, { art: 'unterschreiben' }).ok).toBe(true); expect(bilanz(p)!.danach).toEqual(a.danach);
    }
    expect([...gesehen].sort()).toEqual(['niederlage', 'sieg', 'teilerfolg', 'waffenstillstand']);
  });
  it('kündigt an, was kommt, und danach, was bleibt', () => {
    const [p] = imStreit('fordern'); expect(streittermine(p)).toMatchObject([{ was: 'mobil' }]); bis(p, q => stufe(q) === 'mobil'); expect(streittermine(p)).toMatchObject([{ was: 'ultimatum', wann: p.krieg!.vorlauf!.seit + STREIT.monate }]);
    const q = geladen(p); befiehl(q, { art: 'mobil', wahl: 'nachgeben' }); warte(q, 1); expect(streittermine(q)).toMatchObject([{ was: 'vertrag' }]); expect(streitzeile(q)!.kurs).toBe(false); expect([streit(q), stein(q)]).toEqual([null, null]);
  });
});
