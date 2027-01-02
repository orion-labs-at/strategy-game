import { GRAFIKWAHL, type Grafikwahl } from '../ansicht/grafikstufen';
import { FELDZUGSMENUE as KRIEG, FELDZUGSTASTEN } from '../feldzugsicht';
import type { Lautstaerke } from '../klang/stufen';
import { menuetexte, neueSchlacht } from '../schlachtsicht';
import { echte, el, setze } from './dom';
import type { Einstellungen } from './einstellungen';
import { fuelle, MITREDENLISTE, REGLERTEXT } from '../schnittstelle';
import { MENUE as GEFECHTSMENUE, STEUERUNG as GEFECHTSTASTEN, WAHL } from './gefecht/texte';
import { EIGENE, eintrag, freierEigener, hebeAuf, imFeldzug, neuesterPlatz, PLAETZE, PLATZNAME, platzzustand, selbsttaetig, speichere, type Eintrag, type Platz } from './speicher';
import { zufaelligerStartwert, type Leitstand } from './leitstand';
import { Staatseditor } from './staatseditor';

/** `gefecht` ist das Menü mitten in der Stadtschlacht. */
type Anlass = 'start' | 'pause' | 'gefecht';
type Seite = 'haupt' | 'gefecht' | 'feldzug' | 'europa' | 'staende' | 'einstellungen' | 'steuerung' | 'beenden';

/** Tasten, die nur in einem der beiden Umfänge gelten, sind mit ihm gekennzeichnet. */
const STEUERUNG: [string, string, ('land' | 'europa')?][] = [
  ['Karte ziehen, WASD, Pfeile', 'Karte verschieben'],
  ['Mausrad, + und −', 'Zoomen'],
  ['Rechte Maustaste ziehen, Q und E', 'Karte drehen'],
  ['H', 'Zur Hauptstadt'],
  ['R', 'Nächste Ruine zeigen', 'land'],
  ['P', 'Büro'],
  ['T', 'Handel'],
  ['V', 'Stimmungskarte', 'land'],
  ['M', 'Lagekarte'],
  ['K', 'Kabinettstisch', 'land'],
  ['K', 'Weltkarte und Regionen', 'europa'],
  ['L', 'Ton aus und an'],
  ['Leertaste', 'Pause'],
  ['1, 2, 3', 'Geschwindigkeit'],
  ['Umschalttaste beim Bauen', 'Mehrere hintereinander'],
  ['Rechtsklick, Esc', 'Abbrechen, dann Menü'],
];

const GRAFIK: Record<Grafikwahl, string> = { auto: 'Automatisch', einfach: 'Einfach', mittel: 'Mittel', schoen: 'Schön' };

/** Woran man einen Stand erkennt. Der Feldzug aus dem Menü heißt überall gleich. */
const standname = (e: Eintrag): string => `${imFeldzug(e.startwert) ? `${KRIEG.titel}, ` : e.staat ? `${e.staat}, ` : ''}${e.spieldatum}`;

/** Startbildschirm und Pausenmenü mit Spielständen, Einstellungen und dem Abschied für heute */
export class Menue {
  private readonly dialog = el('dialog', { class: 'menue', 'aria-label': 'Menü' });
  private anlass: Anlass = 'start';
  private seite: Seite = 'haupt';
  private readonly hinweis = el('p', { class: 'hinweis', role: 'status' });
  private readonly startwert = el('input', { type: 'text', inputmode: 'numeric', maxlength: 9, id: 'startwert', autocomplete: 'off', value: zufaelligerStartwert() });
  private readonly grafiktext = el('span');
  /** Knopf, der auf Bestätigung wartet */
  private frage = '';
  /** Vom Wahlabend gleich zu den Spielständen: „Zurück“ führt dorthin zurück und nicht ins Startbild. */
  private vomEnde = false;
  private readonly los = el('button', { type: 'submit', class: 'taste gross haupt' }, 'Regierung übernehmen');
  private readonly schlacht = menuetexte(neueSchlacht({ startwert: 1 }));
  private readonly editor = new Staatseditor(() => this.pruefe());

