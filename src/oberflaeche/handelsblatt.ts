import { VERTRAG, type Befehl, type Handelsregel, type Handelszeile } from '../schnittstelle';
import { el, flaggenbild, warenbild } from './dom';
import type { Leitstand } from './leitstand';
import { monate, zahl1 } from './weltfenster';

export const preis = (n: number): string => n.toFixed(2).replace('.', ',');
/** Der Rat ändert sich mit jedem Sack im Lager. Erst ein spürbarer Unterschied ist einen Hinweis wert. */
const passt = (r: Handelsregel | null, rat: Handelsregel): boolean => !!r && r.art === rat.art && Math.abs(r.schwelle - rat.schwelle) <= Math.max(10, rat.schwelle * 0.35);
/** Große Lager gehen in großen Schritten, sonst wären es von 400 auf 200 vierzig Klicks. */
const stufe = (n: number): number => n >= 200 ? 25 : n >= 100 ? 10 : 5;
const mitZeichen = (n: number): string => Math.abs(n) < 0.05 ? '±0' : `${n > 0 ? '+' : '−'}${zahl1(Math.abs(n))}`;

/** Wird Nahrung oder Kohle knapp und hilft Einkaufen: was es kostet und der Klick, der es einrichtet. Sonst null */
export function einkaufshilfe(leitstand: Leitstand): { lage: string; text: string; tu: () => void } | null {
  const { spiel } = leitstand;
  const lage = spiel.ampel().find(a => a.wert === 'versorgung')!;
  if (lage.zustand === 'gut') return null;
  const noetig = spiel.handel().waren.filter(w => (w.ware === 'nahrung' || w.ware === 'kohle') && w.rat.art === 'kaufen' && !passt(w.regel, w.rat)).map(w => ({ w, menge: Math.min(w.hoechstens ?? Infinity, Math.max(1, -w.fluss, w.rat.schwelle - w.vorrat)) }));
  if (!noetig.length) return null;
  const geld = Math.ceil(noetig.reduce((n, { w, menge }) => n + menge * w.einkauf, 0));
  return { lage: lage.text, text: `${noetig.map(({ w, menge }) => `bis zu ${Math.ceil(menge)} ${w.name}`).join(' und ')} im Monat für etwa ${geld} Geld`, tu: () => { for (const { w } of noetig) leitstand.befiehl({ art: 'handelsregel', ware: w.ware, regel: w.rat }); } };
}

/** Das Fenster, in dem das Blatt liegt: im Land das Marktfenster, im Testlauf das Weltfenster */
export interface Handelsrahmen { fehler: string; tue(b: Befehl): boolean; /** Sprung zur Rangliste, um Verträge zu schließen. Fehlt, wo es keine gibt. */ partner?: () => void }

/** Je Ware eine einfache Regel. Im Testlauf stehen darunter die festen Verträge. */
export class Handelsblatt {
  constructor(private readonly leitstand: Leitstand, private readonly fenster: Handelsrahmen) {}

  baue(): HTMLElement {
    const h = this.leitstand.spiel.handel(), anders = h.waren.some(w => !passt(w.regel, w.rat)), { partner } = this.fenster;
    return el('div', { class: 'handel' },
      el('div', { class: 'handelskopf' },
        el('div', {}, el('h2', {}, partner ? 'Freier Handel' : 'Handel mit dem Weltmarkt'), el('p', { class: 'leise' }, partner ? 'Sag einmal, was du abgibst und was du brauchst. Danach handeln deine Kaufleute jeden Monat von selbst.' : 'Sag einmal, was du abgibst und was du brauchst. Deine Kaufleute handeln dann jeden Monat. Einkaufen ist teurer als selbst herstellen.')),
        el('button', { class: `taste${anders ? ' haupt' : ''}`, 'data-merk': 'alle', disabled: !anders, title: 'Stellt alle Regeln passend zu deiner Lage ein', onclick: () => { this.fenster.tue({ art: 'handelsrat' }); } }, anders ? 'Alles einstellen lassen' : 'Eingestellt wie empfohlen')),
      this.weltwirtschaft(h),
      el('table', { class: 'warentafel' },
        el('thead', {}, el('tr', {}, ...['Ware', 'Preis', 'Lager', 'Monat', 'Deine Regel', 'Zuletzt und Rat'].map(t => el('th', { scope: 'col' }, t)))),
        el('tbody', {}, ...h.waren.map(w => this.zeile(w)))),
      this.fenster.fehler && el('p', { class: 'nein', role: 'alert' }, this.fenster.fehler),
      ...(partner ? this.vertraege(h, partner) : []));
  }

