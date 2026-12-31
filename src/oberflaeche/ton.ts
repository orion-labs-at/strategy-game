import { Anlage } from '../klang/anlage';
import type { Geraeusch } from '../klang/geraeusche';
import { klangZumBefehl, klangZurMeldung, musikZu, STILL, umgebungZu, wichtigstes, type Umgebung } from '../klang/lage';
import { fuelleLager } from '../klang/instrumente';
import type { Lage } from '../klang/stuecke';
import type { Befehl, Ergebnis } from '../schnittstelle';
import { alle, el } from './dom';
import type { Leitstand } from './leitstand';

/** So lange muss eine neue Lage anhalten, bevor die Musik ihr folgt. Sonst springt sie an der Grenze hin und her. */
const BEDENKZEIT = 6000;
/** Kirchenglocken höchstens an jedem siebten Morgen und nie in ein Stück hinein. */
const SONNTAG = 7;
/** Kam eine Sache gerade als Eilmeldung oder Streik, klopft es so lange nicht noch einmal dafür. */
const EBEN = 2000;

/** Hört dem Spiel zu und sagt der Tonanlage, was zu hören ist. Ändert nie etwas an der Partie. */
export class Ton {
  private anlage: Anlage | null = null;
  private letzte = -1;
  private fragen = -1;
  private zeitung = false;
  private buero = false;
  private startete = false;
  private nachts = false;
  private morgen = 0;
  /** Seit wann die Lage so ist. 0 heißt: noch keine, die nächste gilt sofort. */
  private stimmung: { stueck: Lage; seit: number } = { stueck: 'aufbau', seit: 0 };
  /** Solange ein Gefecht läuft, zählt nur, was es selbst sagt. */
  private schlacht: { lage: Lage; umgebung: Umgebung } | null = null;
  private alarm = -Infinity;
  /** Neue Partie oder frisch angeschaltet: beim nächsten Mal gleich umsehen */
  private frisch = true;
  private readonly umsehen = alle(500);
  private readonly hinweis = el('p', { class: 'tonhinweis', role: 'status', hidden: true });
  private verschwindet = 0;

  constructor(private readonly leitstand: Leitstand) {
    document.body.append(this.hinweis);
    // Browser erlauben Ton erst nach der ersten Berührung. Beim Finger zählt erst das Loslassen.
    for (const e of ['pointerdown', 'pointerup', 'keydown'] as const) addEventListener(e, () => this.starte(), { capture: true });
    addEventListener('click', e => { const b = (e.target as Element | null)?.closest?.('button, select, input'); if (b) this.spiele('klick'); }, { capture: true });
    document.addEventListener('visibilitychange', () => { const c = this.anlage?.ctx as AudioContext | undefined; if (document.hidden) void c?.suspend(); else if (this.laut) void c?.resume(); });
    // Eigener Takt, damit ein ruckelndes Bild die Musik nicht stolpern lässt.
    const lager = fuelleLager();
    setInterval(() => { if (this.laut) lager.next(); if (this.klingt) this.anlage!.plane(); }, 120);
  }

  private get laut(): boolean { const e = this.leitstand.einstellungen; return !e.stumm && e.musik + e.geraeusche > 0; }
  private get klingt(): boolean { return this.laut && this.anlage?.ctx.state === 'running'; }

  private starte(): void {
    // Esc und Umschalt gelten im Browser nicht als Berührung. Ein Versuch davor füllt nur die Konsole mit Warnungen.
    if (!this.laut || navigator.userActivation?.hasBeenActive === false) return;
    if (!this.anlage) {
      try { this.anlage = new Anlage(new AudioContext({ latencyHint: 'balanced' })); } catch { return; }
      this.frisch = true;
      this.stelle();
      this.folgeSchlacht();
    }
    const c = this.anlage.ctx as AudioContext;
    if (c.state === 'suspended' && !document.hidden) void c.resume();
  }

