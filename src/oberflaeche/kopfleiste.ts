import { ganzeProzent, TEMPI, WAREN, WARENLISTE, WERKTEXTE, type Ampelwert, type Kernwert, type Ware } from '../schnittstelle';
import { alle, el, flaggenbild, setze, warenbild } from './dom';
import type { Leitstand } from './leitstand';
import { lampe, zeichen, type Zeichen } from './zeichen';

const zahl = (n: number): string => Math.floor(n + 1e-6).toLocaleString('de-DE');
const eins = (n: number): string => (Math.round(n * 10) / 10).toString().replace('.', ',');
const vorzeichen = (n: number): string => { const r = Math.round(n); return r > 0 ? `+${r}` : r < 0 ? `−${-r}` : '±0'; };
const KERN: [Kernwert, string][] = [['geld', 'Geld'], ['stimmung', 'Stimmung'], ['versorgung', 'Versorgung'], ['arbeit', 'Arbeit'], ['strom', 'Strom']];
/** Reicht eine Ware höchstens noch so viele Monate, färbt sich ihre Zahl. Dieselben Grenzen wie in der Ampel, rot werden aber nur Nahrung und Kohle. */
const KNAPP = { achtung: 4, schlecht: 1 }, LEBENSWICHTIG = new Set<Ware>(['nahrung', 'kohle']);
/** Ab so vielen Monaten sagt niemand mehr eine Zahl. */
const LANGE = 24;
const reichweite = (n: number): string => n >= LANGE ? 'Reicht lange.' : n < 1 ? 'Geht noch in diesem Monat aus.' : `Reicht noch ${n === 1 ? 'einen Monat' : `${n} Monate`}.`;
const ZUSTAND = { gut: 'in Ordnung', achtung: 'Achtung', schlecht: 'schlecht' };

/** Oben: Datum, die Ampel mit fünf Kernwerten, Büro, Tempo und Menü. Darunter die Vorräte und die Karten. */
export class Kopfleiste {
  private readonly datum = el('span', { class: 'datum' });
  private readonly name = el('strong');
  private readonly fahne = el('div', { class: 'fahne' });
  private readonly kern = new Map<Kernwert, { knopf: HTMLButtonElement; lampe: HTMLElement; wert: HTMLElement; klein: HTMLElement }>();
  private readonly waren = new Map<Ware, { knopf: HTMLButtonElement; wert: HTMLElement; trend: HTMLElement }>();
  private readonly tempo: HTMLButtonElement[];
  private readonly pause: HTMLButtonElement;
  private readonly buero: HTMLButtonElement;
  private readonly wahl = el('small');
  private readonly offen = el('i', { class: 'zaehler', hidden: true });
  /** Im Geschichtsbuch ist noch eine Seite leer. */
  private readonly seite = el('i', { class: 'zaehler seite', hidden: true, title: WERKTEXTE.leer }, zeichen('werk', 15));
  private readonly handel: HTMLButtonElement;
  private readonly stimmung: HTMLButtonElement;
  private readonly karte: HTMLButtonElement;
  private readonly welt: HTMLButtonElement;
  private fuer = '';
  private ampel: Ampelwert[] = [];
  private readonly neueAmpel = alle(400);

  constructor(private readonly leitstand: Leitstand) {
    const knopf = (name: string, bild: Zeichen, titel: string, f: () => void) => el('button', { class: 'taste mit-bild', title: titel, onclick: f }, zeichen(bild, 18), el('span', {}, name));
    this.pause = el('button', { class: 'taste', title: 'Pause (Leertaste)', 'aria-label': 'Pause', onclick: () => leitstand.schaltePause() }, el('i', { class: 'z-pause' }));
    this.tempo = TEMPI.map((t, i) => el('button', { class: 'taste', title: `Geschwindigkeit ${t}-fach (Taste ${i + 1})`, 'aria-label': `Geschwindigkeit ${t}-fach`, onclick: () => leitstand.setzeTempo(i) }, `${t}×`));
    this.buero = el('button', { class: 'taste bueroknopf', onclick: () => leitstand.schalteStaat(undefined, this.offen.hidden && this.seite.hidden ? undefined : 'schreibtisch') }, zeichen('buero', 24), el('span', {}, 'Büro'), this.wahl, this.offen, this.seite);
    this.handel = knopf('Handel', 'handel', 'Kaufen und verkaufen (T)', () => leitstand.schalteHandel());
    this.stimmung = knopf('Stimmung', 'ebene', 'Färbt die Bezirke nach ihrer Stimmung (V)', () => leitstand.schalteStimmung());
    this.karte = knopf('Karte', 'karte', 'Lagekarte (M)', () => leitstand.schalteKarte());
    this.welt = knopf('Welt', 'welt', 'Weltkarte, Rangliste und Ziele (K)', () => leitstand.schalteWelt());
    const kopf = el('header', { class: 'kopf' },
      el('div', { class: 'zeile' },
        el('div', { class: 'staat' }, this.fahne, el('div', {}, this.name, this.datum)),
        el('div', { class: 'ampel', role: 'group', 'aria-label': 'So steht es um dein Land' }, ...KERN.map(([k, n]) => this.kernwert(k, n))),
        this.buero,
        el('div', { class: 'tempo', role: 'group', 'aria-label': 'Geschwindigkeit' }, this.pause, ...this.tempo),
        el('button', { class: 'taste mit-bild', title: 'Menü (Esc)', onclick: () => leitstand.menue.oeffne('pause') }, zeichen('menue', 18), el('span', {}, 'Menü'))),
      el('div', { class: 'zeile zweite' },
        el('div', { class: 'waren', role: 'group', 'aria-label': 'Vorräte' }, ...WARENLISTE.map(w => this.ware(w))),
        el('div', { class: 'ebenen', role: 'group', 'aria-label': 'Handel und Karten' }, this.handel, this.welt, this.stimmung, this.karte)));
    leitstand.wurzel.append(kopf);
    // Auf schmalen Bildschirmen bricht die Leiste um. Alles darunter richtet sich nach ihrer Höhe.
    new ResizeObserver(() => document.documentElement.style.setProperty('--kopf', `${kopf.offsetHeight}px`)).observe(kopf);
  }

