import { AEMTER, AKTE, ALTNEU, AMTLISTE, AUFGABE, BERATERIN, BEWERBER, datum, ENTLASSEN, fuelle, MINISTER, MINISTERLISTE, ministerworte, SITZUNG, TISCH, treuewort, WERTNAMEN, ZUSTAENDIG, type Amt, type Befehl, type Bewerber, type Entscheidung, type Kabinettsansicht, type MinisterNr, type Stuhlansicht, type Treuefolge } from '../../schnittstelle';
import { ministerbild } from '../minister';
import { h, mitZeichen, nochMonate } from './baustein';
import type { Buero, Seite } from './blatt';
import { folgenblock } from './folgenblock';
import { angebote, fortschritt, frage, ministerfrage, stufen, treuefolgen, treuezeile, zusagen } from './ministerteile';
import { BREITE, PLATZ, tischbild } from './tischbild';

type Wahl = Entscheidung['wahlen'][number];

/** Nach „Einstellen“ liegen an derselben Stelle neue Knöpfe. So lange zählt ein Klick nicht, sonst stellt ein Doppelklick gleich den Nächsten mit ein. */
const SCHONFRIST_MS = 700;
/** So lange sagt jemand etwas, der sich gerade gesetzt hat */
const ANTRITT_MS = 6000;

const nr = (amt: Amt): number => AMTLISTE.indexOf(amt);
const punkte = (name: string, n: number): HTMLElement => h('span', { class: 'kb-punkte' }, `${name} `, h('span', { role: 'img', 'aria-label': `${n} von 5` }, h('b', {}, '●'.repeat(n)), h('i', {}, '●'.repeat(5 - n))));

/** Der Kabinettstisch: beim Start drei freie Stühle mit Bewerbern, danach je Amt eine Karte. Der erste Auftritt ist dieselbe Ansicht. */
export class Kabinett implements Seite {
  /** Für diesen Stuhl liegen gerade die Bewerbungen auf dem Tisch. */
  private stuhl: Amt | null = null;
  private akte: Amt | null = null;
  /** Hier soll es eine andere Aufgabe werden. */
  private aendert: Amt | null = null;
  /** Hier stehen alle Aufgaben da, nicht nur die ersten drei. */
  private alles: Amt | null = null;
  /** Hier ist „Entlassen“ einmal gedrückt. */
  private entlaesst: Amt | null = null;
  private frischBis = 0;
  /** Wer sich gerade hingesetzt hat, als wievielter, und was er dabei sagt */
  private neu = new Map<Amt, number>();
  private antritt: { amt: Amt; bis: number } | null = null;
  /** Unten spricht Elsbeth. Zeigt die Maus auf einen Bewerber, sagt sie etwas über ihn. */
  private ueber: MinisterNr | null = null;
  private satz = '';
  /** Ein Satz gilt für den Monat, in dem er fiel. */
  private satzVon = -1;
  /** Der ganze Lagebericht liegt aufgeschlagen. */
  private liest = false;
  /** Noch einmal darüber schlafen: Die Sitzung ist vertagt, der Tisch sieht aus wie immer. */
  private vertagt = false;

  constructor(private readonly b: Buero) {}
  vergiss(): void { this.stuhl = this.akte = this.aendert = this.alles = this.entlaesst = this.antritt = this.ueber = null; this.neu.clear(); this.satz = ''; this.vertagt = this.liest = false; }
  /** Beim ersten Auftritt liegt das Licht auf dem ersten Stuhl. */
  tritt(): void { this.vergiss(); this.stuhl = AMTLISTE[0]; this.sage(TISCH.einladung); }
  private sage(satz: string): void { this.satz = satz; this.satzVon = this.b.leitstand.lage.zeit.monat; }
  /** Der ganze Bericht vom letzten Vierteljahr */
  lies(): void { this.vergiss(); this.liest = true; }
  /** Der Schwerpunkt für die Tastatur liegt immer dort, wo gerade etwas aufgegangen oder zugegangen ist. */
  private fokus(wo: string): void { document.querySelector<HTMLElement>(`.kb ${wo}`)?.focus({ preventScroll: true }); }
  private get k(): Kabinettsansicht { return this.b.leitstand.kabinett!; }

