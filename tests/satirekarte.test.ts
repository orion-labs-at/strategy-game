import { InstancedMesh, Matrix4, Mesh, Ray, Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bauwerk } from '../src/ansicht/gebaeudemodelle';
import { STUFEN } from '../src/ansicht/grafikstufen';
import { Kamera } from '../src/ansicht/kamera';
import { Fundstuecke, type Kuriosbild, type Kuriosblick } from '../src/ansicht/kurioses';
import { aufzuege, Leben, umzugsgroesse, type Aufzug } from '../src/ansicht/leben';
import { Relief } from '../src/ansicht/relief';
import { AMTSHOEHE, dienstwagen, infostand, lenkrad, rundschild, SATIREMODELLE } from '../src/ansicht/satiremodelle';
import { Schnapsbilder } from '../src/ansicht/schnapsbilder';
import { geltende, kuriosstand, umzug, type Kuriositaet } from '../src/kuriosesicht';
import {
  alsText, ausText, buendnisVon, feldAuf, FELDER, fuehreAus, hoehepunktVon, monat, neuePartie, profilVon, pruefeBau, schritt, spalte, STAEDTE, vereinsort, zeile, type Partie, type Staat, type Vereinslauf,
} from '../src/logik';
import { album, Kurioses, type Blick } from '../src/oberflaeche/kurioses';
import { gleisnetz } from '../src/ansicht/strecken';
import { ereignisMonat } from '../src/logik/ereignisse';
import { satire } from '../src/satiresicht';
import { neuesSpiel, type Schnapslage, type Umzug } from '../src/schnittstelle';
import { ANZEIGENLISTE, anzeigenwerte, RUBRIKEN } from '../src/werte/anzeigen';
import { EREIGNISLISTE, ereigniswerte, type Ereignisart } from '../src/werte/ereignisse';
import { GELAENDE } from '../src/werte/karte';
import { WARENLISTE } from '../src/werte/waren';
import { ganzerText, KURIOSLISTE, KURIOSREGEL, KURIOSTEXTE, kurioswerte, type Kuriosum } from '../src/werte/kuriositaeten';
import { VEREINSLISTE, WORTFUEHRER } from '../src/werte/vereine';
import type { Vereinsart } from '../src/werte/scherz';
import { setzeStimmung } from './hilfen';

const MONAT = 96;
const SPUR: Record<Vereinsart, Kuriosum> = { kreisdenker: 'kreisverkehr', geradelinie: 'richtigerrhein', millionaere: 'firmentuer', gleicheteile: 'kruemelhaus', apothekerin: 'hutdenkmal', freiesamt: 'nachtamt', autoclub: 'brottankstelle', woanders: 'woandersschild' };
const SATIRE = KURIOSLISTE.filter(k => kurioswerte(k).art === 'satire'), FUNDE = SATIRE.filter(k => !kurioswerte(k).verein);
const land = (w = 1): Partie => neuePartie(w, profilVon('westdeutschland'), 'land');
const stelle = (m: number): void => { p.takt = m * MONAT; };
const da = (x = p): Kuriositaet[] => geltende(x).filter(k => k.satire);
const eins = (name: Kuriosum, x = p): Kuriositaet | undefined => da(x).find(k => k.name === name);
const lauf = (art: Vereinsart, mehr: Partial<Vereinslauf> = {}): Vereinslauf => ({ art, seit: 6, stand: 80, vormonat: 78, ...mehr });
/** Die Akte zum großen Tag liegt auf dem Tisch. */
const grosserTag = (art: Vereinsart): void => { s.vereine = [lauf(art, { ende: 'gross', da: monat(p), bezirk: vereinsort(p, art).bezirk })]; setze(hoehepunktVon(art)); };
const setze = (art: Ereignisart, bis = 999): void => { s.ereignis = { art, bis, bezirk: 1, ort: 'Essen', weil: [] }; };
const gewaehlt = (gewonnen: boolean): void => { s.politik.letzteWahl = { monat: 0, anteil: gewonnen ? 55 : 45, gewonnen } as unknown as Staat['politik']['letzteWahl']; };
const spurVon = (art: Vereinsart): Vereinslauf => lauf(art, { ende: 'gross', da: 20, bezirk: 1, wahl: 0 });

let p: Partie, s: Staat, zettel: Record<string, string> = {};
beforeEach(() => {
  p = land(); [s] = p.staaten; zettel = {};
  vi.stubGlobal('localStorage', { getItem: (n: string) => zettel[n] ?? null, setItem: (n: string, w: string) => { zettel[n] = w; } });
});
afterEach(() => { vi.unstubAllGlobals(); });

