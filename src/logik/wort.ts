import { WORT } from '../werte/amtszeit';
import { VERSPRECHEN } from '../werte/politik';
import { fuelle } from '../werte/themen';
import { zaehleErfolg } from './amtszeit';
import { klemme } from './felder';
import { vorwurfsgrund } from './gegner';
import { monat } from './kennzahlen';
import { melde } from './meldungen';
import { istErfuellt } from './politik';
import { drucke } from './presse';
import { stoss } from './stimmung';
import type { Amtszeit, Partie, Staat, Vorwurf } from './typen';

/* Was von einer gewonnenen Wahl nicht vergessen wird: dein Wort und der teuerste offene Vorwurf. */

/** Gefragt am Wahlabend, bevor die Vorwürfe verschwinden. `gruende` ist die Rechnung des Wahltags. */
export function wahlerinnerung(p: Partie, s: Staat, gruende: readonly { text: string; zahl: number }[]): Pick<Amtszeit, 'wort' | 'lehre'> {
  const m = monat(p), { wahlwort } = s.politik, g = s.gegner?.wahl === m ? s.gegner : null, zahl = (v: Vorwurf): number => gruende.find(x => x.text === vorwurfsgrund(g!, v))?.zahl ?? 0;
  const [v] = (g?.vorwuerfe ?? []).filter(x => x.weg === undefined && x.art !== 'kurios').sort((a, b) => zahl(a) - zahl(b));
  delete s.politik.wahlwort;
  return { ...(wahlwort && { wort: { ...wahlwort, bis: m + WORT.nach } }), ...(v && { lehre: { art: v.art, ...(v.was && { was: v.was }) } }) };
}

/** Gilt das Wort der letzten Wahl heute? */
export const wortGilt = (p: Partie, s: Staat, w: NonNullable<Amtszeit['wort']>): boolean => w.hielt && WORT.einmal.includes(w.was) || istErfuellt(p, s, w.was, w.stand);

/** Prüft das Versprechen ein Jahr nach der Wahl noch einmal. Wer es damals brach und es dabei lässt, hat schon bezahlt. */
export function wortMonat(p: Partie, s: Staat): void {
  const a = s.amtszeit, w = a?.wort, { politik: q } = s;
  if (!a || !w || monat(p) < w.bis) return;
  const gilt = wortGilt(p, s, w), { titel } = VERSPRECHEN[w.was], { wert, grund, text } = WORT[gilt ? w.hielt ? 'gilt' : 'spaet' : 'vorbei'];
  delete a.wort;
  if (!gilt && !w.hielt) return void melde(p, s.nr, fuelle(WORT.nie, { titel }), 'info');
  if (gilt) zaehleErfolg(s); else q.glaubwuerdig = klemme(q.glaubwuerdig + WORT.glaube, 0.1, 1);
  stoss(s, grund, wert);
  melde(p, s.nr, fuelle(text, { titel }), gilt ? 'gut' : 'warnung');
  drucke(p, s, gilt ? 'gehalten' : 'gebrochen', -1, { titel }, w.was);
}
