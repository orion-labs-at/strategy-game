import { describe, expect, it } from 'vitest';
import { notlagen } from '../src/oberflaeche/notlage';
import { RANG, RUHE_MS, Schlange, type Einblendung } from '../src/oberflaeche/schlange';
import { grosseAusgabe, naechsteAusgabe } from '../src/oberflaeche/titelblatt';

/** Lässt jeden Wunsch alle 120 ms fragen, wie die Anzeigen im Spiel, und schreibt auf, wer wann hereinkam. */
function spiele(wuensche: { art: Einblendung; was: string; ab: number }[], bis: number, lage: { ruhig?: boolean; belegt?: (t: number) => boolean; monat?: (t: number) => number } = {}) {
  let t = 0;
  const monat = lage.monat ?? (() => 0), schlange = new Schlange(() => lage.ruhig ?? true, () => lage.belegt?.(t) ?? false, () => t), herein: [string, number][] = [], vorbei: string[] = [], offen = new Set(wuensche);
  for (; t <= bis; t += 120) for (const w of offen) if (t >= w.ab) {
    const r = schlange.bitte(w.art, w.was, monat(w.ab), monat(t));
    if (r !== 'warte') { offen.delete(w); if (r === 'ja') herein.push([w.was, t]); else vorbei.push(w.was); }
  }
  return { herein, vorbei };
}

describe('Die Schlange', () => {
  it('lässt eins nach dem anderen herein, das Wichtigste zuerst, und hält dazwischen Ruhe', () => {
    const { herein } = spiele([{ art: 'post', was: 'karte', ab: 0 }, { art: 'zeitung', was: 'blatt', ab: 0 }, { art: 'akte', was: 'frage', ab: 100 }], 30_000);
    expect(herein.map(x => x[0])).toEqual(['frage', 'blatt', 'karte']);
    for (let i = 1; i < herein.length; i++) expect(herein[i][1] - herein[i - 1][1]).toBeGreaterThanOrEqual(RUHE_MS);
  });

  it('hält alles zurück, solange eine Akte offen ist', () => {
    const { herein } = spiele([{ art: 'zeitung', was: 'blatt', ab: 0 }], 20_000, { belegt: t => t < 9000 });
    expect(herein).toHaveLength(1);
    expect(herein[0][1]).toBeGreaterThanOrEqual(9000);
  });

  it('lässt liegen, was zu lange gewartet hat, aber keine Frage und keine Not', () => {
    const { herein, vorbei } = spiele([{ art: 'zeitung', was: 'blatt', ab: 0 }, { art: 'akte', was: 'frage', ab: 0 }, { art: 'dringend', was: 'hunger', ab: 0 }], 60_000, { belegt: t => t < 20_000, monat: t => Math.floor(t / 4000) });
    expect(vorbei).toEqual(['blatt']);
    expect(herein.map(x => x[0])).toEqual(['hunger', 'frage']);
  });

  it('der Frieden bleibt eine Nachricht, auch wenn die Monate bei vierfachem Tempo nur so fliegen', () => {
    // Ein Monat dauert sechs Sekunden, so lange wie die Ruhe. Akten und Berichte kommen zuerst und kosten jedes Mal eine.
    const alle = [{ art: 'frieden', was: 'vertrag', ab: 0 }, { art: 'ruecktritt', was: 'stuhl', ab: 0 }, { art: 'zeitung', was: 'blatt', ab: 0 }, { art: 'akte', was: 'frage', ab: 0 }] as const, { herein, vorbei } = spiele([...alle], 60_000, { belegt: t => t < 20_000, monat: t => Math.floor(t / 6000) });
    expect(herein.map(x => x[0])).toEqual(['vertrag', 'frage']);
    expect(vorbei).toEqual(['blatt', 'stuhl']);
  });

  it('eine Schlagzeile ist nach zwei Monaten alt, ein Bericht noch nicht', () => {
    const s = new Schlange(() => true, () => true, () => 0);
    expect(s.bitte('zeitung', 'z', 3, 4)).toBe('warte');
    expect(s.bitte('zeitung', 'z', 3, 5)).toBe('vorbei');
    expect(s.bitte('bericht', 'b', 3, 5)).toBe('warte');
  });

  it('wartet nicht auf jemanden, der nicht mehr hereinwill', () => {
    let t = 0;
    const s = new Schlange(() => true, () => false, () => t);
    expect(s.bitte('akte', 'a', 0)).toBe('warte');
    t = 1000; expect(s.bitte('zeitung', 'z', 0)).toBe('warte');
    t = 2600; expect(s.bitte('zeitung', 'z', 0)).toBe('ja');
  });

  it('macht bei „Viel“ gar nichts', () => {
    const { herein } = spiele(RANG.map(art => ({ art, was: art, ab: 0 })), 200, { ruhig: false, belegt: () => true });
    expect(herein.map(x => x[1])).toEqual(RANG.map(() => 0));
  });

  it('gibt nach dem Vergessen sofort wieder frei', () => {
    let t = 0;
    const s = new Schlange(() => true, () => false, () => t);
    s.ruhe(); s.vergiss();
    s.bitte('blase', 'b', 0); t = 500;
    expect(s.bitte('blase', 'b', 0)).toBe('ja');
  });
});

