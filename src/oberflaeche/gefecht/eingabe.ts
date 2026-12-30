import type { Befehlsart, Punkt } from '../../schlachtsicht';
import type { Gefecht } from './gefecht';

export type Handlung =
  | { art: 'befehl'; befehl: Befehlsart } | { art: 'pause' | 'alle' | 'general' | 'anlass' | 'beginne' | 'plan' | 'bestaetige' | 'zurueck' }
  | { art: 'tempo'; stufe: 1 | 2 } | { art: 'naechster' | 'drehe' | 'zoome'; schritt: 1 | -1 };
type Taste = Pick<KeyboardEvent, 'key' | 'code' | 'shiftKey' | 'ctrlKey' | 'metaKey' | 'altKey'>;
const BEFEHLSTASTEN: Readonly<Record<string, Befehlsart>> = { v: 'vorruecken', h: 'halten', u: 'umgehen', f: 'unterstuetzen', z: 'zurueck' };
const EINFACH: Readonly<Record<string, Handlung>> = {
  ' ': { art: 'pause' }, '1': { art: 'tempo', stufe: 1 }, '2': { art: 'tempo', stufe: 2 }, g: { art: 'general' }, n: { art: 'anlass' }, b: { art: 'beginne' }, p: { art: 'plan' }, enter: { art: 'bestaetige' }, escape: { art: 'zurueck' },
  q: { art: 'drehe', schritt: -1 }, e: { art: 'drehe', schritt: 1 }, '+': { art: 'zoome', schritt: 1 }, '-': { art: 'zoome', schritt: -1 },
};
/** Buchstabe des Befehls, wie er auf dem Knopf steht */
export const tasteZu = (b: Befehlsart): string => Object.keys(BEFEHLSTASTEN).find(t => BEFEHLSTASTEN[t] === b)!.toUpperCase();
/** Was eine Taste im Gefecht bedeutet. Pfeile und WASD stehen in `RICHTUNG`. */
export function handlungZu(e: Taste): Handlung | null {
  const t = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && !e.altKey && t === 'a') return { art: 'alle' };
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  if (t === 'tab') return { art: 'naechster', schritt: e.shiftKey ? -1 : 1 };
  return BEFEHLSTASTEN[t] ? { art: 'befehl', befehl: BEFEHLSTASTEN[t] } : EINFACH[t] ?? null;
}
const RICHTUNG: Readonly<Record<string, Punkt>> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

/** Ab so vielen Bildpunkten ist es ein Ziehen und kein Klick mehr, wie in der Partie */
const ZIEHEN_AB = 5;
/** Ein Druck auf Q oder E dreht so weit wie so viele Bildpunkte mit der Maus. */
const DREHSCHRITT = 130;

type Griff = { x: number; y: number; vonX: number; vonY: number; taste: number; zieht: boolean; dazu: boolean; dreht: boolean; /** Woran gezogen wird */ was: 'rahmen' | 'pfeil' | 'verband' | 'barrikade' | 'karte'; nr: number };

