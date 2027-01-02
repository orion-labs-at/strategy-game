import { datum, fuelle, ganzeProzent, imBezirk, millionen, URTEILSTEXTE, WAHL, WAHLABEND, zehntelProzent, type PolitikAnsicht, type Wahlabend, type Warumzeile } from '../schnittstelle';
import { laune } from '../ansicht/stimmungsbild';
import { menge } from './buero/baustein';
import { echte, el } from './dom';
import type { Leitstand } from './leitstand';
import { zufaelligerStartwert } from './leitstand';
import { gegnerbild } from './portraet';
import { jahrDavor, PLATZNAME, rettung } from './speicher';
import { maleWahlkarte } from './wahlkarte';

type Wahl = NonNullable<PolitikAnsicht['letzteWahl']>;
const komma = (n: number): string => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');
/** Anteil an den Stimmen. 49,97 sind noch keine 50,0. */
const prozent = (n: number): string => `${komma(zehntelProzent(n))} %`;
/** Pause zwischen zwei ausgezählten Bezirken in Millisekunden */
const TAKT = 1100;
/** Wer verliert und nichts zum Zurückgehen hat, soll wissen, warum der Knopf fehlt. */
const KEIN_STAND = 'Von dieser Partie gibt es keinen früheren Stand, zu dem du zurück könntest.';
/** Was nach der letzten Stimme oder nach dem Sturz dasteht: unter dem Ergebnis, rechts daneben und als Knöpfe am unteren Rand */
interface Abschluss { mitte: (Node | null)[]; rechts: (Node | null)[]; fuss: (Node | null)[] }

/** Wahlabend und Ende der Amtszeit. Solange das Fenster offen ist, steht die Zeit. */
export class Ende {
  private readonly dialog = el('dialog', { class: 'menue abend' });
  /** Datum der Wahl, die schon gezeigt wurde. So läuft nach dem Laden kein alter Wahlabend noch einmal. */
  private bekannt = '';
  private monat = -1;
  private uhr = 0;

  constructor(private readonly leitstand: Leitstand) {
    this.dialog.addEventListener('cancel', e => { if (this.leitstand.lage.ende) e.preventDefault(); else if (this.seite) { e.preventDefault(); this.weiter(); } });
    this.dialog.addEventListener('close', () => { clearInterval(this.uhr); if (!document.querySelector('dialog[open]')) (document.activeElement as HTMLElement | null)?.blur(); });
    document.body.append(this.dialog);
    this.vergiss();
  }

