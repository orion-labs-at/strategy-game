import { Buehne } from '../ansicht/buehne';
import { Lagekarte } from '../ansicht/lagekarte';
import {
  AUTOSPEICHERN_MONATE, neuesSpiel, TEMPI, type Bauangebot, type Bauprobe, type Befehl, type Ergebnis, type GebaeudeTyp, type Karte, type Profil, type Spiel, type Uebersicht,
} from '../schnittstelle';
import { AuskunftKasten } from './auskunft';
import { Baumenue } from './baumenue';
import { Berater } from './berater';
import { Depeschen } from './depeschen';
import { nimmBilderAuf } from './dom';
import { richteEingabeEin } from './eingabe';
import { Entscheidungskarte } from './entscheidungskarte';
import { Kopfleiste } from './kopfleiste';
import { Menue } from './menue';
import { lade, speichere, type Platz } from './speicher';
import { Ende } from './ende';
import { Staatsbuero } from './staatsbuero';
import { Weltfenster, type Weltreiter } from './weltfenster';
import { Zeigertext } from './zeigertext';

/** Hält Spiel, Kamera und Auswahl zusammen und verteilt sie an die 3D-Bühne und die Anzeigen. */
export class Leitstand {
  spiel: Spiel;
  karte: Karte;
  lage: Uebersicht;
  readonly angebot: Map<GebaeudeTyp, Bauangebot>;
  bauTyp: GebaeudeTyp | null = null;
  auswahl = 0;
  /** Feld unter der Maus oder -1 */
  schwebt = -1;
  /** Mausposition über der Karte, sonst null */
  maus: { x: number; y: number } | null = null;
  probe: Bauprobe | null = null;
  readonly buehne: Buehne;
  readonly lagekarte: Lagekarte;
  /** Gedrückte Richtungstasten */
  readonly richtung = { x: 0, y: 0 };
  readonly menue: Menue;
  readonly staat: Staatsbuero;
  readonly welt: Weltfenster;
  /** Feld, das der Berater für das gewählte Gebäude empfiehlt, oder -1 */
  empfohlen = -1;
  /** Farbe, in der die Gebäudebilder im Menü aufgenommen sind */
  bildfarbe = '';

  private letzteZeit = 0;
  private naechsteAnzeige = 0;
  private naechsteKarte = 0;
  private probeFuer = '';
  private plaetze: readonly number[] = [];
  private plaetzeFuer = '';
  private readonly ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly anzeigen: { aktualisiere(): void }[];
  private readonly zeigertext: Zeigertext;

  constructor(readonly leinwand: HTMLCanvasElement, ebene: HTMLCanvasElement, readonly wurzel: HTMLElement) {
    this.spiel = neuesSpiel(zufaelligerStartwert());
    this.karte = this.spiel.karte();
    this.lage = this.spiel.lage();
    this.faerbeBilder();
    this.angebot = new Map(this.spiel.bauangebot().map(b => [b.typ, b]));
    this.buehne = new Buehne(leinwand, ebene, this.karte);
    const flach = document.createElement('canvas');
    flach.className = 'lagekarte';
    flach.setAttribute('aria-label', 'Lagekarte. Klicken springt zum Ort.');
    wurzel.append(flach);
    this.lagekarte = new Lagekarte(flach, this.buehne.kamera);
    this.menue = new Menue(this);
    this.staat = new Staatsbuero(this);
    this.welt = new Weltfenster(this);
    this.zeigertext = new Zeigertext(this);
    this.anzeigen = [this.staat, this.welt, new Ende(this), new Kopfleiste(this), new Baumenue(this), new AuskunftKasten(this), new Depeschen(this), new Berater(this), new Entscheidungskarte(this)];
  }

  get kamera() { return this.buehne.kamera; }
  /** Ein großes Fenster oder die Lagekarte liegt über dem Land. */
  get verdeckt(): boolean { return this.staat.offen || this.welt.offen || this.lagekarte.gross; }

