import './oberflaeche/stil.css';
import { neuesSpiel } from './schnittstelle';
import { nimmBilderAuf } from './oberflaeche/dom';
import { Leitstand } from './oberflaeche/leitstand';

const suche = <T extends HTMLElement>(name: string): T => document.querySelector<T>(name)!;

try {
  const probe = neuesSpiel(1);
  nimmBilderAuf(['sitz', ...probe.bauangebot().map(b => b.typ)], probe.lage().staat.farbe);
  const leitstand = new Leitstand(suche<HTMLCanvasElement>('#karte'), suche<HTMLCanvasElement>('#schilder'), suche('#oberflaeche'));
  leitstand.starte();
  // Nur beim Entwickeln: Zugriff für Prüfungen im Browser.
  if (import.meta.env.DEV) (window as unknown as { leitstand: Leitstand }).leitstand = leitstand;
} catch (fehler) {
  console.error(fehler);
  suche('#fehler').hidden = false;
}