describe('Große Zeitungen', () => {
  const blatt = (nr: number, art: string, monat = 5) => ({ nr, monat, art }), nie = () => false, immer = () => true;
  it('kommen höchstens alle drei Monate, und Alltag gar nicht', () => {
    expect(grosseAusgabe([blatt(9, 'geraeumt'), blatt(8, 'gesetz')], 'normal', 5, -99, nie)?.nr).toBe(8);
    expect(grosseAusgabe([blatt(8, 'gesetz')], 'normal', 5, 3, nie)).toBeUndefined();
    expect(grosseAusgabe([blatt(8, 'geraeumt'), blatt(7, 'umfrageGut')], 'normal', 5, -99, immer)).toBeUndefined();
  });
  it('warten bei Wahl, Antritt, Rücktritt und Hunger nicht auf den Abstand', () => {
    expect(grosseAusgabe([blatt(9, 'gegnerAntritt'), blatt(8, 'friedeGut')], 'wenig', 5, 4, nie)?.nr).toBe(8);
    for (const art of ['wahlGewonnen', 'gegnerAntritt', 'ministerRuecktritt', 'hunger']) expect(grosseAusgabe([blatt(8, art)], 'normal', 5, 4, nie)?.art, art).toBe(art);
  });
  it('bringen den Frieden auch bei „Viel“ zuerst, danach die Gegenseite', () => {
    const neu = [blatt(9, 'gesetz'), blatt(8, 'gegnerRede'), blatt(7, 'friedeKnapp')];
    expect(naechsteAusgabe(neu, 6, 5)?.nr).toBe(7);
    expect(naechsteAusgabe(neu, 7, 5)?.nr).toBe(8);
    expect(naechsteAusgabe(neu, 8, 5)?.nr).toBe(9);
  });
  it('lassen den ersten Schuss vor wie den Frieden, und was zum Streit gehört, bleibt im Büro', () => {
    for (const wie of ['wenig', 'normal'] as const) expect(grosseAusgabe([blatt(9, 'wahlGewonnen'), blatt(8, 'kriegBeginn')], wie, 5, 4, nie)?.nr, wie).toBe(8);
    for (const art of ['kriegZug', 'kriegHeimkehr', 'kriegGedenken', 'waagehaus']) { expect(grosseAusgabe([blatt(8, art)], 'normal', 5, -99, nie)?.art).toBe(art); expect(grosseAusgabe([blatt(8, art)], 'wenig', 5, -99, nie)).toBeUndefined(); }
    for (const art of ['streitSpannung', 'streitUebergabe', 'streitVertrag', 'streitEinigung', 'kriegPost']) { if (art !== 'streitEinigung') expect(grosseAusgabe([blatt(8, art)], 'normal', 5, -99, immer)).toBeUndefined(); expect(naechsteAusgabe([blatt(8, art), blatt(7, 'besuch')], 6, 5)?.nr, art).toBe(7); expect(naechsteAusgabe([blatt(8, art)], 7, 5)).toBeUndefined(); }
  });
  it('bringen, was es je Krieg nur einmal gibt, auch kurz nach einer anderen und vor einer Entscheidung', () => {
    for (const art of ['kriegZug', 'kriegGedenken', 'waagehaus', 'streitEinigung']) { expect(grosseAusgabe([blatt(9, 'entscheidung'), blatt(8, art)], 'normal', 5, 4, immer)?.art, art).toBe(art); expect(grosseAusgabe([blatt(9, 'hunger'), blatt(8, art)], 'normal', 5, 4, immer)?.art, art).toBe('hunger'); }
    expect(grosseAusgabe([blatt(8, 'kriegHeimkehr')], 'normal', 5, 4, immer), 'davon erzählt schon ein Minister').toBeUndefined();
  });
  it('kommen nie mit einem alten Datum hinter den Kriegsblättern her', () => {
    for (const [art, spaet] of [['kriegBeginn', 1], ['friedeGut', 2], ['gesetz', 2]] as const) for (const da of [0, 1, 2, 5]) {
      const soll = da < spaet ? 8 : undefined;
      expect(grosseAusgabe([blatt(8, art)], 'normal', 5 + da, -99, nie)?.nr, `${art} nach ${da}`).toBe(soll); expect(naechsteAusgabe([blatt(8, art)], 7, 5 + da)?.nr, `${art} nach ${da}`).toBe(soll);
    }
  });
  it('zeigen nur Antworten, die du selbst gegeben hast', () => {
    expect(grosseAusgabe([blatt(8, 'entscheidung')], 'normal', 5, -99, nie)).toBeUndefined();
    expect(grosseAusgabe([blatt(8, 'entscheidung')], 'normal', 5, -99, immer)?.nr).toBe(8);
  });
  it('sind bei „Wenig“ nur Wahl, Antritt und Rücktritt', () => {
    expect(grosseAusgabe([blatt(9, 'gesetz'), blatt(8, 'hunger')], 'wenig', 5, -99, immer)).toBeUndefined();
    expect(grosseAusgabe([blatt(9, 'gesetz'), blatt(8, 'gegnerAntritt')], 'wenig', 5, -99, immer)?.nr).toBe(8);
  });
});

describe('Notlagen', () => {
  const staat = (hunger: number, kaelte: number, geld: number, imMonat = -5) => ({ staat: { hunger, kaelte, geld, vormonat: { geld: imMonat } } }), neu = new Set<string>();
  it('sind Hunger, Kälte und eine Kasse, die leer läuft', () => {
    expect(notlagen(staat(0, 0, 100), neu)).toEqual([]);
    expect(notlagen(staat(0.3, 0.2, 5), neu).map(x => x.nr)).toEqual(['hunger', 'kaelte', 'kasse']);
  });
  it('schlagen nicht an, wenn du dein Geld gerade verbaut hast', () => { expect(notlagen(staat(0, 0, 5, 20), neu)).toEqual([]); });
  it('gelten bei der Kasse erst als behoben, wenn wieder etwas darin ist', () => {
    expect(notlagen(staat(0, 0, 20), new Set(['kasse']))).toHaveLength(1);
    expect(notlagen(staat(0, 0, 45), new Set(['kasse']))).toEqual([]);
  });
});
