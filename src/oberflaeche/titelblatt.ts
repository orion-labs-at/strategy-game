import { BLAETTER, datum, type Mitreden } from '../schnittstelle';
import { alle, el } from './dom';
import type { Leitstand } from './leitstand';

const DAUER = 11_000;
const vonGegner = ({ art }: { art: string }): boolean => /^(gegner|duell)/.test(art);
/** Der erste Schuss und der Frieden. Beides geht allem anderen vor. */
const vomKrieg = ({ art }: { art: string }): boolean => art.startsWith('friede') || art === 'kriegBeginn';
/** Was bei „Viel“ nur im Büro liegt: Beim Streit ist schon die Karte, ein Blatt oder ein Streifen die Nachricht, und die Feldpost drängt niemanden. */
const NUR_IM_BUERO = ['streitSpannung', 'streitUebergabe', 'streitVertrag', 'streitEinigung', 'kriegPost'];
/** Eine Zeitung vom vorletzten Monat legt niemand mehr hin, auch wenn sie hinter Kriegsblättern warten musste. Dass geschossen wird, ist schon im Monat danach keine Nachricht mehr. */
const frisch = (monat: number) => (a: { art: string; monat: number }): boolean => monat - a.monat <= (a.art === 'kriegBeginn' ? 0 : 1);
/** Bei einer Entscheidung und bei der Gegenseite ist der Anlass selbst die Nachricht. Was die Blätter davon halten, steht im Büro. */
export const istNachricht = (a: { art: string }): boolean => a.art === 'entscheidung' || vonGegner(a);
/** Was als Nächstes an den Rand kommt: zuerst der Krieg und der Frieden, dann, was über die Gegenseite noch niemand gesehen hat, sonst die jüngste Ausgabe. Das Neueste steht in `zeitung` vorn. */
export const naechsteAusgabe = <T extends { nr: number; monat: number; art: string }>(zeitung: readonly T[], gezeigt: number, monat: number): T | undefined => { const neu = zeitung.filter(a => a.nr > gezeigt && frisch(monat)(a)); return neu.find(vomKrieg) ?? neu.find(vonGegner) ?? neu.find(a => !NUR_IM_BUERO.includes(a.art)); };

/** Was in einer ruhigen Partie noch an den Rand darf. `SOFORT` wartet nicht auf den Abstand, und bei „Wenig“ kommt nur noch das. Eine Entscheidung zählt, wenn sie von dir ist. */
const SOFORT = ['wahlGewonnen', 'wahlVerloren', 'neuanfang', 'gegnerAntritt', 'ministerRuecktritt'], NOT = ['hunger', 'kaelte'], GROSS = ['gesetz', 'duellGut', 'duellOffen', 'duellSchlecht', 'duellAbsage', 'streik', 'streikBauern', 'ministerEntlassen', 'interna', 'kriegHeimkehr'];
/** Das gibt es je Streit und je Krieg nur einmal. Hielte es den Abstand ein, fiele es oft aus. Von den Heimkehrern erzählt im selben Monat schon ein Minister. Bei der Einigung verschwindet sonst nur die Karte, und niemand sagt, warum. */
const EINMAL = ['kriegZug', 'kriegGedenken', 'waagehaus', 'streitEinigung'];
const ABSTAND = 3;
/** `zuletzt`: Monat der letzten großen Zeitung */
export function grosseAusgabe<T extends { nr: number; monat: number; art: string }>(neu: readonly T[], wie: Exclude<Mitreden, 'viel'>, monat: number, zuletzt: number, eigen: (a: T) => boolean): T | undefined {
  neu = neu.filter(frisch(monat));
  const sofort = neu.find(vomKrieg) ?? neu.find(a => SOFORT.includes(a.art));
  if (sofort || wie === 'wenig') return sofort;
  return neu.find(a => NOT.includes(a.art)) ?? neu.find(a => EINMAL.includes(a.art)) ?? (monat - zuletzt < ABSTAND ? undefined : neu.find(a => a.art === 'entscheidung' ? eigen(a) : GROSS.includes(a.art)));
}