  get offen(): boolean { return this.dialog.open; }
  private get abend(): Wahlabend | null { return this.leitstand.spiel.wahlabend(!this.leitstand.einstellungen.satire); }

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
    // Sonst träfe die Eingabetaste zuerst die aufklappbare Zeile der Rechnung.
    this.dialog.querySelector<HTMLElement>('.haupt')?.focus({ preventScroll: true });
  }

  /** Was das Geschichtsbuch über diese Amtszeit schreibt. Es kommt nach einem Wahlabend und liegt nach Abwahl und Sturz daneben. */
  private get seite(): boolean { const u = this.leitstand.spiel.urteile().at(-1), { ende } = this.leitstand.lage; return !!u && (u.ende === 'sieg' ? !ende && datum(u.bis) === this.bekannt : !!ende && u.bis === ende.monat); }
  /** Zurück ins Spiel. Der Weg führt am Geschichtsbuch vorbei, sonst fände die neue Seite niemand. */
  private weiter(): void { const neu = this.seite; this.dialog.close(); if (neu) this.leitstand.buch.urteil(undefined, true); else this.leitstand.buch.oeffne(); }

  /* ---------- Wahlabend ---------- */

  private zeigeWahl(w: Wahl): void {
    const { lage, karte } = this.leitstand, { bezirke } = lage.staat, bild = el('canvas', { class: 'wahlkarte', width: 640, height: 860, 'aria-hidden': 'true' });
    // Kleine Bezirke sind zuerst ausgezählt, wie an jedem Wahlabend.
    const folge = bezirke.map((_, i) => i).sort((a, b) => bezirke[a].einwohner - bezirke[b].einwohner), fertig = new Set<number>();
    const reihen = bezirke.map(b => { const balken = el('i'), zahl = el('b', {}, '…'); return { zeile: el('li', { class: 'offen' }, el('span', {}, b.name), el('span', { class: 'messer' }, balken, el('em')), zahl), balken, zahl }; });
    const summe = el('b', { class: 'grosse-zahl' }, '…'), balken = el('i'), stand = el('p', { class: 'auszaehlung', role: 'status' }, 'Die Wahllokale haben geschlossen.'), schluss = el('div', { class: 'schluss' }, ...echte([this.gegenseite(false)])), links = el('div', {}, bild), spalten = el('div', { class: 'wahlspalten' }), fuss = el('div', { class: 'reihe fuss' });
    const sofort = el('button', { class: 'verweis', onclick: () => { while (fertig.size < folge.length) zaehle(); } }, 'Gleich das Ergebnis zeigen');
    const zeige = (anteil: number) => { summe.textContent = prozent(anteil); balken.style.width = `${anteil}%`; balken.className = anteil >= 50 ? 'b-ja' : 'b-nein'; };
    const zaehle = () => {
      const i = folge[fertig.size];
      if (i === undefined) return;
      fertig.add(i);
      const { zeile, balken: b, zahl } = reihen[i], n = w.bezirke[i];
      zeile.className = '';
      b.style.width = `${n}%`; b.className = ['b-nein', 'b-achtung', 'b-ja'][laune(n)]; zahl.textContent = prozent(n);
      const da = [...fertig], leute = da.reduce((s, x) => s + bezirke[x].einwohner, 0);
      zeige(fertig.size === folge.length ? w.anteil : da.reduce((s, x) => s + bezirke[x].einwohner * w.bezirke[x], 0) / leute);
      stand.textContent = `${fertig.size} von ${folge.length} Bezirken ausgezählt`;
      maleWahlkarte(bild, karte, lage.staat, w.bezirke, fertig);
      if (fertig.size < folge.length) return;
      clearInterval(this.uhr);
      this.leitstand.ton.spiele(w.gewonnen ? 'sieg' : 'niederlage');
      sofort.remove();
      const { mitte, rechts, fuss: knoepfe } = this.ergebnis(w);
      schluss.replaceChildren(...echte(mitte));
      links.append(this.damals());
      spalten.append(el('div', { class: 'schluss' }, ...echte(rechts)));
      spalten.classList.add('fertig');
      fuss.append(...echte(knoepfe));
      fuss.querySelector<HTMLElement>('.haupt')?.focus({ preventScroll: true });
    };
    if (this.leitstand.buch.wartet) this.leitstand.buch.bereite();
    maleWahlkarte(bild, karte, lage.staat, w.bezirke, fertig);
    this.oeffne('Wahlabend', el('header', {}, el('h1', {}, 'Wahlabend'), el('p', { class: 'unterzeile' }, `Westdeutschland hat gewählt, ${w.datum}`)),
      spalten, fuss);
    spalten.append(links, el('div', {},
        el('div', { class: 'gesamtstand' }, summe, el('div', {}, el('strong', {}, 'für deine Regierung'), stand), el('span', { class: 'messer dick' }, balken, el('em', { title: '50 % sind nötig' }))),
        el('ol', { class: 'auszaehlen' }, ...folge.map(i => reihen[i].zeile)), sofort, schluss));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { while (fertig.size < folge.length) zaehle(); return; }
    this.uhr = window.setInterval(zaehle, TAKT);
  }

  private ergebnis(w: Wahl): Abschluss {
    const { lage } = this.leitstand, { bezirke } = lage.staat, wo = (i: number) => imBezirk(bezirke[i].name), stark = w.bezirke.indexOf(Math.max(...w.bezirke)), schwach = w.bezirke.indexOf(Math.min(...w.bezirke));
    if (!w.gewonnen) { const a = this.abschied(); return { ...a, mitte: [el('p', { class: 'stempel verloren' }, 'Abgewählt'), ...a.mitte] }; }
    const sitze = this.leitstand.spiel.politik().parteien.find(p => p.nr === 'volksbund')!.sitze;
    return {
      mitte: [el('p', { class: 'stempel' }, 'Gewählt'), el('p', {}, `Das Land gibt dir vier weitere Jahre. Deine Partei, der Aufbaubund, hat jetzt ${sitze} von 100 Sitzen.${sitze > 50 ? '' : ' Für Gesetze brauchst du auch andere Parteien.'} Am stärksten warst du ${wo(stark)}, am schwächsten ${wo(schwach)}.`), this.kabinett(), this.gegenseite(), this.lehre(), this.titel()],
      rechts: this.rechnung(),
      fuss: [el('button', { class: 'taste haupt', onclick: () => this.weiter() }, this.seite || this.leitstand.buch.wartet ? URTEILSTEXTE.insBuch : 'Weiter regieren'), el('button', { class: 'taste', onclick: () => { this.dialog.close(); this.leitstand.schalteStaat(true, 'presse'); } }, 'Was die Zeitungen schreiben')],
    };
  }

  /** Wer gegen dich angetreten ist. Solange ausgezählt wird, steht da nur, dass jemand wartet. */
  private gegenseite(fertig = true): HTMLElement | null {
    const w = this.abend, g = w?.gegner;
    if (!g) return null;
    return el('div', { class: 'gegenseite' }, gegnerbild(g.partei, g.ruhig || fertig && w.gewonnen ? 'geknickt' : 'zuversichtlich', g.ganz),
      el('div', {}, ...fertig ? [g.sagt && el('blockquote', {}, `„${g.sagt}“`), ...g.saetze.map(x => el('p', {}, x))] : [el('p', {}, g.wartet)]));
  }

  private lehre(): HTMLElement | null {
    const w = this.abend;
    return w?.lehre ? el('p', { class: 'lehre' }, el('strong', {}, w.gewonnen ? 'Fürs nächste Mal: ' : 'Für die nächste Partie: '), w.lehre) : null;
  }

  /** Eine Zeile über deine Leute. Wer allein regiert hat, liest nichts davon. */
  private kabinett(): HTMLElement | null {
    const { entlastet, spiel } = this.leitstand, n = spiel.chronik().filter(x => x.text.includes(' hat es geschafft: ')).length;
    return n || entlastet ? el('p', {}, el('strong', {}, WAHLABEND.titel), n ? fuelle(WAHLABEND.text, { n }) : WAHLABEND.ohne) : null;
  }

  /** Ein Titel für den Abend, ohne jeden Vorteil */
  private titel(): HTMLElement | null {
    const { titel } = this.leitstand.satire;
    return titel.length ? el('ul', { class: 'titel-abend', 'aria-label': 'Dein Titel' }, ...titel.map(t => el('li', {}, el('strong', {}, t.name), t.text))) : null;
  }

  /** Woraus sich das Ergebnis zusammensetzt und wann es gekippt ist. Alle Zeilen ergeben zusammen genau den Anteil. */
  private rechnung(): (Node | null)[] {
    const w = this.abend;
    if (!w) return [];
    const inhalt = (z: Warumzeile) => [el('span', {}, z.text), el('b', { class: z.zahl < 0 ? 'nein' : z.zahl ? 'ja' : '' }, z.anzeige)];
    const zeile = (z: Warumzeile): HTMLElement => z.posten?.length ? el('li', { class: 'auf' }, el('details', {}, el('summary', {}, ...inhalt(z)), el('ul', {}, ...z.posten.map(zeile)))) : el('li', { class: z.art && z.art !== 'grund' ? 'neben' : '' }, ...inhalt(z));
    return [
      el('div', {}, el('h2', {}, 'So kam das Ergebnis zustande'), el('ul', { class: 'rechnung' }, ...w.zeilen.map(zeile), el('li', { class: 'summe' }, el('span', {}, 'Zusammen'), el('b', {}, prozent(w.anteil))))),
      w.kurve.length > 2 ? el('div', { class: 'verlauf' }, el('h2', {}, 'Deine Zustimmung bis zur Wahl'), kurve(w), w.wendepunkte.length ? el('ol', {}, ...w.wendepunkte.map(x => el('li', {}, el('span', {}, el('time', {}, x.datum), ` ${x.text}`), el('b', { class: x.um < 0 ? 'nein' : 'ja', title: 'Zustimmung davor und danach' }, `von ${ganzeProzent(x.von)} auf ${ganzeProzent(x.nach)} %`)))) : null, w.wendepunkte.length ? el('p', { class: 'klein' }, 'Die Zahlen zählen alles, was in der Zeit geschah, nicht nur das Genannte.') : null) : null,
    ];
  }

  private damals(): HTMLElement {
    const { zeilen } = this.leitstand.spiel.vergleich(), zeile = (name: string) => zeilen.find(z => z.name === name)!, haeuser = ['Siedlungshaus', 'Gutes Wohnhaus'].map(zeile);
    const besser = { name: 'Bessere Häuser', mio: undefined, damals: haeuser.reduce((n, z) => n + z.damals, 0), heute: haeuser.reduce((n, z) => n + z.heute, 0) };
    const alle = [zeile('Trümmerfelder'), { ...besser, besser: besser.heute === besser.damals ? null : besser.heute > besser.damals }, zeile('Einwohner'), zeile('Wohnungssuchende')];
    return el('dl', { class: 'damals' }, ...alle.map(z => el('div', {}, el('dt', {}, z.name), el('dd', {}, `${z.mio ? millionen(z.damals) : z.damals} → `, el('b', { class: z.besser === null ? '' : z.besser ? 'ja' : 'nein' }, menge(z.heute, z.mio))))));
  }

  /* ---------- Ende der Amtszeit ---------- */

  private abschied(): Abschluss {
    const { leitstand } = this, ende = leitstand.lage.ende;
    if (!ende) return { mitte: [el('p', {}, 'Im freien Spiel bleibst du trotzdem im Amt.'), this.titel()], rechts: this.rechnung(), fuss: [el('button', { class: 'taste haupt', onclick: () => this.dialog.close() }, 'Weiter regieren')] };
    const groesste = Math.max(1, ...ende.gruende.map(([, n]) => Math.abs(n))), abgewaehlt = ende.art === 'abgewaehlt', { startwert } = leitstand.lage, w = this.abend, frueh = abgewaehlt && w && w.noetig - w.anteil >= WAHL.klar ? jahrDavor(startwert, ende.monat) : null, zurueck = frueh ?? rettung(startwert, ende.monat), weiter = abgewaehlt && this.abend?.gegner?.weiter, sturz = leitstand.gegner?.nachSturz, fehler = el('p', { class: 'nein', role: 'alert' });
    return {
      mitte: [el('p', {}, ende.text), this.kabinett(), ...abgewaehlt ? [this.gegenseite(), this.lehre()] : [sturz ? el('p', {}, sturz) : null], this.titel(), zurueck ? null : el('p', {}, KEIN_STAND), fehler],
      rechts: abgewaehlt ? this.rechnung() : [ende.gruende.length ? el('ul', { class: 'schuld' }, ...ende.gruende.map(([text, n]) => el('li', {}, el('span', {}, text), el('span', { class: 'messer' }, el('i', { class: 'b-nein', style: `width:${Math.abs(n) / groesste * 100}%` })), el('b', { class: 'nein' }, `−${komma(Math.abs(n))}`)))) : null],
      fuss: [
        zurueck ? el('button', { class: 'taste haupt', title: `Lädt den Stand „${PLATZNAME[zurueck.platz]}“`, onclick: () => { fehler.textContent = leitstand.ladePlatz(zurueck.platz) ?? ''; } }, frueh ? `Ein Jahr zurück, in den ${frueh.eintrag.spieldatum}` : `Zurück zum ${zurueck.eintrag.spieldatum}`) : null,
        el('button', { class: `taste${zurueck ? '' : ' haupt'}`, onclick: () => { this.dialog.close(); leitstand.neu(zufaelligerStartwert()); leitstand.tue({ art: 'pause', an: false }); } }, 'Neue Partie'),
        el('button', { class: 'taste', onclick: () => { leitstand.waehle(0); leitstand.tue({ art: 'weiterspielen' }); this.dialog.close(); } }, 'Ohne Wahlen weiterspielen', weiter && el('small', {}, weiter)),
        el('button', { class: 'taste', onclick: () => { this.dialog.close(); leitstand.menue.oeffne('start', '', 'staende'); } }, 'Spielstand laden'),
        this.seite ? el('button', { class: 'taste', onclick: () => leitstand.buch.urteil() }, URTEILSTEXTE.insBuch) : null],
    };
  }

  private zeigeEnde(): void {
    const { lage } = this.leitstand, { staat, ende } = lage, jahre = Math.floor(ende!.monat / 12), rest = ende!.monat % 12, a = this.abschied();
    const dauer = [jahre ? jahre === 1 ? '1 Jahr' : `${jahre} Jahre` : '', rest ? rest === 1 ? '1 Monat' : `${rest} Monate` : ''].filter(Boolean).join(' und ') || 'keinen ganzen Monat';
    this.oeffne('Ende der Amtszeit', el('header', {}, el('h1', {}, ende!.art === 'abgewaehlt' ? 'Abgewählt' : 'Gestürzt'), el('p', { class: 'unterzeile' }, `${lage.zeit.datum}. Du warst ${dauer} im Amt.${staat.von > 1 ? ` Platz ${staat.platz} von ${staat.von} in der Welt.` : ''}`)),
      el('div', { class: 'wahlspalten ohne-karte' }, el('div', { class: 'schluss' }, ...echte(a.mitte), this.leitstand.imLand ? this.damals() : null), el('div', { class: 'schluss' }, ...echte(a.rechts))), el('div', { class: 'reihe fuss' }, ...echte(a.fuss)));
    this.leitstand.ton.spiele('niederlage');
  }
}

