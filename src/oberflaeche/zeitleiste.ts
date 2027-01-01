import { ARMEEZEILE, WERKTEXTE, WUNSCHZETTEL, type Entscheidung, type Termin, type Terminart } from '../schnittstelle';
import { STEINFELD, STREITZEILE } from '../streitsicht';
import { alle, druckwaechter, echte, el } from './dom';
import type { Leitstand } from './leitstand';
import { zeichen, type Zeichen } from './zeichen';

const BILD: Record<Terminart, Zeichen> = { wahl: 'wahl', abstimmung: 'abstimmung', bau: 'bau', bedenkzeit: 'bedenkzeit', ankuendigung: 'ankuendigung', winter: 'winter', versprechen: 'versprechen', ziel: 'ziel', wunsch: 'wunsch', werk: 'werk', armee: 'armee', streit: 'armee', steuer: 'steuer', raten: 'raten', streik: 'streik' };
/** Was zuerst genannt wird, wenn in einem Monat mehreres ansteht */
const RANG: Terminart[] = ['wahl', 'bedenkzeit', 'streit', 'streik', 'abstimmung', 'versprechen', 'ziel', 'wunsch', 'werk', 'armee', 'winter', 'ankuendigung', 'bau', 'raten', 'steuer'];
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const FELDER = 13;

/** Die Akte hinter einem Termin. Titel können sich ähneln, die Frist muss deshalb mit passen, und ein Vertrag ist nie ein Ereignis. */
export const akteZu = (t: Termin, fragen: readonly Entscheidung[]): string | undefined => {
  const frist = fragen.filter(e => e.in === t.in);
  return (frist.find(e => e.art === 'ereignis' && t.titel.endsWith(`: ${e.titel}`)) ?? frist.find(e => e.art === 'angebot') ?? frist[0])?.schluessel;
};

/** Im schmalen Feld steht zuerst, worum es geht. Der Rest steht auf dem Zettel. Bei einer Baustufe ist das die Stufe, nicht das Werk. */
export const kurz = ({ art, titel }: Pick<Termin, 'art' | 'titel'>): string => (art === 'werk' && !titel.startsWith('Einweihung') ? titel.replace(/^.+: /, '') : titel).replace(/^(Abstimmung|Versprechen|Ziel|Bedenkzeit|Erste Rate|Letzte Rate|Erste Einnahme|Letzte Einnahme|Nachspiel|Neuer Wunsch): /, '').replace(/^(Der|Die|Das) (?=[A-ZÄÖÜ])/, '');

/** Kalenderstreifen am unteren Rand: heute links, dann zwölf Monate. Ein Klick auf einen Monat zeigt, was dort ansteht. */
export class Zeitleiste {
  private readonly streifen = el('ol', { class: 'monate' });
  private readonly zettel = el('div', { class: 'terminzettel papier', hidden: true });
  private stand = '';
  /** Aufgeschlagener Monat, gezählt ab Beginn der Partie, oder -1 */
  private auf = -1;
  private termine: Termin[] = [];
  private readonly gedrueckt: () => boolean;
  private readonly neu = alle(500);

  constructor(private readonly leitstand: Leitstand) {
    const kasten = el('nav', { class: 'zeitleiste', 'aria-label': 'Was kommt' }, this.streifen, this.zettel);
    this.gedrueckt = druckwaechter(kasten);
    leitstand.wurzel.append(kasten);
    window.addEventListener('pointerdown', e => { if (this.auf >= 0 && !kasten.contains(e.target as Node)) this.schlage(-1); });
    kasten.addEventListener('keydown', e => { if (e.key === 'Escape' && this.auf >= 0) { e.stopPropagation(); this.schlage(-1); } });
  }

  get offen(): boolean { return this.auf >= 0; }
  klappZu(): void { if (this.offen) this.schlage(-1); }

  aktualisiere(): void { if (!this.gedrueckt()) this.male(); }

  private male(): void {
    const { zeit, startwert } = this.leitstand.lage;
    if (this.neu(this.stand === '')) this.termine = this.leitstand.spiel.zeitleiste();
    if (this.auf >= 0 && this.auf < zeit.monat) this.auf = -1;
    const stand = JSON.stringify([startwert, zeit.monat, this.auf, this.termine]);
    this.streifen.style.setProperty('--anteil', String(zeit.anteil));
    if (stand === this.stand) return;
    this.stand = stand;
    const merk = (document.activeElement as HTMLElement | null)?.dataset?.merk;
    this.streifen.replaceChildren(...Array.from({ length: FELDER }, (_, i) => this.monat(zeit.monat + i, i)));
    this.maleZettel();
    if (merk) this.streifen.parentElement!.querySelector<HTMLElement>(`[data-merk="${merk}"]`)?.focus({ preventScroll: true });
  }

  private schlage(monat: number): void { this.auf = this.auf === monat ? -1 : monat; this.male(); }
  private von = (monat: number): Termin[] => this.termine.filter(t => t.monat === monat).sort((a, b) => RANG.indexOf(a.art) - RANG.indexOf(b.art));

