import { DUELLRAHMEN, fuelle, GEGNERRAHMEN as T, gegnerworte, imBezirk, PARTEIEN, zitat, type Gegenkandidat, type Gegenversprechen, type Vorwurfsansicht } from '../../schnittstelle';
import { gegnerbild } from '../portraet';
import { h, zehntel } from './baustein';
import type { Buero, Seite } from './blatt';
import { reisekarte } from './wandkarte';
import { reisszwecke } from './zeichnung';

const minus = (n: number): string => `−${zehntel(n)}`;
const satz = (text: string, { partei }: Gegenkandidat): string => fuelle(text, gegnerworte(partei));

/** Links das Plakat, in der Mitte, was die Figur dir vorwirft und verspricht, rechts, wo sie spricht. */
export class Wahlkampf implements Seite {
  /** Ist die Rechnung unter der Reise aufgeklappt? */
  private auf = false;

  constructor(private readonly b: Buero) {}
  vergiss(): void { this.auf = false; }

  zeige(): HTMLElement {
    const g = this.b.leitstand.gegner!;
    return h('div', { class: 'bu-kampf', style: `--partei:${g.farbe}` }, this.plakat(g),
      h('div', { class: 'bu-pinnwand' }, this.vorwuerfe(g), g.versprechen && this.versprechen(g, g.versprechen)), this.reise(g));
  }

  private plakat({ partei, ganz, laune, spruch, steckbrief }: Gegenkandidat): HTMLElement {
    const { name, kurz } = PARTEIEN[partei];
    return h('article', { class: 'bu-kandidat', 'aria-label': ganz }, gegnerbild(partei, laune),
      h('p', { class: 'bu-liste' }, h('b', {}, kurz), name),
      h('div', {}, h('h2', {}, ganz), h('blockquote', {}, zitat(spruch)), h('p', { class: 'bu-still' }, steckbrief)));
  }

  /* ---------- Mitte ---------- */

  private vorwuerfe(g: Gegenkandidat): HTMLElement {
    const ernsthaft = g.vorwuerfe.some(v => v.art !== 'kurios'), offen = g.vorwuerfe.some(v => !v.stempel && v.art !== 'kurios');
    return h('section', { 'aria-label': satz(T.ueberVorwuerfe, g), 'data-merk': 'vorwuerfe' },
      h('h2', {}, satz(T.ueberVorwuerfe, g)),
      !ernsthaft && h('p', { class: 'bu-ruhe', 'data-merk': 'nichts' }, satz(T.keineVorwuerfe, g)),
      offen && g.schonzeit && h('p', { class: 'bu-ruhe', 'data-merk': 'ruhe' }, `✓ ${g.ruhe}`),
      h('ul', { 'data-merk': 'zettel' }, ...g.vorwuerfe.map(v => this.zettel(v))));
  }

  private zettel(v: Vorwurfsansicht): HTMLElement {
    const { balken: x } = v, wo = v.ziel && h('button', { class: 'bu-taste klein', 'data-merk': 'wo', 'aria-label': `${T.zeigen}: ${v.stichwort}`, onclick: () => this.fuehre(v) }, T.zeigen);
    return h('li', { class: `bu-vorwurf${v.stempel ? ' weg' : ''}`, 'data-merk': `${v.art}/${v.stichwort}` }, reisszwecke(),
      h('blockquote', {}, zitat(v.text), v.nachsatz && h('small', {}, ` ${v.nachsatz}`)),
      x && h('div', { class: 'bu-rest', 'data-merk': 'rest' },
        h('i', { 'aria-hidden': 'true', title: fuelle(T.schwelle, { ziel: x.ziel }) }, h('u', { style: `width:${Math.min(100, x.jetzt / x.damals * 100)}%` }), h('b', { style: `left:${x.ziel / x.damals * 100}%` })),
        h('strong', {}, fuelle(x.jetzt > x.damals ? T.standMehr : T.stand, { n: x.jetzt, damals: x.damals })), wo),
      v.loesung && h('div', { class: 'bu-tun', 'data-merk': 'tun' }, h('p', {}, v.zugegeben && `${v.zugegeben} `, v.loesung), !x && wo,
        v.punkte > 0 && h('b', { class: 'nein', 'data-merk': 'punkte' }, minus(v.punkte))),
      v.radio && h('p', { class: 'bu-leise', 'data-merk': 'radio' }, v.radio),
      v.stempel && h('i', { class: 'bu-abdruck' }, v.stempel));
  }

  /** Was man zählen kann, behebt man auf der Karte. Alles andere liegt im Büro auf einem Blatt, beim Handel oder auf einem Feld. */
  private fuehre({ art, balken, ziel }: Vorwurfsansicht): void {
    const { leitstand } = this.b;
    if (balken && ziel!.art === 'staat') { leitstand.zeigeBezirk(ziel!.bezirk!); return; }
    leitstand.zeigeRat({ ziel, aktion: null });
    if (art === 'wort' || art === 'zeuge') document.querySelector(art === 'wort' ? '.bu-versprechen' : '.bu-besuch')?.scrollIntoView({ block: 'center' });
  }

