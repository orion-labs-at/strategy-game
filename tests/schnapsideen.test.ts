import { beforeEach, describe, expect, it } from 'vitest';
import {
  alsText, ausText, biergaerten, fuehreAus, jahreswetter, kommtAn, landesanteil, laufendeAusgaben, monat, nachspielIn, neuePartie, profilVon, rakete, riesenzwerg, schnapsfolgen, schnapsProblem, schnapstermin, schritt, STAEDTE,
  type Partie, type Staat,
} from '../src/logik';
import { faeden, warum, zeitleiste } from '../src/lagesicht';
import { neuesSpiel, type Spiel } from '../src/schnittstelle';
import { entscheidungen, schnapsansicht } from '../src/weltsicht';
import { ereigniswerte } from '../src/werte/ereignisse';
import { GRUPPENLISTE, STIMMUNG } from '../src/werte/politik';
import { ideeZu, SCHNAPSIDEEN, SCHNAPSLISTE, SCHNAPSREGEL as R, schnapswerte, type Schnapsidee } from '../src/werte/schnapsideen';
import { AUSGABEN } from '../src/werte/steuern';
import { aktengrund } from '../src/werte/themen';
import { WARENLISTE } from '../src/werte/waren';

const MONAT = 96;
const land = (w: number): Partie => neuePartie(w, profilVon('westdeutschland'), 'land');
/** Stellt die Uhr, ohne das Land rechnen zu lassen */
const stelle = (p: Partie, m: number): void => { p.takt = m * MONAT; };
const reich = (s: Staat): Staat => { s.geld = 5000; for (const w of WARENLISTE) s.vorrat[w] = 500; return s; };
const kopie = (p: Partie): Partie => { const e = ausText(alsText(p)); if (!e.ok) throw new Error(e.grund); return e.partie; };
const erlasse = (p: Partie, was: Schnapsidee): void => { expect(fuehreAus(p, 0, { art: 'schnapsidee', was }), was).toEqual({ ok: true }); };
const grund = (p: Partie, was: Schnapsidee): string => { const e = fuehreAus(p, 0, { art: 'schnapsidee', was }); return e.ok ? '' : e.grund; };
/** Spielt, bis das Nachspiel auf dem Tisch liegt. Was sonst kommt, bekommt die erste Antwort. */
function bisNachspiel(p: Partie, jeMonat?: (p: Partie) => void): void {
  const [s] = p.staaten;
  for (let i = 0; i < 14 * MONAT; i++) {
    schritt(p);
    if (s.ereignis && ideeZu(s.ereignis.art)) return;
    if (s.ereignis) fuehreAus(p, 0, { art: 'entscheide', wahl: 0 });
    if (p.takt % MONAT === 0) jeMonat?.(p);
  }
  throw new Error('Das Nachspiel kam nicht.');
}
/** Erstes Land, in dessen erstem Jahr der Sommer so wird */
const sommerland = (sommer: ReturnType<typeof jahreswetter>['sommer']): Partie => { for (let w = 1; w < 200; w++) { const p = land(w); if (jahreswetter(p, 0).sommer === sommer) return p; } throw new Error(sommer); };

let p: Partie, s: Staat;
beforeEach(() => { p = land(3); [s] = p.staaten; stelle(p, R.ab); });

