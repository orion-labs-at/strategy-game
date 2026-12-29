import { Buehne } from '../ansicht/buehne';
import { Lagekarte } from '../ansicht/lagekarte';
import {
  AUTOSPEICHERN_MONATE, neuesSpiel, TEMPI, type Bauangebot, type Bauprobe, type Befehl, type Beratung, type Ergebnis, type GebaeudeTyp, type Karte, type Profil, type Spiel, type Uebersicht, type Umfang, type Ware,
} from '../schnittstelle';
import { AuskunftKasten } from './auskunft';
import { Baumenue } from './baumenue';
import { Berater } from './berater';
import { Depeschen } from './depeschen';
import { nimmBilderAuf } from './dom';
import { ladeEinstellungen, merkeEinstellungen, type Einstellungen } from './einstellungen';
import { richteEingabeEin } from './eingabe';
import { Entscheidungskarte } from './entscheidungskarte';
import { Kopfleiste } from './kopfleiste';
import { Marktfenster } from './marktfenster';
import { Menue } from './menue';
import { lade, speichere, type Platz } from './speicher';
import { Ende } from './ende';
import { Staatsbuero } from './staatsbuero';
import { Titelblatt } from './titelblatt';
import { Warumfenster } from './warum';
import { Weltfenster, type Weltreiter } from './weltfenster';
import { Zeigertext } from './zeigertext';
import { Zeitleiste } from './zeitleiste';

/** Blätter im Büro. Berater, Zeitleiste, Zeitung und Kopfleiste schlagen sie direkt auf. */
export type Bueroblatt = 'schreibtisch' | 'haushalt' | 'volk' | 'gesetze' | 'presse';
export type Ziel = NonNullable<Beratung['ziel']>;
const BLATT: Record<Extract<Ziel, { art: 'staat' }>['reiter'], Bueroblatt> = { volk: 'volk', parlament: 'gesetze', steuern: 'haushalt', bezirke: 'volk' };

/** Entfernung der Kamera, bei der alle Bezirke ins Bild passen */
const GANZES_LAND = 104;

