import { describe, expect, it } from 'vitest';
import { MINISTERLISTE } from '../src/werte/kabinett';
import * as K from '../src/werte/kabinetttexte';
import { fuelle } from '../src/werte/themen';

const flach = (x: unknown): string[] => typeof x === 'string' ? [x] : typeof x === 'object' && x ? Object.values(x).flatMap(flach) : [];

describe('Texte am Kabinettstisch', () => {
  it('haben für jede Person alles, was am Tisch steht', () => {
    for (const nr of MINISTERLISTE) { const b: K.Bewerber = K.BEWERBER[nr]; for (const t of [b.wer, b.lebenslauf, b.elsbeth, b.antritt, b.abschied, b.ruecktritt]) expect(t, nr).toMatch(/[.!?“]$|\w$/); }
  });

  it('kommen ohne Gedankenstriche, Siezen und doppelte Leerzeichen aus', () => {
    for (const t of flach(K)) { expect(t).not.toMatch(/[–—]| {2}/); expect(t).not.toMatch(/(?<=[a-zäöüß,] )(Sie|Ihnen|Ihr(e[nmrs]?)?)\b/); }
  });

  it('kennen für jede Person die Fürwörter', () => {
    const rahmen = [K.STUFEN, K.AUFGABE, K.TISCH, K.SITZUNG, K.ENTLASSEN];
    for (const nr of MINISTERLISTE) {
      const w = K.ministerworte(nr);
      for (const t of flach(rahmen)) expect(fuelle(t.replace(/\{(?!name|er\}|ihn\}|ihm\}|sein)\w+(\|[^}]*)?\}/g, 'X'), w), t).not.toMatch(/^\s|\s\s|\s[.,:?]|[{}]/);
    }
    expect(fuelle(K.STUFEN.machDu.text, K.ministerworte('klinkhammer'))).toMatch(/entscheidet sie allein/);
  });

  it('nennen Treue an jeder Grenze beim richtigen Wort', () => { expect([100, 65, 64, 50, 49, 35, 34, 0].map(K.treuewort)).toEqual(['zufrieden', 'zufrieden', 'ruhig', 'ruhig', 'verärgert', 'verärgert', 'auf dem Sprung', 'auf dem Sprung']); });
});
