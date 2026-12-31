/* Der Stab: Hier gibt der Spieler seinem General etwas vor, und hier führen beide Generäle Schritt für Schritt. */
import { FRAGEN, FUEHRUNG, KRIEGSZIELE, FRIEDEN, RICHTLINIE, RICHTLINIEN_HOECHSTENS, RICHTLINIENLISTE, STADTSCHLACHT, ZEIT } from '../../werte/feldzug';
import { ABGABEN } from '../../werte/kabinett';
import { klemme } from '../felder';
import { befiehl } from './befehle';
import { antworte, antworten, naechsteFrage } from './fragen';
import { angebot, unterschreibe } from './frieden';
import { denke, fuehrungVon, plaeneVon, type Fuehrung } from './general';
import { nachStadtschlacht } from './kampf';
import { schritt } from './schritt';
import { inOrt, melde, monate, nebenan, ort } from './stand';
import type { Abschnitt, Ergebnis, Feldzug, Feldzugbefehl } from './typen';

const JA: Ergebnis = { ok: true }, nein = (grund: string): Ergebnis => ({ ok: false, grund }), wochen = (n: number): number => n * ZEIT.woche;
export const abschnittVon = (f: Feldzug, o: number): Abschnitt => ort(f, o).abschnitt;
/** Kann man um diesen Ort gerade selbst kämpfen? Einmal je Krieg, wenn der Angriff steht. */
export function schlachtMoeglich(f: Feldzug, o: number): boolean {
  const k = f.kaempfe.find(x => x.ort === o);
  return !!k && !k.schlacht && k.von === 0 && !!ort(f, o).schlacht && k.fortschritt >= STADTSCHLACHT.von && k.fortschritt < STADTSCHLACHT.bis && f.verbaende.filter(v => !v.aus && v.greift === o).length > 1 && inOrt(f, o, 1).length > 0;
}

/** Ein Befehl des Spielers. Was die Truppe angeht, läuft durch `befiehl` wie beim Gegner. */
export function weise(f: Feldzug, b: Feldzugbefehl): Ergebnis {
  if (f.frieden) return nein('Der Krieg ist vorbei.');
  switch (b.art) {
    case 'auftrag': {
      if (b.ort === null) { f.auftrag = -1; return JA; }
      if (f.halter[b.ort] === undefined) return nein('Diesen Ort gibt es nicht.');
      if (f.halter[b.ort] === 0) return nein('Der Ort gehört dir schon.');
      if (!nebenan(f, b.ort, 0).length) return nein(`An ${ort(f, b.ort).name} komme ich gerade nicht heran.`);
      f.auftrag = b.ort; f.vorschlag = null; return JA;
    }
    case 'antwort': {
      const q = f.offen, a = q?.id === b.frage ? antworten(f, 0, q) : null, z = b.ziele;
      if (!q || !a?.wahl.length) return nein('Das hat sich schon erledigt.');
      if (!a.wahl.includes(b.wahl)) return nein('Das steht nicht zur Wahl.');
      if (z && (!z.length || z.length > FRIEDEN.hoechstens || new Set(z).size < z.length || z.some(id => !KRIEGSZIELE.some(x => x.id === id && x.seite === 0)))) return nein(`Wähl ein bis ${['', '', 'zwei', 'drei'][FRIEDEN.hoechstens]} Ziele.`);
      antworte(f, 0, q, b.wahl, undefined, z); return JA;
    }
    case 'vorschlag': {
      const v = f.vorschlag; if (!v) return nein('Es liegt kein Vorschlag vor.');
      if (b.wahl === 'ja') v.bis = f.takt; else { f.wartet[v.ort] = f.takt + wochen(FUEHRUNG.warte); f.vorschlag = null; }
      return JA;
    }
    case 'stufe': if (!f.stufen[b.abschnitt] || !ABGABEN.includes(b.stufe)) return nein('Diese Stufe gibt es nicht.'); f.stufen[b.abschnitt] = b.stufe; f.selbstAb[b.abschnitt] = f.takt; if (f.vorschlag && abschnittVon(f, f.vorschlag.ort) === b.abschnitt) f.vorschlag = null; return JA;
    case 'richtlinie': {
      const ohne = f.richtlinien.filter(r => r !== b.was);
      if (!RICHTLINIENLISTE.includes(b.was)) return nein('Diese Vorgabe gibt es nicht.');
      if (b.an && ohne.length >= RICHTLINIEN_HOECHSTENS) return nein('Zwei Vorgaben sind genug. Nimm erst eine zurück.');
      f.richtlinien = b.an ? [...ohne, b.was] : ohne; return JA;
    }
    case 'plan': {
      const g = f.generaele[0];
      if (!plaeneVon(f, 0).some(p => p.id === b.plan)) return nein('Diesen Plan gibt es nicht.');
      if (g.plan === b.plan) return nein('So gehen wir schon vor.');
      g.plan = b.plan; g.etappe = 0; g.etappeAb = f.takt; return JA;
    }
    case 'streichen': {
      const l = f.ziele[0]; if (!l.includes(b.ziel)) return nein('Das verlangst du gar nicht.');
      if (l.length < 2) return nein('Ein Ziel muss bleiben. Sonst wofür das alles.');
      f.ziele[0] = l.filter(id => id !== b.ziel); f.gestrichen = true;
      const a = angebot(f, 0); if (a && f.offen?.id === 'frieden') f.offen.war = a.was;
      return JA;
    }
    case 'unterschreiben': { const a = angebot(f, 0); if (!a) return nein('Dafür reicht es nicht.'); unterschreibe(f, 0, a); return JA; }
    case 'schlacht': {
      if (!schlachtMoeglich(f, b.ort)) return nein('Hier gibt es gerade keine Stadtschlacht.');
      nachStadtschlacht(f, b.ort, b.sieger, [klemme(b.verlust[0], 0, 1), klemme(b.verlust[1], 0, 1)]); return JA;
    }
    case 'marsch': case 'angriff': case 'halt': {
      const wo = [...new Set(b.verbaende.flatMap(i => f.verbaende[i] ? [abschnittVon(f, f.verbaende[i].ort)] : []))];
      if (wo.some(a => f.stufen[a] !== 'ichSelbst')) return nein('Diesen Abschnitt führt der General. Stell ihn erst auf „Ich selbst“.');
      const e = befiehl(f, 0, b); if (e.ok) for (const a of wo) f.selbstAb[a] = f.takt;
      return e;
    }
    default: return befiehl(f, 0, b);
  }
}

