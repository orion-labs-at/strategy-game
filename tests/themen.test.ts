import { describe, expect, it } from 'vitest';
import {
  aktenrat, alsText, antworttreue, ausText, feldzugVon, freiePlaetze, fuehreAus, fuersprache, istSitzung, istThema, kriegszeit, ministerVon, monat, schritt, schritteProMonat, themenplan, vertretungen, type Aktion, type Partie, type Staat,
} from '../src/logik';
import { amtszeit } from '../src/amtszeitsicht';
import { kabinett } from '../src/kabinettsicht';
import { entscheidungen } from '../src/weltsicht';
import { AMTSTHEMEN, THEMENPLAN, type Amtsthema } from '../src/werte/amtszeit';
import { EREIGNISREGEL, EREIGNISSE, ereigniswerte, type Ereignisart } from '../src/werte/ereignisse';
import { aktenamt, AMTLISTE, BERICHT, KUCHENHALTUNG, MINISTER, MINISTERLISTE, REGLER, SITZUNG, type Amt, type MinisterNr } from '../src/werte/kabinett';
import { amtsgeschaefte, regiere, westpartie, type Weise } from './amtszeithilfen';

const JE = schritteProMonat(westpartie(1));
/** Startwert 2 gewinnt die erste Wahl in Monat 30 mit großem Abstand. */
const NACH_DEM_SIEG = alsText(regiere(westpartie(2), 'KB', 30 + 1 / JE));
const lade = (text: string): Partie => { const e = ausText(text); if (!e.ok) throw new Error(e.grund); return e.partie; };
const gewonnen = (): [Partie, Staat] => { const p = lade(NACH_DEM_SIEG); return [p, p.staaten[0]]; };
const mach = (p: Partie, a: Aktion): string | null => { const e = fuehreAus(p, 0, a); return e.ok ? null : e.grund; };
/** Lässt Monate vergehen, ohne zu regieren. An Geld und Material soll es nicht liegen. */
const warte = (p: Partie, monate: number, danach: () => void = () => {}): void => { const [s] = p.staaten; for (let i = 0; i < monate * JE && !p.ende; i++) { s.geld = Math.max(s.geld, 500); for (const w of ['nahrung', 'gueter'] as const) s.vorrat[w] = Math.max(s.vorrat[w], 300); schritt(p); danach(); } };
/** Kündigt eine Akte für den nächsten Monatswechsel an, als hätte sie sich selbst angebahnt */
const kuendigeAn = (p: Partie, art: Ereignisart): void => { const [s] = p.staaten; s.ereignis = null; s.naht = { art, bezirk: 0, ort: 'Köln', weil: [], ab: monat(p) + 2 }; };
/** Bis dahin kommt keine große Frage und keine Akte dazwischen. */
const ruhe = (s: Staat): void => { s.naht = null; s.nachspiel = []; s.ereignisAb = 999; for (const was of AMTSTHEMEN) if (!s.amtszeit!.themen.some(t => t.was === was)) s.amtszeit!.themen.push({ was, ab: 30, wahl: 0, da: 30 }); };

interface Lauf { p: Partie; s: Staat; liste: { monat: number; art: Ereignisart; sitzung: boolean; frei: boolean }[] }
/** Eine ganze zweite Amtszeit: was an dich ging und wann */
function lauf(startwert: number, weise: Weise, mitreden: keyof typeof REGLER = 'normal'): Lauf | null {
  const p = regiere(westpartie(startwert), weise, 30 + 1 / JE), [s] = p.staaten, liste: Lauf['liste'] = [];
  if (!s.amtszeit) return null;
  mach(p, { art: 'mitreden', wie: mitreden });
  let alt: Staat['ereignis'] = null;
  while (p.takt < 77.9 * JE && !p.ende) {
    if (s.ereignis && s.ereignis !== alt) { const amt = aktenamt(s.ereignis.art)?.amt; liste.push({ monat: monat(p), art: s.ereignis.art, sitzung: istSitzung(s), frei: !!amt && !ministerVon(s, amt) }); }
    alt = s.ereignis;
    if (p.takt % JE === 1) amtsgeschaefte(p, weise);
    schritt(p);
  }
  return { p, s, liste };
}

