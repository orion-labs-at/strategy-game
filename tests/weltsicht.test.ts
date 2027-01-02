import { beforeAll, describe, expect, it } from 'vitest';
import { neuesSpiel, pruefeProfil, staatsauswahl, WARENLISTE, type Profil, type Spiel } from '../src/schnittstelle';

const monate = (s: Spiel, n: number, jeMonat: (s: Spiel) => void = () => {}): Spiel => {
  for (let m = 0; m < n; m++) { for (let i = 0; i < 48; i++) s.vergehe(0.25); jeMonat(s); }
  return s;
};
/** Tut, was der Berater rät, und beantwortet jede Frage mit der ersten erlaubten Wahl. */
const folge = (s: Spiel): void => {
  const offen = s.entscheidungen().map(e => e.schluessel);
  for (const k of offen) {
    // Jede Antwort kann die nächste Frage ändern, etwa wenn danach kein Vertrag mehr Platz hat.
    const e = s.entscheidungen().find(x => x.schluessel === k), w = e?.wahlen.find(x => !x.grund);
    if (e && w) expect(s.befehl(w.aktion), `${e.titel}: ${w.name}`).toEqual({ ok: true });
  }
  for (const { ziel, fehlt } of s.berater()) {
    if (fehlt || !ziel) continue;
    if (ziel.art === 'bauen') s.befehl({ art: 'bauen', typ: ziel.typ, feld: ziel.feld });
    if (ziel.art === 'region') s.befehl({ art: 'projekt', region: ziel.region, was: ziel.was });
  }
  s.befehl({ art: 'handelsrat' });
};

describe('Neue Partie', () => {
  it('zeigt acht Staaten, der eigene liegt in seiner Heimat', () => {
    const s = neuesSpiel(7, undefined, 'europa'), w = s.welt();
    expect(w.staaten).toHaveLength(8);
    expect(w.staaten.filter(x => x.eigen)).toHaveLength(1);
    expect(w.staaten.map(x => x.platz)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(w.regionen).toHaveLength(s.weltkarte().regionen.length);
    expect(s.region(s.heimat())).toMatchObject({ hauptstadt: true, eigen: true });
  });

  it('nimmt einen selbst entworfenen Staat an und behält ihn beim Speichern', () => {
    const vorlage = staatsauswahl()[3].profil, eigen: Profil = { ...vorlage, name: 'Nordmark', fuehrung: 'Mara Lind' };
    expect(pruefeProfil(eigen)).toBeNull();
    const s = monate(neuesSpiel(7, eigen, 'europa'), 1), zweites = neuesSpiel(1, undefined, 'europa');
    expect(s.lage().staat.name).toBe('Nordmark');
    expect(zweites.laden(s.speichern())).toEqual({ ok: true });
    expect(zweites.profil()).toEqual(eigen);
    expect(zweites.welt()).toEqual(s.welt());
    expect(zweites.heimat()).toBe(s.heimat());
  });

  it('lehnt einen Staat ohne Namen ab', () => {
    expect(pruefeProfil({ ...staatsauswahl()[0].profil, name: ' ' })).toBeTruthy();
  });

  it('Fragen kostet nichts: Ansichten ändern die Partie nicht', () => {
    const s = monate(neuesSpiel(7, undefined, 'europa'), 3), vorher = s.speichern();
    s.welt(); s.handel(); s.berater(); s.entscheidungen(); s.ziel(); s.bestesFeld('fabrik');
    for (let n = 0; n < 8; n++) s.dossier(n);
    s.weltkarte().regionen.forEach((_, i) => s.region(i));
    expect(s.speichern()).toBe(vorher);
  });
});

describe('Handel', () => {
  it('übernimmt auf Wunsch alle Regeln des Beraters', () => {
    const s = monate(neuesSpiel(7, undefined, 'europa'), 2), rat = s.handel().waren.map(w => w.rat);
    expect(s.befehl({ art: 'handelsrat' })).toEqual({ ok: true });
    expect(s.handel().waren.map(w => w.regel)).toEqual(rat);
  });

  it('die Vorhersage zu einem Vertrag stimmt mit der Antwort überein', () => {
    const s = monate(neuesSpiel(7, undefined, 'europa'), 14, folge), stand = s.speichern(), kopie = neuesSpiel(1, undefined, 'europa'), antworten = new Set<boolean>();
    for (const { nr, eigen } of s.welt().staaten) {
      if (eigen) continue;
      for (const ware of WARENLISTE) for (const richtung of ['kaufen', 'verkaufen'] as const) {
        const v = { mit: nr, richtung, ware, menge: 1, preis: s.handel().waren.find(w => w.ware === ware)!.preis }, vorhersage = s.pruefeVertrag(v);
        kopie.laden(stand);
        expect(kopie.befehl({ art: 'vertrag', ...v }).ok, `${richtung} ${ware} mit ${nr}`).toBe(vorhersage.ja);
        antworten.add(vorhersage.ja);
      }
    }
    expect(antworten.size).toBe(2);
  });

  it('schlägt im Dossier nur Verträge vor, die der andere annimmt', () => {
    const s = neuesSpiel(7, undefined, 'europa'), ideenVon = () => s.welt().staaten.flatMap(x => s.dossier(x.nr).ideen);
    let mitIdeen = 0;
    for (let m = 0; m < 24; m++) {
      monate(s, 1, folge);
      const jetzt = ideenVon();
      for (const i of jetzt) expect(s.pruefeVertrag(i).ja).toBe(true);
      if (jetzt.length) mitIdeen++;
    }
    expect(mitIdeen).toBeGreaterThan(6);
    for (let m = 0; m < 12 && !ideenVon().length; m++) monate(s, 1, folge);
    const ideen = ideenVon();
    expect(s.befehl({ art: 'vertrag', ...ideen[0] })).toEqual({ ok: true });
    expect(s.handel().vertraege.some(v => v.partner === ideen[0].mit && v.ware === ideen[0].ware)).toBe(true);
  });
});

describe('Wer dem Berater 100 Monate folgt', () => {
  const spiel = neuesSpiel(7, undefined, 'europa'), stumm: number[] = [], gefragt = new Set<string>(), geschafft: string[] = [];
  beforeAll(() => {
    monate(spiel, 100, s => {
      if (!s.berater().length) stumm.push(s.welt().monat);
      for (const e of s.entscheidungen()) gefragt.add(e.art);
      folge(s);
      if (s.lage().ende) geschafft.push('Ende');
    });
  });

  it('bekommt in jedem Monat einen Rat', () => { expect(stumm).toEqual([]); });
  it('wird gefragt: Ereignisse, Angebote, Versprechen und Staatsziele', () => { expect([...gefragt].sort()).toEqual(['angebot', 'ereignis', 'versprechen', 'ziel']); });
  it('bleibt im Amt, wächst und hält mit den anderen mit', () => {
    const { staat } = spiel.lage(), w = spiel.welt(), eigene = w.regionen.filter(r => r.staat === 0);
    expect(geschafft).toEqual([]);
    expect(staat.einwohner).toBeGreaterThan(200);
    expect(staat.strom.deckung).toBeGreaterThan(0.7);
    expect(eigene.some(r => r.stufe >= 2)).toBe(true);
    expect(w.staaten.find(x => x.eigen)!.punkte).toBeGreaterThan(w.staaten[0].punkte * 0.35);
  });
});
