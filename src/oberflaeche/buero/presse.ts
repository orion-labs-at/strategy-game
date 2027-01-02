import { BLAETTER, datum, fuelle, URTEILSTEXTE, urteilswerte, type Ausgabe, type Befehl, type Chronikzeile, type Leserbrief, type Plakat } from '../../schnittstelle';
import { albumblatt } from './album';
import { folgenzeile, h, menge, nochMonate } from './baustein';
import type { Buero, Seite, Ziel } from './blatt';
import { vermischtes } from './vermischtes';
import { druckbild, klammer, passbild } from './zeichnung';

const ARTEN: Record<Chronikzeile['art'], string> = { schlagzeile: 'Schlagzeile', wende: 'Wendepunkt', entscheidung: 'Deine Entscheidung', verein: 'Verein' };
type Auswahl = 'alles' | Chronikzeile['art'];
const FILTER: readonly [Auswahl, string][] = [['alles', 'Alles'], ['wende', 'Wendepunkte'], ['entscheidung', 'Entscheidungen']];
/** So viele Zeilen zeigt die Chronik zuerst */
const ZEILEN = 40;

/** Oben die Titelseiten nebeneinander, darunter Vermischtes, Leserbrief, das Geschichtsbuch, Chronik, der Vergleich mit dem ersten Tag und im Wahlkampf die Plakatwand, ganz unten das Album */
export class Presse implements Seite {
  /** Nummer der aufgeschlagenen Ausgabe, null = immer die neueste. Wer das Büro verlässt, findet danach wieder die neueste. */
  private ausgabe: number | null = null;
  private filter: Auswahl = 'alles';
  private alle = false;

  constructor(private readonly b: Buero) {}
  ziele({ ausgabe }: Ziel): void { this.ausgabe = ausgabe ?? null; }
  vergiss(): void { this.ausgabe = null; this.filter = 'alles'; this.alle = false; }

  zeige(): HTMLElement {
    const { leitstand } = this.b, unten = vermischtes(leitstand);
    // „Vermischtes“ klebt sein Fundstück ins Album, noch bevor das Album gezeichnet wird.
    return h('div', { class: 'bu-presse' }, this.kiosk(this.b.politik.zeitung), unten, this.post(leitstand.spiel.leserbrief()),
      // Neben dem Brief ist Platz: Die Plakatwand hängt unter Chronik und Vergleich, nicht unter der Post.
      h('div', { class: 'bu-nachlesen', 'data-merk': 'nachlesen' }, h('div', { class: 'bu-chroniken' }, this.seiten(), this.chronik()), this.vergleich(), this.plakate(leitstand.satire.plakate)), albumblatt(leitstand));
  }

  /* ---------- Titelseiten ---------- */

  private kiosk(zeitung: readonly Ausgabe[]): HTMLElement {
    if (!zeitung.length) return h('section', { class: 'bu-kiosk', 'aria-label': 'Titelseiten', 'data-merk': 'kiosk' },
      h('div', { class: 'bu-blaetter' }, ...(['schicht', 'feld', 'boerse'] as const).map(b => h('article', { class: `bu-zeitung ${b} bu-ohne`, 'data-merk': b }, h('header', {}, h('strong', {}, BLAETTER[b].name), h('p', {}, h('i', {}, this.b.leitstand.lage.zeit.datum), h('i', {}, BLAETTER[b].art))), h('h3', {}, 'Noch im Druck'), h('p', {}, 'Die Setzer warten. Sobald im Land etwas geschieht, steht es hier.')))));
    const i = Math.max(0, this.ausgabe === null ? 0 : zeitung.findIndex(a => a.nr === this.ausgabe)), a = zeitung[i], werbung = this.b.leitstand.satire.anzeigen[a.nr];
    const blaettere = (um: number): void => { this.ausgabe = i + um <= 0 ? null : zeitung[i + um].nr; this.b.neu(); };
    return h('section', { class: 'bu-kiosk', 'aria-label': 'Titelseiten', 'data-merk': 'kiosk' },
      h('header', {}, h('button', { class: 'bu-taste klein', 'data-merk': 'alt', disabled: i >= zeitung.length - 1, onclick: () => blaettere(1) }, '‹ Ältere'), h('h2', {}, h('span', {}, datum(a.monat)), a.anlass), h('button', { class: 'bu-taste klein', 'data-merk': 'neu', disabled: i === 0, onclick: () => blaettere(-1) }, 'Neuere ›')),
      h('div', { class: 'bu-blaetter', 'data-merk': String(a.nr) }, ...a.texte.map((t, n) => h('article', { class: `bu-zeitung ${t.blatt}`, 'data-merk': t.blatt },
        h('header', {}, h('strong', {}, BLAETTER[t.blatt].name), h('p', {}, h('i', {}, datum(a.monat)), h('i', {}, BLAETTER[t.blatt].art))),
        h('h3', {}, t.text), t.blatt !== 'flugblatt' && t.blatt !== werbung?.blatt && n < 4 && druckbild(a.art), h('div', { class: 'bu-satzspiegel', 'aria-hidden': 'true' }),
        // Die Anzeige bezahlt den Platz, an dem sonst das Bild steht.
        t.blatt === werbung?.blatt && h('aside', { class: `bu-anzeige r-${werbung.rubrik}`, 'aria-label': 'Anzeige' }, h('b', {}, werbung.kopf), h('p', {}, werbung.text), werbung.rubrik === 'firma' && h('small', {}, 'Anzeige'))))));
  }