  constructor(private readonly leitstand: Leitstand) {
    // Der Startbildschirm lässt sich nicht wegdrücken, das Pausenmenü schon. Von einer Unterseite führt Esc erst zurück.
    this.dialog.addEventListener('cancel', e => { if (this.seite !== 'haupt') { e.preventDefault(); this.geh('haupt'); } else if (this.anlass === 'start') e.preventDefault(); });
    // Der Browser gibt den Fokus an den Menüknopf zurück. Dort würde die Leertaste das Menü wieder öffnen, statt weiterzuspielen.
    this.dialog.addEventListener('close', () => { if (this.anlass === 'start') this.dialog.showModal(); else if (!this.leitstand.staat.offen) (document.activeElement as HTMLElement | null)?.blur(); });
    this.dialog.addEventListener('click', e => { if (e.target === this.dialog && this.anlass !== 'start') this.schliesse(); });
    document.body.append(this.dialog);
  }

  get offen(): boolean { return this.dialog.open; }
  get amStart(): boolean { return this.anlass === 'start'; }

  /** `hinweis` steht gleich auf der ersten Seite, etwa warum es nicht weiterging. */
  oeffne(anlass: Anlass, hinweis = '', seite: Seite = 'haupt'): void {
    this.anlass = anlass;
    document.body.classList.toggle('am-start', anlass === 'start');
    this.vomEnde = seite !== 'haupt';
    this.geh(seite);
    this.hinweis.textContent = hinweis;
    if (!this.dialog.open) this.dialog.showModal();
  }

  /** Solange die Einstellungen offen sind, kann „Automatisch“ die Stufe wechseln. */
  aktualisiere(): void {
    const { einstellungen, gefecht } = this.leitstand;
    setze(this.grafiktext, `Ruckelt das Spiel, hilft eine einfachere Stufe.${einstellungen.grafik === 'auto' ? ` Gerade gilt: ${GRAFIK[gefecht.stufe]}.` : ''}`);
  }

  /** Taste L wirkt auch hier. Dann stimmen die Zeilen zum Ton nicht mehr. */
  erneuere(): void { if (this.offen && this.seite === 'einstellungen') this.maleNeu((document.activeElement as HTMLElement | null)?.dataset.merk); }
  /** Malt die Seite neu und lässt den Fokus auf dem Knopf, auf dem er war */
  private maleNeu(merk?: string): void { this.male(); if (merk) this.dialog.querySelector<HTMLElement>(`[data-merk="${merk}"]`)?.focus(); }

  private schliesse(): void {
    this.vomEnde = false;
    this.anlass = 'pause';
    document.body.classList.remove('am-start');
    this.dialog.close();
  }

  private geh(seite: Seite): void {
    // Ist die Partie zu Ende, zeigt sich der Wahlabend von selbst wieder.
    if (this.vomEnde && seite === 'haupt') { this.schliesse(); return; }
    this.seite = seite;
    this.frage = '';
    this.hinweis.textContent = '';
    this.male();
  }

  private male(): void {
    const start = this.anlass === 'start';
    this.dialog.className = `menue ${start && this.seite !== 'europa' ? 'start' : ''} s-${this.seite}`;
    if (this.seite === 'europa') { this.maleEuropa(); return; }
    this.dialog.replaceChildren(el('div', { class: 'inhalt' }, ...echte({ haupt: () => start ? this.startseite() : this.anlass === 'gefecht' ? this.gefechtsseite() : this.pausenseite(), gefecht: () => this.seitenwahl(), feldzug: () => this.feldzugsseite(), staende: () => this.standseite(), einstellungen: () => this.einstellungen(), steuerung: () => this.steuerung(), beenden: () => this.abschied() }[this.seite]())));
    (this.dialog.querySelector<HTMLElement>('.haupt') ?? this.dialog.querySelector<HTMLElement>('.auftrag'))?.focus({ preventScroll: true });
  }

  private kopf = (titel: string): HTMLElement => el('header', { class: 'mit-zurueck' }, el('button', { class: 'taste', onclick: () => this.geh('haupt') }, '‹ Zurück'), el('h1', {}, titel));

  /* ---------- Hauptseiten ---------- */

