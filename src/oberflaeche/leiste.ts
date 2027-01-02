import './kabinett.css';
import { AEMTER, AUFGABE, fuelle, LEISTE, MINISTER, SITZUNG, STUFEN, TISCH, ZUSTAENDIG, type Amt, type Blase, type Stuhlansicht } from '../schnittstelle';
import { gleiche, h } from './buero/baustein';
import { draengt } from './buero/drang';
import { angebote, fortschritt, frage, ministerfrage, stufen, treuezeile, URTEIL, zusagen, type Tue } from './buero/ministerteile';
import { druckwaechter, el, Schonfrist } from './dom';
import type { Leitstand } from './leitstand';
import { ministerbild } from './minister';

/** So lange steht ein Satz da, auf den niemand antworten muss */
const SATZ_MS = 12_000;
/** So lange hebt sich das Gesicht hervor, das gerade eine Aufgabe bekommen hat */
const NEU_MS = 1600;
/** So lange zählt nach dem Vergeben kein zweiter Klick */
const SCHONFRIST_MS = 500;
/** Was hier eine Frist hat, bleibt stehen. Alles andere schrumpft nach diesem Monat zu einem Ausrufezeichen am Gesicht, und ein Klick darauf holt es zurück. */
const MIT_FRIST = /^(sitzung|abgemacht|wort|kasse)/, SCHRUMPFT_NACH = 1;

/**
 * Dein Kabinett neben der Karte: drei Gesichter, was sie gerade schaffen sollen, und höchstens ein Satz darüber.
 * Zwei Klicks geben eine Aufgabe, das Gesicht und die Aufgabe. Ohne Minister steht hier nur, wie viele Stühle frei sind.
 */
export class Kabinettsleiste {
  /** Unten links stapeln sich die Beraterin, eine Sprechblase und die Gesichter. */
  private readonly stapel = el('div', { class: 'stapel' });
  private readonly reihe = h('nav', { class: 'kl', 'aria-label': LEISTE.name });
  private readonly satz = h('div', { class: 'kl-blase', role: 'status', hidden: true });
  private readonly karte = h('section', { class: 'kl-karte', hidden: true });
  private readonly gedrueckt = [druckwaechter(this.stapel), druckwaechter(this.karte)];
  private stand = '';
  /** So hoch wäre der Stapel, wenn jeder ausreden dürfte, und wofür das gemessen ist. */
  bedarf = 0;
  private gemessen = '';
  /** Dessen Karte ist offen. */
  offen: Amt | null = null;
  /** Ein Blatt des Streits hat sie geschlossen. Danach liegt sie wieder da. */
  private wieder: Amt | null = null;
  private aendert = false;
  /** Auch die Aufgaben nach den ersten drei */
  private alle = false;
  private neu: { amt: Amt; bis: number } | null = null;
  private readonly frist = new Schonfrist(SCHONFRIST_MS);
  /** Die Blase, die dasteht, und bis wann. Was weggeklickt oder ausgelesen ist, ruht seit diesem Monat. */
  private zeigt = '';
  private bis = 0;
  private haelt = false;
  private gelesen = new Map<string, number>();
  private seit = 0;
  private klein: { nr: string; amt: Amt } | null = null;

