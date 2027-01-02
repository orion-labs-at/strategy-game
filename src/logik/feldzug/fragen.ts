/* Entscheidungen im Feldzug. Sie kommen nur aus der Lage, und jede Antwort ändert eine Regelgröße. Für beide Seiten gleich: Der Verwalter antwortet nach dem Rat. */
import { FRAGEN, NACHSCHUB, RUESTUNG, WILLE } from '../../werte/feldzug';
import { klemme } from '../felder';
import { angebot, unterschreibe } from './frieden';
import { beginneGefecht, schlachtMoeglich, schlachtort } from './gefecht';
import { planVon, plaeneVon } from './general';
import { nimm, weiche } from './kampf';
import { aussicht } from './kraft';
import { verbunden } from './nachschub';
import { andere, armee, bewegeWille, inOrt, lebt, monate, ort, schaetzung } from './stand';
import type { Feldzug, Frageart, Offen, Seite, Verband } from './typen';

const angreifer = (f: Feldzug, o: number): Verband[] => f.verbaende.filter(v => lebt(v) && v.greift === o);
const muede = (f: Feldzug, s: Seite, o: number): boolean => f.wille[andere(s)] < FRAGEN.stadt.muede || !verbunden(f, andere(s))[o];
/** Was diese Seite jetzt entscheiden muss. Höchstens `FRAGEN.hoechstens` je Krieg und nie zwei kurz nacheinander, Friedensangebote zählen extra. */
export function naechsteFrage(f: Feldzug, s: Seite): Offen | null {
  if (f.frieden) return null;
  const meine = f.fragen.filter(x => x.seite === s), wieoft = (id: Frageart): number => meine.filter(x => x.id === id).length, frage = (id: Frageart, mehr?: Partial<Offen>): Offen => ({ id, ab: f.takt, ...mehr }), letzte = meine.at(-1);
  if (!f.takt && !wieoft('kriegsrat')) return frage('kriegsrat');
  const gefragt = (o: number): boolean => meine.some(x => x.id === 'stadt' && x.ort === o), selbst = s ? -1 : schlachtort(f), voll = meine.length - wieoft('frieden') >= FRAGEN.hoechstens;
  /* Selbst führen geht nur einmal und nur ein paar Tage lang. Darauf wartet der General nicht. */
  if (selbst >= 0 && !voll && !gefragt(selbst)) return frage('stadt', { ort: selbst });
  if (letzte && f.takt - letzte.takt < monate(FRAGEN.abstand)) return null;
  const a = angebot(f, s), angebote = meine.filter(x => x.id === 'frieden'), zuletzt = angebote.at(-1);
  /* Rät auch der General zum Weiterkämpfen, fragt er mit demselben Angebot nicht ein drittes Mal. Der Tisch steht trotzdem offen. */
  if (a && (a.rat || angebote.filter(x => x.war === a.was).length < FRAGEN.umsonst) && (!zuletzt || f.takt - zuletzt.takt >= monate(FRAGEN.frieden) || zuletzt.war !== a.was)) return frage('frieden', { war: a.was });
  if (voll) return null;
  const st = FRAGEN.stadt, k = f.kaempfe.find(x => x.von === s && (ort(f, x.ort).boden === 'stadt' || ort(f, x.ort).haupt) && x.fortschritt >= st.von && x.fortschritt < st.bis && inOrt(f, x.ort).length > 0);
  /* Dieselbe Stadt, dieselbe Frage: Beim zweiten Mal führt er den Angriff, ohne zu fragen. */
  if (k && wieoft('stadt') < st.mal && !gefragt(k.ort)) return frage('stadt', { ort: k.ort });
  if (!wieoft('reserven') && !f.buch.rueckwille[s].ruestung && f.takt > monate(FRAGEN.reserven.ab) && armee(f, s) < FRAGEN.reserven.unter * schaetzung(f, s)) return frage('reserven');
  const n = FRAGEN.nachstoss, m = f.meldungen.filter(x => x.was === 'genommen' && x.wer === s && ort(f, x.ort).heimat !== s).at(-1);
  return m && f.takt - m.takt < monate(n.bis) && ort(f, m.ort).wert >= n.wert && wieoft('nachstoss') < n.mal ? frage('nachstoss', { ort: m.ort }) : null;
}
/** Welche Antworten es gerade gibt und welche der General nähme. Leer heißt: Die Frage hat sich erledigt. */
export function antworten(f: Feldzug, s: Seite, q: Offen): { wahl: string[]; rat: number } {
  switch (q.id) {
    case 'kriegsrat': { const wahl = plaeneVon(f, s).map(p => p.id); return { wahl, rat: wahl.indexOf(planVon(f, s).id) }; }
    /* Ist der Kriegswille ganz weg, gibt es kein Nein mehr. */
    case 'frieden': { const a = angebot(f, s); return a?.was === q.war ? { wahl: ['unterschreiben', ...f.wille[s] > 0 ? ['weiter'] : []], rat: a!.rat ? 0 : 1 } : { wahl: [], rat: 0 }; }
    case 'reserven': return { wahl: ['alles', 'lassen'], rat: 0 };
    case 'nachstoss': { const da = inOrt(f, q.ort!, s); return { wahl: ['nach', 'sichern'], rat: da.reduce((n, v) => n + v.mangel, 0) < FRAGEN.nachstoss.matt * da.length || !da.length ? 0 : 1 }; }
    case 'stadt': {
      if (f.halter[q.ort!] === s || !f.kaempfe.some(k => k.ort === q.ort)) return { wahl: [], rat: 0 };
      const st = FRAGEN.stadt, r = aussicht(f, s, q.ort!, angreifer(f, q.ort!)), abzug = r > st.abzug && muede(f, s, q.ort!), schont = s === 0 && f.richtlinien.includes('zivilisten');
      /* Selbst führen kann nur der Spieler, und der General rät nie dazu. */
      return { wahl: ['sturm', 'langsam', ...abzug ? ['abzug'] : [], ...s === 0 && schlachtMoeglich(f, q.ort!) ? ['selbst'] : []], rat: abzug ? 2 : r > st.langsam || schont ? 1 : 0 };
    }
  }
}
export function antworte(f: Feldzug, s: Seite, q: Offen, wahl: string, rat?: true, ziele?: readonly string[]): void {
  f.fragen.push({ seite: s, id: q.id, takt: f.takt, wahl, ...q.war !== undefined && { war: q.war }, ...q.ort !== undefined && { ort: q.ort }, ...rat && { rat } });
  if (s === 0) delete f.offen;
  const o = q.ort ?? -1, k = f.kaempfe.find(x => x.ort === o);
  if (q.id === 'kriegsrat') { waehlePlan(f, s, wahl); if (ziele?.length) f.ziele[s] = [...ziele]; return; }
  switch (wahl) {
    case 'sturm': k!.sturm = true; break;
    case 'selbst': beginneGefecht(f, o); break;
    case 'abzug': {
      const vor = angreifer(f, o).filter(v => v.art !== 'artillerie').slice(0, 2);
      for (const v of inOrt(f, o, andere(s))) weiche(f, v);
      nimm(f, o, s); for (const v of vor) { v.ort = o; v.steht = f.takt; }
      break;
    }
    case 'alles': ruesteAuf(f, s); break;
    case 'nach': f.laune[s] = { mut: FRAGEN.nachsetzen.mut, tempo: FRAGEN.nachsetzen.tempo, ruht: false, bis: f.takt + monate(FRAGEN.nachsetzen.monate) }; break;
    case 'sichern': {
      const m = f.mittel[s];
      f.laune[s] = { mut: 0, tempo: 1, ruht: true, bis: f.takt + monate(FRAGEN.sichern) };
      f.halterAb[o] = 0; f.depot[o] = Math.max(f.depot[o], NACHSCHUB.lager);
      /* Halb voll, soweit die Kriegskasse es hergibt */
      const dazu = klemme(f.depot[o] / 2 - f.lager[o], 0, m.material); f.lager[o] += dazu; m.material -= dazu;
      for (const v of inOrt(f, o, s)) v.mangel = Math.max(0, v.mangel - 1);
      break;
    }
    case 'unterschreiben': unterschreibe(f, s, angebot(f, s)!); break;
    /* Wo der General unterschriebe, versteht das Land ein Nein nicht. */
    case 'weiter': if (angebot(f, s)?.rat) bewegeWille(f, s, 'weiter', -WILLE.weiter); break;
  }
}
/** Alles für die Front: mehr Waffen und Leute, und das Land murrt. */
export function ruesteAuf(f: Feldzug, s: Seite): void { const z = f.zufuhr[s]; z.geld += RUESTUNG.geld; z.material += RUESTUNG.material; z.rekruten += RUESTUNG.rekruten; bewegeWille(f, s, 'ruestung', -WILLE.ruestung); }
/** Mit dem Plan kommt der General, der ihn vorträgt. */
export function waehlePlan(f: Feldzug, s: Seite, id: string): void { const p = plaeneVon(f, s).find(x => x.id === id)!, g = f.generaele[s]; g.id = p.general; g.eigen = p.eigen; g.plan = p.id; g.etappe = 0; g.etappeAb = f.takt; }
