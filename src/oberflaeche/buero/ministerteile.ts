import { AUFGABE, fuelle, MINISTER, ministerworte, STUFEN, TISCH, treuewort, type Befehl, type Laune, type Stuhlansicht, type Treuefolge, type Urteil } from '../../schnittstelle';
import { h, mitZeichen, nochMonate } from './baustein';

/* Was am Kabinettstisch und auf der kleinen Karte neben dem Land gleich aussieht */
export type Tue = (b: Befehl) => void;

export const URTEIL: Record<Urteil, string> = { reicht: 'gut', knapp: 'knapp', unsicher: 'knapp', teuer: 'knapp', nicht: 'schlecht' };
const TON: Record<Laune, string> = { gut: 'gut', ruhig: '', schlecht: 'schlecht', offen: 'schlecht' };
/** Treue als Wort mit Zahl. Der Pfeil zeigt die letzten drei Monate. */
export const treuezeile = (s: Stuhlansicht): HTMLElement => h('small', { class: 'kb-treue', title: TISCH.treueHeisst }, `${treuewort(s.treue)}, ${TISCH.treue} `, h('b', { class: TON[s.laune] }, String(s.treue)), !!s.trend && h('i', { role: 'img', 'aria-label': s.trend > 0 ? 'steigt' : 'fällt' }, s.trend > 0 ? ' ▲' : ' ▼'));

/** Wer entscheidet? Drei Stufen, jederzeit umsonst. Die Pfeiltasten wechseln wie bei jeder Auswahl. */
export function stufen(s: Stuhlansicht, tue: Tue): HTMLElement {
  const worte = ministerworte(s.person!), an = s.stufen.findIndex(x => x.an);
  const waehle = (i: number, knopf: HTMLElement): void => { const ziel = (i + s.stufen.length) % s.stufen.length, reihe = knopf.parentElement!; tue(s.stufen[ziel].aktion); (reihe.children[ziel] as HTMLElement | undefined)?.focus(); };
  return h('div', { class: 'kb-stufen', role: 'radiogroup', 'aria-label': TISCH.stufen, 'data-merk': 'stufen' }, ...s.stufen.map((x, i) => h('button', {
    type: 'button', role: 'radio', 'data-merk': x.wie, 'aria-checked': String(x.an), tabindex: i === Math.max(0, an) ? 0 : -1, title: fuelle(STUFEN[x.wie].text, worte), onclick: () => { if (!x.an) tue(x.aktion); },
    onkeydown: (e: KeyboardEvent) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); waehle(i + d, e.currentTarget as HTMLElement); } },
  }, STUFEN[x.wie].name)),
    // Solange noch nichts geschafft ist, steht darunter, was der Schalter bedeutet.
    s.erledigt.length <= 1 && h('small', { class: 'kb-stufe', 'data-merk': 'heisst' }, fuelle(STUFEN[s.abgabe].text, worte)));
}

/** Wessen Treue eine Antwort hebt oder senkt. Steht unter den Folgen, vor dem Klick. */
export const treuefolgen = (treue: readonly Treuefolge[], stuehle: readonly Stuhlansicht[]): HTMLElement | null => treue.length ? h('dl', { class: 'bu-folgenblock kb-treuefolge' }, h('dt', {}, TISCH.treue), h('dd', {}, ...treue.map(t => h('span', { class: t.wert > 0 ? 'gut' : 'schlecht' }, `${MINISTER[stuehle.find(s => s.amt === t.amt)!.person!].kurz} ${mitZeichen(t.wert)}`)))) : null;

/** Was zugesagt ist: ihm bei der Einstellung und dem Land im Wahlkampf. Bleibt stehen, solange es gilt. */
export const zusagen = (s: Stuhlansicht): HTMLElement | null => { const { bedingung: b, wort: w } = s; return w || b?.stand === 'offen' ? h('div', { class: 'kb-zusagen', 'data-merk': 'zusagen' },
  w && h('p', { class: w.erfuellt ? 'gut' : '' }, h('b', {}, fuelle(AUFGABE.wort, { titel: w.titel })), ` ${w.stand} `, h('em', {}, `(${nochMonate(w.nochMonate)})`)),
  b?.stand === 'offen' && h('p', {}, fuelle(AUFGABE.abgemacht, { text: b.text }), b.nochMonate !== null && h('em', {}, ` (${nochMonate(b.nochMonate)})`))) : null; };

