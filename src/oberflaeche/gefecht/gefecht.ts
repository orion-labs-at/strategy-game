import './gefecht.css';
import { miss, neueMessung, type Grafikstufe } from '../../ansicht/grafikstufen';
import { Schlachtbuehne, type Schlachtauftrag } from '../../ansicht/schlacht/schlachtbuehne';
import type { Geraeusch } from '../../klang/geraeusche';
import { anlaesse, menuetexte, schlussbericht, verbandsansichten, type Befehlsart, type Ereignis, type Punkt, type Seite } from '../../schlachtsicht';
import { h } from '../buero/baustein';
import { alle } from '../dom';
import type { Leitstand } from '../leitstand';
import { Blatt } from './blatt';
import type { Einsatz } from './einsatz';
import { richteEingabeEin, type Handlung } from './eingabe';
import { Funktisch } from './funk';
import { funkklang, jubelt, Klangwahl } from './geraeusch';
import { Gefechtslauf, type Antwort, type Zielprobe } from './lauf';
import { Leisten } from './leiste';
import { brennpunkt, setzeEin } from './rat';
import { RAT } from './texte';

type Treffer = ReturnType<Schlachtbuehne['treffer']>;
/** Schriftgröße für die Schilder im Bild, passend zu den drei Stufen der Einstellungen */
const SCHRIFT = { 1: 1, 2: 1.07, 3: 1.15 };
/** Bildpunkte je Sekunde beim Schieben mit Tasten, wie in der Partie */
const SCHIEBEN = 950;
/** Führt der General, sieht die Kamera von selbst hin: höchstens alle so viele Sekunden, nie nach einem eigenen Griff und nur, wenn es weit genug weg ist (Felder) */
const REGIE = { abstand: 7, nachGriff: 15, weit: 9 };
/** Sekunden vom letzten Schuss bis zum Manöverbericht */
const NACHHALL = 1.6;
/** So oft erfährt der Feldzug den Stand, in Sekunden des Gefechts. Wer die Seite schließt, hat bis dahin verloren, was verloren ist. */
const MELDET = 30;
const weit = (a: Punkt, b: Punkt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Ein offenes Gefecht: hält Lauf, Bild, Anzeigen, Eingabe und Ton zusammen. Die Regeln kennt nur `schlachtsicht`. */
export class Gefecht {
  readonly lauf: Gefechtslauf;
  readonly titel: string;
  readonly wurzel = h('div', { class: 'gefecht' });
  readonly feld = h('div', { class: 'gfeld' });
  readonly leisten: Leisten;
  readonly funk = new Funktisch();
  buehne: Schlachtbuehne;
  maus: { x: number; y: number } | null = null;
  richtung: Punkt = [0, 0];
  zieht: 'pfeil' | 'verband' | 'barrikade' | null = null;
  rahmen: [number, number, number, number] | null = null;
  probe: Zielprobe | null = null;
  /** Befehlsknopf unter der Maus oder mit dem Fokus */
  deutet = '';
  private probeFuer = '';
  private platzFuer = '';
  private platz: ReturnType<Gefechtslauf['platzBei']> | null = null;
  private readonly blatt: Blatt;
  private readonly klang = new Klangwahl();
  private readonly ende = new AbortController();
  private readonly anzeigen = alle(100);
  private messung;
  private schrift: number;
  private griff = -Infinity;
  private regie = 0;
  private nachhall = 0;
  private uhr = 0;
  /** Wann der Einsatz zuletzt etwas gehört hat */
  private gemeldet = 0;

  constructor(private readonly leitstand: Leitstand, wir: Seite, startwert: number, readonly einsatz: Einsatz | null = null) {
    this.lauf = new Gefechtslauf(startwert, wir, einsatz?.auftrag);
    this.titel = menuetexte(this.lauf.k).titel;
    this.wurzel.append(this.feld);
    document.body.append(this.wurzel);
    this.messung = neueMessung(this.wunsch() ?? leitstand.buehne.stufe);
    this.schrift = leitstand.einstellungen.schrift;
    try { this.buehne = this.baue(); } catch (fehler) { this.wurzel.remove(); throw fehler; }
    this.leisten = new Leisten(this);
    this.blatt = new Blatt(this);
    richteEingabeEin(this, this.ende.signal);
    addEventListener('resize', () => this.buehne.groesse(), { signal: this.ende.signal });
    if (einsatz) this.haengeAn(einsatz, this.ende.signal);
    this.zeigeAn();
    this.blatt.zeigeBesprechung();
  }

  get stufe(): Grafikstufe { return this.messung.stufe; }
  /** Ein Blatt oder das Menü liegt darüber. Dann greifen weder Maus noch Tasten. */
  get gesperrt(): boolean { return this.blatt.offen || this.leitstand.menue.offen; }
  private get ruhig(): boolean { return this.leitstand.ruhig.matches || this.leitstand.einstellungen.ruhig; }

  /** Verschwindet die Seite, geht der Stand noch hinaus. Wer mitten im Kampf schließen will, wird vorher gefragt. */
  private haengeAn(e: Einsatz, signal: AbortSignal): void {
    const melde = (): void => e.melde(this.lauf.k);
    document.addEventListener('visibilitychange', () => { if (document.hidden) melde(); }, { signal });
    addEventListener('pagehide', melde, { signal });
    addEventListener('beforeunload', x => { if (this.lauf.phase === 'gefecht') x.preventDefault(); }, { signal });
  }

  /* ---------- Bild ---------- */

  private wunsch(): Grafikstufe | null { const { grafik } = this.leitstand.einstellungen; return grafik === 'auto' ? null : grafik; }
  private baue(): Schlachtbuehne { return new Schlachtbuehne(this.feld, this.lauf.k, this.lauf.wir, { grafik: this.stufe, tagnacht: this.leitstand.einstellungen.tagnacht, schrift: SCHRIFT[this.leitstand.einstellungen.schrift] }); }
  /** Neue Grafikstufe oder Schriftgröße: Das Bild entsteht neu, der Blick bleibt, wo er war. */
  stelle(): void {
    const { schrift } = this.leitstand.einstellungen, stufe = this.wunsch() ?? this.stufe;
    if (stufe === this.stufe && schrift === this.schrift) return;
    if (stufe !== this.stufe) this.messung = neueMessung(stufe);
    this.schrift = schrift;
    this.baueNeu();
  }
  private baueNeu(): void {
    const hier = this.mitte();
    this.buehne.weg();
    this.buehne = this.baue();
    this.buehne.blick.fahreZu(hier, true);
  }

  bild(t: number, vergangen: number): void {
    const { lauf, buehne, leitstand } = this, steht = this.gesperrt || lauf.steht, ruhig = this.ruhig;
    this.uhr = t / 1000;
    if (!this.gesperrt && (this.richtung[0] || this.richtung[1])) { buehne.blick.schiebe(this.richtung[0] * SCHIEBEN * vergangen, this.richtung[1] * SCHIEBEN * vergangen); this.gelenkt(); }
    if (!steht) {
      lauf.vergehe(vergangen, liste => this.erlebe(liste));
      if (this.einsatz && lauf.sekunden - this.gemeldet >= MELDET) { this.gemeldet = lauf.sekunden; this.einsatz.melde(lauf.k); }
      const neu = this.funk.vergehe(vergangen);
      if (neu) { leitstand.ton.spiele(funkklang(neu.art)); if (neu.wo) this.schaueZu(neu.wo); }
      else this.schaueZu();
    }
    // Was entschieden ist, steht sofort im Feldzug, nicht erst nach dem letzten Blick.
    if (lauf.phase === 'ende') this.einsatz?.schliesse(lauf.k);
    if (!this.gesperrt) this.pruefePhase(vergangen);
    this.zieleNeu();
    leitstand.ton.gefecht(lauf.phase === 'gefecht' ? 'gefecht' : lauf.phase === 'ende' ? 'nachdemgefecht' : null, { panzer: steht ? 0 : this.kettenlaerm() });
    this.buehne.zeichne(this.auftrag(ruhig));
    this.leisten.folge(this.zieht && this.platz && !this.platz.geht ? this.platz.grund : '');
    if (this.anzeigen()) this.leisten.zeige();
    if (leitstand.einstellungen.grafik === 'auto' && !this.gesperrt) { const m = miss(this.messung, vergangen), tiefer = m.stufe !== this.messung.stufe; this.messung = m; if (tiefer) this.baueNeu(); }
  }
  /** Frage am Wendepunkt und Manöverbericht. Bei der Frage zeigt das Bild, worum es geht, und der Zettel liegt darunter. Der Bericht wartet einen Augenblick, bis der letzte Schuss verhallt ist. */
  private pruefePhase(vergangen: number): void {
    const { lauf } = this;
    if (lauf.phase === 'ende') { this.nachhall += vergangen; if (this.nachhall < NACHHALL) return; this.zieht = this.rahmen = null; this.leisten.zeige(); this.schlussklang(); this.blatt.zeigeAuswertung(); return; }
    const f = lauf.frage;
    if (f) { this.zieht = this.rahmen = null; lauf.brichAb(); this.leisten.zeige(); this.fahreZu(f.art === 'sprengen' && lauf.stadt.kopf || lauf.stadt.kern); this.leitstand.ton.spiele('pfiff'); this.blatt.zeigeFrage(f); }
  }
  private auftrag(ruhig: boolean): Schlachtauftrag {
    const { lauf, maus, zieht, platz } = this, { phase } = lauf, t = maus && !this.gesperrt ? this.buehne.treffer(maus.x, maus.y) : null, stellt = phase === 'aufstellung' && (zieht === 'verband' || zieht === 'barrikade' || lauf.marke >= 0);
    const stelle = stellt && lauf.barrikade >= 0 ? lauf.stelleBei(lauf.marke >= 0 ? lauf.marke : t?.feld ?? -1) : t?.stelle ?? -1;
    this.feld.classList.toggle('zielt', !!lauf.befehl || zieht === 'pfeil');
    this.feld.classList.toggle('trifft', t?.verband != null && !lauf.befehl);
    return {
      schlacht: lauf.k, wir: lauf.wir, rest: lauf.rest, sekunden: lauf.sekunden, uhr: ruhig ? 2 : this.uhr, auswahl: lauf.auswahl, ruhig, rahmen: this.rahmen, belegt: this.leisten.belegt,
      zeiger: t || stelle >= 0 ? { verband: stellt ? undefined : t?.verband ?? undefined, stelle: phase === 'aufstellung' && lauf.wir && stelle >= 0 ? stelle : undefined, feld: t?.feld ?? undefined } : null,
      pfeil: this.probe?.pfeil ?? null, vorhaben: phase === 'aufstellung' ? lauf.planwege() : this.probe ? [] : [lauf.planpfeil()], zeigt: phase === 'aufstellung' ? 'aufstellung' : phase !== 'gefecht' || !lauf.befehl && zieht !== 'pfeil' ? null : lauf.befehl === 'unterstuetzen' || !lauf.befehl && lauf.hatRohre() ? 'reichweite' : 'deckung',
      zieht: stellt && platz && lauf.auswahl.length === 1 ? { nr: lauf.auswahl[0], feld: platz.feld, geht: platz.geht } : null,
    };
  }
  /** Pfeil und Einrasten nur dann neu rechnen, wenn sich Ziel, Auswahl oder Lage geändert haben */
  private zieleNeu(): void {
    const { lauf, maus, zieht } = this, frei = !this.gesperrt, unter = maus && frei && (zieht || lauf.befehl) ? this.zielfeld(this.buehne.treffer(maus.x, maus.y)) : null;
    const ziel = frei && lauf.phase === 'gefecht' && (lauf.befehl || zieht === 'pfeil') ? lauf.marke >= 0 ? lauf.marke : unter : null, heim = frei && ziel === null && !zieht && !lauf.befehl && this.deutet === 'zurueck', fuer = ziel === null && !heim ? '' : `${lauf.befehl}:${ziel}:${lauf.auswahl}:${lauf.k.takt >> 1}`;
    if (fuer !== this.probeFuer) { this.probeFuer = fuer; this.probe = heim ? lauf.rueckwege() : ziel === null ? null : lauf.probe(ziel); }
    const ort = frei && lauf.phase === 'aufstellung' && lauf.auswahl.length === 1 ? lauf.marke >= 0 ? lauf.marke : zieht === 'verband' ? unter : null : null, platzFuer = ort === null ? '' : `${lauf.auswahl[0]}:${ort}`;
    if (platzFuer !== this.platzFuer) { this.platzFuer = platzFuer; this.platz = ort === null ? null : lauf.platzBei(lauf.auswahl[0], ort); }
  }

  /* ---------- Blick ---------- */

  private mitte(): Punkt { const e = this.buehne.blick.ausschnitt(), n = e.length || 1; return this.buehne.treffer(this.feld.clientWidth / 2, this.feld.clientHeight / 2).ort ?? [e.reduce((s, p) => s + p[0], 0) / n, e.reduce((s, p) => s + p[1], 0) / n]; }
  /** Eine Richtung auf dem Schirm in Feldern der Stadt, so wie die Kamera gerade steht */
  imFeld([x, y]: Punkt): Punkt {
    const b = this.feld.clientWidth / 2, t = this.feld.clientHeight / 2, a = this.buehne.treffer(b, t).ort, z = this.buehne.treffer(b + x * 90, t + y * 90).ort, vorn = this.lauf.wir ? 1 : -1;
    if (!a || !z || weit(a, z) < 0.01) return [x * vorn, y * vorn];
    return [(z[0] - a[0]) / weit(a, z), (z[1] - a[1]) / weit(a, z)];
  }
  /** Der Spieler hat selbst geschoben, gedreht oder gezoomt. Die Regie hält sich eine Weile zurück. */
  gelenkt(): void { this.griff = this.uhr; }
  fahreZu(ort: Punkt, nah = false): void { this.gelenkt(); this.buehne.blick.fahreZu(ort, this.ruhig, nah); }
  /** Wandert die Marke aus dem Bild, kommt die Kamera nach. */
  folgeMarke(): void { if (this.lauf.marke >= 0) { const p = this.lauf.punkt(this.lauf.marke); if (weit(p, this.mitte()) > REGIE.weit) this.fahreZu(p); } }
  /** Wer dem General zuschaut, sieht von selbst, wo etwas geschieht. Ohne neuen Funk zählt, wo die meisten kämpfen. */
  private schaueZu(wo?: Punkt): void {
    const { lauf } = this;
    if (!lauf.general || lauf.auswahl.length || this.ruhig || this.uhr - this.griff < REGIE.nachGriff || this.uhr - this.regie < REGIE.abstand) return;
    const ziel = wo ?? brennpunkt(verbandsansichten(lauf.k, lauf.wir), this.mitte());
    if (ziel && weit(ziel, this.mitte()) > REGIE.weit) { this.regie = this.uhr; this.buehne.blick.fahreZu(ziel, false, true); }
  }

  /* ---------- Ton ---------- */

  private hoere = (p: Punkt): { seite: number; fern: number } => {
    const [mx, my] = this.mitte(), [rx, ry] = this.imFeld([1, 0]), dx = p[0] - mx, dy = p[1] - my;
    return { seite: Math.max(-1, Math.min(1, (dx * rx + dy * ry) / 16)), fern: Math.max(0, Math.min(1, (Math.hypot(dx, dy) - 5) / 32)) };
  };
  private erlebe(liste: Ereignis[]): void {
    this.buehne.ereignisse(liste, this.lauf.sekunden);
    for (const e of liste) if (e.art === 'funk') this.funk.kommt(e.meldung);
    for (const { was, ...wo } of this.klang.waehle(liste, this.uhr, this.hoere)) this.leitstand.ton.spiele(was, wo);
  }
  /** Wie laut die Ketten sind: nur Panzer, von denen man weiß, fahrend und in der Nähe am lautesten */
  private kettenlaerm(): number { return Math.max(0, ...verbandsansichten(this.lauf.k, this.lauf.wir).filter(v => v.art === 'panzer' && !v.gesehenVor && v.haltung !== 'ergeben').map(v => (v.haltung === 'steht' || v.haltung === 'kniet' ? 0.25 : 0.7) * (1 - this.hoere(v.lage).fern))); }
  private schlussklang(): void { if (!this.einsatz && jubelt(schlussbericht(this.lauf.k, this.lauf.wir))) this.leitstand.ton.spiele('jubel'); }
  private sage(e: Antwort, gut: Geraeusch = 'funk'): boolean {
    this.leitstand.ton.spiele(e.ok ? gut : 'nein');
    this.leisten.sage(e.ok ? e.bleibt ?? '' : e.grund);
    this.zeigeAn();
    return e.ok;
  }

  /* ---------- Was die Eingabe auslöst ---------- */

  zeigeAn(): void { this.leisten?.zeige(); }
  /** Ein Klick auf einen Gegner meint den Ort, an dem er steht. */
  zielfeld(t: Treffer): number | null { const v = t.verband === null ? undefined : verbandsansichten(this.lauf.k, this.lauf.wir).find(x => x.nr === t.verband && !x.deiner); return v ? this.lauf.feld(v.lage) : t.feld; }
  schicke(feld: number | null): void { if (feld !== null && this.lauf.phase === 'gefecht') this.sage(this.lauf.schicke(feld)); }
  stelleHin(nr: number, feld: number | null): void { if (feld !== null) this.sage(this.lauf.stelleHin(nr, feld), 'papier'); }
  stelleBarrikade(nr: number, feld: number | null): void { if (feld !== null) this.sage(this.lauf.stelleBarrikade(nr, this.lauf.stelleBei(feld)), 'hammer'); }
  /** Linksklick ins Leere hebt die Auswahl auf. Wer noch nie befohlen hat oder auf einen Gegner klickt, wollte wohl losschicken und erfährt, wie das geht. */
  klickeBoden(t: Treffer): void {
    const { lauf } = this, leute = lauf.gewaehlte();
    if (lauf.phase === 'gefecht' && leute.length && (!lauf.befohlen || t.verband !== null)) this.leisten.sage(setzeEin(leute.every(v => v.art === 'artillerie') ? RAT.zugRohre : RAT.zug, { v: leute[0].name }).join(' '));
    else lauf.waehle([]);
    this.zeigeAn();
  }
  tue(e: Handlung): void {
    const { lauf } = this, kaempft = lauf.phase === 'gefecht';
    switch (e.art) {
      case 'befehl': this.druecke(e.befehl); break;
      case 'pause': if (kaempft) lauf.pause = !lauf.pause; break;
      case 'tempo': if (kaempft) { lauf.tempo = e.stufe; lauf.pause = false; } break;
      case 'alle': lauf.alle(); break;
      case 'naechster': lauf.naechster(e.schritt); this.zeigeWahl(); break;
      case 'general': if (kaempft) { lauf.setzeGeneral(!lauf.general); if (lauf.general) lauf.waehle([]); this.griff = -Infinity; this.leitstand.ton.spiele('funk'); } break;
      case 'anlass': { const a = anlaesse(lauf.k, lauf.wir)[0], v = a && lauf.eigene().find(x => x.nr === a.nr); if (v) { lauf.waehle([v.nr]); this.fahreZu(v.lage, true); } break; }
      case 'beginne': if (lauf.phase === 'aufstellung') this.beginne(); break;
      case 'plan': if (lauf.phase === 'aufstellung') { lauf.nimmPlan(); this.leitstand.ton.spiele('papier'); } else if (kaempft) { const wo = lauf.planmitte(); if (this.sage(lauf.nachPlan()) && wo && weit(wo, this.mitte()) > REGIE.weit) this.fahreZu(wo); } break;
      case 'bestaetige': if (lauf.marke >= 0) this.sage(lauf.bestaetige(), kaempft ? 'funk' : 'papier'); break;
      case 'zurueck': if (lauf.befehl || lauf.marke >= 0) lauf.brichAb(); else if (lauf.auswahl.length || lauf.barrikade >= 0) lauf.waehle([]); else this.oeffneMenue(); break;
      case 'drehe': case 'zoome': break;
    }
    this.zeigeAn();
  }
  private druecke(b: Befehlsart): void {
    const { lauf } = this, vorher = lauf.befehl, e = lauf.druecke(b);
    if (!e.ok) this.sage(e); else if (!lauf.befehl && !vorher && lauf.phase === 'gefecht') this.sage(e);
  }
  /** Mit Tab gewählt und nicht im Bild: Die Kamera fährt hin. */
  private zeigeWahl(): void {
    const { lauf } = this, b = lauf.barrikade >= 0 ? lauf.stadt.stellen[lauf.barrikaden()[lauf.barrikade].stelle].felder[0] : lauf.gewaehlte()[0]?.lage;
    if (b && weit(b, this.mitte()) > REGIE.weit) this.fahreZu(b);
  }

  /* ---------- Ablauf ---------- */

  stelleAuf(): void { this.lauf.stelleAuf(); this.blatt.schliesse(); this.leitstand.ton.spiele('papier'); this.zeigeAn(); }
  beginne(): void {
    const e = this.einsatz?.beginne();
    if (e && !e.ok) { this.sage(e); return; }
    this.lauf.beginne(); if (this.blatt.offen) this.blatt.schliesse(); this.leitstand.ton.spiele('pfiff'); this.zeigeAn();
  }
  /** „General übernimmt“ schon in der Besprechung: Es geht gleich los, und du schaust zu. */
  lassMachen(): void { this.lauf.setzeGeneral(true); this.beginne(); }
  antworte(ja: boolean): void { this.blatt.schliesse(); this.sage(this.lauf.antworte(ja)); }
  gibAuf(): void { this.lauf.gibAuf(); this.nachhall = NACHHALL; }
  /** Der General bringt es zu Ende, und gleich darauf liegt der Bericht da. */
  ueberlasse(): void { this.lauf.ueberlasse(); this.nachhall = NACHHALL; }
  oeffneMenue(): void { this.lauf.brichAb(); this.richtung = [0, 0]; this.leitstand.menue.oeffne('gefecht'); }
  nochmal(tauschen = false): void { this.leitstand.gefecht.nochmal(tauschen); }
  verlasse(): void { this.leitstand.gefecht.verlasse(); }

  /** Wer mitten im Kampf geht, hat verloren. Das erfährt der Feldzug auch dann, wenn hier etwas schiefging. */
  weg(): void { this.einsatz?.schliesse(this.lauf.k); this.ende.abort(); this.blatt.schliesse(); this.buehne.weg(); this.wurzel.remove(); }
}
