import { ARMEEZEILE, type Haushaltsansicht, type Steuer, type SteuerAnsicht } from '../../schnittstelle';
import { STREITZEILE } from '../../streitsicht';
import { wehrzeile } from '../wehrzeile';
import { zettelchen } from './album';
import { ganz, gruendeliste, h, mitZeichen, nochMonate, zehntel } from './baustein';
import type { Buero, Seite, Ziel } from './blatt';
import { folgenblock } from './folgenblock';

/** Kassenbuch: links die drei Steuern mit Vorschau, rechts der letzte Monat */
export class Haushalt implements Seite {
  /** Steuer und Satz, die gerade geprüft werden */
  private entwurf: { was: Steuer; satz: number } | null = null;
  private zeigtWarum = false;

  constructor(private readonly b: Buero) {}
  vergiss(): void { this.entwurf = null; this.zeigtWarum = false; }

  /** Vom Berater geschickt: Sein Satz liegt schon als Entwurf da, sonst der nächste Schritt zum üblichen. */
  ziele({ steuer, satz }: Ziel): void {
    const s = this.b.leitstand.spiel.politik().haushalt.steuern.find(x => x.nr === steuer);
    if (!s) return;
    const neu = satz ?? s.satz + Math.sign(s.ueblich - s.satz) * s.schritt;
    this.entwurf = neu === s.satz ? null : { was: s.nr, satz: neu };
  }

  zeige(): HTMLElement {
    const { haushalt } = this.b.politik;
    return h('div', { class: 'bu-buch' },
      h('section', { class: 'bu-seite', 'aria-label': 'Steuern' },
        h('header', {}, h('h2', {}, 'Steuern'), h('p', {}, 'Dreh in Schritten. Gesetzt wird erst, wenn du unterschreibst.')),
        ...haushalt.steuern.map(s => this.steuer(s)), this.vorschau(haushalt)),
      this.zeigtWarum ? this.warum() : this.kasse(haushalt));
  }

  private dreh(s: SteuerAnsicht, um: number): void {
    const satz = (this.entwurf?.was === s.nr ? this.entwurf.satz : s.satz) + um;
    this.entwurf = satz === s.satz ? null : { was: s.nr, satz };
    this.b.neu();
    // Bei kleinem Fenster läge „unterschreiben“ sonst unter der Kante.
    document.querySelector('.bu-probe')?.scrollIntoView({ block: 'nearest' });
  }

  private steuer(s: SteuerAnsicht): HTMLElement {
    const e = this.entwurf?.was === s.nr ? this.entwurf.satz : null, satz = e ?? s.satz, ort = (n: number): string => `left:${(n - s.min) / (s.max - s.min) * 100}%`;
    const taste = (um: number, zeichen: string): HTMLElement => h('button', { class: 'bu-dreh', 'data-merk': `${s.nr}${zeichen}`, disabled: satz + um < s.min || satz + um > s.max, 'aria-label': `${s.name} ${um > 0 ? 'erhöhen' : 'senken'}`, onclick: () => this.dreh(s, um) }, zeichen);
    return h('article', { class: `bu-steuer${e === null ? '' : ' entwurf'}`, 'data-merk': s.nr },
      h('div', {}, h('h3', {}, s.name), h('p', {}, s.zahlt), h('p', { class: 'bu-ertrag' }, `Bringt ${ganz(s.einnahme)} Geld im Monat.${s.ruhe > 0 ? ` Ruht ${nochMonate(s.ruhe)}.` : ''}`)),
      h('div', { class: 'bu-satz' }, taste(-s.schritt, '−'), h('output', { 'aria-live': 'polite' }, h('b', {}, `${satz} %`), h('small', {}, e === null ? 'gilt heute' : `statt ${s.satz} %`)), taste(s.schritt, '+')),
      h('div', { class: 'bu-skala', style: `--stufen:${(s.max - s.min) / s.schritt}`, role: 'img', 'aria-label': `Zwischen ${s.min} und ${s.max} %, üblich sind ${s.ueblich} %` },
        h('i', { class: 'heute', style: ort(s.satz) }), e !== null && h('i', { class: 'neu', style: ort(e) }), h('i', { class: 'ueblich', style: ort(s.ueblich) }, h('small', {}, `üblich ${s.ueblich} %`))));
  }

