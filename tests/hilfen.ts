import {
  abstand, fuehreAus, gebaeudeVon, handelsrat, hauptstadt, neuePartie, pruefeBau, rat, schritt, standortProblem, FELDER, type Aktion, type Gebaeude, type Partie,
} from '../src/logik';
import { setzeGebaeude } from '../src/logik/bauen';
import { zaehleVolk } from '../src/logik/bezirke';
import { besterPlatz } from '../src/logik/bauplatz';
import { verteileGebiet } from '../src/logik/gebiet';
import { fasseZusammen, neuerBezirk } from '../src/logik/stimmung';
import { gebaeudeWerte, type GebaeudeTyp } from '../src/werte/gebaeude';
import { GRUPPENLISTE, STIMMUNG, type Gruppe } from '../src/werte/politik';
import { WARENLISTE, type Ware } from '../src/werte/waren';

export const sekunden = (p: Partie, s: number): void => { for (let i = 0; i < s * 4; i++) schritt(p); };

/** Ein Schritt für lange Läufe: Gewählt wird wie immer, aber nach einer Niederlage regiert dieselbe Partie mit frischem Vertrauen weiter. */
export function immerWeiter(p: Partie): void {
  schritt(p);
  if (!p.ende) return;
  p.ende = null;
  for (const b of p.staaten[0].bezirke) { for (const g of GRUPPENLISTE) b.stimmung[g] = Math.max(b.stimmung[g], STIMMUNG.start); b.nachhall = []; b.streik = null; }
  p.staaten[0].politik.gefahr = 0;
  fasseZusammen(p.staaten[0]);
}

/** Partie, in der dem Spieler nur die Hauptstadt gehört. Ohne Regionen und Ereignisse zählt nur, was auf der Karte passiert. */
export function insel(startwert: number): Partie {
  const p = neuePartie(startwert), haupt = hauptstadt(p.staaten[0]);
  p.regionen.forEach((r, i) => { if (r.staat === 0 && i !== haupt) r.staat = 1; });
  for (const s of p.staaten) s.ereignisAb = 1e9;
  return p;
}

/** Setzt die Einwohner eines Bezirks. Die Landeszahl folgt daraus. */
export function setzeEinwohner(p: Partie, n: number, bezirk = 0): void {
  p.staaten[0].bezirke[bezirk].einwohner = n;
  zaehleVolk(p.staaten[0]);
}

/** Setzt die Stimmung aller Gruppen in allen Bezirken, oder nur in einem. Die Landeswerte folgen daraus. */
export function setzeStimmung(p: Partie, wert: number | Partial<Record<Gruppe, number>>, bezirk?: number): void {
  p.staaten[0].bezirke.forEach((b, i) => {
    if (bezirk !== undefined && bezirk !== i) return;
    b.nachhall = [];
    for (const g of GRUPPENLISTE) b.stimmung[g] = typeof wert === 'number' ? wert : wert[g] ?? b.stimmung[g];
  });
  fasseZusammen(p.staaten[0]);
}

export const westlich = (p: Partie, f: number): boolean => f % 60 < p.gebaeude[p.staaten[0].sitz].feld % 60;
/** Teilt die Heimatkarte am Regierungssitz in zwei Bezirke. Der Sitz und seine Wohnungen liegen im Osten. */
export function teile(p: Partie, ost: number, west: number): void {
  p.staaten[0].bezirke = [neuerBezirk('Osten', 0), neuerBezirk('Westen', 0)];
  p.bezirk = p.bezirk.map((_, f) => westlich(p, f) ? 1 : 0);
  setzeEinwohner(p, ost, 0);
  setzeEinwohner(p, west, 1);
}

/** Bester Bauplatz: hoher Ertrag, kurzer Weg. */
export function bauplatz(p: Partie, typ: GebaeudeTyp, wertung?: (feld: number) => number): number {
  let best = -1, wert = -Infinity;
  for (let f = 0; f < FELDER; f++) {
    if (p.besitz[f] !== 0 || standortProblem(p, 0, typ, f)) continue;
    const { pfad, ertrag } = pruefeBau(p, 0, typ, f);
    if (!pfad) continue;
    const w = wertung ? wertung(f) : ertrag * 10 - pfad.length;
    if (w > wert) { wert = w; best = f; }
  }
  return best;
}

export function baue(p: Partie, typ: GebaeudeTyp, wertung?: (feld: number) => number): Gebaeude {
  const feld = bauplatz(p, typ, wertung);
  const e = fuehreAus(p, 0, { art: 'bauen', typ, feld });
  if (!e.ok) throw new Error(`${typ}: ${e.grund}`);
  return p.gebaeude[p.bebaut[feld]];
}

/** Baut und wartet, bis das Gebäude steht. */
export function errichte(p: Partie, typ: GebaeudeTyp, wertung?: (feld: number) => number): Gebaeude {
  const g = baue(p, typ, wertung);
  for (let i = 0; g.bau; i++) {
    if (i > 2000) throw new Error(`${typ} wird nicht fertig`);
    schritt(p);
  }
  return g;
}

/** Menge einer Ware im ganzen Staat: Lager, Träger, Betriebe und Baustellen. */
export function gesamt(p: Partie, ware: Ware): number {
  let n = p.staaten[0].vorrat[ware];
  for (const t of Object.values(p.traeger)) if (t.staat === 0) for (const l of t.last) if (l.ware === ware) n += l.menge;
  for (const g of gebaeudeVon(p, 0)) {
    n += (g.eingang[ware] ?? 0) + (g.ausgang[ware] ?? 0);
    for (const l of g.bau?.offen ?? []) if (l.ware === ware) n += l.menge;
  }
  return n;
}