  private monat(m: number, i: number): HTMLElement {
    const hier = this.von(m), [erster] = hier, name = MONATE[m % 12], jahr = 1950 + Math.floor(m / 12), klasse = `${i ? '' : 'heute '}${[10, 11, 0, 1].includes(m % 12) ? 'kalt ' : ''}${m % 12 ? '' : 'neujahr '}${erster ? `art-${erster.art}` : 'leer'}`;
    const kopf = el('span', { class: 'wann' }, i ? m % 12 ? name.slice(0, 3) : String(jahr) : 'Heute');
    if (!erster) return el('li', { class: klasse }, el('div', { title: `${name} ${jahr}` }, kopf));
    return el('li', { class: klasse }, el('button', { 'data-merk': `m${m}`, 'aria-expanded': String(this.auf === m), title: `${name} ${jahr}\n${hier.map(t => t.titel).join('\n')}`, onclick: () => this.schlage(m) },
      kopf, el('span', { class: 'was' }, ...hier.slice(0, 3).map(t => zeichen(BILD[t.art], 15))), el('span', { class: 'titel' }, hier.length > 1 ? `${hier.length} Termine` : kurz(erster))));
  }

  private maleZettel(): void {
    const hier = this.auf >= 0 ? this.von(this.auf) : [], i = this.auf - this.leitstand.lage.zeit.monat;
    this.zettel.hidden = !hier.length;
    if (!hier.length) { this.auf = -1; return; }
    this.zettel.replaceChildren(el('h2', {}, hier[0].datum, el('small', {}, i ? i === 1 ? 'in einem Monat' : `in ${i} Monaten` : 'diesen Monat')),
      el('ul', {}, ...hier.map((t, n) => el('li', {}, zeichen(BILD[t.art], 20), el('div', {}, ...echte([el('strong', {}, t.titel), el('p', {}, t.text), this.weg(t, n)]))))));
    // Der Zettel steht über seinem Monat, aber nie außerhalb des Bildes.
    const feld = this.streifen.children[i]!.getBoundingClientRect();
    this.zettel.style.left = `${Math.max(8, Math.min(innerWidth - this.zettel.offsetWidth - 8, feld.left))}px`;
  }

  private weg(t: Termin, n: number): HTMLElement | null {
    const l = this.leitstand, knopf = (name: string, f: () => void) => el('button', { class: 'verweis', 'data-merk': `t${n}`, onclick: () => { this.auf = -1; this.stand = ''; f(); } }, name);
    if (t.art === 'streit' && l.spiel.streit.ansicht()) return knopf(STREITZEILE.knopf, () => l.zeigeStreit());
    // Bevor die Westmächte fragen, liegt dieselbe Akte schon bereit.
    if (t.art === 'armee' && l.spiel.armeenachtrag()) return knopf(ARMEEZEILE.aufschlagen, () => l.zeigeEntscheidung('armee'));
    if (t.feld >= 0 && t.art !== 'werk') return knopf('Auf der Karte zeigen', () => { l.staat.schalte(false); l.markt.schalte(false); l.zeigeFeld(t.feld); l.waehle(l.karte.bebaut[t.feld], l.armee?.feld === t.feld ? 'armee' : null); if (t.feld === STEINFELD) l.streit.zeigeStein(); });
    const einladung = t.titel.startsWith('Radioduell') && !t.in ? l.spiel.entscheidungen().find(e => e.art === 'duell') : undefined;
    if (einladung) return knopf('Akte öffnen', () => l.zeigeEntscheidung(einladung.schluessel));
    switch (t.art) {
      case 'wahl': case 'streik': return knopf('Gruppen und Bezirke', () => l.schalteStaat(true, 'volk'));
      case 'wunsch': return knopf(WUNSCHZETTEL.hin, () => l.schalteStaat(true, 'volk'));
      case 'abstimmung': case 'versprechen': return knopf('Zum Parlament', () => l.schalteStaat(true, 'gesetze'));
      case 'bedenkzeit': return t.titel === 'Leserbrief' ? knopf('Zur Presse', () => l.schalteStaat(true, 'presse')) : knopf('Akte öffnen', () => l.zeigeEntscheidung(akteZu(t, l.spiel.entscheidungen())));
      case 'werk': return t.titel === WERKTEXTE.termin ? knopf(WERKTEXTE.aufschlagen, () => l.buch.oeffne()) : l.werke.at(-1)?.einweihen ? knopf(WERKTEXTE.schneiden, () => l.einweihung.oeffne()) : knopf('Auf der Karte zeigen', () => { const w = l.werke.at(-1); if (w) { l.zeigeWerk(w.was); l.waehle(0, w.was); } });
      case 'ziel': return knopf('Zum Schreibtisch', () => { if (l.imLand) l.schalteStaat(true, 'schreibtisch'); else l.schalteWelt(true, 'ziele'); });
      case 'steuer': case 'raten': case 'armee': return knopf('Zum Haushalt', () => l.schalteStaat(true, 'haushalt'));
      case 'winter': return knopf('Kohle prüfen', () => l.schalteHandel(true, 'kohle'));
      case 'ankuendigung': return t.titel.startsWith('Weltmarkt') ? knopf('Zum Handel', () => l.schalteHandel(true)) : t.titel.startsWith('Nachspiel') ? knopf('Zu den Schnapsideen', () => l.schalteStaat(true, 'schnapsideen')) : t.titel.startsWith('Radioduell') ? knopf('Zum Wahlkampf', () => l.schalteStaat(true, 'wahlkampf')) : t.titel.startsWith('Rede von') ? knopf('Zum Bezirk', () => l.staat.schlageAuf('volk', { bezirk: t.bezirk })) : null;
      default: return null;
    }
  }
}