/** Wächter ohne Bildschirm */
function waechter(an = true): { k: Kurioses; blick: Blick & { einstellungen: { satire: boolean }; bauTyp: unknown; schwebt: number }; klick: (feld: number) => string } {
  const blick = {
    auswahl: 0, schwebt: -1, bauTyp: null as unknown, stimmung: false, einstellungen: { satire: an },
    spiel: { kuriositaeten: () => geltende(p), umzug: () => umzug(p), kuriosstand: () => kuriosstand(p) },
    get karte() { return { stand: p.kartenstand }; },
    get lage() { return { zeit: { monat: monat(p) }, gebaeude: Object.values(p.gebaeude) }; },
  }, k = new Kurioses(blick);
  k.aktualisiere();
  return { k, blick, klick: feld => { blick.schwebt = feld; k.klicke(feld, p.bebaut[feld]); return k.amZeiger()?.text ?? ''; } };
}

describe('Spuren der Vereine', () => {
  it.each(VEREINSLISTE)('%s: Der Umzug läuft, solange die Akte offen ist, und erst die Antwort hinterlässt eine Spur', art => {
    stelle(20); grosserTag(art);
    expect(umzug(p)).toMatchObject({ verein: art, form: art === 'kreisdenker' ? 'kreis' : art === 'autoclub' ? 'schlange' : 'stand' });
    expect(eins(SPUR[art])).toBeUndefined();
    s.geld = 9999;
    expect(fuehreAus(p, 0, { art: 'entscheide', wahl: 0 }).ok).toBe(true);
    expect(umzug(p)).toBeNull();
    const spur = eins(SPUR[art])!, stadt = STAEDTE.find(x => x.name === WORTFUEHRER[art].stadt)!;
    expect(spur).toMatchObject({ wo: 'karte', text: ganzerText(kurioswerte(SPUR[art]).texte[0]) });
    expect(Math.hypot(spalte(spur.feld) - spalte(stadt.feld), zeile(spur.feld) - zeile(stadt.feld))).toBeLessThanOrEqual(7);
    // Sie bleibt, und kein anderer Verein bekommt eine.
    for (const m of [21, 30, 60, 120]) { stelle(m); expect(da().filter(k => kurioswerte(k.name).verein).map(k => k.name), `Monat ${m}`).toEqual([SPUR[art]]); }
  });

  it('Nichtstun hinterlässt dieselbe Spur, ein Bündnis und ein eingeschlafener Verein keine', () => {
    stelle(20); grosserTag('kreisdenker'); expect(eins('kreisverkehr')).toBeUndefined();
    // Die Bedenkzeit ist um.
    s.ereignis!.bis = 0; ereignisMonat(p, s);
    expect([s.ereignis, umzug(p)]).toEqual([null, null]); expect(eins('kreisverkehr')).toBeDefined();
    s.vereine = [lauf('kreisdenker', { ende: 'buendnis', da: 20, wahl: 0 }), lauf('geradelinie', { ende: 'buendnis', da: 20, wahl: 0 }), lauf('autoclub', { ende: 'schlaeft' })];
    expect(da().filter(k => kurioswerte(k.name).verein)).toEqual([]);
  });

  it('ein alter Spielstand ohne Vereine lädt, und die Spur überlebt das Speichern', () => {
    stelle(30); delete s.vereine; expect(da().length).toBeGreaterThan(0); expect(umzug(p)).toBeNull(); expect(kuriosstand(p)).toBeTypeOf('string');
    s.vereine = [spurVon('freiesamt')];
    const e = ausText(alsText(p)); if (!e.ok) throw new Error(e.grund);
    expect(da(e.partie)).toEqual(da());
  });
});

