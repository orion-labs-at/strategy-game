import type { PolitikAnsicht } from '../schnittstelle';
import { laune } from '../ansicht/stimmungsbild';
import { echte, el } from './dom';
import type { Leitstand } from './leitstand';
import { zufaelligerStartwert } from './leitstand';
import { maleWahlkarte } from './wahlkarte';

type Wahl = NonNullable<PolitikAnsicht['letzteWahl']>;
const komma = (n: number): string => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');
/** Pause zwischen zwei ausgezählten Bezirken in Millisekunden */
const TAKT = 1100;

/** Wahlabend und Ende der Amtszeit. Solange das Fenster offen ist, steht die Zeit. */
export class Ende {
  private readonly dialog = el('dialog', { class: 'menue abend' });
  /** Datum der Wahl, die schon gezeigt wurde. So läuft nach dem Laden kein alter Wahlabend noch einmal. */
  private bekannt = '';
  private monat = -1;
  private uhr = 0;

  constructor(private readonly leitstand: Leitstand) {
    this.dialog.addEventListener('cancel', e => { if (this.leitstand.lage.ende) e.preventDefault(); });
    this.dialog.addEventListener('close', () => { clearInterval(this.uhr); if (!document.querySelector('dialog[open]')) (document.activeElement as HTMLElement | null)?.blur(); });
    document.body.append(this.dialog);
    this.vergiss();
  }

  get offen(): boolean { return this.dialog.open; }

  /** Neue oder geladene Partie */
  vergiss(): void {
    this.bekannt = this.leitstand.spiel.politik().letzteWahl?.datum ?? '';
    this.monat = this.leitstand.spiel.lage().zeit.monat;
    if (this.dialog.open) this.dialog.close();
  }

  aktualisiere(): void {
    const { lage, menue, spiel, imLand } = this.leitstand;
    if (this.dialog.open || menue.offen) return;
    if (lage.zeit.monat !== this.monat) {
      this.monat = lage.zeit.monat;
      const wahl = spiel.politik().letzteWahl;
      if (wahl && wahl.datum !== this.bekannt) { this.bekannt = wahl.datum; if (imLand) { this.zeigeWahl(wahl); return; } }
    }
    if (lage.ende) this.zeigeEnde();
  }

  private oeffne(name: string, ...inhalt: (Node | null)[]): void {
    this.leitstand.warum.zeige(null);
    this.dialog.setAttribute('aria-label', name);
    this.dialog.replaceChildren(el('div', { class: 'inhalt' }, ...inhalt));
    this.dialog.showModal();
  }

  /* ---------- Wahlabend ---------- */

  private zeigeWahl(w: Wahl): void {
    const { lage, karte } = this.leitstand, { bezirke } = lage.staat, bild = el('canvas', { class: 'wahlkarte', width: 640, height: 860, 'aria-hidden': 'true' });
    // Kleine Bezirke sind zuerst ausgezählt, wie an jedem Wahlabend.
    const folge = bezirke.map((_, i) => i).sort((a, b) => bezirke[a].einwohner - bezirke[b].einwohner), fertig = new Set<number>();
    const reihen = bezirke.map(b => { const balken = el('i'), zahl = el('b', {}, '…'); return { zeile: el('li', { class: 'offen' }, el('span', {}, b.name), el('span', { class: 'messer' }, balken, el('em')), zahl), balken, zahl }; });
    const summe = el('b', { class: 'grosse-zahl' }, '…'), balken = el('i'), stand = el('p', { class: 'auszaehlung', role: 'status' }, 'Die Wahllokale haben geschlossen.'), schluss = el('div', { class: 'schluss' });
    const sofort = el('button', { class: 'verweis', onclick: () => { while (fertig.size < folge.length) zaehle(); } }, 'Gleich das Ergebnis zeigen');
    const zeige = (anteil: number) => { summe.textContent = `${komma(anteil)} %`; balken.style.width = `${anteil}%`; balken.className = anteil >= 50 ? 'b-ja' : 'b-nein'; };
    const zaehle = () => {
      const i = folge[fertig.size];
      if (i === undefined) return;
      fertig.add(i);
      const { zeile, balken: b, zahl } = reihen[i], n = w.bezirke[i];
      zeile.className = '';
      b.style.width = `${n}%`; b.className = ['b-nein', 'b-achtung', 'b-ja'][laune(n)]; zahl.textContent = `${komma(n)} %`;
      const da = [...fertig], leute = da.reduce((s, x) => s + bezirke[x].einwohner, 0);
      zeige(fertig.size === folge.length ? w.anteil : da.reduce((s, x) => s + bezirke[x].einwohner * w.bezirke[x], 0) / leute);
      stand.textContent = `${fertig.size} von ${folge.length} Bezirken ausgezählt`;
      maleWahlkarte(bild, karte, lage.staat, w.bezirke, fertig);
      if (fertig.size < folge.length) return;
      clearInterval(this.uhr);
      sofort.remove();
      schluss.replaceChildren(...echte(this.ergebnis(w)));
      schluss.querySelector<HTMLElement>('.haupt')?.focus({ preventScroll: true });
    };
    maleWahlkarte(bild, karte, lage.staat, w.bezirke, fertig);
    this.oeffne('Wahlabend', el('header', {}, el('h1', {}, 'Wahlabend'), el('p', { class: 'unterzeile' }, `Westdeutschland hat gewählt, ${w.datum}`)),
      el('div', { class: 'wahlspalten' }, bild, el('div', {},
        el('div', { class: 'gesamtstand' }, summe, el('div', {}, el('strong', {}, 'für deine Regierung'), stand), el('span', { class: 'messer dick' }, balken, el('em', { title: '50 % sind nötig' }))),
        el('ol', { class: 'auszaehlen' }, ...folge.map(i => reihen[i].zeile)), sofort, schluss)));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { while (fertig.size < folge.length) zaehle(); return; }
    this.uhr = window.setInterval(zaehle, TAKT);
  }

