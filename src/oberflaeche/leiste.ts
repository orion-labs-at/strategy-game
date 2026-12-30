import './kabinett.css';
import { AEMTER, AUFGABE, fuelle, LEISTE, MINISTER, ministerworte, SITZUNG, STUFEN, TISCH, ZUSTAENDIG, type Amt, type Blase, type Stuhlansicht } from '../schnittstelle';
import { gleiche, h } from './buero/baustein';
import { draengt } from './buero/drang';
import { angebote, fortschritt, ministerfrage, stufen, treuezeile, URTEIL, type Tue } from './buero/ministerteile';
import { druckwaechter, el } from './dom';
import type { Leitstand } from './leitstand';
import { ministerbild } from './minister';

/** So lange steht ein Satz da, auf den niemand antworten muss */
const SATZ_MS = 12_000;
/** So lange bleibt weg, was du weggeklickt hast. Danach darf es noch einmal gesagt werden. */
const RUHT_MONATE = 6;
/** So lange hebt sich das Gesicht hervor, das gerade eine Aufgabe bekommen hat */
const NEU_MS = 1600;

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
  /** Dessen Karte ist offen. */
  offen: Amt | null = null;
  private aendert = false;
  /** Auch die Aufgaben nach den ersten drei */
  private alle = false;
  private neu: { amt: Amt; bis: number } | null = null;
  /** Die Blase, die dasteht, und bis wann. Was weggeklickt oder ausgelesen ist, ruht seit diesem Monat. */
  private zeigt = '';
  private bis = 0;
  private haelt = false;
  private gelesen = new Map<string, number>();

  constructor(private readonly leitstand: Leitstand) {
    this.stapel.append(leitstand.berater.kasten, this.satz, this.reihe);
    leitstand.wurzel.append(this.stapel, this.karte);
    for (const [e, an] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]] as const) this.satz.addEventListener(e, () => { this.haelt = an; });
  }

  vergiss(): void { this.offen = this.neu = null; this.aendert = false; this.zeigt = ''; this.gelesen.clear(); this.stand = ''; }
  oeffne(amt: Amt | null): void {
    this.offen = amt;
    this.aendert = this.alle = false;
    if (amt) { this.leitstand.waehle(0); }
    this.zeichne();
    if (amt) this.karte.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    else this.stapel.querySelector<HTMLElement>('.kl-kopf.zuletzt')?.focus({ preventScroll: true });
  }
  private antisch(amt?: Amt): void { this.offen = null; if (amt) this.leitstand.staat.zeigeAmt(amt); else this.leitstand.staat.schlageAuf('kabinett'); }

  private readonly tue: Tue = b => {
    const amt = this.offen;
    if (!this.leitstand.tue(b).ok) return;
    // Die Aufgabe ist vergeben. Die Karte geht zu, das Gesicht zeigt, dass es angekommen ist.
    if (b.art === 'auftrag' && b.was && amt) { this.neu = { amt, bis: performance.now() + NEU_MS }; this.oeffne(null); }
    this.stand = '';
    this.zeichne();
  };

  aktualisiere(): void {
    const { leitstand } = this, { kabinett: k, lage } = leitstand, weg = !k || !!lage.ende || leitstand.ende.offen;
    if (this.stapel.hidden !== weg && !weg) this.stand = '';
    this.reihe.hidden = weg;
    if (weg || leitstand.verdeckt || leitstand.akte.offen || leitstand.auswahl || leitstand.bauTyp) this.offen = null;
    if (!this.gedrueckt.some(x => x())) this.zeichne();
  }

  private zeichne(): void {
    const { kabinett: k, lage } = this.leitstand;
    if (!k) { this.karte.hidden = this.satz.hidden = true; return; }
    const jetzt = performance.now(), blase = this.sucheBlase(jetzt);
    if (this.neu && jetzt > this.neu.bis) this.neu = null;
    const stand = JSON.stringify([lage.startwert, k.stuehle, blase, this.offen, this.aendert, this.alle, this.neu?.amt]);
    if (stand === this.stand) return;
    this.stand = stand;
    const da = k.stuehle.some(s => s.person), frei = k.stuehle.filter(s => !s.person && s.bewerber.length).length;
    gleiche(this.reihe, h('nav', { class: `kl${da ? '' : ' leer'}`, 'aria-label': LEISTE.name, hidden: !da && !frei },
      ...da ? k.stuehle.map(s => this.gesicht(s)) : [h('button', { class: 'verweis', 'data-merk': 'frei', onclick: () => this.antisch() }, fuelle(TISCH.stuhlFrei, { n: frei }))]));
    // Steht die Karte desselben Ministers offen, liegt die Frage schon dort.
    const doppelt = !!blase && blase.amt === this.offen && !k.sitzung;
    this.satz.hidden = !blase || doppelt;
    if (blase && !doppelt) { const s = k.stuehle.find(x => x.amt === blase.amt)!; gleiche(this.satz, h('div', { class: 'kl-blase', role: 'status', style: `--spalte:${k.stuehle.indexOf(s)}` }, s.person && h('strong', {}, MINISTER[s.person].ganz), h('p', {}, blase.text), this.knoepfe(blase))); }
    const s = k.stuehle.find(x => x.amt === this.offen);
    this.karte.hidden = !s?.person;
    if (s?.person) gleiche(this.karte, this.ministerkarte(s));
  }

  private gesicht(s: Stuhlansicht): HTMLElement {
    const { kurz, name } = AEMTER[s.amt], a = s.aufgabe, an = this.offen === s.amt;
    if (!s.person) return h('button', { class: 'kl-kopf frei', 'data-merk': `leer-${s.amt}`, disabled: !s.bewerber.length, 'aria-label': `${name}: ${LEISTE.frei}`, title: LEISTE.frei, onclick: () => this.antisch(s.amt) }, h('span', { class: 'stuhl', 'aria-hidden': 'true' }), h('small', {}, kurz), h('em', {}, AUFGABE.frei));
    const stufe = s.abgabe === 'machDu' ? '' : `, ${STUFEN[s.abgabe].name}`, wort = a ? `${a.titel}, ${Math.floor(Math.max(0, a.ist))} von ${a.soll}, ${AUFGABE.urteil[a.urteil]}` : AUFGABE.ohne;
    return h('button', { class: `kl-kopf${an ? ' an zuletzt' : ''}${this.neu?.amt === s.amt ? ' neu' : ''}`, 'data-merk': s.amt, 'aria-expanded': String(an), 'aria-label': `${MINISTER[s.person].ganz}, ${name}: ${wort}${stufe}`, title: `${MINISTER[s.person].ganz}: ${wort}`, onclick: () => this.oeffne(an ? null : s.amt) },
      ministerbild(s.person, s.laune), h('small', {}, kurz), a ? h('span', { class: 'kb-balken', 'data-merk': 'balken' }, h('i', { class: URTEIL[a.urteil], style: `width:${a.soll > 0 ? Math.round(100 * Math.min(1, Math.max(0, a.ist / a.soll))) : 0}%` })) : h('em', { 'data-merk': 'frei', class: s.angebote.length ? '' : 'ruht' }, s.angebote.length ? AUFGABE.frei : AUFGABE.ruht),
      s.frage && h('b', { class: 'kl-ruf', 'aria-label': AUFGABE.fragt }, '?'));
  }

  private ministerkarte(s: Stuhlansicht): HTMLElement {
    const wer = s.person!, worte = ministerworte(wer), waehlt = !s.aufgabe || this.aendert;
    return h('section', { class: 'kl-karte', 'data-merk': s.amt, 'aria-label': `${MINISTER[wer].ganz}, ${s.name}` },
      h('button', { class: 'zu', 'data-merk': 'zu', 'aria-label': LEISTE.zu, title: `${LEISTE.zu} (Esc)`, onclick: () => this.oeffne(null) }, '×'),
      h('h2', { tabindex: -1 }, MINISTER[wer].ganz), h('p', { class: 'kl-amt', title: ZUSTAENDIG[s.amt] }, `${s.name}, `, treuezeile(s)),
      ministerfrage(s, this.tue),
      // Erst die Antwort, dann die nächste Aufgabe.
      s.aufgabe && !waehlt ? fortschritt(s) : s.frage || !s.aufgabe && !s.angebote.length ? null : h('strong', { 'data-merk': 'womit' }, fuelle(AUFGABE.weiter, worte)),
      waehlt && s.aufgabe?.uebel ? h('p', { class: 'kb-achtung' }, s.aufgabe.uebel) : null,
      waehlt && !s.frage ? angebote(s, this.tue, '', this.alle ? undefined : () => { this.alle = true; this.zeichne(); this.karte.querySelectorAll<HTMLElement>('.kb-aufgaben button')[3]?.focus(); }) : null,
      stufen(s, this.tue),
      h('div', { class: 'kl-unten' }, s.aufgabe && h('button', { class: 'kb-taste', 'data-merk': 'andere', onclick: () => { this.aendert = !this.aendert; this.zeichne(); } }, waehlt ? AUFGABE.bleibt : AUFGABE.andere), h('button', { class: 'kb-verweis', 'data-merk': 'tisch', onclick: () => this.antisch() }, LEISTE.antisch)));
  }

  /* ---------- Was einer zu sagen hat ---------- */

  /** Gerade spricht jemand. Dann muss oben nicht dieselbe Frage noch einmal hängen. */
  get spricht(): boolean { return !this.satz.hidden; }

  /** Die Einladung zur Sitzung geht vor. Alles kommt durch die Schlange und bleibt weg, wenn es einmal weg ist. */
  private sucheBlase(jetzt: number): Blase | null {
    const { leitstand } = this, { kabinett, schlange, lage: { zeit } } = leitstand, k = kabinett!;
    const b: Blase | null = k.sitzung ? { amt: k.sitzung.loesungen.find(l => l.amt === 'inneres')?.amt ?? k.sitzung.loesungen[0].amt, text: SITZUNG.einladung, knoepfe: [{ text: SITZUNG.hin, aktion: 'tisch' }, { text: SITZUNG.spaeter, aktion: 'weg' }] } : k.blase;
    // Eine Frage mit Antworten ist jedes Mal eine neue. Ein Hinweis bleibt derselbe, auch wenn sich darin die Monate ändern. Im letzten Monat klopft die Sitzung noch einmal.
    const eilt = !!k.sitzung && leitstand.spiel.entscheidungen().some(e => e.art === 'ereignis' && draengt(e)), fest = b?.knoepfe.every(x => typeof x.aktion === 'string');
    const nr = b ? `${b.amt}:${fest ? b.text.slice(0, 18) : b.text}${eilt ? '!' : ''}` : '', wartet = !!b?.knoepfe.some(x => x.aktion !== 'weg');
    // In den ersten Schritten redet nur eine. Alt oder neu läuft nicht weg, ein Rücktritt schon.
    if (!b || k.staedte.offen && !k.sitzung && !fest && b.knoepfe.length > 2 && leitstand.berater.fuehrtEin || zeit.monat - (this.gelesen.get(nr) ?? -RUHT_MONATE) < RUHT_MONATE) { this.zeigt = ''; return null; }
    if (leitstand.verdeckt || leitstand.akte.offen || leitstand.menue.offen) { this.bis = Math.max(this.bis, jetzt + SATZ_MS / 3); return this.zeigt === nr ? b : null; }
    if (this.zeigt !== nr) {
      const darf = schlange.bitte(k.sitzung ? 'sitzung' : 'blase', nr, zeit.monat);
      if (darf === 'vorbei') this.gelesen.set(nr, zeit.monat);
      if (darf !== 'ja') return null;
      this.zeigt = nr; this.bis = jetzt + SATZ_MS; this.haelt = false;
    }
    if (this.haelt) this.bis = Math.max(this.bis, jetzt + SATZ_MS / 3);
    if (!wartet && jetzt > this.bis) { this.gelesen.set(nr, zeit.monat); return null; }
    return b;
  }
  private knoepfe(b: Blase): HTMLElement {
    const weg = (): void => { this.gelesen.set(this.zeigt, this.leitstand.lage.zeit.monat); this.stand = ''; this.zeichne(); };
    const tu = (a: Blase['knoepfe'][number]['aktion']): void => { if (a === 'weg') weg(); else if (a === 'tisch') { weg(); this.antisch(); } else if (a === 'aufgabe') { weg(); this.oeffne(b.amt); } else if (a === 'gesetze') { weg(); this.leitstand.staat.schlageAuf('gesetze'); } else { this.leitstand.tue(a); this.stand = ''; this.zeichne(); } };
    return h('div', { class: 'kb-reihe' }, ...b.knoepfe.length ? b.knoepfe.map((x, i) => h('button', { class: i > 1 || x.aktion === 'weg' ? 'kb-verweis' : `kb-taste${i ? '' : ' haupt'}`, 'data-merk': `k${i}`, onclick: () => tu(x.aktion) }, x.text)) : [h('button', { class: 'zu', 'data-merk': 'weg', 'aria-label': LEISTE.zu, onclick: weg }, '×')]);
  }
}
