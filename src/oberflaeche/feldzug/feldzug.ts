import './feldzug.css';
import type { Kamera } from '../../ansicht/kamera';
import { KRIEGSWORTE, type Bilanzsicht, type Gefechtsfolge, type Gelegenheit, type Kriegsauftrag, type Kriegsbefehl, type Kriegsbildlage, type Kriegsfrage, type Kriegsleiste, type Kriegsmeldung, type Ortsansicht } from '../../feldzugsicht';
import { fuelle } from '../../schnittstelle';
import { musikImKrieg } from '../../klang/lage';
import type { Lage } from '../../klang/stuecke';
import { gleiche, h } from '../buero/baustein';
import { druckwaechter, Schonfrist } from '../dom';
import type { Leitstand } from '../leitstand';
import { bilanzblatt } from './bilanzblatt';
import { Feldzugseinsatz } from './einsatz';
import { danachblatt, davorblatt } from './gefechtsblatt';
import { generalskarte, type Kartengriff } from './generalskarte';
import { kriegsblatt, type Blattgriff } from './kriegsblatt';
import { kriegsleiste } from './kriegsleiste';
import { Kriegston } from './kriegston';
import { haupttat, ortszettel, type Zettelgriff, type Zettelstand } from './ortszettel';
import { tischblatt } from './tisch';

/** So lange zählt der zweite Klick eines Doppelklicks nicht auf einem frischen Blatt, und so lange steht eine Meldung oder ein Fehler da. */
const SCHONFRIST_MS = 700, FUNK_MS = 8000, FEHLER_MS = 6000, NEU_MS = 1200;
/** Der Rückblick am Ende: der ganze Krieg in sechs Sekunden */
const RUECKBLICK_MS = 6000;
/** Aus dieser Entfernung sieht man einen Ort und seine Nachbarn. */
const ORTSNAH = 34;
/** Bis hierher steht der erste Hinweis. */
const HINWEIS_MONATE = 1;
const SEITE_AN_SEITE = 2;
/** Hier kann der Hinweis liegen, und so weit ist sein Rand von der Mitte des Rings weg. Um UMZUG muss ein anderer Platz freier sein, bevor er umzieht. */
const SEITEN = [['rechts', 58], ['unten', 58], ['oben', 58], ['links', 58], ['rechts', 120], ['links', 120]] as const, UMZUG = 2;

type Blatt = 'danach' | 'bilanz' | 'davor' | 'frage' | 'tisch' | null;
interface Kasten { e: HTMLElement; gedrueckt: () => boolean }
type Blick = Kamera['wohin'];
interface Fehler { wo: 'karte' | 'zettel' | 'blatt'; text: string; bis: number }

/**
 * Die Bedienung des Kriegs: links genau eine Karte, rechts höchstens ein Zettel oder Blatt, unten nichts.
 * Sie liest nur `spiel.krieg` und handelt nur über `leitstand.tue`. Was hier steht, ist Anzeige und kommt nie in den Spielstand.
 */
export class Tafel {
  private an = false;
  private da = false;
  private leiste: Kriegsleiste | null = null;
  private lage: Kriegsbildlage | null = null;
  private bilanz: Bilanzsicht | null = null;
  private frage: Kriegsfrage | null = null;
  /** Für welche Frage alles Folgende gilt. `gezeigt`: Sie ist durch die Schlange. `weg`: Du hast sie weggelegt */
  private fuer = ''; private gezeigt = false; private weg = false;
  private plan: string | null = null; private ziele: string[] = [];
  private amTisch = false; private bilanzDa = false;
  /** Das eine Gefecht, das du selbst führst: das Blatt davor und was es danach geändert hat */
  private davor: Gelegenheit | null = null; private danach: Gefechtsfolge | null = null;
  private ort = -1; private wahl: number[] = [];
  private offen = -1; private mehr = false; private daheim = false;
  private neuBis = 0; private fehler: Fehler | null = null;
  /** Ort des einen Hinweises am Anfang, -1 keiner */
  private hinweis = -1; private gelernt = false; private schild = { x: 0, y: 0 }; private neben = 0;
  private gehoert: Set<string> | null = null; private funk: { m: Kriegsmeldung; rest: number }[] = []; private ungelesen: Kriegsmeldung[] = []; private ansage = { text: '', bis: 0 };
  private rueckAb = -1; private zuletzt = 0;
  /** Die Front soll ins Bild, sobald Karte und Blatt daliegen. `zuvor`: So stand die Kamera, bevor ein Blatt aufging. `dorthin`: Dahin ist sie dafür gefahren */
  private holt = false; private zuvor: Blick | null = null; private dorthin: Blick | null = null; private lag = false;
  private readonly k = { leiste: this.kasten(), karte: this.kasten(), zettel: this.kasten(), blatt: this.kasten(), funk: this.kasten(), hinweis: this.kasten() };
  private readonly ton: Kriegston;
  private readonly ring = h('i', { class: 'fz-ring', 'aria-hidden': 'true', hidden: true });
  private readonly frist = new Schonfrist(SCHONFRIST_MS);
  private readonly klein = matchMedia('(max-width: 1259px)');

