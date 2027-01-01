import type { Leitstand } from './leitstand';

const RICHTUNG: Record<string, ['x' | 'y', number]> = {
  KeyW: ['y', -1], ArrowUp: ['y', -1], KeyS: ['y', 1], ArrowDown: ['y', 1],
  KeyA: ['x', -1], ArrowLeft: ['x', -1], KeyD: ['x', 1], ArrowRight: ['x', 1],
};
/** Ab so vielen Bildpunkten ist es ein Ziehen und kein Klick mehr. */
const ZIEHEN_AB = 5;
/** Drehung je Bildpunkt beim Ziehen mit der rechten Maustaste: Eine halbe Fensterbreite dreht etwa halb herum. */
const DREHEN_JE_PUNKT = 0.005;

export function richteEingabeEin(leitstand: Leitstand): void {
  const l = leitstand.leinwand;
  let griff: { x: number; y: number; zieht: boolean; taste: number } | null = null;

  const merke = (e: PointerEvent) => { leitstand.maus = { x: e.clientX, y: e.clientY }; };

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
        if (griff.taste === 2) leitstand.kamera.dreheUm((e.clientX - griff.x) * DREHEN_JE_PUNKT);
        else leitstand.kamera.ziehe(griff, { x: e.clientX, y: e.clientY });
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
    leitstand.sucheFeld();
    if (taste === 0) leitstand.klickeAuf(e.clientX, e.clientY, e.shiftKey);
    if (taste === 2 && !leitstand.krieg.rechts(e.clientX, e.clientY) && !leitstand.streit.rechts()) { if (leitstand.bauTyp) leitstand.waehleBau(null); else leitstand.waehle(0); }
  };
  l.addEventListener('pointerup', e => lass(e, true));
  l.addEventListener('pointercancel', e => lass(e, false));
  l.addEventListener('pointerleave', () => { if (!griff) leitstand.maus = null; });
  l.addEventListener('contextmenu', e => e.preventDefault());
  l.addEventListener('wheel', e => {
    e.preventDefault();
    // Mausräder melden Zeilen oder Punkte, je nach Browser.
    const weg = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    leitstand.kamera.zoome(Math.exp(-Math.max(-150, Math.min(150, weg)) * 0.0022), e.clientX, e.clientY);
  }, { passive: false });

  // Lagekarte: klein springt die Kamera sofort, groß schließt sich die Karte dabei.
  const flach = leitstand.lagekarte.leinwand;
  let fuehrt = false;
  const springe = (e: PointerEvent) => { const p = leitstand.lagekarte.feldBei(e.clientX, e.clientY, leitstand.karte.breite); leitstand.kamera.springeZu(p.x, p.y, true); };
  flach.addEventListener('pointerdown', e => {
    springe(e);
    if (leitstand.lagekarte.gross) leitstand.schalteKarte(false);
    else { fuehrt = true; flach.setPointerCapture(e.pointerId); }
  });
  flach.addEventListener('pointermove', e => { if (fuehrt) springe(e); });
  for (const ende of ['pointerup', 'pointercancel'] as const) flach.addEventListener(ende, () => { fuehrt = false; });

  const gedrueckt = new Set<string>();
  const lenke = () => {
    leitstand.richtung.x = leitstand.richtung.y = 0;
    for (const t of gedrueckt) leitstand.richtung[RICHTUNG[t][0]] += RICHTUNG[t][1];
  };
  window.addEventListener('keydown', e => {
    const ziel = e.target as HTMLElement;
    if (e.ctrlKey || e.metaKey || e.altKey || ziel instanceof HTMLInputElement || ziel instanceof HTMLSelectElement) return;
    // Der Ton klingt auch im Menü und am Wahlabend, also muss er sich dort abschalten lassen.
    if ((e.key === 'l' || e.key === 'L') && !e.repeat) { leitstand.ton.schalte(); return; }
    if (leitstand.menue.offen || leitstand.ende.offen || leitstand.buch.offen) return;
    // Im Studio sind 1 bis 3 die Antworten.
    if (leitstand.duell.offen) return;
    // Das Gefecht hat seine eigenen Tasten.
    if (leitstand.gefecht.offen) return;
    if (RICHTUNG[e.code] && !leitstand.fensterOffen) { gedrueckt.add(e.code); lenke(); e.preventDefault(); return; }
    if (e.repeat) return;
    // Im Krieg: O nächster Ort, Enter „Nimm“, N Tisch, G General, 1 bis 3 die Antworten auf dem Blatt.
    if (leitstand.krieg.taste(e)) return;
    // Im Streit davor: 1 bis 3 die Antworten auf dem Blatt.
    if (leitstand.streit.taste(e)) return;
    if (e.code === 'Space') {
      // Wer mit der Tastatur auf einem Knopf steht, löst den Knopf aus. Nach einem Mausklick heißt die Leertaste Pause.
      if (ziel instanceof HTMLButtonElement) { if (ziel.matches(':focus-visible') && ziel !== leitstand.gefangen) return; ziel.blur(); }
      e.preventDefault();
      leitstand.schaltePause();
    } else if (['1', '2', '3'].includes(e.key) && leitstand.staat.tagt) leitstand.staat.folge(Number(e.key) - 1);
    else if (['1', '2', '3'].includes(e.key)) leitstand.setzeTempo(Number(e.key) - 1);
    else if (e.key === 'Escape') {
      if (leitstand.bauTyp) leitstand.waehleBau(null);
      else if (leitstand.zeitleiste.offen) leitstand.zeitleiste.klappZu();
      else if (leitstand.warum.wert) leitstand.warum.zeige(null);
      else if (leitstand.akte.offen) leitstand.akte.verschiebe();
      else if (leitstand.markt.offen) leitstand.schalteHandel(false);
      else if (leitstand.lagekarte.gross) leitstand.schalteKarte(false);
      else if (leitstand.staat.offen) { if (!leitstand.staat.zurueck()) leitstand.schalteStaat(false); }
      else if (leitstand.welt.offen) leitstand.schalteWelt(false);
      else if (leitstand.leiste.offen) leitstand.leiste.oeffne(null);
      else if (leitstand.schautHin) leitstand.waehle(0);
      else if (leitstand.krieg.zu() || leitstand.streit.zu()) { /* Zettel oder Blatt ist zu. */ }
      else if (leitstand.einweihung.liegt) leitstand.einweihung.lege();
      else if (leitstand.stimmung) leitstand.schalteStimmung(false);
      else leitstand.menue.oeffne('pause');
      e.preventDefault();
    } else if (e.key === 'h' || e.key === 'H') leitstand.zurHauptstadt();
    else if (e.key === 'm' || e.key === 'M') leitstand.schalteKarte();
    else if (e.key === 'p' || e.key === 'P') leitstand.schalteStaat();
    else if (e.key === 'k' || e.key === 'K') { if (leitstand.imLand) leitstand.staat.schalteBlatt('kabinett'); else leitstand.schalteReiter('karte'); }
    else if (e.key === 't' || e.key === 'T') leitstand.schalteHandel();
    else if ((e.key === 'v' || e.key === 'V') && leitstand.imLand) leitstand.schalteStimmung();
    else if ((e.key === 'r' || e.key === 'R') && leitstand.imLand) leitstand.naechsteRuine();
    else if (e.key === 'q' || e.key === 'Q') leitstand.kamera.drehe(-1);
    else if (e.key === 'e' || e.key === 'E') leitstand.kamera.drehe(1);
    else if (e.key === '+') leitstand.kamera.zoome(1.3);
    else if (e.key === '-') leitstand.kamera.zoome(1 / 1.3);
  });
  window.addEventListener('keyup', e => { if (gedrueckt.delete(e.code)) lenke(); });
  window.addEventListener('blur', () => { gedrueckt.clear(); lenke(); });

  // Nach einem Mausklick auf einen Knopf gehört die Leertaste wieder der Pause. Hat der Klick ihn neu gezeichnet, trägt jetzt sein Nachfolger den Fokus.
  leitstand.wurzel.addEventListener('click', e => {
    const knopf = e.detail > 0 && !leitstand.menue.offen && (e.target as HTMLElement).closest('button'), jetzt = document.activeElement;
    if (!knopf) return;
    knopf.blur();
    if (!knopf.isConnected && knopf.dataset.merk && jetzt instanceof HTMLButtonElement && jetzt.dataset.merk === knopf.dataset.merk) jetzt.blur();
  });
}
