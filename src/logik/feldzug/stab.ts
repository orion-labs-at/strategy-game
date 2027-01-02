/* Der Stab: Hier gibt der Spieler seinem General etwas vor, und hier führen beide Generäle Schritt für Schritt. */
import { FRAGEN, FUEHRUNG, KRIEGSZIELE, FRIEDEN, RICHTLINIE, RICHTLINIEN_HOECHSTENS, RICHTLINIENLISTE, WAFFENLISTE, ZEIT } from '../../werte/feldzug';
import { ABGABEN } from '../../werte/kabinett';
import { befiehl } from './befehle';
import { antworte, antworten, naechsteFrage } from './fragen';
import { angebot, unterschreibe } from './frieden';
import { beendeGefecht, imGefecht, schlachtMoeglich, schlachtort } from './gefecht';
import { denke, fuehrungVon, plaeneVon, stosstrupp, type Fuehrung } from './general';
import { schritt } from './schritt';
import { istFront, melde, monate, nebenan, ort } from './stand';
import type { Abschnitt, Ergebnis, Feldzug, Feldzugbefehl } from './typen';

const JA: Ergebnis = { ok: true }, nein = (grund: string): Ergebnis => ({ ok: false, grund }), wochen = (n: number): number => n * ZEIT.woche;
export const abschnittVon = (f: Feldzug, o: number): Abschnitt => ort(f, o).abschnitt;

