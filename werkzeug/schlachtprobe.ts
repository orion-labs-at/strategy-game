/*
 * Probeseite für das Bild der Stadtschlacht, nur für die Entwicklung: General gegen General, ohne Oberfläche. Der Spielbau kennt sie nicht.
 * Aufruf mit `npm run dev`: /werkzeug/schlachtprobe.html?stadt=dreiwasser&seite=0&start=1&t=120&stufe=schoen&kamera=24,20,30,0.3&wahl=0,1&lebt
 */
import { Schlachtbuehne, type Schlachtauftrag } from '../src/ansicht/schlacht/schlachtbuehne';
import type { Grafikstufe } from '../src/ansicht/grafikstufen';
import { befiehl, ereignisse, neueSchlacht, schritt, SCHRITT, verbandsansichten, type Seite } from '../src/schlachtsicht';

const P = new URLSearchParams(location.search), wir = Number(P.get('seite') ?? 1) as Seite, k = neueSchlacht({ startwert: Number(P.get('start') ?? 1), stadt: P.get('stadt') ?? 'wien' }), feld = document.getElementById('feld')!;
const buehne = new Schlachtbuehne(feld, k, wir, { grafik: (P.get('stufe') ?? 'schoen') as Grafikstufe, schrift: Number(P.get('schrift') ?? 1) });
let sekunden = 0, uhr = 0, zusatz: Partial<Schlachtauftrag> = {};
const wahl = (P.get('wahl') ?? '').split(',').filter(Boolean).map(Number);
const zeichne = (rest = 1): void => buehne.zeichne({ schlacht: k, wir, rest, sekunden: sekunden - (1 - rest) * SCHRITT, uhr, auswahl: wahl, ruhig: P.has('ruhig'), ...zusatz });
const los = (): void => { if (k.phase === 'aufstellung') befiehl(k, 0, { art: 'los' }); };
/** Rechnet bis zu dieser Sekunde. Die letzten Sekunden werden mitgezeichnet, damit Figuren, Türme und Brände stimmen. */
function bis(t: number, vorlauf = 12): void {
  los(); const maler = (buehne as unknown as { maler: { render: unknown } }).maler, echt = maler.render; maler.render = () => {};
  while (k.phase === 'gefecht' && k.takt * SCHRITT < t) { schritt(k); sekunden = k.takt * SCHRITT; uhr += SCHRITT; buehne.ereignisse(ereignisse(k, wir), sekunden); if (t - sekunden < vorlauf || k.takt % 8 === 0) for (const r of t - sekunden < 3 ? [0.33, 0.66, 1] : [1]) zeichne(r); }
  maler.render = echt;
}
const stand = (): unknown => ({ sekunden, phase: k.phase, verbaende: verbandsansichten(k, wir).map(v => [v.nr, v.deiner ? 'wir' : 'er', v.art, v.haltung, Math.round(v.staerke), v.lage.map(Math.round).join(':'), v.gesehenVor ? `vor ${v.gesehenVor}` : v.feuertAuf ? 'feuert' : ''].join(' ')), haeuser: k.haeuser.filter(h => h > 0).length, bruecke: k.bruecke, zaehler: { ...buehne.zaehler } });
Object.assign(window, { buehne, k, bis, zeichne, stand, setze: (z: Partial<Schlachtauftrag>) => { zusatz = z; zeichne(); }, speicher: () => { const m = (buehne as unknown as { maler: { info: { memory: object; programs: unknown[] | null } } }).maler; return { ...m.info.memory, programme: m.info.programs?.length ?? 0 }; } });
const kamera = P.get('kamera')?.split(',').map(Number);
if (kamera) { const c = (buehne as unknown as { kamera: { fahreZu(x: number, y: number, e: number, s: boolean): void; dreheUm(w: number): void } }).kamera; buehne.blick.fahreZu([kamera[0], kamera[1]], true); const o = c as unknown as { x: number; y: number }; c.fahreZu(o.x, o.y, kamera[2] ?? 30, true); if (kamera[3]) c.dreheUm(kamera[3]); }
if (P.has('t')) bis(Number(P.get('t'))); zeichne(); uhr += 2; zeichne();
if (P.has('lebt')) { los(); let vorher = performance.now(), rest = 0, bilder = 0; const lauf = (jetzt: number): void => { const d = Math.min(0.1, (jetzt - vorher) / 1000); vorher = jetzt; uhr += d; rest += d / SCHRITT; while (rest >= 1) { rest--; if (k.phase === 'gefecht') { schritt(k); sekunden = k.takt * SCHRITT; buehne.ereignisse(ereignisse(k, wir), sekunden); } } zeichne(k.phase === 'gefecht' ? rest : 1); Object.assign(window, { bilder: ++bilder }); requestAnimationFrame(lauf); }; requestAnimationFrame(lauf); }
addEventListener('resize', () => { buehne.groesse(); zeichne(); });
document.title = 'fertig';