/** Zustimmung bis zum Wahltag, gestrichelt die Hälfte. Die Punkte sind die Wendepunkte darunter, in derselben Reihenfolge. */
function kurve({ kurve: k, noetig, wendepunkte }: Wahlabend): Node {
  const B = 460, H = 84, werte = k.map(x => x.wert), hoch = Math.max(...werte, noetig + 4), tief = Math.min(...werte, noetig - 4), von = k[0].monat, bis = k.at(-1)!.monat;
  const x = (m: number) => 4 + (m - von) / Math.max(1, bis - von) * (B - 8), y = (n: number) => 6 + (hoch - n) / (hoch - tief) * (H - 12), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [n, w] of [['viewBox', `0 0 ${B} ${H}`], ['class', 'wahlkurve'], ['role', 'img'], ['aria-label', `Zustimmung von ${datum(von)} bis ${datum(bis)}, zuletzt ${prozent(werte.at(-1)!)}`]]) s.setAttribute(n, w);
  s.innerHTML = `<path class="haelfte" d="M4 ${y(noetig).toFixed(1)}H${B - 4}"/><polyline points="${k.map(p => `${x(p.monat).toFixed(1)},${y(p.wert).toFixed(1)}`).join(' ')}"/>${wendepunkte.map(w => `<circle class="${w.um < 0 ? 'nein' : 'ja'}" cx="${x(w.monat).toFixed(1)}" cy="${y(w.wert).toFixed(1)}" r="4.5"/>`).join('')}`;
  return s;
}
