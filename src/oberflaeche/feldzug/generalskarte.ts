import { FUEHRTEXTE, KRIEGSWORTE, nachname, URTEILSWORTE, type Abgabe, type Abschnittsicht, type Kriegsbefehl, type Kriegsleiste, type Gelegenheit, type Halturteil, type Kriegsstube, type Urteil } from '../../feldzugsicht';
import { fuelle, STUFEN } from '../../schnittstelle';
import { ganz, h } from '../buero/baustein';
import { selbstknopf } from './gefechtsblatt';
import { kopfbild, type Kopf } from './koepfe';

const W = KRIEGSWORTE.karte, M = KRIEGSWORTE.mehr;
/** Zu jedem Wort ein Zeichen, damit die Zeile auf einen Blick zu lesen ist */
const LAGE: Record<Abschnittsicht['lage'], [zeichen: string, art: string]> = { hält: ['=', ''], ruhig: ['·', ''], 'greift an': ['▲', 'gut'], Kampf: ['✕', 'knapp'], weicht: ['▼', 'schlecht'], eingekesselt: ['!', 'schlecht'] };
export const urteilszeichen = (u: Urteil | Halturteil): HTMLElement => h('b', { class: `fz-urteil ${u}` }, h('i', { 'aria-hidden': 'true' }, { gelingt: '✓', haelt: '✓', eng: '≈', scheitert: '✕', faellt: '✕' }[u]), URTEILSWORTE[u]);

export interface Kartenstand {
  /** Dieser Abschnitt ist aufgeklappt, sonst -1 */ offen: number; mehr: boolean;
  /** Kopf der weggelegten Frage */ wartet: string | null;
  /** Ungelesene Meldungen, nur auf kleinen Schirmen zu sehen, und die, die gerade vorgelesen wird */ funk: number; ansage: string;
  /** Gerade hat er einen neuen Auftrag bekommen */ neu: boolean; fehler: string;
  /** Hier kannst du gerade selbst führen, und keine Frage sagt es schon */ selbst?: Gelegenheit | null;
}
export interface Kartengriff { befiehl(b: Kriegsbefehl): void; klappe(nr: number): void; mehr(): void; zeige(ort: number): void; anderes(ort: number): void; hole(): void; funk(): void; selbst(): void }