  private startseite(): (Node | null)[] {
    const neuester = neuesterPlatz(), e = neuester && eintrag(neuester), krieg = platzzustand('feldzug') === 'gut' ? eintrag('feldzug') : null, sicher = this.frage === 'neu';
    return [
      el('header', {}, el('p', { class: 'aktenzeichen' }, 'Akte 1950'), el('h1', {}, 'Eiserne Jahre')),
      e ? el('button', { class: 'taste gross haupt', onclick: () => this.lade(neuester!) }, 'Weiterspielen', el('small', {}, standname(e))) : null,
      el('button', { class: `taste gross auftrag${e ? '' : ' haupt'}${sicher ? ' gefahr' : ''}`, onclick: () => this.beginne() }, sicher ? 'Trotzdem neu anfangen?' : 'Westdeutschland 1950', el('small', {}, sicher ? 'Alle drei Plätze sind belegt. Die neue Partie überschreibt mit der Zeit deinen automatischen Stand.' : 'Die Städte liegen in Trümmern, viele Menschen haben keine Wohnung. In zweieinhalb Jahren wird gewählt.')),
      this.regler(),
      el('div', { class: 'paar' },
        el('button', { class: 'taste gross auftrag klein', onclick: () => krieg ? this.geh('feldzug') : void this.beginneFeldzug() }, KRIEG.titel, el('small', {}, krieg ? fuelle(KRIEG.steht, { n: krieg.spieldatum }) : KRIEG.satz)),
        el('button', { class: 'taste gross auftrag klein', onclick: () => this.geh('gefecht') }, this.schlacht.titel, el('small', {}, this.schlacht.satz))),
      this.hinweis,
      el('footer', {}, PLAETZE.some(p => platzzustand(p) !== 'leer') && el('button', { class: 'verweis', onclick: () => this.geh('staende') }, 'Spielstände'), el('button', { class: 'verweis', onclick: () => this.geh('einstellungen') }, 'Einstellungen'), el('button', { class: 'verweis', onclick: () => this.geh('steuerung') }, 'Steuerung'), el('button', { class: 'verweis', onclick: () => this.geh('europa') }, 'Testlauf Europa mit acht Staaten')),
    ];
  }

  private standseite(): Node[] {
    return [this.kopf('Spielstände'), el('ul', { class: 'plaetze' }, ...PLAETZE.filter(p => platzzustand(p) !== 'leer').map(p => this.platz(p))), this.hinweis, ...this.vomEnde ? [el('button', { class: 'verweis', onclick: () => { this.vomEnde = false; this.geh('haupt'); } }, 'Zum Startbild')] : []];
  }

  /** Vor dem Gefecht um Wien: angreifen oder verteidigen */
  private seitenwahl(): Node[] {
    return [this.kopf(WAHL.titel), ...this.schlacht.seiten.map(({ name, satz }, wir) => el('button', { class: 'taste gross auftrag', onclick: () => { this.schliesse(); void this.leitstand.gefecht.beginne(wir ? 1 : 0); } }, name, el('small', {}, satz)))];
  }

  /** Es gibt schon einen Feldzug. Ein neuer überschreibt ihn, und das steht vor dem Klick da. */
  private feldzugsseite(): Node[] {
    const stand = eintrag('feldzug')!;
    return [this.kopf(KRIEG.titel),
      el('button', { class: 'taste gross auftrag haupt', onclick: () => this.lade('feldzug') }, KRIEG.weiter, el('small', {}, stand.spieldatum)),
      el('button', { class: 'taste gross auftrag', onclick: () => void this.beginneFeldzug() }, KRIEG.neu, el('small', {}, `${KRIEG.satz} ${fuelle(KRIEG.verloren, { n: stand.spieldatum })}`)),
      el('p', { class: 'klein' }, KRIEG.danach), this.hinweis];
  }

