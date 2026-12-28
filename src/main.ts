import './oberflaeche/stil.css';
import { Spiel } from './oberflaeche/spiel';

const spiel = new Spiel(document.querySelector<HTMLCanvasElement>('#karte')!, document.querySelector<HTMLElement>('#oberflaeche')!);
spiel.starte();

// Nur beim Entwickeln: Zugriff für Prüfungen im Browser.
if (import.meta.env.DEV) (window as unknown as { spiel: Spiel }).spiel = spiel;