  /* ---------- Tun ---------- */

  private readonly tue = (b: Befehl): void => {
    if (performance.now() < this.frischBis) return;
    this.aendert = null;
    if (!this.b.tue(b) || b.art !== 'auftrag') return;
    this.frischBis = performance.now() + SCHONFRIST_MS;
    this.fokus(`[data-merk="${b.amt}"] h3`);
  };
  private bald(tu: () => void): () => void { return () => { if (performance.now() >= this.frischBis) tu(); }; }

  private stelleEin(s: Stuhlansicht, wer: MinisterNr): void {
    const { b } = this, { staat } = b.leitstand;
    // Beim ersten Auftritt kostet Umbesetzen nichts: Es ist noch kein Tag vergangen.
    if (s.person) staat.nimmZurueck(s.amt);
    const vorher = this.k.mitreden;
    if (!b.tue({ art: 'ernenne', amt: s.amt, wer })) return;
    this.setze([s.amt]);
    this.antritt = { amt: s.amt, bis: performance.now() + ANTRITT_MS };
    const leer = this.k.stuehle.find(x => !x.person && x.bewerber.length);
    this.stuhl = leer && staat.auftritt ? leer.amt : null;
    this.ueber = null;
    this.sage(this.stuhl ? fuelle(TISCH.weiter, { name: MINISTER[wer].kurz, amt: AEMTER[this.stuhl].name }) : this.k.mitreden !== vorher ? TISCH.ruhiger : leer ? '' : TISCH.komplett);
    this.zeigeNeu();
  }

  private alle(): void {
    const { b } = this, wen = this.k.vorschlag;
    for (const v of wen) b.leitstand.befiehl(v.aktion);
    this.setze(wen.map(v => v.amt));
    this.antritt = null;
    this.stuhl = null;
    this.sage(wen.length === AMTLISTE.length ? TISCH.gewaehlt : TISCH.komplett);
    b.leitstand.zeigeAn();
    this.zeigeNeu();
  }
  private setze(wo: Amt[]): void { this.neu = new Map(wo.map((amt, i) => [amt, i])); this.frischBis = performance.now() + SCHONFRIST_MS; }
  /** Danach steht der Fokus auf der Überschrift, nicht auf dem nächsten Bewerber. */
  private zeigeNeu(): void { this.b.neu(); document.querySelector<HTMLElement>('.kb [data-kopf]')?.focus({ preventScroll: true }); }

