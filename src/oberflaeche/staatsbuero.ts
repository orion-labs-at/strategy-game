import './buero.css';
import { GEGNERRAHMEN, imBezirk, TISCH, type Amt, type Befehl, type PolitikAnsicht } from '../schnittstelle';
import { gleiche, h } from './buero/baustein';
import type { Buero, Seite, Ziel } from './buero/blatt';
import { Gesetze } from './buero/gesetze';
import { Haushalt } from './buero/haushalt';
import { Kabinett } from './buero/kabinett';
import { Presse } from './buero/presse';
import { Schnapsideen } from './buero/schnapsideen';
import { Schreibtisch } from './buero/schreibtisch';
import { Tendenz } from './buero/tendenz';
import { Volk } from './buero/volk';
import { Wahlkampf } from './buero/wahlkampf';
import { druckwaechter, zeigeRest } from './dom';
import type { Bueroblatt, Leitstand } from './leitstand';

const REITER: readonly [Bueroblatt, string][] = [['schreibtisch', 'Schreibtisch'], ['kabinett', TISCH.titel], ['haushalt', 'Haushalt'], ['volk', 'Volk'], ['gesetze', 'Gesetze'], ['presse', 'Presse'], ['schnapsideen', 'Schnapsideen'], ['wahlkampf', GEGNERRAHMEN.reiter]];
/** So lange bleibt eine Rückmeldung stehen */
const HINWEIS_MS = 5000;

/** Das Büro: ein Schreibtisch, vier Akten, eine Schublade und vor der Wahl die Gegenseite. Es füllt alles unter der Kopfleiste, das Spiel läuft weiter. */
export class Staatsbuero implements Buero {
  offen = false;
  /** Der erste Auftritt am Kabinettstisch, bevor es losgeht. Die Uhr steht, und es gibt nur dieses eine Blatt. */
  auftritt = false;
  /** Was seit dem Öffnen des ersten Auftritts befohlen wurde, und der Stand davor */
  private anfang = '';
  private befohlen: Befehl[] = [];
  politik!: PolitikAnsicht;
  readonly tendenz = new Tendenz();
  private blatt: Bueroblatt = 'schreibtisch';
  private readonly seiten: Record<Bueroblatt, Seite> & { kabinett: Kabinett };
  private hinweis: { text: string; schlecht: boolean; bis: number } | null = null;
  private partie = '';
  private stand = '';
  /** Steigt bei jeder Auswahl und jedem Befehl */
  private zug = 0;
  private readonly kasten = h('section', { class: 'buero', 'aria-label': 'Büro', tabindex: -1, hidden: true });
  private readonly gedrueckt = druckwaechter(this.kasten);

  constructor(readonly leitstand: Leitstand) {
    this.seiten = { schreibtisch: new Schreibtisch(this), kabinett: new Kabinett(this), haushalt: new Haushalt(this), volk: new Volk(this), gesetze: new Gesetze(this), presse: new Presse(this), schnapsideen: new Schnapsideen(this), wahlkampf: new Wahlkampf(this) };
    this.kasten.addEventListener('scroll', () => this.rolle(), true);
    new ResizeObserver(() => this.rolle()).observe(this.kasten);
    leitstand.wurzel.append(this.kasten);
  }

  private rolle(): void { zeigeRest(this.kasten.querySelector('.bu-blatt')); }
  /** Auch ein anderer Stand derselben Partie ist eine andere Partie. Entwürfe von vorhin gelten dort nicht. */
  vergiss(): void { this.partie = ''; }

  /** Ohne Blatt liegt das zuletzt offene oben. Wer schon im Büro ist, blättert nur um. */
  schalte(offen: boolean, blatt?: Bueroblatt): void {
    if (offen && blatt) this.blaettere(blatt);
    if (this.offen === offen) return;
    this.offen = offen;
    if (!offen) this.auftritt = false;
    this.kasten.hidden = !offen;
    this.hinweis = null;
    this.leitstand.kurioses.schliesse();
    this.stand = '';
    document.body.classList.toggle('staat-offen', offen);
    if (!offen) { this.seiten.presse.ziele!({}); return; }
    this.aktualisiere();
    this.kasten.focus({ preventScroll: true });
  }

