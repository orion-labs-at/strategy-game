import { aktenrat, angebote, fuehreAus, landrat, ministerVon, monat, neuePartie, profilVon, schritt, schritteProMonat, stilfrageOffen, type Aktion, type Partie } from '../src/logik';
import { AMTLISTE, ministerwerte, RUECKLAGE, VORSCHLAG, type Amt, type Aufgabe } from '../src/werte/kabinett';
import { STEUERLISTE, STEUERN, STEUERREGEL } from '../src/werte/steuern';

const SINNVOLL: Record<Amt, readonly Aufgabe[]> = { wirtschaft: ['raeumen', 'brot', 'guteHaeuser'], finanzen: ['steuernRunter', 'kasse'], inneres: ['bezirk', 'keinStreik'] };
/** Nach dem ersten Sieg steht das auf dem Wunschzettel und am Wahlabend. */
const WUNSCHAUFGABEN: readonly Aufgabe[] = ['laeden', 'wohnungen'];
/** N tut nichts. K lässt das Kabinett arbeiten und gibt Aufgaben. KB folgt dazu einmal im Monat der Beraterin. T treibt die Steuern hoch, bis die Leute genug haben. */
export type Weise = 'N' | 'K' | 'KB' | 'T';

/** Was dieser Spieler am Anfang eines Monats tut */
export function amtsgeschaefte(p: Partie, weise: Weise): void {
  const [s] = p.staaten, mach = (a: Aktion): boolean => fuehreAus(p, 0, a).ok;
  if (weise === 'T') for (const was of STEUERLISTE) mach({ art: 'steuer', was, satz: Math.min(s.steuern[was] + STEUERREGEL.schritt, STEUERN[was].max) });
  if (weise === 'N' || weise === 'T') return;
  if (monat(p) === 0) for (const amt of AMTLISTE) mach({ art: 'ernenne', amt, wer: VORSCHLAG[amt] });
  if (s.ereignis) mach({ art: 'entscheide', wahl: aktenrat(s)?.wahl ?? 2 });
  if (stilfrageOffen(p, s)) mach({ art: 'stadtfrage', stil: 'alt' });
  for (const amt of AMTLISTE) {
    const x = ministerVon(s, amt);
    if (!x || x.aufgabe) continue;
    const da = angebote(p, s, amt).filter(a => a.urteil !== 'nicht' && !a.zuTeuer && (a.was !== 'kasse' || s.geld < RUECKLAGE.richtlinie || ministerwerte(x.wer).ehrgeiz > 3)), a = [...s.amtszeit && amt === 'wirtschaft' ? WUNSCHAUFGABEN : [], ...SINNVOLL[amt]].map(was => da.find(y => y.was === was)).find(Boolean);
    if (a) mach({ art: 'auftrag', amt, was: a.was, bezirk: a.bezirk });
  }
  const r = weise === 'KB' && landrat(p).find(v => v.aktion);
  if (r) mach(r.aktion);
}

/** Regiert Westdeutschland bis zum Ende des Monats `bis` oder bis die Partie endet. */
export function regiere(p: Partie, weise: Weise, bis: number, jedenMonat?: (p: Partie) => void): Partie {
  const jeMonat = schritteProMonat(p);
  while (p.takt < bis * jeMonat && !p.ende) {
    if (p.takt % jeMonat === 1) { amtsgeschaefte(p, weise); jedenMonat?.(p); }
    schritt(p);
  }
  return p;
}
export const westpartie = (startwert: number): Partie => neuePartie(startwert, profilVon('westdeutschland'), 'land');

/** Prüfsumme über alles, was sich als JSON schreiben lässt */
export function abdruck(x: unknown): string {
  const text = JSON.stringify(x);
  let a = 0x811c9dc5, b = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) { const z = text.charCodeAt(i); a = Math.imul(a ^ z, 0x01000193); b = Math.imul(b ^ z, 0x5bd1e995) ^ (b >>> 15); }
  return [a, b].map(n => (n >>> 0).toString(16).padStart(8, '0')).join('');
}
/** Einen Schritt vor dem Ende des Monats `bis`, dann dieser letzte Schritt: die Partie davor und danach, wie sie ausging. */
export function vorUndNach(startwert: number, weise: Weise, bis: number): [string, string] {
  const p = regiere(westpartie(startwert), weise, bis - 1 / schritteProMonat(westpartie(startwert))), vorher = abdruck(p);
  schritt(p);
  return [vorher, abdruck([p.ende, p.staaten[0].politik.letzteWahl])];
}
