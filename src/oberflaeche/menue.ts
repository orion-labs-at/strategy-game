import { echte, el } from './dom';
import type { Einstellungen } from './einstellungen';
import { eintrag, neuesterPlatz, PLAETZE, speichere, type Platz } from './speicher';
import { zufaelligerStartwert, type Leitstand } from './leitstand';
import { Staatseditor } from './staatseditor';

type Anlass = 'start' | 'pause';
type Seite = 'haupt' | 'europa' | 'einstellungen' | 'steuerung' | 'beenden';

/** Tasten, die nur in einem der beiden Umfänge gelten, sind mit ihm gekennzeichnet. */
const STEUERUNG: [string, string, ('land' | 'europa')?][] = [
  ['Karte ziehen, WASD, Pfeile', 'Karte verschieben'],
  ['Mausrad, + und −', 'Zoomen'],
  ['Q und E', 'Karte drehen'],
  ['H', 'Zur Hauptstadt'],
  ['R', 'Nächste Ruine zeigen', 'land'],
  ['P', 'Büro'],
  ['T', 'Handel'],
  ['V', 'Stimmungskarte', 'land'],
  ['M', 'Lagekarte'],
  ['K', 'Weltkarte und Regionen', 'europa'],
  ['Leertaste', 'Pause'],
  ['1, 2, 3', 'Geschwindigkeit'],
  ['Umschalttaste beim Bauen', 'Mehrere hintereinander'],
  ['Rechtsklick, Esc', 'Abbrechen, dann Menü'],
];

/** Startbildschirm und Pausenmenü mit Spielständen, Einstellungen und dem Abschied für heute */
export class Menue {
  private readonly dialog = el('dialog', { class: 'menue', 'aria-label': 'Menü' });
  private anlass: Anlass = 'start';
  private seite: Seite = 'haupt';
  private readonly hinweis = el('p', { class: 'hinweis', role: 'status' });
  private readonly startwert = el('input', { type: 'text', inputmode: 'numeric', maxlength: 9, id: 'startwert', autocomplete: 'off', value: zufaelligerStartwert() });
  /** Knopf, der auf Bestätigung wartet */
  private frage = '';
  private readonly los = el('button', { type: 'submit', class: 'taste gross haupt' }, 'Regierung übernehmen');
  private readonly editor = new Staatseditor(() => this.pruefe());

  constructor(private readonly leitstand: Leitstand) {
    // Der Startbildschirm lässt sich nicht wegdrücken, das Pausenmenü schon. Von einer Unterseite führt Esc erst zurück.
    this.dialog.addEventListener('cancel', e => { if (this.seite !== 'haupt') { e.preventDefault(); this.geh('haupt'); } else if (this.anlass === 'start') e.preventDefault(); });
    // Der Browser gibt den Fokus an den Menüknopf zurück. Dort würde die Leertaste das Menü wieder öffnen, statt weiterzuspielen.
    this.dialog.addEventListener('close', () => { if (this.anlass === 'start') this.dialog.showModal(); else (document.activeElement as HTMLElement | null)?.blur(); });
    this.dialog.addEventListener('click', e => { if (e.target === this.dialog && this.anlass === 'pause') this.schliesse(); });
    document.body.append(this.dialog);
  }

  get offen(): boolean { return this.dialog.open; }
  get amStart(): boolean { return this.anlass === 'start'; }

  oeffne(anlass: Anlass): void {
    this.anlass = anlass;
    document.body.classList.toggle('am-start', anlass === 'start');
    this.geh('haupt');
    if (!this.dialog.open) this.dialog.showModal();
  }

  private schliesse(): void {
    this.anlass = 'pause';
    document.body.classList.remove('am-start');
    this.dialog.close();
  }

  private geh(seite: Seite): void {
    this.seite = seite;
    this.frage = '';
    this.hinweis.textContent = '';
    this.male();
  }

  private male(): void {
    const start = this.anlass === 'start';
    this.dialog.className = `menue ${start && this.seite !== 'europa' ? 'start' : ''} s-${this.seite}`;
    if (this.seite === 'europa') { this.maleEuropa(); return; }
    this.dialog.replaceChildren(el('div', { class: 'inhalt' }, ...echte({ haupt: () => start ? this.startseite() : this.pausenseite(), einstellungen: () => this.einstellungen(), steuerung: () => this.steuerung(), beenden: () => this.abschied() }[this.seite]())));
    this.dialog.querySelector<HTMLElement>('.haupt')?.focus({ preventScroll: true });
  }

  private kopf = (titel: string): HTMLElement => el('header', { class: 'mit-zurueck' }, el('button', { class: 'taste', onclick: () => this.geh('haupt') }, '‹ Zurück'), el('h1', {}, titel));

  /* ---------- Hauptseiten ---------- */