  /** Was auf dem Weltmarkt los ist: wie die Geschäfte laufen und, für sich, was gerade einen Preis bewegt oder bald bewegt */
  private weltwirtschaft({ konjunktur: k, weltlage: l, anzeichen }: ReturnType<Leitstand['spiel']['handel']>): HTMLElement {
    const zeile = (titel: string, text: string): HTMLElement => el('p', {}, el('b', {}, titel), ` ${text}`);
    return el('div', { class: 'weltwirtschaft' },
      zeile(`Weltwirtschaft: ${k.name}`, `${k.seit > 1 ? `seit ${k.seit} Monaten` : 'seit diesem Monat'}. ${k.text}`),
      l ? zeile('Jetzt am Weltmarkt:', `${l.text} Noch etwa ${monate(l.in)}.`) : anzeichen ? zeile('Das kündigt sich an:', anzeichen) : null);
  }

  private vertraege(h: ReturnType<Leitstand['spiel']['handel']>, partner: () => void): HTMLElement[] {
    return [
      el('div', { class: 'handelskopf' }, el('div', {}, el('h2', {}, 'Verträge'), el('p', { class: 'leise' }, `Feste Menge, fester Preis, ${VERTRAG.monate} Monate lang. Verträge verbessern die Beziehung. Höchstens ${h.hoechstens} auf einmal.`)),
        el('button', { class: 'taste', 'data-merk': 'suche', onclick: partner }, 'Partner suchen')),
      h.vertraege.length
        ? el('ul', { class: 'vertraege' }, ...h.vertraege.map(v => el('li', {},
          flaggenbild(v.flagge, 34), el('div', {}, el('strong', {}, v.name), el('span', { class: 'leise' }, `noch ${monate(v.in)}`)),
          el('span', { class: 'was' }, warenbild(v.ware, 20), v.liefert ? `Du lieferst ${v.menge} im Monat` : `Du bekommst ${v.menge} im Monat`),
          el('span', {}, `zu ${preis(v.preis)}, Markt ${preis(v.markt)}`), v.stockt ? el('span', { class: 'nein' }, v.liefert ? 'Lieferung stockt. Dir fehlt Ware.' : 'Lieferung stockt') : el('span', { class: 'ja' }, 'läuft'),
          el('button', { class: 'taste gefahr', 'data-merk': `k-${v.nr}`, title: 'Kostet Ansehen und verärgert den Partner', onclick: () => { this.fenster.tue({ art: 'kuendige', vertrag: v.nr }); } }, 'Kündigen'))))
        : el('p', { class: 'leise' }, 'Noch keine. Klick auf der Weltkarte ein Land an oder öffne die Rangliste, dort stehen fertige Vorschläge.'),
    ];
  }

