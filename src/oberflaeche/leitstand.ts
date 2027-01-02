import { Buehne } from '../ansicht/buehne';
import { Lagebericht } from './lagebericht';
import { Lagekarte } from '../ansicht/lagekarte';
import type { Kasten } from '../ansicht/schilder';
import { werkort, WERKPLAN } from '../ansicht/werke';
import {
  AUTOSPEICHERN_KRIEG, AUTOSPEICHERN_MONATE, neuesSpiel, OHNE_SATIRE, TEMPI, WAHL, type Armeefeld, type Bauangebot, type Bauprobe, type Befehl, type Beratung, type Entscheidung, type Ergebnis, type GebaeudeTyp, type Gegenkandidat, type Kabinettsansicht, type Karte, type Kundgebung, type Mitreden, type Profil, type Satire, type Schauplatz, type Spiel, type Uebersicht, type Umfang, type Ware, type Werk, type Werkbild,
} from '../schnittstelle';
import { Ansichtskarte } from './ansichtskarte';
import { AuskunftKasten } from './auskunft';
import { Baumenue } from './baumenue';
import { Berater } from './berater';
import { Buch } from './buch';
import { Kabinettsleiste } from './leiste';
import { Depeschen } from './depeschen';
import { Duell } from './duell';
import { wartend } from './buero/drang';
import { nimmBilderAuf } from './dom';
import { ladeEinstellungen, merkeEinstellungen, type Einstellungen } from './einstellungen';
import { richteEingabeEin } from './eingabe';
import { Gefechtstor } from './gefecht/tor';
import { Kriegstor } from './feldzug/tor';
import { Entscheidungskarte } from './entscheidungskarte';
import { Kopfleiste } from './kopfleiste';
import { Kurioses } from './kurioses';
import { Marktfenster } from './marktfenster';
import { Menue } from './menue';
import { mitErstemSchuss } from '../feldzugsicht';
import { imFeldzug, lade, selbsttaetig, speichere, type Platz } from './speicher';
import { Einweihung } from './einweihung';
import { Ende } from './ende';
import { Schlange } from './schlange';
import { Staatsbuero } from './staatsbuero';
import { Titelblatt } from './titelblatt';
import { Warumfenster } from './warum';
import { Ton } from './ton';
import { Weltfenster, type Weltreiter } from './weltfenster';
import { Armeetafel } from './armeetafel';
import { Werktafel } from './werktafel';
import { Zeigertext } from './zeigertext';
import { Zeitleiste } from './zeitleiste';
import { Streittafel } from './streit/streit';

/** Blätter im Büro. Berater, Zeitleiste, Zeitung und Kopfleiste schlagen sie direkt auf. */
export type Bueroblatt = 'schreibtisch' | 'kabinett' | 'haushalt' | 'volk' | 'gesetze' | 'presse' | 'schnapsideen' | 'wahlkampf';
export type Ziel = NonNullable<Beratung['ziel']>;
const BLATT: Record<Extract<Ziel, { art: 'staat' }>['reiter'], Bueroblatt> = { volk: 'volk', parlament: 'gesetze', steuern: 'haushalt', bezirke: 'volk' };

/** Entfernung der Kamera, bei der alle Bezirke ins Bild passen */
const GANZES_LAND = 110;
/** Aus dieser Entfernung sind Felder groß genug zum Bauen und Räumen. */
const ARBEITSNAH = 27;
/** Hier füllt eine Innenstadt das Bild. */
const STADTNAH = 15;
/** So nah fährt die Kamera an ein großes Werk heran. */
const WERKNAH = 13, FESTNAH = 7.5;
/** Ist der empfohlene Platz verdeckt, darf der Ersatz höchstens so viele Felder weit weg liegen und so viel vom Ertrag behalten. */
const ERSATZ = { weit: 7, ertrag: 0.85 };
/** Was unter Büro und Weltkarte liegt und dort weder Maus noch Tastatur braucht */
const DARUNTER = '.zeitleiste, .bau, .depeschen, .stapel, .kl-karte, .lb, .ansichtskarte, .titelblatt, .auskunft, .einladung';
/** Fenster, hinter denen kein Bezirksschild stecken soll */
const FENSTER = '.kopf, .bau, .berater, .kl, .kl-blase, .kl-karte, .lb, .lagekarte, .zeitleiste, .auskunft, .ansichtskarte, .titelblatt, .depeschen li, .offene-fragen, .einladung, .streitkarte, .streitzettel, .fz-karte, .fz-leiste, .fz-blatt, .fz-zettel, .fz-funk button';

