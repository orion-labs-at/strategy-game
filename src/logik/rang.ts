import { REKORDE, type Rekord } from '../werte/bots';
import { SPIELER } from '../werte/staaten';
import { ZIELE, ZIELLISTE, ZIELREGEL, RANGLISTE, zielwerte, type Zielart } from '../werte/ziele';
import { GRUNDPREIS } from '../werte/handel';
import { WARENLISTE } from '../werte/waren';
import { notiere } from './chronik';
import { klemme } from './felder';
import { weltstaaten } from './handel';
import { steuersumme } from './haushalt';
import { anzahl, gebaeudeVon, monat, wohnraum } from './kennzahlen';
import { melde } from './meldungen';
import { regionenVon } from './regionen';
import { stoss } from './stimmung';
import { strom } from './strom';
import type { Ergebnis, Partie, Staat } from './typen';

/* ---------- Rangliste ---------- */

export const punkte = (p: Partie, s: Staat): number =>
  Math.max(0, s.kraft + s.ansehen * RANGLISTE.ansehen + s.einwohner * RANGLISTE.jeEinwohner + regionenVon(p, s.nr).reduce((n, i) => n + (p.regionen[i].stufe - 1) * RANGLISTE.jeStufe, 0));
export const rangliste = (p: Partie): Staat[] => [...weltstaaten(p)].sort((a, b) => punkte(p, b) - punkte(p, a) || a.nr - b.nr);

/** Wirtschaftskraft: alles, was ein Staat im letzten Monat selbst erzeugt und eingenommen hat */
export function kraftMonat(s: Staat): void {
  const b = s.vormonat, neu = WARENLISTE.reduce((n, w) => n + Math.max(0, b.zu[w] - b.einfuhr[w]) * GRUNDPREIS[w], 0) + steuersumme(b) + b.regionen + b.verkauf;
  s.kraft = s.verlauf.length ? s.kraft * 0.85 + neu * 0.15 : neu;
  s.verlauf.push(Math.round(s.kraft * 10) / 10);
  if (s.verlauf.length > 120) s.verlauf.shift();
  s.ansehen *= 0.997;
}

/** Meldet, wenn jemand den Spieler überholt oder er jemanden überholt hat. */
export function rangMonat(p: Partie): void {
  if (monat(p) % RANGLISTE.wechselMelden) return;
  rangliste(p).forEach((s, i, alle) => {
    const neu = i + 1, alt = s.rang;
    s.rang = neu;
    if (!alt || alt === neu) return;
    melde(p, s.nr, neu < alt ? `Platz ${neu} in der Welt. Du hast ${alle[neu].profil.name} überholt.` : `${alle[neu - 2].profil.name} hat dich überholt. Du liegst jetzt auf Platz ${neu}.`, neu < alt ? 'gut' : 'warnung');
  });
}

/** Der Erste auf der Welt bekommt Ansehen, alle anderen lesen davon. */
export function rekord(p: Partie, s: Staat, was: Rekord): void {
  if (p.rekorde[was] !== undefined || s.nr >= weltstaaten(p).length) return;
  p.rekorde[was] = s.nr;
  s.ansehen += REKORDE[was].ansehen;
  for (const x of weltstaaten(p)) melde(p, x.nr, x === s ? `Weltneuheit: Dein Land ${REKORDE[was].text}. Ansehen +${REKORDE[was].ansehen}.` : `${s.profil.name} ${REKORDE[was].text}.`, x === s ? 'gut' : 'info');
}

/* ---------- Staatsziele ---------- */