  private versprechen(g: Gegenkandidat, v: Gegenversprechen): HTMLElement {
    return h('section', { class: 'bu-vorhaben', 'aria-label': satz(T.ueberVersprechen, g), 'data-merk': 'versprechen' },
      h('h2', {}, satz(T.ueberVersprechen, g)),
      h('div', { class: `bu-vorwurf${v.uebernommen ? ' weg' : ''}` }, h('blockquote', {}, zitat(v.text)),
        h('div', { class: 'bu-tun', 'data-merk': 'tun' },
          h('p', {}, !v.uebernommen && `${fuelle(T.uebernehmenStand, { ja: v.ja, noetig: v.noetig })} `, v.problem ? h('span', { class: 'achtung' }, v.problem) : v.folge),
          !v.uebernommen && h('button', { class: 'bu-taste klein', 'data-merk': 'gesetz', title: v.name, onclick: () => this.b.schlageAuf('gesetze', { gesetz: v.gesetz, stufe: v.stufe }) }, T.uebernehmen)),
        v.uebernommen && h('i', { class: 'bu-abdruck' }, T.stempelUebernommen)));
  }

  /* ---------- Rechts ---------- */

  private reise(g: Gegenkandidat): HTMLElement {
    const { naechste: n, duell: d } = g, { kosten } = this.b.politik.besuch;
    return h('section', { class: 'bu-bogen bu-reise', 'aria-label': satz(T.ueberReise, g) },
      h('h2', {}, satz(T.ueberReise, g)),
      !d && g.radio && h('div', { class: 'bu-naechste', 'data-merk': 'radio' }, h('strong', {}, fuelle(T.kalenderDuell, { monat: g.radio })), h('p', {}, satz(T.radio, g))),
      d && h('div', { class: 'bu-naechste', 'data-merk': 'studio' },
        h('strong', {}, `${DUELLRAHMEN.einladung.titel}${d.laeuft ? `: ${d.rundenzahl}` : ''}`),
        !d.laeuft && h('p', {}, d.schluss),
        d.laeuft && h('button', { class: 'bu-taste haupt', 'data-merk': 'zurueck', onclick: () => this.b.leitstand.duell.oeffne() }, T.studio)),
      n && h('div', { class: 'bu-naechste', tabindex: -1, 'data-merk': 'naechste' },
        h('strong', {}, n.in > 0 ? fuelle(T.naechste, { ort: n.ort, datum: n.datum }) : `${fuelle(T.terminRede, { kurz: g.kurz, im: imBezirk(n.ort) })}, ${n.datum}`),
        h('p', {}, n.in > 0 ? T.regel : T.regelJetzt),
        h('button', { class: 'bu-taste haupt', 'data-merk': 'fahrt', disabled: !!n.problem, onclick: () => this.b.besuche(n.bezirk, n.ort) }, fuelle(T.hinfahren, { ort: n.ort, kosten })),
        h('p', { class: n.problem ? 'achtung' : 'ja' }, n.problem ?? fuelle(T.hinfahrenFolge, { heute: n.heute, spaeter: n.spaeter })),
        n.danach && h('p', { class: 'bu-leise', 'data-merk': 'danach' }, n.danach)),
      h('div', { class: 'bu-route', 'data-merk': 'route' }, reisekarte(this.b.leitstand, g.reise, PARTEIEN[g.partei].kurz),
        h('ol', {}, ...g.reise.map(r => h('li', { class: r.wie, 'data-merk': `${r.bezirk}/${r.datum}`, title: r.rede ? zitat(r.rede) : r.datum }, h('b', {}, r.ort), h('span', {}, T[r.wie]))))),
      g.punkte > 0 && this.rechnung(g));
  }

  private rechnung(g: Gegenkandidat): HTMLElement {
    const posten = [...g.vorwuerfe.map(v => [v.stichwort, v.punkte] as const), ['Reden', g.reden] as const].filter(([, n]) => n > 0);
    return h('div', { class: 'bu-zusammen', 'data-merk': 'zusammen' },
      h('button', { 'data-merk': 'k', 'aria-expanded': String(this.auf), onclick: () => { this.auf = !this.auf; this.b.neu(); } }, h('i', { 'aria-hidden': 'true' }, this.auf ? '▾' : '▸'), h('b', { class: 'nein' }, fuelle(T.zusammen, { punkte: minus(g.punkte) }))),
      this.auf && h('ul', { 'data-merk': 'posten' }, ...posten.map(([was, n]) => h('li', {}, h('span', {}, was), h('b', { class: 'nein' }, minus(n))))),
      g.gedeckelt && h('p', { class: 'bu-leise', 'data-merk': 'deckel' }, g.ruhe));
  }
}
