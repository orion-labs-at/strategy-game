/* Kampf um einen Ort, ohne Würfel: Vormarsch, Verluste, Rückzug, Gefangenschaft und wem der Ort danach gehört */
import { EIGEN, ERSATZ, KAMPF, MORAL, NACHSCHUB, STADTSCHLACHT, WILLE, ZEIT } from '../../werte/feldzug';
import { klemme } from '../felder';
import { deckung, stellung, uebermacht, vormarsch } from './kraft';
import { verbunden } from './nachschub';
import { andere, bewegeWille, inOrt, istFront, lebt, melde, monate, netz, ort, streckenwert, zwischen } from './stand';
import type { Feldzug, Kampf, Seite, Verband, Warum } from './typen';

const hebeMoral = (v: Verband, wieviel: number): void => { v.moral = klemme(v.moral + wieviel, 0, 100); };
const raus = (v: Verband, wie: 'zerschlagen' | 'gefangen'): void => { v.aus = wie; v.greift = -1; v.weg = []; };
export function verliere(f: Feldzug, v: Verband, punkte: number): void {
  const w = Math.min(v.staerke, punkte), s = v.seite, { erfahrung: e } = KAMPF;
  v.staerke -= w; hebeMoral(v, -w / 10 * MORAL.jeZehn); v.erfahrung = Math.min(e.hoechstens, v.erfahrung + w / 100 * e.jeStaerke);
  f.buch.verlust[s] += w; bewegeWille(f, s, 'verluste', -w / f.buch.aufgestellt[s] * 100 * WILLE.verlust);
  if (v.staerke < KAMPF.zerschlagen) { f.buch.verlust[s] += v.staerke; raus(v, 'zerschlagen'); melde(f, 'zerschlagen', v.ort, s, v.nr); }
}
export function nimmGefangen(f: Feldzug, v: Verband): void { raus(v, 'gefangen'); f.buch.gefangen[v.seite] += v.staerke; melde(f, 'ergeben', v.ort, v.seite, v.nr); bewegeWille(f, v.seite, 'gefangene', -WILLE.gefangen); }
/** Der Verband verlässt seinen Ort, mit `weit` am liebsten hinter die Linie. Ist kein Weg mehr offen, bleibt nur die Gefangenschaft. */
export function weiche(f: Feldzug, v: Verband, weit = false): void {
  const ziele = netz(f).an[v.ort].filter(x => f.halter[x.ort] === v.seite && !f.kaempfe.some(k => k.ort === x.ort && k.fortschritt > 50)).sort((a, b) => streckenwert(f, a.strecke).tage - streckenwert(f, b.strecke).tage);
  if (!ziele.length) return nimmGefangen(f, v);
  const da = verbunden(f, v.seite), z = ziele.find(x => da[x.ort] && (!weit || !istFront(f, x.ort))) ?? ziele.find(x => da[x.ort]) ?? ziele[0];
  v.greift = -1; v.weg = [z.ort]; v.unterwegs = 0.01;
}
/** Der Ort wechselt die Seite. */
export function nimm(f: Feldzug, o: number, s: Seite): void {
  const alt = f.halter[o], { heimat, haupt, wert } = ort(f, o); if (alt === s) return;
  f.halter[o] = s; f.halterAb[o] = f.takt; f.lager[o] = f.depot[o] ? f.lager[o] * NACHSCHUB.erobert : 0;
  f.kaempfe = f.kaempfe.filter(k => k.ort !== o); f.ausbildung = f.ausbildung.filter(a => a.ort !== o);
  for (const v of f.verbaende) if (lebt(v) && v.greift === o) v.greift = -1;
  if (heimat === alt) bewegeWille(f, alt, haupt ? 'hauptort' : 'orte', -(haupt ? WILLE.haupt : 0) - WILLE.ortVerloren * wert);
  bewegeWille(f, s, 'genommen', WILLE.ortGenommen * wert); melde(f, 'genommen', o, s);
  const da = verbunden(f, alt);
  da.forEach((heil, i) => { const [v] = inOrt(f, i, alt); if (!heil && f.halter[i] === alt && v && !f.meldungen.some(m => m.was === 'kessel' && m.ort === i && f.takt - m.takt < monate(2))) melde(f, 'kessel', i, alt, v.nr); });
}
/** Wer den Ort genommen hat, steht jetzt dort. Einer bleibt zurück, wenn hinter ihm sonst niemand wäre. */
export function rueckeNach(f: Feldzug, o: number, vor: readonly Verband[]): void {
  for (const v of vor) {
    if (istFront(f, v.ort) && inOrt(f, v.ort, v.seite).filter(x => x.art !== 'artillerie').length <= 1 && inOrt(f, o, v.seite).length) continue;
    v.ort = o; v.steht = f.takt;
  }
}