/** Die laufende Aufgabe: Balken mit Zahl daneben, darunter Frist und Urteil in Worten */
export function fortschritt(s: Stuhlansicht): HTMLElement | null {
  const a = s.aufgabe;
  if (!a) return null;
  const teil = a.soll > 0 ? Math.min(1, Math.max(0, a.ist / a.soll)) : 0;
  return h('div', { class: 'kb-aufgabe', 'data-merk': 'aufgabe', title: a.text },
    h('div', { class: 'kb-zeile' }, h('strong', {}, a.titel), h('b', {}, `${Math.floor(Math.max(0, a.ist))} / ${a.soll}`)),
    h('div', { class: 'kb-balken' }, h('i', { class: URTEIL[a.urteil], style: `width:${Math.round(teil * 100)}%` })),
    h('div', { class: 'kb-zeile' }, h('span', {}, nochMonate(a.nochMonate)), h('span', { class: URTEIL[a.urteil] }, AUFGABE.urteil[a.urteil])), a.hindernis && h('p', { class: 'kb-hindernis' }, a.hindernis));
}

/** So viele Aufgaben stehen gleich da. Bei größter Schrift passen nur zwei. */
const VORN = (): number => document.documentElement.dataset.schrift === '3' ? 2 : 3;
/** Was gerade drückt, steht vorn, dann das Sichere. „Reicht nicht“ sperrt nichts: Wer es trotzdem will, darf. Der Rest kommt auf Wunsch. */
export const angebote = (s: Stuhlansicht, tue: Tue, spruch = '', mehr?: () => void): HTMLElement => { const vorn = mehr ? VORN() : Infinity; return h('div', { class: 'kb-aufgaben', role: 'group', 'aria-label': frage(s), 'data-merk': 'angebote' },
  ...s.angebote.slice(0, vorn).map(a => h('button', { type: 'button', 'data-merk': a.was, onclick: () => tue(a.aktion) },
    a.wichtig && h('b', { class: 'kb-wichtig' }, AUFGABE.wichtig), h('strong', {}, a.titel, h('em', { class: URTEIL[a.urteil] }, AUFGABE.urteil[a.urteil])),
    h('small', {}, `${a.text}. `, h('span', {}, a.satz), h('span', { class: 'kb-bringt' }, a.bringt)))),
  s.angebote.length > vorn && h('button', { type: 'button', class: 'kb-verweis', 'data-merk': 'mehr', onclick: mehr }, fuelle(AUFGABE.mehr, { n: s.angebote.length - vorn })),
  s.angebote.length ? h('p', { class: 'kb-still' }, s.letzte ? fuelle(AUFGABE.letzte, ministerworte(s.person!)) : AUFGABE.umsonst) : h('p', { class: 'kb-still' }, fuelle(AUFGABE.still[s.still ?? 'nichts'], ministerworte(s.person!))),
  !!spruch && !!s.angebote.length && h('p', { class: 'kb-spruch' }, `„${spruch}“`)); };
/** Bis zur ersten Aufgabe heißt es „anfangen“, danach „als Nächstes“. Auf der Karte und am Tisch dieselbe Frage */
export const frage = (s: Stuhlansicht): string => fuelle(s.anfang ? AUFGABE.frage : AUFGABE.weiter, ministerworte(s.person!));

/** Nur bei „Frag mich“: Der Minister hat etwas vor und wartet auf ein Ja oder Nein. */
export const ministerfrage = (s: Stuhlansicht, tue: Tue): HTMLElement | null => s.frage && h('div', { class: 'kb-frage', role: 'status', 'data-merk': 'frage' },
  h('p', {}, h('b', {}, `${s.frage.text}?`), ` ${s.frage.grund}`), s.frage.geld > 0 && h('small', {}, fuelle(AUFGABE.kosten, { kosten: s.frage.geld })),
  h('div', { class: 'kb-reihe' }, h('button', { type: 'button', class: 'kb-taste haupt', 'data-merk': 'ja', onclick: () => tue(s.frage!.ja) }, AUFGABE.ja), h('button', { type: 'button', class: 'kb-taste', 'data-merk': 'nein', onclick: () => tue(s.frage!.nein) }, AUFGABE.nein)));