describe('Die drei großen Fragen', () => {
  it('kommen in jeder Partie genau einmal, immer zu dir, die Armee rechtzeitig und keine kurz vor der Wahl, und daneben bleibt es ruhig', () => {
    let laeufe = 0;
    const reihenfolgen = new Set<string>();
    for (let i = 0; i < 16; i++) {
      const wert = 30_011 + 613 * i, wie = i % 4 === 3 ? 'wenig' : 'normal', l = lauf(wert, i % 2 ? 'K' : 'KB', wie);
      if (!l || l.p.ende) continue;
      laeufe++;
      const { s, liste } = l, wo = `${wert} ${wie}: ${liste.map(x => `${x.monat} ${x.art}`).join(', ')}`, themen = liste.filter(x => istThema(x.art)), sonst = liste.filter(x => !istThema(x.art) && !x.frei);
      expect([...new Set(themen.map(x => x.art))].sort(), wo).toEqual([...AMTSTHEMEN].sort());
      expect(themen, wo).toHaveLength(3);
      expect(sonst.length, wo).toBeLessThanOrEqual(REGLER[wie].dazu);
      const { fenster, vorDerWahl } = THEMENPLAN;
      themen.forEach((x, n) => {
        const nach = x.monat - 30;
        expect(nach, wo).toBeGreaterThan(fenster[n].ab);
        // Ein Radioduell oder eine offene Akte darf höchstens ein paar Wochen aufhalten.
        expect(nach, wo).toBeLessThanOrEqual(fenster[n].bis + 4);
        expect(x.monat, wo).toBeLessThan(s.politik.wahl - vorDerWahl);
      });
      expect(themen.find(x => x.art === 'armee')!.monat, wo).toBeLessThanOrEqual(30 + 21);
      expect(s.amtszeit!.themen.every(t => t.wahl !== undefined && t.da! > t.ab), wo).toBe(true);
      expect(amtszeit(l.p)!.themenOffen).toBe(0);
      reihenfolgen.add(themen.map(x => x.art).join());
    }
    expect(laeufe).toBeGreaterThan(9);
    expect(reihenfolgen.size).toBeGreaterThan(1);
  }, 120_000);

  it('folgen aus der Lage: viele Stellen den Zuzug, eine volle Kasse den Aufschwung, und im zweiten Fenster kommt immer die Armee', () => {
    const [p, s] = gewonnen(), [erstes, zweites] = THEMENPLAN.fenster, bei = (nach: number) => { p.takt = (30 + nach) * JE; return themenplan(p, s); };
    s.geld = 500; s.hunger = s.kaelte = 0;
    expect(bei(erstes.ab - 1)!.jetzt).toBe(false);
    const plan = bei(erstes.ab)!;
    expect(plan.jetzt).toBe(true);
    s.amtszeit!.themen.push({ was: plan.was === 'armee' ? 'zuzug' : plan.was, ab: 34 });
    expect(bei(zweites.ab - 1)).toMatchObject({ was: 'armee', jetzt: false });
    expect(bei(zweites.ab)).toMatchObject({ was: 'armee', jetzt: true });
    s.amtszeit!.themen.push({ was: 'armee', ab: 46 });
    expect(bei(THEMENPLAN.fenster[2].bis)!.jetzt).toBe(true);
    // Wo gehungert wird, bleibt der Kuchen in der Küche.
    s.hunger = 0.5;
    expect(bei(THEMENPLAN.fenster[2].bis)?.was).not.toBe('aufschwung');
    s.hunger = 0;
    expect(bei(s.politik.wahl - 30 - THEMENPLAN.vorDerWahl)).toBeNull();
  });

  it('kommen aus einem alten Stand nur, solange noch Zeit ist', () => {
    const zahl = (erste: number) => { const [p, s] = gewonnen(); let n = 0; s.amtszeit!.erste = erste; for (let m = erste; m < s.politik.wahl; m++) { p.takt = m * JE; const plan = themenplan(p, s); if (plan?.jetzt) { s.amtszeit!.themen.push({ was: plan.was, ab: m }); n++; } } return n; };
    expect([30, 54, 55, 63, 67].map(zahl)).toEqual([3, 2, 1, 1, 0]);
  });

  it('warten, solange geschossen oder mobil gemacht wird, und es kommt auch sonst nichts dazu', () => {
    const [p, s] = gewonnen();
    p.takt = 34 * JE; s.naht = null; s.nachspiel = []; s.ereignisAb = 0;
    expect(themenplan(p, s)).not.toBeNull();
    expect(freiePlaetze(p, s, 35)).toBe(REGLER.normal.dazu);
    const vorlauf = (stufe: string) => { p.krieg = { vorlauf: { stufe } } as unknown as Partie['krieg']; };
    vorlauf('spannung');
    expect(kriegszeit(p)).toBe(false);
    for (const stufe of ['mobil', 'ultimatum']) { vorlauf(stufe); expect(feldzugVon(p)).toBeFalsy(); expect([kriegszeit(p), themenplan(p, s), freiePlaetze(p, s, 35)]).toEqual([true, null, 0]); }
    delete p.krieg;
    expect(themenplan(p, s)).not.toBeNull();
  });

  it('gelten mit der ersten Antwort, wenn du schweigst, auch bei „Wenig“, und niemand nimmt sie dir ab', () => {
    const [p, s] = gewonnen();
    mach(p, { art: 'mitreden', wie: 'wenig' });
    warte(p, 40, () => {
      const art = s.ereignis?.art ?? s.naht?.art;
      if (!art || !istThema(art)) return;
      expect(kabinett(p)!.akte).toMatchObject({ an: 'dir', aktion: null });
      expect(mach(p, { art: 'akte', an: 'minister' })).toBe('Das ist deine Frage. Die nimmt dir keiner ab.');
      if (s.ereignis?.art === 'armee') expect([aktenrat(s), fuersprache(s).liste]).toEqual([null, []]);
    });
    expect(s.amtszeit!.themen.map(t => t.wahl)).toEqual([0, 0, 0]);
    expect(s.amtszeit!.antworten).not.toHaveProperty('armee');
    expect(s.kabinett!.buch.filter(e => e.akte && istThema(e.akte.art))).toEqual([]);
  });

  it('sagen, warum sie jetzt kommen, und ohne Grund behaupten sie keinen', () => {
    const [p, s] = gewonnen(), e = (art: Amtsthema, weil: Staat['naht'] extends infer N ? NonNullable<N> extends { weil: infer W } ? W : never : never) => { s.ereignis = { art, bezirk: 0, ort: '', weil, bis: monat(p) + 2 }; return entscheidungen(p).find(x => x.art === 'ereignis')!; };
    expect(e('aufschwung', ['kasseVoll'])).toMatchObject({ text: EREIGNISSE.aufschwung.text, ursache: 'Warum jetzt: eine volle Staatskasse.' });
    expect(e('aufschwung', [])).toMatchObject({ text: EREIGNISSE.aufschwung.sonst, ursache: null });
    expect(e('zuzug', [])).toMatchObject({ text: EREIGNISSE.zuzug.sonst, ursache: null });
    expect(e('armee', [])).toMatchObject({ text: EREIGNISSE.armee.text, ursache: null });
  });

  it('fangen anders an, wenn die Lage dem Anfang widerspricht, mit denselben Antworten', () => {
    const [p, s] = gewonnen(), e = (art: Amtsthema, weil: ('werke' | 'aufbau' | 'gross' | 'kasseVoll')[]) => { s.ereignis = { art, bezirk: 0, ort: '', weil, bis: monat(p) + 2 }; return entscheidungen(p).find(x => x.art === 'ereignis')!; };
    const haeuser = Object.values(p.gebaeude).filter(g => g.typ === 'wohnhaus'), ohneArbeit = (n: number) => { for (const b of s.bezirke) b.einwohner = haeuser.length * 14 / s.bezirke.length * n; s.einwohner = s.bezirke.reduce((a, b) => a + b.einwohner, 0); };
    // Wo fast alle Arbeit haben, fehlen Leute. Wo viele keine haben, fehlen Gelernte.
    ohneArbeit(0.3);
    const voll = e('zuzug', ['werke', 'aufbau']);
    expect(voll.text).toBe(EREIGNISSE.zuzug.text);
    ohneArbeit(3);
    const viele = e('zuzug', ['werke', 'aufbau']);
    expect(viele.text).toBe(EREIGNISSE.zuzug.sonst);
    expect(viele.text).not.toMatch(/fehlen Leute|Bald nicht mehr/);
    expect(viele.wahlen.map(w => w.name)).toEqual(voll.wahlen.map(w => w.name));
    // Die Wirtschaft wächst, aber die Kasse ist leer: Dann ist nichts übrig, und niemand behauptet es.
    s.geld = 30;
    expect(e('aufschwung', ['gross']).text).toBe(EREIGNISSE.aufschwung.sonst);
    expect(e('aufschwung', ['kasseVoll'])).toMatchObject({ text: EREIGNISSE.aufschwung.sonst, ursache: null });
    s.geld = 300;
    expect(e('aufschwung', ['kasseVoll']).text).toBe(EREIGNISSE.aufschwung.text);
  });

  it('vermessen für die Armee ein Feld bei Bremen, und nach einem Nein spielt dort der Turnverein', () => {
    const [p, s] = gewonnen();
    warte(p, 22, () => { if (s.ereignis?.art === 'armee') expect(mach(p, { art: 'entscheide', wahl: 1 })).toBeNull(); });
    expect(s.amtszeit!.themen.find(t => t.was === 'armee')!.wahl).toBe(1);
    expect(p.belegt).toContain(s.amtszeit!.vermessen);
    expect(amtszeit(p)!.feldBeiBremen).toEqual({ feld: s.amtszeit!.vermessen, steht: 'sportplatz' });
    expect(p.meldungen.some(x => x.text.includes('Turnverein'))).toBe(true);
    lade(alsText(p));
  });

  it('sagen nichts, was ins falsche Land gehört', () => {
    for (const art of AMTSTHEMEN) {
      const w = ereigniswerte(art), alles = [w.titel, w.text, w.sonst ?? '', w.anzeichen, ...w.wahlen.flatMap(x => [x.name, x.text, x.schlagzeile])].join(' ');
      expect(alles, art).not.toMatch(/[–—]|Gastarbeiter|Wehrmacht|Reich|Führer|Italien|Türk|Griech|Spani/);
      expect(aktenamt(art)!.haltung, art).toHaveLength(w.wahlen.length);
    }
    expect(Object.keys(EREIGNISSE).slice(-3)).toEqual([...AMTSTHEMEN]);
  });
});

