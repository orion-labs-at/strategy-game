/* Ist ein geladener Feldzug gesund? Geprüft wird alles, womit die Regeln rechnen: Längen, Grenzen, Nummern und was zusammenpassen muss. */
import { EIGEN, FRIEDEN, GEDAECHTNIS, KAMPF, KRIEGSZIELE, RICHTLINIEN_HOECHSTENS, RICHTLINIENLISTE, WAFFENLISTE } from '../../werte/feldzug';
import { GENERALSNAMEN } from '../../werte/feldzugtexte';
import { ABGABEN } from '../../werte/kabinett';
import { KARTEN, lebt, zwischen } from './stand';
import type { Feldzug, Frageart, Was } from './typen';

const WAS: readonly Was[] = ['genommen', 'abgewehrt', 'kessel', 'ergeben', 'zerschlagen', 'geraeumt', 'auftragFertig', 'auftragVerbaut', 'auftragSicher', 'vorDerStadt', 'gefechtGewonnen'], ARTEN: readonly Frageart[] = ['kriegsrat', 'stadt', 'nachstoss', 'reserven', 'frieden'];
/** Mit Luft für Rundungsreste wie 1,0000000000000002 */
const zahl = (x: unknown, von = 0, bis = Infinity): boolean => typeof x === 'number' && Number.isFinite(x) && x >= von - 1e-6 && x <= bis + 1e-6;
const ganz = (x: unknown, von = 0, bis = Infinity): boolean => zahl(x, von, bis) && Number.isInteger(x);
const kennt = (l: readonly unknown[], x: unknown): boolean => l.includes(x);
const liste = <T>(l: readonly T[], ok: (x: T, i: number) => boolean, lang?: number): boolean => Array.isArray(l) && (lang === undefined || l.length === lang) && l.every(ok);
const einmalig = (l: readonly unknown[]): boolean => new Set(l).size === l.length;
const oder = <T>(x: T | undefined, ok: (x: T) => boolean): boolean => x === undefined || ok(x);