  private gefechtsseite(): (Node | null)[] {
    const { gefecht } = this.leitstand, { kaempft, einsatz } = gefecht, T = GEFECHTSMENUE, w = einsatz?.worte;
    const knopf = (name: string, tu: () => void, klasse = '', folge = '', merk = ''): HTMLElement => el('button', { class: `taste gross${klasse}`, ...merk && { 'data-merk': merk }, onclick: tu }, name, folge ? el('small', {}, folge) : null);
    /** Mitten im Kampf fragt jeder Knopf nach, der ihn beendet. `folge` steht schon vor dem ersten Klick da, `dann` erst beim Nachfragen */
    const frage = (was: string, name: string, wirklich: string, tu: () => void, folge = '', dann = folge): HTMLElement => { const sicher = this.frage === was; return knopf(sicher ? wirklich : name, () => { if (kaempft && !sicher) { this.frage = was; this.maleNeu(was); } else { this.schliesse(); tu(); } }, sicher ? ' gefahr' : '', sicher ? dann : folge, was); };
    return [
      el('header', {}, el('h1', {}, T.titel), el('p', { class: 'unterzeile' }, gefecht.titel)),
      el('section', { class: 'knoepfe' },
        knopf(T.weiter, () => this.schliesse(), ' haupt'),
        /* Im Feldzug gibt es kein zweites Mal. Dafür nimmt einem der General das Gefecht ab. */
        !w ? frage('vorn', T.vorn, T.sicher.vorn, () => gefecht.nochmal()) : kaempft && frage('general', w.general, w.generalSicher, () => gefecht.ueberlasse(), w.generalFolge),
        knopf('Einstellungen', () => this.geh('einstellungen')), knopf('Steuerung', () => this.geh('steuerung')),
        w ? kaempft ? frage('abbrechen', w.abbrechen, w.abbrechenSicher, () => gefecht.gibAuf(), w.abbrechenFolge) : knopf(w.zurueck, () => { this.schliesse(); gefecht.verlasse(); }, '', w.zurueckFolge)
          : kaempft ? frage('aufgeben', T.aufgeben, T.sicher.aufgeben, () => gefecht.gibAuf(), '', T.folge) : knopf(T.menue, () => gefecht.verlasse())),
    ];
  }

  private pausenseite(): (Node | null)[] {
    const { lage, imLand } = this.leitstand, sicher = this.frage === 'neu', feldzug = imFeldzug(lage.startwert);
    return [
      el('header', {}, el('h1', {}, 'Pause'), el('p', { class: 'unterzeile' }, `${feldzug ? KRIEG.titel : lage.staat.name}, ${lage.zeit.datum}`)),
      el('div', { class: 'spalten' },
        el('section', { class: 'knoepfe' },
          el('button', { class: 'taste gross haupt', onclick: () => this.schliesse() }, 'Zurück ins Spiel'),
          el('button', { class: 'taste gross', onclick: () => this.geh('einstellungen') }, 'Einstellungen'),
          el('button', { class: 'taste gross', onclick: () => this.geh('steuerung') }, 'Steuerung'),
          el('button', { class: `taste gross${sicher ? ' gefahr' : ''}`, onclick: () => { if (!imLand) this.geh('europa'); else if (sicher) this.beginne(); else { this.frage = 'neu'; this.male(); } } }, sicher ? 'Wirklich neu anfangen?' : 'Neue Partie', sicher ? el('small', {}, this.verbleib()) : null),
          el('button', { class: 'taste gross', onclick: () => { this.geh('beenden'); } }, 'Spiel beenden', el('small', {}, 'Speichert und zeigt, was noch offen ist'))),
        el('section', {}, el('h2', {}, 'Spielstände'), el('ul', { class: 'plaetze' }, ...PLAETZE.filter(p => p === selbsttaetig('auto', lage.startwert) || (EIGENE as readonly Platz[]).includes(p) || platzzustand(p) !== 'leer').map(p => this.platz(p))), this.hinweis, feldzug ? null : el('p', { class: 'klein' }, `Startwert dieser Karte: ${lage.startwert}`))),
    ];
  }

  private platz(p: Platz): HTMLElement {
    const zustand = platzzustand(p), e = eintrag(p), selbst = !(EIGENE as readonly Platz[]).includes(p), name = PLATZNAME[p], fragt = this.frage === `lade-${p}`;
    const wann = e && new Date(e.gespeichert).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    return el('li', {},
      el('div', {}, el('strong', {}, name), el('span', {}, e ? p === 'feldzug' ? e.spieldatum : standname(e) : zustand === 'kaputt' ? 'nicht lesbar' : 'leer'),
        zustand === 'kaputt' ? el('small', { class: 'nein' }, 'Dieser Spielstand ist beschädigt.') : zustand === 'alt' ? el('small', { class: 'nein' }, 'Aus einer älteren Fassung des Spiels. Er lässt sich leider nicht mehr öffnen.') : fragt ? el('small', { class: 'nein' }, 'Die laufende Partie geht dabei verloren.') : e ? el('small', {}, `gespeichert ${wann}`) : null),
      el('div', { class: 'reihe' },
        this.anlass === 'pause' && !selbst && el('button', { class: 'taste', 'aria-label': `${name}: speichern`, onclick: () => this.speichere(p) }, this.frage === p ? 'Überschreiben?' : 'Speichern'),
        zustand === 'gut' && el('button', { class: `taste${fragt ? ' gefahr' : ''}`, 'data-merk': `lade-${p}`, 'aria-label': `${name}: ${fragt ? 'wirklich laden' : 'laden'}`, onclick: () => this.lade(p) }, fragt ? 'Wirklich laden?' : 'Laden')));
  }