describe('Schnapsideen erlassen', () => {
  it('gibt es zehn, sechs lustige und vier verrückte, jede mit Rat und Nachspiel', () => {
    expect(SCHNAPSLISTE.map(x => schnapswerte(x).gruppe).sort()).toEqual([...Array<string>(6).fill('lustig'), ...Array<string>(4).fill('verrueckt')]);
    const nachspiele = SCHNAPSLISTE.flatMap(x => schnapswerte(x).nachspiele);
    expect(new Set(nachspiele).size).toBe(nachspiele.length);
    for (const x of SCHNAPSLISTE) {
      const w = schnapswerte(x);
      expect(w.rat.length, x).toBeGreaterThan(20);
      expect(w.nachspiele.length > 1, x).toBe(!!w.bedingung);
      for (const n of w.nachspiele) { expect(ideeZu(n)).toBe(x); expect(ereigniswerte(n)).toMatchObject({ umfang: 'land', reift: null }); }
    }
  });

  it.each(SCHNAPSLISTE)('%s: Was auf der Karte steht, geschieht', was => {
    reich(s);
    const karte = schnapsansicht(p)!.gruppen.flatMap(g => g.karten).find(k => k.nr === was)!, f = schnapsfolgen(p, was), geld = s.geld, vorrat = { ...s.vorrat }, texte = karte.folgen.map(x => x.text).join(' | '), m = monat(p);
    expect(karte).toMatchObject({ grund: null, stand: 'offen', war: null });
    erlasse(p, was);
    expect(s.geld).toBe(geld + (f.geld ?? 0));
    if (f.geld) expect(texte).toContain(`${-f.geld} Geld`);
    for (const w of WARENLISTE) expect(s.vorrat[w], w).toBe(vorrat[w] + (f.vorrat?.[w] ?? 0));
    for (const n of Object.values(f.vorrat ?? {})) expect(texte).toContain(String(Math.abs(n)));
    // Jede Gruppe in jedem Bezirk nennt die Idee als Ursache, mit genau der Zahl von der Karte.
    for (const g of GRUPPENLISTE) {
      const n = f.stimmung?.[g] ?? 0;
      for (const b of s.bezirke) expect(b.nachhall.find(x => x.text === aktengrund(schnapswerte(was).titel))!.wert[g] ?? 0, g).toBeCloseTo(kommtAn(s, n));
      if (n) expect(texte).toMatch(new RegExp(`[+−]${Math.abs(n)}\\b`));
    }
    expect(s.sonder).toEqual(f.tempo ? [{ mehr: f.tempo.mehr, bis: m + f.tempo.monate, text: schnapswerte(was).titel }] : []);
    if (f.tempo) expect(texte).toContain(`${Math.round(-f.tempo.mehr * 100)} %`);
    expect(s.nachwirkung.map(x => [x.text, x.geld, x.bis - x.ab])).toEqual(f.laufend ? [[schnapswerte(was).titel, f.laufend.geld, f.laufend.monate]] : []);
    if (f.laufend) expect(texte).toContain(String(f.laufend.monate));
    expect(s.nachspiel.map(x => x.ab - m)).toEqual([karte.nachspielIn]);
    // Zeitung und Chronik wissen davon, die Karte zeigt jetzt, dass sie läuft.
    expect(JSON.stringify(s.politik)).toContain(schnapswerte(was).schlagzeile);
    expect(p.chronik.at(-1)!.text).toContain(schnapswerte(was).titel);
    // Die Stimmungsliste nennt sie bei der Gruppe, die sie am meisten bewegt.
    const staerkste = [...GRUPPENLISTE].sort((a, b) => Math.abs(f.stimmung?.[b] ?? 0) - Math.abs(f.stimmung?.[a] ?? 0))[0];
    expect(s.politik.gruende[staerkste].map(([t]) => t)).toContain(aktengrund(schnapswerte(was).titel));
    expect(schnapsansicht(p)!.laeuft).toMatchObject({ nr: was, wartet: false });
  });

  it('verrät auf der Karte, wann das Nachspiel kommt, aber nicht was', () => {
    const texte = JSON.stringify(schnapsansicht(p));
    for (const x of SCHNAPSLISTE) for (const n of schnapswerte(x).nachspiele) expect(texte).not.toContain(ereigniswerte(n).titel);
    expect(schnapsansicht(p)!.gruppen.flatMap(g => g.karten).every(k => k.nachspielIn >= 4 && !k.folgen.some(f => f.text.includes('Nachspiel')))).toBe(true);
  });

  it('geht erst ab dem vierten Monat, und nur mit genug Geld und Ware', () => {
    stelle(p, R.ab - 1);
    expect(grund(reich(s) && p, 'bierpreis')).toBe('Das Kabinett ist noch nüchtern. Die erste Schnapsidee geht im April 1950.');
    stelle(p, R.ab);
    s.geld = 10;
    expect(grund(p, 'mond')).toMatch(/fehl/);
    s.geld = 500; s.vorrat.stahl = 0;
    expect(grund(p, 'mond')).toMatch(/Stahl/);
    expect(s.schnaps).toBeUndefined();
    expect(s.geld).toBe(500);
    expect(grund(p, 'quatsch' as Schnapsidee)).not.toBe('');
  });

  it('läuft nur eine zugleich, danach ist Ruhe, und keine geht zweimal', () => {
    reich(s);
    erlasse(p, 'kuh');
    expect(grund(p, 'kuh')).toBe('Das läuft gerade.');
    expect(grund(p, 'montag')).toContain('„Eine Kuh wird Ministerin“');
    bisNachspiel(p);
    expect(grund(p, 'montag')).toMatch(/Nachspiel .* Antwort/);
    fuehreAus(p, 0, { art: 'entscheide', wahl: 1 });
    const ende = monat(p);
    expect(grund(p, 'montag')).toBe(`Das Kabinett muss erst wieder nüchtern werden. Die nächste geht in ${R.ruhe} Monaten.`);
    stelle(p, ende + R.ruhe);
    reich(s);
    expect(grund(p, 'kuh')).toBe('Das hatten wir schon. Jede Schnapsidee geht nur einmal.');
    erlasse(p, 'montag');
    // Von Idee zu Idee vergeht im Schnitt etwa ein halbes Jahr.
    const abstand = SCHNAPSLISTE.map(x => { stelle(p, 3); return nachspielIn(p, x) + 1 + R.ruhe; });
    expect(abstand.reduce((a, b) => a + b, 0) / abstand.length).toBeGreaterThan(5.9);
  });

  it('bleiben Spaß: Auch die zwei nützlichsten bringen vor der Wahl höchstens etwa zwei Punkte', () => {
    type Laune = Partial<Record<(typeof GRUPPENLISTE)[number], number>>;
    const anteil = GRUPPENLISTE.map(g => landesanteil(s, g));
    /** Punkte Zustimmung im Land, nachdem es so viele Monate verblasst ist */
    const punkte = (x: Laune = {}, monate = 0): number => GRUPPENLISTE.reduce((n, g, i) => n + anteil[i] * (x[g] ?? 0) * ((x[g] ?? 0) > 0 ? STIMMUNG.antwortGut : STIMMUNG.antwortSchlecht) ** monate, 0);
    const ideen = SCHNAPSLISTE.map(was => ({ was, sofort: schnapswerte(was).folgen.stimmung, antworten: schnapswerte(was).nachspiele.flatMap(n => ereigniswerte(n).wahlen) }));
    for (const x of ideen) {
      expect(punkte(x.sofort), x.was).toBeLessThan(1.2);
      for (const { name, folgen: f } of x.antworten) expect(punkte(f.stimmung) + punkte(f.hier) / 6 + (f.geld ?? 0) / 50, name).toBeLessThan(1.9);
    }
    // Die beste Reihenfolge: Eine Idee geht kurz vor der Wahl, zwei Monate nach dem Nachspiel einer anderen. Der Mond kostet dafür 120 Geld, 16 Stahl und das Schulgesetz und ist einzeln gemessen. Über ganze Partien gemessen bleiben von 2,4 hier etwa 1,9.
    for (const a of ideen) for (const b of ideen) if (a !== b && a.was !== 'mond') for (const { name, folgen: f } of a.antworten) {
      const seither = a.was === 'wetter' ? 9 : 2; // Sein Nachspiel kommt immer im September, gewählt wird im Juli.
      expect(punkte(a.sofort, seither + 4) + punkte(f.stimmung, seither) + punkte(f.hier, seither) / 6 + punkte(b.sofort), `${a.was}, ${name}, dann ${b.was}`).toBeLessThan(2.5);
    }
  });

  it('lehnen Unbekanntes ab, auch wenn jedes Objekt den Namen kennt', () => {
    for (const was of ['', 'freibier', 'toString', 'constructor']) expect(grund(reich(s) && p, was as Schnapsidee), was).toBe('Auf diese Idee ist noch niemand gekommen.');
    expect(s.schnaps).toBeUndefined();
  });

  it('gibt es im Testlauf Europa nicht', () => {
    const e = neuePartie(5, undefined, 'europa');
    expect(fuehreAus(e, 0, { art: 'schnapsidee', was: 'bierpreis' })).toMatchObject({ ok: false, grund: expect.stringContaining('Westdeutschland') });
    expect(schnapsansicht(e)).toBeNull();
  });
});