  schlageAuf(blatt: Bueroblatt, ziel?: Ziel): void {
    if (ziel) this.seiten[blatt].ziele?.(ziel);
    if (blatt === 'kabinett') this.seiten.kabinett.betritt();
    this.blaettere(blatt);
    if (this.offen) this.neu(); else this.leitstand.schalteStaat(true);
  }

  /** Beim Start einer Partie: drei freie Stühle, neun Bewerber */
  zeigeAuftritt(): void {
    this.leitstand.zeigeAn();
    this.anfang = this.leitstand.spiel.speichern();
    this.befohlen = [];
    this.auftritt = true;
    this.schlageAuf('kabinett');
    this.seiten.kabinett.tritt();
    this.neu();
    // Ein Vorleser soll gleich sagen, wo man ist.
    this.kasten.querySelector<HTMLElement>('[data-kopf]')?.focus({ preventScroll: true });
  }
  merkeBefehl(b: Befehl): void { if (this.auftritt) this.befohlen.push(b); }
  /** Solange noch kein Tag vergangen ist, fängt die Partie für einen anderen Bewerber einfach noch einmal an. Alles, was nicht dieses Amt betrifft, gilt weiter. */
  nimmZurueck(amt: Amt): void {
    const bleibt = this.befohlen.filter(b => !('amt' in b) || b.amt !== amt);
    this.befohlen = [];
    this.leitstand.spiel.laden(this.anfang);
    for (const b of [{ art: 'pause', an: false } as const, ...bleibt]) this.leitstand.befiehl(b);
  }
  zeigeAmt(amt: Amt): void { this.schlageAuf('kabinett'); this.seiten.kabinett.zeigeAmt(amt); this.neu(); }
  zeigeBericht(): void { this.schlageAuf('kabinett'); this.seiten.kabinett.lies(); this.neu(); }
  /** Am Kabinettstisch wird beraten. */
  get tagt(): boolean { return this.offen && this.blatt === 'kabinett' && this.seiten.kabinett.tagt; }
  folge(i: number): void { this.seiten.kabinett.folge(i); }
  /** Esc schließt zuerst, was auf dem Blatt aufgeklappt ist. */
  zurueck(): boolean { return this.blatt === 'kabinett' && this.seiten.kabinett.zurueck(); }

  /** Taste für ein Blatt: schlägt es auf oder verlässt von dort das Büro */
  schalteBlatt(blatt: Bueroblatt): void { if (this.offen && this.blatt === blatt) this.leitstand.schalteStaat(false); else this.schlageAuf(blatt); }

  neu(): void { this.zug++; this.aktualisiere(true); }

  tue(b: Befehl, erfolg = ''): boolean {
    const e = this.leitstand.befiehl(b), text = e.ok ? erfolg : e.grund;
    this.hinweis = text ? { text, schlecht: !e.ok, bis: performance.now() + HINWEIS_MS } : null;
    this.zug++;
    this.leitstand.zeigeAn();
    return e.ok;
  }

  /** Kuchen gibt es nur, wenn gescherzt werden darf. */
  besuche(bezirk: number, ort: string): void {
    this.tue({ art: 'besuch', bezirk }, `Du warst ${imBezirk(ort)}${this.politik.besuch.kuchen && this.leitstand.einstellungen.satire ? '. Man hat dir Kuchen gegeben.' : ' und hast zugehört.'}`);
  }

