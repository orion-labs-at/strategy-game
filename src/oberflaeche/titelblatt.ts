import { BLAETTER, datum } from '../schnittstelle';
import { alle, el } from './dom';
import type { Leitstand } from './leitstand';

const DAUER = 11_000;

/** Neue Ausgabe: Ein kleines Titelblatt rutscht für ein paar Sekunden an den Rand. Das Spiel läuft weiter. */
export class Titelblatt {
  private readonly kasten = el('div', { class: 'titelblatt', role: 'status', hidden: true });
  private gezeigt = -1;
  private startwert = -1;
  private bis = 0;
  private haelt = false;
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
    // Erst die Ansichtskarte, dann die Zeitung. Beide liegen am selben Platz.
    if (leitstand.post.liegt) { this.bis = Math.max(this.bis, jetzt + DAUER / 2); return; }
    if (leitstand.menue.offen || leitstand.ende.offen || !this.neu(lage.startwert !== this.startwert)) return;
    const { zeitung } = leitstand.spiel.politik(), [a] = zeitung, nr = a?.nr ?? 0;
    // Nach dem Laden oder in einer neuen Partie sind alte Ausgaben keine Neuigkeit.
    if (lage.startwert !== this.startwert || nr < this.gezeigt) { this.startwert = lage.startwert; this.gezeigt = nr; this.lege(); return; }
    if (nr === this.gezeigt) return;
    this.gezeigt = nr;
    if (leitstand.verdeckt) return;
    const [{ blatt, text }] = [...a.texte].sort((x, y) => Number(x.blatt === 'rundfunk') - Number(y.blatt === 'rundfunk'));
    // Bei einer Entscheidung und bei der Gegenseite ist der Anlass selbst die Nachricht. Was die Blätter davon halten, steht im Büro.
    const zeile = a.art === 'entscheidung' || a.art.startsWith('gegner') ? a.anlass : text;
    this.kasten.replaceChildren(
      el('button', { class: `blattkopf ${blatt}`, title: 'Presse im Büro öffnen', onclick: () => { this.lege(); leitstand.schalteStaat(true, 'presse'); } },
        el('span', { class: 'kopf-zeile' }, el('b', {}, BLAETTER[blatt].name), el('time', {}, datum(a.monat))), el('strong', {}, zeile), el('span', { class: 'spalten-grau', 'aria-hidden': 'true' })),
      el('button', { class: 'zu', title: 'Weglegen', 'aria-label': 'Zeitung weglegen', onclick: () => this.lege() }, '×'));
    this.kasten.hidden = false;
    this.haelt = false;
    this.bis = jetzt + DAUER;
  }

  private lege(): void { this.kasten.hidden = true; this.haelt = false; }
}
