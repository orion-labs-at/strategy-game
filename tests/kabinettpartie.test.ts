import { describe, expect, it } from 'vitest';
import { aktenrat, angebote, ministerVon, monat, neuePartie, fuehreAus, profilVon, schritt, schritteProMonat, stilfrageOffen, vertretungen, type Aktion, type Partie } from '../src/logik';
import { AMTLISTE, ministerwerte, REGLER, RUECKLAGE, VORSCHLAG, type Amt, type Aufgabe, type MinisterNr } from '../src/werte/kabinett';

/** Was eine vernünftige Person aufträgt: nur was zu schaffen ist, und Sparen nur, wenn wenig da ist oder jemand Ehrgeiziges sonst leer ausgeht */
const SINNVOLL: Record<Amt, readonly Aufgabe[]> = { wirtschaft: ['raeumen', 'brot', 'guteHaeuser'], finanzen: ['steuernRunter', 'kasse'], inneres: ['bezirk', 'keinStreik'] };
const FAEHIG: Record<Amt, MinisterNr> = { wirtschaft: 'vahrenkamp', finanzen: 'oelkers', inneres: 'reuschling' };

/** Eine ganze Wahlperiode, in der nur die Minister arbeiten. Der Spieler antwortet nach ihrem Rat, beim Lohnstreit mit Kohle, lässt die Städte alt aufbauen und gibt Aufgaben. */
function amtszeit(startwert: number, leute: Record<Amt, MinisterNr>): { anteil: number; akten: number; sitzungen: number; fertig: number } {
  const p: Partie = neuePartie(startwert, profilVon('westdeutschland'), 'land'), [s] = p.staaten, jeMonat = schritteProMonat(p), mach = (a: Aktion): boolean => fuehreAus(p, 0, a).ok;
  let akten = 0, sitzungen = 0, letzte: unknown = null;
  for (const amt of AMTLISTE) mach({ art: 'ernenne', amt, wer: leute[amt] });
  for (let i = 0; i < 30 * jeMonat && !p.ende; i++) {
    if (i % jeMonat === 1) {
      if (s.ereignis) {
        if (s.ereignis !== letzte) akten++;
        letzte = s.ereignis;
        if (vertretungen(s).length) sitzungen++;
        mach({ art: 'entscheide', wahl: aktenrat(s)?.wahl ?? 2 });
      }
      if (stilfrageOffen(p, s)) mach({ art: 'stadtfrage', stil: 'alt' });
      for (const amt of AMTLISTE) {
        const x = ministerVon(s, amt);
        if (!x || x.aufgabe) continue;
        const da = angebote(p, s, amt).filter(a => a.urteil !== 'nicht' && !a.zuTeuer && (a.was !== 'kasse' || s.geld < RUECKLAGE.richtlinie || ministerwerte(x.wer).ehrgeiz > 3)), a = SINNVOLL[amt].map(was => da.find(y => y.was === was)).find(Boolean);
        if (a) mach({ art: 'auftrag', amt, was: a.was, bezirk: a.bezirk });
      }
    }
    schritt(p);
  }
  expect(monat(p)).toBe(30);
  return { anteil: s.politik.letzteWahl!.anteil, akten, sitzungen, fertig: s.kabinett!.buch.filter(e => e.art === 'aufgabe' && e.gut).length };
}
const mittel = (liste: number[]): number => liste.reduce((n, x) => n + x, 0) / liste.length;

describe('Eine Wahlperiode, in der nur das Kabinett arbeitet', () => {
  const werte = [1, 614, 1227, 1840], ruhig = werte.map(w => amtszeit(w, VORSCHLAG)), faehig = werte.map(w => amtszeit(w, FAEHIG));

  it('die Wahl bleibt mit dem Vorschlag der Beraterin offen, und drei Fähige machen es besser', () => {
    const a = mittel(ruhig.map(x => x.anteil)), b = mittel(faehig.map(x => x.anteil));
    expect(a, ruhig.map(x => x.anteil.toFixed(1)).join(' ')).toBeGreaterThan(44);
    expect(a).toBeLessThan(57);
    expect(b, faehig.map(x => x.anteil.toFixed(1)).join(' ')).toBeGreaterThan(a + 1);
  });

  it('dir bleiben höchstens fünf Akten und genau eine Sitzung', () => {
    for (const x of [...ruhig, ...faehig]) {
      expect(x.akten).toBeLessThanOrEqual(REGLER.normal.akten);
      expect(x.sitzungen).toBe(1);
      expect(x.fertig).toBeGreaterThan(0);
    }
  });
});
