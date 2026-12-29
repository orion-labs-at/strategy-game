import { WAREN, type Auskunft, type GebaeudeAnsicht, type Ladung } from '../schnittstelle';
import { echte, el, gebaeudebild, setze, warenbild } from './dom';
import type { Leitstand } from './leitstand';
import { felder } from './zeigertext';

const sek = (n: number): string => `${Math.round(n)} s`;
const ladungText = (last: readonly Ladung[]): string => last.map(l => `${l.menge} ${WAREN[l.ware].name}`).join(' und ');

/** Seitenfenster mit allem, was über das gewählte Gebäude zu sagen ist */
export class AuskunftKasten {
  private kasten = el('aside', { class: 'auskunft', 'aria-label': 'Auskunft', hidden: true });
  private fuer = '';
  private lage = el('p', { class: 'lage' });
  private zeilen = el('dl');
  private balken = el('i');
  private abriss: HTMLButtonElement;
  private meldung = el('p', { class: 'nein', role: 'alert' });
  private sicher = false;

  constructor(private leitstand: Leitstand) {
    this.abriss = el('button', { class: 'taste gefahr', onclick: () => this.reisseAb() }, 'Abreißen');
    leitstand.wurzel.append(this.kasten);
  }

  aktualisiere(): void {
    const { lage, auswahl, spiel } = this.leitstand, g = lage.gebaeude.find(x => x.nr === auswahl), a = g && spiel.auskunft(g.nr);
    const fuer = g ? `${g.nr}:${!!g.bau}:${lage.startwert}` : '';
    if (fuer !== this.fuer) {
      this.fuer = fuer;
      this.sicher = false;
      this.meldung.textContent = '';
      if (g && a) this.baueAuf(g, a);
      this.kasten.hidden = !g;
    }
    if (!g || !a) return;
    setze(this.lage, g.lage.text);
    this.lage.dataset.art = g.lage.art;
    this.fuelleZeilen(this.angaben(a));
    this.balken.style.transform = `scaleX(${g.bau ? g.bau.fortschritt : g.arbeit ?? 0})`;
    setze(this.abriss, this.sicher ? 'Wirklich abreißen?' : g.bau ? 'Bau abbrechen' : a.raeumen ? `Räumen für ${a.raeumen.geld} Geld` : 'Abreißen');
  }

  private baueAuf(g: GebaeudeAnsicht, a: Auskunft): void {
    this.zeilen.replaceChildren();
    this.kasten.replaceChildren(...echte([
      el('button', { class: 'zu', title: 'Schließen (Esc)', 'aria-label': 'Schließen', onclick: () => this.leitstand.waehle(0) }, '×'),
      el('div', { class: 'titel' }, gebaeudebild(g.typ, 'gross'), el('div', {}, el('h2', {}, g.name), this.lage)),
      (g.bau || a.betrieb) && el('div', { class: 'balken', 'aria-hidden': 'true' }, this.balken),
      el('p', { class: 'beschreibung' }, a.beschreibung),
      this.zeilen,
      this.meldung,
      !a.fest && this.abriss,
    ]));
  }

  private angaben(a: Auskunft): [string, string | Node][] {
    const z: [string, string | Node][] = [];
    if (a.material) return [['Material', `${a.material.da} von ${a.material.gesamt} angekommen`], ['Weg vom Lager', felder(a.weg)]];
    if (a.betrieb) {
      const b = a.betrieb;
      if (b.ertrag !== null) z.push(['Ertrag', `${Math.round(b.ertrag * 100)} %`]);
      if (b.eingang.length) z.push(['Rohstoffe', vorratsliste(b.eingang)]);
      if (b.ausgang.length) {
        z.push(['Fertig', vorratsliste(b.ausgang)]);
        z.push(['Arbeitsgang', b.dauer === null ? 'steht still' : `${ladungText(b.ausgang)} in ${sek(b.dauer)}`]);
      } else z.push(['Verbraucht', b.dauer === null ? 'steht still' : `${ladungText(b.eingang)} alle ${sek(b.dauer)}`]);
      z.push(['Träger', `${felder(a.weg)}, hin und zurück ${sek(b.rundweg)}`]);
      if (b.dauer !== null && b.ausgang.length && b.rundweg > b.dauer) z.push(['Tipp', `Der Weg bremst: nur alle ${sek(b.rundweg)} eine Lieferung. Ein Lagerhaus in der Nähe hilft.`]);
      z.push(['Unterwegs', !a.traeger ? 'Träger wartet im Haus' : `${a.traeger.last.length ? ladungText(a.traeger.last) : 'ohne Last'}, ${a.traeger.zumLager ? 'zum Lager' : 'zurück'}`]);
    }
    if (a.besetzung) z.push(['Arbeiter', `${a.arbeiter} Stellen, ${Math.round(a.besetzung.anteil * 100)} % besetzt. ${a.besetzung.text}`]);
    if (a.arbeitsweg) z.push(['Arbeitsweg', `${felder(a.arbeitsweg.felder)}. ${a.arbeitsweg.text}`]);
    if (a.strom) z.push(['Strom', a.strom > 0 ? `liefert ${a.strom}` : `braucht ${-a.strom}`]);
    if (a.wohnraum) z.push(['Wohnraum', `${a.wohnraum} Einwohner`]);
    if (a.gebiet) z.push(['Gebiet', `${felder(a.gebiet)} in jede Richtung`]);
    if (a.kunden !== null) z.push(['Beliefert von', a.kunden === 1 ? '1 Betrieb' : `${a.kunden} Betrieben`]);
    if (a.land !== null) z.push(['Dein Land', felder(a.land)]);
    return z;
  }

  private fuelleZeilen(z: [string, string | Node][]): void {
    // Zeilen behalten und nur Texte tauschen, damit nichts flackert.
    while (this.zeilen.children.length > z.length) this.zeilen.lastChild!.remove();
    z.forEach(([name, wert], i) => {
      const zeile = this.zeilen.children[i] ?? this.zeilen.appendChild(el('div', {}, el('dt'), el('dd')));
      setze(zeile.children[0], name);
      if (typeof wert === 'string') { if (zeile.children[1].childElementCount) zeile.children[1].replaceChildren(); setze(zeile.children[1], wert); }
      else if (zeile.children[1].textContent !== wert.textContent || !zeile.children[1].childElementCount) zeile.children[1].replaceChildren(wert);
    });
  }

  private reisseAb(): void {
    const g = this.leitstand.lage.gebaeude.find(x => x.nr === this.leitstand.auswahl);
    if (!g) return;
    if (!this.sicher && !g.bau && g.typ !== 'ruine') {
      this.sicher = true;
      this.meldung.textContent = 'Die Hälfte der Kosten kommt zurück.';
      this.aktualisiere();
      return;
    }
    const e = this.leitstand.tue({ art: 'abreissen', gebaeude: g.nr });
    this.sicher = false;
    if (!e.ok) this.meldung.textContent = e.grund;
  }
}

function vorratsliste(liste: NonNullable<Auskunft['betrieb']>['ausgang']): HTMLElement {
  return el('span', { class: 'vorrat' }, ...liste.map(e => el('span', { title: WAREN[e.ware].name }, warenbild(e.ware, 17), ` ${e.da} / ${e.platz} `)));
}
