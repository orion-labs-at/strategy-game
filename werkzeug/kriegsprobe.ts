/*
 * Probeseite für das Bild des Kriegs auf der Karte, nur für die Entwicklung: General gegen General, ohne Oberfläche. Der Spielbau kennt sie nicht.
 * Aufruf mit `npm run dev`: /werkzeug/kriegsprobe.html?start=7&vorher=12&krieg=1&t=3&stufe=schoen&kamera=43,45.5,30&tag=0.1&monat=0.4&lebt
 * `vorher` sind die Monate Aufbau vor dem Krieg, `stand` stattdessen die Adresse eines Spielstands, `t` die Monate im Krieg. Mit `lebt` läuft er weiter, Maus und Mausrad bewegen die Karte.
 */
import type { Kriegsauftrag } from '../src/feldzugsicht';
import { Buehne, type Auftrag } from '../src/ansicht/buehne';
import type { Grafikstufe } from '../src/ansicht/grafikstufen';
import { alsText, ausText } from '../src/logik';
import { beginneKrieg } from '../src/logik/krieg';
import type { Beginn } from '../src/logik/feldzug';
import { neuesSpiel, type Karte, type Spiel } from '../src/schnittstelle';

const P = new URLSearchParams(location.search), zahl = (n: string, sonst: number): number => Number(P.get(n) ?? sonst), $ = (id: string): HTMLCanvasElement => document.getElementById(id) as HTMLCanvasElement;
const spiel: Spiel = neuesSpiel(zahl('start', 7));
const jetzt = (): number => { const { monat, anteil } = spiel.lage().zeit; return monat + anteil; };
/** Baut auf, was die Beraterin rät. So stehen Häuser, Straßen und Gleise da, wenn der Krieg kommt. */
function baueAuf(monate: number): void {
  for (let i = 0; jetzt() < monate; i++) {
    if (i % 20 === 0) { const w = spiel.entscheidungen()[0]?.wahlen.find(x => !x.grund); if (w) spiel.befehl(w.aktion); const r = spiel.berater().find(b => b.aktion && !b.fehlt); if (r) spiel.befehl(r.aktion!); }
    spiel.vergehe(0.25);
  }
}
if (P.has('stand')) spiel.laden(await (await fetch(P.get('stand')!)).text()); else baueAuf(zahl('vorher', 12));
/** Der Stand kurz vor dem Krieg. Jeder Krieg der Probe beginnt hier. */
const davor = spiel.speichern();
let uhr = 9, los = 0, zusatz: Partial<Kriegsauftrag> = {}, monat: number | null = P.has('monat') ? zahl('monat', 0) : null, plan: string | null = null, karte: Karte = spiel.karte(), ohne = false;
function krieg(startwert: number, beginn: Beginn = {}): void {
  const l = ausText(davor); if (!l.ok) throw new Error(l.grund);
  l.partie.startwert = startwert; beginneKrieg(l.partie, beginn); spiel.laden(alsText(l.partie)); spiel.befehl({ art: 'pause', an: false }); los = jetzt(); karte = spiel.karte();
}
const antworte = (): void => { const q = spiel.krieg.frage(); if (q) spiel.befehl({ art: 'krieg', befehl: q.wahl[q.rat ?? 0].befehl }); };
/** Spielt bis zu diesem Monat des Kriegs. Unterschrieben wird nur mit `frieden`. */
function bis(m: number, frieden = false): void {
  for (let i = 0; jetzt() - los < m && i < 20_000; i++) { const q = spiel.krieg.frage(); if (q && (frieden || q.id !== 'frieden')) antworte(); spiel.vergehe(0.25); if (spiel.krieg.bild()?.zustand === 2) break; }
  if (karte.stand !== spiel.karte().stand) karte = spiel.karte();
}
const buehne = new Buehne($('karte'), $('schilder'), karte);
buehne.stelleGrafik((P.get('stufe') ?? 'schoen') as Grafikstufe); buehne.kamera.richteAus(true);
const auftrag = (dt: number): Auftrag => {
  const lage = spiel.lage(), bild = ohne ? null : spiel.krieg.bild(plan), ruhig = P.has('ruhig');
  return { karte, lage: monat === null ? lage : { ...lage, zeit: { ...lage.zeit, monat: Math.floor(monat), anteil: monat % 1 } }, sekunden: dt, spielsekunden: dt, uhr: ruhig ? 2 : uhr, schwebt: -1, auswahl: -1, bauTyp: null, probe: null, plaetze: [], empfohlen: -1, tagnacht: tag > 0, krieg: bild && { lage: bild, schwebt: -1, wahl: -1, verbaende: [], ruhig, ...zusatz } };
};
let tag = zahl('tag', 0);
const stelleTag = (t: number): void => { tag = t; if (t > 0) buehne.tag.stelle(t); };
const blick = (x: number, y: number, e: number, dreh?: number): void => { buehne.kamera.fahreZu(x, y, e, true); if (dreh !== undefined) buehne.kamera.dreheUm(dreh); buehne.kamera.aktualisiere(1, true); };
function zeichne(n = 1, dt = 0.05): void { for (let i = 0; i < n; i++) { uhr += dt; buehne.kamera.aktualisiere(dt, true); if (tag > 0) buehne.tag.stelle(tag); buehne.zeichne(auftrag(dt)); } }
/** Rechnet Bilder, ohne sie zu malen. So kommen Figuren und Linie an, ohne dass jemand warten muss. */
function rechne(n: number, dt = 0.05): void { const m = (buehne as unknown as { maler: { render: unknown } }).maler, echt = m.render; m.render = () => {}; zeichne(n, dt); m.render = echt; }
Object.assign(window, { probe: {
  spiel, buehne, krieg, bis, blick, zeichne, rechne, stelleTag, davor, monat: (m: number | null) => { monat = m; }, plan: (id: string | null) => { plan = id; }, setze: (z: Partial<Kriegsauftrag>) => { zusatz = z; }, ohne: (x: boolean) => { ohne = x; }, stufe: (s: Grafikstufe) => buehne.stelleGrafik(s),
  lage: () => spiel.krieg.bild(plan), monate: () => jetzt() - los, zahlen: () => buehne.aufwand, speicher: () => { const { info } = (buehne as unknown as { maler: { info: { memory: object; programs: unknown[] | null } } }).maler; return { ...info.memory, programme: info.programs?.length }; },
} });
if (P.has('krieg')) { krieg(zahl('krieg', 1)); bis(zahl('t', 1)); }
const [kx, ky, ke] = (P.get('kamera') ?? '42.5,45.5,30').split(',').map(Number); blick(kx, ky, ke); stelleTag(tag); zeichne(3);
if (P.has('lebt')) {
  let vorher = performance.now(), zieht: { x: number; y: number } | null = null; const k = buehne.kamera;
  const lauf = (jetzt: number): void => { const dt = Math.min(0.1, (jetzt - vorher) / 1000); vorher = jetzt; antworte(); spiel.vergehe(dt / spiel.krieg.tempo()); if (spiel.karte().stand !== karte.stand) karte = spiel.karte(); uhr += dt; k.aktualisiere(dt, false); buehne.zeichne(auftrag(dt)); requestAnimationFrame(lauf); }; requestAnimationFrame(lauf);
  addEventListener('wheel', e => k.zoome(Math.exp(-e.deltaY / 700), e.clientX, e.clientY)); addEventListener('pointerdown', e => { zieht = { x: e.clientX, y: e.clientY }; }); addEventListener('pointerup', () => { zieht = null; }); addEventListener('pointermove', e => { const p = { x: e.clientX, y: e.clientY }; if (zieht) { k.ziehe(zieht, p); zieht = p; } });
}
addEventListener('resize', () => zeichne()); document.body.dataset.fertig = '1';