  aktualisiere(sofort = false): void {
    const { lage, spiel } = this.leitstand, partie = `${lage.startwert}/${lage.umfang}`;
    if (partie !== this.partie) { this.partie = partie; this.blatt = 'schreibtisch'; for (const s of Object.values(this.seiten)) s.vergiss?.(); }
    if (!this.gibtEs(this.blatt)) this.blatt = 'schreibtisch';
    this.tendenz.merke(partie, lage.zeit.monat, lage.staat.bezirke);
    if (!this.offen || !sofort && this.gedrueckt()) return;
    if (this.hinweis && performance.now() > this.hinweis.bis) this.hinweis = null;
    const fragen = this.leitstand.offeneFragen(), laut = fragen.filter(this.leitstand.akte.meldetSich).length;
    // Neu gezeichnet wird achtmal im Monat und immer, wenn etwas geschieht. Was gleich bleibt, fasst `gleiche` nicht an.
    const stand = JSON.stringify([this.blatt, this.zug, !!this.hinweis, lage.zeit.monat, Math.floor(lage.zeit.anteil * 8), Math.floor(lage.staat.geld / 5), lage.meldungen.at(-1)?.nr, this.auftritt, fragen.map(f => f.schluessel), laut, spiel.leserbrief()?.schluessel, !!lage.ende, this.leitstand.einstellungen.satire, this.leitstand.gegner]);
    if (stand === this.stand) return;
    this.stand = stand;
    this.politik = spiel.politik();
    const hier = document.activeElement;
    gleiche(this.kasten, h('section', { class: 'buero', 'aria-label': 'Büro', tabindex: -1, 'data-blatt': this.blatt },
      this.reiter(laut),
      h('div', { class: 'bu-blatt', role: 'tabpanel', 'aria-label': REITER.find(([b]) => b === this.blatt)![1], 'data-merk': this.blatt }, this.seiten[this.blatt].zeige()),
      h('p', { class: `bu-hinweis${this.hinweis?.schlecht ? ' schlecht' : ''}`, role: this.hinweis?.schlecht ? 'alert' : 'status', 'data-merk': 'hinweis', hidden: !this.hinweis }, this.hinweis?.text)));
    // Ist der gedrückte Knopf jetzt weg oder gesperrt, bleibt die Tastatur in der Nähe: auf dem Reiter des neuen Blatts oder dem Kasten um den Knopf.
    if (hier && hier !== document.body && (!hier.isConnected || hier.matches(':disabled'))) (hier.isConnected ? hier.closest<HTMLElement>('[tabindex="-1"]') : this.kasten.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]'))?.focus({ preventScroll: true });
    this.rolle();
  }

  /** Schnapsideen gibt es nur in `land`, die Gegenseite nur, solange jemand gegen dich antritt. */
  private gibtEs(blatt: Bueroblatt): boolean { return blatt === 'schnapsideen' || blatt === 'kabinett' ? this.leitstand.imLand : blatt !== 'wahlkampf' || !!this.leitstand.gegner; }

  private blaettere(blatt: Bueroblatt): void {
    if (blatt === this.blatt) return;
    this.blatt = blatt;
    this.hinweis = null;
    this.leitstand.kurioses.schliesse();
  }

  private reiter(fragen: number): HTMLElement {
    const wechsle = (b: Bueroblatt): void => { this.blaettere(b); this.neu(); }, alle = REITER.filter(([b]) => this.auftritt ? b === 'kabinett' : this.gibtEs(b));
    return h('nav', { class: 'bu-reiter', 'data-merk': 'reiter' },
      h('div', { role: 'tablist', 'aria-label': 'Blätter im Büro' }, ...alle.map(([b, name], i) => h('button', {
        role: 'tab', 'data-merk': `r-${b}`, 'aria-selected': String(b === this.blatt), tabindex: b === this.blatt ? 0 : -1, onclick: () => wechsle(b),
        onkeydown: (e: KeyboardEvent) => {
          const n = alle.length, ziel = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
          if (ziel === undefined) return;
          e.preventDefault();
          wechsle(alle[ziel][0]);
          this.kasten.querySelector<HTMLElement>(`[data-merk="r-${alle[ziel][0]}"]`)?.focus();
        },
      }, name, b === 'schreibtisch' && fragen > 0 && h('b', { class: 'bu-zahl', title: 'Offene Entscheidungen' }, String(fragen), h('span', { class: 'bu-nur-vorlesen' }, ' offen'))))),
      !this.auftritt && h('button', { class: 'bu-zu', title: 'Zurück zum Land (Esc)', onclick: () => this.leitstand.schalteStaat(false) }, 'Büro verlassen'));
  }
}
