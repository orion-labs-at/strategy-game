import { describe, expect, it } from 'vitest';
import * as K from '../src/werte/kabinetttexte';
import { fuelle } from '../src/werte/themen';

const flach = (x: unknown): string[] => typeof x === 'string' ? [x] : typeof x === 'object' && x ? Object.values(x).flatMap(flach) : [];

describe('Texte am Kabinettstisch', () => {
  it('haben je Amt drei Bewerber mit allem, was am Tisch steht', () => {
    const alle = Object.values(K.BEWERBER) as K.Bewerber[];
    for (const amt of K.AMTSLISTE) expect(alle.filter(b => b.amt === amt)).toHaveLength(3);
    for (const b of alle) for (const t of [b.ganz, b.wer, b.lebenslauf, b.handel, b.bedingung, b.geheimnis.text, b.elsbeth, b.antritt, b.abschied, b.ruecktritt]) expect(t, b.kurz).toMatch(/[.!?“]$|\w$/);
    expect(new Set(alle.map(b => b.kurz)).size).toBe(9);
  });

  it('kommen ohne Gedankenstriche, Siezen und doppelte Leerzeichen aus', () => {
    for (const t of flach(K)) { expect(t).not.toMatch(/[–—]| {2}/); expect(t).not.toMatch(/(?<=[a-zäöüß,] )(Sie|Ihnen|Ihr(e[nmrs]?)?)\b/); }
  });

  it('kennen für jede Person die Fürwörter', () => {
    const rahmen = [K.ABGABEN, K.AUFGABE, K.TISCH, K.SITZUNG, K.ENTLASSEN, K.TREUE.gruende];
    for (const nr of Object.keys(K.BEWERBER) as K.MinisterNr[]) {
      const w = K.ministerworte(nr);
      for (const t of flach(rahmen)) expect(fuelle(t.replace(/\{(?!name|er\}|ihn\}|ihm\}|sein)\w+(\|[^}]*)?\}/g, 'X'), w), t).not.toMatch(/^\s|\s\s|\s[.,:?]|[{}]/);
    }
    expect(fuelle(K.ABGABEN.machDu.text, K.ministerworte('klinkhammer'))).toMatch(/^Sie entscheidet/);
  });

  it('schlagen für jedes Amt jemanden vor, der sich um genau dieses Amt bewirbt', () => { for (const amt of K.AMTSLISTE) expect(K.BEWERBER[K.VORSCHLAG[amt]].amt).toBe(amt); });

  it('nennen Treue an jeder Grenze beim richtigen Wort', () => { expect([100, 65, 64, 50, 49, 35, 34, 0].map(K.treuewort)).toEqual(['zufrieden', 'zufrieden', 'ruhig', 'ruhig', 'verärgert', 'verärgert', 'auf dem Sprung', 'auf dem Sprung']); });
});