function loescheAuftrag(f: Feldzug): void { f.auftrag = -1; delete f.halten; delete f.trupp; }
/** Die Leute, mit denen er rechnet, bleiben bis zum Ende bei diesem Auftrag. */
function teileEin(f: Feldzug): void { f.trupp = stosstrupp(f, 0, f.auftrag, vorgabe(f)).map(v => v.nr); }
/** Ein Befehl des Spielers. Was die Truppe angeht, läuft durch `befiehl` wie beim Gegner. */
export function weise(f: Feldzug, b: Feldzugbefehl): Ergebnis {
  if (f.frieden) return nein('Der Krieg ist vorbei.');
  /* Wer mitten im Gefecht etwas anderes befiehlt, ist nicht mehr dort. */
  if (imGefecht(f) && b.art !== 'schlacht' && b.art !== 'gefechtsstand') beendeGefecht(f);
  switch (b.art) {
    case 'auftrag': {
      if (b.ort === null) { loescheAuftrag(f); return JA; }
      if (f.halter[b.ort] === undefined) return nein('Diesen Ort gibt es nicht.');
      const eigen = f.halter[b.ort] === 0, name = ort(f, b.ort).name;
      if (!nebenan(f, b.ort, eigen ? 1 : 0).length) return nein(eigen ? `${name} liegt nicht an der Linie.` : `An ${name} komme ich gerade nicht heran.`);
      loescheAuftrag(f); f.auftrag = b.ort; f.vorschlag = null;
      if (eigen) f.halten = true; else teileEin(f);
      return JA;
    }
    case 'abblasen': {
      const l = f.verbaende.filter(v => !v.aus && v.seite === 0 && v.greift === b.ort); if (!l.length) return nein('Dort greift gerade niemand an.');
      for (const v of l) { v.greift = -1; f.selbstAb[abschnittVon(f, v.ort)] = f.takt; }
      if (f.auftrag === b.ort) loescheAuftrag(f);
      f.wartet[b.ort] = f.takt + wochen(FUEHRUNG.warte); return JA;
    }
    case 'antwort': {
      const q = f.offen, a = q && q.id === b.frage ? antworten(f, 0, q) : null, z = b.ziele;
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
    case 'wunsch': if (b.was === null) delete f.wunsch; else if (!WAFFENLISTE.includes(b.was)) return nein('Diese Waffe gibt es nicht.'); else f.wunsch = b.was; return JA;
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
      if (!imGefecht(f) || f.gefecht!.ort !== b.ort) return nein('Hier läuft gerade kein Gefecht.');
      beendeGefecht(f, b.sieger, b.verlust); return JA;
    }
    /* Verloren ist verloren: Der Stand wird nie besser. */
    case 'gefechtsstand': { const g = f.gefecht; if (!g || !imGefecht(f)) return nein('Hier läuft gerade kein Gefecht.'); g.verlust = [Math.max(g.verlust[0], b.verlust[0]), Math.max(g.verlust[1], b.verlust[1])]; return JA; }
    /* Auch ohne Frage vom Ortszettel aus. Im Buch steht es wie eine Antwort. */
    case 'selbst': {
      if (!schlachtMoeglich(f, b.ort)) return nein('Hier gibt es gerade nichts selbst zu führen.');
      const q = f.offen, darum = q?.id === 'stadt' && q.ort === b.ort;
      antworte(f, 0, darum ? q : { id: 'stadt', ab: f.takt, ort: b.ort }, 'selbst'); if (q && !darum) f.offen = q;
      return JA;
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
  return { mut: l.reduce((n, r) => n + r.mut, e.mut), abbruch: l.reduce((n, r) => n + r.abbruch, e.abbruch), schnell: e.schnell || f.richtlinien.includes('schnell'), ...f.auftrag >= 0 && (f.halten ? { halte: f.auftrag } : { auftrag: f.auftrag, trupp: f.trupp }), ...f.wunsch && { wunsch: f.wunsch }, ...darf.includes(false) && { darf } };
}
/** „Frag mich“: Der General trägt den Angriff vor und wartet auf ein Wort. Nach der Frist tut er es. */
function traegtVor(f: Feldzug, ziel: number): boolean {
  if (ziel === f.auftrag) return false;
  if ((f.wartet[ziel] ?? 0) > f.takt) return true;
  if (f.stufen[abschnittVon(f, ziel)] !== 'fragMich') return false;
  if (f.vorschlag?.ort !== ziel) f.vorschlag = { ort: ziel, ab: f.takt, bis: f.takt + wochen(FUEHRUNG.frist) };
  return f.takt < f.vorschlag.bis;
}
function fuehreDeine(f: Feldzug): void {
  const q = f.offen, a = f.auftrag;
  /* Wer nicht antwortet, überlässt es nach einer Weile dem General. Unterschrieben wird nie von allein. */
  if (q) { const { wahl, rat } = antworten(f, 0, q), dann = q.id === 'frieden' ? 'weiter' : wahl[rat]; if (!wahl.length) delete f.offen; else if (f.takt - q.ab >= monate(FRAGEN.frist) && wahl.includes(dann)) antworte(f, 0, q, dann, true); }
  if (a >= 0 && f.halten) { if (f.halter[a] || !istFront(f, a)) { if (!f.halter[a]) melde(f, 'auftragSicher', a, 0); loescheAuftrag(f); } }
  else if (a >= 0 && (f.halter[a] === 0 || !nebenan(f, a, 0).length)) { melde(f, f.halter[a] === 0 ? 'auftragFertig' : 'auftragVerbaut', a, 0); loescheAuftrag(f); }
  if (f.auftrag >= 0 && !f.halten && !f.trupp) teileEin(f);
  const v = vorgabe(f), viele = f.ausbildung.length; denke(f, 0, { ...v, wartet: ziel => traegtVor(f, ziel), sperrt: ziel => (f.wartet[ziel] ?? 0) > f.takt || f.vorschlag?.ort === ziel });
  if (f.wunsch && f.ausbildung.slice(viele).some(x => x.seite === 0 && x.art === f.wunsch)) delete f.wunsch;
  const s = f.vorschlag; if (s && (f.halter[s.ort] === 0 || f.kaempfe.some(k => k.ort === s.ort) || f.takt >= s.bis + wochen(FUEHRUNG.frist))) f.vorschlag = null;
  /* Wer einen Abschnitt selbst führt und ihn vergisst, dem hält der General dort die Linie. */
  const vergessen = f.stufen.map((x, i) => x === 'ichSelbst' && f.takt - f.selbstAb[i] > wochen(FUEHRUNG.sicherung));
  if (vergessen.includes(true)) denke(f, 0, { ...v, auftrag: undefined, trupp: undefined, darf: vergessen, haelt: true });
}
function fuehreSeine(f: Feldzug): void {
  const q = naechsteFrage(f, 1);
  if (q && q.id !== 'frieden' && q.id !== 'kriegsrat') { const { wahl, rat } = antworten(f, 1, q); if (wahl.length) antworte(f, 1, q, wahl[rat], true); }
  denke(f, 1);
}
/** Ein Schritt mit allem: Beide Generäle führen, die Regeln rechnen, und danach steht vielleicht eine Frage offen. */
export function laufe(f: Feldzug): void {
  if (f.frieden) return;
  /* Solange das Gefecht läuft, steht die Karte. Geht es hier weiter, ist jemand mittendrin gegangen. */
  if (imGefecht(f)) beendeGefecht(f);
  if (f.takt % ZEIT.denkt === 0) fuehreDeine(f); else if (f.takt % ZEIT.denkt === ZEIT.denkt / 2) fuehreSeine(f);
  schritt(f);
  const o = schlachtort(f);
  if ((f.takt % ZEIT.denkt === 0 || o >= 0) && !f.offen) { const q = naechsteFrage(f, 0); if (q) f.offen = q; }
  /* Wer nicht gefragt wird, erfährt wenigstens einmal über Funk, dass er hier selbst führen kann. */
  if (o >= 0 && !f.meldungen.some(m => m.was === 'vorDerStadt')) melde(f, 'vorDerStadt', o, 0);
}