  /** Neue Lautstärke aus den Einstellungen. Wer den Ton dort erst anstellt, hört ihn sofort. */
  stelle(): void {
    if (!this.anlage && this.laut) { this.starte(); return; }
    const { musik, geraeusche, spielweise, stumm } = this.leitstand.einstellungen, c = this.anlage?.ctx as AudioContext | undefined;
    this.anlage?.stelle(stumm ? 0 : musik, stumm ? 0 : geraeusche, spielweise);
    if (c && !this.laut) setTimeout(() => { if (!this.laut) void c.suspend(); }, 400); else if (c) void c.resume();
  }

  /** Taste L. Der Hinweis zeigt, was gilt, denn Stille allein sagt nichts. */
  schalte(): void {
    const { einstellungen: e, menue } = this.leitstand, stumm = this.laut, warAus = e.musik + e.geraeusche === 0;
    this.leitstand.stelleEin(warAus ? { stumm: false, musik: 1, geraeusche: 2 } : { stumm });
    menue.erneuere();
    this.hinweis.textContent = stumm ? 'Ton aus. Mit L geht er wieder an.' : warAus ? 'Ton an, Musik leise, Geräusche mittel' : 'Ton an';
    // Ein offenes Fenster liegt über allem anderen, dann gehört der Hinweis hinein.
    (document.querySelector('dialog[open]') ?? document.body).append(this.hinweis);
    this.hinweis.hidden = false;
    clearTimeout(this.verschwindet);
    this.verschwindet = window.setTimeout(() => { this.hinweis.hidden = true; }, 1800);
  }

  /** `seite` geht von -1 links bis 1 rechts, `fern` von 0 nah bis 1 weit weg */
  spiele(was: Geraeusch, wo: { laut?: number; seite?: number; fern?: number } = {}): void { if (this.klingt) this.anlage!.spiele(was, wo); }

  /**
   * Für das Gefecht: was die Kapelle spielt und was ringsum zu hören ist, etwa `gefecht('gefecht', { panzer: 0.6 })`.
   * null gibt den Ton an das Land zurück. Darf in jedem Bild gerufen werden, gehandelt wird höchstens zweimal in der Sekunde.
   */
  gefecht(lage: 'gefecht' | 'nachdemgefecht' | null, umgebung: Partial<Umgebung> = {}): void {
    const neu = lage !== (this.schlacht?.lage ?? null);
    if (neu && !lage) { this.stimmung.seit = 0; this.frisch = true; }
    this.schlacht = lage && { lage, umgebung: { ...STILL, wind: 0.2, ...umgebung } };
    if (lage && this.umsehen(neu)) this.folgeSchlacht();
  }
  private folgeSchlacht(): void { if (this.schlacht) { this.anlage?.wuensche(this.schlacht.lage); this.anlage?.umgib(this.schlacht.umgebung); } }

  zuBefehl(b: Befehl, e: Ergebnis): void { const k = klangZumBefehl(b.art, e.ok); if (k) this.spiele(k); }

  /** Neue oder geladene Partie: Alte Meldungen klingen nicht noch einmal. */
  vergiss(): void { this.letzte = this.fragen = -1; this.nachts = false; this.morgen = 0; this.stimmung.seit = 0; this.frisch = true; }

