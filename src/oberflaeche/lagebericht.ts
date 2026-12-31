import { AEMTER, BERICHT, MINISTER, type Lagebericht as Bericht } from '../schnittstelle';
import { el } from './dom';
import type { Leitstand } from './leitstand';
import { ministerbild } from './minister';

const DAUER_MS = 12_000;
/** Bei vierfachem Tempo dauert ein Quartal nur 18 Sekunden. Zwischen zwei Berichten soll man Luft holen können. */
export const ABSTAND_MS = 25_000;

/** Viermal im Jahr, nach dem ersten Wahlsieg zweimal, sagt jeder Minister einen Satz mit einer Zahl. Der Bericht rutscht an den Rand, das Spiel läuft weiter, und danach liegt alles am Kabinettstisch. */
export class Lagebericht {
  private readonly kasten = el('section', { class: 'lb', role: 'status', hidden: true, 'aria-label': BERICHT.titel });
  private kennt = 0;
  private startwert = -1;
  private bis = 0;
  private zuletzt = -Infinity;
  private haelt = false;
  /** Der Anfang des Zeitraums, falls ein Bericht übersprungen wurde */
  private offenSeit: string | null = null;

  constructor(private readonly leitstand: Leitstand) {
    leitstand.wurzel.append(this.kasten);
    for (const [e, an] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]] as const) this.kasten.addEventListener(e, () => { this.haelt = an; });
    this.kasten.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); this.lege(); } });
  }

  get liegt(): boolean { return !this.kasten.hidden; }
  vergiss(): void { this.startwert = -1; this.zuletzt = -Infinity; this.offenSeit = null; this.lege(); }

  aktualisiere(): void {
    const { leitstand } = this, { kabinett, lage } = leitstand, bericht = kabinett?.bericht ?? null, nr = bericht?.nr ?? 0, jetzt = performance.now();
    if (this.liegt && (leitstand.ende.offen || lage.ende)) this.lege();
    if (this.liegt) { if (this.haelt || leitstand.verdeckt || leitstand.menue.offen || leitstand.akte.offen) this.bis = Math.max(this.bis, jetzt + DAUER_MS / 3); else if (jetzt > this.bis) this.lege(); }
    // Was beim Laden schon dasteht, ist keine Neuigkeit.
    if (lage.startwert !== this.startwert) { this.startwert = lage.startwert; this.kennt = nr; return; }
    if (!bericht || nr <= this.kennt || leitstand.verdeckt || leitstand.menue.offen || leitstand.akte.offen || leitstand.ende.offen || this.liegt || leitstand.titelblatt.liegt || leitstand.post.zeigtSich) return;
    if (jetzt - this.zuletzt < ABSTAND_MS) { this.offenSeit ??= bericht.von; this.kennt = nr; return; }
    const darf = leitstand.schlange.bitte('bericht', String(nr), lage.zeit.monat);
    if (darf === 'warte') return;
    this.kennt = nr;
    if (darf === 'vorbei') { this.offenSeit ??= bericht.von; return; }
    this.zeige(bericht, jetzt);
  }

  private zeige(b: Bericht, jetzt: number): void {
    const { leitstand } = this, leute = leitstand.kabinett!.stuehle, von = this.offenSeit ?? b.von;
    this.kasten.replaceChildren(
      el('header', {}, el('b', {}, BERICHT.titel), el('time', {}, von === b.bis ? b.bis : `${von} bis ${b.bis}`)),
      el('ul', {}, ...b.zeilen.slice(0, 3).map(z => { const wer = leute.find(s => s.amt === z.amt)?.person; return el('li', {}, ...wer ? [ministerbild(wer, leute.find(s => s.amt === z.amt)!.gesicht) as unknown as HTMLElement] : [], el('p', {}, el('b', {}, `${wer ? MINISTER[wer].kurz : AEMTER[z.amt].kurz}: `), z.text)); })),
      el('button', { class: 'verweis', onclick: () => { this.lege(); leitstand.staat.zeigeBericht(); } }, BERICHT.nachlesen),
      el('button', { class: 'zu', 'aria-label': BERICHT.schliessen, title: BERICHT.schliessen, onclick: () => this.lege() }, '×'));
    this.kasten.hidden = false;
    this.haelt = false;
    this.offenSeit = null;
    this.zuletzt = jetzt;
    this.bis = jetzt + DAUER_MS;
  }
  private lege(): void { this.kasten.hidden = true; this.haelt = false; }
}
