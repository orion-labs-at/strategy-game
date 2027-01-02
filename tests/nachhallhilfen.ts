import { feldzugVon, fuehreAus, neuePartie, profilVon, schritt, schritteProMonat, type Kriegsbefehl, type Partie, type Staat } from '../src/logik';
import { kriegsfrage } from '../src/feldzugsicht';
import { regiere } from './amtszeithilfen';
import { ereigniswerte } from '../src/werte/ereignisse';
import { satz, zitat } from '../src/werte/themen';

/* Spielt eine Partie von der eigenen Armee bis in die Jahre danach, auf jedem der fünf Wege. */

const JE = schritteProMonat({ umfang: 'land' });
export type Weg = 'uebergabe' | 'vertrag' | 'gekauft' | 'einigung' | 'krieg';
const satt = (s: Staat): void => { s.geld = Math.max(s.geld, 500); for (const w of ['stahl', 'nahrung', 'kohle', 'gueter'] as const) s.vorrat[w] = Math.max(s.vorrat[w], 300); };
/** Der erste Wahlsieg mit Startwert 2 in Monat 30. Wird nur einmal gespielt. */
let sieg = '';
export function amTagDanach(): [Partie, Staat] { sieg ||= JSON.stringify(regiere(neuePartie(2, profilVon('westdeutschland'), 'land'), 'KB', 30 + 1 / JE)); const p = JSON.parse(sieg) as Partie; return [p, p.staaten[0]]; }
/** Dazu das Ja zur Armee, und sonst liegt nichts auf dem Tisch. */
export function mitArmee(): [Partie, Staat] {
  const [p, s] = amTagDanach(), { titel, wahlen } = ereigniswerte('wiederaufbau'); satt(s);
  p.chronik = p.chronik.filter(x => x.anlass !== 'gebrochen'); p.chronik.push({ nr: ++p.nummer, monat: 6, text: `${satz(titel)} Deine Antwort: ${zitat(wahlen[2].name)}.`, art: 'entscheidung', bezirk: -1, wichtig: true, ton: 'beides' });
  s.politik.gesetze.presse = 0; s.naht = s.kabinett!.akte = null; s.nachspiel = []; s.ereignisAb = 999;
  const e = fuehreAus(p, 0, { art: 'armee', form: 'pflicht' }); if (!e.ok) throw new Error(e.grund); return [p, s];
}
const befiehl = (p: Partie, befehl: Kriegsbefehl): void => { const e = fuehreAus(p, 0, { art: 'krieg', befehl }); if (!e.ok) throw new Error(e.grund); };
/** Geht diesen Weg und danach `monate` weiter. `jeden` sieht jeden Schritt, `schon` beendet das Spiel früher. */
export function spieleWeg([p, s]: [Partie, Staat], weg: Weg, monate: number, jeden: (p: Partie) => void = () => {}, schon: (p: Partie) => boolean = () => false): Partie {
  let rest = Infinity;
  for (let i = 0; i < 160 * JE && !p.ende && rest > 0 && !schon(p); i++) {
    const v = p.krieg?.vorlauf, f = feldzugVon(p), q = kriegsfrage(p); satt(s);
    if (v?.frage === 'zwischenland') befiehl(p, { art: 'kurs', kurs: weg === 'gekauft' ? 'zahlen' : weg === 'uebergabe' || weg === 'einigung' ? 'reden' : 'fordern' });
    if (v && weg === 'uebergabe' && v.kurs === 'reden' && s.wehr!.divisionen === s.wehr!.soll) befiehl(p, { art: 'kurs', kurs: 'fordern' });
    if (v?.frage === 'mobil') befiehl(p, { art: 'mobil', wahl: weg === 'uebergabe' ? 'reserve' : 'beobachten' });
    if (v?.frage === 'ultimatum') befiehl(p, { art: 'ultimatum', wahl: weg === 'vertrag' ? 'vertrag' : 'ablehnen' });
    if (f && q) befiehl(p, q.wahl[q.rat ?? 0].befehl);
    if (p.krieg?.ende && rest === Infinity) rest = monate * JE;
    schritt(p); jeden(p); rest--;
  }
  return p;
}