  private kernwert(k: Kernwert, name: string): HTMLElement {
    const licht = el('span', { class: 'licht' }), wert = el('b'), klein = el('small');
    const knopf = el('button', { class: 'kernwert', 'data-kern': k, onclick: () => this.leitstand.warum.zeige(k, knopf) }, el('span', { class: 'bild' }, zeichen(k, 25)), el('span', { class: 'name' }, name, licht), wert, klein);
    this.kern.set(k, { knopf, lampe: licht, wert, klein });
    return knopf;
  }

  private ware(w: Ware): HTMLElement {
    const wert = el('b'), trend = el('small'), knopf = el('button', { class: 'ware', onclick: () => this.leitstand.schalteHandel(true, w) }, warenbild(w, 21), wert, trend);
    this.waren.set(w, { knopf, wert, trend });
    return knopf;
  }

  private werte(): Record<Kernwert, [string, string]> {
    const { zeit, staat: s } = this.leitstand.lage, ohne = s.bezirke.reduce((n, b) => n + Math.max(0, b.kraefte - b.stellen), 0), frei = s.bezirke.reduce((n, b) => n + Math.max(0, b.stellen - b.kraefte), 0);
    const vorrat = this.ampel.find(a => a.wert === 'versorgung'), versorgung = vorrat?.zustand ?? 'gut', eng = vorrat?.ware ?? 'nahrung', { erzeugt, bedarf, deckung, zustand } = s.strom;
    return {
      geld: [zahl(s.geld), zeit.monat ? `${vorzeichen(s.vormonat.geld)} im Monat` : 'in der Kasse'],
      stimmung: [`${ganzeProzent(s.zustimmung)} %`, s.trend >= 0.5 ? '▲ steigt' : s.trend <= -0.5 ? '▼ sinkt' : 'bleibt gleich'],
      versorgung: [s.hunger > 0.02 ? 'Hunger' : s.kaelte > 0.02 ? 'Kälte' : { gut: 'gesichert', achtung: 'wird knapp', schlecht: 'fast leer' }[versorgung], `${zahl(s.vorrat[eng])} ${WAREN[eng].name}`],
      arbeit: [`${zahl(s.arbeitskraefte - ohne)} / ${zahl(s.arbeitskraefte)}`, ohne ? `${ohne} ohne Arbeit` : frei ? `${frei} ${frei === 1 ? 'Stelle' : 'Stellen'} frei` : 'alle haben Arbeit'],
      strom: [`${eins(erzeugt)} / ${eins(bedarf)}`, { gut: 'genug da', achtung: deckung < 0.995 ? 'reicht nicht ganz' : 'reicht gerade', schlecht: 'zu wenig' }[zustand]],
    };
  }