  private zeile(w: Handelszeile): HTMLElement {
    const r = w.regel, setze = (regel: Handelsregel | null) => { this.fenster.tue({ art: 'handelsregel', ware: w.ware, regel }); };
    const art = (name: string, wahl: Handelsregel['art'] | null, neu: () => Handelsregel | null) => el('button', { class: 'stufe', 'aria-pressed': String((r?.art ?? null) === wahl), 'data-merk': `${w.ware}-${wahl}`, onclick: () => setze(neu()) }, name);
    const passend = (a: Handelsregel['art']): Handelsregel => w.rat.art === a ? w.rat : a === 'verkaufen' ? { art: a, schwelle: Math.max(10, Math.floor(w.vorrat * 0.6 / 5) * 5), preis: 0.7 } : { art: a, schwelle: Math.max(10, Math.ceil(w.vorrat / 5) * 5 + 5), preis: 1.5 };
    const schritt = (name: string, text: string, wert: Partial<Handelsregel>) => el('button', { class: 'taste rund', 'data-merk': `${w.ware}-${name}`, 'aria-label': name, title: name, onclick: () => setze({ ...r!, ...wert }) }, text);
    const gleich = passt(r, w.rat), tendenz = Math.abs(w.trend) < 0.005 ? '' : w.trend > 0 ? '▲' : '▼', guenstig = w.preis / w.ueblich;
    const lage = guenstig > 1.15 ? 'gerade teuer' : guenstig < 0.87 ? 'gerade billig' : '';
    return el('tr', { 'data-ware': w.ware },
      el('th', { scope: 'row' }, warenbild(w.ware, 24), w.name),
      el('td', { class: 'preis', title: `Einkauf ${preis(w.einkauf)}, Verkauf ${preis(w.verkauf)}. Üblich sind ${preis(w.ueblich)}.${w.grund ? `\n${w.grund}` : ''}` }, el('b', {}, preis(w.preis)), el('span', { class: 'tendenz' }, tendenz), kurve(w.verlauf, w.ueblich), lage ? el('small', { class: guenstig > 1.15 ? 'ja' : 'nein' }, lage) : null),
      el('td', {}, el('b', {}, String(Math.floor(w.vorrat)))),
      el('td', { class: w.fluss > 0.3 ? 'ja' : w.fluss < -0.3 ? 'nein' : '' }, mitZeichen(w.fluss)),
      el('td', { class: 'regel' },
        el('div', { class: 'stufen' }, art('Behalten', null, () => null), art('Verkaufen', 'verkaufen', () => passend('verkaufen')), art('Kaufen', 'kaufen', () => passend('kaufen'))),
        r ? el('div', { class: 'einstellung' },
          el('span', {}, r.art === 'verkaufen' ? 'alles über' : 'auffüllen bis'), schritt('weniger', '−', { schwelle: Math.max(0, r.schwelle - stufe(r.schwelle - 1)) }), el('b', {}, String(r.schwelle)), schritt('mehr', '+', { schwelle: r.schwelle + stufe(r.schwelle) }),
          el('span', {}, r.art === 'verkaufen' ? 'ab Preis' : 'bis Preis'), schritt('niedrigerer Preis', '−', { preis: r.preis - 0.1 }), el('b', {}, preis(r.preis * w.ueblich)), schritt('höherer Preis', '+', { preis: r.preis + 0.1 })) : null),
      el('td', { class: 'zuletzt' }, el('span', { class: r && w.ausgefuhrt <= 0.05 && w.eingefuhrt <= 0.05 ? 'leise' : '' }, w.ausgefuhrt > 0.05 ? `${zahl1(w.ausgefuhrt)} verkauft` : w.eingefuhrt > 0.05 ? `${zahl1(w.eingefuhrt)} gekauft` : r ? this.warum(w, r) : ''),
        // Verkaufen rät niemand, solange gar nichts übrig ist, erst recht nicht, was gerade eingekauft wird.
        !gleich && (r?.art === 'verkaufen' || w.rat.art === 'kaufen' || w.vorrat > w.rat.schwelle) ? el('button', { class: 'verweis', 'data-merk': `${w.ware}-rat`, onclick: () => setze(w.rat) }, `Rat: ${r && r.art === w.rat.art ? `${r.art === 'verkaufen' ? 'über' : 'bis'} ${w.rat.schwelle}` : w.rat.art === 'verkaufen' ? `verkaufen, was über ${w.rat.schwelle} liegt` : `kaufen bis ${w.rat.schwelle}`}`) : null));
  }

  /** Warum die Regel im letzten Monat nichts bewegt hat */
  private warum(w: Handelszeile, r: Handelsregel): string {
    const grenze = r.preis * w.ueblich;
    if (r.art === 'verkaufen') return w.vorrat <= r.schwelle ? 'nichts übrig' : w.preis < grenze ? 'Preis zu niedrig' : 'beginnt bald';
    return w.vorrat >= r.schwelle ? 'Lager voll genug' : w.preis > grenze ? 'Preis zu hoch' : w.leer ? 'Kasse war leer' : this.leitstand.lage.staat.geld < w.einkauf ? 'kein Geld' : this.leitstand.imLand ? 'beginnt bald' : 'Angebot zu teuer oder noch keins da';
  }
}

/** Preisverlauf als kleine Linie, gestrichelt der übliche Preis */
function kurve(verlauf: readonly number[], ueblich: number): Node | null {
  if (verlauf.length < 3) return null;
  const v = verlauf.slice(-18), hoch = Math.max(...v, ueblich * 1.1), tief = Math.min(...v, ueblich * 0.9), y = (n: number) => 16 - (n - tief) / (hoch - tief) * 14, s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, w] of [['viewBox', '0 0 64 18'], ['class', 'preiskurve'], ['aria-hidden', 'true']]) s.setAttribute(k, w);
  s.innerHTML = `<path class="ueblich" d="M0 ${y(ueblich).toFixed(1)}H64"/><polyline points="${v.map((n, i) => `${(i / (v.length - 1) * 63 + 0.5).toFixed(1)},${y(n).toFixed(1)}`).join(' ')}"/>`;
  return s;
}