  starte(): void {
    richteEingabeEin(this);
    this.zurHauptstadt(true);
    this.menue.oeffne('start');
    // Beim Schließen oder Wechseln der Seite geht nichts verloren.
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.lage.zeit.monat > 0) speichere('auto', this.spiel); });
    requestAnimationFrame(t => { this.letzteZeit = t; this.bildlauf(t); });
  }

  /* ---------- Bildlauf ---------- */

  get laeuft(): boolean { return !this.lage.zeit.pause && !this.menue.offen; }

  private bildlauf = (t: number): void => {
    const vergangen = Math.min(0.25, (t - this.letzteZeit) / 1000), vorher = this.lage.zeit.monat, laeuft = this.laeuft;
    this.letzteZeit = t;
    if (laeuft) this.spiel.vergehe(vergangen);
    this.karte = this.spiel.karte();
    this.lage = this.spiel.lage();
    const monat = this.lage.zeit.monat;
    if (monat !== vorher && monat % AUTOSPEICHERN_MONATE === 0) speichere('auto', this.spiel);

    const k = this.kamera, ruhig = this.ruhig.matches;
    if (this.richtung.x || this.richtung.y) k.schiebe(this.richtung.x * 950 * vergangen, this.richtung.y * 950 * vergangen);
    // Hinter dem Startbildschirm zieht die Kamera langsam ihre Runde.
    if (this.menue.offen && this.menue.amStart && !ruhig) k.kreise(vergangen);
    k.aktualisiere(vergangen, ruhig);
    this.sucheFeld();
    this.pruefe();
    // Unter dem Weltfenster ist vom Land nichts zu sehen. Dann bekommt die Weltkarte die Rechenzeit.
    if (this.welt.offen) this.welt.zeichne(ruhig ? 2 : t / 1000);
    else this.buehne.zeichne({
      karte: this.karte, lage: this.lage, sekunden: vergangen, spielsekunden: laeuft ? vergangen * this.lage.zeit.tempo : 0,
      uhr: ruhig ? 2 : t / 1000, schwebt: this.schwebt, auswahl: this.auswahl, bauTyp: this.bauTyp, probe: this.probe, plaetze: this.plaetze, empfohlen: this.empfohlen,
    });
    if (this.lagekarte.gross || t >= this.naechsteKarte) { this.naechsteKarte = t + 90; this.lagekarte.zeichne(this.karte, this.lage); }
    this.zeigertext.aktualisiere();
    if (t >= this.naechsteAnzeige) this.zeigeAn(t);
    requestAnimationFrame(this.bildlauf);
  };

  /** In jedem Bild neu, denn auch die Karte kann sich unter der Maus bewegen. */
  sucheFeld(): void {
    this.schwebt = this.maus && !this.lagekarte.gross ? this.buehne.feldUnter(this.maus.x, this.maus.y, this.lage, !!this.bauTyp) : -1;
  }

  /** Texte und Zahlen brauchen keine 60 Bilder pro Sekunde. */
  zeigeAn(t = performance.now()): void {
    this.naechsteAnzeige = t + 120;
    this.lage = this.spiel.lage();
    if (this.auswahl && !this.lage.gebaeude.some(g => g.nr === this.auswahl)) this.auswahl = 0;
    for (const a of this.anzeigen) a.aktualisiere();
  }

  /** Rechnet Bauplätze und Prüfung nur neu, wenn sich Feld, Gebäude oder Vorrat geändert haben. */
  private pruefe(): void {
    const s = this.lage.staat, plaetzeFuer = this.bauTyp ? `${this.bauTyp}:${this.karte.stand}` : '';
    if (plaetzeFuer !== this.plaetzeFuer) {
      this.plaetzeFuer = plaetzeFuer;
      this.plaetze = this.bauTyp ? this.spiel.bauplaetze(this.bauTyp) : [];
    }
    const fuer = this.bauTyp && this.schwebt >= 0
      ? `${this.bauTyp}:${this.schwebt}:${this.karte.stand}:${Math.floor(s.geld)}:${Object.values(s.vorrat).map(Math.floor)}` : '';
    if (fuer === this.probeFuer) return;
    this.probeFuer = fuer;
    this.probe = fuer ? this.spiel.pruefeBau(this.bauTyp!, this.schwebt) : null;
  }

  /* ---------- Bedienen ---------- */

  tue(b: Befehl): Ergebnis {
    const e = this.spiel.befehl(b);
    this.probeFuer = '';
    this.zeigeAn();
    return e;
  }

  setzeTempo(stufe: number): void {
    this.spiel.befehl({ art: 'tempo', tempo: TEMPI[stufe] });
    this.tue({ art: 'pause', an: false });
  }

  schaltePause(): void { this.tue({ art: 'pause', an: !this.lage.zeit.pause }); }

  schalteKarte(gross = !this.lagekarte.gross): void {
    this.lagekarte.gross = gross;
    document.body.classList.toggle('karte-gross', gross);
    if (gross) { this.waehleBau(null); this.staat.schalte(false); this.welt.schalte(false); }
  }

  schalteStaat(offen = !this.staat.offen): void {
    if (offen) { this.schalteKarte(false); this.waehleBau(null); this.welt.schalte(false); }
    this.staat.schalte(offen);
    this.zeigeAn();
  }

  schalteWelt(offen = !this.welt.offen, reiter?: Weltreiter, region?: number): void {
    if (offen) { this.schalteKarte(false); this.waehleBau(null); this.staat.schalte(false); }
    this.welt.schalte(offen, reiter, region);
    this.zeigeAn();
  }

  /** Taste für einen Reiter: öffnet ihn, wechselt dorthin oder schließt das Fenster wieder. */
  schalteReiter(reiter: Weltreiter): void { this.schalteWelt(!this.welt.offen || this.welt.reiter !== reiter, reiter); }

  waehleBau(typ: GebaeudeTyp | null): void {
    if (typ) { this.schalteKarte(false); this.staat.schalte(false); this.welt.schalte(false); }
    this.bauTyp = this.bauTyp === typ ? null : typ;
    this.auswahl = 0;
    this.empfohlen = -1;
    this.probeFuer = '';
    this.leinwand.classList.toggle('baut', !!this.bauTyp);
    this.zeigeAn();
  }

  waehle(nr: number): void {
    this.auswahl = nr;
    this.zeigeAn();
  }

  klick(feld: number, weiterbauen: boolean): void {
    if (feld < 0) return;
    if (!this.bauTyp) { this.waehle(this.karte.bebaut[feld]); return; }
    const e = this.tue({ art: 'bauen', typ: this.bauTyp, feld });
    if (e.ok) this.empfohlen = -1;
    if (!e.ok) this.zeigertext.ruettle();
    else if (!weiterbauen) this.waehleBau(null);
  }

  zurHauptstadt(sofort = false): void {
    const sitz = this.lage.gebaeude.find(g => g.typ === 'sitz')!;
    this.kamera.springeZu(sitz.x, sitz.y, sofort);
  }

  zeigeFeld(feld: number): void {
    this.schalteKarte(false);
    this.kamera.springeZu(feld % this.karte.breite, Math.floor(feld / this.karte.breite), this.ruhig.matches);
  }

  name(nr: number): string { return this.lage.gebaeude.find(g => g.nr === nr)?.name ?? ''; }

  /* ---------- Partie wechseln ---------- */

  private raeumeAuf(): void {
    this.auswahl = 0;
    this.empfohlen = -1;
    this.bauTyp = null;
    this.probeFuer = this.plaetzeFuer = '';
    this.probe = null;
    this.plaetze = [];
    this.leinwand.classList.remove('baut');
    this.schalteKarte(false);
    this.staat.schalte(false);
    this.welt.schalte(false);
    this.welt.vergiss();
    this.karte = this.spiel.karte();
    this.lage = this.spiel.lage();
    this.faerbeBilder();
    this.zeigeAn();
    this.kamera.richteAus();
    this.zurHauptstadt(true);
  }

  /** Fahnen und Dächer im Baumenü tragen die Farbe des eigenen Staates. */
  private faerbeBilder(): void {
    const { farbe } = this.lage.staat;
    if (farbe === this.bildfarbe) return;
    this.bildfarbe = farbe;
    nimmBilderAuf(['sitz', 'stadtkern', 'ruine', ...this.spiel.bauangebot().map(b => b.typ)], farbe);
  }

  /** Ohne Profil geht es mit demselben Land weiter. */
  neu(startwert: number, profil: Profil = this.spiel.profil()): void {
    this.spiel = neuesSpiel(startwert, profil);
    this.raeumeAuf();
  }

  /** Gibt einen Fehlertext zurück oder null. Geladene Partien starten in Pause. */
  ladePlatz(platz: Platz): string | null {
    const e = lade(platz, this.spiel);
    if (!e.ok) return e.grund;
    this.raeumeAuf();
    return null;
  }
}

export const zufaelligerStartwert = (): number => 1 + Math.floor(Math.random() * 999_999);
