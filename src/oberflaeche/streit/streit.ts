import '../feldzug/feldzug.css';
import './streit.css';
import type { Kamera } from '../../ansicht/kamera';
import { KRIEGSWORTE } from '../../feldzugsicht';
import { STEINFELD, type Streitansicht, type Streitblattsicht, type Streitwahl } from '../../streitsicht';
import { gleiche, h } from '../buero/baustein';
import { druckwaechter, Schonfrist } from '../dom';
import { liesZettel, schreibZettel } from '../einstellungen';
import type { Leitstand } from '../leitstand';
import { steinblatt } from './stein';
import { streitblatt } from './streitblatt';
import { streitkarte } from './streitkarte';
import { streitzettel } from './streitzettel';

/** So lange zählt der zweite Klick eines Doppelklicks nicht auf einem frischen Blatt, und so lange steht ein Fehler da. */
const SCHONFRIST_MS = 700, FEHLER_MS = 6000;
/** Näher fährt die Kamera an den Wald nicht heran, und so viele Felder bleiben um seine Orte frei. */
const WALDNAH = 30, RAND = 1.5;
/** So viel Luft lassen Karte, Sprechblase und Gesichter links zusammen, in Pixeln */
const ENGER_RAND = 44;
const STUFEN: readonly Streitansicht['stufe'][] = ['ruhe', 'spannung', 'mobil', 'ultimatum'];

interface Kasten { e: HTMLElement; gedrueckt: () => boolean }
type Blick = Kamera['wohin'];
/** Wie die Karte links zuletzt dalag. Steht im Browser, nicht im Spielstand */
interface Merkzettel { startwert: number; stufe: Streitansicht['stufe']; klein: boolean }

/**
 * Der Streit, bevor geschossen wird: links eine kleine Karte, rechts höchstens ein Zettel oder Blatt, dazu der Stein am Fluss.
 * Gelesen wird nur `spiel.streit`, gehandelt nur über `leitstand.befiehl`. Den Krieg selbst zeigt `leitstand.krieg`.
 */
export class Streittafel {
  private a: Streitansicht | null = null; private q: Streitblattsicht | null = null;
  /** Für welche Frage das Folgende gilt. `gezeigt`: Sie ist durch die Schlange. `weg`: Du hast sie weggelegt */
  private fuer = ''; private gezeigt = false; private weg = false;
  private offen: 'zettel' | 'stein' | null = null;
  /** Gerade geht zu, was vorher offen lag. */
  private raeumt = false;
  /** `klein`: So willst du sie. `liegtKlein`: So liegt sie da, auch wenn nur der Platz fehlt */
  private klein = false; private liegtKlein = false;
  private fehler = { text: '', bis: 0 };
  /** So hoch ist die Karte gerade, und so hoch war sie zuletzt ganz aufgeklappt. */
  private hoch = 0; private gross = 0;
  /** `zuvor`: So stand die Kamera, bevor das Blatt aufging. `dorthin`: Dahin ist sie dafür gefahren */
  private zuvor: Blick | null = null; private dorthin: Blick | null = null; private lag = false;
  private readonly k = { karte: this.kasten(), zettel: this.kasten(), blatt: this.kasten(), stein: this.kasten() };
  private readonly frist = new Schonfrist(SCHONFRIST_MS);
  private readonly niedrig = matchMedia('(max-height: 800px)');

  constructor(private readonly leitstand: Leitstand) { leitstand.wurzel.append(...Object.values(this.k).map(k => k.e)); }
  /** Zwischen Drücken und Loslassen bleibt alles stehen, sonst ginge der Klick ins Leere. Was der Klick selbst auslöst, zeigt sich sofort. */
  private kasten(): Kasten {
    const e = h('section', { hidden: true }), haelt = druckwaechter(e); let geklickt = false;
    e.addEventListener('pointerdown', () => { geklickt = false; }, true); e.addEventListener('click', () => { geklickt = true; }, true);
    return { e, gedrueckt: () => !geklickt && haelt() };
  }

  /* ---------- Was der Leitstand wissen will ---------- */

