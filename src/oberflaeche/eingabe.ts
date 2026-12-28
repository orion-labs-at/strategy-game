import type { Spiel } from './spiel';

const RICHTUNG: Record<string, ['x' | 'y', number]> = {
  KeyW: ['y', -1], ArrowUp: ['y', -1], KeyS: ['y', 1], ArrowDown: ['y', 1],
  KeyA: ['x', -1], ArrowLeft: ['x', -1], KeyD: ['x', 1], ArrowRight: ['x', 1],
};
/** Ab so vielen Bildpunkten ist es ein Ziehen und kein Klick mehr. */
const ZIEHEN_AB = 5;

export function richteEingabeEin(spiel: Spiel): void {
  const l = spiel.leinwand;
  let griff: { x: number; y: number; zieht: boolean; taste: number } | null = null;

  const merke = (e: PointerEvent) => { spiel.maus = { x: e.clientX, y: e.clientY }; };

  l.addEventListener('pointerdown', e => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    l.setPointerCapture(e.pointerId);
    griff = { x: e.clientX, y: e.clientY, zieht: false, taste: e.button };
  });
  l.addEventListener('pointermove', e => {
    if (griff) {
      const dx = e.clientX - griff.x, dy = e.clientY - griff.y;
      if (!griff.zieht && Math.hypot(dx, dy) >= ZIEHEN_AB) {
        griff.zieht = true;
        l.classList.add('zieht');
      }
      if (griff.zieht) {
        spiel.kamera.verschiebe(dx, dy);
        griff.x = e.clientX;
        griff.y = e.clientY;
      }
    }
    merke(e);
  });
  const lass = (e: PointerEvent, zaehlt: boolean) => {
    if (!griff) return;
    const { zieht, taste } = griff;
    griff = null;
    l.classList.remove('zieht');
    if (zieht || !zaehlt) return;
    merke(e);
    spiel.sucheFeld();
    if (taste === 0) spiel.klick(spiel.schwebt, e.shiftKey);
    if (taste === 2) { if (spiel.bauTyp) spiel.waehleBau(null); else spiel.waehle(0); }
  };
  l.addEventListener('pointerup', e => lass(e, true));
  l.addEventListener('pointercancel', e => lass(e, false));
  l.addEventListener('pointerleave', () => { if (!griff) spiel.maus = null; });
  l.addEventListener('contextmenu', e => e.preventDefault());
  l.addEventListener('wheel', e => {
    e.preventDefault();
    // Mausräder melden Zeilen oder Punkte, je nach Browser.
    const weg = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    spiel.kamera.zoome(Math.exp(-Math.max(-150, Math.min(150, weg)) * 0.0022), e.clientX, e.clientY);
  }, { passive: false });

  const gedrueckt = new Set<string>();
  const lenke = () => {
    spiel.richtung.x = spiel.richtung.y = 0;
    for (const t of gedrueckt) spiel.richtung[RICHTUNG[t][0]] += RICHTUNG[t][1];
  };
  window.addEventListener('keydown', e => {
    if (spiel.menue.offen) return;
    const ziel = e.target as HTMLElement;
    if (e.ctrlKey || e.metaKey || e.altKey || ziel instanceof HTMLInputElement) return;
    if (RICHTUNG[e.code]) { gedrueckt.add(e.code); lenke(); e.preventDefault(); return; }
    if (e.repeat) return;
    if (e.code === 'Space') {
      // Wer mit der Tastatur auf einem Knopf steht, löst den Knopf aus.
      if (ziel instanceof HTMLButtonElement) return;
      e.preventDefault();
      spiel.schaltePause();
    } else if (['1', '2', '3'].includes(e.key)) spiel.setzeTempo(Number(e.key) - 1);
    else if (e.key === 'Escape') {
      if (spiel.bauTyp) spiel.waehleBau(null);
      else if (spiel.auswahl) spiel.waehle(0);
      else spiel.menue.oeffne('pause');
      e.preventDefault();
    } else if (e.key === 'h' || e.key === 'H') spiel.zurHauptstadt();
    else if (e.key === '+') spiel.kamera.zoome(1.3);
    else if (e.key === '-') spiel.kamera.zoome(1 / 1.3);
  });
  window.addEventListener('keyup', e => { if (gedrueckt.delete(e.code)) lenke(); });
  window.addEventListener('blur', () => { gedrueckt.clear(); lenke(); });

  // Nach einem Mausklick auf einen Knopf gehört die Leertaste wieder der Pause.
  spiel.wurzel.addEventListener('click', e => {
    if (e.detail > 0 && !spiel.menue.offen) (e.target as HTMLElement).closest('button')?.blur();
  });
}