/** Hält Spiel, Kamera und Auswahl zusammen und verteilt sie an die 3D-Bühne und die Anzeigen. */
export class Leitstand {
  spiel: Spiel;
  karte: Karte;
  lage: Uebersicht;
  /** Entsteht neu, wenn eine Partie mit anderem Umfang beginnt. */
  angebot: Map<GebaeudeTyp, Bauangebot>;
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
  /** Handel mit dem Weltmarkt, nur in `land`. In `europa` steht er im Weltfenster. */
  readonly markt: Marktfenster;
  readonly warum: Warumfenster;
  readonly ende: Ende;
  readonly berater: Berater;
  /** Akte mit der offenen Entscheidung. Der Schreibtisch schlägt sie gezielt auf. */
  readonly akte: Entscheidungskarte;
  /** Kartenebene Stimmung und der Wechsel von Tag und Nacht. Beides ist nur Anzeige. */
  stimmung = false;
  tagnacht = true;
  einstellungen: Einstellungen = ladeEinstellungen();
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
  /** Ruinen, die der Knopf „Trümmer räumen“ in dieser Runde schon gezeigt hat */
  private readonly gezeigt = new Set<number>();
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
    this.markt = new Marktfenster(this);
    this.warum = new Warumfenster(this);
    this.ende = new Ende(this);
    this.berater = new Berater(this);
    this.akte = new Entscheidungskarte(this);
    this.zeigertext = new Zeigertext(this);
    this.anzeigen = [this.staat, this.welt, this.markt, new Kopfleiste(this), new Baumenue(this), new AuskunftKasten(this), new Depeschen(this), this.berater, new Zeitleiste(this), new Titelblatt(this), this.warum, this.akte, this.ende];
    this.stelleEin({});
  }

  get kamera() { return this.buehne.kamera; }
  get imLand(): boolean { return this.lage.umfang === 'land'; }
  /** Ein großes Fenster oder die Lagekarte liegt über dem Land. */
  get verdeckt(): boolean { return this.staat.offen || this.welt.offen || this.markt.offen || this.lagekarte.gross; }

  starte(): void {
    richteEingabeEin(this);
    this.startBlick();
    this.menue.oeffne('start');
    // Beim Schließen oder Wechseln der Seite geht nichts verloren.
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.lage.zeit.monat > 0) speichere('auto', this.spiel); });
    requestAnimationFrame(t => { this.letzteZeit = t; this.bildlauf(t); });
  }

  /* ---------- Bildlauf ---------- */

  get laeuft(): boolean { return !this.lage.zeit.pause && !this.menue.offen && !this.ende.offen; }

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
    if (this.menue.offen && this.menue.amStart && !ruhig) this.ziehe(vergangen);
    k.aktualisiere(vergangen, ruhig);
    this.sucheFeld();
    this.pruefe();
    // Unter Weltfenster und Büro ist vom Land nichts zu sehen. Dann bekommen sie die Rechenzeit.
    if (this.welt.offen) this.welt.zeichne(ruhig ? 2 : t / 1000);
    else if (!this.staat.offen) this.buehne.zeichne({
      karte: this.karte, lage: this.lage, sekunden: vergangen, spielsekunden: laeuft ? vergangen * this.lage.zeit.tempo : 0,
      uhr: ruhig ? 2 : t / 1000, schwebt: this.schwebt, auswahl: this.auswahl, bauTyp: this.bauTyp, probe: this.probe, plaetze: this.plaetze, empfohlen: this.empfohlen,
      ebene: this.stimmung ? 'stimmung' : null, tagnacht: this.tagnacht,
    });
    if (this.lagekarte.gross || t >= this.naechsteKarte) { this.naechsteKarte = t + 90; this.lagekarte.zeichne(this.karte, this.lage, this.stimmung); }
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
    if (gross) { this.waehleBau(null); this.staat.schalte(false); this.welt.schalte(false); this.markt.schalte(false); this.warum.zeige(null); }
  }

  /** Öffnet oder schließt das Büro, auf Wunsch gleich auf einem bestimmten Blatt */
  schalteStaat(offen = !this.staat.offen, blatt?: Bueroblatt): void {
    if (offen) { this.schalteKarte(false); this.waehleBau(null); this.welt.schalte(false); this.markt.schalte(false); this.warum.zeige(null); }
    this.staat.schalte(offen, blatt);
    this.zeigeAn();
  }

  /** Nur im Testlauf mit acht Staaten. In `land` gibt es keine Weltkarte. */
  schalteWelt(offen = !this.welt.offen, reiter?: Weltreiter, region?: number): void {
    if (offen && this.imLand) return;
    if (offen) { this.schalteKarte(false); this.waehleBau(null); this.staat.schalte(false); this.warum.zeige(null); }
    this.welt.schalte(offen, reiter, region);
    this.zeigeAn();
  }

  /** Der Handel liegt je nach Umfang an einer anderen Stelle. Mit Ware springt das Blatt zu ihrer Zeile. */
  schalteHandel(offen?: boolean, ware?: Ware): void {
    if (!this.imLand) { if (offen) this.schalteWelt(true, 'handel'); else this.schalteReiter('handel'); return; }
    const an = offen ?? !this.markt.offen;
    if (an) { this.schalteKarte(false); this.waehleBau(null); this.staat.schalte(false); this.warum.zeige(null); }
    this.markt.schalte(an, ware);
    this.zeigeAn();
  }

  /** Kartenebene: färbt die Bezirke nach ihrer Stimmung */
  schalteStimmung(an = !this.stimmung): void {
    this.stimmung = an;
    if (an) { this.staat.schalte(false); this.welt.schalte(false); this.markt.schalte(false); }
    this.zeigeAn();
  }

  /** Stimmungskarte samt Blick auf das ganze Land */
  zeigeStimmung(): void {
    this.schalteStimmung(true);
    const orte = this.lage.gebaeude.filter(g => g.typ === 'sitz' || g.typ === 'stadtkern'), mitte = (n: number[]) => (Math.min(...n) + Math.max(...n)) / 2;
    this.kamera.zoome(this.kamera.entfernung / GANZES_LAND);
    this.kamera.springeZu(mitte(orte.map(g => g.x)), mitte(orte.map(g => g.y)) + 6, this.ruhig.matches);
  }

  /** Führt an die Stelle, um die es geht: Bauplatz, Ruine, Handel oder ein Blatt im Büro. Entscheiden muss der Spieler selbst. */
  geheZu(z: Ziel, genauer: { satz?: number; stufe?: number } = {}): void {
    if (z.art === 'bauen') this.zeigeBauplatz(z.typ, z.feld);
    else if (z.art === 'raeumen') { this.zeigeFeld(z.feld); this.waehle(z.gebaeude); }
    else if (z.art === 'handel') this.schalteHandel(true, z.ware);
    else if (z.art === 'region') this.schalteWelt(true, 'karte', z.region);
    else this.staat.schlageAuf(BLATT[z.reiter], { ...z, ...genauer });
  }

  /** Schlägt die Akte mit der offenen Entscheidung auf */
  zeigeEntscheidung(schluessel?: string): void { this.akte.oeffne(schluessel); }

  /** Wählt das Gebäude aus und fährt zum besten freien Feld */
  zeigeBauplatz(typ: GebaeudeTyp, feld = this.spiel.bestesFeld(typ)): void {
    if (this.bauTyp !== typ) this.waehleBau(typ);
    this.empfohlen = feld;
    if (feld >= 0) this.zeigeFeld(feld);
  }

  /** Zeigt reihum die nächstgelegene Ruine. Gibt `false` zurück, wenn alles geräumt ist. */
  naechsteRuine(): boolean {
    const alle = this.lage.gebaeude.filter(g => g.typ === 'ruine'), hier = alle.find(g => g.nr === this.auswahl) ?? this.kamera;
    if (!alle.length) return false;
    if (this.auswahl) this.gezeigt.add(this.auswahl);
    if (alle.every(g => this.gezeigt.has(g.nr))) this.gezeigt.clear();
    const weit = (g: { x: number; y: number }) => Math.hypot(g.x - hier.x, g.y - hier.y), rest = alle.filter(g => !this.gezeigt.has(g.nr) && g.nr !== this.auswahl);
    const ziel = (rest.length ? rest : alle).reduce((a, b) => weit(b) < weit(a) ? b : a);
    this.gezeigt.add(ziel.nr);
    if (this.bauTyp) this.waehleBau(null);
    this.staat.schalte(false); this.markt.schalte(false); this.welt.schalte(false);
    this.zeigeFeld(ziel.feld);
    this.waehle(ziel.nr);
    return true;
  }

  stelleEin(neu: Partial<Einstellungen>): void {
    this.einstellungen = { ...this.einstellungen, ...neu };
    merkeEinstellungen(this.einstellungen);
    this.tagnacht = this.einstellungen.tagnacht;
    document.documentElement.dataset.schrift = String(this.einstellungen.schrift);
    if (Object.keys(neu).length) this.zeigeAn();
  }

  /** Taste für einen Reiter: öffnet ihn, wechselt dorthin oder schließt das Fenster wieder. */
  schalteReiter(reiter: Weltreiter): void { this.schalteWelt(!this.welt.offen || this.welt.reiter !== reiter, reiter); }

  waehleBau(typ: GebaeudeTyp | null): void {
    if (typ) { this.schalteKarte(false); this.staat.schalte(false); this.welt.schalte(false); this.markt.schalte(false); this.warum.zeige(null); }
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

  private ersterBlick(): void { this.kamera.beginne(this.lage.gebaeude.find(g => g.typ === 'sitz')!, this.imLand); }
  /** Hinter dem Startbildschirm ist mehr vom Land zu sehen. Links liegt die Mappe, also rücken die Städte nach rechts. */
  startBlick(): void {
    this.stimmung = false;
    this.ersterBlick();
    this.kamera.zoome(1 / 1.45);
    this.zug = 0;
    this.ziehe(0);
  }
  private zug = 0;
  /** Langsam den Rhein entlang und zurück. Im Testlauf kreist die Kamera um die Hauptstadt. */
  private ziehe(sekunden: number): void {
    if (!this.imLand) { this.kamera.kreise(sekunden); return; }
    this.zug += sekunden;
    const sitz = this.lage.gebaeude.find(g => g.typ === 'sitz')!, breit = innerWidth > 900 ? 4.5 : 0;
    this.kamera.springeZu(sitz.x - breit + 2.5 * Math.sin(this.zug / 23), sitz.y - 3 - 5 * Math.sin(this.zug / 31), true);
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
    this.stimmung = false;
    this.gezeigt.clear();
    this.schalteKarte(false);
    this.staat.schalte(false);
    this.welt.schalte(false);
    this.markt.schalte(false);
    this.warum.zeige(null);
    this.welt.vergiss();
    this.karte = this.spiel.karte();
    this.lage = this.spiel.lage();
    this.angebot = new Map(this.spiel.bauangebot().map(b => [b.typ, b]));
    this.faerbeBilder();
    this.ende.vergiss();
    this.zeigeAn();
    this.ersterBlick();
  }

  /** Fahnen und Dächer im Baumenü tragen die Farbe des eigenen Staates. */
  private faerbeBilder(): void {
    const { farbe } = this.lage.staat;
    if (farbe === this.bildfarbe) return;
    this.bildfarbe = farbe;
    nimmBilderAuf(['sitz', 'stadtkern', 'ruine', ...this.spiel.bauangebot().map(b => b.typ)], farbe);
  }

  /** Ohne Angaben geht es mit demselben Land und demselben Umfang weiter. */
  neu(startwert: number, umfang: Umfang = this.lage.umfang, profil: Profil | undefined = umfang === this.lage.umfang ? this.spiel.profil() : undefined): void {
    this.spiel = neuesSpiel(startwert, profil, umfang);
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
