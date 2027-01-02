/* Befehle an die Truppe. Spieler, Helfer und beide Generäle gehen durch dieselbe Tür, mit denselben Kosten und Gründen. */
import { ERSATZ, MORAL, SICHT, WAFFEN, WILLE } from '../../werte/feldzug';
import { inOrt, lebt, marschweg, monate, ort, umkaempft, zwischen } from './stand';
import type { Ergebnis, Feldzug, Seite, Truppenbefehl } from './typen';

const JA: Ergebnis = { ok: true }, nein = (grund: string): Ergebnis => ({ ok: false, grund });
export function befiehl(f: Feldzug, s: Seite, b: Truppenbefehl): Ergebnis {
  if (f.frieden) return nein('Der Krieg ist vorbei.');
  const m = f.mittel[s], ziel = 'ziel' in b ? b.ziel : 'ort' in b ? b.ort : null;
  if (ziel !== null && f.halter[ziel] === undefined) return nein('Diesen Ort gibt es nicht.');
  if ('verbaende' in b) {
    const l = b.verbaende.map(i => f.verbaende[i]).filter(v => v && lebt(v) && v.seite === s);
    if (!l.length) return nein('Hier ist niemand, der folgen kann.');
    /* Wer unterwegs ist, geht noch bis zum nächsten Ort. */
    if (b.art === 'halt') { for (const v of l) { v.greift = -1; v.weg = v.unterwegs ? v.weg.slice(0, 1) : []; } return JA; }
    if (b.art === 'angriff') {
      if (f.halter[b.ziel] === s) return nein('Der Ort gehört dir schon.');
      if (f.wille[s] <= WILLE.ende) return nein('Deine Truppen greifen nicht mehr an. Sie wollen nach Hause.');
      const da = l.filter(v => !v.weg.length && zwischen(f, v.ort, b.ziel) >= 0);
      if (!da.length) return nein('Dafür muss jemand direkt daneben stehen.');
      const fit = da.filter(v => v.moral >= MORAL.weicht);
      if (!fit.length) return nein('Die Leute können nicht mehr. Gib ihnen ein paar Wochen.');
      for (const v of fit) v.greift = b.ziel;
      if (!umkaempft(f, b.ziel)) f.kaempfe.push({ ort: b.ziel, von: s, seit: f.takt, fortschritt: 0, hoch: 0, hochAb: f.takt, dort: inOrt(f, b.ziel).length });
      return JA;
    }
    if (f.halter[b.ziel] !== s) return nein('Dorthin kommt ihr nur mit einem Angriff.');
    let ging = false;
    for (const v of l) {
      const ab = v.unterwegs ? v.weg[0] : v.ort, w = marschweg(f, s, ab, b.ziel); if (!w) continue;
      v.weg = v.unterwegs ? [ab, ...w.weg] : w.weg; if (v.weg.length) v.greift = -1; ging = true;
    }
    return ging ? JA : nein('Der Weg dorthin ist zu.');
  }
  if (b.art === 'aufklaeren') {
    if (f.halter[b.ort] === s) return nein('Das ist dein eigener Ort.');
    if (m.geld < SICHT.geld) return nein('Dafür fehlt der Kriegskasse Geld.');
    m.geld -= SICHT.geld; f.buch.ausgaben[s] += SICHT.geld; f.bekannt[s][b.ort] = f.takt + monate(SICHT.dauer);
    return JA;
  }
  if (!Object.hasOwn(WAFFEN, b.was)) return nein('Diese Waffe gibt es nicht.');
  const w = WAFFEN[b.was], o = ort(f, b.ort);
  if (f.halter[b.ort] !== s || !o.lager || o.heimat !== s) return nein('Ausgebildet wird nur in deinen großen Lagern.');
  if (f.ausbildung.filter(x => x.seite === s).length >= ERSATZ.kasernen) return nein('Beide Kasernen sind belegt.');
  if (m.geld < w.geld || m.material < w.material || m.rekruten < ERSATZ.rekruten) return nein('Es fehlen Geld, Material oder Rekruten.');
  m.geld -= w.geld; m.material -= w.material; m.rekruten -= ERSATZ.rekruten; f.buch.ausgaben[s] += w.geld;
  f.ausbildung.push({ seite: s, art: b.was, ort: b.ort, fertig: f.takt + monate(w.monate * (b.schnell ? ERSATZ.schnell.zeit : 1)), schnell: !!b.schnell });
  return JA;
}