  /** Steht immer an derselben Stelle, damit beim Drehen nichts springt */
  private vorschau(q: Haushaltsansicht): HTMLElement {
    const e = this.entwurf, s = e && q.steuern.find(x => x.nr === e.was)!;
    if (!e || !s) return h('div', { class: 'bu-probe bu-ohne', 'data-merk': 'probe' }, h('p', {}, 'Drück bei einer Steuer auf − oder +. Hier steht dann, was sie bringt und wer murrt.'));
    const p = this.b.leitstand.spiel.pruefeSteuer(e.was, e.satz);
    return h('div', { class: 'bu-probe', 'data-merk': 'probe' },
      h('div', { class: 'bu-wirkung' }, h('p', {}, h('strong', {}, `${s.name} ${e.satz} %`), ` statt ${s.satz} %`), h('p', { class: p.mehr >= 0 ? 'ja' : 'nein' }, h('b', {}, mitZeichen(p.mehr)), ' Geld im Monat'), folgenblock(p.folgen, this.b.politik.gruppen.map(g => g.name))),
      h('div', { class: 'bu-knoepfe' },
        h('button', { class: 'bu-taste haupt', 'data-merk': 'setzen', disabled: !!p.problem, onclick: () => { if (this.b.tue({ art: 'steuer', was: e.was, satz: e.satz }, `${s.name}: ab jetzt ${e.satz} %.`)) { this.entwurf = null; this.b.neu(); } } }, `${e.satz} % unterschreiben`),
        h('button', { class: 'bu-taste', 'data-merk': 'verwerfen', onclick: () => { this.entwurf = null; this.b.neu(); } }, 'Verwerfen')),
      p.problem && h('p', { class: 'achtung' }, p.problem));
  }

  private kopf(titel: string, text: string, taste: string): HTMLElement {
    return h('header', {}, h('h2', {}, titel), h('p', {}, text), h('button', { class: 'bu-taste', 'data-merk': 'warum', 'aria-pressed': String(this.zeigtWarum), onclick: () => { this.zeigtWarum = !this.zeigtWarum; this.b.neu(); } }, taste));
  }

  private kasse({ einnahmen, ausgaben, einmalig, saldo }: Haushaltsansicht): HTMLElement {
    const summe = (l: readonly { geld: number }[]): number => l.reduce((n, z) => n + z.geld, 0), voll = einnahmen.length + ausgaben.length > 0, ein = summe(einnahmen), aus = Math.abs(summe(ausgaben));
    const spalte = (titel: string, liste: readonly { name: string; geld: number }[], art: string): HTMLElement => h('div', { class: art, 'data-merk': art }, h('h3', {}, titel),
      h('dl', {}, ...liste.flatMap(z => [h('dt', {}, z.name), h('dd', {}, zehntel(z.geld))]), h('dt', { class: 'summe' }, 'Zusammen'), h('dd', { class: 'summe' }, zehntel(summe(liste)))));
    return h('section', { class: 'bu-seite', 'aria-label': 'Kasse', 'data-merk': 'kasse' },
      this.kopf('Kasse', `In der Kasse liegen ${ganz(this.b.leitstand.lage.staat.geld)} Geld.`, 'Warum?'),
      voll && h('div', { class: 'bu-waage', 'aria-hidden': 'true' }, ...([['Rein', ein, 'ein'], ['Raus', aus, 'aus']] as const).map(([name, geld, art]) => h('p', {}, h('span', {}, name), h('i', {}, h('u', { class: art, style: `width:${geld / Math.max(ein, aus, 1) * 100}%` })), h('b', {}, zehntel(geld))))),
      voll ? h('div', { class: 'bu-konto' }, spalte('Einnahmen', einnahmen, 'ein'), spalte('Ausgaben', ausgaben, 'aus')) : h('p', { class: 'bu-still' }, 'Der erste Monat läuft noch. Danach steht hier jede Einnahme und jede Ausgabe.'),
      h('p', { class: `bu-saldo ${saldo < 0 ? 'nein' : 'ja'}` }, h('span', {}, saldo < 0 ? 'Fehlt jeden Monat' : 'Bleibt jeden Monat'), h('b', {}, `${saldo < 0 ? '−' : '+'}${zehntel(saldo)} Geld`)),
      einmalig.length > 0 && h('p', { class: 'bu-einmalig' }, h('strong', {}, 'Einmalig, zählt nicht mit: '), einmalig.map(z => `${z.name} ${mitZeichen(-z.geld)}`).join(', ')),
      this.armee(),
      this.streit(),
      zettelchen(this.b.leitstand.kurioses.aufBlatt('haushalt')));
  }

