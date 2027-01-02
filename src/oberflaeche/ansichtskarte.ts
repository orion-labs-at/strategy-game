import { fotografiereStadt } from '../ansicht/stadtfoto';
import type { Streitbrief } from '../streitsicht';
import { el, setze } from './dom';
import { kopfbild } from './feldzug/koepfe';
import type { Leitstand } from './leitstand';

/** So lange bleibt die Karte liegen, wenn niemand sie anfasst */
const DAUER_MS = 16_000;
/** Wer hinfährt, sieht erst die Stadt. Dann kommt die nächste Karte. */
const SCHAUEN_MS = 6_000;
const FOTO = { breite: 640, hoehe: 340 };

/**
 * Eine Innenstadt ist fertig: Ihre Leute schicken eine Ansichtskarte mit einem Bild der Stadt, wie du sie wolltest.
 * Sie rutscht an den Rand, das Spiel läuft weiter. Im Büro und unter Menüs wartet sie, mehrere kommen nacheinander.
 * Auf demselben Weg kommt der eine Brief, den Halmstätt schreibt, wenn der Streit vorbei ist.
 */
export class Ansichtskarte {
  private readonly kasten = el('div', { class: 'ansichtskarte', role: 'status', hidden: true });
  /** Fertige Städte, die schon Post geschickt haben. null: neue oder geladene Partie */
  private kennt: Set<string> | null = null;
  /** Namen von Städten oder der Brief aus dem Waagehaus */
  private stapel: (string | Streitbrief)[] = [];
  private zeigt = false;
  private monat = -1;
  private bis = 0;
  private zuletzt = 0;
  private frueh = 0;
  private haelt = false;

  constructor(private readonly leitstand: Leitstand) {
    leitstand.wurzel.append(this.kasten);
    for (const [e, an] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]] as const) this.kasten.addEventListener(e, () => { this.haelt = an; });
    this.kasten.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); this.lege(); } });
  }

  /** Solange sie liegt oder wartet, kommt keine Zeitung dazu. */
  get liegt(): boolean { return this.zeigt || !!this.stapel.length; }

  get zeigtSich(): boolean { return this.zeigt; }

  /** Neue oder geladene Partie: Was dort schon steht, ist keine Neuigkeit. */
  vergiss(): void { this.kennt = null; this.stapel = []; this.lege(); }

  aktualisiere(): void {
    const { leitstand } = this, { monat } = leitstand.lage.zeit, jetzt = performance.now();
    if (!this.kennt || monat !== this.monat) this.siehNach(monat);
    // War die Seite im Hintergrund, hat niemand gelesen.
    if (jetzt - this.zuletzt > 1000) this.bis += jetzt - this.zuletzt;
    this.zuletzt = jetzt;
    const warten = leitstand.verdeckt || leitstand.menue.offen || leitstand.ende.offen || leitstand.akte.offen || leitstand.bericht.liegt;
    if (this.zeigt) {
      // Neben einer offenen Auskunft fehlt auf kleinen Schirmen der Platz. Auch dann läuft die Zeit nicht ab.
      if (warten || this.haelt || getComputedStyle(this.kasten).visibility === 'hidden') this.bis = Math.max(this.bis, jetzt + DAUER_MS / 3);
      else if (jetzt > this.bis) this.lege();
    }
    if (!this.zeigt && !warten && jetzt > this.frueh && this.stapel.length) { const [post] = this.stapel, darf = leitstand.schlange.bitte('post', typeof post === 'string' ? post : post.von, monat); if (darf !== 'warte') { this.stapel.shift(); if (darf === 'ja') { if (typeof post === 'string') this.zeige(post); else this.zeigeBrief(post); } } }
    this.kasten.hidden = !this.zeigt || warten;
  }

  private siehNach(monat: number): void {
    this.monat = monat;
    const fertig = this.leitstand.spiel.staedte().filter(x => x.innenstadt.stand === 'fertig').map(x => x.name), { kennt } = this;
    // Was die Minister bauen, klebt im Album. Post kommt nur aus Städten, über die du selbst entschieden hast.
    const { entlastet, mitreden, selbst, spiel } = this.leitstand;
    // Im Krieg schreibt niemand Ansichtskarten. Das Bild klebt trotzdem im Album.
    if (kennt && !spiel.krieg.leiste()) this.stapel.push(...fertig.filter(x => !kennt.has(x) && (!entlastet || mitreden === 'normal' && selbst.staedte.has(x))));
    // Was er schreibt, steht auch in der Chronik. Wer wenig mitreden will, liest es dort.
    // Anders als eine Karte kommt er nur einmal. Wer in seinem Monat lädt, findet ihn deshalb noch einmal vor.
    const brief = mitreden !== 'wenig' && spiel.streit.brief();
    if (brief) this.stapel.push(brief);
    this.kennt = new Set(fertig);
  }

  private zeige(name: string): void {
    const stadt = this.leitstand.spiel.staedte().find(x => x.name === name), { stil, post } = stadt?.innenstadt ?? {};
    if (!stadt || !stil || !post) return;
    const bild = fotografiereStadt(name, this.leitstand.lage.staat.farbe, FOTO.breite, FOTO.hoehe, [stil])[stil], gruss = el('strong', {});
    setze(gruss, `Gruß aus ${name}`);
    bild.setAttribute('role', 'img');
    bild.setAttribute('aria-label', stil === 'alt' ? 'Marktplatz mit Brunnen und Giebelhäusern' : 'Breite Straße mit Autos und hellen Häusern');
    this.kasten.dataset.stil = stil;
    this.kasten.replaceChildren(
      el('button', { class: 'postkarte', title: 'Auf der Karte ansehen', onclick: () => { this.lege(); this.frueh = performance.now() + SCHAUEN_MS; this.leitstand.feiere(stadt.feld); } },
        el('span', { class: 'post-bild' }, bild, gruss), el('span', { class: 'post-text' }, post.text), el('span', { class: 'post-von' }, post.von), el('span', { class: 'post-bringt' }, ...post.bringt.map(x => el('b', {}, x)))),
      el('button', { class: 'zu', title: 'Weglegen', 'aria-label': 'Ansichtskarte weglegen', onclick: () => this.lege() }, '×'));
    this.liege();
  }

  private zeigeBrief({ kopf, von, text, hin, weg, feld }: Streitbrief): void {
    delete this.kasten.dataset.stil;
    this.kasten.replaceChildren(
      el('button', { class: 'postkarte brief', title: hin, onclick: () => { this.lege(); this.frueh = performance.now() + SCHAUEN_MS; this.leitstand.zeigeFeld(feld); } },
        el('span', { class: 'brief-kopf' }, kopfbild('halmstaett'), el('b', {}, kopf)), el('span', { class: 'post-text' }, text), el('span', { class: 'post-von' }, von)),
      el('button', { class: 'zu', title: weg, 'aria-label': weg, onclick: () => this.lege() }, '×'));
    this.liege();
  }

  private liege(): void { this.zeigt = true; this.haelt = false; this.bis = performance.now() + DAUER_MS; }

  private lege(): void { this.zeigt = false; this.kasten.hidden = true; this.haelt = false; this.kasten.replaceChildren(); }
}