describe('Fundstücke', () => {
  it('kommen, wenn ihr Anlass da ist, und nicht früher', () => {
    const gibt = (name: Kuriosum): boolean => !!eins(name);
    expect(FUNDE.map(n => [n, gibt(n)]).filter(x => x[1]).map(x => x[0])).toEqual(['litfass', 'waldzwerg']);
    stelle(3); expect(gibt('spaten')).toBe(false); stelle(4); expect(gibt('spaten')).toBe(true);
    // Der Sockel steht im halben Jahr vor der Wahl, das Denkmal nach einem Sieg, und nie beide.
    const { wahl } = s.politik;
    stelle(wahl - KURIOSREGEL.sockel - 1); expect(gibt('sockel')).toBe(false); stelle(wahl - KURIOSREGEL.sockel); expect([gibt('sockel'), gibt('denkmal')]).toEqual([true, false]);
    p.frei = true; expect(gibt('sockel')).toBe(false); p.frei = false;
    gewaehlt(false); expect([gibt('sockel'), gibt('denkmal')]).toEqual([true, false]);
    gewaehlt(true); expect([gibt('sockel'), gibt('denkmal')]).toEqual([false, true]);
    s.politik.letzteWahl = null; stelle(5);
    // Die Kuh kommt bei Ärger unter den Bauern.
    setzeStimmung(p, { bauern: 70 }); expect(gibt('kuhtermin')).toBe(false); setzeStimmung(p, { bauern: 15 }); expect(gibt('kuhtermin')).toBe(true); setzeStimmung(p, { bauern: 70 });
    s.vereine = [lauf('kreisdenker')]; expect(gibt('wegweiser')).toBe(true); s.vereine = [lauf('kreisdenker', { ende: 'schlaeft' })]; expect(gibt('wegweiser')).toBe(false); s.vereine = [lauf('geradelinie')]; expect(gibt('wegweiser')).toBe(false);
  });

  it('Raststätte und Waschmaschine warten, bis ihr Ereignis wirklich vorbei ist', () => {
    for (const [name, art] of [['raststaette', 'autobahn'], ['waschmaschine', 'tueftler']] as const) {
      stelle(9);
      expect(ereigniswerte(art).einmal, art).toBe(true);
      s.reife[art] = 3; expect(eins(name), art).toBeUndefined();
      // Angekündigt, auf dem Tisch, erledigt: Die Reife fällt schon bei der Ankündigung ins Bodenlose.
      s.reife[art] = -1e9; s.naht = { art, ab: 11, bezirk: 1, ort: 'Essen', weil: [] }; expect(eins(name), art).toBeUndefined();
      s.naht = null; setze(art); expect(eins(name), art).toBeUndefined();
      s.geld = 9999; expect(fuehreAus(p, 0, { art: 'entscheide', wahl: 0 }).ok).toBe(true); expect(eins(name), art).toBeDefined();
    }
  });

  it('es sind höchstens fünf, auch wenn alles zugleich gilt, und Spuren gehen vor', () => {
    for (const w of [1, 2, 3, 4]) {
      p = land(w); [s] = p.staaten;
      s.vereine = VEREINSLISTE.map(spurVon); gewaehlt(true); s.reife.autobahn = s.reife.tueftler = -1e9; setzeStimmung(p, { bauern: 10 });
      stelle(8);
      const alle = da(), funde = alle.filter(k => !kurioswerte(k.name).verein);
      expect(funde.map(k => k.name), `Startwert ${w}`).toEqual(['litfass', 'denkmal', 'kuhtermin', 'wegweiser', 'waschmaschine']);
      expect(funde).toHaveLength(KURIOSREGEL.fundstuecke);
      expect(alle.length - funde.length).toBe(8);
    }
  });

  it('an der Litfaßsäule hängt die Anzeige des Monats', () => {
    const { texte } = kurioswerte('litfass');
    s.politik.zeitung = []; expect(eins('litfass')!.text).toBe(texte[0].text);
    for (let i = 0; i < 24 * MONAT && !Object.keys(satire(p).anzeigen).length; i++) schritt(p);
    const nr = Math.max(...Object.keys(satire(p).anzeigen).map(Number)), a = satire(p).anzeigen[nr]!;
    expect(eins('litfass')!.text).toBe(`${a.kopf}: ${a.text}`);
    const { k, klick } = waechter(); expect(klick(eins('litfass')!.feld)).toBe(`${a.kopf}: ${a.text}`);
    // Im Album steht der Text, der nicht vom Monat abhängt.
    expect(album(k.funde)!.seiten[0].texte).toEqual([ganzerText(texte[0])]);
    for (const x of ANZEIGENLISTE) { const w = anzeigenwerte(x); expect(`${w.von ?? RUBRIKEN[w.rubrik]}: ${w.text}`.length, x).toBeLessThanOrEqual(260); }
  });
});