/** Hängt Maus und Tasten ans Gefecht. Alles endet mit dem Signal. */
export function richteEingabeEin(g: Gefecht, signal: AbortSignal): void {
  const { lauf } = g;
  let griff: Griff | null = null;
  const gedrueckt = new Map<string, Punkt>(), lenke = (): void => { g.richtung = [...gedrueckt.values()].reduce<Punkt>((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]); };

  const zeiger = (e: PointerEvent): void => { const r = g.feld.getBoundingClientRect(); g.maus = { x: e.clientX - r.x, y: e.clientY - r.y }; lauf.marke = -1; lauf.tastatur = false; };
  /** Eine neue Leinwand entsteht, wenn sich die Grafikstufe ändert. Deshalb hängt alles an dem Feld darum. */
  const auf = <K extends keyof HTMLElementEventMap>(art: K, tu: (e: HTMLElementEventMap[K]) => void, passiv = true): void => g.feld.addEventListener(art, tu, { signal, passive: passiv });

  auf('pointerdown', e => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    g.feld.setPointerCapture(e.pointerId);
    zeiger(e);
    const { x, y } = g.maus!, t = g.buehne.treffer(x, y), eigen = t.verband !== null && lauf.eigene().some(v => v.nr === t.verband), stellt = lauf.phase === 'aufstellung', sperre = stellt && t.stelle !== null ? lauf.barrikaden().find(b => b.stelle === t.stelle) : undefined;
    const was = e.button ? 'karte' : lauf.befehl ? 'pfeil' : eigen ? stellt ? 'verband' : 'pfeil' : sperre ? 'barrikade' : 'rahmen';
    griff = { x, y, vonX: x, vonY: y, taste: e.button, zieht: false, dazu: e.shiftKey, dreht: e.button === 2 && e.shiftKey, was, nr: eigen ? t.verband! : sperre?.nr ?? -1 };
  });
  auf('pointermove', e => {
    zeiger(e);
    if (!griff) return;
    const { x, y } = g.maus!;
    if (!griff.zieht && Math.hypot(x - griff.x, y - griff.y) >= ZIEHEN_AB) {
      griff.zieht = true;
      if (griff.was === 'verband') { lauf.waehle([griff.nr]); g.zieht = 'verband'; }
      else if (griff.was === 'barrikade') { lauf.waehleBarrikade(griff.nr); g.zieht = 'barrikade'; }
      else if (griff.was === 'pfeil') { if (!lauf.befehl && !lauf.auswahl.includes(griff.nr)) lauf.waehle([griff.nr]); g.zieht = 'pfeil'; }
      g.feld.classList.toggle('zieht', griff.was === 'karte');
    }
    if (!griff.zieht) return;
    if (griff.was === 'karte') { if (griff.dreht) g.buehne.blick.drehe(x - griff.x); else g.buehne.blick.schiebe(griff.x - x, griff.y - y); g.gelenkt(); griff.x = x; griff.y = y; }
    if (griff.was === 'rahmen') g.rahmen = [Math.min(x, griff.vonX), Math.min(y, griff.vonY), Math.abs(x - griff.vonX), Math.abs(y - griff.vonY)];
  });
  const ende = (e: PointerEvent, zaehlt: boolean): void => {
    if (!griff) return;
    const { was, zieht, taste, dazu, nr } = griff, { rahmen } = g;
    griff = null; g.rahmen = null; g.zieht = null;
    g.feld.classList.remove('zieht');
    if (!zaehlt || g.gesperrt) return;
    zeiger(e);
    const t = g.buehne.treffer(g.maus!.x, g.maus!.y);
    if (zieht) {
      if (was === 'rahmen') { const drin = g.buehne.imRahmen(rahmen!); if (drin.length || !dazu) lauf.waehle(drin, dazu); g.zeigeAn(); }
      if (was === 'pfeil') g.schicke(g.zielfeld(t));
      if (was === 'verband') g.stelleHin(nr, t.feld);
      if (was === 'barrikade') g.stelleBarrikade(nr, t.feld);
      return;
    }
    if (taste === 2) { if (lauf.phase === 'aufstellung') { if (lauf.auswahl.length === 1) g.stelleHin(lauf.auswahl[0], t.feld); } else if (lauf.auswahl.length) g.schicke(g.zielfeld(t)); return; }
    if (taste !== 0) return;
    if (lauf.befehl) g.schicke(g.zielfeld(t));
    else if (was === 'barrikade') { lauf.waehleBarrikade(nr); g.zeigeAn(); }
    else if (nr >= 0) { lauf.waehle([nr], dazu); g.zeigeAn(); }
    else g.klickeBoden(t);
  };
  auf('pointerup', e => ende(e, true));
  auf('pointercancel', e => ende(e, false));
  auf('pointerleave', () => { if (!griff) g.maus = null; });
  auf('contextmenu', e => e.preventDefault(), false);
  auf('wheel', e => { e.preventDefault(); const r = g.feld.getBoundingClientRect(), weg = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; g.buehne.blick.zoome(-Math.max(-1.5, Math.min(1.5, weg / 100)), e.clientX - r.x, e.clientY - r.y); g.gelenkt(); }, false);

  addEventListener('keydown', e => {
    if (g.gesperrt) return;
    const hin = RICHTUNG[e.code], ziel = e.target as HTMLElement;
    if (hin && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (e.code.startsWith('Arrow') && lauf.zielt) { lauf.ruecke(g.imFeld(hin)); g.maus = null; g.zeigeAn(); g.folgeMarke(); return; }
      gedrueckt.set(e.code, hin); lenke(); return;
    }
    // Wer mit der Tastatur auf einem Knopf steht, löst ihn aus. Nach einem Mausklick heißt die Leertaste Pause.
    if ((e.key === ' ' || e.key === 'Enter') && ziel instanceof HTMLButtonElement) { if (ziel.matches(':focus-visible')) return; ziel.blur(); }
    const h = handlungZu(e);
    if (!h) return;
    e.preventDefault(); lauf.tastatur = true;
    if (e.repeat && h.art !== 'drehe' && h.art !== 'zoome') return;
    if (h.art === 'drehe') { g.buehne.blick.drehe(h.schritt * DREHSCHRITT); g.gelenkt(); }
    else if (h.art === 'zoome') { g.buehne.blick.zoome(h.schritt * 2, g.feld.clientWidth / 2, g.feld.clientHeight / 2); g.gelenkt(); }
    else g.tue(h);
  }, { signal });
  addEventListener('keyup', e => { if (gedrueckt.delete(e.code)) lenke(); }, { signal });
  addEventListener('blur', () => { gedrueckt.clear(); lenke(); }, { signal });
  // Nach einem Mausklick auf einen Knopf gehört die Leertaste wieder der Pause.
  g.wurzel.addEventListener('click', e => { if (e.detail > 0) (e.target as HTMLElement).closest('button')?.blur(); }, { signal });

  // Kleine Lagekarte: Klicken und Ziehen führt die Kamera.
  const { karte } = g.leisten;
  let fuehrt = false;
  const springe = (e: PointerEvent): void => { g.buehne.blick.fahreZu(g.leisten.ortAufKarte(e.clientX, e.clientY), true); g.gelenkt(); };
  karte.addEventListener('pointerdown', e => { fuehrt = true; karte.setPointerCapture(e.pointerId); springe(e); }, { signal });
  karte.addEventListener('pointermove', e => { if (fuehrt) springe(e); }, { signal });
  for (const art of ['pointerup', 'pointercancel'] as const) karte.addEventListener(art, () => { fuehrt = false; }, { signal });
}
