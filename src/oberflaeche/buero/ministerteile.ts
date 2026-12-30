import { AUFGABE, fuelle, ministerworte, STUFEN, TISCH, treuewort, type Befehl, type Laune, type Stuhlansicht, type Urteil } from '../../schnittstelle';
import { h, nochMonate } from './baustein';

/* Was am Kabinettstisch und auf der kleinen Karte neben dem Land gleich aussieht */
export type Tue = (b: Befehl) => void;

export const URTEIL: Record<Urteil, string> = { reicht: 'gut', knapp: 'knapp', nicht: 'schlecht' };
const TON: Record<Laune, string> = { gut: 'gut', ruhig: '', schlecht: 'schlecht', offen: 'schlecht' };
/** Treue als Wort mit Zahl. Der Pfeil zeigt die letzten drei Monate. */
export const treuezeile = (s: Stuhlansicht): HTMLElement => h('small', { class: 'kb-treue', title: TISCH.treue }, `${treuewort(s.treue)}, `, h('b', { class: TON[s.laune] }, String(s.treue)), !!s.trend && h('i', { role: 'img', 'aria-label': s.trend > 0 ? 'steigt' : 'fällt' }, s.trend > 0 ? ' ▲' : ' ▼'));

/** Wer entscheidet? Drei Stufen, jederzeit umsonst. Die Pfeiltasten wechseln wie bei jeder Auswahl. */
export function stufen(s: Stuhlansicht, tue: Tue): HTMLElement {
  const worte = ministerworte(s.person!), an = s.stufen.findIndex(x => x.an);
  const waehle = (i: number, knopf: HTMLElement): void => { const ziel = (i + s.stufen.length) % s.stufen.length, reihe = knopf.parentElement!; tue(s.stufen[ziel].aktion); (reihe.children[ziel] as HTMLElement | undefined)?.focus(); };
  return h('div', { class: 'kb-stufen', role: 'radiogroup', 'aria-label': TISCH.stufen, 'data-merk': 'stufen' }, ...s.stufen.map((x, i) => h('button', {
    type: 'button', role: 'radio', 'data-merk': x.wie, 'aria-checked': String(x.an), tabindex: i === Math.max(0, an) ? 0 : -1, title: fuelle(STUFEN[x.wie].text, worte), onclick: () => { if (!x.an) tue(x.aktion); },
    onkeydown: (e: KeyboardEvent) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); waehle(i + d, e.currentTarget as HTMLElement); } },
  }, STUFEN[x.wie].name)));
}

/** Die laufende Aufgabe: Balken mit Zahl daneben, darunter Frist und Urteil in Worten */
export function fortschritt(s: Stuhlansicht): HTMLElement | null {
  const a = s.aufgabe;
  if (!a) return null;
  const teil = a.soll > 0 ? Math.min(1, Math.max(0, a.ist / a.soll)) : 0;
  return h('div', { class: 'kb-aufgabe', 'data-merk': 'aufgabe', title: a.text },
    h('div', { class: 'kb-zeile' }, h('strong', {}, a.titel), h('b', {}, `${Math.floor(Math.max(0, a.ist))} / ${a.soll}`)),
    h('div', { class: 'kb-balken' }, h('i', { class: URTEIL[a.urteil], style: `width:${Math.round(teil * 100)}%` })),
    h('div', { class: 'kb-zeile' }, h('span', {}, nochMonate(a.nochMonate)), h('span', { class: URTEIL[a.urteil] }, AUFGABE.urteil[a.urteil])));
}

const DREI = 3;
/** Was sicher klappt, zuerst. „Reicht nicht“ sperrt nichts: Wer es trotzdem will, darf. Drei stehen da, der Rest auf Wunsch. */
export const angebote = (s: Stuhlansicht, tue: Tue, spruch = '', mehr?: () => void): HTMLElement => h('div', { class: 'kb-aufgaben', role: 'group', 'aria-label': fuelle(AUFGABE.frage, ministerworte(s.person!)), 'data-merk': 'angebote' },
  ...s.angebote.slice(0, mehr ? DREI : undefined).map(a => h('button', { type: 'button', 'data-merk': a.was, onclick: () => tue(a.aktion) },
    h('strong', {}, a.titel, h('em', { class: URTEIL[a.urteil] }, AUFGABE.urteil[a.urteil])),
    h('small', {}, `${a.text}. `, h('span', {}, a.satz)))),
  !!mehr && s.angebote.length > DREI && h('button', { type: 'button', class: 'kb-verweis', 'data-merk': 'mehr', onclick: mehr }, fuelle(AUFGABE.mehr, { n: s.angebote.length - DREI })),
  !s.angebote.length && h('p', { class: 'kb-still' }, fuelle(AUFGABE.still[s.still ?? 'nichts'], ministerworte(s.person!))),
  !!spruch && !!s.angebote.length && h('p', { class: 'kb-spruch' }, `„${spruch}“`));

/** Nur bei „Frag mich“: Der Minister hat etwas vor und wartet auf ein Ja oder Nein. */
export const ministerfrage = (s: Stuhlansicht, tue: Tue): HTMLElement | null => s.frage && h('div', { class: 'kb-frage', role: 'status', 'data-merk': 'frage' },
  h('p', {}, h('b', {}, `${s.frage.text}?`), ` ${s.frage.grund}`), s.frage.geld > 0 && h('small', {}, fuelle(AUFGABE.kosten, { kosten: s.frage.geld })),
  h('div', { class: 'kb-reihe' }, h('button', { type: 'button', class: 'kb-taste haupt', 'data-merk': 'ja', onclick: () => tue(s.frage!.ja) }, AUFGABE.ja), h('button', { type: 'button', class: 'kb-taste', 'data-merk': 'nein', onclick: () => tue(s.frage!.nein) }, AUFGABE.nein)));
