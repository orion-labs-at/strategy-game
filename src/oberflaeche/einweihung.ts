import { EINWEIHUNG, WERKTEXTE, type Einweihung as Ansicht } from '../schnittstelle';
import { druckwaechter, echte, el } from './dom';
import type { Leitstand } from './leitstand';
import { ministerbild } from './minister';

/** So lange bleibt stehen, was bei der Feier passiert ist, und so lange legt sich keine Akte über das Fest, bei jedem Tempo */
const DANACH_MS = 13_000, FEIERN_MS = 18_000;
/** Ein Doppelklick auf etwas anderes soll niemanden zum Redner machen. */
const SCHONFRIST_MS = 500;
const SCHERE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 16.5 20 5M7.5 7.5 20 19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="5.5" cy="6" r="2.7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="5.5" cy="18" r="2.7" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

/**
 * Ein großes Werk ist fertig: eine Einladung mit Bild und einer einzigen Frage. Sie hält nichts an und verlangt nichts.
 * Wer sie weglegt, findet sie an der Baustelle und in der Zeitleiste wieder. Wer gar nicht antwortet, verliert nichts.
 */
export class Einweihung {
  private readonly kasten = el('section', { class: 'einladung', role: 'dialog', 'aria-label': 'Einweihung', hidden: true });
  private readonly gedrueckt = druckwaechter(this.kasten);
  /** Werk, das schon von selbst gefragt hat */
  private gefragt = '';
  /** Beim letzten Blick hing das Band noch */
  private hing = false;
  private zeigt: Ansicht | null = null;
  private danach: { text: string; bis: number } | null = null;
  private frischBis = 0;
  private feiertBis = -Infinity;
  private stand = '';

  constructor(private readonly leitstand: Leitstand) {
    leitstand.wurzel.append(this.kasten);
    this.kasten.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); this.lege(); } });
  }

  get liegt(): boolean { return !this.kasten.hidden; }
  /** Das Band ist gerade erst durch */
  get feiert(): boolean { return performance.now() < this.feiertBis; }
  vergiss(): void { this.gefragt = ''; this.hing = false; this.feiertBis = -Infinity; this.lege(); }

  /** Aus Auskunft und Zeitleiste */
  oeffne(): void { this.nimm(this.leitstand.spiel.einweihung()); this.aktualisiere(); this.kasten.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); }

  aktualisiere(): void {
    const { leitstand: l } = this, jetzt = performance.now(), warten = l.verdeckt || !!l.bauTyp || l.menue.offen || l.ende.offen || l.akte.offen || l.buch.offen || !!l.warum.wert, werk = l.werke.at(-1), haengt = !!werk?.einweihen;
    // Gefeiert wird auch, wenn niemand antwortet und die Baustelle selbst schneidet. Nimmt der Krieg das Band ab, hat es niemand geschnitten.
    if (this.hing && !haengt && werk?.redner) l.buehne.weiheEin(werk.was);
    this.hing = haengt;
    if (this.danach && jetzt > this.danach.bis) this.lege();
    if (this.zeigt && !this.danach && !haengt) this.lege();
    if (haengt && !this.zeigt && !warten) {
      const e = l.spiel.einweihung(), fuer = `${l.lage.startwert}/${e?.was}`, { monat } = l.lage.zeit;
      if (e && this.gefragt !== fuer && l.schlange.bitte('band', fuer, monat) === 'ja') { this.gefragt = fuer; this.nimm(e); l.ton.spiele('glocken'); }
    }
    this.kasten.hidden = !this.zeigt || warten;
    this.zeichne();
  }

  private nimm(e: Ansicht | null): void { this.zeigt = e; this.danach = null; this.frischBis = performance.now() + SCHONFRIST_MS; this.leitstand.waehle(0); }

  /** Legt den Zettel weg. Das Band hängt weiter, schneiden lässt es sich an der Baustelle. */
  lege(): void {
    const hier = this.kasten.contains(document.activeElement);
    this.zeigt = this.danach = null;
    this.kasten.hidden = true;
    if (hier) this.leitstand.fangeFokus();
  }

  private zeichne(): void {
    const { zeigt: e, danach } = this, stand = e ? JSON.stringify([e, danach?.text]) : '';
    if (stand === this.stand || this.gedrueckt()) return;
    this.stand = stand;
    if (!e) { this.kasten.replaceChildren(); return; }
    this.kasten.classList.toggle('danach', !!danach);
    this.kasten.replaceChildren(...echte([
      this.leitstand.buch.foto(e.was),
      el('div', { class: 'einladung-text' }, el('h2', {}, e.titel),
        danach ? el('p', { class: 'einladung-satz', role: 'status' }, danach.text) : el('p', { class: 'einladung-frage' }, WERKTEXTE.band),
        !danach && el('div', { class: 'einladung-wahl' }, ...e.wahl.map(w => {
          const bild = w.person ? ministerbild(w.person) : el('span', { class: 'schere' });
          if (!w.person) bild.innerHTML = SCHERE;
          return el('button', { 'data-redner': w.redner, onclick: () => this.schneide(w) }, bild, el('span', {}, el('strong', {}, w.name, w.amt && el('small', {}, w.amt)), el('em', {}, w.bringt)));
        })),
        !danach && el('p', { class: 'einladung-fuss' }, el('span', {}, e.warten), el('button', { class: 'verweis', onclick: () => this.lege() }, EINWEIHUNG.spaeter))),
      danach && el('button', { class: 'zu', title: 'Weglegen', 'aria-label': 'Weglegen', onclick: () => this.lege() }, '×'),
    ]));
  }

  private schneide(w: Ansicht['wahl'][number]): void {
    const { leitstand: l, zeigt: e } = this;
    if (!e || performance.now() < this.frischBis || !l.tue({ art: 'einweihung', redner: w.redner }).ok) return;
    this.danach = { text: l.einstellungen.satire && w.witz || w.danach, bis: performance.now() + DANACH_MS };
    this.zeigt = e;
    this.feiertBis = performance.now() + FEIERN_MS;
    l.schlange.ruhe(FEIERN_MS);
    l.zeigeWerk(e.was, true);
    this.stand = '';
    this.aktualisiere();
    this.kasten.querySelector<HTMLElement>('.zu')?.focus({ preventScroll: true });
  }
}