/** Hält Spiel, Kamera und Auswahl zusammen und verteilt sie an die 3D-Bühne und die Anzeigen. */
export class Leitstand {
  spiel: Spiel;
  karte: Karte;
  lage: Uebersicht;
  /** Dein Kabinett, frisch nach jedem Befehl und jede Woche. null im Testlauf Europa */
  kabinett: Kabinettsansicht | null = null;
  private kabinettFuer = '';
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
  /** Geschichtsbuch: Hier wählst du nach dem Wahlsieg dein großes Werk. */
  readonly buch: Buch;
  /** Das Radiostudio vor der Wahl */
  readonly duell: Duell;
  /** Die Stadtschlacht aus dem Startmenü. Sie rührt die Partie nicht an. */
  readonly gefecht: Gefechtstor;
  /** Der Krieg auf der Landkarte. Die Bedienung lädt erst, wenn es einen gibt. */
  readonly krieg = new Kriegstor(this);
  /** Was davor war: der Streit um die Depots, die drei Blätter und der Stein am Fluss */
  readonly streit: Streittafel;
  readonly berater: Berater;
  readonly zeitleiste: Zeitleiste;
  readonly leiste: Kabinettsleiste;
  readonly bericht: Lagebericht;
  /** Akte mit der offenen Entscheidung. Der Schreibtisch schlägt sie gezielt auf. */
  readonly akte: Entscheidungskarte;
  /** Easter Eggs: was gerade zu finden ist und was schon im Album klebt */
  readonly kurioses = new Kurioses(this);
  /** Podest der Gegenseite auf der Karte. Dasselbe Objekt, solange sich nichts ändert */
  kundgebung: Kundgebung | null = null;
  private podestFuer = '';
  /** Große Werke der zweiten Amtszeit */
  werke: readonly Werkbild[] = [];
  /** Das Werk, über das die Auskunft gerade spricht. Nie zusammen mit einem gewählten Gebäude */
  werkwahl: Werk | 'armee' | null = null;
  /** Pflöcke, Sportplatz oder Kaserne bei Bremen */
  armee: Armeefeld | null = null;
  readonly ton: Ton;
  /** Durch diese Tür kommt alles, was sich von selbst zeigt. */
  readonly schlange = new Schlange(() => this.gedaempft, () => this.akte.offen || this.duell.offen || this.buch.offen || this.streit.deckt, undefined, () => this.krieg.zeigt || this.streit.zeigt ? 'zettel' : this.krieg.an ? 'ja' : 'nein');
  /** Was in dieser Sitzung von dir selbst kam: Monate mit eigener Antwort und Städte mit eigenem Stadtbild */
  readonly selbst = { monate: new Set<number>(), staedte: new Set<string>() };
  /** Kartenebene Stimmung und der Wechsel von Tag und Nacht. Beides ist nur Anzeige. */
  stimmung = false;
  tagnacht = true;
  einstellungen: Einstellungen = ladeEinstellungen();
  /** Feld, das der Berater für das gewählte Gebäude empfiehlt, oder -1 */
  empfohlen = -1;
  /** Farbe, in der die Gebäudebilder im Menü aufgenommen sind */
  bildfarbe = '';
  /** Der Spieler hat eine Stadt oder einen Bezirk angeklickt und weiß, dass er dort Auskunft bekommt. */
  nachgefragt = false;
  /** Zeitpunkt des letzten Klicks auf das Land. Direkt danach legt sich keine Akte unter die Maus. */
  zuletztGeklickt = -Infinity;