  /** Wie viel zu dir kommt. Vor dem Start gilt es für die neue Partie, in der Pause sofort für die laufende. */
  private regler(): HTMLElement {
    const { leitstand } = this, gilt = this.anlass === 'pause' ? leitstand.mitreden : leitstand.einstellungen.mitreden;
    return el('section', { class: 'mitreden' }, el('h2', { id: 'e-mitreden' }, REGLERTEXT.titel),
      el('div', { class: 'stufen', role: 'group', 'aria-labelledby': 'e-mitreden' }, ...MITREDENLISTE.map(w => el('button', { type: 'button', class: 'stufe', 'data-merk': `mitreden-${w}`, 'aria-pressed': String(gilt === w), onclick: () => { leitstand.stelleMitreden(w, this.anlass === 'pause'); this.maleNeu(`mitreden-${w}`); } }, REGLERTEXT[w].name))),
      el('p', { class: 'klein', role: 'status' }, REGLERTEXT[gilt].text));
  }

  /* ---------- Unterseiten ---------- */

  private einstellungen(): (Node | null)[] {
    const { leitstand } = this, e = leitstand.einstellungen;
    const wahl = <K extends keyof Einstellungen>(name: string, text: string | Node, k: K, werte: [Einstellungen[K], string][]) => el('div', { class: 'schalter' },
      el('div', {}, el('strong', { id: `e-${k}` }, name), el('p', { class: 'klein' }, text)),
      el('div', { class: 'reihe', role: 'group', 'aria-labelledby': `e-${k}` }, ...werte.map(([w, n]) => el('button', { class: 'taste', 'data-merk': `${k}-${w}`, 'aria-pressed': String(e[k] === w), onclick: () => { leitstand.stelleEin({ [k]: w, ...(k === 'musik' || k === 'geraeusche') && w ? { stumm: false } : {} }); this.maleNeu(`${k}-${w}`); } }, n))));
    this.aktualisiere();
    const anAus: [boolean, string][] = [[true, 'An'], [false, 'Aus']], LAUT: [Lautstaerke, string][] = [[0, 'Aus'], [1, 'Leise'], [2, 'Mittel'], [3, 'Laut']], tontext = (sonst: string) => e.stumm ? 'Der Ton ist mit L ausgeschaltet.' : sonst;
    const ruhe = wahl('Ruhiges Gefecht', 'Blitze leuchten schwächer, und die Kamera fährt nicht von selbst.', 'ruhig', anAus), imGefecht = this.anlass === 'gefecht';
    return [
      this.kopf('Einstellungen'),
      ...this.anlass === 'start' || this.anlass === 'pause' && leitstand.imLand ? [this.regler(), wahl(REGLERTEXT.halt.titel, (this.anlass === 'pause' ? leitstand.mitreden : e.mitreden) === 'viel' ? REGLERTEXT.halt.nie : REGLERTEXT.halt.text, 'anhalten', anAus)] : [],
      imGefecht ? null : wahl('Tag und Nacht', 'Aus heißt: Es bleibt immer hell.', 'tagnacht', anAus),
      wahl('Schriftgröße', 'Gilt für alle Texte und Zahlen.', 'schrift', [[1, 'Normal'], [2, 'Größer'], [3, 'Groß']]),
      wahl('Grafik', this.grafiktext, 'grafik', GRAFIKWAHL.map(w => [w, GRAFIK[w]])),
      wahl('Musik', tontext(imGefecht ? 'Sie folgt dem Gefecht.' : 'Sie folgt der Lage im Land.'), 'musik', LAUT),
      imGefecht ? null : wahl('Musik spielt', 'Dazwischen hörst du nur das Land.', 'spielweise', [['selten', 'Selten'], ['normal', 'Normal'], ['durchgehend', 'Durchgehend']]),
      wahl('Geräusche', tontext('Jedes hat auch ein Zeichen auf dem Bildschirm.'), 'geraeusche', LAUT),
      ruhe,
      imGefecht ? null : wahl('Staatssekretärin', 'Sie führt dich ein und rät dir danach.', 'berater', anAus),
      imGefecht ? null : wahl('Satire', 'Nur Späße am Rand, die Partie bleibt gleich.', 'satire', anAus),
      this.anlass === 'pause' && leitstand.imLand ? el('button', { class: 'verweis', onclick: () => { leitstand.stelleEin({ berater: true }); leitstand.berater.vonVorn(); this.male(); this.hinweis.textContent = 'Die Einführung beginnt noch einmal von vorn.'; } }, 'Einführung noch einmal zeigen') : null,
      this.hinweis,
      el('p', { class: 'klein' }, 'Die Einstellungen merkt sich dieser Browser.'),
    ];
  }