describe('Nachspiele', () => {
  it.each(SCHNAPSLISTE)('%s: kommt rechtzeitig, und jede Antwort geht', was => {
    reich(s);
    erlasse(p, was);
    const geplant = monat(p) + nachspielIn(p, was);
    let versprochen = 0;
    bisNachspiel(p, q => { versprochen = schnapstermin(q, q.staaten[0])!; });
    const m = monat(p), lauf = s.schnaps![0];
    expect(m).toBeGreaterThanOrEqual(geplant);
    // Liegt schon etwas anderes auf dem Tisch, darf es warten, aber nicht ewig. Der letzte Hinweis stimmt.
    expect(m).toBeLessThanOrEqual(geplant + 5);
    expect(versprochen).toBe(m);
    expect(lauf).toMatchObject({ was, da: m, nach: s.ereignis!.art });
    expect(entscheidungen(p).find(e => e.art === 'ereignis')!.erinnerung).toContain(schnapswerte(was).titel.replace(/\.$/, ''));
    reich(s);
    for (const wahl of [0, 1, 2]) {
      const q = kopie(p), t = q.staaten[0], w = ereigniswerte(lauf.nach!).wahlen[wahl];
      expect(fuehreAus(q, 0, { art: 'entscheide', wahl }), w.name).toEqual({ ok: true });
      expect(t.schnaps![0]).toMatchObject({ ende: m, wahl });
      expect(t.geld - s.geld).toBe((w.folgen as { geld?: number }).geld ?? 0);
      expect(JSON.stringify(t.politik)).toContain(w.schlagzeile);
      expect(schnapsansicht(q)!.gruppen.flatMap(g => g.karten).find(k => k.nr === was)).toMatchObject({ stand: 'vorbei', war: expect.stringContaining(w.name.replace(/[„“]/g, '')) });
      expect(kopie(q).staaten[0].schnaps).toEqual(t.schnaps);
    }
    // Ohne Antwort gilt die erste. Sie geht auch mit leerer Kasse.
    s.geld = 0; for (const w of WARENLISTE) s.vorrat[w] = 0;
    for (let i = 0; i < 5 * MONAT && lauf.ende === undefined; i++) schritt(p);
    expect(lauf).toMatchObject({ wahl: 0 });
  });

  it('Mond: Mit neuen Schulen für alle fliegt die Rakete, ohne landet sie im Rhein. Es zählt der Tag des Starts.', () => {
    const karte = (q: Partie) => schnapsansicht(q)!.gruppen[1].karten.find(k => k.nr === 'mond')!;
    expect(karte(p).bedingung).toEqual({ text: SCHNAPSIDEEN.mond.bedingung, heute: 'Zurzeit gilt es nicht.' });
    reich(s);
    erlasse(p, 'mond');
    const mit = kopie(p);
    expect(rakete(p, s)).toMatchObject({ stadt: 'Köln', gestartet: false, fliegt: false, seit: 3, start: 8 });
    bisNachspiel(p);
    expect(s.ereignis!.art).toBe('rheinlandung');
    expect(rakete(p, s)).toMatchObject({ gestartet: true, fliegt: false, start: monat(p), geborgen: false });
    // Das Gesetz kommt erst, wenn der Start schon angekündigt ist.
    const t = mit.staaten[0];
    bisNachspiel(mit, () => { if (t.naht && ideeZu(t.naht.art) === 'mond') t.politik.gesetze.schule = 1; });
    expect(t.ereignis!.art).toBe('mondflug');
    expect(rakete(mit, t)).toMatchObject({ gestartet: true, fliegt: true });
    expect(karte(mit).bedingung!.heute).toBe('Zurzeit gilt es.');
    // Was danach mit dem Gesetz geschieht, holt sie nicht wieder herunter.
    t.politik.gesetze.schule = 0;
    expect(rakete(mit, t)!.fliegt).toBe(true);
    fuehreAus(p, 0, { art: 'entscheide', wahl: 1 });
    expect(rakete(p, s)!.geborgen).toBe(s.schnaps![0].wahl === 1);
    // Das Gerüst bleibt noch kurz stehen. Wer nach dem Flug noch eine bestellt, behält es.
    expect(rakete(p, s)).toMatchObject({ geruest: true, zweite: null, ausflug: false });
    stelle(p, monat(p) + 2);
    expect(rakete(p, s)!.geruest).toBe(false);
    reich(t);
    fuehreAus(mit, 0, { art: 'entscheide', wahl: 2 });
    const zweite = monat(mit);
    stelle(mit, zweite + 9);
    expect(rakete(mit, t)).toMatchObject({ geruest: true, zweite, ausflug: false });
  });

  it.each([['schoen', 'bilderbuchsommer'], ['trocken', 'regenmacher'], ['nass', 'suendenbock']] as const)('Wetter: Ein Sommer, der %s ist, endet als %s', (sommer, art) => {
    p = sommerland(sommer); [s] = p.staaten;
    stelle(p, R.ab); reich(s);
    erlasse(p, 'wetter');
    expect(s.nachspiel.at(-1)!.ab).toBe(8);
    bisNachspiel(p);
    expect(s.ereignis!.art).toBe(art);
    expect(monat(p) % 12).toBeGreaterThanOrEqual(8);
  });

  it('Wetter: Das Ministerium gibt es nur von Januar bis Mai, und bezahlt wird es bis September', () => {
    reich(s);
    for (let m = 3; m < 15; m++) { stelle(p, m); expect(schnapsProblem(p, s, 'wetter')?.includes('Januar bis Mai') ?? false, String(m)).toBe(m % 12 > 4); }
    stelle(p, 12);
    expect(schnapsfolgen(p, 'wetter')).toMatchObject({ laufend: { monate: 8 }, danach: { monate: 8 } });
    stelle(p, 16);
    expect(schnapsfolgen(p, 'wetter')).toMatchObject({ laufend: { monate: 4 }, danach: { monate: 4 } });
  });
});

