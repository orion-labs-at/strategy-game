import { describe, expect, it } from 'vitest';
import { aktenrat, alsText, ausText, fuehreAus, istSitzung, ministerVon, monat, neuePartie, profilVon, reihung, schritt, schritteProMonat, vertretungen, type Aktion, type Partie, type Staat } from '../src/logik';
import { kabinett } from '../src/kabinettsicht';
import { entscheidungen } from '../src/weltsicht';
import { ereigniswerte, type Ereignisart } from '../src/werte/ereignisse';
import { aktenamt, AMTLISTE, REGLER, SITZUNG, VORSCHLAG, type Amt, type MinisterNr, type Mitreden } from '../src/werte/kabinett';

const land = (startwert = 7): Partie => neuePartie(startwert, profilVon('westdeutschland'), 'land');
const monate = (p: Partie, n: number, danach: () => void = () => {}): void => { for (let i = 0; i < n * schritteProMonat(p) && !p.ende; i++) { schritt(p); danach(); } };
const mach = (p: Partie, a: Aktion): void => { const e = fuehreAus(p, 0, a); if (!e.ok) throw new Error(`${a.art}: ${e.grund}`); };
const mit = (wer: Partial<Record<Amt, MinisterNr>> = VORSCHLAG, p = land()): Partie => { for (const amt of AMTLISTE) if (wer[amt]) mach(p, { art: 'ernenne', amt, wer: wer[amt] }); return p; };
/** Kündigt eine Akte für den nächsten Monatswechsel an, als hätte sie sich selbst angebahnt */
const kuendigeAn = (p: Partie, art: Ereignisart): void => { const [s] = p.staaten; s.ereignis = null; s.naht = { art, bezirk: 0, ort: 'Köln', weil: [], ab: monat(p) + 2 }; };
/** Läuft bis kurz nach den nächsten Monatswechsel */
const wechsel = (p: Partie): void => monate(p, 1);