  constructor(private readonly leitstand: Leitstand) {
    this.stapel.append(leitstand.berater.kasten, this.satz, this.reihe);
    leitstand.wurzel.append(this.stapel, this.karte);
    for (const [e, an] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]] as const) this.satz.addEventListener(e, () => { this.haelt = an; });
  }

  vergiss(): void { this.offen = this.wieder = this.neu = this.klein = null; this.aendert = false; this.zeigt = ''; this.gelesen.clear(); this.stand = ''; }
  oeffne(amt: Amt | null): void {
    this.offen = amt; this.wieder = null;
    this.aendert = this.alle = false;
    if (amt) { this.leitstand.waehle(0); }
    this.zeichne();
    if (amt) this.karte.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    else this.stapel.querySelector<HTMLElement>('.kl-kopf.zuletzt')?.focus({ preventScroll: true });
  }
  private antisch(amt?: Amt): void { this.offen = null; if (amt) this.leitstand.staat.zeigeAmt(amt); else this.leitstand.staat.schlageAuf('kabinett'); }

  private readonly tue: Tue = b => {
    const amt = this.offen;
    if (this.frist.gilt || !this.leitstand.tue(b).ok) return;
    if (b.art === 'auftrag') this.frist.beginne();
    // Die Aufgabe ist vergeben. Die Karte geht zu, das Gesicht zeigt, dass es angekommen ist.
    if (b.art === 'auftrag' && b.was && amt) { this.neu = { amt, bis: performance.now() + NEU_MS }; this.oeffne(null); }
    this.stand = '';
    this.zeichne();
  };

  aktualisiere(): void {
    const { leitstand } = this, { kabinett: k, lage } = leitstand, weg = !k || !!lage.ende || leitstand.ende.offen;
    if (this.stapel.hidden !== weg && !weg) this.stand = '';
    this.reihe.hidden = weg;
    if (!weg && this.blattLiegt && !leitstand.fensterOffen) { this.wieder ??= this.offen; this.offen = null; }
    else if (weg || leitstand.verdeckt || leitstand.akte.offen || leitstand.schautHin || leitstand.bauTyp) this.offen = this.wieder = null;
    else if (this.wieder) { if (k.stuehle.some(s => s.amt === this.wieder && s.person) && !leitstand.krieg.an) this.offen = this.wieder; this.wieder = null; }
    if (!this.gedrueckt.some(x => x())) this.zeichne();
    this.passeEin();
  }
  /** Reicht die Höhe nicht, sagt die Beraterin weniger: erst ohne Bild und zweiten Rat, neben einem Minister nur noch Überschrift und Knopf, zuletzt wartet sie. Auf kleinen Schirmen redet von vornherein nur einer. Nie steht eine Zeile halb da. */
  private passeEin(): void {
    const { kasten } = this.leitstand.berater, { stapel, satz } = this, { documentElement: wurzel } = document, da = !kasten.hidden, redet = !satz.hidden;
    const stand = `${stapel.hidden}|${da && kasten.textContent}|${redet && satz.offsetHeight}|${this.reihe.offsetHeight}|${window.innerWidth}|${window.innerHeight}|${wurzel.dataset.schrift}|${wurzel.style?.cssText}`;
    if (stand === this.gemessen) return;
    this.gemessen = stand;
    const eng = (wie: string): boolean => { stapel.dataset.eng = wie; return da && kasten.scrollHeight > kasten.clientHeight + 1; }, klein = redet && (window.innerWidth < 1260 || window.innerHeight <= 760), zuviel = eng(klein ? '2' : '0') ? kasten.scrollHeight - kasten.clientHeight : 0;
    this.bedarf = stapel.offsetHeight + zuviel;
    if (!zuviel) return;
    if (klein) eng('3'); else if (eng('1')) { if (!redet) eng('1m'); else if (eng('2')) eng('3'); }
  }

  /** Ein Blatt des Streits, des Kriegs oder die Bilanz */
  private get blattLiegt(): boolean { const { streit, krieg } = this.leitstand; return streit.deckt || krieg.deckt; }

  private zeichne(): void {
    const { kabinett: k, lage } = this.leitstand;
    if (!k) { this.karte.hidden = this.satz.hidden = true; return; }
    const jetzt = performance.now(), blase = this.sucheBlase(jetzt);
    if (this.neu && jetzt > this.neu.bis) this.neu = null;
    const stand = JSON.stringify([lage.startwert, k.stuehle, blase, this.klein?.nr, this.offen, this.aendert, this.alle, this.neu?.amt]);
    if (stand === this.stand) return;
    this.stand = stand;
    const da = k.stuehle.some(s => s.person), frei = k.stuehle.filter(s => !s.person && s.bewerber.length).length;
    gleiche(this.reihe, h('nav', { class: `kl${da ? '' : ' leer'}`, 'aria-label': LEISTE.name, hidden: !da && !frei },
      ...da ? k.stuehle.map(s => this.gesicht(s)) : [h('button', { class: 'verweis', 'data-merk': 'frei', onclick: () => this.antisch() }, fuelle(TISCH.stuhlFrei, { n: frei }))]));
    // Steht die Karte desselben Ministers offen, liegt die Frage schon dort.
    const doppelt = !!blase && blase.amt === this.offen && !k.sitzung;
    this.satz.hidden = !blase || doppelt;
    if (blase && !doppelt) { const s = k.stuehle.find(x => x.amt === blase.amt)!; gleiche(this.satz, h('div', { class: 'kl-blase', role: 'status', style: `--spalte:${k.stuehle.indexOf(s)}` }, h('strong', {}, s.person ? MINISTER[s.person].ganz : s.name), h('p', {}, blase.text), this.knoepfe(blase))); }
    const s = k.stuehle.find(x => x.amt === this.offen);
    this.karte.hidden = !s?.person;
    if (s?.person) gleiche(this.karte, this.ministerkarte(s));
  }

  private gesicht(s: Stuhlansicht): HTMLElement {
    const { kurz, name } = AEMTER[s.amt], a = s.aufgabe, an = this.offen === s.amt, klein = !s.frage && this.klein?.amt === s.amt;
    if (!s.person) return h('button', { class: 'kl-kopf frei', 'data-merk': `leer-${s.amt}`, disabled: !s.bewerber.length, 'aria-label': `${name}: ${LEISTE.frei}`, title: LEISTE.frei, onclick: () => this.antisch(s.amt) }, h('span', { class: 'stuhl', 'aria-hidden': 'true' }), h('small', {}, kurz), h('em', {}, LEISTE.frei));
    const stufe = s.abgabe === 'machDu' ? '' : `, ${STUFEN[s.abgabe].name}`, wort = a ? `${a.titel}, ${Math.floor(Math.max(0, a.ist))} von ${a.soll}, ${AUFGABE.urteil[a.urteil]}` : AUFGABE.ohne;
    return h('button', { class: `kl-kopf${an ? ' an zuletzt' : ''}${this.neu?.amt === s.amt ? ' neu' : ''}`, 'data-merk': s.amt, 'aria-expanded': String(an), 'aria-label': `${MINISTER[s.person].ganz}, ${name}: ${wort}${stufe}`, title: `${MINISTER[s.person].ganz}: ${wort}`, onclick: () => { if (klein) this.holZurueck(); else this.oeffne(an ? null : s.amt); } },
      ministerbild(s.person, s.gesicht), h('small', {}, kurz), a ? h('span', { class: 'kb-balken', 'data-merk': 'balken' }, h('i', { class: URTEIL[a.urteil], style: `width:${a.soll > 0 ? Math.round(100 * Math.min(1, Math.max(0, a.ist / a.soll))) : 0}%` })) : s.angebote.length ? h('em', { 'data-merk': 'frei' }, AUFGABE.frei) : null,
      (s.frage || klein) && h('b', { class: 'kl-ruf', 'aria-label': s.frage ? AUFGABE.fragt : LEISTE.wartet }, s.frage ? '?' : '!'));
  }
  private holZurueck(): void { this.klein = null; this.seit = this.leitstand.lage.zeit.monat; this.zeichne(); }

  private ministerkarte(s: Stuhlansicht): HTMLElement {
    const wer = s.person!, waehlt = !s.aufgabe || this.aendert;
    return h('section', { class: 'kl-karte', 'data-merk': s.amt, 'aria-label': `${MINISTER[wer].ganz}, ${s.name}` },
      h('button', { class: 'zu', 'data-merk': 'zu', 'aria-label': LEISTE.zu, title: `${LEISTE.zu} (Esc)`, onclick: () => this.oeffne(null) }, '×'),
      h('h2', { tabindex: -1 }, MINISTER[wer].ganz), h('p', { class: 'kl-amt', title: ZUSTAENDIG[s.amt] }, `${s.name}, `, treuezeile(s)),
      h('div', { class: 'kl-innen', 'data-merk': 'innen' },
        ministerfrage(s, this.tue),
        // Erst die Antwort, dann die nächste Aufgabe.
        s.aufgabe && !waehlt ? fortschritt(s) : s.frage || !s.aufgabe && !s.angebote.length ? null : h('strong', { 'data-merk': 'womit' }, frage(s)),
        waehlt && s.aufgabe?.uebel ? h('p', { class: 'kb-achtung' }, s.aufgabe.uebel) : null,
        waehlt && !s.frage ? angebote(s, this.tue, '', this.alle ? undefined : () => { const n = this.karte.querySelectorAll('.kb-aufgaben button').length - 1; this.alle = true; this.zeichne(); this.karte.querySelectorAll<HTMLElement>('.kb-aufgaben button')[n]?.focus(); }) : null,
        zusagen(s)),
      h('div', { class: 'kl-unten', 'data-merk': 'unten' }, stufen(s, this.tue),
        s.aufgabe && h('button', { class: 'kb-taste', 'data-merk': 'andere', onclick: () => { this.aendert = !this.aendert; this.zeichne(); } }, waehlt ? AUFGABE.bleibt : AUFGABE.andere), h('button', { class: 'kb-verweis', 'data-merk': 'tisch', onclick: () => this.antisch() }, LEISTE.antisch)));
  }

  /* ---------- Was einer zu sagen hat ---------- */

  /** Gerade spricht jemand. Dann muss oben nicht dieselbe Frage noch einmal hängen. */
  get spricht(): boolean { return !this.satz.hidden; }

  /** Die Einladung zur Sitzung geht vor. Alles kommt durch die Schlange und bleibt weg, wenn es einmal weg ist. */
  private sucheBlase(jetzt: number): Blase | null {
    const { leitstand } = this, { kabinett, schlange, lage: { zeit } } = leitstand, k = kabinett!;
    const b: Blase | null = k.sitzung ? { amt: k.sitzung.loesungen.find(l => l.amt === 'inneres')?.amt ?? k.sitzung.loesungen[0].amt, schluessel: 'sitzung', text: k.sitzung.ruft, knoepfe: [{ text: SITZUNG.hin, aktion: 'tisch' }, { text: SITZUNG.spaeter, aktion: 'weg' }] } : k.blase;
    // Im letzten Monat klopft die Sitzung noch einmal.
    const { ruht } = k, eilt = !!k.sitzung && leitstand.spiel.entscheidungen().some(e => e.art === 'ereignis' && draengt(e));
    const nr = b ? `${b.schluessel}${eilt ? '!' : ''}` : '', wartet = !!b?.knoepfe.some(x => x.aktion !== 'weg');
    if (this.klein?.nr !== nr) this.klein = null;
    // In den ersten Schritten redet nur eine, und neben einer offenen Karte wird nichts Neues gefragt. Alt oder neu läuft nicht weg, ein Rücktritt schon.
    if (!b || b.schluessel === 'stadt' && (leitstand.berater.fuehrtEin || this.offen) || zeit.monat - (this.gelesen.get(nr) ?? -ruht) < ruht) { this.zeigt = ''; return null; }
    if (this.klein) return null;
    // Neben einer offenen Akte und neben einem Blatt des Streits spricht niemand dazwischen. Danach steht der Satz wieder da.
    if (leitstand.verdeckt || leitstand.akte.offen || leitstand.menue.offen) { this.bis = Math.max(this.bis, jetzt + SATZ_MS / 3); return this.zeigt === nr && !leitstand.akte.offen && !this.blattLiegt ? b : null; }
    if (this.zeigt !== nr) {
      const darf = schlange.bitte(k.sitzung ? 'sitzung' : 'blase', nr, zeit.monat);
      if (darf === 'vorbei') this.gelesen.set(nr, zeit.monat);
      if (darf !== 'ja') return null;
      this.zeigt = nr; this.bis = jetzt + SATZ_MS; this.haelt = false; this.seit = zeit.monat;
    }
    if (wartet && !this.haelt && !MIT_FRIST.test(nr) && zeit.monat - this.seit > SCHRUMPFT_NACH) { this.klein = { nr, amt: b.amt }; return null; }
    if (this.haelt) this.bis = Math.max(this.bis, jetzt + SATZ_MS / 3);
    if (!wartet && jetzt > this.bis) { this.gelesen.set(nr, zeit.monat); return null; }
    return b;
  }
  private knoepfe(b: Blase): HTMLElement {
    const weg = (): void => { this.gelesen.set(this.zeigt, this.leitstand.lage.zeit.monat); this.stand = ''; this.zeichne(); };
    const tu = (a: Blase['knoepfe'][number]['aktion']): void => { if (a === 'weg') weg(); else if (a === 'tisch') { weg(); this.antisch(); } else if (a === 'aufgabe') { weg(); this.oeffne(b.amt); } else if (a === 'stuhl') { weg(); this.antisch(b.amt); } else if (a === 'buch') { weg(); this.leitstand.buch.oeffne(); } else if (a === 'streit') { weg(); this.leitstand.zeigeStreit(); } else if (a === 'gesetze' || a === 'haushalt') { weg(); this.leitstand.staat.schlageAuf(a, b.ziel); } else { this.leitstand.tue(a); this.stand = ''; this.zeichne(); } };
    return h('div', { class: 'kb-reihe' }, ...b.knoepfe.length ? b.knoepfe.map((x, i) => h('button', { class: i > 1 || x.aktion === 'weg' ? 'kb-verweis' : `kb-taste${i ? '' : ' haupt'}`, 'data-merk': `k${i}`, onclick: () => tu(x.aktion) }, x.text)) : [h('button', { class: 'zu', 'data-merk': 'weg', 'aria-label': LEISTE.zu, onclick: weg }, '×')]);
  }
}