describe('Schnapsideen auf der Karte und in den Büchern', () => {
  it('„Warum“ nennt die Idee, wenn sie das ganze Land bewegt', () => {
    erlasse(p, 'launesteuer');
    expect(warum(p, 'stimmung').zeilen.find(z => z.text.includes(SCHNAPSIDEEN.launesteuer.titel))).toMatchObject({ gut: false });
  });

  it('Der große Zwerg steht vom Nachspiel an in einer Stadt, bis er abgetragen wird', () => {
    reich(s);
    erlasse(p, 'gartenzwerge');
    expect(riesenzwerg(p, s)).toBeNull();
    bisNachspiel(p);
    const z = riesenzwerg(p, s)!, akte = entscheidungen(p).find(e => e.art === 'ereignis')!;
    expect(akte.text).toContain(z.stadt);
    expect(STAEDTE.find(c => c.name === z.stadt)!.feld).toBe(z.feld);
    const [stehen, stock, weg] = [0, 1, 2].map(wahl => { const q = kopie(p); reich(q.staaten[0]); fuehreAus(q, 0, { art: 'entscheide', wahl }); stelle(q, monat(q) + 9); return riesenzwerg(q, q.staaten[0]); });
    expect(stehen).toEqual({ ...z, rathausHoeher: false });
    expect(stock).toEqual({ ...z, rathausHoeher: true });
    expect(weg).toBeNull();
  });

  it('Biergärten stehen, solange die Bierpreisbremse läuft, und die Akte weiß, wo etwas zu sehen ist', () => {
    reich(s);
    erlasse(p, 'bierpreis');
    expect(biergaerten(s).map(b => b.stadt)).toEqual(['Köln', 'München', 'Hamburg']);
    for (const b of biergaerten(s)) expect(STAEDTE.find(c => c.name === b.stadt)!.feld).toBe(b.feld);
    bisNachspiel(p);
    expect(biergaerten(s)).toHaveLength(3);
    expect(entscheidungen(p).find(e => e.art === 'ereignis')!.schauplatz).toBe('biergarten');
    fuehreAus(p, 0, { art: 'entscheide', wahl: 0 });
    expect(biergaerten(s)).toEqual([]);
  });

  it('Einnahmen aus einem Beschluss stehen bei den Einnahmen, und die Bilanz bleibt richtig', () => {
    const spiel = neuesSpiel(3);
    for (let i = 0; i < 3 * MONAT; i++) spiel.vergehe(0.25);
    const vorher = spiel.politik().haushalt;
    expect(spiel.befehl({ art: 'schnapsidee', was: 'launesteuer' })).toEqual({ ok: true });
    for (let i = 0; i < MONAT / 2; i++) spiel.vergehe(0.25);
    const q = ausText(spiel.speichern());
    if (!q.ok) throw new Error(q.grund);
    for (let i = 0; i < MONAT && !(laufendeAusgaben(q.partie, q.partie.staaten[0]).raten < 0); i++) schritt(q.partie);
    const e = neuesSpiel(3);
    expect(e.laden(alsText(q.partie))).toEqual({ ok: true });
    const { einnahmen, ausgaben } = e.politik().haushalt, name = 'Aus Beschlüssen';
    expect(einnahmen.find(x => x.name === name)!.geld).toBeCloseTo(SCHNAPSIDEEN.launesteuer.folgen.laufend.geld);
    expect(ausgaben.some(x => x.geld < 0)).toBe(false);
    expect(vorher.einnahmen.some(x => x.name === name)).toBe(false);
    expect(warum(q.partie, 'geld').zeilen.find(x => x.text === AUSGABEN.raten.name)).toMatchObject({ gut: true, hilft: null });
    expect(zeitleiste(q.partie).map(x => x.titel)).toEqual(expect.arrayContaining([`Letzte Einnahme: ${SCHNAPSIDEEN.launesteuer.titel}`, `Nachspiel: ${SCHNAPSIDEEN.launesteuer.titel}`]));
    expect(faeden(q.partie).join(' ')).toContain('Schnapsidee');
  });
});

