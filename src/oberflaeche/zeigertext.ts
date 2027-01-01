import { ARMEEFELD, fuelle, ROHSTOFF, SCHNAPSORTE, WAREN, WERKREGEL } from '../schnittstelle';
import { el } from './dom';
import type { Leitstand } from './leitstand';

/** Kurzer Text am Mauszeiger: Beim Bauen steht hier, warum ein Feld nicht geht oder was es bringt. */
export class Zeigertext {
  private kasten = el('div', { class: 'zeigertext', role: 'status', hidden: true });
  private maus = { x: 0, y: 0 };
  private inhalt = '';

  constructor(private leitstand: Leitstand) {
    leitstand.wurzel.append(this.kasten);
    window.addEventListener('pointermove', e => { this.maus = { x: e.clientX, y: e.clientY }; });
  }

  aktualisiere(): void {
    const { bauTyp, probe, karte, schwebt, menue, maus, kurioses, kundgebung, stimmung, buehne, werke, armee } = this.leitstand, zeilen: [string, string][] = [], spruch = kurioses.amZeiger(), werk = bauTyp ? null : buehne.werkAuf(schwebt), bau = werke.find(w => w.was === werk);
    if (menue.offen || this.leitstand.lagekarte.gross) { /* nichts */ }
    else if (schwebt >= 0 && bauTyp && probe) {
      if (probe.grund) zeilen.push(['nein', probe.grund]);
      else {
        if (probe.standort) zeilen.push(['ja', `Ertrag ${Math.round(probe.ertrag * 100)} %`]);
        if (probe.neuland) {
          zeilen.push(probe.neuland.felder.length ? ['ja', `Neues Land: ${felder(probe.neuland.felder.length)}`] : ['achtung', 'Bringt kein neues Land.']);
          for (const v of probe.neuland.vorkommen) {
            const name = WAREN[v.ware].name;
            zeilen.push(v.erreichbar ? ['ja', `${name} wird erreichbar`] : ['achtung', `${name} liegt dort hinter Gebirge oder Wasser`]);
          }
        }
        for (const x of this.leitstand.angebot.get(bauTyp)?.hinweise ?? []) if (!x.gut) zeilen.push(['achtung', x.text]);
        if (probe.pfad) zeilen.push(['', `Weg zum Lager: ${felder(probe.pfad.length - 1)}`]);
        if (probe.bremst) zeilen.push(['achtung', 'Weiter Weg: Der Träger wird die Arbeit bremsen.']);
        for (const s of probe.schadet) zeilen.push(['achtung', `${this.leitstand.name(s.gebaeude)} fällt von ${Math.round(s.vorher * 100)} auf ${Math.round(s.nachher * 100)} %`]);
      }
    } else if (bauTyp && maus && schwebt < 0) zeilen.push(['nein', 'Hier endet die Karte.']);
    else if (spruch) zeilen.push(['', spruch.text], ...spruch.zusatz ? [['leise', spruch.zusatz] as [string, string]] : []);
    else if (bau) zeilen.push(['', bau.titel], ...bau.fortschritt < 1 ? [['', `Im Bau: ${bau.stufenname}, ${bau.stufe + 1} von ${WERKREGEL.stufen}`], bau.ruht ? ['achtung', bau.ruht] : ['ja', `Fertig im ${bau.fertig}`]] as [string, string][] : [['ja', `Steht seit ${bau.fertig}`]] as [string, string][]);
    else if (armee && !bauTyp && buehne.armeeAuf(schwebt)) zeilen.push(['', fuelle(ARMEEFELD[armee.steht].titel, { stadt: armee.stadt })]);
    else if (schwebt >= 0 && karte.bebaut[schwebt]) {
      const g = this.leitstand.lage.gebaeude.find(x => x.nr === karte.bebaut[schwebt]);
      // Über das gewählte Gebäude steht schon alles in der Auskunft.
      if (g && g.nr !== this.leitstand.auswahl) zeilen.push(['', g.name], [g.lage.art === 'problem' ? 'nein' : g.lage.art === 'warten' ? 'achtung' : 'ja', g.stufe && !g.bau ? g.lage.text.replace(/^[^:]+: /, '') : g.lage.text]);
    } else if (schwebt >= 0 && karte.rohstoff[schwebt]) zeilen.push(['', karte.rohstoff[schwebt] === ROHSTOFF.erz ? 'Erzvorkommen' : karte.rohstoff[schwebt] === ROHSTOFF.kohle ? 'Kohlevorkommen' : 'Ölfeld']);
    if (!bauTyp && !menue.offen && !stimmung && kundgebung && buehne.redetAuf(schwebt)) zeilen.push(['', kundgebung.blase]);
    if (schwebt >= 0 && !bauTyp && !menue.offen) {
      const was = buehne.schnapsAuf(schwebt);
      if (was) zeilen.push(['', SCHNAPSORTE[was].name], ['', SCHNAPSORTE[was].text]);
    }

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