  /** Klick auf einen Stuhl: Bewerber, wenn er frei ist, sonst die Akte. Beim ersten Auftritt immer die Bewerber. */
  private waehle(s: Stuhlansicht): void {
    if (!s.person || this.b.leitstand.staat.auftritt) { this.stuhl = s.amt; this.akte = null; } else { this.stuhl = null; this.akte = this.akte === s.amt ? null : s.amt; }
    this.entlaesst = null;
    this.liest = false;
    this.b.neu();
  }
  /** Pfeil links und rechts: zum Stuhl daneben */
  private taste(e: KeyboardEvent): void {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], auf = this.stuhl ?? this.akte;
    if (!d || (e.target as Element).closest?.('[role=radiogroup]')) return;
    const s = this.k.stuehle[auf ? (nr(auf) + d + 3) % 3 : d > 0 ? 0 : 2];
    e.preventDefault();
    e.stopPropagation();
    this.waehle(s);
    document.querySelector<HTMLElement>(`.kb [data-merk="platz-${s.amt}"]`)?.focus({ preventScroll: true });
  }
  /** Solange beraten wird, steht die Uhr. */
  get tagt(): boolean { return !!this.b.leitstand.kabinett?.sitzung && !this.vertagt && !this.b.leitstand.staat.auftritt; }
  /** Die Antworten in der Reihenfolge der Stühle. Wofür niemand spricht, das liegt auf dem freien Platz. */
  private antworten(): { amt: Amt; satz: string; auch: Amt[]; wahl: Wahl; treue: Treuefolge[]; dafuer: boolean }[] {
    const { loesungen, offen } = this.k.sitzung!, frei = AMTLISTE.filter(a => !loesungen.some(l => l.amt === a));
    return [...loesungen.map(l => ({ ...l, dafuer: true })), ...offen.map((o, i) => ({ amt: frei[i] ?? AMTLISTE[2], satz: '', auch: [], ...o, dafuer: false }))].sort((a, b) => nr(a.amt) - nr(b.amt));
  }
  /** Mit den Tasten 1 bis 3 oder einem Klick. Danach klappen alle die Mappen zu. */
  folge(i: number): void {
    const a = this.tagt ? this.antworten()[i] : undefined, wer = a?.dafuer ? this.k.stuehle[nr(a.amt)].person : null;
    if (!a || a.wahl.grund || performance.now() < this.frischBis || !this.b.tue(a.wahl.aktion)) return;
    this.sage(wer ? fuelle(this.k.stuehle.filter(s => s.person).length > 2 ? SITZUNG.danach : SITZUNG.danachZwei, { name: MINISTER[wer].kurz }) : '');
    this.frischBis = performance.now() + SCHONFRIST_MS;
    this.b.neu();
  }

  /** Esc klappt zuerst zu, was offen ist. */
  zurueck(): boolean {
    if (this.tagt) { this.vertagt = true; this.b.neu(); return true; }
    if (this.liest) { this.schliesse(); return true; }
    // Beim ersten Auftritt führt Esc zur Karte, aber erst, wenn keine Akte mehr offen liegt.
    if (!this.akte && (this.b.leitstand.staat.auftritt || !this.stuhl)) return false;
    if (!this.b.leitstand.staat.auftritt) this.stuhl = null;
    this.schliesse();
    return true;
  }
  /** Klappt zu, was offen liegt. Danach steht die Tastatur wieder auf dem Knopf, der es aufgeschlagen hat. */
  private schliesse(): void {
    const war = this.akte;
    this.akte = this.entlaesst = null;
    this.liest = false;
    this.b.neu();
    this.fokus(war ? `[data-merk="${war}"] [data-merk="akte"]` : '[data-kopf]');
  }
  private schlageAuf(amt: Amt): void {
    if (this.akte === amt) { this.schliesse(); return; }
    this.akte = amt;
    this.entlaesst = null;
    this.liest = false;
    this.b.neu();
    this.fokus('.kb-mappe h3');
  }
  /** Wer an den Tisch kommt, setzt sich dazu: Eine vertagte Sitzung geht weiter. */
  betritt(): void { this.vergiss(); this.frischBis = performance.now() + SCHONFRIST_MS; }
  /** Schlägt die Akte eines Amts auf oder zeigt, wer sich darum bewirbt */
  zeigeAmt(amt: Amt): void { const s = this.k.stuehle[nr(amt)]; this.vergiss(); if (s.person) this.akte = amt; else this.stuhl = amt; }

  /* ---------- Bild ---------- */

  zeige(): HTMLElement {
    const { k } = this, { staat } = this.b.leitstand, wahl = this.stuhl && (staat.auftritt || !k.stuehle[nr(this.stuhl)].person) ? k.stuehle[nr(this.stuhl)] : null;
    if (this.tagt) return this.sitzung();
    if (this.antritt && performance.now() > this.antritt.bis) this.antritt = null;
    const wort = (s: Stuhlansicht): string => s.person ? `${MINISTER[s.person].kurz} ${treuewort(s.treue)}` : `${s.name} ${TISCH.frei}`, licht = wahl ? nr(wahl.amt) : -1;
    const bild = tischbild(k.stuehle.map(s => ({ name: s.name, wer: s.person, laune: s.gesicht, setzt: this.neu.get(s.amt), brief: s.brief })), licht, false, `${TISCH.bild}: ${k.stuehle.map(wort).join(', ')}.`, k.kuh && this.scherz);
    return h('div', { class: `kb${wahl ? ' waehlt' : ''}`, onkeydown: (e: KeyboardEvent) => this.taste(e) },
      h('div', { class: 'kb-szene', 'data-merk': 'szene' }, bild, ...k.stuehle.map((s, i) => h('button', { class: 'kb-platz', 'data-merk': `platz-${s.amt}`, style: `--x:${PLATZ[i] - BREITE / 2}`, 'aria-pressed': String(this.stuhl === s.amt || this.akte === s.amt), 'aria-label': `${s.name}: ${s.person ? MINISTER[s.person].ganz : TISCH.frei}`, onclick: this.bald(() => this.waehle(s)) })), this.blase()),
      ...wahl ? this.bewerbung(wahl) : [h('div', { class: 'kb-spalten', 'data-merk': 'betrieb' }, ...k.stuehle.map(s => s.person ? this.karte(s, s.person) : this.leer(s)))],
      wahl ? null : this.liest && k.bericht ? this.ganzerBericht() : k.stuehle.map(s => this.akte === s.amt && s.person ? this.mappe(s, s.person) : null).find(x => x),
      !wahl && this.akten(), this.fuss(wahl));
  }

  /** Welche große Frage als Nächstes kommt und wer sie beantwortet. Ein Klick, und sie wechselt den Besitzer. */
  private akten(): HTMLElement | null {
    const { akte: a, rat, stuehle } = this.k, wer = a && a.an !== 'dir' ? stuehle[nr(a.an)].person : null;
    if (!a || !stuehle.some(s => s.person) || this.k.sitzung) return null;
    return h('div', { class: 'kb-akten', 'data-merk': 'akten' }, h('p', {}, h('b', {}, fuelle(a.in ? AKTE.kommt : AKTE.liegt, { titel: a.titel })), ` ${wer ? fuelle(AKTE.ihm, { name: MINISTER[wer].kurz }) : AKTE.dir}`),
      a.aktion && h('button', { class: 'kb-verweis', 'data-merk': 'akte', onclick: () => this.b.tue(a.aktion!) }, wer ? AKTE.nimm : rat && !a.in ? fuelle(AKTE.du, { name: rat.name }) : AKTE.gib));
  }

  /** Die Lampe hängt tiefer, jeder vertritt eine Lösung. */
  private sitzung(): HTMLElement {
    const { k } = this, gruppen = this.b.politik.gruppen.map(g => g.name);
    return h('div', { class: 'kb waehlt tagt' },
      h('div', { class: 'kb-szene', 'data-merk': 'szene' }, tischbild(k.stuehle.map(s => ({ name: s.name, wer: s.person, laune: s.gesicht })), -1, true, `${SITZUNG.titel}.`)),
      h('header', { class: 'kb-titel', 'data-merk': 'titel' }, h('h2', { tabindex: -1, 'data-kopf': true }, SITZUNG.titel), h('p', {}, k.sitzung!.von && h('b', {}, `${k.sitzung!.von}: `), k.sitzung!.text)),
      h('div', { class: 'kb-spalten', 'data-merk': 'sitzung' }, ...this.antworten().map((a, i) => {
        const wer = a.dafuer ? k.stuehle[nr(a.amt)].person : null, auch = a.auch.map(x => k.stuehle[nr(x)].person).filter(x => !!x);
        return h('section', { class: 'kb-karte', 'data-merk': `antwort-${i}`, 'aria-label': a.wahl.name }, h('div', { class: 'kb-innen' },
          h('small', { class: 'kb-still' }, wer ? fuelle(SITZUNG.rat, { name: MINISTER[wer].ganz }) : SITZUNG.keiner), h('h3', {}, a.wahl.name), a.satz ? h('p', { class: 'kb-spruch' }, `„${a.satz}“`) : h('p', {}, a.wahl.text), ...auch.map(x => h('p', { class: 'kb-still' }, fuelle(SITZUNG.auch, { name: MINISTER[x].kurz }))),
          folgenblock(a.wahl.folgen, gruppen, 'Ohne Folgen.'), treuefolgen(a.treue, k.stuehle)),
        a.wahl.grund && h('p', { class: 'kb-achtung' }, a.wahl.grund),
        h('div', { class: 'unten' }, h('button', { class: `kb-taste breit${wer ? ' haupt' : ''}`, 'data-merk': 'folge', disabled: !!a.wahl.grund, 'aria-label': wer ? `${fuelle(SITZUNG.folge, { ihm: MINISTER[wer].ganz })}: ${a.wahl.name}` : `${SITZUNG.selbst}: ${a.wahl.name}`, onclick: () => this.folge(i) }, h('kbd', {}, String(i + 1)), wer ? fuelle(SITZUNG.folge, { ihm: MINISTER[wer].frau ? 'ihr' : 'ihm' }) : SITZUNG.selbst)));
      })),
      h('footer', { class: 'kb-fuss', 'data-merk': 'fuss' }, h('p', {}, SITZUNG.uhr), h('button', { class: 'kb-verweis', 'data-merk': 'schlafen', onclick: () => this.zurueck() }, SITZUNG.verlassen)));
  }

  /** In der Not und ohne Satire reden alle schlicht. */
  private get scherz(): boolean { return this.b.leitstand.einstellungen.satire && !this.k.ernst; }
  /** Eine Frage steht schon groß auf der Karte, dann muss sie nicht noch einmal im Raum hängen. */
  private meldet(): Kabinettsansicht['blase'] { const { blase, stuehle } = this.k; return blase && !stuehle[nr(blase.amt)].frage ? blase : null; }
  /** Höchstens eine Sprechblase im Raum: wer etwas zu melden hat, sonst wer sich gerade gesetzt hat. */
  private blase(): HTMLElement | null {
    const { k } = this, a = this.antritt, wer = a && k.stuehle[nr(a.amt)].person, meldet = this.meldet(), b = meldet ? { amt: meldet.amt, text: meldet.text } : a && wer ? { amt: a.amt, text: this.scherz ? BEWERBER[wer].antritt : TISCH.antritt } : null;
    return b && h('p', { class: `kb-blase${nr(b.amt) === 2 ? ' links' : ''}`, role: 'status', 'data-merk': `blase-${b.amt}`, style: `--x:${PLATZ[nr(b.amt)] - BREITE / 2}` }, b.text);
  }

  private bewerbung(s: Stuhlansicht): HTMLElement[] {
    const { auftritt } = this.b.leitstand.staat, alle = auftritt ? MINISTERLISTE.filter(w => MINISTER[w].amt === s.amt) : s.bewerber.map(x => x.wer);
    return [h('header', { class: 'kb-titel', 'data-merk': 'titel' }, h('h2', { tabindex: -1, 'data-kopf': true }, s.name), h('p', {}, ZUSTAENDIG[s.amt]), h('small', {}, fuelle(TISCH.stuhl, { n: nr(s.amt) + 1 }))),
      h('div', { class: 'kb-spalten', 'data-merk': `wahl-${s.amt}` }, ...alle.map(w => this.bewerber(s, w)), !alle.length && h('section', { class: 'kb-karte' }, h('p', {}, TISCH.niemand)))];
  }
  private bewerber(s: Stuhlansicht, wer: MinisterNr): HTMLElement {
    const m = MINISTER[wer], b: Bewerber = BEWERBER[wer], sitzt = s.person === wer, zeig = (w: MinisterNr | null) => (e: PointerEvent) => { if (this.ueber !== w && (!w || e.movementX || e.movementY)) { this.ueber = w; this.b.neu(); } };
    return h('section', { class: `kb-karte${sitzt ? ' sitzt' : ''}`, 'data-merk': wer, 'aria-label': m.ganz, onpointermove: zeig(wer), onpointerleave: zeig(null) },
      h('div', { class: 'kb-innen' }, h('div', { class: 'kb-kopf' }, ministerbild(wer), h('div', {}, h('h3', {}, m.ganz), h('small', {}, b.wer), h('div', { class: 'kb-zahlen' }, punkte(TISCH.koennen, m.koennen), punkte(TISCH.ehrgeiz, m.ehrgeiz)))),
      h('p', {}, b.lebenslauf), h('p', { class: 'kb-will' }, `${TISCH.steht} `, h('b', {}, m.werte.map(w => WERTNAMEN[w]).join(` ${TISCH.und} `)), '. ', m.einhandeln),
      h('p', { class: 'kb-bedingung' }, h('b', {}, TISCH.bedingung), ` ${m.bedingungText}`)),
      h('div', { class: 'unten' }, h('button', { class: 'kb-taste haupt breit', 'data-merk': 'nimm', disabled: sitzt, 'aria-label': `${m.ganz}: ${sitzt ? TISCH.sitzt : TISCH.einstellen}`, onclick: this.bald(() => this.stelleEin(s, wer)) }, sitzt ? TISCH.sitzt : TISCH.einstellen)));
  }

  private leer(s: Stuhlansicht): HTMLElement {
    return h('section', { class: 'kb-karte frei', 'data-merk': s.amt, 'aria-label': s.name }, h('h3', {}, s.name), h('p', {}, TISCH.leer), h('p', { class: 'kb-still' }, ZUSTAENDIG[s.amt]),
      h('div', { class: 'unten' }, s.bewerber.length ? h('button', { class: 'kb-taste haupt', 'data-merk': 'besetzen', onclick: this.bald(() => this.waehle(s)) }, TISCH.besetzen) : h('p', {}, TISCH.niemand)));
  }

  private karte(s: Stuhlansicht, wer: MinisterNr): HTMLElement {
    const waehlt = !s.aufgabe || this.aendert === s.amt, spruch = (BEWERBER[wer] as Bewerber).spruch, blase = this.meldet(), zuletzt = s.erledigt.slice(0, 2);
    const mehr = (): void => { const knoepfe = () => document.querySelectorAll<HTMLElement>(`.kb [data-merk="${s.amt}"] .kb-aufgaben button`), n = knoepfe().length - 1; this.alles = s.amt; this.b.neu(); knoepfe()[n]?.focus(); };
    return h('section', { class: 'kb-karte', 'data-merk': s.amt, 'aria-label': `${s.name}: ${MINISTER[wer].ganz}` },
      h('div', { class: 'kb-ueber' }, h('h3', { tabindex: -1 }, MINISTER[wer].ganz), treuezeile(s)),
      h('div', { class: 'kb-innen', 'data-merk': 'innen' },
        blase?.amt === s.amt && h('p', { class: 'kb-rede' }, `„${blase.text}“`),
        ministerfrage(s, this.tue),
        s.aufgabe && !waehlt ? fortschritt(s) : (s.aufgabe || s.angebote.length > 0) && h('strong', { 'data-merk': 'womit' }, frage(s)),
        waehlt && this.aendert === s.amt && s.aufgabe?.uebel ? h('p', { class: 'kb-achtung' }, s.aufgabe.uebel) : null,
        waehlt ? angebote(s, this.tue, spruch, this.alles === s.amt ? undefined : mehr) : null,
        zusagen(s),
        !waehlt && zuletzt.length > 0 && h('ul', { class: 'kb-bericht' }, ...zuletzt.map(e => h('li', {}, `${datum(e.monat)}: ${e.text}`)))),
      // Wer entscheidet, bleibt immer in Sicht, auch wenn die Liste darüber rollt.
      stufen(s, this.tue),
      h('div', { class: 'unten' },
        ...!s.aufgabe ? [] : waehlt
          ? [h('button', { class: 'kb-taste', 'data-merk': 'bleib', onclick: () => { this.aendert = null; this.b.neu(); this.fokus(`[data-merk="${s.amt}"] [data-merk="andere"]`); } }, AUFGABE.bleibt), h('button', { class: 'kb-verweis', 'data-merk': 'keine', onclick: () => this.tue(s.aufgabe!.zurueck) }, AUFGABE.keine)]
          : [h('button', { class: 'kb-taste', 'data-merk': 'andere', onclick: () => { this.aendert = s.amt; this.b.neu(); this.fokus(`[data-merk="${s.amt}"] .kb-aufgaben button`); } }, AUFGABE.andere)],
        h('button', { class: 'kb-taste', 'data-merk': 'akte', 'aria-expanded': String(this.akte === s.amt), onclick: () => this.schlageAuf(s.amt) }, TISCH.akte)));
  }

  /** Alles, was im letzten Lagebericht stand, je Minister. Der kleine Zettel auf der Karte zeigt davon nur das Schwerste. */
  private ganzerBericht(): HTMLElement {
    const { bericht: b, stuehle } = this.k;
    return h('section', { class: 'kb-mappe bericht', 'data-merk': 'bericht', style: '--spalte:1', 'aria-label': TISCH.bericht },
      h('header', {}, h('div', {}, h('h3', { tabindex: -1 }, TISCH.bericht), h('small', {}, `${b!.von} bis ${b!.bis}`)), h('button', { class: 'kb-zu', 'data-merk': 'zu', 'aria-label': TISCH.aktezu, title: `${TISCH.aktezu} (Esc)`, onclick: () => this.schliesse() }, '×')),
      h('div', { class: 'kb-seiten' }, ...b!.alles.flatMap(({ amt, punkte: alle }) => { const wer = stuehle[nr(amt)].person; return [h('h4', {}, wer ? MINISTER[wer].ganz : AEMTER[amt].name), h('ul', { class: 'kb-bericht' }, ...alle.map(x => h('li', {}, x)))]; })));
  }

  /** Die Akte klappt über derselben Spalte auf: wer das ist, was versprochen wurde und warum er so denkt. */
  private mappe(s: Stuhlansicht, wer: MinisterNr): HTMLElement {
    const m = MINISTER[wer], b: Bewerber = BEWERBER[wer], worte = ministerworte(wer), geht = this.entlaesst === s.amt;
    const { bedingung: v, geheimnis: g } = s;
    return h('section', { class: 'kb-mappe', 'data-merk': `mappe-${s.amt}`, style: `--spalte:${nr(s.amt)}`, 'aria-label': `${TISCH.akte}: ${m.ganz}` },
      h('header', {}, ministerbild(wer, s.gesicht), h('div', {}, h('h3', { tabindex: -1 }, m.ganz), h('small', {}, b.wer), treuezeile(s)), h('button', { class: 'kb-zu', 'data-merk': 'zu', 'aria-label': TISCH.aktezu, title: `${TISCH.aktezu} (Esc)`, onclick: () => this.schliesse() }, '×')),
      h('div', { class: 'kb-seiten' },
        h('p', {}, b.lebenslauf), h('p', { class: 'kb-will' }, `${TISCH.steht} `, h('b', {}, m.werte.map(w => WERTNAMEN[w]).join(` ${TISCH.und} `)), '.'),
        v && h('p', { class: `kb-bedingung ${v.stand}` }, h('b', {}, TISCH.bedingung), ` ${v.text} `, h('em', {}, `(${v.stand !== 'offen' ? TISCH.stand[v.stand] : v.nochMonate !== null ? nochMonate(v.nochMonate) : TISCH.stand.offen})`)),
        g ? h('p', { class: 'kb-geheimnis' }, h('b', {}, `${g.titel}. `), g.text) : h('p', { class: 'kb-still' }, TISCH.unbekannt),
        h('h4', {}, fuelle(TISCH.gruende, worte)), s.gruende.length ? h('ul', { class: 'kb-gruende' }, ...s.gruende.map(x => h('li', {}, h('span', {}, x.text, h('small', {}, ` ${datum(x.monat)}`)), h('b', { class: x.wert < 0 ? 'schlecht' : 'gut' }, mitZeichen(x.wert))))) : h('p', { class: 'kb-still' }, TISCH.keineGruende),
        h('h4', {}, fuelle(TISCH.richtlinien, worte)), h('div', { class: 'kb-richtlinien' }, ...s.richtlinien.map(r => h('button', { type: 'button', role: 'switch', 'data-merk': r.was, 'aria-checked': String(r.an), onclick: () => this.b.tue(r.aktion) }, h('i', { 'aria-hidden': 'true' }, r.an ? '✓' : ''), h('span', {}, h('b', {}, r.name), h('small', {}, r.text))))),
        ...s.amt === 'wirtschaft' && this.k.staedte.wahlen.length ? [h('h4', {}, ALTNEU.titel), h('div', { class: 'kb-richtlinien', role: 'radiogroup', 'aria-label': ALTNEU.titel }, ...this.k.staedte.wahlen.map(w => h('button', { type: 'button', role: 'radio', 'data-merk': w.stil, 'aria-checked': String(w.an), onclick: () => this.b.tue(w.aktion) }, h('i', { 'aria-hidden': 'true' }, w.an ? '✓' : ''), h('span', {}, h('b', {}, w.name), h('small', {}, w.text)))))] : [],
        h('h4', {}, TISCH.erledigt), s.erledigt.length ? h('ul', { class: 'kb-bericht' }, ...s.erledigt.slice(0, 12).map(e => h('li', {}, `${datum(e.monat)}: ${e.text}`, e.grund && h('small', {}, ` ${e.grund}`)))) : h('p', { class: 'kb-still' }, TISCH.nichts),
        h('div', { class: 'kb-abschied', 'data-merk': 'abschied' }, ...geht
          ? [h('strong', {}, fuelle(ENTLASSEN.frage, worte)), h('ul', {}, ...s.beimEntlassen.map(x => h('li', {}, x))), h('div', { class: 'kb-reihe' }, h('button', { class: 'kb-taste', 'data-merk': 'dochnicht', onclick: () => { this.entlaesst = null; this.b.neu(); } }, ENTLASSEN.nein), h('button', { class: 'kb-taste gefahr', 'data-merk': 'ja', onclick: this.bald(() => this.entlasse(s, wer)) }, ENTLASSEN.ja))]
          : [h('button', { class: 'kb-verweis', 'data-merk': 'geh', onclick: () => { this.entlaesst = s.amt; this.frischBis = performance.now() + SCHONFRIST_MS; this.b.neu(); document.querySelector('.kb-abschied')?.scrollIntoView({ block: 'nearest' }); } }, ENTLASSEN.knopf)])));
  }
  private entlasse(s: Stuhlansicht, wer: MinisterNr): void {
    if (!s.entlassen || !this.b.tue(s.entlassen, `${MINISTER[wer].kurz}: „${this.scherz ? BEWERBER[wer].abschied : TISCH.abschied}“`)) return;
    this.akte = this.entlaesst = null;
    this.stuhl = s.amt;
    this.frischBis = performance.now() + SCHONFRIST_MS;
    this.satz = '';
    this.zeigeNeu();
  }

  private fuss(wahl: Stuhlansicht | null): HTMLElement {
    const { k } = this, { leitstand } = this.b, { auftritt } = leitstand.staat, da = k.stuehle.filter(s => s.person), leer = k.vorschlag.length, frei = da.filter(s => !s.aufgabe && s.angebote.length).length;
    // Was jemand vor einem Monat gesagt hat, gilt heute nicht mehr. Und „Alles läuft“ steht nur da, wenn es stimmt.
    if (this.satzVon !== leitstand.lage.zeit.monat) this.satz = '';
    const lage = [this.satz && !wahl && this.satz, k.drueckt, leer && fuelle(TISCH.stuhlFrei, { n: leer }), frei && fuelle(TISCH.aufgabeFrei, { n: frei })].filter(x => !!x).join(' ') || (k.kuh && this.scherz ? TISCH.kuh : TISCH.allesLaeuft), elsbeth = wahl && this.ueber ? BEWERBER[this.ueber].elsbeth : auftritt || wahl ? this.satz || TISCH.einladung : '';
    const geh = (haupt: boolean, text: string): HTMLElement => h('button', { class: haupt ? 'kb-taste gelb' : 'kb-verweis', 'data-merk': 'geh', onclick: this.bald(() => leitstand.schalteStaat(false)) }, text);
    return h('footer', { class: 'kb-fuss', 'data-merk': 'fuss' }, elsbeth ? h('p', { class: 'kb-elsbeth', role: 'status' }, `„${elsbeth}“ `, h('small', {}, BERATERIN.name)) : h('p', { 'data-kopf': true, tabindex: -1 }, lage),
      wahl ? auftritt && leer ? geh(false, da.length ? TISCH.zurueck : TISCH.allein) : h('button', { class: 'kb-verweis', 'data-merk': 'zum-tisch', onclick: () => { this.stuhl = null; this.b.neu(); } }, TISCH.antisch) : geh(auftritt, TISCH.zurueck),
      !wahl && !!k.sitzung && h('button', { class: 'kb-taste gelb', 'data-merk': 'sitzung', onclick: () => { this.vertagt = false; this.frischBis = performance.now() + SCHONFRIST_MS; this.b.neu(); } }, SITZUNG.titel),
      leer > 0 && (auftritt || wahl || !da.length) && h('button', { class: 'kb-taste gelb', 'data-merk': 'alle', onclick: this.bald(() => this.alle()) }, da.length ? TISCH.rest : TISCH.alle));
  }
}