/** Drei Knöpfe, von denen einer gilt. Mit Pfeiltasten geht es weiter wie im Kabinett. */
function wahlreihe(name: string, merk: string, liste: readonly { id: string; text: string; titel: string; an: boolean; tu(): void }[]): HTMLElement {
  const da = Math.max(0, liste.findIndex(x => x.an));
  return h('div', { class: 'kb-stufen', role: 'radiogroup', 'aria-label': name, 'data-merk': merk }, ...liste.map((x, i) => h('button', { type: 'button', role: 'radio', 'data-merk': x.id, 'aria-checked': String(x.an), tabindex: i === da ? 0 : -1, title: x.titel, onclick: () => { if (!x.an) x.tu(); },
    onkeydown: (e: KeyboardEvent) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const z = (i + d + liste.length) % liste.length, reihe = (e.currentTarget as HTMLElement).parentElement!; liste[z].tu(); (reihe.children[z] as HTMLElement | undefined)?.focus(); } }, x.text)));
}
function zeile(a: Abschnittsicht, offen: boolean, tu: Kartengriff): HTMLElement {
  const [z, art] = LAGE[a.lage];
  return h('li', { 'data-merk': `a${a.nr}`, class: offen ? 'offen' : '' },
    h('button', { class: 'fz-abschnitt', 'data-merk': 'kopf', 'aria-expanded': String(offen), title: `${a.satz}\nDort stehen ${a.wir} von uns und wohl ${a.die} von ihm.`, onclick: () => tu.klappe(a.nr) }, h('b', {}, a.name), a.stufe !== 'machDu' && h('small', {}, STUFEN[a.stufe].name), h('span', { class: art }, h('i', { 'aria-hidden': 'true' }, z), a.lage)),
    offen && h('div', { class: 'fz-fuehrt', 'data-merk': 'schalter' }, wahlreihe(`${a.name}: ${W.wer}`, 'stufen', (['machDu', 'fragMich', 'ichSelbst'] as Abgabe[]).map(id => ({ id, text: STUFEN[id].name, titel: FUEHRTEXTE[id], an: a.stufe === id, tu: () => tu.befiehl({ art: 'stufe', abschnitt: a.nr, stufe: id }) }))), h('p', {}, FUEHRTEXTE[a.stufe])));
}
/** Was er bei „Frag mich“ vorhat. Nach der Frist tut er es. */
function vorschlag(l: Kriegsleiste, tu: Kartengriff): HTMLElement | null {
  const v = l.abschnitte.find(a => a.vorschlag)?.vorschlag; if (!v) return null;
  return h('div', { class: 'fz-will', 'data-merk': `will${v.ort}`, role: 'status' },
    h('p', {}, h('button', { class: 'verweis', onclick: () => tu.zeige(v.ort) }, fuelle(W.will, { g: nachname(l.general.id as Kopf), o: v.name })), ' ', urteilszeichen(v.urteil)), h('small', {}, v.nochTage === 1 ? W.nochEinen : fuelle(W.noch, { n: v.nochTage })),
    h('div', { class: 'reihe' }, h('button', { class: 'taste haupt', 'data-merk': 'ja', onclick: () => tu.befiehl({ art: 'vorschlag', wahl: 'ja' }) }, W.ja), h('button', { class: 'taste', 'data-merk': 'anderes', onclick: () => tu.anderes(v.ort) }, W.anderes), h('button', { class: 'taste', 'data-merk': 'warte', onclick: () => tu.befiehl({ art: 'vorschlag', wahl: 'warte' }) }, W.warte)));
}
function mehr(l: Kriegsleiste, s: Kriegsstube, tu: Kartengriff): HTMLElement {
  const kasse = s.kassen.find(k => k.an)!, teuer = s.kassen.find(k => k.kostet), fehlt = s.waffen.filter(w => w.grund), warum = new Set(fehlt.map(w => w.grund)).size < 2 ? fehlt[0]?.grund : fehlt.map(w => `${w.name}: ${w.grund}`).join(' '), monate = (n: number): string => n === 1 ? 'noch 1 Monat' : `noch ${n} Monate`;
  return h('div', { class: 'fz-stube', 'data-merk': 'stube' },
    h('h3', {}, M.kasse), wahlreihe(M.kasse, 'kasse', s.kassen.map(k => ({ id: `k${k.stufe}`, text: k.name, titel: fuelle(M.imMonat, { a: k.geld, b: ganz(k.leute) }) + (k.kostet ? `. ${fuelle(M.einmal, { n: k.kostet })}` : ''), an: k.an, tu: () => tu.befiehl({ art: 'kasse', stufe: k.stufe }) }))), h('p', {}, `${fuelle(M.imMonat, { a: kasse.geld, b: ganz(kasse.leute) })}.`, teuer && ` ${teuer.name}: ${fuelle(M.einmal, { n: teuer.kostet })}`),
    h('h3', {}, M.vorgaben), h('div', { class: 'reihe', 'data-merk': 'vorgaben' }, ...l.richtlinien.map(r => h('button', { class: 'fz-haken', 'data-merk': r.id, role: 'checkbox', 'aria-checked': String(r.an), onclick: () => tu.befiehl({ art: 'richtlinie', was: r.id, an: !r.an }) }, h('i', { 'aria-hidden': 'true' }, r.an ? '✓' : ''), r.name))),
    h('h3', {}, M.ausbilden), h('div', { class: 'fz-waffen', 'data-merk': 'waffen' }, ...s.waffen.map(w => h('button', { class: `taste${w.wunsch ? ' an' : ''}`, 'data-merk': w.was, disabled: !w.geht, 'aria-pressed': String(w.wunsch), title: `${w.geld} Geld, ${w.material} Material, ${fuelle(M.dauert, { n: w.monate })}${w.grund ? `. ${w.grund}` : ''}`, onclick: () => tu.befiehl(w.befehl) }, w.name, h('small', {}, w.wunsch ? M.vorgemerkt : w.grund ? M.vormerken : `${w.geld} Geld`)))),
    warum && h('p', { 'data-merk': 'warum' }, s.waffen.some(w => w.geht) ? `${warum} ${M.merkt}` : warum),
    h('p', {}, s.kommt.length ? `${M.unterwegs}: ${s.kommt.map(k => `${k.name}, ${monate(k.monate)}`).join('. ')}` : fuelle(M.da, { a: ganz(s.da.geld), b: ganz(s.da.material), n: String(s.da.rekruten).replace('.', ',') })),
    h('h3', {}, M.plan), wahlreihe(M.plan, 'plan', s.plaene.map(p => ({ id: p.id, text: p.name, titel: p.folge, an: p.an, tu: () => tu.befiehl({ art: 'plan', plan: p.id }) }))));
}