  constructor(private readonly leitstand: Leitstand) {
    const { karte, zettel, blatt, funk, hinweis } = this.k;
    this.ton = new Kriegston(leitstand);
    leitstand.wurzel.querySelector('.kopf .zweite')!.prepend(this.k.leiste.e);
    leitstand.wurzel.append(karte.e, this.ring, hinweis.e, funk.e, zettel.e, blatt.e);
  }
  /** Zwischen Drücken und Loslassen bleibt alles stehen, sonst ginge der Klick ins Leere. Was der Klick selbst auslöst, zeigt sich sofort. */
  private kasten(): Kasten {
    const e = h('section', { hidden: true }), haelt = druckwaechter(e); let geklickt = false;
    e.addEventListener('pointerdown', () => { geklickt = false; }, true); e.addEventListener('click', () => { geklickt = true; }, true);
    return { e, gedrueckt: () => !geklickt && haelt() };
  }
  private get krieg() { return this.leitstand.spiel.krieg; }

  /* ---------- Was der Leitstand wissen will ---------- */

  private get blatt(): Blatt { return this.danach ? 'danach' : this.bilanzDa ? 'bilanz' : this.davor ? 'davor' : this.frage && this.gezeigt && !this.weg ? 'frage' : this.amTisch && this.leiste ? 'tisch' : null; }
  get deckt(): boolean { return this.an && this.blatt !== null; }
  get zeigt(): boolean { return this.deckt || this.ort >= 0 || this.hinweis >= 0; }
  /** Kriegsrat und Frieden halten immer, auch weggelegt. Der Rest hängt am Regler und an der Einstellung. */
  get haelt(): boolean {
    if (!this.an) return false;
    if (this.bilanz || this.amTisch || this.davor || this.danach) return true;
    const immer = this.frage?.id === 'kriegsrat' || this.frage?.id === 'frieden';
    return immer || !(this.frage && this.weg) && this.leitstand.einstellungen.anhalten && this.krieg.haeltAn(this.leitstand.mitreden);
  }
  get uhr(): string { return !this.an || this.leitstand.lage.zeit.pause ? '' : this.haelt ? KRIEGSWORTE.leiste.steht : this.krieg.tempo() > 1 ? KRIEGSWORTE.leiste.zeit : ''; }
  /** Nach dem Vertrag klingt es einmal aus, bis die Bilanz zugeht. */
  get musik(): Lage | null {
    const { an, leiste: l, lage } = this; if (!an || !lage) return null;
    return l ? musikImKrieg({ wille: l.wir.wert, hauptBedroht: lage.orte.some(o => o.haupt && o.wer === 'wir' && o.umkaempft), stadtkampf: lage.orte.some(o => o.stadt && o.umkaempft) }) : 'nachdemgefecht';
  }
  /** Klicks auf der Karte gehören dem Krieg. */
  private get spielbar(): boolean { const l = this.leitstand; return this.an && !!this.leiste && !this.daheim && !l.bauTyp && !l.stimmung; }
  /** Nichts anderes liegt offen. */
  private get frei(): boolean { const l = this.leitstand; return !l.fensterOffen && !l.akte.offen && !l.menue.offen && !l.ende.offen && !l.buch.offen && !l.warum.wert && !l.bauTyp; }

  vergiss(): void {
    this.raeume();
    this.an = this.da = this.gelernt = this.daheim = this.mehr = false;
    this.offen = -1; this.gehoert = this.zuvor = this.dorthin = null; this.lag = this.holt = false; this.ton.vergiss(); this.schalteKlassen();
  }
  private raeume(): void {
    this.leiste = this.lage = this.bilanz = this.frage = this.plan = this.fehler = this.davor = this.danach = null;
    this.fuer = ''; this.gezeigt = this.weg = this.amTisch = this.bilanzDa = false;
    this.ort = this.hinweis = this.rueckAb = -1; this.wahl = []; this.funk = []; this.ungelesen = []; this.ansage.bis = 0;
    for (const k of Object.values(this.k)) { k.e.hidden = true; k.e.replaceChildren(); }
    this.ring.hidden = true;
  }
  private schalteKlassen(): void { const { classList } = document.body; classList.toggle('im-krieg', this.an && !this.daheim); classList.toggle('kriegsblatt', this.deckt); }

  /* ---------- Anzeigen ---------- */

  aktualisiere(): void {
    const { leitstand: l, krieg } = this, jetzt = performance.now(), vergangen = Math.min(250, jetzt - this.zuletzt), leiste = krieg.leiste(), b = krieg.bilanz();
    this.zuletzt = jetzt;
    if (!leiste && !b?.neu) { if (this.an) this.vergiss(); return; }
    this.an = true; this.leiste = leiste; this.lage = krieg.bild(); this.bilanz = !leiste && b?.neu ? b : null;
    const { frei } = this;
    if (frei) this.pruefeGefecht();
    if (!this.da && frei) this.da = this.holt = true;
    this.nimmFrage(leiste ? krieg.frage() : null, frei);
    if (this.bilanz && !this.bilanzDa && frei) { this.bilanzDa = true; this.raeumeTisch(); this.daheim = false; this.frist.beginne(); this.fasse('blatt'); }
    if (this.ort >= 0 && (!this.leiste || this.deckt || this.daheim || !frei || l.schautHin || l.leiste.offen)) this.legeZettel();
    this.pruefeWahl();
    if (this.fehler && jetzt > this.fehler.bis) this.fehler = null;
    this.hoereFunk(vergangen, frei);
    this.sucheHinweis(frei);
    if (this.lage && leiste) this.ton.grolle(this.lage, jetzt);
    this.zeichne(jetzt);
    this.schalteKlassen();
    this.macheLuecke();
    this.ruecke();
  }

