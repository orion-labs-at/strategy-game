import { expect, it } from 'vitest';
import { kriegsfrage } from '../src/feldzugsicht';
import { ausblick, ausgangVon, feldzugVon, fuehreAus, monat, schritt, schritteProMonat, type Aktion, type Partie } from '../src/logik';
import { streitblatt } from '../src/streitsicht';
import { amtsgeschaefte, regiere, westpartie } from './amtszeithilfen';

/* Kleine Probe zu den Messwerten in REGELN.md, Abschnitt 27. Zwölf Partien sagen nur, ob etwas grob verrutscht ist, deshalb sind die Grenzen weit. */
const PARTIEN = 12, AB = 4_100_000, kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
interface Ausgang { anteil: number; gewonnen: boolean; krieg: string; ende: number; minus: number; falsch: number }
/** Vom Tag nach dem ersten Sieg bis nach der zweiten Wahl: Armee ja oder nein, und ob er fordert oder redet */
function zweiteAmtszeit(p: Partie, armee: boolean, kurs: 'fordern' | 'reden'): Ausgang {
  const [s] = p.staaten, je = schritteProMonat(p), mach = (a: Aktion): boolean => fuehreAus(p, 0, a).ok, l: Ausgang = { anteil: 0, gewonnen: false, krieg: '', ende: 0, minus: 0, falsch: 0 }; let sagt: [string, number] | null = null;
  while (!p.ende && p.takt < 78 * je + 1) {
    const f = feldzugVon(p), v = p.krieg?.vorlauf;
    if (p.takt % je === 1) {
      if (s.ereignis?.art === 'armee') mach({ art: 'entscheide', wahl: armee ? 3 : 1 });
      if (armee && !s.wehr && monat(p) >= 35) mach({ art: 'armee', form: 'pflicht' });
      if (!s.werke?.length) mach({ art: 'grosswerk', was: 'fernsehturm' });
      amtsgeschaefte(p, 'KB'); if (s.geld < 0) l.minus++;
      if (v && (v.kurs !== kurs || v.frage === 'zwischenland')) mach({ art: 'krieg', befehl: { art: 'kurs', kurs } });
      if (sagt && monat(p) >= sagt[1]) { if (sagt[0] === 'mobil' && v?.stufe !== 'mobil' || sagt[0] === 'ultimatum' && v?.stufe !== 'ultimatum' && !f) l.falsch++; sagt = null; }
      const a = ausblick(p, s); sagt = a && a.was !== 'wahl' ? sagt ?? [a.was, a.monat] : null;
    }
    const q = p.krieg ? kriegsfrage(p) ?? streitblatt(p) : null;
    if (q && q.id !== 'zwischenland') { const w = f ? q.wahl[q.rat ?? 0] : q.wahl.find(x => x.id === (q.id === 'mobil' ? 'reserve' : 'ablehnen')); if (w && !mach({ art: 'krieg', befehl: w.befehl })) mach({ art: 'krieg', befehl: { art: 'mobil', wahl: 'beobachten' } }); }
    if (p.krieg?.ende && !l.ende) { l.ende = p.krieg.ende.monat; l.krieg = ausgangVon(p.krieg.ende); }
    schritt(p);
  }
  const w = s.politik.letzteWahl!; l.gewonnen = w.monat === 78 && w.gewonnen; l.anteil = p.ende?.art === 'gestuerzt' ? 0 : w.anteil; return l;
}
it('Nach dem ersten Sieg ist keiner der Wege sicher und keiner verloren: ohne Armee, mit Reden und mit einem Krieg', () => {
  const nein: Ausgang[] = [], reden: Ausgang[] = [], krieg: Ausgang[] = [];
  for (let i = 0; i < PARTIEN; i++) { const p = regiere(westpartie(AB + 617 * i), 'KB', 30 + 1 / 96); if (p.ende) continue; nein.push(zweiteAmtszeit(kopie(p), false, 'reden')); reden.push(zweiteAmtszeit(kopie(p), true, 'reden')); krieg.push(zweiteAmtszeit(p, true, 'fordern')); }
  const siege = (l: Ausgang[]): number => l.filter(x => x.gewonnen).length, mittel = (l: Ausgang[]): number => l.reduce((n, x) => n + x.anteil, 0) / l.length; expect(nein.length).toBeGreaterThanOrEqual(10);
  const lage = JSON.stringify({ siege: [nein, reden, krieg].map(siege), mittel: [nein, reden, krieg].map(mittel), reden: reden.map(x => `${x.krieg} ${x.ende}`), krieg: krieg.map(x => `${x.krieg} ${x.ende}`) });
  for (const l of [nein, reden, krieg]) { expect(siege(l), lage).toBeGreaterThanOrEqual(2); expect(siege(l), lage).toBeLessThanOrEqual(nein.length - 1); expect(l.every(x => !x.minus), lage).toBe(true); }
  expect(nein.every(x => !x.krieg), lage).toBe(true); expect(reden.filter(x => x.krieg === 'einigung' && x.ende < 78).length, lage).toBeGreaterThanOrEqual(nein.length - 1); expect(reden.every(x => !x.krieg || x.krieg === 'einigung'), lage).toBe(true); expect(mittel(reden) - mittel(nein), lage).toBeGreaterThan(-8); expect(Math.abs(mittel(krieg) - mittel(nein)), lage).toBeLessThan(10);
  expect(krieg.filter(x => x.krieg && x.ende < 78).length, lage).toBeGreaterThanOrEqual(nein.length - 1); expect(krieg.reduce((n, x) => n + x.falsch, 0), lage).toBeLessThanOrEqual(2);
}, 600_000);