  /** Im Wahlkampf kleben alle vier Parteien ihre Plakate an die Wand. */
  private plakate(liste: readonly Plakat[]): HTMLElement | false {
    return !!liste.length && h('section', { class: 'bu-plakate', 'aria-label': 'Wahlplakate', 'data-merk': 'plakate' }, h('h2', {}, 'An der Plakatwand'),
      h('ul', {}, ...liste.map(x => h('li', { 'data-merk': x.partei, style: `--partei:${x.farbe}` }, h('strong', {}, x.text), h('span', {}, x.name)))));
  }

  /* ---------- Post ---------- */

  /** Mit der Antwort verschwindet der Knopf, und ohne ihn hätte nichts mehr den Fokus. Er geht auf den Postkorb, der jetzt an derselben Stelle steht. */
  private antworte(aktion: Befehl, erfolg: string, knopf: HTMLElement): void {
    const seite = knopf.closest('.bu-presse');
    if (this.b.tue(aktion, erfolg)) seite?.querySelector<HTMLElement>('.bu-brief')?.focus({ preventScroll: true });
  }

  private post(brief: Leserbrief | null): HTMLElement {
    if (!brief) return h('section', { class: 'bu-brief bu-ohne', 'aria-label': 'Leserbriefe', tabindex: -1, 'data-merk': 'post' }, h('h2', {}, 'Post an dich'), h('p', { class: 'bu-still' }, 'Der Postkorb ist leer. Ab und zu schreibt jemand aus einem Bezirk. Antworten ist freiwillig.'));
    const wer = brief.absender, v = brief.verein;
    return h('section', { class: 'bu-brief', 'aria-label': 'Leserbrief', tabindex: -1, 'data-merk': brief.schluessel },
      klammer(), passbild(wer.name, wer.beruf),
      h('header', {}, h('h2', {}, brief.titel), h('p', {}, `${wer.name}, ${wer.beruf}, ${wer.ort}`),
        v && h('p', { class: 'bu-fuer' }, 'Schreibt für: ', h('strong', {}, v.name), `, zurzeit genug für ${v.groesse}.`, v.spruch && ` ${v.spruch}`)),
      h('p', { class: 'bu-hand' }, brief.text),
      h('div', { class: 'bu-antworten' }, ...brief.antworten.map((x, i) => h('button', { 'data-merk': `a${i}`, disabled: !!x.grund, onclick: (e: MouseEvent) => this.antworte(x.aktion, `Antwort ist in der Post: ${x.name}.`, e.currentTarget as HTMLElement) }, h('strong', {}, x.name), h('span', {}, x.text), folgenzeile(x.folgen), x.verein && h('em', {}, x.verein), x.grund && h('span', { class: 'achtung' }, x.grund)))),
      v && h('p', { class: 'bu-danach' }, v.danach),
      h('footer', {}, h('span', {}, brief.in > 0 ? `Liegt ${nochMonate(brief.in)} hier. Keine Antwort schadet nicht.` : 'Wandert diesen Monat in die Ablage. Das schadet nicht.'), h('button', { class: 'bu-verweis', 'data-merk': 'weg', onclick: (e: MouseEvent) => this.antworte(brief.weglegen, 'Der Brief liegt in der Ablage.', e.currentTarget as HTMLElement) }, 'Ablegen')));
  }