  /** Erst wenn die Westmächte gefragt haben. Hier wird angehalten und weitergebaut, und wer „Später“ oder „Nein“ gesagt hat, sagt hier doch noch Ja. */
  private armee(): HTMLElement | false {
    const { leitstand } = this.b, { spiel } = leitstand, T = ARMEEZEILE, w = spiel.wehr(), nachtrag = w ? null : spiel.armeenachtrag(), frage = w || nachtrag ? undefined : spiel.entscheidungen().find(e => e.armee);
    const zeile = (stand: string, mehr: string, text: string | undefined, tu?: () => void): HTMLElement => h('div', { class: 'bu-armee', 'data-merk': 'armee' }, h('p', {}, h('strong', {}, `${T.titel}: `), stand), h('p', {}, mehr), text && h('button', { class: 'bu-taste', 'data-merk': 'wehr', onclick: tu }, text));
    if (w) { const { stand, aufbau, knopf } = wehrzeile(w); return zeile(stand, aufbau, knopf?.text, () => this.b.tue(knopf!.befehl, knopf!.danach)); }
    if (nachtrag) { /* Die Wehrpflicht steht hinten und kostet am Anfang weniger. */ const gruende = nachtrag.wahlen.map(x => x.grund); return zeile(T.keine, gruende.every(Boolean) ? gruende.at(-1)! : T.geht, T.aufstellen, () => leitstand.zeigeEntscheidung(nachtrag.schluessel)); }
    return !!frage && zeile(T.gefragt, '', T.aufschlagen, () => leitstand.zeigeEntscheidung(frage.schluessel));
  }

  /** Was der Streit im Zwischenland gerade kostet oder bringt. Solange er läuft, geht es von hier zum Zettel. */
  private streit(): HTMLElement | false {
    const { leitstand } = this.b, z = leitstand.spiel.streit.zeile();
    return !!z && h('div', { class: 'bu-armee', 'data-merk': 'streit' }, h('p', {}, h('strong', {}, `${STREITZEILE.titel}: `), z.text), z.kurs && h('button', { class: 'bu-taste', 'data-merk': 'kurs', onclick: () => leitstand.zeigeStreit() }, STREITZEILE.knopf));
  }

  private warum(): HTMLElement {
    const w = this.b.leitstand.spiel.warum('geld');
    return h('section', { class: 'bu-seite', 'aria-label': 'Warum steht die Kasse so?', 'data-merk': 'warumblatt' },
      this.kopf('Warum?', w.stand, 'Zurück zur Kasse'),
      w.zeilen.length ? gruendeliste(w.zeilen.map(z => [z.text, z.zahl] as const), t => w.zeilen.find(z => z.text === t)?.hilft ?? null) : h('p', { class: 'bu-still' }, 'Noch gibt es nichts zu erklären. Der erste Monat läuft.'));
  }
}