  private startseite(): (Node | null)[] {
    const neuester = neuesterPlatz(), e = neuester && eintrag(neuester), staende = PLAETZE.filter(p => eintrag(p));
    return [
      el('header', {}, el('p', { class: 'aktenzeichen' }, 'Akte 1950'), el('h1', {}, 'Eiserne Jahre')),
      e ? el('button', { class: 'taste gross haupt', onclick: () => this.lade(neuester!) }, 'Weiterspielen', el('small', {}, `${e.staat ? `${e.staat}, ` : ''}${e.spieldatum}`)) : null,
      el('button', { class: `taste gross auftrag${e ? '' : ' haupt'}`, onclick: () => this.beginne() }, 'Westdeutschland 1950', el('small', {}, 'Die Städte liegen in Trümmern, viele Menschen haben keine Wohnung. In zweieinhalb Jahren wird gewählt.')),
      staende.length ? el('section', {}, el('h2', {}, 'Spielstände'), el('ul', { class: 'plaetze' }, ...staende.map(p => this.platz(p)))) : null,
      this.hinweis,
      el('footer', {}, el('button', { class: 'verweis', onclick: () => this.geh('einstellungen') }, 'Einstellungen'), el('button', { class: 'verweis', onclick: () => this.geh('steuerung') }, 'Steuerung'), el('button', { class: 'verweis', onclick: () => this.geh('europa') }, 'Testlauf Europa mit acht Staaten')),
    ];
  }

  private pausenseite(): (Node | null)[] {
    const { lage, imLand } = this.leitstand, sicher = this.frage === 'neu';
    return [
      el('header', {}, el('h1', {}, 'Pause'), el('p', { class: 'unterzeile' }, `${lage.staat.name}, ${lage.zeit.datum}`)),
      el('div', { class: 'spalten' },
        el('section', { class: 'knoepfe' },
          el('button', { class: 'taste gross haupt', onclick: () => this.schliesse() }, 'Zurück ins Spiel'),
          el('button', { class: 'taste gross', onclick: () => this.geh('einstellungen') }, 'Einstellungen'),
          el('button', { class: 'taste gross', onclick: () => this.geh('steuerung') }, 'Steuerung'),
          el('button', { class: `taste gross${sicher ? ' gefahr' : ''}`, onclick: () => { if (!imLand) this.geh('europa'); else if (sicher) this.beginne(); else { this.frage = 'neu'; this.male(); } } }, sicher ? 'Wirklich neu anfangen?' : 'Neue Partie', sicher ? el('small', {}, 'Die laufende Partie endet damit.') : null),
          el('button', { class: 'taste gross', onclick: () => { this.geh('beenden'); } }, 'Spiel beenden', el('small', {}, 'Speichert und zeigt, was noch offen ist'))),
        el('section', {}, el('h2', {}, 'Spielstände'), el('ul', { class: 'plaetze' }, ...PLAETZE.map(p => this.platz(p))), this.hinweis, el('p', { class: 'klein' }, `Startwert dieser Karte: ${lage.startwert}`))),
    ];
  }

  private platz(p: Platz): HTMLElement {
    const e = eintrag(p), auto = p === 'auto', name = auto ? 'Automatisch' : `Platz ${p}`;
    const wann = e && new Date(e.gespeichert).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    return el('li', {},
      el('div', {}, el('strong', {}, name), el('span', {}, e ? `${e.staat ? `${e.staat}, ` : ''}${e.spieldatum}` : 'leer'), e ? el('small', {}, `gespeichert ${wann}`) : null),
      el('div', { class: 'reihe' },
        this.anlass === 'pause' && !auto && el('button', { class: 'taste', 'aria-label': `${name}: speichern`, onclick: () => this.speichere(p) }, this.frage === p ? 'Überschreiben?' : 'Speichern'),
        e && el('button', { class: 'taste', 'aria-label': `${name}: laden`, onclick: () => this.lade(p) }, 'Laden')));
  }

  /* ---------- Unterseiten ---------- */

  private einstellungen(): (Node | null)[] {
    const { leitstand } = this, e = leitstand.einstellungen;
    const wahl = <K extends keyof Einstellungen>(name: string, text: string, k: K, werte: [Einstellungen[K], string][]) => el('div', { class: 'schalter' },
      el('div', {}, el('strong', { id: `e-${k}` }, name), el('p', { class: 'klein' }, text)),
      el('div', { class: 'reihe', role: 'group', 'aria-labelledby': `e-${k}` }, ...werte.map(([w, n]) => el('button', { class: 'taste', 'data-merk': `${k}-${w}`, 'aria-pressed': String(e[k] === w), onclick: () => { leitstand.stelleEin({ [k]: w }); this.male(); this.dialog.querySelector<HTMLElement>(`[data-merk="${k}-${w}"]`)?.focus(); } }, n))));
    const anAus: [boolean, string][] = [[true, 'An'], [false, 'Aus']];
    return [
      this.kopf('Einstellungen'),
      wahl('Tag und Nacht', 'Aus heißt: Es bleibt immer hell.', 'tagnacht', anAus),
      wahl('Schriftgröße', 'Gilt für alle Texte und Zahlen.', 'schrift', [[1, 'Normal'], [2, 'Größer'], [3, 'Groß']]),
      wahl('Staatssekretärin', 'Sie führt dich ein und rät dir danach.', 'berater', anAus),
      this.anlass === 'pause' && leitstand.imLand && e.berater ? el('button', { class: 'verweis', onclick: () => { leitstand.berater.vonVorn(); this.hinweis.textContent = 'Die Einführung beginnt noch einmal von vorn.'; } }, 'Einführung noch einmal zeigen') : null,
      this.hinweis,
      el('p', { class: 'klein' }, 'Die Einstellungen merkt sich dieser Browser.'),
    ];
  }

