import { datum } from '../schnittstelle';
import { alle, druckwaechter, el } from './dom';
import { einkaufshilfe } from './handelsblatt';
import type { Leitstand } from './leitstand';
import { notlagen, type Notlage } from './notlage';

const ZEIGE = 3, /** So viele werden zusammengefasst */ GRUPPIERT = 20;
/** Nach so vielen Monaten räumt sich eine Meldung selbst weg. Wichtiges steht in der Chronik. */
const BLEIBT = 2;

/** Drei fertige Wohnhäuser sind eine Nachricht, nicht drei. So bleibt Platz für das Wichtige. Zusammengefasst wird nur, was einen Ort hat, und der jüngste zählt. */
export function fasseZusammen<T extends { text: string; feld: number }>(meldungen: readonly T[]): (T & { mal: number })[] {
  const gleich = (a: T, b: T): boolean => a === b || a.feld >= 0 && b.feld >= 0 && a.text === b.text;
  return meldungen.filter((m, i) => !meldungen.slice(i + 1).some(x => gleich(m, x))).map(m => ({ ...m, mal: meldungen.filter(x => gleich(m, x)).length }));
}

/** Die letzten Meldungen als Papierstreifen. Ein Klick springt zum Ort. Was keinen hat, legt er weg. */
export class Depeschen {
  private liste = el('ol', { class: 'depeschen', 'aria-label': 'Meldungen', 'aria-live': 'polite' });
  private letzte = '';
  private platz = '';
  private weg = new Set<string>();
  private kauf: ReturnType<typeof einkaufshilfe> = null;
  /** Notlagen, die schon hereingekommen sind, mit dem Monat dazu */
  private readonly gemeldet = new Map<string, number>();
  private readonly prueft = alle(900);
  private readonly gedrueckt = druckwaechter(this.liste);

  constructor(private leitstand: Leitstand) { leitstand.wurzel.append(this.liste); }

  vergiss(): void { this.gemeldet.clear(); this.letzte = ''; }

  aktualisiere(): void {
    this.fuelle();
    this.passeEin();
  }

  /** In kleinen Fenstern reicht die Notiz der Staatssekretärin weit nach oben. Dann weichen die ältesten Streifen. */
  private passeEin(): void {
    const unten = this.leitstand.wurzel.querySelector('.berater:not([hidden])')?.getBoundingClientRect().top ?? innerHeight, { style } = document.documentElement, platz = `${this.letzte}|${Math.round(unten)}|${style.getPropertyValue('--kopf')}|${style.getPropertyValue('--streit')}`;
    if (platz === this.platz) return;
    this.platz = platz;
    const streifen = [...this.liste.children] as HTMLElement[];
    for (const s of streifen) s.hidden = false;
    for (const s of streifen) { if (this.liste.getBoundingClientRect().bottom <= unten - 6) break; s.hidden = true; }
  }

  private fuelle(): void {
    const { leitstand } = this, { lage } = leitstand, name = (nr: number) => `${lage.startwert}/${nr}`, neu = leitstand.entlastet ? [] : fasseZusammen(lage.meldungen.slice(-GRUPPIERT).filter(m => lage.zeit.monat - m.monat <= BLEIBT)).slice(-ZEIGE).filter(m => !this.weg.has(name(m.nr)));
    // Wer ohne die Staatssekretärin spielt, bekommt die Hilfe hier. Mit ihr stünde sie doppelt da.
    if (this.prueft(this.letzte === '')) this.kauf = leitstand.imLand && !leitstand.einstellungen.berater && !lage.ende ? einkaufshilfe(leitstand) : null;
    const not = this.not(), fehler = this.weg.has('speicher') ? null : leitstand.speicherfehler;
    const stand = `${lage.startwert}:${neu.map(m => m.nr)}:${this.kauf?.text ?? ''}:${not.map(x => x.nr)}:${fehler ? 'speicher' : ''}|${neu.map(m => m.mal)}`;
    if (stand === this.letzte || this.gedrueckt()) return;
    const bekannt = new Set(this.letzte.split('|')[0].split(/[:,]/).slice(1));
    this.letzte = stand;
    this.liste.replaceChildren(...not.map(x => this.notruf(x)), ...fehler ? [el('li', { class: 'warnung' }, el('button', { title: 'Weglegen', onclick: () => { this.weg.add('speicher'); this.aktualisiere(); } }, fehler))] : [], ...neu.map(m => el('li', { class: `${m.art}${bekannt.has(String(m.nr)) ? '' : ' neu'}` },
      el('button', { title: m.feld >= 0 ? 'Zum Ort springen' : 'Weglegen', onclick: () => { if (m.feld >= 0) leitstand.zeigeFeld(m.feld); else { this.weg.add(name(m.nr)); this.aktualisiere(); } } },
        el('time', {}, datum(m.monat)), m.mal > 1 ? `${m.mal} mal ${m.text}` : m.text))), ...this.kauf ? [this.hilfe(this.kauf)] : []);
  }

  /** In einer ruhigen Partie steht hier sonst nichts. Dafür bleibt bei einer Not die Uhr stehen, bis du sie wieder anstößt. */
  private not(): Notlage[] {
    const { leitstand } = this, { lage, schlange } = leitstand, { monat } = lage.zeit;
    if (!leitstand.gedaempft || lage.ende || leitstand.menue.offen || leitstand.ende.offen) return [];
    const alle = notlagen(lage, this.gemeldet);
    for (const nr of this.gemeldet.keys()) if (!alle.some(x => x.nr === nr)) this.gemeldet.delete(nr);
    for (const x of alle) if (!this.gemeldet.has(x.nr) && !leitstand.verdeckt && schlange.bitte('dringend', x.nr, monat) === 'ja') { this.gemeldet.set(x.nr, monat); if (leitstand.haeltAn) leitstand.befiehl({ art: 'pause', an: true }); }
    return alle.filter(x => monat - (this.gemeldet.get(x.nr) ?? -99) <= BLEIBT);
  }

  private notruf(x: Notlage): HTMLElement {
    const { warum, lage } = this.leitstand;
    return el('li', { class: 'warnung not', role: 'alert' }, el('button', { title: 'Woran es liegt', onclick: () => warum.zeige(x.wert, document.querySelector<HTMLElement>(`[data-kern="${x.wert}"]`)) }, el('time', {}, datum(this.gemeldet.get(x.nr) ?? lage.zeit.monat)), x.text, el('b', {}, 'Woran liegt es?')));
  }

  private hilfe({ lage, text, tu }: NonNullable<ReturnType<typeof einkaufshilfe>>): HTMLElement {
    return el('li', { class: 'warnung hilfe' }, el('button', { title: 'Kauft jeden Monat nach', onclick: () => { tu(); this.kauf = null; this.letzte = '?'; this.leitstand.zeigeAn(); } }, lage, el('b', {}, 'Einkauf einrichten'), el('small', {}, text)));
  }
}