  /** Ein Blatt hält die Uhr an: nach Regler und Einstellung, weggelegt nur noch das Ultimatum */
  get haelt(): boolean {
    const { spiel: { streit }, mitreden, einstellungen } = this.leitstand;
    return streit.haelt('wenig') || !this.weg && einstellungen.anhalten && streit.haelt(mitreden);
  }
  /** Rechts liegt ein Blatt. Dann bleibt alles andere draußen */
  get deckt(): boolean { return !!this.q && this.gezeigt && !this.weg; }
  /** Ein Blatt, der Zettel oder der Stein ist zu sehen. */
  get zeigt(): boolean { return this.deckt || !!this.offen; }
  /** Dasselbe Wort hinter dem Datum wie im Krieg */
  get uhr(): string { return this.haelt && !this.leitstand.lage.zeit.pause ? KRIEGSWORTE.leiste.steht : ''; }
  /** Nichts anderes liegt offen. */
  private get frei(): boolean { const l = this.leitstand; return !l.fensterOffen && !l.akte.offen && !l.menue.offen && !l.ende.offen && !l.buch.offen && !l.warum.wert && !l.bauTyp; }
  /** Auf niedrigen Schirmen reicht es links nicht für die große Karte und die Beraterin, mit großer Schrift auch nicht für eine lange Sprechblase. */
  private get eng(): boolean {
    if (!this.niedrig.matches) return false;
    const { wurzel } = this.leitstand, hoch = (name: string) => wurzel.querySelector<HTMLElement>(name)?.offsetHeight ?? 0;
    if (wurzel.querySelector('.berater:not([hidden]):not(.zu-klein)')) return true;
    return hoch('.kl-blase') > 0 && hoch('.kopf') + this.gross + hoch('.kl-blase') + hoch('.kl') + hoch('.zeitleiste') + ENGER_RAND > innerHeight;
  }

  vergiss(): void {
    this.a = this.q = this.offen = this.zuvor = this.dorthin = null; this.fuer = ''; this.gezeigt = this.weg = this.klein = this.lag = false; this.fehler.bis = 0;
    for (const { e } of Object.values(this.k)) { e.hidden = true; e.replaceChildren(); }
    document.body.classList.toggle('streitfrage', false); this.machePlatz();
  }

  /* ---------- Anzeigen ---------- */

  aktualisiere(): void {
    const { leitstand: l } = this, { spiel: { streit }, lage } = l, a = lage.ende ? null : streit.ansicht(), q = a && streit.blatt(), { frei } = this;
    this.stelleKarte(a, q);
    this.a = a; this.q = q;
    this.nimmFrage(q, frei);
    // Wer sich etwas anderem zuwendet, hat das Blatt weggelegt.
    if (!this.raeumt) {
      if (this.deckt && (l.bauTyp || l.schautHin || l.akte.offen)) this.weg = true;
      if (this.offen && (this.deckt || !frei || l.schautHin || !(this.offen === 'stein' ? streit.stein() : a))) this.offen = null;
    }
    this.zeichne();
    document.body.classList.toggle('streitfrage', this.deckt);
    this.machePlatz();
    this.macheLuecke();
  }

  /** Offen, bis die erste Frage beantwortet ist, danach klein. Wird er ernster, geht sie wieder auf. Was du selbst einstellst, gilt bis dahin, auch nach dem Laden. */
  private stelleKarte(a: Streitansicht | null, q: Streitblattsicht | null): void {
    if (!a) return;
    const { startwert } = this.leitstand.lage, war = this.a, erste = q?.id === 'zwischenland', { stufe } = a;
    if (!war) { const z = liesZettel<Merkzettel | null>('streitkarte', null); this.klein = !erste && (z?.startwert === startwert && z.stufe === stufe ? z.klein : stufe === 'ruhe'); return; }
    const vorher = this.klein;
    if (war.stufe !== stufe) this.klein = !erste && STUFEN.indexOf(stufe) < STUFEN.indexOf(war.stufe); else if (this.q?.id === 'zwischenland' && !erste) this.klein = true;
    if (war.stufe !== stufe || this.klein !== vorher) this.merke(stufe);
  }
  private merke(stufe: Streitansicht['stufe']): void { schreibZettel('streitkarte', { startwert: this.leitstand.lage.startwert, stufe, klein: this.klein } satisfies Merkzettel); }

  /** Eine neue Frage stellt sich an. Hereinlassen muss sie die Schlange, sonst lägen zwei Blätter da. */
  private nimmFrage(q: Streitblattsicht | null, frei: boolean): void {
    const fuer = q?.id ?? '', { schlange, lage } = this.leitstand;
    if (fuer !== this.fuer) { this.fuer = fuer; this.gezeigt = this.weg = false; }
    if (q && !this.gezeigt && !this.weg && frei && schlange.bitte('krieg', `streit:${fuer}`, lage.zeit.monat) === 'ja') this.legeVor();
  }
  /** Zettel und Auskunft gehen vorher zu, sonst schlösse Esc zuerst, was darunter niemand sieht. */
  private legeVor(): void { this.gezeigt = true; this.weg = false; this.offen = null; this.leitstand.auswahl = 0; this.leitstand.werkwahl = null; this.frist.beginne(); this.fasse(this.k.blatt.e); }