  /** Liegt noch ein Gefecht da, hat jemand mittendrin die Seite geschlossen. Dann ist es verloren, und das steht gleich nach dem Laden da. */
  private pruefeGefecht(): void {
    const { krieg } = this, b = krieg.liegengeblieben(), vorher = b && krieg.gefechtsmoment();
    if (b && vorher && this.leitstand.befiehl({ art: 'krieg', befehl: b }).ok) { this.leitstand.sichere(); this.zeigeDanach(krieg.gefechtsfolge(vorher, true)); this.leiste = krieg.leiste(); this.lage = krieg.bild(); }
    /* Was vorbei ist, bevor du dich entschieden hast, bietet auch das Blatt nicht mehr an. */
    if (this.davor && !krieg.gelegenheit()) this.davor = null;
  }
  /** Eine neue Frage stellt sich an. Hereinlassen muss sie die Schlange, sonst lägen zwei Blätter da. */
  private nimmFrage(q: Kriegsfrage | null, frei: boolean): void {
    const fuer = q ? `${q.id}:${q.ort ?? ''}` : '';
    this.frage = q;
    if (fuer !== this.fuer) { this.fuer = fuer; this.gezeigt = this.weg = false; this.plan = null; this.ziele = (q?.ziele ?? []).filter(z => z.vorgabe).map(z => z.id); }
    const { schlange, lage } = this.leitstand;
    if (q && !this.gezeigt && !this.weg && frei && schlange.bitte('krieg', fuer, lage.zeit.monat) === 'ja') this.legeVor();
  }
  private legeVor(): void { this.gezeigt = true; this.weg = this.amTisch = this.daheim = false; this.raeumeTisch(); this.frist.beginne(); this.fasse('blatt'); }

  /** Wer gefallen ist oder nicht mehr dir selbst folgt, fällt aus der Auswahl. */
  private pruefeWahl(): void { if (this.wahl.length) { const da = new Set(this.lage!.gruppen.filter(g => this.fuehrbar(this.lage!.orte[g.ort])).flatMap(g => g.verbaende)); this.wahl = this.wahl.filter(v => da.has(v)); } }
  /** Hier führst du selbst. */
  private fuehrbar(o: Ortsansicht): boolean { return this.leiste?.abschnitte.find(a => a.nr === o.abschnitt)?.stufe === 'ichSelbst'; }
  private leuteIn(ort: number): number[] { return this.lage!.gruppen.filter(g => g.wer === 'wir' && g.ort === ort).flatMap(g => g.verbaende); }

  private hoereFunk(vergangen: number, frei: boolean): void {
    const alle = this.leiste ? this.krieg.funk(-Infinity) : [], erst = !this.gehoert, gehoert = this.gehoert ??= new Set();
    const neu = alle.filter(m => !gehoert.has(m.schluessel));
    for (const m of neu) gehoert.add(m.schluessel);
    if (!erst) this.ton.melde(neu);
    if (!erst && neu.length) { this.funk = [...neu.map(m => ({ m, rest: FUNK_MS })), ...this.funk].slice(0, SEITE_AN_SEITE); this.ungelesen = this.klein.matches ? [...neu, ...this.ungelesen] : []; }
    /* Nur was zu sehen ist, läuft ab. */
    if (this.klein.matches) this.funk = [];
    else if (frei && !this.deckt) this.funk = this.funk.map(x => ({ ...x, rest: x.rest - vergangen })).filter(x => x.rest > 0);
  }

  /** In den ersten Sekunden steht genau ein Hinweis da: der Klick auf einen orangen Ort. */
  private sucheHinweis(frei: boolean): void {
    const { leiste: l } = this;
    if (this.gelernt || !l || l.monat > HINWEIS_MONATE || l.auftrag || this.frage || !frei || this.daheim || this.deckt || this.ort >= 0) { this.hinweis = -1; if (l && (l.auftrag || l.monat > HINWEIS_MONATE)) this.gelernt = true; return; }
    if (this.hinweis < 0) { this.hinweis = this.besterOrt(); this.holeInsBild(this.hinweis); }
    if (this.hinweis >= 0) { this.schild = this.sucheSchild(this.hinweis); this.neben = this.sucheSeite(); }
  }
  private angreifbar(): Ortsansicht[] { const mit = this.wahl.length ? this.wahl : undefined; return this.lage!.orte.filter(o => o.wer === 'die' && !this.krieg.vorschau(o.nr, mit).geht).sort((a, b) => a.ort[1] - b.ort[1] || a.ort[0] - b.ort[0]); }
  /** Wo es gerade am besten aussieht. Am liebsten dort, wo der gewählte Plan entlangführt, solange das nicht scheitert. */
  private besterOrt(): number {
    const wert = (o: Ortsansicht): number => { const { wir, die } = this.krieg.vorschau(o.nr); return wir / Math.max(1, die[0] + die[1]); }, alle = this.angreifbar(), plan = alle.filter(o => this.leiste!.general.naechste.includes(o.nr) && this.krieg.vorschau(o.nr).urteil !== 'scheitert'), l = plan.length ? plan : alle;
    return l.length ? l.reduce((a, b) => wert(b) > wert(a) ? b : a).nr : -1;
  }