describe('Platz auf der Karte', () => {
  const nachbarn = (f: number): number[] => STAEDTE.map(x => Math.max(Math.abs(spalte(x.feld) - spalte(f)), Math.abs(zeile(x.feld) - zeile(f))));
  it('jedes hat sein eigenes freies Feld im eigenen Land, abseits der Rathäuser, auch neben Easter Eggs und Umzug', () => {
    for (const w of [1, 2, 3]) for (const zug of VEREINSLISTE) {
      p = land(w); [s] = p.staaten;
      for (const m of [0, 7, 8, 20, 25, 40, 90]) {
        stelle(m); grosserTag(zug); s.vereine = VEREINSLISTE.filter(v => v !== zug).map(spurVon); s.reife.autobahn = s.reife.tueftler = -1e9;
        const eier = geltende(p).filter(k => k.feld >= 0), u = umzug(p)!, felder = [...eier.map(k => k.feld), ...u.felder], wo = `Startwert ${w}, Monat ${m}, ${zug}`;
        expect(new Set(felder).size, wo).toBe(felder.length);
        for (const f of [...da().map(k => k.feld), ...u.felder]) {
          expect([p.bebaut[f], p.weg[f], p.rohstoff[f], p.besitz[f]], wo).toEqual([0, 0, 0, 0]);
          expect([GELAENDE.gras, GELAENDE.wald]).toContain(p.gelaende[f]);
          expect(Math.min(...nachbarn(f)), wo).toBeGreaterThan(1);
        }
        expect(u.felder.every((f, i) => f === u.felder[0] + i)).toBe(true);
      }
    }
  });

  it('kein Baufeld ist gesperrt: Wo eins steht, darf gebaut werden, und es zieht um', () => {
    let gebaut = 0;
    stelle(20); s.vereine = [spurVon('autoclub'), spurVon('freiesamt')]; s.geld = 99_999;
    for (const w of WARENLISTE) s.vorrat[w] = 999;
    for (const name of ['litfass', 'spaten', 'waldzwerg', 'brottankstelle', 'nachtamt'] as const) {
      const f = eins(name)!.feld;
      // Höchstens der Weg zum Lager oder fehlendes Land kann im Weg sein, nie das Fundstück.
      if (pruefeBau(p, 0, 'wohnhaus', f).grund) continue;
      expect(fuehreAus(p, 0, { art: 'bauen', typ: 'wohnhaus', feld: f }).ok, name).toBe(true); gebaut++;
      expect(p.bebaut[f], name).toBeGreaterThan(0); expect(eins(name)!.feld, name).not.toBe(f);
    }
    expect(gebaut).toBeGreaterThanOrEqual(3);
  });

  it('ohne freie Wiese gibt es keins und keinen Umzug, statt eines auf einem Haus', () => {
    stelle(20); grosserTag('autoclub');
    for (let f = 0; f < FELDER; f++) if (!p.bebaut[f]) p.bebaut[f] = 1;
    expect(da()).toEqual([]); expect(umzug(p)).toBeNull();
  });

  it('die Schlange ist so lang, wie Platz ist: fünf Felder, drei oder eins', () => {
    stelle(20); grosserTag('autoclub'); expect(umzug(p)!.felder).toHaveLength(5);
    for (let f = 0; f < FELDER; f++) if (!p.bebaut[f] && spalte(f) % 4 === 0) p.bebaut[f] = 1;
    expect(umzug(p)!.felder).toHaveLength(3);
    for (let f = 0; f < FELDER; f++) if (!p.bebaut[f] && spalte(f) % 2 === 0) p.bebaut[f] = 1;
    expect(umzug(p)!.felder).toHaveLength(1);
  });

  it('Festzelte und Raketenplatz weichen Spuren, Fundstücken und Umzug aus', () => {
    const karte = neuesSpiel(5).karte(), feld = (name: string): number => karte.staedte.find(c => c.name === name)!.feld, gleise = gleisnetz(karte).linien.map(l => l.punkte);
    const schnaps: Schnapslage = {
      laeuft: null, zwerg: null, biergaerten: ['Köln', 'Hamburg', 'München'].map(stadt => ({ stadt, feld: feld(stadt) })),
      rakete: { stadt: 'Köln', feld: feld('Köln'), seit: 3, start: 90, gestartet: false, fliegt: false, geborgen: false, ausflug: false, geruest: true, zweite: null },
    };
    const orte = (eier: number[]): number[] => {
      const b = new Schnapsbilder(new Relief(karte), { uNacht: { value: 0 }, uGross: { value: 1 } });
      for (let i = 0; i < 3; i++) b.zeichne({ schnaps, karte, staat: karte.besitz[feld('Köln')], monat: 6, sekunden: 0.1, uhr: 1, nacht: 0, ruhig: false, gleise, bauplaetze: [], eier, frei: true, zuSehen: () => false });
      return karte.gelaende.flatMap((_, f) => b.auf(f) ? [f] : []);
    };
    p = land(5); [s] = p.staaten; stelle(20); grosserTag('autoclub'); s.vereine = VEREINSLISTE.filter(v => v !== 'autoclub').map(spurVon);
    const unsere = [...da().map(k => k.feld), ...umzug(p)!.felder], vorher = orte([]);
    expect(vorher.length).toBeGreaterThanOrEqual(4);
    // Stünden unsere Sachen genau dort, zögen Zelte und Rampe um, statt sich daraufzustellen.
    for (const eier of [unsere, [...unsere, ...vorher]]) {
      const jetzt = orte(eier); expect(jetzt).toHaveLength(vorher.length); expect(jetzt.filter(f => eier.includes(f))).toEqual([]);
    }
  });
});