export function feldzugHeil(f: Feldzug): boolean {
  const karte = KARTEN[f.karte]; if (!karte) return false;
  const orte = karte.orte.length, seite = (x: unknown): boolean => x === 0 || x === 1, ort = (x: unknown): boolean => ganz(x, 0, orte - 1), da = (x: unknown): boolean => zahl(x, 0, f.takt), n = (x: unknown): boolean => zahl(x);
  const mittel = (m: Feldzug['mittel'][0]): boolean => n(m.geld) && n(m.material) && n(m.rekruten), paar = (l: readonly number[], bis = Infinity): boolean => liste(l, x => zahl(x, 0, bis), 2);
  const ziele = (l: readonly string[], s: number): boolean => einmalig(l) && l.length <= FRIEDEN.hoechstens && l.every(id => KRIEGSZIELE.some(z => z.id === id && z.seite === s));
  const { buch: b, frieden: w } = f;
  return ganz(f.startwert, -Infinity) && ganz(f.takt) && oder(f.beginn, x => ganz(x, 0, 11))
    && liste(f.halter, seite, orte) && liste(f.halterAb, da, orte) && liste(f.lager, n, orte) && liste(f.depot, n, orte) && liste(f.last, n, karte.strecken.length)
    && liste(f.kaempfe, k => ort(k.ort) && seite(k.von) && f.halter[k.ort] !== k.von && da(k.seit) && da(k.hochAb) && zahl(k.fortschritt, 0, 100) && zahl(k.hoch, 0, 100) && oder(k.dort, x => ganz(x))) && einmalig(f.kaempfe.map(k => k.ort))
    && liste(f.verbaende, (v, i) => v.nr === i && seite(v.seite) && kennt(WAFFENLISTE, v.art) && typeof v.name === 'string' && oder(v.aus, x => kennt(['zerschlagen', 'gefangen'], x)) && ort(v.ort)
      && liste(v.weg, (x, j) => ort(x) && zwischen(f, j ? v.weg[j - 1] : v.ort, x) >= 0) && zahl(v.unterwegs, 0, 1) && zahl(v.staerke, 0, 100) && zahl(v.moral, 0, 100) && zahl(v.erfahrung, 0, KAMPF.erfahrung.hoechstens) && zahl(v.mangel, 0, 4) && zahl(v.versorgt, 0, 1) && zahl(v.steht, -Infinity, f.takt)
      && (v.greift === -1 || ort(v.greift) && f.halter[v.greift] !== v.seite && zwischen(f, v.ort, v.greift) >= 0) && (!lebt(v) || f.halter[v.ort] === v.seite || v.weg.length > 0 || !!w))
    && liste(f.mittel, mittel, 2) && liste(f.zufuhr, mittel, 2) && liste(f.ausbildung, a => seite(a.seite) && kennt(WAFFENLISTE, a.art) && n(a.fertig) && ort(a.ort) && typeof a.schnell === 'boolean') && oder(f.wunsch, x => kennt(WAFFENLISTE, x))
    && paar(f.wille, 100) && oder(f.vormonat, x => paar(x, 100)) && liste(f.ziele, (l, s) => l.length > 0 && ziele(l, s), 2) && oder(f.gestrichen, x => x)
    && liste(f.generaele, (g, s) => { const p = karte.plaene.find(x => x.id === g.plan && x.seite === s); return !!p && Object.hasOwn(GENERALSNAMEN, g.id) && Object.hasOwn(EIGEN, g.eigen) && n(g.koennen) && ganz(g.etappe, 0, p.stoesse.length - 1) && da(g.etappeAb); }, 2)
    && ganz(f.auftrag, -1, orte - 1) && oder(f.halten, x => x && f.auftrag >= 0) && oder(f.trupp, l => liste(l, i => !!f.verbaende[i])) && liste(f.stufen, x => kennt(ABGABEN, x), 3) && liste(f.selbstAb, x => ganz(x, -Infinity, f.takt), 3) && (f.vorschlag === null || ort(f.vorschlag.ort) && da(f.vorschlag.ab) && n(f.vorschlag.bis)) && Object.entries(f.wartet).every(([o, bis]) => ort(+o) && n(bis))
    && liste(f.richtlinien, r => kennt(RICHTLINIENLISTE, r)) && einmalig(f.richtlinien) && f.richtlinien.length <= RICHTLINIEN_HOECHSTENS && liste(f.bekannt, l => liste(l, n, orte), 2)
    && [b.verlust, b.gefangen, b.aufgestellt, b.ausgaben].every(l => paar(l)) && b.aufgestellt.every(x => x > 0) && n(b.zivil) && liste(b.rueckwille, x => !!x && Object.values(x).every(y => zahl(y, -Infinity)), 2) && liste(b.verlauf, l => liste(l, seite, orte)) && b.verlauf.length > 0
    && liste(f.meldungen, m => kennt(WAS, m.was) && da(m.takt) && ort(m.ort) && seite(m.wer) && oder(m.nr, x => !!f.verbaende[x]) && oder(m.warum, x => kennt(['verstaerkung', 'nachschub', 'stellung', 'kraft', 'gefecht'], x))) && f.meldungen.length <= GEDAECHTNIS
    && liste(f.fragen, q => kennt(ARTEN, q.id) && seite(q.seite) && da(q.takt) && typeof q.wahl === 'string' && oder(q.ort, ort)) && oder(f.offen, q => kennt(ARTEN, q.id) && da(q.ab) && oder(q.ort, ort) && (q.id !== 'stadt' && q.id !== 'nachstoss' || q.ort !== undefined))
    && liste(f.laune, l => zahl(l.mut, -Infinity) && n(l.tempo) && typeof l.ruht === 'boolean' && n(l.bis), 2)
    && oder(f.gefecht, g => ort(g.ort) && !!karte.orte[g.ort].schlacht && da(g.ab) && paar(g.verlust, 1) && (seite(g.sieger) || g.sieger === undefined && !w && f.kaempfe.some(k => k.ort === g.ort && k.von === 0)))
    && oder(w, x => kennt([-1, 0, 1], x.sieger) && kennt(['sieg', 'teilerfolg', 'waffenstillstand'], x.art) && (x.sieger < 0 ? !x.ziele.length : x.ziele.length > 0 && ziele(x.ziele, x.sieger)));
}