  private zeichne(jetzt: number): void {
    const { leiste: l, frage: q, k, blatt } = this, zeige = ({ e, gedrueckt }: Kasten, neu: HTMLElement | null): void => { if (gedrueckt()) return; if (neu) gleiche(e, neu); else if (!e.hidden) { e.hidden = true; e.replaceChildren(); } };
    const f = (wo: Fehler['wo']): string => this.fehler?.wo === wo ? this.fehler.text : '', rat = q?.id === 'kriegsrat';
    zeige(k.leiste, l && kriegsleiste(l, this.daheim, !!q && !this.gezeigt || l.tischRuft, blatt === 'tisch', { tisch: () => this.schalteTisch(), waren: () => this.schalteDaheim() }));
    zeige(k.karte, l && !this.daheim && !(rat && blatt === 'frage') ? generalskarte(l, { offen: this.offen, mehr: this.mehr, wartet: q && this.weg ? q.kopf : null, funk: this.ungelesen.length, ansage: jetzt < this.ansage.bis ? this.ansage.text : '', neu: jetzt < this.neuBis, fehler: f('karte'), selbst: this.davor || this.danach || q?.id === 'stadt' ? null : this.krieg.gelegenheit() }, this.mehr ? this.krieg.stube() : null, this.kartengriff) : null);
    const z = this.zettelstand(f('zettel'));
    zeige(k.zettel, z && ortszettel(z, this.zettelgriff));
    const t = blatt === 'tisch' || blatt === 'frage' && q!.id === 'frieden' ? this.krieg.tisch() : null;
    zeige(k.blatt, blatt === 'danach' ? danachblatt(this.danach!, () => this.legeDanach()) : blatt === 'davor' ? davorblatt(this.davor!, f('blatt'), { weiter: () => this.fuehreSelbst(), doch: () => this.lassDoch() })
      : blatt === 'bilanz' ? bilanzblatt(this.bilanz!, this.monat, { heim: () => this.heim(), rueckblick: () => { this.rueckAb = this.rueckAb < 0 ? performance.now() : -1; if (this.rueckAb >= 0) this.holt = true; this.aktualisiere(); } })
      : t ? tischblatt(t, l!.general.name.split(' ').at(-1)!, blatt === 'frage' ? q!.text : '', f('blatt'), { unterschreibe: () => this.unterschreibe(), steheAuf: () => this.steheAuf(), spaeter: () => this.blattgriff.spaeter(), streiche: ziel => { this.tue({ art: 'streichen', ziel }, 'blatt'); } })
        : blatt === 'frage' ? kriegsblatt(q!, this.plan, this.ziele, this.haelt, f('blatt'), this.blattgriff) : null);
    zeige(k.funk, this.funk.length && !this.deckt && !this.daheim ? h('section', { class: 'fz-funk', 'aria-label': KRIEGSWORTE.karte.funk, role: 'log' }, ...this.funk.map(({ m }) => h('button', { class: `papier ${m.schwer ? 'schwer' : m.wie}`, 'data-merk': m.schluessel, onclick: () => { this.funk = this.funk.filter(x => x.m !== m); this.zeigeMeldung(m); } }, m.schwer && h('b', { role: 'img', 'aria-label': 'Schlechte Nachricht' }, '!'), m.wie === 'gut' && h('b', { role: 'img', 'aria-label': 'Gute Nachricht' }, '✓'), m.text))) : null);
    const o = this.hinweis < 0 ? null : this.lage!.orte[this.hinweis], w = KRIEGSWORTE.hinweis;
    zeige(k.hinweis, o && h('section', { class: `fz-hinweis ${SEITEN[this.neben][0]}`, role: 'status' }, h('span', {}, w.farben), h('b', {}, fuelle(w.klick, { o: o.name })), h('small', {}, l!.general.naechste.includes(o.nr) && `${fuelle(w.plan, { was: l!.general.plan })} `, w.taste)));
    this.ring.hidden = !o;
  }
  private zettelstand(fehler: string): Zettelstand | null {
    if (this.ort < 0 || !this.lage || !this.leiste) return null;
    const ort = this.lage.orte[this.ort], hier = this.leuteIn(ort.nr), seins = ort.wer === 'die';
    return { ort, vorschau: seins ? this.krieg.vorschau(ort.nr, this.wahl.length ? this.wahl : undefined) : null, halt: seins ? null : this.krieg.haltevorschau(ort.nr), dran: this.leiste.auftrag?.ort === ort.nr, hier: hier.length, wahl: this.wahl.length, da: this.wahl.some(v => hier.includes(v)), waehlbar: !seins && hier.length > 0 && this.fuehrbar(ort), fehler };
  }

