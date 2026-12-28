import { arbeitstempo, eintraege, gebaeudeVon, ladungText, lage, landflaeche, rundweg, type Gebaeude } from '../logik';
import { BETRIEB } from '../werte/wirtschaft';
import { gebaeudeWerte } from '../werte/gebaeude';
import { SPIELER, STAATEN } from '../werte/staaten';
import { WAREN, type Mengen } from '../werte/waren';
import { echte, el, gebaeudebild, setze, warenbild } from './dom';
import type { Spiel } from './spiel';
import { felder } from './zeigertext';

const sek = (n: number): string => `${Math.round(n)} s`;

/** Seitenfenster mit allem, was über das gewählte Gebäude zu sagen ist */
export class Auskunft {
  private kasten = el('aside', { class: 'auskunft', 'aria-label': 'Auskunft', hidden: true });
  private fuer = '';
  private lage = el('p', { class: 'lage' });
  private zeilen = el('dl');
  private balken = el('i');
  private abriss: HTMLButtonElement;
  private meldung = el('p', { class: 'nein', role: 'alert' });
  private sicher = false;

  constructor(private spiel: Spiel) {
    this.abriss = el('button', { class: 'taste gefahr', onclick: () => this.reisseAb() }, 'Abreißen');
    spiel.wurzel.append(this.kasten);
  }

  aktualisiere(): void {
    const { partie: p, auswahl } = this.spiel, g = p.gebaeude[auswahl];
    const fuer = g ? `${g.nr}:${!!g.bau}:${p.startwert}` : '';
    if (fuer !== this.fuer) {
      this.fuer = fuer;
      this.sicher = false;
      this.meldung.textContent = '';
      if (g) this.baueAuf(g);
      this.kasten.hidden = !g;
    }
    if (!g) return;
    const eigen = g.staat === SPIELER, l = lage(p, g);
    setze(this.lage, eigen ? l.text : `Gehört zu ${STAATEN[g.staat].name}, geführt von ${STAATEN[g.staat].fuehrung}.`);
    this.lage.dataset.art = eigen ? l.art : '';
    this.fuelleZeilen(eigen ? this.angaben(g) : [['Verhalten', 'Dieser Staat handelt ab Etappe 3.']]);
    const betrieb = gebaeudeWerte(g.typ).betrieb;
    const anteil = g.bau ? g.bau.zeit / gebaeudeWerte(g.typ).bauzeit : betrieb && g.imGang ? g.arbeit / betrieb.dauer : 0;
    this.balken.style.transform = `scaleX(${anteil})`;
    setze(this.abriss, this.sicher ? 'Wirklich abreißen?' : g.bau ? 'Bau abbrechen' : 'Abreißen');
  }

  private baueAuf(g: Gebaeude): void {
    const w = gebaeudeWerte(g.typ), eigen = g.staat === SPIELER, hatBalken = eigen && (g.bau || w.betrieb);
    this.zeilen.replaceChildren();
    this.kasten.replaceChildren(...echte([
      el('button', { class: 'zu', title: 'Schließen (Esc)', 'aria-label': 'Schließen', onclick: () => this.spiel.waehle(0) }, '×'),
      el('div', { class: 'titel' }, gebaeudebild(g.typ, 84, 70), el('div', {}, el('h2', {}, w.name), this.lage)),
      hatBalken && el('div', { class: 'balken', 'aria-hidden': 'true' }, this.balken),
      el('p', { class: 'beschreibung' }, w.beschreibung),
      this.zeilen,
      this.meldung,
      eigen && !w.fest && this.abriss,
    ]));
  }

  private angaben(g: Gebaeude): [string, string | Node][] {
    const p = this.spiel.partie, w = gebaeudeWerte(g.typ), z: [string, string | Node][] = [];
    if (g.bau) {
      z.push(['Material', `${g.bau.geliefert} von ${g.bau.gesamt} angekommen`]);
      z.push(['Weg vom Lager', felder(g.pfad.length - 1)]);
      return z;
    }
    if (w.betrieb) {
      const b = w.betrieb, tempo = arbeitstempo(p, g.staat) * g.ertrag, runde = rundweg(g);
      const takt = tempo > 0 ? Math.max(b.dauer / tempo, runde) : Infinity;
      if (w.standort) z.push(['Ertrag', `${Math.round(g.ertrag * 100)} %`]);
      if (b.eingang) z.push(['Rohstoffe', vorratsliste(b.eingang, g.eingang, BETRIEB.eingangGaenge)]);
      z.push(['Fertig', vorratsliste(b.ausgang, g.ausgang, BETRIEB.ausgangGaenge)]);
      z.push(['Arbeitsgang', tempo > 0 ? `${ladungText(eintraege(b.ausgang).map(([ware, menge]) => ({ ware, menge })))} in ${sek(b.dauer / tempo)}` : 'steht still']);
      z.push(['Träger', `${felder(g.pfad.length - 1)}, hin und zurück ${sek(runde)}`]);
      if (runde > b.dauer / tempo) z.push(['Tipp', `Der Weg bremst: nur alle ${sek(takt)} eine Lieferung. Ein Lagerhaus in der Nähe hilft.`]);
      const t = p.traeger[g.traeger];
      z.push(['Unterwegs', !t ? 'Träger wartet im Haus' : `${t.last.length ? ladungText(t.last) : 'ohne Last'}, ${t.zumLager ? 'zum Lager' : 'zurück'}`]);
      z.push(['Arbeiter', String(w.arbeiter)]);
    }
    if (w.wohnraum) z.push(['Wohnraum', `${w.wohnraum} Einwohner`]);
    if (w.gebiet) z.push(['Gebiet', `${felder(w.gebiet)} in jede Richtung`]);
    if (w.lager) z.push(['Beliefert von', kunden(gebaeudeVon(p, g.staat).filter(x => x.pfad[x.pfad.length - 1] === g.feld && gebaeudeWerte(x.typ).betrieb).length)]);
    if (w.fest) z.push(['Dein Land', felder(landflaeche(p, g.staat))]);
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
    const g = this.spiel.partie.gebaeude[this.spiel.auswahl];
    if (!g) return;
    if (!this.sicher && !g.bau) {
      this.sicher = true;
      this.meldung.textContent = 'Die Hälfte der Kosten kommt zurück.';
      this.aktualisiere();
      return;
    }
    const e = this.spiel.tue({ art: 'abreissen', gebaeude: g.nr });
    this.sicher = false;
    if (!e.ok) this.meldung.textContent = e.grund;
  }
}

const kunden = (n: number): string => n === 1 ? '1 Betrieb' : `${n} Betrieben`;

function vorratsliste(soll: Mengen, ist: Mengen, gaenge: number): HTMLElement {
  return el('span', { class: 'vorrat' }, ...eintraege(soll).map(([w, n]) => el('span', { title: WAREN[w].name }, warenbild(w, 17), ` ${ist[w] ?? 0} / ${n * gaenge} `)));
}