/** Neue Ausgabe: Ein kleines Titelblatt rutscht für ein paar Sekunden an den Rand. Das Spiel läuft weiter. */
export class Titelblatt {
  private readonly kasten = el('div', { class: 'titelblatt', role: 'status', hidden: true });
  private gezeigt = -1;
  private startwert = -1;
  private bis = 0;
  private haelt = false;
  /** Es liegt eine Ausgabe über die Gegenseite, den Krieg oder den Frieden da. Die nächste wartet, bis ihre Zeit um ist. */
  private wichtig = false;
  /** Monat der letzten großen Zeitung */
  private zuletzt = -99;
  private readonly neu = alle(400);

  constructor(private readonly leitstand: Leitstand) {
    leitstand.wurzel.append(this.kasten);
    // Wer gerade liest, dem nimmt niemand die Zeitung weg.
    for (const [e, an] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]] as const) this.kasten.addEventListener(e, () => { this.haelt = an; });
  }

  get liegt(): boolean { return !this.kasten.hidden; }

  /** Neue oder geladene Partie: Was schon gedruckt ist, ist keine Neuigkeit mehr. */
  vergiss(): void { this.startwert = -1; this.zuletzt = -99; this.lege(); }

  aktualisiere(): void {
    const { leitstand } = this, { lage } = leitstand, jetzt = performance.now();
    if (!this.kasten.hidden && !this.haelt && (jetzt > this.bis || leitstand.verdeckt)) this.lege();
    // Erst die Ansichtskarte oder die Akte, dann die Zeitung. Sie liegen am selben Platz oder darüber.
    if (leitstand.post.liegt || leitstand.bericht.liegt || leitstand.akte.offen) { this.bis = Math.max(this.bis, jetzt + DAUER / 2); return; }
    if (leitstand.menue.offen || leitstand.ende.offen || !this.neu(lage.startwert !== this.startwert)) return;
    const { zeitung } = leitstand.spiel.politik(), nr = zeitung[0]?.nr ?? 0;
    // Nach dem Laden oder in einer neuen Partie sind alte Ausgaben keine Neuigkeit.
    if (lage.startwert !== this.startwert || nr < this.gezeigt) { this.startwert = lage.startwert; this.gezeigt = nr; this.lege(); return; }
    const { mitreden } = leitstand, { monat } = lage.zeit, a = mitreden === 'viel' ? naechsteAusgabe(zeitung, this.gezeigt, monat) : grosseAusgabe(zeitung.filter(x => x.nr > this.gezeigt), mitreden, monat, this.zuletzt, x => leitstand.selbst.monate.has(x.monat));
    if (a && !this.kasten.hidden && this.wichtig) return;
    if (mitreden !== 'viel') {
      if (!a || leitstand.verdeckt && !SOFORT.includes(a.art) && !vomKrieg(a)) { this.gezeigt = nr; return; }
      const darf = leitstand.verdeckt ? 'warte' : leitstand.schlange.bitte(vomKrieg(a) ? 'frieden' : a.art === 'ministerRuecktritt' ? 'ruecktritt' : 'zeitung', String(a.nr), a.monat, monat);
      if (darf !== 'ja') { if (darf === 'vorbei') this.gezeigt = nr; return; }
      this.zuletzt = monat;
    }
    // Im Büro liegt die Presse schon aus. Nur was über die Gegenseite darin steht, kommt danach noch an den Rand.
    if (!a || leitstand.verdeckt && (vonGegner(a) || vomKrieg(a))) return;
    // Krieg und Frieden kommen zuerst. Was im selben Monat sonst noch groß ist, folgt danach.
    this.gezeigt = mitreden === 'viel' || vomKrieg(a) ? a.nr : nr;
    if (leitstand.verdeckt) return;
    this.wichtig = vonGegner(a) || vomKrieg(a);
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