/** Stand, an dem ein Ziel gemessen wird */
function messe(p: Partie, s: Staat, was: Zielart): number {
  const eigene = regionenVon(p, s.nr).map(i => p.regionen[i]);
  switch (was) {
    case 'schienen': return eigene.filter(r => r.verkehr === 2).length;
    case 'strassen': return eigene.filter(r => r.verkehr > 0).length;
    case 'schulen': return eigene.filter(r => r.schule).length;
    case 'aufstieg': return s.zaehler.stufen;
    case 'export': return s.zaehler.ausfuhr;
    case 'gueter': return s.zaehler.gueter;
    case 'volk': return s.einwohner;
    case 'licht': case 'landstrom': return strom(p, s.nr).erzeugt;
    case 'raeumen': return s.zaehler.geraeumt;
    case 'landgueter': return s.zaehler.gueter;
    case 'wohnungen': return wohnraum(p, s.nr);
    case 'guteHaeuser': return gebaeudeVon(p, s.nr).filter(g => g.typ === 'wohnhaus' && !g.bau && (g.stufe ?? 1) > 1).length;
    case 'brotvorrat': return s.vorrat.nahrung;
  }
}
export const zielFortschritt = (p: Partie, s: Staat): number => s.ziel ? klemme(messe(p, s, s.ziel.was) - s.ziel.stand, 0, ZIELE[s.ziel.was].menge) : 0;

/** Ziele, die überhaupt erreichbar sind. Drei davon stehen zur Wahl und wechseln mit jedem Durchgang. */
export function zielauswahl(p: Partie, s: Staat): Zielart[] {
  const eigene = regionenVon(p, s.nr).map(i => p.regionen[i]);
  const geht = ZIELLISTE.filter(z => ZIELE[z].umfang === p.umfang && (p.umfang === 'europa' || z !== s.zielZuletzt)).filter(z => z === 'raeumen' ? anzahl(p, s.nr, 'ruine') >= ZIELE.raeumen.menge : z === 'schienen' ? eigene.filter(r => r.verkehr < 2).length >= 2 : z === 'strassen' ? eigene.filter(r => !r.verkehr).length >= 3
    : z === 'schulen' ? eigene.filter(r => !r.schule).length >= 2 : z === 'aufstieg' ? eigene.reduce((n, r) => n + 5 - r.stufe, -4) >= 3 : true);
  return geht.map((_, i) => geht[(i + s.zielAb + s.nr * 3) % geht.length]).slice(0, ZIELREGEL.auswahl);
}

export function waehleZiel(p: Partie, s: Staat, was: Zielart): Ergebnis {
  if (!ZIELE[was]) return { ok: false, grund: 'Dieses Ziel gibt es nicht.' };
  if (s.ziel) return { ok: false, grund: 'Dein Land arbeitet schon an einem Ziel.' };
  if (monat(p) < s.zielAb) return { ok: false, grund: 'Gönn dem Land eine Atempause, bevor du das nächste Ziel ausrufst.' };
  if (!zielauswahl(p, s).includes(was)) return { ok: false, grund: 'Dieses Ziel steht gerade nicht zur Wahl.' };
  s.ziel = { was, seit: monat(p), bis: monat(p) + ZIELE[was].monate, stand: messe(p, s, was) };
  return { ok: true };
}

export function zielMonat(p: Partie, s: Staat): void {
  const m = monat(p);
  if (!s.ziel) { if (m === s.zielAb) melde(p, s.nr, p.umfang === 'land' ? 'Das Land fragt, wohin es gehen soll. Ruf ein Ziel aus.' : 'Dein Land sucht ein neues Ziel. Wähle eines unter „Welt“.', 'info'); return; }
  const w = zielwerte(s.ziel.was), fertig = zielFortschritt(p, s) >= w.menge;
  if (!fertig && m < s.ziel.bis) return;
  if (p.umfang === 'europa') s.ansehen += fertig ? w.ansehen : ZIELREGEL.verfehlt.ansehen;
  stoss(s, fertig ? 'Staatsziel erreicht' : 'Staatsziel verfehlt', fertig ? w.stimmung ?? ZIELREGEL.stimmung : ZIELREGEL.verfehlt.stimmung);
  if (s.nr === SPIELER) notiere(p, s, fertig ? `Staatsziel erreicht: ${w.titel}` : `Staatsziel verfehlt: ${w.titel}`, 'wende');
  melde(p, s.nr, fertig ? `Staatsziel erreicht: ${w.titel}.${p.umfang === 'europa' ? ` Ansehen +${w.ansehen}.` : ''}` : `Staatsziel verfehlt: ${w.titel}.`, fertig ? 'gut' : 'warnung');
  s.zielZuletzt = s.ziel.was;
  s.ziel = null;
  s.zielAb = m + ZIELREGEL.pause;
}