  /* ---------- Nachlesen ---------- */

  private chronik(): HTMLElement {
    const alle = this.b.leitstand.spiel.chronik(), liste = alle.filter(z => this.filter === 'alles' || z.art === this.filter), zeigt = this.alle ? liste : liste.slice(0, ZEILEN);
    return h('section', { class: 'bu-bogen bu-chronik', 'aria-label': 'Chronik', 'data-merk': 'chronik' },
      h('header', {}, h('h2', {}, 'Chronik'), h('div', { role: 'group', 'aria-label': 'Was die Chronik zeigt' }, ...FILTER.map(([f, name]) => h('button', { class: 'bu-taste klein', 'data-merk': f, 'aria-pressed': String(this.filter === f), onclick: () => { this.filter = f; this.b.neu(); } }, name)))),
      zeigt.length ? h('ol', {}, ...zeigt.flatMap((z, i) => [
        zeigt[i - 1]?.datum !== z.datum && h('li', { class: 'z-monat', 'data-merk': `m${z.monat}` }, z.datum),
        h('li', { class: `z-${z.art}${z.wichtig ? ' z-wichtig' : ''}`, 'data-merk': `z${z.nr}` }, h('i', {}, z.vomKabinett ? 'Dein Kabinett' : ARTEN[z.art]), h('span', {}, z.text)),
      ])) : h('p', { class: 'bu-still' }, alle.length ? 'Davon gibt es noch nichts.' : 'Die erste Seite ist noch weiß. Was du tust, steht später hier.'),
      liste.length > zeigt.length && h('button', { class: 'bu-taste klein', 'data-merk': 'mehr', onclick: () => { this.alle = true; this.b.neu(); } }, `Weitere ${liste.length - zeigt.length} Einträge`));
  }

  /** Die Seiten im Geschichtsbuch, eine je Amtszeit, die jüngste zuerst */
  private seiten(): HTMLElement | false {
    const { leitstand } = this.b, liste = [...leitstand.spiel.urteile()].reverse();
    return liste.length > 0 && h('section', { class: 'bu-bogen bu-urteile', 'aria-label': URTEILSTEXTE.seiten, 'data-merk': 'urteile' }, h('h2', {}, URTEILSTEXTE.seiten),
      h('ul', {}, ...liste.map(u => h('li', { 'data-merk': `u${u.nr}` }, h('button', { 'data-merk': 'seite', onclick: () => leitstand.buch.urteil(u) }, h('span', {}, `${fuelle(URTEILSTEXTE.zeit, { von: datum(u.von), bis: datum(u.bis) })}:`), h('b', {}, urteilswerte(u.titel).titel))))));
  }

  private vergleich(): HTMLElement {
    const v = this.b.leitstand.spiel.vergleich();
    return h('section', { class: 'bu-bogen bu-vergleich', 'aria-label': 'Vergleich', 'data-merk': 'vergleich' }, h('h2', {}, 'Damals und heute'),
      h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', { scope: 'col' }, v.damals), h('th', { scope: 'col' }, v.heute === v.damals ? 'Heute' : v.heute))),
        h('tbody', {}, ...v.zeilen.map(z => h('tr', { 'data-merk': z.name }, h('th', { scope: 'row' }, z.name), h('td', {}, menge(z.damals, z.mio)), h('td', { class: z.besser === null ? '' : z.besser ? 'ja' : 'nein' }, menge(z.heute, z.mio), z.besser !== null && h('i', { role: 'img', 'aria-label': z.besser ? 'besser' : 'schlechter' }, z.besser ? ' ✓' : ' ✗')))))));
  }
}