  /** In jedem Bild. Der Hinweis bleibt an seinem Ort, auch wenn die Karte wandert. */
  bild(schwebt: number, ruhig: boolean): Kriegsauftrag | null {
    const { leitstand: l, blatt, frage } = this, lage = this.krieg.bild(blatt === 'frage' ? this.plan : null, this.monat ?? undefined);
    if (!lage) return null;
    const m = l.maus, unter = m && this.an ? this.treffer(m.x, m.y, schwebt)?.ort ?? -1 : this.krieg.ortBei(schwebt), a = { lage, schwebt: unter, wahl: this.danach?.ort ?? this.davor?.ort ?? (this.ort >= 0 ? this.ort : blatt === 'frage' ? frage!.ort ?? -1 : -1), verbaende: this.wahl, ruhig };
    this.ruecke();
    return a;
  }
  /** Schilder schweben über ihrem Ort, manchmal über dem nächsten. Der Ring gehört dorthin, wo der Klick wirklich trifft: in die Mitte des höchsten Streifens, vom Ortspunkt aus gemessen. */
  private sucheSchild(nr: number): { x: number; y: number } {
    const [x, y] = this.lage!.orte[nr].ort, { kamera, buehne } = this.leitstand, p = kamera.aufSchirm(x, 0.3, y); let best = { x: 0, y: 0 }, hoechst = 0;
    for (const dx of [0, -45, 45]) for (let dy = -130, lauf = 0; dy <= 60; dy += 6) {
      lauf = buehne.kriegUnter(p.x + dx, p.y + dy)?.ort === nr ? lauf + 1 : 0;
      if (lauf > hoechst) { hoechst = lauf; best = { x: dx, y: dy - (lauf - 1) * 3 }; }
    }
    return best;
  }
  private ruecke(): void {
    if (this.hinweis < 0 || !this.lage) return;
    const [x, y] = this.lage.orte[this.hinweis].ort, p = this.leitstand.kamera.aufSchirm(x, 0.3, y), { e } = this.k.hinweis;
    const sx = p.x + this.schild.x, sy = p.y + this.schild.y;
    this.ring.style.transform = `translate(${sx}px, ${sy}px)`;
    const [hx, hy] = this.hinweisort(this.neben, sx, sy);
    e.style.transform = `translate(${hx}px, ${hy}px)`;
  }
  private hinweisort(platz: number, x: number, y: number): [number, number] {
    const [wo, weit] = SEITEN[platz], { offsetWidth: w, offsetHeight: g } = this.k.hinweis.e;
    return wo === 'rechts' ? [x + weit, y - g / 2] : wo === 'links' ? [x - weit - w, y - g / 2] : [x - w / 2, wo === 'unten' ? y + weit : y - weit - g];
  }
  /** Der Hinweis liegt dort, wo er am wenigsten Schilder und Leute verdeckt, vor allem nicht das Schild, auf das er zeigt. */
  private sucheSeite(): number {
    const { kamera: k, buehne } = this.leitstand, [ox, oy] = this.lage!.orte[this.hinweis].ort, p = k.aufSchirm(ox, 0.3, oy), { offsetWidth: w, offsetHeight: g } = this.k.hinweis.e, { e: karte } = this.k.karte, kopf = karte.offsetTop;
    const stoert = SEITEN.map((_, i) => { const [x, y] = this.hinweisort(i, p.x + this.schild.x, p.y + this.schild.y); let n = x < karte.offsetLeft + karte.offsetWidth || x + w > k.breite || y < kopf || y + g > k.hoehe ? 99 : 0; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) { const t = buehne.kriegUnter(x + w * i / 8, y + g * j / 4); if (t) n += t.ort === this.hinweis ? 3 : 1; } return n; });
    const best = stoert.indexOf(Math.min(...stoert)); return w && stoert[this.neben] > stoert[best] + UMZUG ? best : this.neben;
  }
  /** So weit ist der Rückblick, sonst null */
  private get monat(): number | null {
    if (this.rueckAb < 0 || !this.bilanz) return null;
    const n = Math.floor((performance.now() - this.rueckAb) / RUECKBLICK_MS * this.bilanz.verlauf.length);
    if (n >= this.bilanz.verlauf.length) { this.rueckAb = -1; return null; }
    return n;
  }

  /* ---------- Kamera ---------- */

  /** Das ganze Kriegsgebiet in die Lücke zwischen Karte und Blatt, so wie sie gerade daliegen */
  private zeigeFront(): void {
    const { kamera: k, ruhig, wurzel } = this.leitstand, [x0, y0, x1, y1] = this.lage!.fenster, { karte: { e: karte }, blatt: { e: blatt } } = this.k, kopf = wurzel.querySelector<HTMLElement>('.kopf')!.offsetHeight, unten = 4 * parseFloat(getComputedStyle(document.documentElement).fontSize);
    const links = karte.hidden ? 0 : karte.offsetLeft + karte.offsetWidth, rechts = blatt.hidden ? 0 : k.breite - blatt.offsetLeft, m = Math.min((k.breite - links - rechts) / (x1 - x0 + 1), (k.hoehe - kopf - unten) / ((y1 - y0) * 0.95));
    /* Neben einem Blatt rückt sie dicht an dessen Rand. So bleibt das Ende der Karte dahinter. */
    const mitte = rechts ? k.breite - rechts - (x1 - x0 + 1) / 2 * m : (links + k.breite) / 2;
    k.fahreZu((x0 + x1) / 2 + (k.breite / 2 - mitte) / m, (y0 + y1) / 2 - (kopf - unten) / 2 / m, k.massstab * k.entfernung / m, ruhig.matches);
  }
  /** Kein Blatt deckt die Front zu: Die Karte rückt in die Lücke daneben und danach zurück. Hast du sie inzwischen selbst bewegt, bleibt sie, wo sie ist. */
  private macheLuecke(): void {
    const { kamera: k, ruhig } = this.leitstand, liegt = this.deckt && !!this.lage, { wohin } = k;
    if (liegt && !this.lag) {
      const e = this.k.blatt.e, dort = k.dort(wohin.x, wohin.y, wohin.entfernung), zu = this.lage!.orte.some(o => { const p = dort.aufSchirm(o.ort[0], 0.3, o.ort[1]); return p.x < 0 || p.x > k.breite || p.y < 0 || p.y > k.hoehe || p.x > e.offsetLeft && p.y < e.offsetTop + e.offsetHeight; });
      this.zuvor = this.holt ? null : wohin; this.dorthin = null; this.holt ||= zu;
    } else if (!liegt && this.lag && this.dorthin && (['x', 'y', 'entfernung'] as const).every(a => Math.abs(wohin[a] - this.dorthin![a]) < 0.1)) {
      if (this.zuvor) k.fahreZu(this.zuvor.x, this.zuvor.y, this.zuvor.entfernung, ruhig.matches); else this.holt = true;
    }
    this.lag = liegt;
    if (!this.holt || !this.lage) return;
    this.holt = false; this.zeigeFront(); this.dorthin = k.wohin;
  }
  private zeigeOrt(nr: number): void { const { karte } = this.leitstand, [x, y] = this.lage!.orte[nr].ort; this.leitstand.zeigeFeld(Math.round(y) * karte.breite + Math.round(x), ORTSNAH); }
  /** Fährt nur hin, wenn der Ort am Rand oder hinter Karte und Zettel liegt. */
  private holeInsBild(nr: number): void {
    if (nr < 0) return;
    const k = this.leitstand.kamera, { wohin } = k, [x, y] = this.lage!.orte[nr].ort, p = k.dort(wohin.x, wohin.y, wohin.entfernung).aufSchirm(x, 0.3, y), rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    if (p.x < 30 * rem || p.x > k.breite - 34 * rem || p.y < 16 * rem || p.y > k.hoehe - 8 * rem) k.fahreZu(x, y, wohin.entfernung, this.leitstand.ruhig.matches);
  }
  private zeigeMeldung(m: Kriegsmeldung): void { if (m.ort !== null) this.zeigeOrt(m.ort); this.aktualisiere(); }

  /* ---------- Bedienen ---------- */

  private tue(b: Kriegsbefehl, wo: Fehler['wo']): boolean {
    const e = this.leitstand.befiehl({ art: 'krieg', befehl: b });
    this.fehler = e.ok ? null : { wo, text: e.grund, bis: performance.now() + FEHLER_MS };
    this.leitstand.zeigeAn();
    return e.ok;
  }
  /** Nach einem Klick auf nichts gehört die Tastatur wieder der Karte. Ein Blatt nimmt sie nur, wenn sie niemand hat oder das Spiel sie selbst abgelegt hat. */
  private fasse(k: 'blatt' | 'zettel' | 'karte', sicher = false): void {
    requestAnimationFrame(() => { const { e } = this.k[k], hat = document.activeElement; if (!e.hidden && (sicher || !hat || hat === document.body || !hat.isConnected || hat === this.leitstand.gefangen || k !== 'blatt')) (k === 'karte' ? e.querySelector<HTMLElement>('button') : e)?.focus({ preventScroll: true }); });
  }
  private oeffne(nr: number, taste = false): void {
    this.amTisch = false; this.ort = nr; this.gelernt = true; this.fehler = null;
    if (this.leitstand.leiste.offen) this.leitstand.leiste.oeffne(null);
    if (this.leitstand.warum.wert) this.leitstand.warum.zeige(null);
    this.holeInsBild(nr);
    this.leitstand.waehle(0);
    if (taste) this.fasse('zettel');
  }
  private legeZettel(): void { this.ort = -1; this.wahl = []; if (this.fehler?.wo === 'zettel') this.fehler = null; }
  /** Bevor ein Blatt aufgeht, gehen Zettel und Auskunft zu. Sonst schlösse Esc zuerst, was darunter niemand sieht. Ohne `waehle`, denn das zeichnete mitten im Zeichnen noch einmal. */
  private raeumeTisch(): void { this.legeZettel(); this.leitstand.auswahl = 0; this.leitstand.werkwahl = null; }
  /** Der nächste Ort an der Linie, von Nord nach Süd. Der erste ist der beste. */
  private naechster(eigene: boolean, taste = true): void {
    const l = eigene ? this.lage!.orte.filter(o => o.wer === 'wir' && this.leuteIn(o.nr).length).sort((a, b) => a.ort[1] - b.ort[1]) : this.angreifbar(), i = l.findIndex(o => o.nr === this.ort);
    if (l.length) this.oeffne(i < 0 && !eigene && !this.wahl.length ? this.besterOrt() : l[(i + 1) % l.length].nr, taste);
  }
  private schalteTisch(): void {
    if (this.frage?.id === 'frieden' && this.blatt !== 'frage') { this.legeVor(); this.leitstand.zeigeAn(); return; }
    if (this.blatt === 'frage' || !this.leiste) return;
    this.amTisch = !this.amTisch; this.daheim = false;
    if (this.amTisch) { this.raeumeTisch(); this.frist.beginne(); this.fasse('blatt'); }
    this.leitstand.zeigeAn();
  }
  private schalteDaheim(): void { this.daheim = !this.daheim; this.legeZettel(); this.amTisch = false; this.leitstand.zeigeAn(); }

  private antworte(id: string): void {
    const q = this.frage, w = q?.wahl.find(x => x.id === id); if (!q || !w || this.frist.gilt) return;
    const rat = q.id === 'kriegsrat';
    /* Selbst führen ist noch keine Antwort. Erst liegt da, worum es geht. */
    if (w.gefecht) { this.fragSelbst(); return; }
    if (!this.tue((q.ziele ? { ...w.befehl, ziele: this.ziele } : w.befehl) as Kriegsbefehl, 'blatt')) return;
    /* Gleich nach dem Kriegsrat gehört der Schirm dem ersten Hinweis. */
    if (!rat) this.leitstand.schlange.lassEinen();
  }

  /* ---------- Selbst führen ---------- */

  private fragSelbst(): void {
    const g = this.krieg.gelegenheit(); if (!g) return;
    this.raeumeTisch(); this.amTisch = this.daheim = false; this.fehler = null; this.davor = g; this.frist.beginne(); this.leitstand.zeigeAn(); this.fasse('blatt', true);
  }
  /** Lag die Frage noch offen, liegt sie jetzt wieder da. */
  private lassDoch(): void { if (this.frist.gilt) return; this.davor = null; this.fehler = null; this.frist.beginne(); this.leitstand.zeigeAn(); if (this.deckt) this.fasse('blatt', true); }
  /** Bis zum ersten Schuss ist nichts verbraucht. Der Einsatz meldet dem Feldzug selbst, wann es losgeht und wie es steht. */
  private fuehreSelbst(): void {
    const { davor: g, leitstand: l } = this, auftrag = this.krieg.gefechtFuer(); if (this.frist.gilt || !g || !auftrag) return;
    void l.gefecht.beginneEinsatz(new Feldzugseinsatz(l, g, auftrag, (folge, hinweis) => {
      if (folge) this.zeigeDanach(folge); else { this.davor = hinweis ? g : null; this.fehler = hinweis ? { wo: 'blatt', text: hinweis, bis: Infinity } : null; }
      l.zeigeAn(); if (this.deckt) this.fasse('blatt', true);
    }));
  }
  private zeigeDanach(folge: Gefechtsfolge | null): void {
    if (!folge) return;
    /* Was auf dem Blatt steht, sagt der Funk nicht noch einmal. */
    for (const m of this.krieg.funk(-Infinity)) this.gehoert?.add(m.schluessel);
    this.davor = null; this.daheim = this.amTisch = false; this.raeumeTisch(); this.danach = folge; this.frist.beginne(); this.fasse('blatt', true);
  }
  private legeDanach(): void { if (this.frist.gilt) return; this.danach = null; this.leitstand.schlange.lassEinen(); this.leitstand.zeigeAn(); }

  private unterschreibe(): void { if (this.frist.gilt) return; if (this.blatt === 'frage') this.antworte('unterschreiben'); else if (this.tue({ art: 'unterschreiben' }, 'blatt')) this.amTisch = false; }
  private steheAuf(): void { if (this.blatt === 'frage') this.antworte('weiter'); else { this.amTisch = false; this.leitstand.zeigeAn(); } }
  /** Die Bilanz ist gelesen, der Krieg vorbei. Es geht zurück an den Rhein. */
  private heim(): void {
    if (this.frist.gilt || !this.tue({ art: 'gelesen' }, 'blatt')) return;
    this.leitstand.zurHauptstadt(this.leitstand.ruhig.matches);
  }

  private readonly blattgriff: Blattgriff = {
    waehle: i => this.antworte(this.frage!.wahl[i].id),
    schau: plan => { if (plan !== this.plan) { this.plan = plan; this.aktualisiere(); } },
    ziel: id => { this.ziele = this.ziele.includes(id) ? this.ziele.filter(x => x !== id) : [...this.ziele, id]; this.aktualisiere(); },
    spaeter: () => { this.weg = true; this.leitstand.zeigeAn(); },
  };
  private readonly kartengriff: Kartengriff = {
    befiehl: b => { this.tue(b, 'karte'); }, klappe: nr => { this.offen = this.offen === nr ? -1 : nr; this.aktualisiere(); }, mehr: () => { this.mehr = !this.mehr; this.aktualisiere(); },
    zeige: nr => { this.zeigeOrt(nr); this.oeffne(nr); }, anderes: nr => { if (this.tue({ art: 'vorschlag', wahl: 'warte' }, 'karte')) { this.ort = nr; this.naechster(false, false); } },
    hole: () => { this.legeVor(); this.leitstand.zeigeAn(); }, selbst: () => this.fragSelbst(),
    funk: () => { const m = this.ungelesen[0]; this.ungelesen = []; this.ansage = { text: m?.text ?? '', bis: performance.now() + FUNK_MS }; if (m) this.zeigeMeldung(m); },
  };
  private readonly zettelgriff: Zettelgriff = {
    nimm: () => { if (this.tue({ art: 'auftrag', ort: this.ort }, 'zettel')) this.fertig(); }, loesche: () => { if (this.tue({ art: 'auftrag', ort: null }, 'zettel')) this.fertig(); }, spaeher: () => { this.tue({ art: 'aufklaeren', ort: this.ort }, 'zettel'); },
    abbrechen: () => { if (this.tue({ art: 'abblasen', ort: this.ort }, 'zettel')) this.fertig(); }, dazu: () => { this.wahl = [...new Set([...this.wahl, ...this.krieg.vorschau(this.ort, this.wahl).dazu?.verbaende ?? []])]; this.aktualisiere(); },
    angreifen: () => this.fuehre('angriff', this.ort, 'zettel'), hierher: () => this.fuehre('marsch', this.ort, 'zettel'), halt: () => { if (this.tue({ art: 'halt', verbaende: this.wahl }, 'zettel')) this.fertig(); },
    waehle: () => { this.wahl = this.leuteIn(this.ort); this.aktualisiere(); }, weiter: () => this.naechster(false, false), selbst: () => this.fragSelbst(), zu: () => { this.zu(); },
  };
  private fuehre(art: 'marsch' | 'angriff', ziel: number, wo: Fehler['wo']): void { if (this.tue({ art, verbaende: this.wahl, ziel }, wo)) this.fertig(); }
  private fertig(): void { this.legeZettel(); this.neuBis = performance.now() + NEU_MS; this.leitstand.zeigeAn(); }

  /* ---------- Maus und Tasten ---------- */

  private treffer(x: number, y: number, schwebt = this.leitstand.schwebt): { ort: number; gruppe: number | null } | null {
    const nr = this.krieg.ortBei(schwebt);
    return this.leitstand.buehne.kriegUnter(x, y) ?? (nr < 0 ? null : { ort: nr, gruppe: null });
  }
  unter(x: number, y: number): boolean { return this.spielbar && !this.nurBlatt && !!this.treffer(x, y); }
  /** Solange so ein Blatt daliegt, gilt nur es. Am Tisch darf man sich noch umsehen. */
  private get nurBlatt(): boolean { return this.blatt !== null && this.blatt !== 'tisch'; }

  /** Klick auf einen Ort öffnet seinen Zettel. Sind Leute gewählt, ist der Ort ihr Ziel. Daneben schließt er ihn. */
  klick(x: number, y: number, dazu: boolean): boolean {
    if (!this.spielbar) return false;
    if (this.nurBlatt) return true;
    const t = this.treffer(x, y); if (!t) { this.legeZettel(); return false; }
    const o = this.lage!.orte[t.ort], hier = this.leuteIn(o.nr);
    if (o.wer === 'wir' && this.fuehrbar(o) && hier.length && (!this.wahl.length || dazu || this.wahl.some(v => hier.includes(v)))) { const g = this.lage!.gruppen.find(e => e.nr === t.gruppe && e.wer === 'wir'); this.wahl = [...new Set([...dazu ? this.wahl : [], ...g?.verbaende.length ? g.verbaende : hier])]; }
    this.oeffne(o.nr);
    return true;
  }
  /** Rechte Taste: Die gewählten Leute gehen gleich los, ohne Zettel. */
  rechts(x: number, y: number): boolean {
    if (!this.spielbar || this.nurBlatt) return false;
    const t = this.wahl.length ? this.treffer(x, y) : null;
    if (t) { this.fuehre(this.lage!.orte[t.ort].wer === 'die' ? 'angriff' : 'marsch', t.ort, 'karte'); return true; }
    return this.zu();
  }
  taste(e: KeyboardEvent): boolean {
    if (!this.an || !this.leiste || !this.frei || this.leitstand.stimmung) return false;
    const { blatt } = this, t = e.key.toLowerCase(), i = ['1', '2', '3', '4'].indexOf(t);
    if (blatt === 'davor' || blatt === 'danach') {
      /* Enter drückt den großen Knopf. Auf einem Knopf tut es der Browser. */
      if (e.key === 'Enter' && !((e.target as HTMLElement) instanceof HTMLButtonElement)) { e.preventDefault(); if (blatt === 'davor') this.fuehreSelbst(); else this.legeDanach(); return true; }
      return ['o', 'n', 'g', 'f'].includes(t) || i >= 0;
    }
    if (blatt === 'frage' && this.frage!.id !== 'frieden' && i >= 0) { if (this.frage!.wahl[i]) this.antworte(this.frage!.wahl[i].id); return true; }
    if (t === 'f' && this.krieg.gelegenheit()) { this.fragSelbst(); e.preventDefault(); return true; }
    if (blatt === 'frage') return ['o', 'n', 'g'].includes(t);
    if (['o', 'n', 'g'].includes(t)) this.daheim = false;
    if (t === 'o') this.naechster(e.shiftKey);
    else if (t === 'n') this.schalteTisch();
    else if (t === 'g') { this.amTisch = false; this.leitstand.zeigeAn(); this.fasse('karte'); }
    else if (e.key === 'Enter' && !((e.target as HTMLElement) instanceof HTMLButtonElement)) { const z = this.zettelstand(''), tat = z && haupttat(z, this.zettelgriff); if (!tat) return false; tat.tu(); }
    else return false;
    e.preventDefault();
    return true;
  }
  /** Schließt, was gerade obenauf liegt. `false`: Es gab nichts. */
  zu(): boolean {
    if (!this.an || this.daheim) return false;
    if (this.blatt === 'danach') this.legeDanach();
    else if (this.blatt === 'bilanz') this.heim();
    else if (this.blatt === 'davor') this.lassDoch();
    else if (this.blatt === 'frage') this.blattgriff.spaeter();
    else if (this.blatt) this.steheAuf();
    else if (this.ort >= 0 || this.wahl.length) { this.legeZettel(); this.leitstand.zeigeAn(); }
    else if (this.mehr || this.offen >= 0) { this.mehr = false; this.offen = -1; this.leitstand.zeigeAn(); }
    else return false;
    return true;
  }
}
