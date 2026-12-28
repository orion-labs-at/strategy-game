import { el } from './dom';
import { eintrag, neuesterPlatz, PLAETZE, speichere, type Platz } from './speicher';
import { zufaelligerStartwert, type Leitstand } from './leitstand';

type Anlass = 'start' | 'pause';

const STEUERUNG: [string, string][] = [
  ['Karte ziehen, WASD oder Pfeile', 'Karte verschieben'],
  ['Mausrad, + und −', 'Zoomen'],
  ['Q und E', 'Karte drehen'],
  ['M', 'Lagekarte'],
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
  private hinweis = el('p', { class: 'hinweis', role: 'status' });
  private startwert = el('input', { type: 'text', inputmode: 'numeric', maxlength: 9, id: 'startwert', autocomplete: 'off', value: zufaelligerStartwert() });
  /** Knopf, der auf Bestätigung wartet */
  private frage = '';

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
    this.hinweis.textContent = '';
    this.male();
    if (!this.dialog.open) this.dialog.showModal();
  }

  private male(): void {
    const start = this.anlass === 'start', neuester = neuesterPlatz(), e = neuester && eintrag(neuester);
    this.dialog.replaceChildren(
      el('div', { class: 'inhalt' },
        el('h1', {}, 'Eiserne Jahre'),
        el('p', { class: 'unterzeile' }, start ? 'Januar 1950. Baue Falkenmark auf.' : 'Das Spiel ist angehalten.'),
        el('div', { class: 'spalten' },
          el('section', {},
            start && e ? el('button', { class: 'taste gross haupt', onclick: () => this.lade(neuester!) }, 'Weiterspielen', el('small', {}, `${e.spieldatum}, ${e.einwohner} Einwohner`)) : null,
            !start && el('button', { class: 'taste gross haupt', onclick: () => this.dialog.close() }, 'Zurück ins Spiel'),
            el('form', { class: 'neue-partie', onsubmit: (ev: SubmitEvent) => { ev.preventDefault(); this.neu(); } },
              el('label', { for: 'startwert' }, 'Startwert der Karte'),
              el('div', { class: 'reihe' }, this.startwert, el('button', { type: 'button', class: 'taste', onclick: () => { this.startwert.value = String(zufaelligerStartwert()); } }, 'Würfeln')),
              el('button', { type: 'submit', class: `taste gross ${start && !e ? 'haupt' : ''}` }, this.frage === 'neu' ? 'Laufende Partie aufgeben?' : 'Neue Partie'),
              el('p', { class: 'klein' }, start ? 'Gleicher Startwert, gleiche Karte.' : `Gleicher Startwert, gleiche Karte. Diese hier: ${this.leitstand.lage.startwert}`)),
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
      el('div', {}, el('strong', {}, name), el('span', {}, e ? `${e.spieldatum}, ${e.einwohner} Einwohner` : 'leer'), e ? el('small', {}, `gespeichert ${wann}`) : null),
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
    if (this.anlass === 'pause' && this.frage !== 'neu') { this.frage = 'neu'; this.male(); return; }
    this.leitstand.neu(wert);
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