/** Wer wenig mitreden will, überlässt dem General alles außer Kriegsrat und Frieden. */
export function ueberlasse(f: Feldzug): void {
  const q = f.offen; if (!q || q.id === 'kriegsrat' || q.id === 'frieden') return;
  const { wahl, rat } = antworten(f, 0, q); if (wahl.length) antworte(f, 0, q, wahl[rat], true); else delete f.offen;
}
/** Was der Spieler seinem General vorgibt */
export function vorgabe(f: Feldzug): Partial<Fuehrung> {
  const e = fuehrungVon(f, 0), l = f.richtlinien.map(r => RICHTLINIE[r]), darf = f.stufen.map(x => x !== 'ichSelbst');
  return { mut: l.reduce((n, r) => n + r.mut, e.mut), abbruch: l.reduce((n, r) => n + r.abbruch, e.abbruch), schnell: e.schnell || f.richtlinien.includes('schnell'), ...f.auftrag >= 0 && { auftrag: f.auftrag }, ...darf.includes(false) && { darf } };
}
/** „Frag mich“: Der General trägt den Angriff vor und wartet auf ein Wort. Nach der Frist tut er es. */
function traegtVor(f: Feldzug, ziel: number): boolean {
  if (f.stufen[abschnittVon(f, ziel)] !== 'fragMich' || ziel === f.auftrag) return false;
  if ((f.wartet[ziel] ?? 0) > f.takt) return true;
  if (f.vorschlag?.ort !== ziel) f.vorschlag = { ort: ziel, ab: f.takt, bis: f.takt + wochen(FUEHRUNG.frist) };
  return f.takt < f.vorschlag.bis;
}
function fuehreDeine(f: Feldzug): void {
  const q = f.offen, a = f.auftrag;
  /* Wer nicht antwortet, überlässt es nach einer Weile dem General. Unterschrieben wird nie von allein. */
  if (q) { const { wahl, rat } = antworten(f, 0, q); if (!wahl.length) delete f.offen; else if (f.takt - q.ab >= monate(FRAGEN.frist)) antworte(f, 0, q, q.id === 'frieden' ? 'weiter' : wahl[rat], true); }
  if (a >= 0 && (f.halter[a] === 0 || !nebenan(f, a, 0).length)) { melde(f, f.halter[a] === 0 ? 'auftragFertig' : 'auftragVerbaut', a, 0); f.auftrag = -1; }
  const v = vorgabe(f); denke(f, 0, { ...v, wartet: ziel => traegtVor(f, ziel) });
  const s = f.vorschlag; if (s && (f.halter[s.ort] === 0 || f.kaempfe.some(k => k.ort === s.ort) || f.takt >= s.bis + wochen(FUEHRUNG.frist))) f.vorschlag = null;
  /* Wer einen Abschnitt selbst führt und ihn vergisst, dem hält der General dort die Linie. */
  const vergessen = f.stufen.map((x, i) => x === 'ichSelbst' && f.takt - f.selbstAb[i] > wochen(FUEHRUNG.sicherung));
  if (vergessen.includes(true)) denke(f, 0, { ...v, auftrag: undefined, darf: vergessen, haelt: true });
}
function fuehreSeine(f: Feldzug): void {
  const q = naechsteFrage(f, 1);
  if (q && q.id !== 'frieden' && q.id !== 'kriegsrat') { const { wahl, rat } = antworten(f, 1, q); if (wahl.length) antworte(f, 1, q, wahl[rat], true); }
  denke(f, 1);
}
/** Ein Schritt mit allem: Beide Generäle führen, die Regeln rechnen, und danach steht vielleicht eine Frage offen. */
export function laufe(f: Feldzug): void {
  if (f.frieden) return;
  if (f.takt % ZEIT.denkt === 0) fuehreDeine(f); else if (f.takt % ZEIT.denkt === ZEIT.denkt / 2) fuehreSeine(f);
  schritt(f);
  if (f.takt % ZEIT.denkt === 0 && !f.offen) { const q = naechsteFrage(f, 0); if (q) f.offen = q; }
}