  aktualisiere(): void {
    if (this.schlacht) { this.letzte = this.fragen = -1; return; }
    this.hoereMeldungen();
    this.hoereFenster();
    if (!this.umsehen(this.frisch)) return;
    this.frisch = false;
    this.hoereFragen();
    if (!this.anlage) return;
    const { leitstand } = this, { lage, kamera, buehne } = leitstand, jetzt = performance.now(), start = leitstand.menue.offen && leitstand.menue.amStart;
    const stueck = start ? 'aufbau' : leitstand.krieg.musik ?? musikZu(lage.staat, leitstand.spiel.ampel(), buehne.nacht);
    // Auf dem Startbildschirm zählt die Lage noch nicht. Danach gilt sie sofort und nicht erst nach der Bedenkzeit.
    if (start) { this.anlage.fangNeuAn(stueck); this.stimmung.seit = 0; }
    // Nach der Wahl liegt die nächste weit weg. Ohne diese Zeile schlüge die Musik mitten in der Auszählung ins Heitere um, auch bei einer Abwahl.
    else if (leitstand.ende.offen && this.stimmung.seit) { /* bleibt, wie sie war, bis das Fenster zugeht */ }
    else if (stueck !== this.stimmung.stueck || !this.stimmung.seit) { if (!this.stimmung.seit) this.anlage.fangNeuAn(stueck); this.stimmung = { stueck, seit: jetzt }; }
    else if (jetzt - this.stimmung.seit > BEDENKZEIT) this.anlage.wuensche(stueck);
    // Im Büro und am Wahlabend bleibt das Land draußen vor dem Fenster.
    this.anlage.umgib(leitstand.verdeckt || leitstand.menue.offen || leitstand.ende.offen ? { ...STILL, wind: 0.12 } : umgebungZu(lage, { x: kamera.x, y: kamera.y, entfernung: kamera.entfernung, weite: kamera.weite }, buehne.nacht, buehne.demonstranten));
    this.laeute();
  }

  private hoereMeldungen(): void {
    const { lage: { meldungen }, ende } = this.leitstand, bis = meldungen.at(-1)?.nr ?? 0;
    // Wahlabend und Abschied haben ihre eigenen Klänge. Die Meldung wüsste das Ergebnis vor der Auszählung.
    if (this.letzte < 0 || bis < this.letzte || ende.offen) { this.letzte = bis; return; }
    if (bis === this.letzte) return;
    const was = wichtigstes(meldungen.filter(m => m.nr > this.letzte).map(klangZurMeldung));
    this.letzte = bis;
    if (!was) return;
    if (was === 'eilmeldung' || was === 'streik') this.alarm = performance.now();
    this.spiele(was);
  }

  private hoereFragen(): void {
    const { leitstand } = this;
    // Während des Raketenstarts ist auch von der Akte nichts zu sehen. Sie klopft danach.
    if (leitstand.menue.offen || leitstand.ende.offen || leitstand.schautZu) return;
    const fragen = leitstand.offeneFragen().length;
    if (this.fragen >= 0 && fragen > this.fragen && performance.now() - this.alarm > EBEN) this.spiele('klopfen');
    this.fragen = fragen;
  }

  private hoereFenster(): void {
    // Am Wahlabend liegt die Zeitung unsichtbar hinter dem Fenster. Sie raschelt erst, wenn sie danach noch daliegt.
    const { leitstand } = this, zeitung = !leitstand.ende.offen && !!leitstand.wurzel.querySelector('.titelblatt:not([hidden])'), buero = leitstand.staat.offen || leitstand.markt.offen || leitstand.welt.offen, startet = leitstand.buehne.startBeginnt;
    if (zeitung && !this.zeitung) this.spiele('zeitung');
    if (buero !== this.buero) this.spiele('papier');
    if (startet && !this.startete) this.spiele('rakete');
    this.zeitung = zeitung; this.buero = buero; this.startete = startet;
  }

  /** Nach einer ruhigen Nacht läuten morgens die Glocken, wenn das Land hinter dir steht und eine Stadt in der Nähe ist. */
  private laeute(): void {
    const { leitstand } = this, { nacht } = leitstand.buehne, { staat, gebaeude } = leitstand.lage, k = leitstand.kamera;
    if (nacht > 0.6) this.nachts = true;
    if (!this.nachts || nacht > 0.25) return;
    this.nachts = false;
    const nah = gebaeude.some(g => (g.typ === 'sitz' || g.typ === 'stadtkern') && Math.hypot(g.x - k.x, g.y - k.y) < 5 + k.entfernung * 0.25);
    if (++this.morgen < SONNTAG || !nah || leitstand.verdeckt || staat.zustimmung < 50 || staat.unruhe || !leitstand.laeuft || this.anlage?.spielt) return;
    this.morgen = 0;
    this.spiele('glocken');
  }
}