/** Ein Angriff ist gescheitert, und jeder will wissen, woran. */
function scheitere(f: Feldzug, k: Kampf, wehr: readonly Verband[], an: readonly Verband[] = []): void {
  const schnitt = (l: readonly Verband[], g: (v: Verband) => number): number => l.reduce((n, v) => n + g(v), 0) / Math.max(1, l.length);
  const warum: Warum = wehr.length > (k.dort ?? 99) ? 'verstaerkung' : schnitt(an, v => v.mangel) > KAMPF.trocken ? 'nachschub' : schnitt(wehr, v => deckung(f, k.ort, stellung(f, v), false)) >= KAMPF.stellung ? 'stellung' : 'kraft';
  melde(f, 'abgewehrt', k.ort, andere(k.von)); f.meldungen.at(-1)!.warum = warum; bewegeWille(f, k.von, 'gescheitert', -WILLE.gescheitert);
}
export function kaempfe(f: Feldzug): void {
  const dt = 1 / ZEIT.schritte;
  for (const k of [...f.kaempfe]) {
    const s = k.von, g = andere(s), an = f.verbaende.filter(v => lebt(v) && v.greift === k.ort && v.seite === s), wehr = inOrt(f, k.ort, g), vorbei = (): void => { f.kaempfe = f.kaempfe.filter(x => x !== k); };
    if (!an.length || f.wille[s] <= WILLE.ende || f.halter[k.ort] === s) {
      for (const v of an) v.greift = -1;
      vorbei();
      /* Wer spät aufgibt, ist genauso gescheitert, wie wenn ihm die Geduld ausgeht. */
      if (!an.length && f.halter[k.ort] !== s && f.takt - k.seit > monate(KAMPF.geduld / 2)) scheitere(f, k, wehr);
      continue;
    }
    const r = uebermacht(f, k.ort, an), l = f.laune[s], sturm = k.sturm ? KAMPF.sturm : 1, tempo = EIGEN[f.generaele[s].eigen].tempo * sturm * (l.bis > f.takt ? l.tempo : 1), naechster = Math.min(...an.map(v => streckenwert(f, zwischen(f, v.ort, k.ort)).tage)) / ZEIT.tage;
    /* Ein leerer Ort fällt, sobald die Ersten da sind. Bei 100 steht nur, wer das Gefecht gewonnen hat. Ihn hält niemand mehr auf. */
    if (k.fortschritt < 100) k.fortschritt = klemme(k.fortschritt + 100 * dt * klemme(vormarsch(f, k.ort, r, tempo), -1, wehr.length ? KAMPF.hoechstens : 1 / naechster), 0, 100);
    if (k.fortschritt > k.hoch + KAMPF.schritt) { k.hoch = k.fortschritt; k.hochAb = f.takt; }
    if (wehr.length) {
      f.buch.zivil += ort(f, k.ort).wert * KAMPF.zivil * dt * (k.sturm ? KAMPF.zivilSturm : 1);
      const teile = (l: Verband[], prozent: number): void => { const summe = l.reduce((n, v) => n + v.staerke, 0); for (const v of l) verliere(f, v, summe * prozent / 100 * dt * v.staerke / summe); }, je = (x: number): number => klemme(x, 1 / KAMPF.spanne, KAMPF.spanne);
      teile(an, KAMPF.verlust * je(1 / r) * EIGEN[f.generaele[s].eigen].verlust * KAMPF.angreifer * sturm); teile(wehr, KAMPF.verlust * je(r) * EIGEN[f.generaele[g].eigen].verlust);
    }
    if (k.fortschritt >= 100) {
      for (const v of wehr) if (lebt(v)) { hebeMoral(v, -MORAL.niederlage); verliere(f, v, KAMPF.rueckzug * v.staerke / 100); if (lebt(v)) weiche(f, v); }
      const vor = an.filter(v => lebt(v) && v.moral >= MORAL.weicht && v.art !== 'artillerie').slice(0, KAMPF.wehrt);
      for (const v of an) if (lebt(v)) hebeMoral(v, MORAL.sieg);
      nimm(f, k.ort, s); rueckeNach(f, k.ort, vor);
    } else if (!an.some(lebt) || f.takt - k.hochAb > monate(KAMPF.geduld)) {
      for (const v of an) { v.greift = -1; hebeMoral(v, -MORAL.abbruch); }
      for (const v of wehr) hebeMoral(v, MORAL.gehalten);
      vorbei(); scheitere(f, k, wehr, an);
    }
  }
}

/** Was eine selbst geführte Stadtschlacht zurückbringt: Verlust je Seite von 0 bis 1 für alle, die dabei waren. Nach einem Sieg fällt der Ort, sobald die Uhr weiterläuft, eine Niederlage bricht den Angriff ab. */
export function nachStadtschlacht(f: Feldzug, o: number, sieger: Seite, verlust: readonly [number, number], dabei: readonly Verband[]): void {
  const k = f.kaempfe.find(x => x.ort === o); if (!k) return;
  const an = f.verbaende.filter(v => lebt(v) && v.greift === o), wehr = inOrt(f, o, andere(k.von));
  for (const v of dabei) verliere(f, v, v.staerke * verlust[v.seite] * STADTSCHLACHT.anteil);
  if (sieger === k.von) { k.fortschritt = 100; melde(f, 'gefechtGewonnen', o, sieger); return; }
  for (const v of an) if (lebt(v)) { v.greift = -1; hebeMoral(v, -MORAL.niederlage); }
  for (const v of wehr) if (lebt(v)) hebeMoral(v, MORAL.abbruch);
  f.kaempfe = f.kaempfe.filter(x => x !== k); melde(f, 'abgewehrt', o, andere(k.von)); f.meldungen.at(-1)!.warum = 'gefecht'; bewegeWille(f, k.von, 'gescheitert', -WILLE.gescheitert);
}
/** Ersatz für die Truppe, solange Rekruten und Material reichen */
export function ergaenze(f: Feldzug, v: Verband, dt: number): void {
  const m = f.mittel[v.seite], x = Math.min(ERSATZ.jeMonat * dt, 100 - v.staerke, m.rekruten / ERSATZ.rekruten * 100, m.material / ERSATZ.material * 100);
  if (x <= 0) return;
  v.staerke += x; v.erfahrung *= 1 - x / 200; f.buch.aufgestellt[v.seite] += x;
  m.rekruten = Math.max(0, m.rekruten - x / 100 * ERSATZ.rekruten); m.material = Math.max(0, m.material - x / 100 * ERSATZ.material);
}
