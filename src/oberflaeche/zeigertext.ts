import { gebaeudeWerte } from '../werte/gebaeude';
import { WAREN } from '../werte/waren';
import { rundweg } from '../logik';
import { el } from './dom';
import type { Spiel } from './spiel';

/** Kurzer Text am Mauszeiger: Beim Bauen steht hier, warum ein Feld nicht geht oder was es bringt. */
export class Zeigertext {
  private kasten = el('div', { class: 'zeigertext', role: 'status', hidden: true });
  private maus = { x: 0, y: 0 };
  private inhalt = '';

  constructor(private spiel: Spiel) {
    spiel.wurzel.append(this.kasten);
    window.addEventListener('pointermove', e => { this.maus = { x: e.clientX, y: e.clientY }; });
  }

  aktualisiere(): void {
    const { bauTyp, vorschau, partie, schwebt, menue, maus, neuland } = this.spiel;
    const zeilen: [string, string][] = [];
    if (!menue.offen && schwebt >= 0 && bauTyp && vorschau) {
      if (vorschau.grund) zeilen.push(['nein', vorschau.grund]);
      else {
        const werte = gebaeudeWerte(bauTyp);
        if (werte.standort) zeilen.push(['ja', `Ertrag ${Math.round(vorschau.ertrag * 100)} %`]);
        if (neuland) {
          zeilen.push(neuland.felder.length ? ['ja', `Neues Land: ${felder(neuland.felder.length)}`] : ['achtung', 'Bringt kein neues Land.']);
          for (const v of neuland.vorkommen) {
            const name = WAREN[v.ware].name;
            zeilen.push(v.erreichbar ? ['ja', `${name} wird erreichbar`] : ['achtung', `${name} liegt dort hinter Gebirge oder Wasser`]);
          }
        }
        if (vorschau.pfad) zeilen.push(['', `Weg zum Lager: ${felder(vorschau.pfad.length - 1)}`]);
        const zuWeit = werte.betrieb && rundweg({ pfad: vorschau.pfad ?? [] } as never) > werte.betrieb.dauer / Math.max(0.1, vorschau.ertrag);
        if (zuWeit) zeilen.push(['achtung', 'Weiter Weg: Der Träger wird die Arbeit bremsen.']);
        for (const s of vorschau.schadet) zeilen.push(['achtung', `${this.spiel.name(s.gebaeude)} fällt von ${Math.round(s.vorher * 100)} auf ${Math.round(s.nachher * 100)} %`]);
      }
    } else if (!menue.offen && bauTyp && maus && schwebt < 0) zeilen.push(['nein', 'Hier endet die Karte.']);
    else if (!menue.offen && schwebt >= 0 && partie.bebaut[schwebt]) zeilen.push(['', this.spiel.name(partie.bebaut[schwebt])]);

    const neu = JSON.stringify(zeilen);
    if (neu !== this.inhalt) {
      this.inhalt = neu;
      this.kasten.replaceChildren(...zeilen.map(([art, text]) => el('span', { class: art }, text)));
      this.kasten.hidden = !zeilen.length;
    }
    if (zeilen.length) {
      const b = this.kasten.offsetWidth, h = this.kasten.offsetHeight;
      const x = Math.min(this.maus.x + 20, innerWidth - b - 8), y = this.maus.y + 22 + h > innerHeight ? this.maus.y - h - 14 : this.maus.y + 22;
      this.kasten.style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  /** Klick auf ein ungültiges Feld: Der Grund macht kurz auf sich aufmerksam. */
  ruettle(): void {
    this.kasten.getAnimations().forEach(a => a.cancel());
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.kasten.animate([{ marginLeft: '0' }, { marginLeft: '7px' }, { marginLeft: '-6px' }, { marginLeft: '3px' }, { marginLeft: '0' }], 260);
  }
}

export const felder = (n: number): string => n === 1 ? '1 Feld' : `${n} Felder`;
