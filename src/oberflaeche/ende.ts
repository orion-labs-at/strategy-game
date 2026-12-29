import { el } from './dom';
import type { Leitstand } from './leitstand';
import { zufaelligerStartwert } from './leitstand';

/** Bilanz nach dem Verlust des Amtes */
export class Ende {
  private dialog = el('dialog', { class: 'menue ende', 'aria-label': 'Ende der Amtszeit' });

  constructor(private leitstand: Leitstand) {
    this.dialog.addEventListener('cancel', e => e.preventDefault());
    document.body.append(this.dialog);
  }

  aktualisiere(): void {
    const { lage, menue } = this.leitstand;
    if (!lage.ende) { if (this.dialog.open) this.dialog.close(); return; }
    if (this.dialog.open || menue.offen) return;
    const { staat, gebaeude, zeit } = lage, jahre = Math.floor(lage.ende.monat / 12), q = this.leitstand.spiel.politik();
    const zeile = (name: string, wert: string) => el('div', {}, el('dt', {}, name), el('dd', {}, wert));
    this.dialog.replaceChildren(el('div', { class: 'inhalt' },
      el('h1', {}, lage.ende.art === 'abgewaehlt' ? 'Abgewählt' : 'Gestürzt'),
      el('p', { class: 'unterzeile' }, `${zeit.datum}. ${lage.ende.text}`),
      el('dl', { class: 'bilanz' },
        zeile('Im Amt', jahre < 1 ? `${lage.ende.monat} Monate` : jahre === 1 ? '1 Jahr' : `${jahre} Jahre`),
        zeile('In der Welt', `Platz ${staat.platz} von ${staat.von}`),
        zeile('Einwohner', String(Math.floor(staat.einwohner))),
        zeile('Gebäude', String(gebaeude.filter(g => !g.bau).length)),
        ...q.gruppen.map(g => zeile(g.name, `${Math.round(g.wert)} % zufrieden${g.gruende.find(([, w]) => w < 0) ? `. Größter Ärger: ${g.gruende.find(([, w]) => w < 0)![0]}` : ''}`))),
      el('div', { class: 'reihe' },
        el('button', { class: 'taste haupt', onclick: () => { this.leitstand.neu(zufaelligerStartwert()); this.dialog.close(); } }, 'Neue Partie'),
        el('button', { class: 'taste', onclick: () => { this.leitstand.tue({ art: 'weiterspielen' }); } }, 'Ohne Wahlen weiterspielen'),
        el('button', { class: 'taste', onclick: () => { this.dialog.close(); this.leitstand.menue.oeffne('start'); } }, 'Spielstand laden'))));
    this.dialog.showModal();
  }
}