describe('Wem eine Akte gehört', () => {
  /** Eine ganze Wahlperiode, in der niemand antwortet: Monat jeder Akte, die bei dir liegt */
  const deine = (startwert: number, regler: Mitreden): { monat: number; art: Ereignisart; sitzung: boolean }[] => {
    const p = mit(VORSCHLAG, land(startwert)), [s] = p.staaten, liste: { monat: number; art: Ereignisart; sitzung: boolean }[] = [];
    mach(p, { art: 'mitreden', wie: regler });
    let alt: Staat['ereignis'] = null;
    monate(p, 30, () => { if (s.ereignis && s.ereignis !== alt) liste.push({ monat: monat(p), art: s.ereignis.art, sitzung: istSitzung(s) }); alt = s.ereignis; });
    return liste;
  };

  it('bei Normal höchstens fünf in einer Wahlperiode mit vier Monaten Luft, bei Wenig drei mit acht, und genau eine Sitzung', () => {
    for (const [startwert, regler] of [[1, 'normal'], [614, 'normal'], [1227, 'wenig']] as const) {
      const liste = deine(startwert, regler), wo = `${startwert} ${regler}: ${liste.map(x => `${x.monat} ${x.art}`).join(', ')}`;
      expect(liste.length, wo).toBeLessThanOrEqual(REGLER[regler].akten);
      expect(liste.length, wo).toBeGreaterThan(1);
      liste.forEach((x, i) => { if (i && !ereigniswerte(x.art).ernst && !x.sitzung) expect(x.monat - liste[i - 1].monat, wo).toBeGreaterThanOrEqual(REGLER[regler].abstand); });
      expect(liste.filter(x => x.sitzung), wo).toHaveLength(1);
      const [{ monat: wann }] = liste.filter(x => x.sitzung);
      expect(wann, wo).toBeGreaterThanOrEqual(SITZUNG.ab);
      expect(wann, wo).toBeLessThanOrEqual(SITZUNG.spaetestens);
    }
  });

  it('Alltag beantwortet der Minister sofort, mit denselben Folgen wie du, und es steht mit seinem Namen in Buch, Chronik und Meldung', () => {
    const p = mit({ finanzen: 'klinkhammer' }), [s] = p.staaten;
    monate(p, 1);
    kuendigeAn(p, 'vorkaufsrecht');
    wechsel(p);
    expect(s.kabinett!.akte).toMatchObject({ art: 'vorkaufsrecht', an: 'finanzen' });
    expect(p.meldungen.some(x => x.text.includes('gefragt'))).toBe(false);
    wechsel(p);
    expect(s.ereignis).toBeNull();
    const eintrag = s.kabinett!.buch.find(e => e.art === 'akte')!, wahl = ereigniswerte('vorkaufsrecht').wahlen[eintrag.akte!.wahl];
    expect(eintrag).toMatchObject({ amt: 'finanzen', wer: 'klinkhammer', akte: { art: 'vorkaufsrecht' } });
    expect(p.meldungen.some(x => x.text.includes(`Klinkhammer hat entschieden: „${wahl.name}“`))).toBe(true);
    expect(Object.values(s.gedaechtnis).flat().filter(x => x!.art === 'vorkaufsrecht').every(x => x!.amt === 'finanzen')).toBe(true);
    expect(s.kabinett!.akten).toEqual([]);
  });

  it('Ernstes liegt immer bei dir und wartet dafür höchstens drei Monate', () => {
    const p = mit(), [s] = p.staaten;
    monate(p, 5);
    s.kabinett!.letzte = 5;
    s.kabinett!.akte = null;
    kuendigeAn(p, 'baracken');
    wechsel(p);
    expect(s.kabinett!.akte).toMatchObject({ an: 'dir', verschoben: true });
    expect(s.naht!.ab).toBe(9);
    for (let i = 0; i < 3; i++) wechsel(p);
    expect(s.ereignis?.art).toBe('baracken');
    expect(s.kabinett!.akten).toContain(9);
  });

  it('an dich ziehen und abgeben geht genau, solange nichts entschieden ist, und kostet keine Treue', () => {
    const p = mit({ finanzen: 'klinkhammer' }), [s] = p.staaten;
    monate(p, 1);
    kuendigeAn(p, 'vorkaufsrecht');
    wechsel(p);
    const treue = ministerVon(s, 'finanzen')!.treue, knopf = kabinett(p)!.akte!;
    expect(knopf).toMatchObject({ an: 'finanzen', in: 1, aktion: { art: 'akte', an: 'dir' } });
    mach(p, knopf.aktion!);
    expect(kabinett(p)!.akte).toMatchObject({ an: 'dir', aktion: { art: 'akte', an: 'minister' } });
    wechsel(p);
    expect(s.ereignis?.art).toBe('vorkaufsrecht');
    // Selbst gezogene Akten zählen nicht auf die Obergrenze.
    expect(s.kabinett!.akten).toEqual([]);
    const rat = aktenrat(s)!;
    expect(kabinett(p)!.rat).toMatchObject({ amt: 'finanzen', name: 'Klinkhammer', wahl: rat.wahl });
    expect(entscheidungen(p)[0].rat).toMatchObject({ name: 'Klinkhammer' });
    mach(p, { art: 'akte', an: 'minister' });
    expect(s.ereignis).toBeNull();
    expect(s.kabinett!.buch[0].akte).toMatchObject({ art: 'vorkaufsrecht', wahl: rat.wahl });
    expect(ministerVon(s, 'finanzen')!.treue).toBe(treue);
    expect(fuehreAus(p, 0, { art: 'akte', an: 'dir' })).toEqual({ ok: false, grund: 'Darüber ist schon entschieden.' });
  });

  it('ohne Minister, bei „Das mache ich selbst“ und bei „Viel“ bleibt alles bei dir', () => {
    for (const wie of ['leer', 'ichSelbst', 'viel'] as const) {
      const p = mit(wie === 'leer' ? { wirtschaft: 'brosig' } : { finanzen: 'klinkhammer' }), [s] = p.staaten;
      if (wie === 'ichSelbst') mach(p, { art: 'abgabe', amt: 'finanzen', wie });
      if (wie === 'viel') mach(p, { art: 'mitreden', wie });
      monate(p, 1);
      kuendigeAn(p, 'vorkaufsrecht');
      wechsel(p); wechsel(p);
      expect(s.ereignis?.art, wie).toBe('vorkaufsrecht');
      expect(s.kabinett!.akten, wie).toEqual([]);
    }
  });

  it('bei Wenig gilt nach der Frist der Rat des Ministers, sonst bleibt alles, wie es ist', () => {
    for (const [regler, wer] of [['wenig', 1], ['normal', 0]] as const) {
      const p = mit({ finanzen: 'klinkhammer' }), [s] = p.staaten;
      mach(p, { art: 'mitreden', wie: regler });
      monate(p, 1);
      kuendigeAn(p, 'vorkaufsrecht');
      wechsel(p);
      mach(p, { art: 'akte', an: 'dir' });
      for (let i = 0; i < 6; i++) wechsel(p);
      expect(s.kabinett!.buch.filter(e => e.akte?.art === 'vorkaufsrecht').length, regler).toBe(wer);
    }
  });

  it('der Rat sagt nicht „Das kostet kein Geld“, wenn es jeden Monat etwas kostet. Im Buch steht das ab dem ersten Wahlsieg', () => {
    const p = mit({ finanzen: 'klinkhammer' }), [s] = p.staaten, laib = ereigniswerte('brotpreis').wahlen.findIndex(w => (w.folgen.laufend?.geld ?? 0) < 0), weil = (genau?: boolean) => reihung(s, 'brotpreis', 'finanzen', genau).find(x => x.nr === laib)!.weil;
    expect([weil(), weil(true)]).toEqual(['Das kostet kein Geld.', 'Das ist das Geld wert.']);
    s.amtszeit = { nr: 2 } as never;
    expect(weil()).toBe('Das ist das Geld wert.');
  });
  it('jeder antwortet nach seinen Werten: Was passt, steht weiter vorn, und verboten bleibt verboten', () => {
    const p = mit({ inneres: 'luettjohann' }), [s] = p.staaten, art: Ereignisart = 'schwarzmarkt', { haltung } = aktenamt(art)!;
    expect(haltung).toContain('ordnung');
    expect(haltung[reihung(s, art, 'inneres')[0].nr]).toBe('ordnung');
    expect(reihung(s, art, 'inneres')[0].weil).toBe('Das passt zu Ordnung.');
    mach(p, { art: 'richtlinie', amt: 'inneres', was: 'ohnePolizei', an: true });
    expect(reihung(s, art, 'inneres').some(x => haltung[x.nr] === 'ordnung')).toBe(false);
  });
});