describe('Schalter, Not und Baumodus', () => {
  it('ohne Satire ist die Karte leer, die Easter Eggs und die gefundenen Seiten bleiben', () => {
    stelle(20); grosserTag('kreisdenker'); s.vereine!.push(spurVon('freiesamt'));
    const { k, blick, klick } = waechter(), f = eins('litfass')!.feld;
    expect(k.umzug).toMatchObject({ verein: 'kreisdenker' }); klick(f); expect(k.funde).toEqual({ litfass: 1 });
    blick.einstellungen.satire = false; k.aktualisiere();
    expect([k.umzug, k.bilder.filter(b => SATIRE.includes(b.name))]).toEqual([null, []]);
    expect(k.bilder.map(b => b.name)).toEqual(expect.arrayContaining(['nichts', 'tuer', 'heide', 'fass']));
    expect([k.istHier(f), klick(f)]).toEqual([false, '']);
    expect(album(k.funde)!.seiten.map(x => x.name)).toEqual(['litfass']);
    blick.einstellungen.satire = true; k.aktualisiere(); expect(k.umzug).not.toBeNull(); expect(k.istHier(f)).toBe(true);
  });

  it('Kippt die Laune der Bauern oder endet das Wählen mitten im Monat, folgt die Karte sofort', () => {
    stelle(s.politik.wahl - 1); setzeStimmung(p, { bauern: 70 });
    const { k } = waechter(), steht = (name: Kuriosum): boolean => { k.aktualisiere(); return k.bilder.some(b => b.name === name); };
    expect([steht('sockel'), steht('kuhtermin')]).toEqual([true, false]);
    setzeStimmung(p, { bauern: 10 }); expect(steht('kuhtermin')).toBe(true); setzeStimmung(p, { bauern: 70 }); expect(steht('kuhtermin')).toBe(false);
    p.frei = true; expect(steht('sockel')).toBe(false);
  });

  it('in der Not bleibt alles stehen und schweigt, und niemand zieht umher', () => {
    stelle(20); setzeStimmung(p, { bauern: 10 }); grosserTag('autoclub'); s.vereine!.push(spurVon('freiesamt'));
    const vorher = da().filter(k => k.name !== 'kuhtermin'); expect(eins('kuhtermin')).toBeDefined(); expect(umzug(p)).not.toBeNull();
    for (const not of ['hunger', 'kaelte'] as const) {
      s[not] = 0.4;
      expect(umzug(p), not).toBeNull(); expect(eins('kuhtermin')).toBeUndefined(); expect(da().every(k => k.stumm)).toBe(true);
      const { k, klick } = waechter(), haus = eins('nachtamt')!.feld;
      expect(da().map(k => k.name)).toEqual(expect.arrayContaining(vorher.map(k => k.name)));
      expect([k.istHier(haus), klick(haus), k.funde]).toEqual([false, '', {}]);
      s[not] = 0;
    }
    const ernst = EREIGNISLISTE.find(e => ereigniswerte(e).ernst && ereigniswerte(e).umfang === 'land')!;
    setze(ernst); expect(da().every(k => k.stumm)).toBe(true); expect(umzug(p)).toBeNull();
  });

  it('kein Umzug bei Streik, bei einem Bündnis und bei anderen Akten', () => {
    stelle(20); grosserTag('kreisdenker'); expect(umzug(p)).not.toBeNull();
    s.bezirke[2].streik = { gruppe: 'arbeiter', ab: 19, bis: 30 }; expect(umzug(p)).toBeNull(); s.bezirke[2].streik = null; expect(umzug(p)).not.toBeNull();
    setze(buendnisVon('kreisdenker')); expect(umzug(p)).toBeNull();
    setze('messe'); expect(umzug(p)).toBeNull(); s.ereignis = null; expect(umzug(p)).toBeNull();
    expect(umzug(neuePartie(1))).toBeNull();
  });

  it('beim Bauen schweigt alles', () => {
    const { k, blick, klick } = waechter(), f = eins('litfass')!.feld;
    expect(k.istHier(f)).toBe(true); blick.bauTyp = 'wohnhaus'; expect([k.istHier(f), klick(f), k.funde]).toEqual([false, '', {}]);
  });
});