  private ergebnis(w: Wahl): (Node | null)[] {
    const { lage } = this.leitstand, { bezirke } = lage.staat, name = (i: number) => bezirke[i].name, stark = w.bezirke.indexOf(Math.max(...w.bezirke)), schwach = w.bezirke.indexOf(Math.min(...w.bezirke));
    if (!w.gewonnen) return [el('p', { class: 'stempel verloren' }, 'Abgewählt'), ...this.abschied()];
    const sitze = this.leitstand.spiel.politik().parteien.find(p => p.nr === 'volksbund')!.sitze;
    return [
      el('p', { class: 'stempel' }, 'Gewählt'),
      el('p', {}, `Das Land gibt dir vier weitere Jahre. Der Aufbaubund hat jetzt ${sitze} von 100 Sitzen. Am stärksten warst du in ${name(stark)}, am schwächsten in ${name(schwach)}.`.replace(/in (Ruhrgebiet|Rheinland)/g, 'im $1')),
      this.gruende(), this.damals(),
      el('div', { class: 'reihe' }, el('button', { class: 'taste haupt', onclick: () => this.dialog.close() }, 'Weiter regieren'), el('button', { class: 'taste', onclick: () => { this.dialog.close(); this.leitstand.schalteStaat(true, 'presse'); } }, 'Was die Zeitungen schreiben'))];
  }

  /** Was am meisten geholfen und geschadet hat, aus denselben Ursachen wie die Stimmung. Der Jubel über den Sieg selbst zählt nicht dazu. */
  private gruende(): HTMLElement {
    const { zeilen } = this.leitstand.spiel.warum('stimmung'), liste = (gut: boolean) => zeilen.filter(z => z.gut === gut && z.text !== 'Wahlsieg').slice(0, 3).map(z => el('li', {}, z.text, el('b', { class: gut ? 'ja' : 'nein' }, z.anzeige)));
    return el('div', { class: 'gruendepaar' }, el('div', {}, el('h2', {}, 'Dafür'), el('ul', {}, ...liste(true))), el('div', {}, el('h2', {}, 'Dagegen'), el('ul', {}, ...liste(false))));
  }

  private damals(): HTMLElement {
    const v = this.leitstand.spiel.vergleich(), will = ['Trümmerfelder', 'Einwohner', 'Wohnungssuchende', 'Siedlungshaus'];
    return el('dl', { class: 'damals' }, ...v.zeilen.filter(z => will.includes(z.name)).map(z => el('div', {}, el('dt', {}, z.name === 'Siedlungshaus' ? 'Siedlungshäuser' : z.name), el('dd', {}, `${z.damals} → `, el('b', { class: z.besser === null ? '' : z.besser ? 'ja' : 'nein' }, String(z.heute))))));
  }

  /* ---------- Ende der Amtszeit ---------- */

  private abschied(): (Node | null)[] {
    const { leitstand } = this, ende = leitstand.lage.ende;
    if (!ende) return [el('p', {}, 'Im freien Spiel bleibst du trotzdem im Amt.'), el('div', { class: 'reihe' }, el('button', { class: 'taste haupt', onclick: () => this.dialog.close() }, 'Weiter regieren'))];
    const groesste = Math.max(1, ...ende.gruende.map(([, n]) => Math.abs(n)));
    return [
      el('p', {}, ende.text),
      ende.gruende.length ? el('ul', { class: 'schuld' }, ...ende.gruende.map(([text, n]) => el('li', {}, el('span', {}, text), el('span', { class: 'messer' }, el('i', { class: 'b-nein', style: `width:${Math.abs(n) / groesste * 100}%` })), el('b', { class: 'nein' }, `−${komma(Math.abs(n))}`)))) : null,
      leitstand.imLand ? this.damals() : null,
      el('div', { class: 'reihe' },
        el('button', { class: 'taste haupt', onclick: () => { this.dialog.close(); leitstand.neu(zufaelligerStartwert()); leitstand.tue({ art: 'pause', an: false }); } }, 'Neue Partie'),
        el('button', { class: 'taste', onclick: () => { leitstand.tue({ art: 'weiterspielen' }); this.dialog.close(); } }, 'Ohne Wahlen weiterspielen'),
        el('button', { class: 'taste', onclick: () => { this.dialog.close(); leitstand.menue.oeffne('start'); } }, 'Spielstand laden'))];
  }

  private zeigeEnde(): void {
    const { lage } = this.leitstand, { staat, ende } = lage, jahre = Math.floor(ende!.monat / 12), rest = ende!.monat % 12;
    const dauer = [jahre ? jahre === 1 ? '1 Jahr' : `${jahre} Jahre` : '', rest ? rest === 1 ? '1 Monat' : `${rest} Monate` : ''].filter(Boolean).join(' und ') || 'keinen ganzen Monat';
    this.oeffne('Ende der Amtszeit', el('header', {}, el('h1', {}, ende!.art === 'abgewaehlt' ? 'Abgewählt' : 'Gestürzt'), el('p', { class: 'unterzeile' }, `${lage.zeit.datum}. Du warst ${dauer} im Amt.${staat.von > 1 ? ` Platz ${staat.platz} von ${staat.von} in der Welt.` : ''}`)), ...this.abschied());
  }
}