  /** Die kleine Zahl ist dieselbe wie im Handel: was in diesem Monat dazukommt oder fehlt. Knapp ist, worauf ein Betrieb wartet und was bald leer ist. */
  private zeigeWaren(): void {
    const { staat: s, gebaeude } = this.leitstand.lage, wartet = new Map<Ware, Map<string, number>>();
    for (const g of gebaeude) if (g.lage.fehlt && !g.bau) { const m = wartet.get(g.lage.fehlt) ?? new Map<string, number>(); m.set(g.name, (m.get(g.name) ?? 0) + 1); wartet.set(g.lage.fehlt, m); }
    for (const [w, { knopf, wert, trend }] of this.waren) {
      const n = s.imMonat[w], reicht = s.reicht[w], fehlt = wartet.get(w), art = fehlt || reicht <= KNAPP.schlecht && LEBENSWICHTIG.has(w) ? 'schlecht' : reicht <= KNAPP.achtung ? 'achtung' : '';
      setze(wert, zahl(s.vorrat[w]));
      setze(trend, Math.round(n) ? vorzeichen(n) : '');
      if (knopf.dataset.art !== art) knopf.dataset.art = art;
      const titel = `${WAREN[w].name}: ${zahl(s.vorrat[w])} im Lager\nIn diesem Monat ${vorzeichen(n)}. ${reichweite(reicht)}${fehlt ? `\nFehlt hier: ${[...fehlt].map(([x, z]) => z > 1 ? `${x}, ${z} Mal` : x).join(', ')}` : ''}\nKlick öffnet den Handel.`;
      if (knopf.title !== titel) { knopf.title = titel; knopf.setAttribute('aria-label', titel); }
    }
  }

  aktualisiere(): void {
    const { leitstand } = this, { zeit, staat: s, startwert, umfang } = leitstand.lage, fuer = `${startwert}/${s.name}/${s.farbe}/${umfang}`, neu = fuer !== this.fuer, uhr = leitstand.krieg.uhr || leitstand.streit.uhr;
    setze(this.datum, uhr ? `${zeit.datum} · ${uhr}` : zeit.datum);
    this.datum.classList.toggle('mit-wort', !!uhr);
    if (neu) {
      this.fuer = fuer;
      this.name.textContent = s.name;
      this.fahne.replaceChildren(flaggenbild(leitstand.spiel.profil().flagge, 38));
      this.welt.hidden = leitstand.imLand;
      this.stimmung.hidden = !leitstand.imLand;
      this.buero.title = `Dein Büro: Entscheidungen, Haushalt, Volk, Gesetze${leitstand.imLand ? ', Presse und Schnapsideen' : ' und Presse'} (P)`;
    }
    if (this.neueAmpel(neu)) { this.ampel = leitstand.spiel.ampel(); this.seite.hidden = !leitstand.buch.wartet; }
    const werte = this.werte();
    for (const a of this.ampel) {
      const k = this.kern.get(a.wert)!, [wert, klein] = werte[a.wert], titel = `${a.name}, ${ZUSTAND[a.zustand]}: ${a.text}\nKlick zeigt, woran es liegt.`;
      setze(k.wert, wert);
      setze(k.klein, klein);
      if (k.knopf.dataset.zustand !== a.zustand) { k.knopf.dataset.zustand = a.zustand; k.lampe.replaceChildren(lampe(a.zustand)); }
      if (k.knopf.title !== titel) k.knopf.title = titel;
      k.knopf.setAttribute('aria-expanded', String(leitstand.warum.wert === a.wert));
    }
    this.zeigeWaren();
    const wahl = s.umsturzIn !== null ? s.umsturzIn < 1 ? 'Umsturz diesen Monat!' : `Umsturz in ${s.umsturzIn} ${s.umsturzIn === 1 ? 'Monat' : 'Monaten'}!` : s.unruhe === 'streik' ? 'Es wird gestreikt!' : s.unruhe === 'streikDroht' ? 'Streik droht' : s.frei ? 'Freies Spiel' : s.wahlIn === 0 ? 'Wahl diesen Monat' : s.wahlIn === 1 ? 'Wahl in 1 Monat' : `Wahl in ${s.wahlIn} Monaten`;
    setze(this.wahl, wahl);
    const n = leitstand.offeneFragen().filter(leitstand.akte.meldetSich).length;
    this.offen.hidden = !n;
    if (n) { setze(this.offen, String(n)); this.offen.title = n === 1 ? 'Eine Entscheidung wartet' : `${n} Entscheidungen warten`; }
    const art = s.unruhe || s.umsturzIn !== null ? 'schlecht' : !s.frei && s.wahlIn <= 6 ? 'achtung' : '';
    if (this.buero.dataset.art !== art) this.buero.dataset.art = art;
    this.buero.setAttribute('aria-expanded', String(leitstand.staat.offen));
    this.handel.setAttribute('aria-expanded', String(leitstand.markt.offen || leitstand.welt.offen && leitstand.welt.reiter === 'handel'));
    this.welt.setAttribute('aria-expanded', String(leitstand.welt.offen && leitstand.welt.reiter !== 'handel'));
    this.stimmung.setAttribute('aria-pressed', String(leitstand.stimmung));
    this.karte.setAttribute('aria-pressed', String(leitstand.lagekarte.gross));
    this.pause.setAttribute('aria-pressed', String(zeit.pause));
    this.tempo.forEach((t, i) => t.setAttribute('aria-pressed', String(!zeit.pause && zeit.tempo === TEMPI[i])));
    document.body.classList.toggle('pausiert', zeit.pause);
  }
}