/** Ein Bauplatz für einen Vorposten, von dem aus sich danach wirklich Öl fördern lässt, oder -1. */
export function vorpostenZumOel(p: Partie): number {
  const plaetze: [number, number][] = [];
  for (let f = 0; f < FELDER; f++) {
    if (standortProblem(p, 0, 'vorposten', f)) continue;
    let nah = 99;
    for (let j = 0; j < FELDER; j++) if (p.rohstoff[j] === 2 && p.besitz[j] < 1) nah = Math.min(nah, abstand(f, j));
    if (nah <= 6) plaetze.push([nah, f]);
  }
  for (const [, feld] of plaetze.sort((a, b) => a[0] - b[0])) {
    if (!pruefeBau(p, 0, 'vorposten', feld).pfad) continue;
    const q: Partie = JSON.parse(JSON.stringify(p));
    q.staaten[0].vorrat.holz = q.staaten[0].vorrat.stein = q.staaten[0].geld = 1000;
    setzeGebaeude(q, 0, 'vorposten', feld);
    verteileGebiet(q);
    if (bauplatz(q, 'oelfoerderung') >= 0) return feld;
  }
  return -1;
}

/** Stellt einen weiteren Staat auf die Heimatkarte, für Regeln zwischen Staaten. Gibt seine Nummer zurück. */
export function nachbar(p: Partie): number {
  const nr = p.staaten.length, sitz = p.gebaeude[p.staaten[0].sitz].feld;
  let feld = 0;
  while (p.besitz[feld] !== -1 || p.gelaende[feld] !== 1 || abstand(feld, sitz) < 15 || abstand(feld, sitz) > 17) feld++;
  const s = JSON.parse(JSON.stringify(p.staaten[0]));
  p.staaten.push({ ...s, nr, kern: null, sitz: setzeGebaeude(p, nr, 'sitz', feld).nr });
  verteileGebiet(p);
  return nr;
}

/** Einfacher Testspieler. Er arbeitet eine Liste ab und nutzt nur die Aktionen, die auch der Mensch hat. Eine verlorene Wahl hält ihn nicht auf. */
export function testspieler(startwert: number, monate: number, regiere?: (p: Partie) => void): { p: Partie; protokoll: [number, Aktion][]; gueterAb: number } {
  const p = neuePartie(startwert), protokoll: [number, Aktion][] = [];
  const liste: GebaeudeTyp[] = [
    'holzfaeller', 'bauernhof', 'muehle', 'baeckerei', 'holzfaeller', 'steinbruch', 'bauernhof', 'wohnhaus', 'zeche', 'vorposten', 'bauernhof', 'erzmine', 'wohnhaus',
    'oelfoerderung', 'stahlwerk', 'wohnhaus', 'fabrik', 'lagerhaus', 'bauernhof', 'wohnhaus',
  ];
  let gueterAb = -1;
  for (let i = 0; i < monate * 48; i++) {
    // Wer ohne Vorräte dasteht, stärkt erst die Brotkette, und zwar dort, wo sie hängt.
    const s0 = p.staaten[0], brot: GebaeudeTyp[] = ['bauernhof', 'muehle', 'baeckerei'], baut = gebaeudeVon(p, 0).some(g => g.bau && brot.includes(g.typ));
    if (s0.vorrat.nahrung < 15 && !baut && !brot.includes(liste[0])) liste.unshift(s0.vorrat.mehl > 10 ? 'baeckerei' : s0.vorrat.getreide > 10 ? 'muehle' : 'bauernhof');
    if (liste.length && p.takt % (liste[0] === 'vorposten' ? 240 : 8) === 0) {
      const typ = liste[0], { kosten, geld } = gebaeudeWerte(typ), s = p.staaten[0];
      const reicht = s.geld >= geld && WARENLISTE.every(w => s.vorrat[w] >= (kosten[w] ?? 0));
      if (reicht) {
        const feld = typ === 'vorposten' ? vorpostenZumOel(p) : bauplatz(p, typ);
        if (feld >= 0) {
          const aktion: Aktion = { art: 'bauen', typ, feld };
          if (fuehreAus(p, 0, aktion).ok) { protokoll.push([p.takt, aktion]); liste.shift(); }
        }
      }
    }
    if (regiere && p.takt % 48 === 0) regiere(p);
    immerWeiter(p);
    if (gueterAb < 0 && p.staaten[0].buch.zu.gueter > 0) gueterAb = p.takt / 48;
  }
  return { p, protokoll, gueterAb };
}

/** Spielt nur nach dem Rat des Beraters. So lässt sich messen, ob der Rat etwas taugt und ob die Bots mithalten. */
export function beraterspieler(startwert: number, monate: number): Partie {
  const p = neuePartie(startwert);
  for (let i = 0; i < monate * 48; i++) {
    immerWeiter(p);
    if (i % 12) continue;
    const v = rat(p, 0, t => besterPlatz(p, 0, t) >= 0)[0];
    const e = v && fuehreAus(p, 0, v.aktion.art === 'kernbau' ? { art: 'bauen', typ: v.aktion.typ, feld: besterPlatz(p, 0, v.aktion.typ) } : v.aktion);
    if (i % 48 === 36) for (const [ware, regel] of Object.entries(handelsrat(p, 0, e?.ok ? undefined : v))) fuehreAus(p, 0, { art: 'handelsregel', ware: ware as Ware, regel });
  }
  return p;
}