describe('Die Sitzung über den Kuchen', () => {
  /** Das Kabinett am Tag, an dem der Gugelhupf auf dem Tisch steht */
  const amTisch = (wer: Partial<Record<Amt, MinisterNr>>): [Partie, Staat] => {
    const [p, s] = gewonnen(), k = s.kabinett!;
    ruhe(s); k.sitzung = undefined; k.fort = [];
    for (const amt of AMTLISTE) { const x = k.stuehle[amt]!; if (wer[amt]) Object.assign(x, { wer: wer[amt], aufgabe: null, frage: null }); else delete k.stuehle[amt]; }
    s.ereignis = { art: 'aufschwung', bezirk: 0, ort: 'Bonn', weil: ['kasseVoll'], bis: monat(p) + EREIGNISREGEL.land.bedenkzeit }; k.sitzung = monat(p); s.geld = 500; s.vorrat.stein = s.vorrat.stahl = 50;
    return [p, s];
  };
  const amt = (a: Amt) => MINISTERLISTE.filter(w => MINISTER[w].amt === a);

  it('hat in allen 27 Kabinetten mindestens zwei Antworten, und jede Minderheit bekommt ihren Satz', () => {
    for (const wirtschaft of amt('wirtschaft')) for (const finanzen of amt('finanzen')) for (const inneres of amt('inneres')) {
      const [p, s] = amTisch({ wirtschaft, finanzen, inneres }), wo = [wirtschaft, finanzen, inneres].join(), liste = vertretungen(s);
      expect(istSitzung(s), wo).toBe(true);
      expect(new Set(liste.map(v => v.wahl)).size, wo).toBe(liste.length);
      expect(liste.length, wo).toBeGreaterThanOrEqual(2);
      const saetze = Object.values(KUCHENHALTUNG).flatMap(x => x.map(y => y[1])) as string[], sicht = kabinett(p)!.sitzung!;
      expect(liste.every(v => saetze.includes(v.satz)), wo).toBe(true);
      expect(sicht.ruft).toBe('Es gibt Kuchen, und wir sind uns nicht einig.');
      // Dann steht er auch im Bild.
      expect(sicht.kuchen).toBe(true);
      expect(sicht.text).toBe(EREIGNISSE.aufschwung.text);
      expect(sicht.loesungen.length + sicht.offen.length, wo).toBe(3);
    }
  });

  it('ruft ohne Kuchen an den Tisch, solange mobil gemacht wird', () => {
    const [p] = amTisch({ wirtschaft: amt('wirtschaft')[0], finanzen: amt('finanzen')[0], inneres: amt('inneres')[0] }); p.krieg = { kasse: 1, vorlauf: { groll: 65, stufe: 'mobil', seit: monat(p), seine: 7, divisionen: 1, reserve: 0, kurs: 'fordern' } };
    expect(kriegszeit(p)).toBe(true); expect(kabinett(p)!.sitzung!.ruft).not.toContain('Kuchen');
  });
  it('geht auch zu zweit, allein ist es eine gewöhnliche Akte mit Rat', () => {
    const [, zwei] = amTisch({ wirtschaft: 'brosig', finanzen: 'oelkers' });
    expect(vertretungen(zwei)).toHaveLength(2);
    const [p, eins] = amTisch({ finanzen: 'oelkers' });
    expect([istSitzung(eins), kabinett(p)!.sitzung, aktenrat(eins)?.amt]).toEqual([false, null, 'finanzen']);
  });
  it('merkt sich, wem du gefolgt bist, und was vorher dastand, stimmt', () => {
    const [p, s] = amTisch({ wirtschaft: 'brosig', finanzen: 'oelkers', inneres: 'luettjohann' }), [erste] = vertretungen(s), soll = antworttreue(p, s, 'aufschwung', fuersprache(s), erste.wahl).filter(t => t.wert), vorher = Object.fromEntries(AMTLISTE.map(a => [a, ministerVon(s, a)!.treue]));
    expect(soll.find(t => t.amt === erste.amt)!.wert).toBeGreaterThan(0);
    expect(mach(p, { art: 'entscheide', wahl: erste.wahl })).toBeNull();
    for (const t of soll) expect(ministerVon(s, t.amt)!.treue - vorher[t.amt]).toBeCloseTo(t.wert, 6);
  });
  it('löst den Lohnstreit ab: Der ist danach eine Akte wie jede andere', () => {
    const [p, s] = gewonnen(), { inneres } = s.kabinett!.stuehle;
    expect(s.kabinett!.sitzung).toBeDefined();
    ruhe(s); inneres!.abgabe = 'machDu'; s.amtszeit!.antworten = {}; s.amtszeit!.akten = 9;
    kuendigeAn(p, SITZUNG.art);
    warte(p, 2);
    expect(s.ereignis).toBeNull();
    expect(s.kabinett!.buch.find(e => e.akte?.art === SITZUNG.art && e.monat >= 30)).toBeDefined();
  });
});

