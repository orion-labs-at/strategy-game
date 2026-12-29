import { zoomeAuf, type Kamera } from '../ansicht/kamera';
import { zuFeld } from '../ansicht/iso';

export interface Steuerung {
  hover: { x: number; y: number } | null;
  verschmutzt: boolean;
}

export function bindeSteuerung(
  canvas: HTMLCanvasElement,
  kamera: Kamera,
  breite: number,
  zustand: Steuerung,
  beiKlick?: (feld: { x: number; y: number }) => void,
): void {
  let zieht = false;
  let weg = 0;
  let letztX = 0;
  let letztY = 0;

  const mitte = () => ({ x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 });

  const feldUnter = (clientX: number, clientY: number) => {
    const kasten = canvas.getBoundingClientRect();
    const m = mitte();
    const sx = (clientX - kasten.left - m.x) / kamera.zoom + kamera.x;
    const sy = (clientY - kasten.top - m.y) / kamera.zoom + kamera.y;
    return zuFeld(sx, sy, breite);
  };

  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.button !== 1) return;
    zieht = true;
    weg = 0;
    letztX = e.clientX;
    letztY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('zieht');
  });

  canvas.addEventListener('pointermove', e => {
    zustand.hover = feldUnter(e.clientX, e.clientY);
    zustand.verschmutzt = true;
    if (!zieht) return;
    const dx = e.clientX - letztX;
    const dy = e.clientY - letztY;
    weg += Math.hypot(dx, dy);
    kamera.x -= dx / kamera.zoom;
    kamera.y -= dy / kamera.zoom;
    letztX = e.clientX;
    letztY = e.clientY;
  });

  const ende = (e: PointerEvent) => {
    if (!zieht) return;
    zieht = false;
    canvas.classList.remove('zieht');
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    if (weg < 5 && e.button === 0 && beiKlick) {
      const feld = feldUnter(e.clientX, e.clientY);
      if (feld) beiKlick(feld);
    }
  };
  canvas.addEventListener('pointerup', ende);
  canvas.addEventListener('pointercancel', ende);
  canvas.addEventListener('pointerleave', () => {
    zustand.hover = null;
    zustand.verschmutzt = true;
  });

  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const kasten = canvas.getBoundingClientRect();
    const m = mitte();
    zoomeAuf(kamera, e.clientX - kasten.left, e.clientY - kasten.top, m.x, m.y, e.deltaY < 0 ? 1.12 : 1 / 1.12);
    zustand.verschmutzt = true;
  }, { passive: false });

  window.addEventListener('keydown', e => {
    const schritt = 48 / kamera.zoom;
    if (e.key === 'ArrowLeft' || e.key === 'a') kamera.x -= schritt;
    else if (e.key === 'ArrowRight' || e.key === 'd') kamera.x += schritt;
    else if (e.key === 'ArrowUp' || e.key === 'w') kamera.y -= schritt;
    else if (e.key === 'ArrowDown' || e.key === 's') kamera.y += schritt;
    else if (e.key === '+' || e.key === '=') zoomeAuf(kamera, canvas.clientWidth / 2, canvas.clientHeight / 2, canvas.clientWidth / 2, canvas.clientHeight / 2, 1.12);
    else if (e.key === '-') zoomeAuf(kamera, canvas.clientWidth / 2, canvas.clientHeight / 2, canvas.clientWidth / 2, canvas.clientHeight / 2, 1 / 1.12);
    else return;
    e.preventDefault();
    zustand.verschmutzt = true;
  });

}
