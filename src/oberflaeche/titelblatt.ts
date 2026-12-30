import { BLAETTER, datum } from '../schnittstelle';
import { alle, el } from './dom';
import type { Leitstand } from './leitstand';

const DAUER = 11_000;
const vonGegner = ({ art }: { art: string }): boolean => /^(gegner|duell)/.test(art);
/** Bei einer Entscheidung und bei der Gegenseite ist der Anlass selbst die Nachricht. Was die Blätter davon halten, steht im Büro. */
export const istNachricht = (a: { art: string }): boolean => a.art === 'entscheidung' || vonGegner(a);
/** Was als Nächstes an den Rand kommt: zuerst, was über die Gegenseite noch niemand gesehen hat, sonst die jüngste Ausgabe. Das Neueste steht in `zeitung` vorn. */
export const naechsteAusgabe = <T extends { nr: number; monat: number; art: string }>(zeitung: readonly T[], gezeigt: number, monat: number): T | undefined => { const neu = zeitung.filter(a => a.nr > gezeigt); return neu.find(a => vonGegner(a) && monat - a.monat <= 1) ?? neu[0]; };

/** Neue Ausgabe: Ein kleines Titelblatt rutscht für ein paar Sekunden an den Rand. Das Spiel läuft weiter. */
export class Titelblatt {
  private readonly kasten = el('div', { class: 'titelblatt', role: 'status', hidden: true });
  private gezeigt = -1;
  private startwert = -1;
  private bis = 0;
  private haelt = false;
  /** Es liegt eine Ausgabe über die Gegenseite da. Die nächste wartet, bis ihre Zeit um ist. */
  private gegner = false;
  private readonly neu = alle(400);

  constructor(private readonly leitstand: Leitstand) {
    leitstand.wurzel.append(this.kasten);
    // Wer gerade liest, dem nimmt niemand die Zeitung weg.
    for (const [e, an] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]] as const) this.kasten.addEventListener(e, () => { this.haelt = an; });
  }

  /** Neue oder geladene Partie: Was schon gedruckt ist, ist keine Neuigkeit mehr. */
  vergiss(): void { this.startwert = -1; this.lege(); }

  aktualisiere(): void {
    const { leitstand } = this, { lage } = leitstand, jetzt = performance.now();
    if (!this.kasten.hidden && !this.haelt && (jetzt > this.bis || leitstand.verdeckt)) this.lege();
    // Erst die Ansichtskarte oder die Akte, dann die Zeitung. Sie liegen am selben Platz oder darüber.
    if (leitstand.post.liegt || leitstand.akte.offen) { this.bis = Math.max(this.bis, jetzt + DAUER / 2); return; }
    if (leitstand.menue.offen || leitstand.ende.offen || !this.neu(lage.startwert !== this.startwert)) return;
    const { zeitung } = leitstand.spiel.politik(), nr = zeitung[0]?.nr ?? 0;
    // Nach dem Laden oder in einer neuen Partie sind alte Ausgaben keine Neuigkeit.
    if (lage.startwert !== this.startwert || nr < this.gezeigt) { this.startwert = lage.startwert; this.gezeigt = nr; this.lege(); return; }
    const a = naechsteAusgabe(zeitung, this.gezeigt, lage.zeit.monat);
    // Im Büro liegt die Presse schon aus. Nur was über die Gegenseite darin steht, kommt danach noch an den Rand.
    if (!a || !this.kasten.hidden && this.gegner || leitstand.verdeckt && vonGegner(a)) return;
    this.gezeigt = a.nr;
    if (leitstand.verdeckt) return;
    this.gegner = vonGegner(a);
    const [{ blatt, text }] = [...a.texte].sort((x, y) => Number(x.blatt === 'rundfunk') - Number(y.blatt === 'rundfunk'));
    this.kasten.replaceChildren(
      el('button', { class: `blattkopf ${blatt}`, title: 'Presse im Büro öffnen', onclick: () => { this.lege(); leitstand.schalteStaat(true, 'presse'); } },
        el('span', { class: 'kopf-zeile' }, el('b', {}, BLAETTER[blatt].name), el('time', {}, datum(a.monat))), el('strong', {}, istNachricht(a) ? a.anlass : text), el('span', { class: 'spalten-grau', 'aria-hidden': 'true' })),
      el('button', { class: 'zu', title: 'Weglegen', 'aria-label': 'Zeitung weglegen', onclick: () => this.lege() }, '×'));
    this.kasten.hidden = false;
    this.haelt = false;
    this.bis = jetzt + DAUER;
  }

  private lege(): void { this.kasten.hidden = true; this.haelt = false; }
}
