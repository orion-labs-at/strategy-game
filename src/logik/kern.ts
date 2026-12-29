import { GEBAEUDE, gebaeudeWerte, KETTE, type GebaeudeTyp } from '../werte/gebaeude';
import { KERN } from '../werte/regionen';
import { STAERKEREGEL } from '../werte/welt';
import { SEKUNDEN_PRO_MONAT } from '../werte/zeit';
import { setzeStufe } from './bezirke';
import { baukosten, eintraege, monat, tempoVon } from './kennzahlen';
import { bezahle, fehltDafuer } from './regionen';
import type { Ergebnis, Kern, Partie, Staat } from './typen';

export function neuerKern(): Kern {
  const haeuser = Object.fromEntries(Object.keys(GEBAEUDE).map(t => [t, 0])) as Kern['haeuser'];
  haeuser.sitz = 1;
  return { haeuser, bau: [], stufe: 1, guete: 0 };
}

/** Freie Bauplätze für einen Gebäudetyp. Vorposten schaffen neue. */
export function plaetze(s: Staat, typ: GebaeudeTyp): number {
  const k = s.kern!, [grund, je] = KERN.plaetze[typ] ?? [0, 0], was = KERN.jeStaerke[typ], mehr = was ? s.profil.staerken[was] - STAERKEREGEL.mittel : 0;
  return Math.max(0, grund + mehr) + je * k.haeuser.vorposten - k.haeuser[typ] - k.bau.filter(b => b.typ === typ).length;
}

export function kernProblem(s: Staat, typ: GebaeudeTyp): string | null {
  if (!s.kern) return 'Deine Heimatregion baust du selbst auf der Karte.';
  if (!GEBAEUDE[typ] || gebaeudeWerte(typ).fest || gebaeudeWerte(typ).raeumen) return 'Dieses Gebäude lässt sich nicht bauen.';
  if (s.kern.bau.length >= KERN.baustellen) return 'Alle Bautrupps sind beschäftigt.';
  return plaetze(s, typ) > 0 ? null : 'Dafür fehlt ein geeigneter Bauplatz.';
}

export function kernbau(p: Partie, s: Staat, typ: GebaeudeTyp): Ergebnis {
  const problem = kernProblem(s, typ);
  if (problem) return { ok: false, grund: problem };
  const { kosten, geld } = baukosten(p, s, typ), { bauzeit } = gebaeudeWerte(typ), fehlt = fehltDafuer(s, kosten, geld);
  if (fehlt) return { ok: false, grund: fehlt };
  bezahle(s, kosten, geld);
  s.kern!.bau.push({ typ, fertig: monat(p) + Math.ceil(bauzeit / SEKUNDEN_PRO_MONAT) + KERN.anlieferung });
  return { ok: true };
}

/** Ein Monat Arbeit in der Heimatregion eines Bots, mit denselben Rezepten wie auf der Karte */
export function kernMonat(p: Partie, s: Staat): void {
  const k = s.kern!, m = monat(p), tempo = tempoVon(p, s.nr);
  // Rohstoffe zuerst, damit Werke im selben Monat damit arbeiten können
  for (const typ of KETTE) {
    const n = k.haeuser[typ], { dauer, eingang = {}, ausgang } = gebaeudeWerte(typ).betrieb!;
    if (!n) continue;
    let gaenge = n * (KERN.ertrag[typ] ?? 1) * tempo(typ) * SEKUNDEN_PRO_MONAT / dauer;
    for (const [w, je] of eintraege(eingang)) gaenge = Math.min(gaenge, s.vorrat[w] / je);
    for (const [w, je] of eintraege(eingang)) { s.vorrat[w] -= gaenge * je; s.buch.ab[w] += gaenge * je; }
    for (const [w, je] of eintraege(ausgang)) { s.vorrat[w] += gaenge * je; s.buch.zu[w] += gaenge * je; if (w === 'gueter') s.zaehler.gueter += gaenge * je; }
  }
  for (const b of k.bau) if (b.fertig <= m) {
    // Neue Häuser beginnen als Notwohnung und senken den Durchschnitt.
    if (b.typ === 'wohnhaus') setzeStufe(k, (k.stufe * k.haeuser.wohnhaus + 1) / (k.haeuser.wohnhaus + 1));
    k.haeuser[b.typ]++;
    s.bezirke[0].aufbau += b.typ === 'wohnhaus' ? 1.5 : 1;
  }
  k.bau = k.bau.filter(b => b.fertig > m);
}
