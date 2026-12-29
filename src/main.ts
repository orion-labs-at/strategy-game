import './oberflaeche/stil.css';
import { Leitstand } from './oberflaeche/leitstand';

const suche = <T extends HTMLElement>(name: string): T => document.querySelector<T>(name)!;

try {
  const leitstand = new Leitstand(suche<HTMLCanvasElement>('#karte'), suche<HTMLCanvasElement>('#schilder'), suche('#oberflaeche'));
  leitstand.starte();
  // Nur beim Entwickeln: Zugriff für Prüfungen im Browser.
  if (import.meta.env.DEV) (window as unknown as { leitstand: Leitstand }).leitstand = leitstand;
} catch (fehler) {
  console.error(fehler);
  suche('#fehler').hidden = false;
}