describe('Dasselbe Album, derselbe Spielstand', () => {
  it('ein Fund landet bei den Kuriositäten, und nirgends sonst', () => {
    const { k, klick } = waechter();
    klick(feldAuf(0, 30)); klick(eins('waldzwerg')!.feld);
    expect(Object.keys(zettel)).toEqual(['eiserne-jahre:kuriositaeten']);
    expect(JSON.parse(zettel['eiserne-jahre:kuriositaeten'])).toEqual({ tuer: 1, waldzwerg: 1 });
    expect(album(k.funde)).toMatchObject({ seiten: [{ name: 'waldzwerg', wahr: false }, { name: 'tuer' }], schluss: KURIOSTEXTE.mehr });
  });

  it('nach der Antwort auf die Akte wechselt die Karte sofort, ohne neuen Monat', () => {
    stelle(20); grosserTag('woanders');
    const { k } = waechter(); expect([k.umzug?.verein, k.bilder.some(b => b.name === 'woandersschild')]).toEqual(['woanders', false]);
    s.geld = 9999; fuehreAus(p, 0, { art: 'entscheide', wahl: 0 }); k.aktualisiere();
    expect([k.umzug, k.bilder.some(b => b.name === 'woandersschild')]).toEqual([null, true]);
  });

  it('Nachsehen, Klicken und Umschalten ändern den Spielstand nicht', () => {
    stelle(20); grosserTag('autoclub'); s.vereine!.push(spurVon('freiesamt'));
    const vorher = alsText(p), { k, blick, klick } = waechter();
    for (const x of da()) { expect(klick(x.feld)).toBe(x.text); klick(x.feld); }
    blick.einstellungen.satire = false; k.aktualisiere(); umzug(p); kuriosstand(p);
    expect(alsText(p)).toBe(vorher);
  });

  it('eine Partie, in der alle Fundstücke angeklickt werden, endet genau wie eine ohne', () => {
    const spiele = (sucht: boolean): string => {
      p = land(6); [s] = p.staaten; const w = waechter();
      for (let i = 0; i < 8 * MONAT; i++) { schritt(p); if (sucht && i % 48 === 0) { w.k.aktualisiere(); for (const x of da()) w.klick(x.feld); } }
      if (sucht) expect(Object.keys(w.k.funde)).toEqual(expect.arrayContaining(['litfass', 'spaten', 'waldzwerg']));
      return alsText(p);
    };
    expect(spiele(true)).toBe(spiele(false));
  });
});