  private zeichne(): void {
    const { a, q, k, leitstand: l } = this, { eng } = this, fehler = performance.now() < this.fehler.bis ? this.fehler.text : '', stein = this.offen === 'stein' ? l.spiel.streit.stein() : null;
    const zeige = ({ e, gedrueckt }: Kasten, neu: HTMLElement | null): void => {
      if (gedrueckt()) return;
      if (neu) { gleiche(e, neu); return; }
      if (e.hidden) return;
      const hier = e.contains(document.activeElement); e.hidden = true; e.replaceChildren();
      // Mit der Tastatur geht es auf der Karte links weiter, und die Leertaste heißt dort Pause.
      if (hier) l.fangeFokus(k.karte.e.querySelector<HTMLElement>('.streitauf') ?? undefined);
    };
    this.liegtKlein = this.klein || eng;
    zeige(k.karte, a && streitkarte(a, this.liegtKlein, eng, this.weg && this.haelt, { auf: () => { if (this.offen === 'zettel') this.zu(); else this.oeffne(); }, klappe: () => { this.klein = !this.klein; this.merke(a.stufe); l.zeigeAn(); } }));
    zeige(k.zettel, a && this.offen === 'zettel' ? streitzettel(a, fehler, { waehle: w => this.tue(w), blatt: () => this.oeffne(), zeige: () => this.zeigeWald(k.zettel.e), zu: () => { this.zu(); } }) : null);
    zeige(k.blatt, q && this.deckt ? streitblatt(q, this.haelt, fehler, { waehle: w => this.antworte(w), spaeter: () => { this.zu(); } }) : null);
    zeige(k.stein, stein && steinblatt(stein, () => { this.zu(); }));
  }

  /** So hoch ist die Karte. Meldungen und Beraterin rücken darunter. */
  private machePlatz(): void {
    const { e } = this.k.karte, hoch = e.hidden ? 0 : e.offsetHeight + 10; if (hoch && !this.liegtKlein) this.gross = e.offsetHeight; if (hoch === this.hoch) return;
    this.hoch = hoch; document.documentElement.style.setProperty('--streit', `${hoch}px`);
  }

  /* ---------- Kamera ---------- */

  /** Seine Orte in die Lücke zwischen Karte und Papier, so wie sie gerade daliegen */
  private zeigeWald(papier: HTMLElement): void {
    const { kamera: k, ruhig, wurzel, spiel } = this.leitstand, orte = spiel.krieg.bild()?.orte.filter(o => o.wer === 'die').map(o => o.ort) ?? []; if (!orte.length) return;
    const xs = orte.map(o => o[0]), ys = orte.map(o => o[1]), x0 = Math.min(...xs) - RAND, x1 = Math.max(...xs) + RAND, y0 = Math.min(...ys) - RAND, y1 = Math.max(...ys) + RAND, { e: karte } = this.k.karte;
    const kopf = wurzel.querySelector<HTMLElement>('.kopf')!.offsetHeight, leiste = 4 * parseFloat(getComputedStyle(document.documentElement).fontSize), bau = this.deckt ? null : wurzel.querySelector<HTMLElement>('.bau'), unten = bau ? Math.max(leiste, k.hoehe - bau.offsetTop) : leiste, links = karte.offsetLeft + karte.offsetWidth, rechts = k.breite - papier.offsetLeft;
    const je = k.massstab * k.entfernung, m = Math.min((k.breite - links - rechts) / (x1 - x0), (k.hoehe - kopf - unten) / (y1 - y0), je / WALDNAH); if (m <= 0) return;
    k.fahreZu((x0 + x1) / 2 + (rechts - links) / 2 / m, (y0 + y1) / 2 - (kopf - unten) / 2 / m, je / m, ruhig.matches);
  }
  /** Steht für ein Blatt die Uhr, rückt der Wald in die Lücke daneben, und danach geht es zurück. Hast du die Karte inzwischen selbst bewegt, bleibt sie, wo sie ist. Beginnt der Krieg, fährt der. */
  private macheLuecke(): void {
    const { kamera: k, ruhig, krieg } = this.leitstand, liegt = this.deckt, { wohin } = k;
    if (liegt && !this.lag && this.haelt) { this.zuvor = wohin; this.zeigeWald(this.k.blatt.e); this.dorthin = k.wohin; }
    else if (!liegt && this.lag) {
      if (this.zuvor && !krieg.an && (['x', 'y', 'entfernung'] as const).every(a => Math.abs(wohin[a] - this.dorthin![a]) < 0.1)) k.fahreZu(this.zuvor.x, this.zuvor.y, this.zuvor.entfernung, ruhig.matches);
      this.zuvor = this.dorthin = null;
    }
    this.lag = liegt;
  }

  /* ---------- Bedienen ---------- */