  private letzteZeit = 0;
  private naechsteAnzeige = 0;
  private naechsteKarte = 0;
  private probeFuer = '';
  private plaetze: readonly number[] = [];
  private plaetzeFuer = '';
  /** Ruinen, die der Knopf „Trümmer räumen“ in dieser Runde schon gezeigt hat */
  private readonly gezeigt = new Set<number>();
  readonly ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly anzeigen: { aktualisiere(): void }[];
  private readonly zeigertext: Zeigertext;
  /** Gruß aus einer Stadt, die gerade fertig geworden ist */
  readonly post: Ansichtskarte;
  readonly titelblatt: Titelblatt;
  readonly einweihung: Einweihung;
  private readonly depeschen: Depeschen;
  /** Was gerade scheitert. Gemeldet wird nur das erste Mal, sonst liefe die Konsole voll. */
  private readonly gestolpert = new Set<object>();
  /** Blick vor der Stimmungskarte. Dorthin geht es danach zurück. */
  private vorher: { x: number; y: number; entfernung: number } | null = null;
  private fenster: Kasten[] = [];
  private preise = '';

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
    this.duell = new Duell(this);
    this.buch = new Buch(this);
    this.berater = new Berater(this);
    this.leiste = new Kabinettsleiste(this);
    this.akte = new Entscheidungskarte(this);
    this.streit = new Streittafel(this);
    this.depeschen = new Depeschen(this);
    this.zeigertext = new Zeigertext(this);
    this.post = new Ansichtskarte(this);
    this.titelblatt = new Titelblatt(this);
    this.einweihung = new Einweihung(this);
    this.bericht = new Lagebericht(this);
    this.ton = new Ton(this);
    this.gefecht = new Gefechtstor(this);
    this.anzeigen = [this.kurioses, this.staat, this.welt, this.markt, new Kopfleiste(this), new Baumenue(this), new AuskunftKasten(this), new Werktafel(this), new Armeetafel(this), this.einweihung, this.depeschen, this.berater, this.leiste, this.krieg, this.streit, this.zeitleiste = new Zeitleiste(this), this.bericht, this.post, this.titelblatt, this.warum, this.akte, this.ende, this.menue, this.ton];
    this.stelleEin({});
  }

  get kamera() { return this.buehne.kamera; }
  get imLand(): boolean { return this.lage.umfang === 'land'; }
  /** Wie viel zu dir kommt. Der Testlauf Europa ist immer das volle Spiel. */
  get mitreden(): Mitreden { return this.kabinett?.mitreden ?? 'viel'; }
  /** Es sitzt jemand am Tisch, der dir Arbeit abnimmt. */
  get entlastet(): boolean { return !!this.kabinett?.stuehle.some(s => s.person); }
  /** Eins nach dem anderen, und nur Großes an den Rand */
  get gedaempft(): boolean { return this.mitreden !== 'viel'; }
  get haeltAn(): boolean { return this.gedaempft && this.einstellungen.anhalten; }
  /** Neben der Karte liegt eine Auskunft. */
  get schautHin(): boolean { return !!this.auswahl || !!this.werkwahl; }
  /** Ein großes Fenster oder die Lagekarte liegt über dem Land. */
  get fensterOffen(): boolean { return this.staat.offen || this.welt.offen || this.markt.offen || this.duell.offen || this.gefecht.offen || this.lagekarte.gross; }
  /** Dasselbe, oder rechts liegt ein Blatt zu Krieg oder Streit. Dann zeigt sich nichts von selbst. */
  get verdeckt(): boolean { return this.fensterOffen || this.krieg.deckt || this.streit.deckt; }

  starte(): void {
    richteEingabeEin(this);
    this.startBlick();
    this.menue.oeffne('start');
    // Beim Schließen oder Wechseln der Seite geht nichts verloren.
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.lage.zeit.monat > 0 && !this.gefecht.offen) this.sichere(); });
    requestAnimationFrame(t => { this.letzteZeit = t; this.bildlauf(t); });
  }

  /* ---------- Bildlauf ---------- */

  get laeuft(): boolean { return !this.lage.zeit.pause && !this.menue.offen && !this.ende.offen && !this.buch.offen && !this.duell.offen && !this.gefecht.offen && !this.akte.haelt && !this.staat.auftritt && !this.staat.tagt && !this.krieg.haelt && !this.streit.haelt; }

  /** Das nächste Bild ist schon bestellt, bevor gerechnet wird. So hält ein Fehler nie das ganze Spiel an. */
  private bildlauf = (t: number): void => {
    requestAnimationFrame(this.bildlauf);
    this.versuche(this, () => this.bild(t));
  };

  private versuche(wer: object, tu: () => void): void {
    try { tu(); this.gestolpert.delete(wer); } catch (e) { if (!this.gestolpert.has(wer)) console.error(e); this.gestolpert.add(wer); }
  }

  /** Eine verlorene Partie überschreibt den letzten guten Stand nicht. Sonst gäbe es nach einer Niederlage kein Zurück. */
  sichere(): string | null { return this.lage.ende ? null : this.merke(selbsttaetig('auto', this.lage.startwert)); }
  /** Warum das Spiel zuletzt nicht von selbst speichern konnte. Sonst merkt es niemand, bis der Stand fehlt. */
  speicherfehler: string | null = null;
  private merke(platz: Platz): string | null { return this.speicherfehler = speichere(platz, this.spiel); }

  private bild(t: number): void {
    const vergangen = Math.min(0.25, (t - this.letzteZeit) / 1000), vorher = this.lage.zeit.monat, laeuft = this.laeuft, gestreckt = this.spiel.krieg.tempo();
    this.letzteZeit = t;
    // Im Gefecht steht die Partie, und auch ihr Bild ruht.
    if (this.gefecht.offen) { this.gefecht.bild(t, vergangen); return; }
    if (laeuft) this.spiel.vergehe(vergangen / gestreckt);
    this.karte = this.spiel.karte();
    this.lage = this.spiel.lage();
    const monat = this.lage.zeit.monat;
    if (monat !== vorher) {
      if (monat % (this.krieg.an ? AUTOSPEICHERN_KRIEG : AUTOSPEICHERN_MONATE) === 0) this.sichere();
      // Einen Monat vor der Wahl entsteht ein eigener Stand, damit sich der letzte Wahlkampf wiederholen lässt, und ein Jahr davor einer, von dem aus sich noch viel ändern lässt.
      const { staat, ende, startwert } = this.lage, { wahlIn } = staat;
      if (this.imLand && !staat.frei && !ende && (wahlIn === 1 || wahlIn === WAHL.rueckstandAb && !imFeldzug(startwert))) this.merke(wahlIn === 1 ? selbsttaetig('wahl', startwert) : 'jahr');
    }

    const k = this.kamera, ruhig = this.ruhig.matches;
    if (this.richtung.x || this.richtung.y) k.schiebe(this.richtung.x * 950 * vergangen, this.richtung.y * 950 * vergangen);
    if (this.menue.offen && this.menue.amStart && !ruhig) this.ziehe(vergangen);
    k.aktualisiere(vergangen, ruhig);
    this.sucheFeld();
    this.pruefe();
    // Unter Weltfenster, Büro und Studio ist vom Land nichts zu sehen. Dann bekommen sie die Rechenzeit.
    if (this.welt.offen) this.welt.zeichne(ruhig ? 2 : t / 1000);
    else if (!this.staat.offen && !this.duell.offen) this.buehne.zeichne({
      karte: this.karte, lage: this.lage, sekunden: vergangen, spielsekunden: laeuft ? vergangen * this.lage.zeit.tempo / gestreckt : 0,
      uhr: ruhig ? 2 : t / 1000, schwebt: this.schwebt, auswahl: this.auswahl, bauTyp: this.bauTyp, probe: this.probe, plaetze: this.plaetze, empfohlen: this.empfohlen,
      ebene: this.stimmung ? 'stimmung' : null, tagnacht: this.tagnacht && !this.bauTyp, verdeckt: this.fenster, kurioses: this.kurioses.bilder, umzug: this.kurioses.umzug, kundgebung: this.kundgebung,
      schnaps: this.spiel.schnapslage(), werke: this.werke, armee: this.armee, freieSicht: !this.verdeckt && !this.akte.offen && !this.menue.offen && !this.ende.offen && !this.buch.offen && !this.warum.wert,
      krieg: this.krieg.bild(this.schwebt, ruhig),
    });
    if (this.lagekarte.gross || t >= this.naechsteKarte) { this.naechsteKarte = t + 90; this.lagekarte.zeichne(this.karte, this.lage, this.stimmung); }
    this.zeigertext.aktualisiere();
    if (t >= this.naechsteAnzeige) this.zeigeAn(t);
  }

  /** In jedem Bild neu, denn auch die Karte kann sich unter der Maus bewegen. */
  sucheFeld(): void {
    this.schwebt = this.maus && !this.lagekarte.gross ? this.buehne.feldUnter(this.maus.x, this.maus.y, this.lage, !!this.bauTyp) : -1;
    this.leinwand.classList.toggle('schild', !!this.maus && !this.bauTyp && (this.kurioses.istHier(this.schwebt) || !this.stimmung && this.buehne.redetAuf(this.schwebt) || !!this.buehne.schildUnter(this.maus.x, this.maus.y) || this.krieg.unter(this.maus.x, this.maus.y) || this.streit.unter(this.maus.x, this.maus.y)));
  }

  /** Texte und Zahlen brauchen keine 60 Bilder pro Sekunde. */
  zeigeAn(t = performance.now()): void {
    this.naechsteAnzeige = t + 120;
    this.lage = this.spiel.lage();
    this.werke = this.spiel.werke();
    this.armee = this.spiel.armeefeld();
    this.holeKabinett();
    this.suchePodest();
    if (this.auswahl && !this.lage.gebaeude.some(g => g.nr === this.auswahl)) this.auswahl = 0;
    document.body.classList.toggle('auskunft-offen', this.schautHin);
    this.holeAngebot();
    const zu = this.staat.offen || this.welt.offen;
    for (const e of this.wurzel.querySelectorAll<HTMLElement>(DARUNTER)) if (e.inert !== zu) e.inert = zu;
    this.fenster = [...this.wurzel.querySelectorAll(FENSTER)].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => ({ x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }));
    // Der Pausenhinweis ist reiner Stil und hat kein eigenes Element.
    if (this.lage.zeit.pause) this.fenster.push({ x: innerWidth / 2, y: (this.wurzel.querySelector<HTMLElement>('.kopf')?.offsetHeight ?? 0) + (this.wurzel.querySelector('.offene-fragen:not([hidden])') ? 64 : 27), w: 260, h: 40 });
    for (const a of this.anzeigen) this.versuche(a, () => a.aktualisiere());
  }

  /** Gesetze ändern Preise, nach dem ersten Wahlsieg gilt für Wohnhäuser etwas Neues, und in `europa` bringt neues Land neue Bauplätze. Das Baumenü legt seine Karten nur dann neu. */
  private holeAngebot(): void {
    const liste = this.spiel.bauangebot(), preise = JSON.stringify([liste.map(b => [b.typ, b.geld, b.kosten, b.hinweise]), this.imLand ? 0 : this.karte.stand]);
    if (preise === this.preise) return;
    this.preise = preise;
    this.angebot = new Map(liste.map(b => [b.typ, b]));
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

  /** Hier geht jeder Befehl des Spielers durch, auch aus Büro, Akte, Handel und Welt. Sonst bliebe der Stempel stumm. */
  befiehl(b: Befehl): Ergebnis {
    const schutt = b.art === 'raeumeStadt' || b.art === 'abreissen' && this.lage.gebaeude.some(g => g.nr === b.gebaeude && g.typ === 'ruine');
    const e = this.spiel.befehl(b);
    this.ton.zuBefehl(b, e);
    this.kabinettFuer = '';
    if (e.ok) this.staat.merkeBefehl(b);
    if (e.ok && schutt) this.berater.geraeumt();
    if (e.ok && (b.art === 'entscheide' || b.art === 'schnapsidee')) this.selbst.monate.add(this.lage.zeit.monat);
    if (e.ok && b.art === 'innenstadt') this.selbst.staedte.add(b.stadt);
    return e;
  }

  tue(b: Befehl): Ergebnis {
    const e = this.befiehl(b);
    this.probeFuer = '';
    this.zeigeAn();
    return e;
  }

  /** Der Browser merkt sich den Wert als Vorschlag. `hier`: Er gilt auch gleich in der laufenden Partie. */
  stelleMitreden(wie: Mitreden, hier: boolean): void { this.stelleEin({ mitreden: wie }); if (hier) this.tue({ art: 'mitreden', wie }); }

  private holeKabinett(): void {
    const { monat, anteil } = this.lage.zeit, fuer = `${this.lage.startwert}:${monat}:${Math.floor(anteil * 4)}`;
    if (this.kabinettFuer === fuer) return;
    this.kabinettFuer = fuer;
    this.kabinett = this.spiel.kabinett();
  }

  /** Der Knopf, auf dem der Fokus lag, ist weg. Weiter geht es bei `e`, sonst im Büro, bei der offenen Akte, beim Knopf darüber oder beim Knopf „Büro“. Gewählt hat ihn niemand, deshalb heißt die Leertaste dort weiter Pause. */
  fangeFokus(e = ['.buero:not([hidden])', '.akte:not([hidden])', '.offene-fragen:not([hidden])', '.bueroknopf'].map(x => this.wurzel.querySelector<HTMLElement>(x)).find(x => x)): void {
    if (!e) return;
    e.focus({ preventScroll: true });
    this.gefangen = e;
    e.addEventListener('blur', () => { this.gefangen = null; }, { once: true });
  }
  /** Hier hat das Spiel den Fokus abgelegt, nicht du. Die Leertaste heißt dort weiter Pause, und ein neues Blatt darf ihn nehmen. */
  gefangen: HTMLElement | null = null;

  setzeTempo(stufe: number): void {
    this.befiehl({ art: 'tempo', tempo: TEMPI[stufe] });
    this.tue({ art: 'pause', an: false });
  }

  offeneFragen(): Entscheidung[] { return this.lage.ende ? [] : wartend(this.spiel.entscheidungen(), this.berater.fuehrtEin, this.akte.meldetSich); }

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
    // Neben der Karte steht sonst noch einen Augenblick, was vor dem Büro dort stand.
    if (!offen) this.berater.erneuere();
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

  /** Stimmungskarte: das ganze Land, jeder Bezirk in seiner Farbe. Danach geht es dorthin zurück, wo man vorher war. */
  schalteStimmung(an = !this.stimmung): void {
    an &&= this.imLand;
    const { x, y, entfernung } = this.kamera, neu = an !== this.stimmung;
    this.stimmung = an;
    document.body.classList.toggle('stimmung-an', an);
    if (an) {
      this.schalteKarte(false); this.waehleBau(null); this.staat.schalte(false); this.welt.schalte(false); this.markt.schalte(false); this.warum.zeige(null);
      if (neu) this.vorher = { x, y, entfernung };
      const orte = this.lage.gebaeude.filter(g => g.typ === 'sitz' || g.typ === 'stadtkern'), mitte = (n: number[]) => (Math.min(...n) + Math.max(...n)) / 2;
      this.kamera.fahreZu(mitte(orte.map(g => g.x)), mitte(orte.map(g => g.y)) + 1, GANZES_LAND, this.ruhig.matches);
    } else if (neu && this.vorher) { this.kamera.fahreZu(this.vorher.x, this.vorher.y, this.vorher.entfernung, this.ruhig.matches); this.vorher = null; }
    this.zeigeAn();
  }

  /** Führt an die Stelle, um die es geht: Bauplatz, Ruine, Handel oder ein Blatt im Büro. Entscheiden muss der Spieler selbst. */
  geheZu(z: Ziel, genauer: { satz?: number; stufe?: number } = {}): void {
    if (z.art === 'bauen') this.zeigeBauplatz(z.typ, z.feld);
    else if (z.art === 'raeumen') { this.zeigeFeld(z.feld); this.waehle(z.gebaeude); }
    else if (z.art === 'handel') this.schalteHandel(true, z.ware);
    else if (z.art === 'region') this.schalteWelt(true, 'karte', z.region);
    else if (z.art === 'streit') this.zeigeStreit();
    else this.staat.schlageAuf(BLATT[z.reiter], { ...z, ...genauer });
  }

  /** Schlägt den Zettel zum Streit im Zwischenland auf. */
  zeigeStreit(): void { this.streit.oeffne(); }

  /** Führt dorthin, wovon die Beraterin spricht. Ihr Satz oder ihre Fassung liegt dort schon als Entwurf bereit. */
  zeigeRat({ ziel, aktion: a }: Pick<Beratung, 'ziel' | 'aktion'>): void {
    if (!ziel) return;
    if (ziel.art !== 'staat') this.staat.schalte(false);
    this.geheZu(ziel, a?.art === 'antrag' ? { stufe: a.stufe } : a?.art === 'steuer' ? { satz: a.satz } : {});
    // Der Knopf zum Hinfahren steht ganz unten auf dem Blatt.
    if (a?.art === 'besuch') document.querySelector('.bu-besuch')?.scrollIntoView({ block: 'nearest' });
  }

  /** Fährt zur ersten Stadt eines Bezirks und wählt sie aus. Die Auskunft sagt dann, was dort fehlt, und das Baumenü liegt frei. */
  zeigeBezirk(nr: number): void {
    const stadt = this.karte.staedte.find(s => s.bezirk === nr);
    this.staat.schalte(false);
    if (!stadt) return;
    this.zeigeFeld(stadt.feld);
    this.waehle(this.karte.bebaut[stadt.feld]);
  }

  /** Der Start der Mondrakete ist gerade im Bild. So lange legt sich keine Akte darüber. */
  get schautZu(): boolean { return !this.verdeckt && this.buehne.startLaeuft; }

  /** Fährt zu einer Schnapsidee auf der Karte. Die Rakete hebt dabei noch einmal ab. */
  zeigeSchnapsidee(was: Schauplatz): void {
    this.schalteStaat(false); this.markt.schalte(false);
    if (this.stimmung) this.schalteStimmung(false);
    const b = this.buehne.schnapsblick(was);
    if (b) this.kamera.fahreZu(b.x, b.y, b.entfernung, this.ruhig.matches);
    if (was === 'rakete') this.buehne.zeigeStart();
  }

  /** Fährt zu einem großen Werk. Was hoch ist, braucht oben Platz, aber erst, wenn es so hoch steht: Beim Spatenstich läge der Bauplatz sonst hinter dem Baumenü. Beim Fest geht es näher heran. */
  zeigeWerk(was: Werk, fest = false): void {
    const w = this.werke.find(x => x.was === was);
    if (!w) return;
    const { x, y } = werkort(w, this.karte), { hoehe } = WERKPLAN[was], { drehung } = this.kamera, weg = hoehe * 0.6 * w.fortschritt;
    this.staat.schalte(false); this.markt.schalte(false); this.schalteKarte(false);
    if (this.stimmung) this.schalteStimmung(false);
    this.vorher = null;
    this.kamera.fahreZu(x - Math.sin(drehung) * weg, y - Math.cos(drehung) * weg, fest ? FESTNAH + hoehe * 1.7 : WERKNAH + hoehe, this.ruhig.matches);
  }

  /** Schlägt die Akte mit der offenen Entscheidung auf */
  zeigeEntscheidung(schluessel?: string): void { this.akte.oeffne(schluessel); }

  /** Wählt das Gebäude aus und fährt zum besten freien Feld, das sich auch anklicken lässt */
  zeigeBauplatz(typ: GebaeudeTyp, feld = this.spiel.bestesFeld(typ)): void {
    if (this.bauTyp !== typ) this.waehleBau(typ);
    this.empfohlen = this.treffbar(typ, feld);
    if (this.empfohlen >= 0) this.zeigeFeld(this.empfohlen);
  }

  /** Baut gleich dort, wohin der Rat zeigt, und fährt hin, damit man sieht, was entsteht. Gibt den Grund zurück, wenn es nicht geht. */
  baueGleich(typ: GebaeudeTyp, feld: number): string | null {
    const e = this.tue({ art: 'bauen', typ, feld });
    if (!e.ok) return e.grund;
    if (this.bauTyp) this.waehleBau(null);
    this.zeigeFeld(feld);
    return null;
  }

  /** Liegt das empfohlene Feld hinter einem Berg, nimmt der Rat das nächste, das ähnlich viel bringt. */
  private treffbar(typ: GebaeudeTyp, feld: number): number {
    const nah = Math.min(this.kamera.entfernung, ARBEITSNAH), n = this.karte.breite;
    if (feld < 0 || this.buehne.treffbar(feld, nah)) return feld;
    const wert = this.spiel.pruefeBau(typ, feld).ertrag * ERSATZ.ertrag, weit = (f: number) => Math.hypot(f % n - feld % n, Math.floor(f / n) - Math.floor(feld / n));
    const andere = this.spiel.bauplaetze(typ).filter(f => weit(f) <= ERSATZ.weit).sort((a, b) => weit(a) - weit(b));
    return andere.find(f => this.spiel.pruefeBau(typ, f).ertrag >= wert && this.buehne.treffbar(f, nah)) ?? feld;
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

  /** Anzeigen, Radio und andere Späße, leer, wenn der Schalter aus ist. Die Oberfläche fragt nur hier. */
  get satire(): Satire { return this.einstellungen.satire ? this.spiel.satire() : OHNE_SATIRE; }

  /** Wer gegen dich antritt, sonst null. Ohne den Schalter „Satire“ redet er nüchtern. Die Oberfläche fragt nur hier. */
  get gegner(): Gegenkandidat | null { return this.spiel.gegner(!this.einstellungen.satire); }

  stelleEin(neu: Partial<Einstellungen>): void {
    this.einstellungen = { ...this.einstellungen, ...neu };
    merkeEinstellungen(this.einstellungen);
    this.tagnacht = this.einstellungen.tagnacht;
    this.buehne.stelleGrafik(this.einstellungen.grafik);
    document.documentElement.dataset.schrift = String(this.einstellungen.schrift);
    this.ton.stelle();
    this.gefecht.stelle();
    if (Object.keys(neu).length) this.zeigeAn();
  }

  /** Taste für einen Reiter: öffnet ihn, wechselt dorthin oder schließt das Fenster wieder. */
  schalteReiter(reiter: Weltreiter): void { this.schalteWelt(!this.welt.offen || this.welt.reiter !== reiter, reiter); }

  waehleBau(typ: GebaeudeTyp | null): void {
    if (typ) { this.schalteKarte(false); this.staat.schalte(false); this.welt.schalte(false); this.markt.schalte(false); this.warum.zeige(null); if (this.stimmung) this.schalteStimmung(false); }
    this.bauTyp = this.bauTyp === typ ? null : typ;
    this.auswahl = 0;
    this.werkwahl = null;
    this.empfohlen = -1;
    this.probeFuer = '';
    this.leinwand.classList.toggle('baut', !!this.bauTyp);
    this.zeigeAn();
  }

  /** Das Podest sucht sich seinen Platz neu, sobald sich Monat, Karte oder Lage ändern, nicht in jedem Bild. */
  private suchePodest(): void {
    const { satire } = this.einstellungen, fuer = `${this.lage.startwert}/${this.lage.zeit.monat}/${this.karte.stand}/${this.spiel.kuriosstand()}/${satire}`;
    if (fuer !== this.podestFuer) { this.podestFuer = fuer; this.kundgebung = this.spiel.kundgebung(!satire); }
  }

  waehle(nr: number, werk: Werk | 'armee' | null = null): void {
    this.auswahl = nr;
    this.werkwahl = werk;
    this.zeigeAn();
  }

  /** Klick auf die Karte. Ein Ortsschild gilt als Klick auf die Stadt, ein Bezirksschild schlägt den Bezirk im Büro auf, das Podest und sein Schild den Wahlkampf. */
  klickeAuf(x: number, y: number, weiterbauen: boolean): void {
    this.zuletztGeklickt = performance.now();
    if (this.krieg.klick(x, y, weiterbauen) || this.streit.klick(x, y)) return;
    const s = this.bauTyp ? null : this.buehne.schildUnter(x, y);
    if (s?.art === 'bezirk') { this.nachgefragt = true; this.staat.schlageAuf('volk', { bezirk: s.nr }); return; }
    if (s?.art === 'gegner' || !s && !this.bauTyp && !this.stimmung && this.buehne.redetAuf(this.schwebt)) { this.staat.schlageAuf('wahlkampf'); return; }
    this.klick(s ? s.feld : this.schwebt, weiterbauen);
  }

  klick(feld: number, weiterbauen: boolean): void {
    if (feld < 0) return;
    if (!this.bauTyp) {
      const werk = this.buehne.werkAuf(feld) ?? (this.buehne.armeeAuf(feld) ? 'armee' : null), nr = this.karte.bebaut[feld];
      if (werk && !nr) { this.waehle(0, werk); return; }
      const typ = this.lage.gebaeude.find(g => g.nr === nr)?.typ;
      if (this.imLand && (typ === 'sitz' || typ === 'stadtkern')) this.nachgefragt = true;
      this.kurioses.klicke(feld, nr);
      this.waehle(nr);
      return;
    }
    const e = this.tue({ art: 'bauen', typ: this.bauTyp, feld });
    if (e.ok) this.empfohlen = -1;
    if (!e.ok) this.zeigertext.ruettle();
    else if (!weiterbauen) this.waehleBau(null);
  }

  private ersterBlick(): void { this.kamera.beginne(this.lage.gebaeude.find(g => g.typ === 'sitz')!, this.imLand); }
  /** Hinter dem Startbildschirm ist mehr vom Land zu sehen. Links liegt die Mappe, also rücken die Städte nach rechts. */
  startBlick(): void {
    this.vorher = null;
    this.schalteStimmung(false);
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

  /** Fährt dicht an eine Innenstadt heran, die gerade fertig geworden ist. Dort wird noch einmal gefeiert. */
  feiere(feld: number): void {
    this.waehleBau(null);
    this.zeigeFeld(feld, STADTNAH);
    this.buehne.feiere(feld % this.karte.breite, Math.floor(feld / this.karte.breite), this.ruhig.matches ? 0 : 0.7);
  }

  /** Fährt zu einem Feld, und zwar so nah, dass man dort auch arbeiten kann. */
  zeigeFeld(feld: number, nah = ARBEITSNAH): void {
    this.schalteKarte(false);
    this.vorher = null;
    if (this.stimmung) this.schalteStimmung(false);
    this.kamera.fahreZu(feld % this.karte.breite, Math.floor(feld / this.karte.breite), Math.min(this.kamera.entfernung, nah), this.ruhig.matches);
  }

  name(nr: number): string { return this.lage.gebaeude.find(g => g.nr === nr)?.name ?? ''; }

  /* ---------- Partie wechseln ---------- */

  private raeumeAuf(): void {
    this.auswahl = 0;
    this.werkwahl = null;
    this.empfohlen = -1;
    this.bauTyp = null;
    this.probeFuer = this.plaetzeFuer = '';
    this.probe = null;
    this.plaetze = [];
    this.leinwand.classList.remove('baut');
    this.vorher = null;
    this.stimmung = false;
    document.body.classList.remove('stimmung-an');
    this.nachgefragt = false;
    this.gezeigt.clear();
    this.schalteKarte(false);
    this.staat.schalte(false);
    this.welt.schalte(false);
    this.markt.schalte(false);
    this.warum.zeige(null);
    this.kabinettFuer = '';
    this.schlange.vergiss();
    this.krieg.vergiss();
    this.streit.vergiss();
    this.selbst.monate.clear();
    this.selbst.staedte.clear();
    this.depeschen.vergiss();
    this.welt.vergiss();
    this.karte = this.spiel.karte();
    this.lage = this.spiel.lage();
    this.faerbeBilder();
    this.kurioses.vergiss();
    this.podestFuer = '';
    this.lagekarte.vergiss();
    this.post.vergiss();
    this.einweihung.vergiss();
    this.titelblatt.vergiss();
    this.bericht.vergiss();
    this.leiste.vergiss();
    this.akte.vergiss();
    this.staat.vergiss();
    this.ende.vergiss();
    this.duell.vergiss();
    this.buch.vergiss();
    this.ton.vergiss();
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
    if (umfang === 'land') this.befiehl({ art: 'mitreden', wie: this.einstellungen.mitreden });
    this.raeumeAuf();
  }

  /** Der mitgelieferte Stand, in dem gerade der erste Schuss fällt. `false`: Er ließ sich nicht laden, und die laufende Partie geht weiter. */
  feldzug(stand: string): boolean {
    const text = mitErstemSchuss(stand, zufaelligerStartwert());
    if (!text || !this.spiel.laden(text).ok) return false;
    this.tue({ art: 'mitreden', wie: this.einstellungen.mitreden });
    // Ohne Pause und mit einfachem Tempo, auch wenn die Partie davor schneller lief
    this.setzeTempo(0);
    this.raeumeAuf();
    this.sichere();
    return true;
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