/** Die eine Karte links: wer führt, was er sagt, was er soll, und wie es an drei Stellen steht. Alles Weitere liegt unter „Mehr“. */
export function generalskarte(l: Kriegsleiste, s: Kartenstand, stube: Kriegsstube | null, tu: Kartengriff): HTMLElement {
  const g = l.general, a = l.auftrag;
  return h('section', { class: `papier fz-karte${s.mehr ? ' mehr' : ''}`, 'aria-label': W.name },
    h('header', { 'data-merk': 'kopf' }, kopfbild(g.id as Kopf, g.miene), h('div', {}, h('b', {}, g.name), h('q', { 'data-merk': 'satz', role: 'status' }, s.ansage || g.satz))),
    h('div', { class: `fz-auftrag${a ? ' da' : ''}${s.neu ? ' neu' : ''}`, 'data-merk': 'auftrag' }, ...a ? [h('small', {}, W.auftrag), h('button', { class: 'verweis', 'data-merk': 'wohin', onclick: () => tu.zeige(a.ort) }, h('i', { class: 'fz-fahne', 'aria-hidden': 'true' }), fuelle(a.halten ? W.halte : W.nimm, { o: a.name })), h('button', { class: 'zu', 'data-merk': 'weg', 'aria-label': W.loeschen, title: W.loeschen, onclick: () => tu.befiehl({ art: 'auftrag', ort: null }) }, '×'), h('p', {}, a.satz)] : [h('p', {}, W.ohne)]),
    s.fehler && h('p', { class: 'fz-nein', role: 'alert', 'data-merk': 'nein' }, s.fehler),
    s.wartet && h('button', { class: 'taste haupt fz-wartet', 'data-merk': 'wartet', onclick: tu.hole }, fuelle(W.wartet, { n: s.wartet })),
    s.selbst && selbstknopf(s.selbst, tu.selbst),
    s.mehr ? null : vorschlag(l, tu),
    s.mehr && stube ? mehr(l, stube, tu) : h('ul', { class: 'fz-abschnitte', 'data-merk': 'abschnitte' }, ...l.abschnitte.map(x => zeile(x, s.offen === x.nr, tu))),
    h('footer', { 'data-merk': 'fuss' }, h('button', { class: 'verweis', 'data-merk': 'mehr', 'aria-expanded': String(s.mehr), onclick: tu.mehr }, s.mehr ? W.weniger : W.mehr), s.funk > 0 && h('button', { class: 'verweis fz-funkzahl', 'data-merk': 'funk', onclick: tu.funk }, `${W.funk} `, h('b', {}, String(s.funk)))));
}