describe('Modelle und Netz', () => {
  const karte = neuesSpiel(7).karte(), relief = new Relief(karte), n = karte.breite, kamera = new Kamera(60), mitte = 30 * n + 30;
  kamera.groesse(1200, 800); kamera.springeZu(30, 30, true);
  const bild = (name: Kuriosum, feld: number): Kuriosbild => ({ name, feld, haus: 0, klicks: 0, fertig: false });
  const blick = (mehr: Partial<Kuriosblick> = {}): Kuriosblick => ({ kamera, uhr: 2, sekunden: 0.05, ruhig: false, frei: -1, weicht: () => false, ...mehr });
  const neu = (): Fundstuecke => new Fundstuecke(relief, n, { uNacht: { value: 0 }, uGross: { value: 1 } });
  const netze = (f: Fundstuecke): Mesh[] => f.gruppe.children.filter((o): o is Mesh => o instanceof Mesh);
  const alle = SATIRE.map((name, i) => bild(name, mitte + (i % 6) * 2 + Math.floor(i / 6) * 2 * n));

  it('zu jedem Eintrag der Werte gibt es ein Modell und zu jedem Modell einen Eintrag', () => { expect(Object.keys(SATIREMODELLE).sort()).toEqual([...SATIRE].sort()); });

  it('jedes bleibt auf seinem Feld, und zusammen sind sie leicht', () => {
    let summe = 0;
    for (const [name, baue] of Object.entries({ ...SATIREMODELLE, dienstwagen, lenkrad, rundschild, ...Object.fromEntries(VEREINSLISTE.map(v => [`stand ${v}`, () => infostand(v)])) })) {
      const g = baue(() => 0).geometrie(), { min, max } = (g.computeBoundingBox(), g.boundingBox!), dreiecke = g.attributes.position.count / 3;
      expect(Math.max(-min.x, max.x, -min.z, max.z), name).toBeLessThan(0.53);
      expect(max.y, name).toBeLessThan(name === 'nachtamt' ? AMTSHOEHE + 0.05 : 0.95);
      expect(dreiecke, name).toBeLessThan(2600);
      expect([...g.attributes.position.array].every(Number.isFinite), name).toBe(true);
      summe += dreiecke;
    }
    expect(summe).toBeLessThan(40_000);
  });

  it('das Freiwillige Amt ist wirklich höher als der Regierungssitz', () => {
    const hoehe = (g: { computeBoundingBox(): void; boundingBox: { max: Vector3 } | null }): number => { g.computeBoundingBox(); return g.boundingBox!.max.y; };
    const sitz = [0, 1].map(variante => bauwerk('sitz', '#c0392b', { stufe: 1, variante })).map(b => Math.max(hoehe(b.modell.geometrie()), ...b.teile.map(t => t.ort[1] + hoehe(t.modell.geometrie()))));
    expect(hoehe(SATIREMODELLE.nachtamt(() => 0).geometrie())).toBeGreaterThan(Math.max(...sitz));
  });

  it('alle siebzehn teilen sich ein Netz, dazu kommt nur der Wagen des Ministers', () => {
    const f = neu(), weg = vi.fn();
    f.zeichne(alle, blick());
    expect(netze(f)).toHaveLength(2);
    const [netz] = netze(f); netz.geometry.addEventListener('dispose', weg);
    f.zeichne(alle, blick({ uhr: 3 })); expect(netze(f)[0]).toBe(netz); expect(weg).not.toHaveBeenCalled();
    // Verschwindet eins, entsteht das Netz einmal neu, und das alte wird frei.
    const rest = alle.filter(b => b.name !== 'kreisverkehr'); f.zeichne(rest, blick());
    expect(weg).toHaveBeenCalledTimes(1); expect(netze(f).filter(x => x.visible)).toHaveLength(1);
    f.gibFrei(); expect(f.gruppe.children).toHaveLength(0);
  });

  it('auf Bauplätzen verschwinden sie, und der Sehstrahl trifft nur, was zu sehen ist', () => {
    const f = neu(), dort = alle.find(b => b.name === 'nachtamt')!.feld, x = dort % n, y = Math.floor(dort / n), strahl = new Ray(new Vector3(x, 9, y - 0.04), new Vector3(0, -1, 0));
    f.zeichne(alle, blick()); expect(f.unter(strahl, 99)).toBe(dort); expect(f.unter(strahl, 1)).toBe(-1); expect(f.lichter().some(l => l.x === x && l.z === y)).toBe(true);
    const vorher = netze(f)[0].geometry.attributes.position.count;
    f.zeichne(alle, blick({ weicht: feld => feld === dort }));
    expect(f.unter(strahl, 99)).toBe(-1); expect(netze(f)[0].geometry.attributes.position.count).toBeLessThan(vorher); expect(f.lichter().some(l => l.x === x && l.z === y)).toBe(false);
    f.zeichne(alle, blick()); expect(f.unter(strahl, 99)).toBe(dort);
  });

  it('der Minister fährt im Kreis, und steht die Uhr, steht er auch', () => {
    const f = neu(), feld = mitte, wagen = (): Vector3 => netze(f)[1].position.clone();
    f.zeichne([bild('kreisverkehr', feld)], blick({ uhr: 2 })); const a = wagen(); f.zeichne([bild('kreisverkehr', feld)], blick({ uhr: 2 })); expect(wagen().equals(a)).toBe(true);
    for (const uhr of [3, 5, 8]) { f.zeichne([bild('kreisverkehr', feld)], blick({ uhr })); const w = wagen(); expect(w.distanceTo(a)).toBeGreaterThan(0.05); expect(Math.hypot(w.x - 30, w.z - 30)).toBeCloseTo(0.3); }
  });
});

