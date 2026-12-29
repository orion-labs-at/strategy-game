import { GEBAEUDE } from '../werte/gebaeude';
import { STUFEN, VERKEHR } from '../werte/regionen';
import { ZIELE } from '../werte/ziele';
import { EREIGNISSE } from '../werte/ereignisse';
import { OFFEN, REGIONEN } from '../werte/welt';
import { GESETZLISTE, gesetzwerte, GRUPPENLISTE, PARTEILISTE } from '../werte/politik';
import { WARENLISTE } from '../werte/waren';
import { FELDER } from './felder';
import { profilProblem, VERSION } from './partie';
import type { Buch, Partie, Politik, Staat } from './typen';

export const alsText = (p: Partie): string => JSON.stringify(p);

export type Ladeergebnis = { ok: true; partie: Partie } | { ok: false; grund: string };

/** Liest einen Spielstand und prüft ihn, bevor das Spiel damit weiterrechnet. */
export function ausText(text: string): Ladeergebnis {
  let roh: Partie;
  try {
    roh = JSON.parse(text);
  } catch {
    return { ok: false, grund: 'Der Spielstand ist beschädigt und lässt sich nicht lesen.' };
  }
  if (!roh || typeof roh !== 'object') return { ok: false, grund: 'Das ist kein Spielstand.' };
  if (roh.version !== VERSION) return { ok: false, grund: 'Der Spielstand stammt aus einer anderen Version des Spiels.' };
  return istHeil(roh) ? { ok: true, partie: roh } : { ok: false, grund: 'Der Spielstand ist unvollständig.' };
}

function istHeil(p: Partie): boolean {
  const zahl = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
  const karte = (a: unknown) => Array.isArray(a) && a.length === FELDER && a.every(zahl);
  const feld = (f: unknown) => zahl(f) && Number.isInteger(f) && f >= 0 && f < FELDER;
  const politikHeil = (q: Politik) => GRUPPENLISTE.every(g => zahl(q.stimmung[g]) && Array.isArray(q.gruende[g])) && PARTEILISTE.every(x => zahl(q.sitze[x]))
    && GESETZLISTE.every(g => !!gesetzwerte(g).stufen[q.gesetze[g]]) && [q.zustimmung, q.wahl, q.glaubwuerdig, q.streik].every(zahl) && Array.isArray(q.zeitung) && Array.isArray(q.zusagen) && q.verlauf.every(zahl);
  const buchHeil = (b: Buch) => WARENLISTE.every(w => [b.zu, b.ab, b.einfuhr, b.ausfuhr].every(x => zahl(x[w]))) && [b.steuern, b.verkauf, b.unterhalt, b.regionen, b.handel].every(zahl);
  const staatHeil = (s: Staat, i: number) => (i === 0 ? s.kern === null : !!s.kern && Object.keys(GEBAEUDE).every(t => zahl(s.kern!.haeuser[t as keyof typeof GEBAEUDE])) && s.kern.bau.every(b => b.typ in GEBAEUDE && zahl(b.fertig)))
    && [s.ansehen, s.kraft, s.zielAb, s.ereignisAb, s.brennstoff, s.angebotAb, s.zaehler.ausfuhr, s.zaehler.gueter, s.zaehler.stufen].every(zahl) && s.verlauf.every(zahl)
    && (!s.ziel || (s.ziel.was in ZIELE && zahl(s.ziel.stand))) && (!s.ereignis || s.ereignis.art in EREIGNISSE) && Array.isArray(s.sonder) && Array.isArray(s.taten) && Array.isArray(s.erlebt) && !!s.regeln;
  const pfad = (a: unknown) => Array.isArray(a) && a.every(feld);
  try {
    return [p.startwert, p.zufall, p.takt, p.nummer, p.kartenstand].every(zahl)
      && [p.gelaende, p.rohstoff, p.besitz, p.bebaut, p.weg].every(karte)
      && Array.isArray(p.meldungen)
      && p.staaten.length === OFFEN.length && new Set(p.staaten.map(s => s.profil.land)).size === OFFEN.length
      && p.staaten.every((s, i) => s.nr === i && !profilProblem(s.profil) && staatHeil(s, i))
      && p.regionen.length === REGIONEN.length && p.regionen.every(r => Number.isInteger(r.staat) && r.staat < OFFEN.length && !!STUFEN[r.stufe - 1] && !!VERKEHR[r.verkehr] && Array.isArray(r.kraftwerke) && (!r.bau || zahl(r.bau.fertig)))
      && WARENLISTE.every(w => zahl(p.markt[w].preis) && p.markt[w].preis > 0) && p.beziehungen.length === OFFEN.length ** 2 && p.beziehungen.every(zahl)
      && [...p.vertraege, ...p.angebote].every(v => !!p.staaten[v.von] && !!p.staaten[v.an] && WARENLISTE.includes(v.ware) && [v.menge, v.preis, v.bis].every(zahl)) && Array.isArray(p.stroeme) && !!p.rekorde && zahl(p.weltlageAb)
      && p.staaten.every(s => zahl(s.geld) && zahl(s.einwohner) && zahl(s.hunger) && WARENLISTE.every(w => zahl(s.vorrat[w])) && (s.kern ? !s.sitz : !!p.gebaeude[s.sitz]) && buchHeil(s.buch) && buchHeil(s.vormonat) && politikHeil(s.politik))
      && Object.values(p.gebaeude).every(g => g.typ in GEBAEUDE && feld(g.feld) && p.bebaut[g.feld] === g.nr && !!p.staaten[g.staat] && pfad(g.pfad))
      && Object.values(p.traeger).every(t => t.pfad.length > 0 && pfad(t.pfad) && zahl(t.pos) && Array.isArray(t.last) && !!p.staaten[t.staat]);
  } catch {
    return false;
  }
}