  private tue(w: Streitwahl): boolean {
    const { leitstand: l } = this, e = l.befiehl({ art: 'krieg', befehl: w.befehl });
    this.fehler = e.ok ? { text: '', bis: 0 } : { text: e.grund, bis: performance.now() + FEHLER_MS };
    l.zeigeAn();
    return e.ok;
  }
  private antworte(w: Streitwahl): void { if (!this.frist.gilt && !w.grund && this.tue(w)) this.leitstand.schlange.ruhe(); }
  /** Ein Blatt nimmt die Tastatur nur, wenn sie niemand hat oder das Spiel sie selbst abgelegt hat. Was du selbst aufschlägst, nimmt sie immer. */
  private fasse(e: HTMLElement, sicher = false): void { requestAnimationFrame(() => { const hat = document.activeElement; if (!e.hidden && (sicher || !hat || hat === document.body || !hat.isConnected || hat === this.leitstand.gefangen)) e.focus({ preventScroll: true }); }); }
  /** Legt Blatt, Zettel oder Stein auf. Was sonst offen liegt, geht dabei zu, und solange es zugeht, schiebt sich nichts anderes dazwischen. */
  private schlageAuf(was: 'blatt' | 'zettel' | 'stein'): void {
    const l = this.leitstand, liege = (): void => { if (was !== 'blatt') { this.offen = was; return; } this.q = l.spiel.streit.blatt(); this.fuer = this.q!.id; this.gezeigt = true; this.weg = false; this.offen = null; };
    this.raeumt = true; liege();
    if (l.akte.offen) l.akte.verschiebe();
    if (l.staat.offen) l.schalteStaat(false); if (l.markt.offen) l.schalteHandel(false); if (l.lagekarte.gross) l.schalteKarte(false); if (l.stimmung) l.schalteStimmung(false);
    if (l.bauTyp) l.waehleBau(null); if (l.warum.wert) l.warum.zeige(null); if (l.leiste.offen) l.leiste.oeffne(null);
    l.waehle(0);
    this.raeumt = false; if (was === 'blatt') this.frist.beginne();
    l.schlange.ruhe(); l.zeigeAn(); this.fasse(this.k[was].e, true);
  }
  /** Schlägt den Zettel auf, oder das Blatt, wenn eines wartet */
  oeffne(): void { const { lage, spiel: { streit } } = this.leitstand; if (!lage.ende && streit.ansicht()) this.schlageAuf(streit.blatt() ? 'blatt' : 'zettel'); }
  /** Der Stein am Fluss bei Dreiwasser, sobald es einen gibt */
  zeigeStein(): void { if (this.leitstand.spiel.streit.stein()) this.schlageAuf('stein'); }

  /* ---------- Maus und Tasten ---------- */

  /** Was hier auf der Karte liegt: einer seiner Orte, solange gestritten wird, oder der Stein */
  private treffer(x: number, y: number): 'zettel' | 'stein' | null {
    const { bauTyp, stimmung, krieg, spiel, schwebt, buehne, karte } = this.leitstand; if (bauTyp || stimmung || krieg.an) return null;
    // Seine Spitze steht vor dem Feld dahinter, sein Sockel reicht ins Feld davor.
    if ([-1, 0, 1].some(d => schwebt === STEINFELD + d * karte.breite) && !karte.bebaut[schwebt] && spiel.streit.stein()) return 'stein';
    const ort = this.a ? buehne.kriegUnter(x, y)?.ort ?? spiel.krieg.ortBei(schwebt) : -1;
    return ort >= 0 && spiel.krieg.bild()?.orte[ort].wer === 'die' ? 'zettel' : null;
  }
  unter(x: number, y: number): boolean { return !this.deckt && !!this.treffer(x, y); }
  /** `true`: Klick oder Taste hat dem Streit gegolten. Solange ein Blatt daliegt, gilt nur das. */
  klick(x: number, y: number): boolean {
    if (this.deckt) return true;
    const was = this.treffer(x, y);
    if (was === 'stein') this.zeigeStein(); else if (was) this.oeffne(); else this.offen = null;
    return !!was;
  }
  /** Rechte Taste: Zettel oder Stein gehen zu, ein Blatt bleibt liegen. */
  rechts(): boolean { return !this.deckt && this.zu(); }
  taste(e: KeyboardEvent): boolean {
    const i = ['1', '2', '3'].indexOf(e.key); if (i < 0 || !this.deckt || !this.frei) return false;
    const w = this.q!.wahl[i]; if (w) this.antworte(w);
    e.preventDefault(); return true;
  }
  /** Schließt, was gerade obenauf liegt. `false`: Es gab nichts. */
  zu(): boolean {
    if (!this.zeigt) return false;
    if (this.deckt) { this.weg = true; this.leitstand.schlange.ruhe(); } else this.offen = null;
    this.leitstand.zeigeAn();
    return true;
  }
}