describe('Umzüge auf der Karte', () => {
  const karte = neuesSpiel(7).karte(), relief = new Relief(karte), n = karte.breite, feld = 40 * n + 30;
  const zug = (form: Umzug['form'], breit = 1, verein: Vereinsart = 'woanders'): Umzug => ({ verein, form, felder: Array.from({ length: breit }, (_, i) => feld + i) });
  const lage = (zustimmung: number): Parameters<typeof aufzuege>[0] => ({ gebaeude: [{ typ: 'sitz', x: 16, y: 33 }], staat: { zustimmung, unruhe: false } }) as never;
  const alle: [Umzug['form'], number][] = [['kreis', 1], ['schlange', 1], ['schlange', 3], ['schlange', 5], ['stand', 1]];
  /** Zeichnet einen Umzug und gibt die Orte aller Oberkörper zurück */
  const zeichne = (l: Leben, a: readonly Aufzug[], uhr: number, nacht = 0): string[] => {
    l.zeichne([], [], 0, 0, a, uhr, nacht, 1);
    const m = new Matrix4(), v = new Vector3(), r: string[] = [];
    for (const o of l.gruppe.children) if (o instanceof InstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); r.push(v.setFromMatrixPosition(m).toArray().map(x => x.toFixed(4)).join()); }
    return r;
  };

  it('höchstens 24 Leute mal Grafikstufe', () => {
    for (const [form, breit] of alle) for (const { leben } of Object.values(STUFEN)) {
      const [a] = aufzuege(lage(80), karte, zug(form, breit), leben, () => false);
      expect(a.zahl, `${form} ${breit}`).toBeLessThanOrEqual(24 * leben); expect(a.zahl).toBeGreaterThan(4); expect(a.zahl).toBe(Math.round(umzugsgroesse(form, breit) * leben));
    }
  });

  it('nie neben echten Demonstranten und nie auf Bauplätzen', () => {
    const nah: Umzug = { verein: 'geradelinie', form: 'stand', felder: [32 * n + 13] };
    expect(aufzuege(lage(80), karte, nah, 1, () => false).map(a => a.form)).toEqual(['stand']);
    expect(aufzuege(lage(30), karte, nah, 1, () => false).map(a => a.form)).toEqual(['menge']);
    expect(aufzuege(lage(30), karte, zug('kreis'), 1, () => false).map(a => a.form)).toEqual(['menge', 'kreis']);
    expect(aufzuege(lage(80), karte, zug('schlange', 3), 1, f => f === feld + 2)).toEqual([]);
    expect(aufzuege(lage(80), karte, null, 1, () => false)).toEqual([]);
  });

  it('jeder bleibt auf den Feldern des Umzugs und geht nicht durch die Zeit verloren', () => {
    for (const [form, breit] of alle) {
      const l = new Leben(relief, '#c0392b'), u = zug(form, breit), a = aufzuege(lage(80), karte, u, 1, () => false);
      for (const uhr of [0, 2, 7.3, 91]) for (const ort of zeichne(l, a, uhr)) {
        const [x, , y] = ort.split(',').map(Number);
        expect(x, `${form} ${breit}`).toBeGreaterThan(u.felder[0] % n - 0.56); expect(x).toBeLessThan(u.felder[0] % n + breit - 0.44); expect(Math.abs(y - 40), `${form} ${breit}`).toBeLessThan(0.56);
      }
    }
  });

  it('steht die Uhr, stehen alle still, sonst geht es rund', () => {
    for (const [form, breit] of alle) {
      const l = new Leben(relief, '#c0392b'), a = aufzuege(lage(80), karte, zug(form, breit), 1, () => false), erst = zeichne(l, a, 2);
      expect(erst.length).toBeGreaterThan(12); expect(zeichne(l, a, 2)).toEqual(erst); expect(zeichne(l, a, 3.1)).not.toEqual(erst);
    }
  });

  it('nachts gehen Laternen an, vor dem Regierungssitz nicht', () => {
    for (const [form, breit] of alle) {
      const l = new Leben(relief, '#c0392b'), a = aufzuege(lage(80), karte, zug(form, breit), 1, () => false), tags = zeichne(l, a, 2).length;
      expect(l.lichter(), form).toEqual([]);
      expect(zeichne(l, a, 2, 1).length, form).toBeGreaterThan(tags); expect(l.lichter(), form).toHaveLength(breit);
    }
    const l = new Leben(relief, '#c0392b'), ernst = aufzuege(lage(20), karte, null, 1, () => false);
    expect(zeichne(l, ernst, 2, 1)).toEqual(zeichne(l, ernst, 2)); expect(l.lichter()).toEqual([]);
  });

  it('ein Stand ist ein Einzelstück und verschwindet mit dem Umzug', () => {
    const l = new Leben(relief, '#c0392b'), staende = (): Mesh[] => l.gruppe.children.filter((o): o is Mesh => o instanceof Mesh && !(o instanceof InstancedMesh)), weg = vi.fn();
    for (const v of ['apothekerin', 'freiesamt'] as const) { zeichne(l, aufzuege(lage(80), karte, zug('stand', 1, v), 1, () => false), 2); expect(staende()).toHaveLength(1); }
    staende()[0].geometry.addEventListener('dispose', weg);
    zeichne(l, aufzuege(lage(80), karte, zug('stand', 1, 'freiesamt'), 1, () => false), 3); expect(weg).not.toHaveBeenCalled();
    expect(zeichne(l, [], 3)).toEqual([]); expect(staende()).toHaveLength(0); expect(weg).toHaveBeenCalledTimes(1);
  });
});