describe('Die Sitzung zum Lohnstreit', () => {
  const sitzung = (wer: Partial<Record<Amt, MinisterNr>>): Partie => { const p = mit(wer), [s] = p.staaten; for (let i = 0; i < 17 && !istSitzung(s); i++) monate(p, 1); expect(istSitzung(s)).toBe(true); return p; };

  it('jeder vertritt etwas anderes, und wem du folgst, der merkt es sich', () => {
    const p = sitzung(VORSCHLAG), [s] = p.staaten, liste = vertretungen(s), sicht = kabinett(p)!.sitzung!, [frage] = entscheidungen(p);
    expect(new Set(liste.map(v => v.wahl)).size).toBe(liste.length);
    expect(liste.flatMap(v => [v.amt, ...v.auch]).sort()).toEqual([...AMTLISTE].sort());
    expect(frage.sitzung).toBe(true);
    // Wer fordert, steht dabei: „sagt er“ braucht einen Namen.
    expect(sicht.von).toMatch(/^\S.+, .+$/);
    expect(frage.rat).toBeUndefined();
    expect(sicht.loesungen.length + sicht.offen.length).toBe(frage.wahlen.length);
    const [folge, ...andere] = liste, treue = (amt: Amt) => ministerVon(s, amt)!.gruende.filter(g => g.art === 'gefolgt').length;
    mach(p, sicht.loesungen[0].wahl.aktion);
    expect(treue(folge.amt)).toBe(1);
    for (const v of andere) { expect(treue(v.amt)).toBe(0); expect(ministerVon(s, v.amt)!.niederlagen).toBe(1); }
    expect(kabinett(p)!.sitzung).toBeNull();
  });

  it('was eine Antwort an Treue bringt und kostet, steht vorher da und stimmt', () => {
    for (const wer of [VORSCHLAG, { wirtschaft: 'vahrenkamp', finanzen: 'oelkers', inneres: 'reuschling' }, { wirtschaft: 'rieblinger', finanzen: 'huesgen' }] as Partial<Record<Amt, MinisterNr>>[]) {
      const stand = alsText(sitzung(wer)), lade = (): Partie => { const e = ausText(stand); if (!e.ok) throw new Error('lädt nicht'); return e.partie; };
      const { loesungen, offen } = kabinett(lade())!.sitzung!;
      for (const { wahl, treue } of [...loesungen, ...offen]) {
        const p = lade(), jetzt = () => Object.fromEntries(AMTLISTE.flatMap(a => { const x = ministerVon(p.staaten[0], a); return x ? [[a, x.treue]] : []; })), vorher = jetzt();
        mach(p, wahl.aktion);
        const nachher = jetzt();
        expect(Object.fromEntries(Object.keys(vorher).map(a => [a, nachher[a] - vorher[a]])), wahl.name).toEqual({ ...Object.fromEntries(Object.keys(vorher).map(a => [a, 0])), ...Object.fromEntries(treue.map(t => [t.amt, t.wert])) });
      }
    }
  });

  it('wer sie abgibt, hat sie hinter sich: Der Lohnstreit kommt in dieser Wahlperiode nicht wieder', () => {
    for (const offen of [false, true]) {
      const p = mit(), [s] = p.staaten;
      let n = 0, alt: Staat['ereignis'] = null;
      monate(p, 29, () => {
        if (s.ereignis?.art === 'ruhrlohn' && s.ereignis !== alt) n++;
        alt = s.ereignis;
        if (offen ? istSitzung(s) : s.naht?.art === 'ruhrlohn' && s.kabinett!.akte?.an === 'dir') mach(p, { art: 'akte', an: 'minister' });
      });
      expect(n + s.kabinett!.buch.filter(e => e.akte?.art === 'ruhrlohn').length, `${offen}`).toBe(offen ? 2 : 1);
      expect(s.kabinett!.sitzung).toBeDefined();
    }
  });

  it('kommt nicht, wenn nur ein Stuhl besetzt ist', () => {
    const p = mit({ finanzen: 'klinkhammer' }), [s] = p.staaten;
    monate(p, 17, () => { expect(istSitzung(s)).toBe(false); });
    expect(s.kabinett!.sitzung).toBeUndefined();
  });

  it('überlebt Speichern und Laden mitten darin', () => {
    const p = sitzung(VORSCHLAG), e = ausText(alsText(p));
    if (!e.ok) throw new Error('lädt nicht');
    monate(p, 1); monate(e.partie, 1);
    expect(alsText(e.partie)).toBe(alsText(p));
  });
});
