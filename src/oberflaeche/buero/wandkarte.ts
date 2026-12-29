import { ton } from '../../ansicht/farben';
import { gebieteVon, innere, schriftplaetze } from '../../ansicht/grenzen';
import type { Punkt } from '../../ansicht/kamera';
import { laune, LAUNEN, launenfarbe } from '../../ansicht/stimmungsbild';
import { ganzeProzent, type Gegenstation } from '../../schnittstelle';
import type { Leitstand } from '../leitstand';
import { h, svg } from './baustein';

interface Umriss { fuer: string; bezirke: string[]; grenzen: string; orte: Punkt[]; kasten: [number, number, number, number]; staedte: { x: number; y: number; sitz: boolean }[] }
let merk: Umriss | null = null;

const zug = (p: readonly Punkt[]): string => p.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(2)} ${q.y.toFixed(2)}`).join('');

/** Linien der Landkarte. In `land` stehen die Bezirke fest, in `europa` wächst das Gebiet mit. */
function umriss({ karte, lage }: Leitstand): Umriss {
  const fuer = `${lage.startwert}/${lage.umfang}/${lage.umfang === 'land' ? '' : karte.stand}`;
  if (merk?.fuer === fuer) return merk;
  const g = gebieteVon(karte, lage.staat.nr), bezirke = lage.staat.bezirke.map((_, nr) => (g.umrisse.get(nr) ?? []).map(r => `${zug(r)}Z`).join(''));
  const alle = lage.staat.bezirke.flatMap((_, nr) => (g.umrisse.get(nr) ?? []).flat()), xs = alle.map(p => p.x), ys = alle.map(p => p.y);
  const x = Math.min(...xs) - 1.5, y = Math.min(...ys) - 1.5;
  const orte = lage.umfang === 'land' ? schriftplaetze(karte).map(l => l[0]) : [{ x: xs.reduce((n, v) => n + v, 0) / xs.length, y: ys.reduce((n, v) => n + v, 0) / ys.length }];
  return merk = { fuer, bezirke, grenzen: innere(g).map(z => zug(z.punkte)).join(''), orte, kasten: [x, y, Math.max(...xs) + 1.5 - x, Math.max(...ys) + 1.5 - y], staedte: karte.staedte.map(s => ({ x: s.x, y: s.y, sitz: s.sitz })) };
}

/**
 * Landkarte in Stimmungsfarben. Schräge Striche heißen unzufrieden, Punkte gespalten, glatt zufrieden.
 * Die Karte ist für die Maus. Wer mit der Tastatur kommt, nimmt die Liste daneben.
 */
export function wandkarte(leitstand: Leitstand, gewaehlt: number, waehle: (bezirk: number) => void): SVGElement {
  const u = umriss(leitstand), { bezirke } = leitstand.lage.staat;
  return svg('svg', { class: 'bu-karte', viewBox: u.kasten.map(v => v.toFixed(1)).join(' '), 'aria-hidden': 'true' },
    svg('defs', {},
      svg('pattern', { id: 'bu-strich', width: 1.5, height: 1.5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, svg('rect', { width: 0.42, height: 1.5, fill: '#5b1a12', opacity: 0.55 })),
      svg('pattern', { id: 'bu-punkt', width: 1.7, height: 1.7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(30)' }, svg('circle', { cx: 0.85, cy: 0.85, r: 0.27, fill: '#6b4a10', opacity: 0.75 }))),
    ...bezirke.map((b, nr) => {
      const art = laune(b.zustimmung);
      return svg('g', { class: `bu-land${nr === gewaehlt ? ' an' : ''}`, 'data-merk': `l-${nr}`, onclick: () => waehle(nr) },
        svg('path', { d: u.bezirke[nr], fill: ton(launenfarbe(b.zustimmung), 0.22), 'fill-rule': 'evenodd' }),
        art < 2 && svg('path', { d: u.bezirke[nr], fill: `url(#bu-${art ? 'punkt' : 'strich'})`, 'fill-rule': 'evenodd' }),
        svg('title', {}, `${b.name}: ${ganzeProzent(b.zustimmung)} %, ${LAUNEN[art]}`));
    }),
    svg('path', { d: u.grenzen, fill: 'none', stroke: '#3b2f1d', 'stroke-width': 0.35, 'stroke-dasharray': '1 0.6', 'pointer-events': 'none', 'data-merk': 'grenzen' }),
    ...bezirke.map((_, nr) => svg('path', { class: `bu-rand${nr === gewaehlt ? ' an' : ''}`, d: u.bezirke[nr], fill: 'none' })),
    ...u.staedte.map(s => svg('circle', { cx: s.x, cy: s.y, r: s.sitz ? 0.75 : 0.45, fill: s.sitz ? '#8f1f16' : '#3b2f1d', 'pointer-events': 'none' })),
    ...bezirke.map((b, nr) => u.orte[nr] && svg('text', { x: u.orte[nr].x.toFixed(1), y: (u.orte[nr].y + 1.2).toFixed(1), 'text-anchor': 'middle', 'pointer-events': 'none' }, String(ganzeProzent(b.zustimmung)))));
}

/** Kleine Karte der Reise. An jeder Station steht das Kürzel, gestrichelt, wo noch niemand war. Die Liste daneben sagt dasselbe in Worten. */
export function reisekarte(leitstand: Leitstand, reise: readonly Gegenstation[], kurz: string): SVGElement {
  const u = umriss(leitstand), halt = reise.filter(r => u.orte[r.bezirk]).map(r => ({ ...r, ...u.orte[r.bezirk] }));
  return svg('svg', { class: 'bu-karte bu-reisekarte', viewBox: u.kasten.map(v => v.toFixed(1)).join(' '), 'aria-hidden': 'true' },
    ...u.bezirke.map((d, nr) => svg('path', { class: `bu-rand${reise.some(r => r.bezirk === nr) ? ' an' : ''}`, d, 'fill-rule': 'evenodd' })),
    svg('path', { class: 'weg', d: zug(halt), 'data-merk': 'weg' }),
    ...halt.map(r => svg('g', { class: r.wie, 'data-merk': `s-${r.bezirk}` }, svg('title', {}, `${r.ort}, ${r.datum}`), svg('circle', { cx: r.x.toFixed(1), cy: r.y.toFixed(1), r: 4.2 }), svg('text', { x: r.x.toFixed(1), y: (r.y + 1.4).toFixed(1), 'text-anchor': 'middle' }, kurz))));
}

/** Farbfeld mit Muster und Wort dazu, passend zur Karte */
export const launenfeld = (wert: number): HTMLElement => h('i', { class: `bu-laune m${laune(wert)}`, style: `--laune:${launenfarbe(wert)}`, role: 'img', 'aria-label': LAUNEN[laune(wert)], title: LAUNEN[laune(wert)] });