describe('Mehr Ruhe nach dem ersten Wahlsieg', () => {
  const alltag: Ereignisart = 'schwarzmarkt';
  it('beantwortet eine Akte, die du schon kennst, der Minister, und zwar wie du', () => {
    for (const wahl of [0, 1, 2]) {
      const [p, s] = gewonnen();
      ruhe(s); s.geld = 500; s.amtszeit!.antworten = { [alltag]: wahl };
      kuendigeAn(p, alltag);
      warte(p, 2, () => expect(s.ereignis).toBeNull());
      const e = s.kabinett!.buch.find(x => x.akte?.art === alltag && x.monat >= 30)!;
      expect([e.akte!.wahl, e.grund]).toEqual([wahl, 'Das war deine letzte Antwort.']);
      expect(e.text).toContain('wie du beim letzten Mal');
      expect(s.amtszeit!.akten).toBe(0);
    }
  });
  it('nimmt er seinen eigenen Rat, wenn deine Antwort heute nicht geht, und sagt warum', () => {
    const [p, s] = gewonnen(), art: Ereignisart = 'stausee', teuer = ereigniswerte(art).wahlen.findIndex(w => (w.folgen.geld ?? 0) < 0);
    ruhe(s); s.amtszeit!.antworten = { [art]: teuer };
    kuendigeAn(p, art);
    for (let i = 0; i < 2 * JE; i++) { s.geld = 0; schritt(p); }
    const e = s.kabinett!.buch.find(x => x.akte?.art === art)!;
    expect(e.akte!.wahl).not.toBe(teuer);
    expect(e.text).toMatch(/ging diesmal nicht\. Es fehlt/);
  });
  it('kommt sie bei „Viel“ wieder zu dir, und an dich ziehen geht immer', () => {
    const [p, s] = gewonnen();
    ruhe(s); s.amtszeit!.antworten = { [alltag]: 1 };
    kuendigeAn(p, alltag);
    warte(p, 1 / JE); while (!s.kabinett!.akte) warte(p, 1 / JE);
    expect(s.kabinett!.akte.an).not.toBe('dir');
    expect(mach(p, { art: 'akte', an: 'dir' })).toBeNull();
    warte(p, 2);
    expect(s.ereignis?.art).toBe(alltag);
    const [q, t] = gewonnen();
    ruhe(t); t.amtszeit!.antworten = { [alltag]: 1 }; mach(q, { art: 'mitreden', wie: 'viel' });
    kuendigeAn(q, alltag);
    warte(q, 2);
    expect(t.ereignis?.art).toBe(alltag);
  });
  it('zählt nur deine eigenen Antworten, nicht die eines Ministers', () => {
    const [p, s] = gewonnen();
    ruhe(s); s.amtszeit!.antworten = {}; s.amtszeit!.akten = 9;
    kuendigeAn(p, alltag);
    warte(p, 2);
    expect(s.kabinett!.buch.some(e => e.akte?.art === alltag && e.monat >= 30)).toBe(true);
    expect(s.amtszeit!.antworten).toEqual({});
  });
  it('kommt der Lagebericht zweimal im Jahr, und „Geschafft“ steht nur noch dort', () => {
    const [p, s] = gewonnen(), m = monat(p), x = s.kabinett!.stuehle.wirtschaft!;
    const setze = (wie: keyof typeof REGLER) => { s.kabinett!.mitreden = wie; return kabinett(p)!; };
    expect([setze('normal').ruht, setze('viel').ruht]).toEqual([BERICHT.spaeter.warnung, BERICHT.warnung]);
    for (let i = 0; i < 24; i++) { p.takt = (m + i) * JE + 1; expect(setze('normal').bericht!.nr * BERICHT.alle % BERICHT.spaeter.alle).toBe(0); expect(setze('viel').bericht!.nr).toBe(Math.floor((m + i) / BERICHT.alle)); }
    p.takt = m * JE + 1;
    for (const y of Object.values(s.kabinett!.stuehle)) { y.frage = null; y.treue = 80; y.erfolg = m; }
    x.aufgabe = null; s.politik.antrag = null; s.kabinett!.staedte.stil = 'alt';
    s.kabinett!.buch.unshift({ monat: m, amt: 'wirtschaft', wer: x.wer, art: 'aufgabe', text: 'Geschafft: Volle Läden', gut: true, feld: -1 });
    expect(setze('viel').blase?.schluessel).toMatch(/^fertig/);
    expect(setze('normal').blase?.schluessel ?? '').not.toMatch(/^fertig/);
  });
});