describe('Spielstand mit und ohne Schnapsideen', () => {
  it('lässt sich mitten drin speichern und geht danach genauso weiter', () => {
    reich(s);
    erlasse(p, 'wetter');
    for (let i = 0; i < 200; i++) schritt(p);
    const q = kopie(p);
    expect(alsText(q)).toBe(alsText(p));
    bisNachspiel(p); bisNachspiel(q);
    expect(alsText(q)).toBe(alsText(p));
    const r = kopie(p);
    for (const x of [p, r]) { fuehreAus(x, 0, { art: 'entscheide', wahl: 1 }); for (let i = 0; i < 100; i++) schritt(x); }
    expect(alsText(r)).toBe(alsText(p));
  });

  it('lehnt verbogene Stände ab', () => {
    reich(s);
    erlasse(p, 'mond');
    const kaputt = (f: (x: NonNullable<Staat['schnaps']>, t: Staat) => void): boolean => { const q = JSON.parse(JSON.stringify(p)) as Partie; f(q.staaten[0].schnaps!, q.staaten[0]); return !ausText(alsText(q)).ok; };
    expect(kaputt(() => {})).toBe(false);
    expect(kaputt(x => { x[0].was = 'quatsch' as Schnapsidee; })).toBe(true);
    expect(kaputt(x => { x.push({ ...x[0] }); })).toBe(true);
    expect(kaputt(x => { x[0].ende = 5; })).toBe(true);
    expect(kaputt(x => { x[0].da = 5; x[0].nach = 'senfstreit'; x[0].bezirk = 0; })).toBe(true);
    expect(kaputt((_, t) => { t.nachspiel = []; })).toBe(true);
    expect(kaputt((_, t) => { (t as { schnaps: unknown }).schnaps = 'viel'; })).toBe(true);
  });

  it('Wer keine nutzt, spielt dieselbe Partie. Ansehen ändert nichts, und alte Stände laden', () => {
    const spiel: Spiel = neuesSpiel(11), still: Spiel = neuesSpiel(11);
    for (let i = 0; i < 7 * MONAT; i++) { spiel.vergehe(0.25); still.vergehe(0.25); if (i % 24 === 0) { spiel.schnapsideen(); spiel.schnapslage(); } }
    expect(spiel.speichern()).toBe(still.speichern());
    expect(spiel.speichern()).not.toContain('schnaps');
    expect(spiel.schnapslage()).toEqual({ laeuft: null, zwerg: null, rakete: null, biergaerten: [] });
    expect(neuesSpiel(1).laden(spiel.speichern())).toEqual({ ok: true });
  });
});
