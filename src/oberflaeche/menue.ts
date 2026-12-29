import { el } from './dom';
import { eintrag, neuesterPlatz, PLAETZE, speichere, type Platz } from './speicher';
import { zufaelligerStartwert, type Leitstand } from './leitstand';
import { Staatseditor } from './staatseditor';

type Anlass = 'start' | 'pause';
type Seite = 'haupt' | 'land';

const STEUERUNG: [string, string][] = [
  ['Karte ziehen, WASD oder Pfeile', 'Karte verschieben'],
  ['Mausrad, + und −', 'Zoomen'],
  ['Q und E', 'Karte drehen'],
  ['M', 'Lagekarte'],
  ['K', 'Weltkarte und Regionen'],
  ['T', 'Handel'],
  ['P', 'Volk, Parlament und Presse'],
  ['Leertaste', 'Pause'],
  ['1, 2, 3', 'Geschwindigkeit'],
  ['Umschalttaste beim Bauen', 'mehrere hintereinander'],
  ['Rechtsklick, Esc', 'Abbrechen'],
  ['H', 'Zur Hauptstadt'],
];

/** Startbildschirm und Pausenmenü mit Speicherplätzen */
export class Menue {
  private dialog = el('dialog', { class: 'menue', 'aria-label': 'Menü' });
  private anlass: Anlass = 'start';
  private seite: Seite = 'haupt';
  private hinweis = el('p', { class: 'hinweis', role: 'status' });
  private startwert = el('input', { type: 'text', inputmode: 'numeric', maxlength: 9, id: 'startwert', autocomplete: 'off', value: zufaelligerStartwert() });
  /** Knopf, der auf Bestätigung wartet */
  private frage = '';
  private readonly los = el('button', { type: 'submit', class: 'taste gross haupt' }, 'Regierung übernehmen');
  private readonly editor = new Staatseditor(() => this.pruefe());

  constructor(private leitstand: Leitstand) {
    // Der Startbildschirm lässt sich nicht wegdrücken, das Pausenmenü schon.
    this.dialog.addEventListener('cancel', e => { if (this.anlass === 'start') e.preventDefault(); });
    this.dialog.addEventListener('click', e => { if (e.target === this.dialog && this.anlass === 'pause') this.dialog.close(); });
    document.body.append(this.dialog);
  }

  get offen(): boolean { return this.dialog.open; }
  get amStart(): boolean { return this.anlass === 'start'; }

  oeffne(anlass: Anlass): void {
    this.anlass = anlass;
    this.frage = '';
    this.seite = 'haupt';
    this.hinweis.textContent = '';
    this.male();
    if (!this.dialog.open) this.dialog.showModal();
  }

  /** Zweite Seite: Land wählen, auf Wunsch umgestalten, los */
  private maleLand(): void {
    this.dialog.classList.add('breit');
    this.dialog.replaceChildren(el('form', { class: 'inhalt landwahl', onsubmit: (ev: SubmitEvent) => { ev.preventDefault(); this.neu(); } },
      el('header', {}, el('button', { type: 'button', class: 'taste', onclick: () => { this.seite = 'haupt'; this.hinweis.textContent = ''; this.male(); } }, '‹ Zurück'), el('h1', {}, 'Welches Land führst du?')),
      this.editor.kasten,
      el('footer', {}, el('label', { for: 'startwert' }, 'Startwert der Karte'), this.startwert, el('button', { type: 'button', class: 'taste', onclick: () => { this.startwert.value = String(zufaelligerStartwert()); } }, 'Würfeln'), this.hinweis, this.los)));
    this.pruefe();
  }

  private pruefe(): void {
    if (this.seite !== 'land') return;
    const problem = this.editor.problem;
    this.los.disabled = !!problem;
    this.hinweis.textContent = problem ?? (this.anlass === 'pause' ? 'Die laufende Partie endet damit.' : '');
  }

  private male(): void {
    if (this.seite === 'land') { this.maleLand(); return; }
    this.dialog.classList.remove('breit');
    const start = this.anlass === 'start', neuester = neuesterPlatz(), e = neuester && eintrag(neuester);
    this.dialog.replaceChildren(
      el('div', { class: 'inhalt' },
        el('h1', {}, 'Eiserne Jahre'),
        el('p', { class: 'unterzeile' }, start ? '1950. Acht Länder, ein Weltmarkt, deine Regierung.' : 'Das Spiel ist angehalten.'),
        el('div', { class: 'spalten' },
          el('section', {},
            start && e ? el('button', { class: 'taste gross haupt', onclick: () => this.lade(neuester!) }, 'Weiterspielen', el('small', {}, `${e.staat ? `${e.staat}, ` : ''}${e.spieldatum}`)) : null,
            !start && el('button', { class: 'taste gross haupt', onclick: () => this.dialog.close() }, 'Zurück ins Spiel'),
            el('div', { class: 'neue-partie' },
              el('button', { class: `taste gross ${start && !e ? 'haupt' : ''}`, onclick: () => { this.seite = 'land'; this.hinweis.textContent = ''; this.male(); } }, 'Neue Partie', el('small', {}, 'Land aussuchen oder selbst gestalten')),
              start ? null : el('p', { class: 'klein' }, `Startwert dieser Karte: ${this.leitstand.lage.startwert}`)),
          ),
          el('section', {},
            el('h2', {}, 'Spielstände'),
            el('ul', { class: 'plaetze' }, ...PLAETZE.map(p => this.platz(p))),
            this.hinweis),
          el('section', { class: 'steuerung' },
            el('h2', {}, 'Steuerung'),
            el('dl', {}, ...STEUERUNG.map(([taste, was]) => el('div', {}, el('dt', {}, taste), el('dd', {}, was))))),
        )),
    );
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

  private neu(): void {
    const wert = Number(this.startwert.value.trim());
    if (!Number.isInteger(wert) || wert < 1) {
      this.hinweis.textContent = 'Der Startwert muss eine ganze Zahl ab 1 sein.';
      return;
    }
    if (this.editor.problem) return;
    this.leitstand.neu(wert, structuredClone(this.editor.profil));
    this.dialog.close();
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
    this.dialog.close();
  }
}
