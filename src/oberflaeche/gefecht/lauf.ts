import {
  ansage, aufstellungsgrund, BEFEHLSTEXTE, befiehl, DAUER, ereignisse, frage, neueSchlacht, planschritt, planwege, schritt, SCHRITT, stadtansicht, stadtzustand, verbandsansichten, vorschau,
  type Befehlsart, type Ereignis, type Ergebnis, type Gefechtsauftrag, type Planzeile, type Punkt, type Schlacht, type Seite, type Stadtansicht, type Truppenbefehl, type Verbandsansicht,
} from '../../schlachtsicht';
import { AUSSICHT, BLEIBT, KEIN_SCHRITT, SCHON_SICHER } from './texte';
import type { Pfeil } from '../../ansicht/schlacht/schlachtbuehne';

export type Phase = 'besprechung' | 'aufstellung' | 'gefecht' | 'ende';
/** Was ein Befehl auf dieses Ziel täte. `hinweis` sagt, was daran heikel ist. */
export interface Zielprobe { pfeil: Pfeil; hinweis: string }
/** Wo ein Verband oder eine Barrikade beim Aufstellen einrasten würde */
export interface Platz { feld: number; geht: boolean; grund: string }

/** `bleibt`: Der Befehl gilt, aber jemand von den Gewählten kann ihn nicht ausführen. */
export type Antwort = Ergebnis & { bleibt?: string };
const FERTIG: Ergebnis = { ok: true };
/** Diese Befehle gelten sofort, die anderen warten auf ein Ziel. */
const SOFORT: readonly Befehlsart[] = ['halten', 'zurueck'];
/** Beim Aufstellen rastet ein Verband auf dem nächsten erlaubten Feld ein, höchstens so weit weg. */
const RASTET = 2.6;
/** So viele Sekunden bleibt eine Ansage des Generals stehen. */
const SPRICHT = 6;
const weit = (a: Punkt, b: Punkt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const RUNDUM: readonly Punkt[] = Array.from({ length: 25 }, (_, i): Punkt => [i % 5 - 2, Math.floor(i / 5) - 2]).filter(p => weit(p, [0, 0]) <= RASTET).sort((a, b) => weit(a, [0, 0]) - weit(b, [0, 0]));

/** Der nächste Ort in einer Richtung, für das Zielen mit den Pfeiltasten. -1, wenn dort keiner mehr liegt */
export function ortInRichtung(orte: readonly Punkt[], von: Punkt, richtung: Punkt): number {
  let bester = -1, wert = Infinity;
  orte.forEach((o, i) => {
    const lang = weit(o, von), gerade = lang && ((o[0] - von[0]) * richtung[0] + (o[1] - von[1]) * richtung[1]) / lang / (Math.hypot(...richtung) || 1);
    if (lang < 0.5 || gerade < 0.4) return;
    const w = lang * (1 + 2.5 * (1 - gerade));
    if (w < wert) { wert = w; bester = i; }
  });
  return bester;
}

/** Ein Gefecht ohne Bildschirm: Uhr, Auswahl und Befehle des Spielers. Regeln stehen hier keine, gefragt wird nur `schlachtsicht`. */
export class Gefechtslauf {
  readonly k: Schlacht;
  readonly stadt: Stadtansicht;
  auswahl: readonly number[] = [];
  /** Gewählte Barrikade in der Aufstellung oder -1 */
  barrikade = -1;
  /** Wartet auf ein Ziel */
  befehl: Befehlsart | null = null;
  /** Mit den Pfeiltasten gewähltes Feld oder -1 */
  marke = -1;
  /** Zuletzt kam die Eingabe von der Tastatur. Dann nennt der Rat Tasten statt Ziehen und Klicken. */
  tastatur = false;
  tempo: 1 | 2 = 1;
  pause = false;
  /** Hat der Spieler schon einmal selbst befohlen? */
  befohlen = false;
  /** So viele Sekunden dieses Gefechts hat der General geführt. */
  gefuehrt = 0;
  /** Seine letzte Ansage und seit wann sie da steht. Er redet nicht dazwischen: Jede steht erst eine Weile. */
  private wort = { text: '', ab: -Infinity };
  private besprochen = false;
  /** Anteil des laufenden Schritts, 1 heißt: Alle stehen, wo die Regeln sie sehen */
  rest = 1;

  /** `auftrag`: Stadt und Truppen, wenn es nicht das Manöver aus dem Menü ist */
  constructor(readonly startwert: number, readonly wir: Seite, auftrag?: Gefechtsauftrag) {
    this.k = neueSchlacht({ ...auftrag, startwert, selbst: wir });
    this.stadt = stadtansicht(this.k);
  }

  get phase(): Phase { return this.k.phase === 'aufstellung' ? this.besprochen ? 'aufstellung' : 'besprechung' : this.k.phase; }
  get general(): boolean { return this.k.generaele[this.wir].an; }
  /** Laufende Uhr des Bildes. Sie steht in der Pause und bei einer offenen Frage. */
  get sekunden(): number { return Math.max(0, this.k.takt - 1 + this.rest) * SCHRITT; }
  get frage() { return frage(this.k, this.wir); }
  get steht(): boolean { return this.k.phase !== 'gefecht' || this.pause || !!this.frage; }

  /** Lässt so viele Sekunden vergehen. Nach jedem Schritt der Regeln kommt einmal, was darin geschah. */
  vergehe(sekunden: number, jeSchritt: (liste: Ereignis[]) => void = () => {}): void {
    /* Bei einer Frage und am Schluss geht der letzte Schritt noch weich zu Ende. */
    if (this.steht) { if (!this.pause && this.phase !== 'aufstellung') this.rest = Math.min(1, this.rest + sekunden * this.tempo / SCHRITT); return; }
    this.rest += sekunden * this.tempo / SCHRITT;
    while (this.rest >= 1 && !this.steht) { this.rest--; schritt(this.k); if (this.general) this.gefuehrt += SCHRITT; jeSchritt(ereignisse(this.k, this.wir)); }
    this.siebe();
    const neu = ansage(this.k, this.wir);
    if (neu && neu !== this.wort.text && this.sekunden - this.wort.ab >= SPRICHT) this.wort = { text: neu, ab: this.sekunden };
  }
  /** Was der General gerade ansagt. Leer, wenn er eben erst übernommen hat, null, wenn er schweigt */
  get ansage(): string | null { return this.general && this.sekunden - this.wort.ab < SPRICHT ? this.wort.text : null; }

  /* ---------- Auswahl ---------- */

  /** Eigene Verbände, die noch da sind */
  eigene(): Verbandsansicht[] { return verbandsansichten(this.k, this.wir).filter(v => v.deiner && v.haltung !== 'ergeben'); }
  private siebe(): void {
    if (!this.auswahl.length) return;
    const da = new Set(this.eigene().map(v => v.nr));
    if (this.auswahl.some(nr => !da.has(nr))) this.auswahl = this.auswahl.filter(nr => da.has(nr));
    if (!this.auswahl.length) this.befehl = null;
  }
  waehle(nrn: readonly number[], dazu = false): void {
    const da = new Set(dazu ? this.auswahl : []), nur = nrn.length === 1;
    for (const nr of nrn) if (nur && da.has(nr)) da.delete(nr); else da.add(nr);
    this.auswahl = [...da].sort((a, b) => a - b);
    this.barrikade = this.marke = -1;
    if (!da.size) this.befehl = null;
    this.siebe();
  }
  waehleBarrikade(nr: number): void { this.waehle([]); this.barrikade = nr; }
  alle(): void { this.waehle(this.eigene().map(v => v.nr)); }
  /** Reihum weiter. In der Aufstellung gehören die Barrikaden dazu. */
  naechster(schritt: 1 | -1): void {
    const ring = [...this.eigene().map(v => v.nr), ...this.barrikaden().map(b => -1 - b.nr)], jetzt = this.barrikade >= 0 ? -1 - this.barrikade : this.auswahl[0] ?? NaN, i = ring.indexOf(jetzt);
    if (!ring.length) return;
    const neu = ring[i < 0 ? schritt > 0 ? 0 : ring.length - 1 : (i + schritt + ring.length) % ring.length];
    if (neu < 0) this.waehleBarrikade(-1 - neu); else this.waehle([neu]);
  }
  /** Barrikaden, die sich gerade versetzen lassen */
  barrikaden(): { nr: number; stelle: number }[] { return this.phase === 'aufstellung' && this.wir === 1 ? stadtzustand(this.k, 1).barrikaden.map((b, nr) => ({ nr, stelle: b.stelle })) : []; }
  hatRohre(): boolean { return this.gewaehlte().some(v => v.art === 'artillerie'); }
  gewaehlte(): Verbandsansicht[] { return this.eigene().filter(v => this.auswahl.includes(v.nr)); }

  /* ---------- Befehle ---------- */

  /** Knopf oder Taste. Halten und Zurückziehen gelten sofort, die anderen warten auf ein Ziel. Noch einmal gedrückt bricht ab. */
  druecke(art: Befehlsart): Antwort {
    if (this.phase !== 'gefecht') return FERTIG;
    if (this.befehl === art) { this.brichAb(); return FERTIG; }
    if (SOFORT.includes(art)) return this.fuehreAus([{ art, verbaende: this.auswahl }]);
    if (!this.auswahl.length || art === 'unterstuetzen' && !this.hatRohre()) { const v = vorschau(this.k, this.wir, { art, verbaende: this.auswahl }); return v.ok ? FERTIG : v; }
    this.befehl = art; this.marke = -1;
    return FERTIG;
  }
  brichAb(): void { this.befehl = null; this.marke = -1; }

  /** Ohne gewählten Befehl gilt: Die Artillerie schießt auf das Ziel, alle anderen rücken dorthin vor. */
  private befehle(ziel: number): Truppenbefehl[] {
    if (this.befehl) return [{ art: this.befehl, verbaende: this.auswahl, ziel }];
    const leute = this.gewaehlte(), rohre = leute.filter(v => v.art === 'artillerie').map(v => v.nr), andere = leute.filter(v => v.art !== 'artillerie').map(v => v.nr), liste: Truppenbefehl[] = [];
    if (andere.length) liste.push({ art: 'vorruecken', verbaende: andere, ziel });
    if (rohre.length) liste.push({ art: 'unterstuetzen', verbaende: rohre, ziel });
    return liste;
  }
  probe(ziel: number): Zielprobe | null {
    const alle = this.befehle(ziel).map(b => ({ b, v: vorschau(this.k, this.wir, b) })), da = alle.find(x => x.v.ok) ?? alle[0];
    if (!da) return null;
    const nicht = da.v.ok ? alle.find(x => !x.v.ok) : undefined, bleibt = nicht && !nicht.v.ok ? this.bleibt(nicht.b, nicht.v.grund) : '';
    const { b, v } = da, ort = this.punkt(ziel), leute = this.gewaehlte(), lage = (nr: number): Punkt => leute.find(x => x.nr === nr)?.lage ?? ort;
    if (!v.ok) return { pfeil: { art: b.art, wege: b.verbaende.map(nr => ({ nr, punkte: [lage(nr), ort] })), ziel: ort, text: v.grund, geht: false }, hinweis: '' };
    return { pfeil: { art: b.art, wege: v.wege.map(w => ({ nr: w.nr, punkte: [lage(w.nr), ...(w.weg.length ? w.weg : [ort])] })), ziel: ort, text: `${BEFEHLSTEXTE[b.art][0]}, ${v.sekunden ? `${Math.ceil(v.sekunden)} s` : 'sofort'}${v.aussicht ? `, ${AUSSICHT[v.aussicht]}` : ''}`, geht: true }, hinweis: bleibt || (v.hinweise[0] ?? '') };
  }
  private bleibt(b: Truppenbefehl, grund: string): string { return BLEIBT.replace('{v}', this.gewaehlte().filter(v => b.verbaende.includes(v.nr)).map(v => v.name).join(' und ')).replace('{b}', grund); }
  /** Zurückziehen gilt ohne Ziel. Wohin es geht, steht vor dem Klick da. */
  rueckwege(): Zielprobe | null {
    const leute = this.gewaehlte().filter(v => v.befehl !== 'zurueck');
    if (this.phase !== 'gefecht' || !leute.length) return null;
    const v = vorschau(this.k, this.wir, { art: 'zurueck', verbaende: leute.map(x => x.nr) }), von = (nr: number): Punkt => leute.find(x => x.nr === nr)!.lage;
    if (!v.ok) return { pfeil: { art: 'zurueck', wege: [], ziel: leute[0].lage, text: v.grund, geht: false }, hinweis: '' };
    const wege = v.wege.map(w => ({ nr: w.nr, punkte: [von(w.nr), ...w.weg] }));
    return { pfeil: { art: 'zurueck', wege, ziel: wege[0].punkte.at(-1)!, text: `${BEFEHLSTEXTE.zurueck[0]}, ${v.sekunden ? `${Math.ceil(v.sekunden)} s` : SCHON_SICHER}`, geht: true }, hinweis: '' };
  }
  /** Führt den wartenden Befehl auf dieses Ziel aus, sonst den üblichen */
  schicke(ziel: number): Antwort {
    const e = this.fuehreAus(this.befehle(ziel));
    if (e.ok) this.brichAb();
    return e;
  }
  /** Es genügt, wenn einer der Befehle geht. Wer nicht mitkann, sagt trotzdem, warum. */
  private fuehreAus(liste: readonly Truppenbefehl[]): Antwort {
    const antworten = (liste.length ? liste : [{ art: 'halten', verbaende: [] } satisfies Truppenbefehl]).map(b => ({ b, e: befiehl(this.k, this.wir, b) })), nicht = antworten.find(x => !x.e.ok);
    if (!antworten.some(x => x.e.ok)) return antworten[0].e;
    this.befohlen = true;
    return nicht && !nicht.e.ok ? { ok: true, bleibt: this.bleibt(nicht.b, nicht.e.grund) } : FERTIG;
  }
  /** Was der Plan aus der Besprechung als Nächstes vorsieht, zweimal je Sekunde nachgesehen. Führt der General, denkt er selbst daran. */
  private planTakt = -1; private planzeile: Planzeile | null = null; private planweg: { fuer: string; punkte: Punkt[] } = { fuer: '', punkte: [] }; private planstand: { fuer: string; wege: Punkt[][] } = { fuer: '', wege: [] };
  naechstes(): Planzeile | null {
    if (this.phase !== 'gefecht' || this.general) return null;
    const { takt } = this.k; if (takt >> 1 !== this.planTakt) { this.planTakt = takt >> 1; this.planzeile = planschritt(this.k, this.wir); }
    return this.planzeile;
  }
  /** Der Weg dazu, für den blassen Pfeil in der Stadt */
  planpfeil(): Punkt[] {
    const p = this.naechstes(), fuer = p ? `${p.leute}:${p.ziel}` : '';
    if (fuer !== this.planweg.fuer) { const v = p && vorschau(this.k, this.wir, { art: 'vorruecken', verbaende: p.leute.slice(0, 1), ziel: p.ziel }), von = p && this.eigene().find(x => x.nr === p.leute[0])?.lage; this.planweg = { fuer, punkte: v?.ok && von ? [von, ...v.wege[0].weg] : [] }; }
    return this.planweg.punkte;
  }
  /** In der Aufstellung stehen die Wege des Plans blass in der Stadt. */
  planwege(): Punkt[][] {
    const fuer = `${this.k.generaele[this.wir].plan}:${this.eigene().map(v => v.lage)}`;
    if (fuer !== this.planstand.fuer) this.planstand = { fuer, wege: planwege(this.k, this.wir) };
    return this.planstand.wege;
  }
  /** Zwischen den Leuten und ihrem nächsten Ort, dorthin schaut, wer den Schritt befiehlt */
  planmitte(): Punkt | null {
    const p = this.naechstes(), da = p ? this.eigene().filter(v => p.leute.includes(v.nr)) : [], z = p && this.punkt(p.ziel);
    return z && da.length ? [0, 1].map(i => (da.reduce((s, v) => s + v.lage[i], 0) / da.length + z[i]) / 2) as unknown as Punkt : null;
  }
  nachPlan(): Antwort {
    this.planTakt = -1; const p = this.naechstes(); this.planTakt = -1;
    return p?.befehle.length ? this.fuehreAus(p.befehle) : { ok: false, grund: p?.text ?? KEIN_SCHRITT };
  }
  setzeGeneral(an: boolean): void { befiehl(this.k, this.wir, { art: 'general', an }); this.wort = { text: '', ab: this.sekunden }; this.brichAb(); }
  antworte(ja: boolean): Ergebnis { return befiehl(this.k, this.wir, { art: 'antwort', ja }); }
  gibAuf(): void { befiehl(this.k, this.wir, { art: 'aufgeben' }); }
  /** Der General kämpft in einem Zug zu Ende. Beide Seiten rechnen dabei wie sonst auch. */
  ueberlasse(): void {
    if (this.phase !== 'gefecht') return;
    this.setzeGeneral(true); this.pause = false; this.waehle([]);
    for (let i = 0; i < DAUER / SCHRITT * 2 && this.k.phase === 'gefecht'; i++) { schritt(this.k); this.gefuehrt += SCHRITT; }
    this.rest = 1; this.siebe();
  }

  /* ---------- Besprechung und Aufstellung ---------- */

  /** Ein anderer Plan stellt alle neu auf. Ohne Angabe gilt der bisherige. */
  nimmPlan(plan?: string): void { befiehl(this.k, this.wir, { art: 'plan', plan }); this.marke = -1; }
  stelleAuf(): void { this.besprochen = true; }
  beginne(): void { this.besprochen = true; if (befiehl(this.k, this.wir, { art: 'los' }).ok) this.waehle([]); }

  punkt(feld: number): Punkt { return [feld % this.stadt.breite, Math.floor(feld / this.stadt.breite)]; }
  feld([x, y]: Punkt): number { const grenze = (n: number, bis: number): number => Math.max(0, Math.min(bis - 1, Math.round(n))); return grenze(y, this.stadt.hoehe) * this.stadt.breite + grenze(x, this.stadt.breite); }
  platzBei(nr: number, feld: number): Platz {
    const grund = aufstellungsgrund(this.k, this.wir, nr, feld), [x, y] = this.punkt(feld);
    for (const [dx, dy] of RUNDUM) {
      if (x + dx < 0 || x + dx >= this.stadt.breite || y + dy < 0 || y + dy >= this.stadt.hoehe) continue;
      const f = this.feld([x + dx, y + dy]);
      if (!aufstellungsgrund(this.k, this.wir, nr, f)) return { feld: f, geht: true, grund: '' };
    }
    return { feld, geht: false, grund: grund ?? '' };
  }
  stelleHin(nr: number, feld: number): Ergebnis {
    const p = this.platzBei(nr, feld);
    this.marke = -1;
    return p.geht ? befiehl(this.k, this.wir, { art: 'aufstellen', verband: nr, ziel: p.feld }) : { ok: false, grund: p.grund };
  }
  /** Die markierte Straßenstelle, die einem Feld am nächsten liegt */
  stelleBei(feld: number): number {
    const ort = this.punkt(feld), nah = this.stadt.stellen.map(s => Math.min(...s.felder.map(p => weit(p, ort)))), i = nah.indexOf(Math.min(...nah));
    return nah[i] <= 4 ? i : -1;
  }
  stelleBarrikade(nr: number, stelle: number): Ergebnis { this.marke = -1; return befiehl(this.k, this.wir, { art: 'barrikade', nr, stelle }); }

  /* ---------- Zielen mit den Pfeiltasten ---------- */

  /** Gibt es gerade etwas, das die Pfeiltasten bewegen? Sonst schieben sie die Karte. */
  get zielt(): boolean { return !!this.befehl || this.phase === 'aufstellung' && (this.barrikade >= 0 || this.auswahl.length === 1); }
  /** `richtung` in Feldern, so wie der Bildschirm gerade gedreht ist */
  ruecke(richtung: Punkt): void {
    if (this.phase === 'aufstellung' && this.auswahl.length) {
      const [x, y] = this.marke >= 0 ? this.punkt(this.marke) : this.gewaehlte()[0].lage, n = Math.max(Math.abs(richtung[0]), Math.abs(richtung[1])) || 1;
      this.marke = this.feld([x + Math.round(richtung[0] / n), y + Math.round(richtung[1] / n)]);
      return;
    }
    const mitten = this.stadt.stellen.map(s => s.felder[Math.floor(s.felder.length / 2)]), leute = this.gewaehlte(), belegt = this.barrikaden().map(b => b.stelle);
    const orte = this.barrikade >= 0 ? mitten.filter((_, i) => !belegt.includes(i)) : [...Object.values(this.stadt.orte), ...verbandsansichten(this.k, this.wir).filter(v => !v.deiner && v.haltung !== 'ergeben').map(v => this.punkt(this.feld(v.lage)))];
    const mitte: Punkt = this.barrikade >= 0 ? mitten[belegt[this.barrikade]] : [leute.reduce((n, v) => n + v.lage[0], 0) / leute.length, leute.reduce((n, v) => n + v.lage[1], 0) / leute.length];
    const i = ortInRichtung(orte, this.marke >= 0 ? this.punkt(this.marke) : mitte, richtung);
    if (i >= 0) this.marke = this.feld(orte[i]);
  }
  /** Eingabetaste: Verband oder Barrikade abstellen oder den Befehl geben */
  bestaetige(): Antwort {
    if (this.marke < 0) return FERTIG;
    if (this.phase !== 'aufstellung') return this.schicke(this.marke);
    return this.barrikade >= 0 ? this.stelleBarrikade(this.barrikade, this.stelleBei(this.marke)) : this.stelleHin(this.auswahl[0], this.marke);
  }
}
