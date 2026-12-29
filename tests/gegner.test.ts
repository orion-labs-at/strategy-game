import { describe, expect, it } from 'vitest';
import { alsText, ausText, neuePartie, profilVon, type Gegenlauf, type Partie } from '../src/logik';
import { NACHNAMEN } from '../src/werte/buerger';
import { GEGNERFIGUREN } from '../src/werte/gegnertexte';

const land = (startwert = 7): Partie => neuePartie(startwert, profilVon('westdeutschland'), 'land');

describe('Spielstand', () => {
  const lauf = (): Gegenlauf => ({
    wahl: 30, partei: 'wirtschaft', seit: 18, versprechen: { gesetz: 'arbeitszeit', stufe: 0 }, stimmung: { arbeiter: 50, bauern: 48, unternehmer: 44 },
    vorwuerfe: [{ art: 'wort', was: 'brot', war: 12, damals: 1 }, { art: 'steuer', was: 'gewinn', war: 18, damals: 45, weg: 20 }, { art: 'wohnungsnot', war: 18, damals: 40 }],
    reise: [{ bezirk: 0, monat: 25, leer: true }, { bezirk: 1, monat: 26, beantwortet: true }],
  });
  const laedt = (aendere: (g: Gegenlauf, p: Partie) => void): boolean => { const p = land(); p.staaten[0].gegner = lauf(); aendere(p.staaten[0].gegner, p); return ausText(alsText(p)).ok; };

  it('mit einer Gegenkandidatur lädt er, ohne das Feld auch', () => {
    expect(laedt(() => {})).toBe(true);
    expect(laedt((_, p) => { delete p.staaten[0].gegner; })).toBe(true);
    expect(laedt(g => { g.vorwuerfe = [{ art: 'zeuge', was: 'direktor', war: 9, damals: 1 }, { art: 'schnaps', was: 'gartenzwerge', war: 9, damals: 1 }, { art: 'kurios', war: 18, damals: 1 }]; delete g.versprechen; delete g.stimmung; g.reise = []; })).toBe(true);
  });

  it('ein kaputtes Feld lädt nicht', () => {
    const kaputt: Record<string, (g: Gegenlauf, p: Partie) => void> = {
      'eigene Partei': g => { g.partei = 'volksbund' as never; }, 'fremde Partei': g => { g.partei = 'toString' as never; },
      'Wahl ohne Monat': g => { g.wahl = null as never; }, 'Antritt ohne Monat': g => { g.seit = 'bald' as never; },
      'vier Vorwürfe': g => { g.vorwuerfe.push({ art: 'kurios', war: 18, damals: 1 }); }, 'zweimal derselbe': g => { g.vorwuerfe[2] = { ...g.vorwuerfe[1] }; }, 'keine Vorwürfe': g => { g.vorwuerfe = null as never; },
      'fremde Art': g => { g.vorwuerfe[2].art = 'wetter' as never; }, 'Steuer als Versprechen': g => { g.vorwuerfe[0].was = 'lohn'; }, 'fremde Steuer': g => { g.vorwuerfe[1].was = 'brot'; }, 'Steuer fehlt': g => { delete g.vorwuerfe[1].was; }, 'Sorge mit Zusatz': g => { g.vorwuerfe[2].was = 'lohn'; },
      'nichts war da': g => { g.vorwuerfe[2].damals = 0; }, 'ohne Tag': g => { g.vorwuerfe[2].war = null as never; }, 'erledigt ohne Monat': g => { g.vorwuerfe[2].weg = null as never; },
      'fremdes Gesetz': g => { g.versprechen!.gesetz = 'toString' as never; }, 'fremde Stufe': g => { g.versprechen!.stufe = 9; },
      'Station ohne Bezirk': g => { g.reise[1].bezirk = 6; }, 'zweimal dort': g => { g.reise[1].bezirk = 0; }, 'Station ohne Monat': g => { g.reise[0].monat = null as never; }, 'keine Reise': g => { g.reise = {} as never; },
      'Stimmung lückenhaft': g => { delete (g.stimmung as Partial<Gegenlauf['stimmung']> & Record<string, number>).bauern; },
      'freies Spiel': (_, p) => { p.frei = true; },
      'Nachhall von niemandem': (_, p) => { p.staaten[0].bezirke[0].nachhall = [{ text: 'x', wert: { bauern: -2 }, gegner: 'plakat' as never }]; }, 'Nachhall über nichts': (_, p) => { p.staaten[0].bezirke[0].nachhall = [{ text: 'x', wert: { bauern: -2 }, thema: 'toString' as never }]; },
      'Anlass unbekannt': (_, p) => { p.chronik[0] = { nr: 1, monat: 0, text: 'x', art: 'wende', bezirk: -1, wichtig: true, ton: 'gut', anlass: 'toString' as never }; }, 'Wort unbekannt': (_, p) => { p.chronik[0] = { nr: 1, monat: 0, text: 'x', art: 'wende', bezirk: -1, wichtig: true, ton: 'gut', anlass: 'gebrochen', was: 'alles' as never }; },
    };
    for (const [was, aendere] of Object.entries(kaputt)) expect(laedt(aendere), was).toBe(false);
    const p = neuePartie(7);
    p.staaten[0].gegner = lauf();
    p.staaten[0].gegner.reise = [];
    expect(ausText(alsText(p)).ok, 'Europa').toBe(false);
  });
});

describe('Figuren', () => {
  it('heißen wie niemand sonst im Land', () => {
    const vergeben = [...NACHNAMEN.alle, ...NACHNAMEN.bezirke.flat()] as string[];
    for (const { ganz } of Object.values(GEGNERFIGUREN)) expect(vergeben).not.toContain(ganz.split(' ').at(-1));
  });
});