  private steuerung(): (Node | null)[] {
    const { umfang } = this.leitstand.lage, tasten = this.anlass === 'gefecht' ? GEFECHTSTASTEN : [...this.leitstand.krieg.an && this.anlass === 'pause' ? FELDZUGSTASTEN : [], ...STEUERUNG.filter(([, , nur]) => !nur || nur === umfang)];
    return [this.kopf('Steuerung'), el('dl', { class: 'tasten' }, ...tasten.map(([taste, was]) => el('div', {}, el('dt', {}, taste), el('dd', {}, was))))];
  }

  /** Speichert und nennt, was beim nächsten Mal wartet. Ein Fenster schließen kann nur der Spieler selbst. */
  private abschied(): (Node | null)[] {
    const { leitstand } = this, fehler = leitstand.sichere(), krieg = leitstand.spiel.krieg.faden(), faeden = [...krieg ? [krieg] : [], ...leitstand.spiel.faeden()];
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

  /** Was beim Neuanfang mit der laufenden Partie geschieht */
  private verbleib(): string {
    if (imFeldzug(this.leitstand.lage.startwert)) return `Die laufende Partie bleibt auf dem Platz „${PLATZNAME.feldzug}“.`;
    const p = this.leitstand.lage.zeit.monat ? EIGENE.find(x => platzzustand(x) === 'leer') : null;
    return p ? `Die laufende Partie kommt auf ${PLATZNAME[p]}.` : 'Die laufende Partie endet damit.';
  }

  private beginne(): void {
    if (this.anlass === 'pause' && this.leitstand.lage.zeit.monat) this.leitstand.sichere();
    if (this.anlass === 'start' && this.frage !== 'neu' && freierEigener() === 'voll') { this.frage = 'neu'; this.male(); return; }
    hebeAuf();
    this.leitstand.neu(zufaelligerStartwert(), 'land');
    this.schliesse();
    this.leitstand.staat.zeigeAuftritt();
  }

  /** Der eigene Stand bleibt unberührt: Der Feldzug hat seinen eigenen Platz. */
  private async beginneFeldzug(): Promise<void> {
    if (this.frage === 'feldzug') return;
    this.frage = 'feldzug';
    const stand = await import('./feldzug/feldzugstand.json?raw').then(m => m.default, () => '');
    this.frage = '';
    if (!stand || !this.leitstand.feldzug(stand)) { this.hinweis.textContent = KRIEG.fehlt; return; }
    this.schliesse();
  }

  private neuEuropa(): void {
    const wert = Number(this.startwert.value.trim());
    if (!Number.isInteger(wert) || wert < 1) { this.hinweis.textContent = 'Der Startwert muss eine ganze Zahl ab 1 sein.'; return; }
    if (this.editor.problem) return;
    hebeAuf();
    this.leitstand.neu(wert, 'europa', structuredClone(this.editor.profil));
    this.schliesse();
  }

  private speichere(p: Platz): void {
    if (eintrag(p) && this.frage !== p) { this.frage = p; this.male(); return; }
    this.frage = '';
    const fehler = speichere(p, this.leitstand.spiel);
    this.male();
    this.hinweis.textContent = fehler ?? `Auf ${PLATZNAME[p]} gespeichert.`;
  }

  /** Aus einer laufenden Partie heraus fragt es nach, denn seit dem letzten Speichern kann viel geschehen sein. */
  private lade(p: Platz): void {
    if (this.anlass === 'pause' && this.leitstand.lage.zeit.monat && this.frage !== `lade-${p}`) { this.frage = `lade-${p}`; this.hinweis.textContent = ''; this.maleNeu(`lade-${p}`); return; }
    const fehler = this.leitstand.ladePlatz(p);
    if (fehler) { this.hinweis.textContent = fehler; return; }
    this.schliesse();
  }
}