  private steuerung(): (Node | null)[] {
    const { umfang } = this.leitstand.lage;
    return [this.kopf('Steuerung'), el('dl', { class: 'tasten' }, ...STEUERUNG.filter(([, , nur]) => !nur || nur === umfang).map(([taste, was]) => el('div', {}, el('dt', {}, taste), el('dd', {}, was))))];
  }

  /** Speichert und nennt, was beim nächsten Mal wartet. Ein Fenster schließen kann nur der Spieler selbst. */
  private abschied(): (Node | null)[] {
    const { leitstand } = this, fehler = speichere('auto', leitstand.spiel), faeden = leitstand.spiel.faeden();
    return [
      el('header', {}, el('h1', {}, 'Feierabend'), el('p', { class: 'unterzeile' }, `${leitstand.lage.staat.name}, ${leitstand.lage.zeit.datum}`)),
      el('p', { class: fehler ? 'nein' : '', role: 'status' }, fehler ?? 'Deine Partie ist gespeichert. Du kannst das Fenster jetzt schließen.'),
      faeden.length ? el('h2', {}, 'Das wartet auf dich') : null,
      faeden.length ? el('ul', { class: 'faeden' }, ...faeden.map(t => el('li', {}, t))) : null,
      el('div', { class: 'reihe' }, el('button', { class: 'taste haupt', onclick: () => { leitstand.tue({ art: 'pause', an: true }); leitstand.startBlick(); this.oeffne('start'); } }, 'Zum Startbildschirm'), el('button', { class: 'taste', onclick: () => this.schliesse() }, 'Doch weiterspielen')),
    ];
  }

  /** Testlauf: Land wählen, auf Wunsch umgestalten, los */
  private maleEuropa(): void {
    this.dialog.classList.add('breit');
    this.dialog.replaceChildren(el('form', { class: 'inhalt landwahl', onsubmit: (ev: SubmitEvent) => { ev.preventDefault(); this.neuEuropa(); } },
      el('header', {}, el('button', { type: 'button', class: 'taste', onclick: () => this.geh('haupt') }, '‹ Zurück'), el('h1', {}, 'Welches Land führst du?'), this.anlass === 'pause' ? el('button', { type: 'button', class: 'verweis', onclick: () => this.beginne() }, 'Lieber Westdeutschland 1950') : null),
      this.editor.kasten,
      el('footer', {}, el('label', { for: 'startwert' }, 'Startwert der Karte'), this.startwert, el('button', { type: 'button', class: 'taste', onclick: () => { this.startwert.value = String(zufaelligerStartwert()); } }, 'Würfeln'), this.hinweis, this.los)));
    this.pruefe();
  }

  private pruefe(): void {
    if (this.seite !== 'europa') return;
    const problem = this.editor.problem;
    this.los.disabled = !!problem;
    this.hinweis.textContent = problem ?? (this.anlass === 'pause' ? 'Die laufende Partie endet damit.' : '');
  }

  /* ---------- Tun ---------- */

  private beginne(): void {
    this.leitstand.neu(zufaelligerStartwert(), 'land');
    this.schliesse();
  }

  private neuEuropa(): void {
    const wert = Number(this.startwert.value.trim());
    if (!Number.isInteger(wert) || wert < 1) { this.hinweis.textContent = 'Der Startwert muss eine ganze Zahl ab 1 sein.'; return; }
    if (this.editor.problem) return;
    this.leitstand.neu(wert, 'europa', structuredClone(this.editor.profil));
    this.schliesse();
  }

  private speichere(p: Platz): void {
    if (eintrag(p) && this.frage !== p) { this.frage = p; this.male(); return; }
    this.frage = '';
    const fehler = speichere(p, this.leitstand.spiel);
    this.male();
    this.hinweis.textContent = fehler ?? `Auf Platz ${p} gespeichert.`;
  }

  private lade(p: Platz): void {
    const fehler = this.leitstand.ladePlatz(p);
    if (fehler) { this.hinweis.textContent = fehler; return; }
    this.schliesse();
  }
}
