import { describe, expect, it } from 'vitest';
import { vorUndNach, abdruck, regiere, westpartie } from './amtszeithilfen';

describe('Bis zur ersten Wahl ändert sich nichts', () => {
  // Gemessen, bevor es eine zweite Amtszeit gab. Startwert, Spielweise und Fingerabdruck der ganzen Partie einen Schritt vor dem Wahlmonat.
  it.each([[1, 'KB', 'b8163869edf5a864'], [614, 'KB', 'f86800ec6c5ac1c6'], [1227, 'KB', '1bf3213b35a7d135'], [1840, 'K', 'b326c45d42d37e03'], [2453, 'K', 'e75fc9e02f8d7179'], [3066, 'K', '7d4e7bccb1670577'], [3679, 'N', 'a1ab960112011caa'], [4292, 'N', 'aadeddc68bba8a32']] as const)('Startwert %i, %s', (wert, weise, soll) => {
    const p = westpartie(wert);
    regiere(p, weise, 29);
    expect(abdruck(p)).toBe(soll);
  });
  it('gilt auch für Abwahl und Sturz', () => {
    expect(vorUndNach(3066, 'K', 30)).toEqual(['930e26b4146bb836', '02046b88e5393355']);
    expect(vorUndNach(1, 'T', 12)).toEqual(['64837f6aaf7ceef1', 'ac43f93de542e35c']);
  });
});
