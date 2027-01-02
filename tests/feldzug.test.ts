import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { neuePartie, profilVon } from '../src/logik';
import { feldAuf } from '../src/logik/felder';
import { angebot, antworten, aussicht, besterStoss, blick, drohung, durchsetzbar, feldzugHeil, gefechtsauftrag, gefechtsergebnis, imGefecht, inOrt, kaempfer, laufe, linien, naechsteFrage, nebenan, netz, neuerFeldzug, ort, schlachtMoeglich, schlachtort, stosstrupp, truppe, ueberlasse, umkaempft, vertrag, weise, type Feldzug } from '../src/logik/feldzug';
import { antworte } from '../src/logik/feldzug/fragen';
import { unterschreibe } from '../src/logik/feldzug/frieden';
import { nachStadtschlacht } from '../src/logik/feldzug/kampf';
import { schritt } from '../src/logik/feldzug/schritt';
import { FRAGEN, FUEHRUNG, KRIEGSZIELE, STADTSCHLACHT, WILLE, ZEIT } from '../src/werte/feldzug';
import { OSTWALD } from '../src/werte/feldzugkarte';
import * as TEXTE from '../src/werte/feldzugtexte';
import { gefechte, nr, spiele, type Spielweise } from './feldzughilfen';
import { spiele as spieleGefecht } from './schlachthilfen';

const { bezirk } = neuePartie(7, profilVon('westdeutschland'), 'land'), imLand = (x: number, y: number): boolean => bezirk[feldAuf(Math.round(x), Math.round(y))] >= 0;
const kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
/** Der Kriegsrat ist beantwortet, und so viele Schritte sind vorbei. Fragen beantwortet der General. */
function mitten(startwert = 5, schritte = 0): Feldzug {
  const f = neuerFeldzug(startwert); laufe(f);
  for (let i = 0; i < schritte && !f.frieden; i++) { if (f.offen) { const a = antworten(f, 0, f.offen); weise(f, { art: 'antwort', frage: f.offen.id, wahl: f.offen.id === 'frieden' ? 'weiter' : a.wahl[a.rat] }); } laufe(f); }
  return f;
}

describe('Feldzug: Karte', () => {
  it('hat 17 Orte und 33 Strecken, alles hängt zusammen und liegt auf der Heimatkarte', () => {
    const { orte, strecken, mahnmal, fenster: [x0, y0, x1, y1] } = OSTWALD, { an } = netz(neuerFeldzug(1));
    expect([orte.length, strecken.length]).toEqual([17, 33]); expect(new Set(orte.map(o => o.id)).size).toBe(17);
    const da = new Set([0]); for (const a of da) for (const { ort: b } of an[a]) da.add(b);
    expect(da.size).toBe(17);
    for (const o of orte) { expect(imLand(o.x, o.y), o.name).toBe(true); expect(o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1, o.name).toBe(true); }
    expect(imLand(...mahnmal)).toBe(true);
    for (const s of [0, 1]) { expect(orte.filter(o => o.heimat === s && o.haupt)).toHaveLength(1); expect(orte.some(o => o.heimat === s && o.lager)).toBe(true); expect(KRIEGSZIELE.some(z => z.seite === s)).toBe(true); }
  });
  it('Die Linie bleibt im Land und trennt beide Seiten, in jedem Monat eines Kriegs', () => {
    for (const f of [spiele(20_003), spiele(20_004, { auftrag: 2 })]) for (const halter of f.buch.verlauf) {
      const l = linien(OSTWALD.orte.map((o, i) => ({ x: o.x, y: o.y, wir: halter[i] === 0 })), OSTWALD.fenster, imLand);
      if (new Set(halter).size === 2) expect(l.length).toBeGreaterThan(0);
      for (const [x, y] of l.flat()) { expect(Number.isFinite(x + y)).toBe(true); expect(imLand(x, y), `${x} ${y}`).toBe(true); }
    }
  });
});

describe('Feldzug: Ablauf', () => {
  it('Gleicher Startwert und gleiche Befehle, gleicher Krieg, auch nach dem Laden mittendrin', () => {
    for (let i = 0; i < 8; i++) {
      const w = i % 2 ? { auftrag: 2 } : {}, ganz = spiele(20_010 + i, w), an = 90 + 61 * i;
      expect(spiele(20_010 + i, w)).toEqual(ganz);
      let f = mitten(20_010 + i, an); const g = kopie(f);
      for (let k = 0; k < 300; k++) { laufe(f); laufe(g); if (k === 150) f = kopie(f); }
      expect(f).toEqual(g);
    }
    expect(spiele(20_010)).not.toEqual(spiele(20_011));
  }, 120_000);
  it('Keine Zahl läuft aus dem Rand, und niemand steht im fremden Ort', () => {
    const wie: Spielweise[] = [{}, { auftrag: 2 }, { ohne: 'nichts' }, { ohne: 'frontal' }, { ohne: 'halten' }, { antwort: { frieden: 'weiter', stadt: 'sturm', nachstoss: 'nach' } }, { beginn: { staerke: [8, 11], reserve: 2 } }, { antwort: { stadt: 'abzug', nachstoss: 'sichern' }, auftrag: 1 }];
    wie.forEach((w, i) => { for (const j of [0, 1]) spiele(20_020 + 2 * i + j, { ...w, vor: f => { if (f.takt % 5 === 0) expect(feldzugHeil(f), `${JSON.stringify(w)} ${f.takt}`).toBe(true); } }); });
    expect(feldzugHeil(spiele(20_020))).toBe(true);
  }, 120_000);
  it('Beide Seiten folgen denselben Regeln: Kampf, Nachschub und General kennen keine Seite beim Namen', () => {
    for (const datei of ['kampf', 'kraft', 'nachschub', 'general', 'befehle', 'schritt']) expect(readFileSync(`src/logik/feldzug/${datei}.ts`, 'utf8'), datei).not.toMatch(/\b(s|seite|v\.seite|k?\.?von) ?(===|!==) ?[01]\b/);
  });
  it('Abfragen ändern nichts', () => {
    const f = mitten(20_030, 260), vorher = kopie(f);
    besterStoss(f, 0); durchsetzbar(f, 0); angebot(f, 1);
    f.halter.forEach((s, o) => { blick(f, 0, o); if (s === 1) aussicht(f, 0, o, stosstrupp(f, 0, o)); });
    expect(f).toEqual(vorher);
  });
});

describe('Feldzug: Du führst deinen General', () => {
  it('Ein Auftrag wird angenommen, ausgeführt und danach gelöscht. Was nicht geht, sagt dir jemand', () => {
    const f = mitten(20_040), ziel = besterStoss(f, 0)!.ziel;
    expect(weise(f, { art: 'auftrag', ort: nr(f, 'nuernberg') })).toEqual({ ok: false, grund: 'Nürnberg liegt nicht an der Linie.' });
    const weit = f.halter.findIndex((s, o) => s === 1 && !nebenan(f, o, 0).length); expect(weit).toBeGreaterThanOrEqual(0);
    expect(weise(f, { art: 'auftrag', ort: weit }).ok).toBe(false);
    expect(weise(f, { art: 'auftrag', ort: ziel })).toEqual({ ok: true }); expect(f.auftrag).toBe(ziel);
    for (let i = 0; i < 960 && f.auftrag >= 0; i++) laufe(f);
    expect(f.auftrag).toBe(-1); expect(f.meldungen.some(m => m.ort === ziel && (m.was === 'auftragFertig' || m.was === 'auftragVerbaut')) || !!f.frieden).toBe(true);
    const g = mitten(20_040); weise(g, { art: 'auftrag', ort: ziel }); expect(weise(g, { art: 'auftrag', ort: null }).ok).toBe(true); expect(g.auftrag).toBe(-1);
  });
  it('Wer für den Auftrag eingeteilt ist, bleibt dabei: Kein Wachdienst und kein leerer Ort holt ihn weg', () => {
    let faelle = 0;
    for (let i = 0; i < 12; i++) {
      const f = mitten(20_130 + i, 60), s = besterStoss(f, 0); if (!s) continue;
      const mit = stosstrupp(f, 0, s.ziel).map(v => v.nr); weise(f, { art: 'auftrag', ort: s.ziel }); expect(f.trupp).toEqual(mit); expect(feldzugHeil(f)).toBe(true);
      const hin = nebenan(f, s.ziel, 0);
      for (let k = 0; k < 12 * 8 && f.auftrag === s.ziel; k++) { laufe(f); if (f.offen) ueberlasse(f); if (f.auftrag !== s.ziel || nebenan(f, s.ziel, 0).join() !== hin.join()) break;
        for (const x of mit) { const v = f.verbaende[x]; if (v.aus || v.moral < 35 || umkaempft(f, v.ort)) continue; faelle++; if (v.greift >= 0) expect(v.greift).toBe(s.ziel); if (v.weg.length > 1) expect([...hin, s.ziel]).toContain(v.weg.at(-1)); } }
      weise(f, { art: 'auftrag', ort: null }); expect(f.trupp).toBeUndefined();
    }
    expect(faelle).toBeGreaterThan(500);
  }, 60_000);
  it('„Halt“ gilt einem eigenen Ort an der Linie: Er holt Leute dorthin, bis der Ort fällt oder niemand mehr davorsteht', () => {
    let mehr = 0;
    for (let i = 0; i < 10; i++) {
      const f = mitten(20_150 + i, 60), o = f.halter.map((s, x) => ({ s, x, d: s ? 0 : drohung(f, 0, x) })).sort((a, b) => b.d - a.d)[0].x, frei = kopie(f), dort = (g: Feldzug): number => truppe(g, 0).filter(v => v.ort === o && !v.weg.length || v.weg.at(-1) === o).length;
      expect(weise(f, { art: 'auftrag', ort: o }).ok).toBe(true); expect(f.halten).toBe(true); laufe(f); laufe(frei); while (f.takt % 8 !== 1) { laufe(f); laufe(frei); }
      expect(dort(f)).toBeGreaterThanOrEqual(dort(frei)); mehr += dort(f) - dort(frei); expect(feldzugHeil(f)).toBe(true);
      for (let k = 0; k < 600 && f.auftrag >= 0 && !f.frieden; k++) laufe(f); if (f.auftrag < 0) expect(f.halten).toBeUndefined();
    }
    expect(mehr).toBeGreaterThan(3);
  }, 60_000);
  it('Abbrechen holt alle zurück, und der General fängt dort drei Wochen lang nicht von selbst wieder an', () => {
    let faelle = 0;
    for (let i = 0; i < 12; i++) {
      const f = mitten(20_180 + i, 60); for (let n = 0; n < 900 && !f.kaempfe.some(k => k.von === 0); n++) { laufe(f); if (f.offen) ueberlasse(f); if (f.offen) delete f.offen; } const k = f.kaempfe.find(x => x.von === 0); if (!k) continue;
      expect(weise(f, { art: 'abblasen', ort: k.ort }).ok).toBe(true); expect(weise(f, { art: 'abblasen', ort: k.ort }).ok).toBe(false); faelle++;
      for (let n = 0; n < 70 && f.halter[k.ort]; n++) { laufe(f); if (f.offen) delete f.offen; expect(f.verbaende.some(v => !v.aus && v.seite === 0 && v.greift === k.ort)).toBe(false); }
    }
    expect(faelle).toBeGreaterThan(8);
  }, 60_000);
  it('Ein Wunsch für die Kaserne kommt als Nächstes dran und ist damit erledigt', () => {
    const f = mitten(20_160, 100); f.mittel[0] = { geld: 300, material: 40, rekruten: 4 }; f.ausbildung = [];
    expect(weise(f, { art: 'wunsch', was: 'reiter' as never }).ok).toBe(false); expect(weise(f, { art: 'wunsch', was: 'panzer' }).ok).toBe(true); expect(feldzugHeil(f)).toBe(true);
    for (let i = 0; i < 9; i++) laufe(f); expect(f.ausbildung.find(a => a.seite === 0)?.art).toBe('panzer'); expect(f.wunsch).toBeUndefined();
  });
  it('Ein gescheiterter Angriff sagt, woran es lag, auch wenn ihn jemand kurz vorher abbläst', () => {
    const warum = new Set<string>(); for (let i = 0; i < 12; i++) for (const m of spiele(20_170 + i).meldungen) if (m.was === 'abgewehrt') { expect(m.warum).toBeTruthy(); warum.add(m.warum!); }
    expect(warum.size).toBeGreaterThan(2);
    const f = mitten(20_171); for (const abschnitt of [0, 1, 2] as const) weise(f, { art: 'stufe', abschnitt, stufe: 'ichSelbst' });
    const v = truppe(f, 0).find(x => nebenan(f, x.ort, 1).length)!, ziel = nebenan(f, v.ort, 1)[0]; weise(f, { art: 'angriff', verbaende: [v.nr], ziel });
    for (let i = 0; i < 60; i++) schritt(f); const vor = f.wille[0]; expect(f.kaempfe.some(k => k.ort === ziel)).toBe(true); weise(f, { art: 'halt', verbaende: [v.nr] }); schritt(f);
    expect(f.wille[0]).toBeCloseTo(vor - WILLE.gescheitert); expect(f.meldungen.at(-1)).toMatchObject({ was: 'abgewehrt', ort: ziel });
  }, 60_000);
  it('„Frag mich“: Er trägt vor und wartet eine Woche. „Warte“ hält drei Wochen, danach fragt er wieder', () => {
    const f = mitten(20_041); for (const abschnitt of [0, 1, 2] as const) weise(f, { art: 'stufe', abschnitt, stufe: 'fragMich' });
    const bis = (was: () => boolean): void => { for (let i = 0; i < 1500 && !was() && !f.frieden; i++) { if (f.offen) ueberlasse(f); laufe(f); } };
    bis(() => !!f.vorschlag); const v = { ...f.vorschlag! }; expect(v.bis - v.ab).toBe(FUEHRUNG.frist * ZEIT.woche);
    expect(f.verbaende.some(x => !x.aus && x.greift === v.ort && x.seite === 0)).toBe(false);
    expect(weise(f, { art: 'vorschlag', wahl: 'warte' }).ok).toBe(true); expect(f.vorschlag).toBeNull();
    const ab = f.takt; bis(() => f.vorschlag?.ort === v.ort || f.verbaende.some(x => !x.aus && x.greift === v.ort && x.seite === 0));
    expect(f.frieden || f.takt - ab >= FUEHRUNG.warte * ZEIT.woche - 8).toBeTruthy();
    expect(weise(mitten(20_041), { art: 'vorschlag', wahl: 'ja' }).ok).toBe(false);
  });
  it('„Ich selbst“: Nur dort gehen deine Befehle an die Truppe. Wer es vergisst, dem hält der General die Linie', () => {
    const f = mitten(20_042), v = truppe(f, 0).find(x => ort(f, x.ort).abschnitt === 1 && !x.weg.length && x.greift < 0)!, hin = netz(f).an[v.ort].find(x => f.halter[x.ort] === 0)!.ort;
    expect(weise(f, { art: 'marsch', verbaende: [v.nr], ziel: hin }).ok).toBe(false);
    weise(f, { art: 'stufe', abschnitt: 1, stufe: 'ichSelbst' });
    expect(weise(f, { art: 'marsch', verbaende: [v.nr], ziel: hin }).ok).toBe(true); expect(v.weg).toEqual([hin]);
    const fremd = truppe(f, 1)[0]; expect(weise(f, { art: 'halt', verbaende: [fremd.nr] }).ok).toBe(false);
    /* In den ersten drei Wochen rührt der General dort niemanden an. */
    const g = mitten(20_042); weise(g, { art: 'stufe', abschnitt: 1, stufe: 'ichSelbst' }); const dort = truppe(g, 0).filter(x => ort(g, x.ort).abschnitt === 1 && !x.weg.length && x.greift < 0).map(x => x.nr);
    for (let i = 0; i < FUEHRUNG.sicherung * ZEIT.woche - 8; i++) { laufe(g); for (const i of dort) { const x = g.verbaende[i]; if (!x.aus && !g.kaempfe.some(k => k.ort === x.ort)) expect(x.greift).toBe(-1); } }
  });
  it('Höchstens zwei Vorgaben zugleich, und ein anderer Plan gilt sofort', () => {
    const f = mitten(20_043); for (const was of ['zivilisten', 'truppen'] as const) expect(weise(f, { art: 'richtlinie', was, an: true }).ok).toBe(true);
    expect(weise(f, { art: 'richtlinie', was: 'schnell', an: true })).toEqual({ ok: false, grund: 'Zwei Vorgaben sind genug. Nimm erst eine zurück.' });
    weise(f, { art: 'richtlinie', was: 'truppen', an: false }); expect(weise(f, { art: 'richtlinie', was: 'schnell', an: true }).ok).toBe(true); expect(f.richtlinien).toEqual(['zivilisten', 'schnell']);
    const anderer = f.generaele[0].plan === 'keil' ? 'zange' : 'keil', wer = f.generaele[0].id;
    expect(weise(f, { art: 'plan', plan: 'westen' }).ok).toBe(false); expect(weise(f, { art: 'plan', plan: anderer }).ok).toBe(true); expect(weise(f, { art: 'plan', plan: anderer }).ok).toBe(false);
    expect(f.generaele[0].id).toBe(wer);
  });
  it('Der Kriegsrat bestimmt Plan, General und ein bis drei Ziele', () => {
    const f = neuerFeldzug(20_044); expect(f.offen?.id ?? 'kriegsrat').toBe('kriegsrat'); if (!f.offen) laufe(f);
    expect(weise(f, { art: 'antwort', frage: 'kriegsrat', wahl: 'keil', ziele: ['frei', 'dreiwasser', 'sperre', 'aufloesung'] }).ok).toBe(false);
    expect(weise(f, { art: 'antwort', frage: 'kriegsrat', wahl: 'keil', ziele: ['landau'] }).ok).toBe(false);
    expect(weise(f, { art: 'antwort', frage: 'kriegsrat', wahl: 'keil', ziele: ['frei'] }).ok).toBe(true);
    expect(f.generaele[0]).toMatchObject({ id: 'polterauer', plan: 'keil' }); expect(f.ziele[0]).toEqual(['frei']); expect(f.offen).toBeUndefined();
  });
});

describe('Feldzug: Deine Befehle an die Truppe', () => {
  /** Alles auf „Ich selbst“, und einer steht mit einem eigenen Nachbarort im Ort */
  const selbst = (startwert: number): { f: Feldzug; v: Feldzug['verbaende'][0]; hin: number } => {
    const f = mitten(startwert); for (const abschnitt of [0, 1, 2] as const) weise(f, { art: 'stufe', abschnitt, stufe: 'ichSelbst' });
    const v = truppe(f, 0).find(x => !x.weg.length && x.greift < 0 && nebenan(f, x.ort, 0).length)!; return { f, v, hin: nebenan(f, v.ort, 0)[0] };
  };
  it('Wer unterwegs ist, hält am nächsten Ort an oder biegt dort ab', () => {
    const { f, v, hin } = selbst(20_120), von = v.ort; weise(f, { art: 'marsch', verbaende: [v.nr], ziel: hin }); laufe(f); laufe(f); expect(v.unterwegs).toBeGreaterThan(0);
    expect(weise(f, { art: 'marsch', verbaende: [v.nr], ziel: von }).ok).toBe(true); expect([v.weg[0], v.weg.at(-1)]).toEqual([hin, von]); expect(feldzugHeil(f)).toBe(true);
    expect(weise(f, { art: 'halt', verbaende: [v.nr] }).ok).toBe(true); expect(v.weg).toEqual([hin]);
    for (let i = 0; i < 200 && v.weg.length; i++) laufe(f); expect(v.ort).toBe(hin); expect(weise(f, { art: 'marsch', verbaende: [v.nr], ziel: hin }).ok).toBe(true);
  });
  it('Der Weg aus dem Feuer kostet beim Losgehen, einmal, und steht im Verlustbuch', () => {
    const { f, v, hin } = selbst(20_121), an = netz(f).an[v.ort].map(x => x.ort); f.takt = 40; f.kaempfe.push({ ort: v.ort, von: 1, seit: 30, fortschritt: 0, hoch: 0, hochAb: 30 });
    const vorher = v.staerke, buch = f.buch.verlust[0]; for (let i = 0; i < 5; i++) { weise(f, { art: 'marsch', verbaende: [v.nr], ziel: hin }); weise(f, { art: 'marsch', verbaende: [v.nr], ziel: an.find(o => f.halter[o] === 0)! }); }
    expect(v.staerke).toBe(vorher); schritt(f); expect(v.staerke).toBeCloseTo(vorher * 0.95); expect(f.buch.verlust[0]).toBeGreaterThanOrEqual(buch + vorher * 0.05 - 1e-6);
    const danach = v.staerke; schritt(f); expect(v.staerke).toBe(danach);
  });
  it('Wer nicht mehr kann, sagt es, statt den Angriff wortlos fallen zu lassen', () => {
    const { f } = selbst(20_122), v = truppe(f, 0).find(x => nebenan(f, x.ort, 1).length)!, ziel = nebenan(f, v.ort, 1)[0]; v.moral = 25;
    expect(weise(f, { art: 'angriff', verbaende: [v.nr], ziel })).toEqual({ ok: false, grund: 'Die Leute können nicht mehr. Gib ihnen ein paar Wochen.' });
    v.moral = 40; expect(weise(f, { art: 'angriff', verbaende: [v.nr], ziel }).ok).toBe(true); expect(v.greift).toBe(ziel);
  });
  it('Unbekannte Stufen und Waffen werden abgelehnt', () => {
    const { f } = selbst(20_123), vorher = kopie(f);
    for (const b of [{ art: 'stufe', abschnitt: 1, stufe: 'egal' }, { art: 'stufe', abschnitt: 7, stufe: 'machDu' }, { art: 'ausbilden', was: 'reiter', ort: 0 }]) expect(weise(f, b as never).ok).toBe(false);
    expect(f).toEqual(vorher);
  });
});

describe('Feldzug: Fragen und Frieden', () => {
  it('Wer nicht antwortet, dessen General entscheidet nach einem Monat. Unterschrieben wird nie von allein', () => {
    for (let i = 0; i < 6; i++) {
      const f = neuerFeldzug(20_050 + i); while (!f.frieden && f.takt < 14 * ZEIT.schritte) laufe(f);
      expect(f.frieden).toBeUndefined(); expect(f.fragen.filter(q => q.seite === 0).every(q => q.rat && q.wahl !== 'unterschreiben')).toBe(true);
      /* Nur wer gar keinen Kriegswillen mehr hat, bei dem bleibt der Vertrag liegen. */
      if (f.wille[0] > 0) expect(f.offen ? f.takt - f.offen.ab : 0).toBeLessThanOrEqual(FRAGEN.frist * ZEIT.schritte + ZEIT.denkt);
    }
  }, 60_000);
  it('Jede Antwort ändert etwas: Sturm, freier Abzug, Nachsetzen, Sichern, Reserven', () => {
    const f = mitten(20_060, 200), geld = f.zufuhr[0].geld, wille = f.wille[0];
    antworte(f, 0, { id: 'reserven', ab: f.takt }, 'alles'); expect(f.zufuhr[0].geld).toBeGreaterThan(geld); expect(f.wille[0]).toBeLessThan(wille);
    const o = f.halter.findIndex((s, i) => s === 0 && inOrt(f, i, 0).length > 0);
    antworte(f, 0, { id: 'nachstoss', ab: f.takt, ort: o }, 'nach'); expect(f.laune[0]).toMatchObject({ ruht: false }); expect(f.laune[0].tempo).toBeGreaterThan(1);
    antworte(f, 0, { id: 'nachstoss', ab: f.takt, ort: o }, 'sichern'); expect(f.laune[0].ruht).toBe(true);
    /* Was ins neue Lager kommt, zahlt die Kriegskasse. */
    const leer = kopie(f), voll = kopie(f); for (const x of [leer, voll]) { x.lager[o] = x.depot[o] = 0; x.mittel[0].material = x === leer ? 1 : 10; antworte(x, 0, { id: 'nachstoss', ab: x.takt, ort: o }, 'sichern'); }
    expect([leer.lager[o], leer.mittel[0].material, voll.lager[o], voll.mittel[0].material]).toEqual([1, 0, 3, 7]);
    let g!: Feldzug; for (let i = 0; !g?.kaempfe.some(k => k.von === 0); i++) g = mitten(20_061 + i, 160);
    const k = g.kaempfe.find(x => x.von === 0)!, heim = kopie(g);
    antworte(g, 0, { id: 'stadt', ab: g.takt, ort: k.ort }, 'sturm'); expect(k.sturm).toBe(true);
    antworte(heim, 0, { id: 'stadt', ab: heim.takt, ort: k.ort }, 'abzug'); expect(heim.halter[k.ort]).toBe(0); expect(inOrt(heim, k.ort, 1)).toHaveLength(0); expect(feldzugHeil(heim)).toBe(true);
  });
  it('Zur selben Stadt fragt der General kein zweites Mal, zu einer anderen schon', () => {
    let f!: Feldzug, q = null as ReturnType<typeof naechsteFrage>;
    for (let w = 20_100; q?.id !== 'stadt'; w++) { f = neuerFeldzug(w); while (!f.frieden && q?.id !== 'stadt' && f.takt < 6 * ZEIT.schritte) { laufe(f); q = f.offen ?? null; } }
    antworte(f, 0, q, 'langsam'); const spaeter = kopie(f), anderswo = kopie(f);
    for (const x of [spaeter, anderswo]) { x.takt += ZEIT.schritte; x.meldungen = []; x.buch.rueckwille[0].ruestung = -1; delete x.frieden; }
    anderswo.fragen.at(-1)!.ort = 0;
    expect(naechsteFrage(spaeter, 0)?.id).not.toBe('stadt'); expect(naechsteFrage(anderswo, 0)).toMatchObject({ id: 'stadt', ort: q.ort });
  });
  it('Ein Nein, wo der General unterschriebe, kostet Kriegswillen. Sind beide am Ende, gibt nach, wer klar weniger in der Hand hat', () => {
    const f = mitten(20_063, 300); f.halter = OSTWALD.orte.map((o, i) => i === nr(f, 'landau') || i === nr(f, 'straubing') ? 1 : o.heimat); f.wille = [20, 45];
    expect(angebot(f, 0)).toMatchObject({ was: 'niederlage', rat: true }); f.offen = { id: 'frieden', ab: f.takt, war: 'niederlage' };
    expect(weise(f, { art: 'antwort', frage: 'frieden', wahl: 'weiter' }).ok).toBe(true); expect(f.wille[0]).toBe(20 - WILLE.weiter); expect(f.buch.rueckwille[0].weiter).toBe(-WILLE.weiter);
    f.wille = [0, 0]; expect(angebot(f, 0)!.was).toBe('niederlage'); f.halter = OSTWALD.orte.map(o => o.heimat); f.buch.gefangen = [0, 0]; expect(angebot(f, 0)!.was).toBe('waffenstillstand');
  });
  it('Ist der Kriegswille ganz weg, bleibt nur die Unterschrift. Sie kommt trotzdem nie von allein', () => {
    const f = mitten(20_063, 300); f.wille = [0, 0]; f.halter = OSTWALD.orte.map(o => o.heimat); f.buch.gefangen = [0, 0]; f.fragen = f.fragen.filter(x => x.id !== 'frieden'); f.offen = { id: 'frieden', ab: f.takt, war: angebot(f, 0)!.was };
    expect(weise(f, { art: 'antwort', frage: 'frieden', wahl: 'weiter' }).ok).toBe(false); const g = JSON.parse(JSON.stringify(f)) as Feldzug;
    for (let i = 0; i < 2 * ZEIT.schritte; i++) laufe(g); expect(g.frieden).toBeFalsy(); expect(g.offen?.id).toBe('frieden');
    expect(weise(f, { art: 'antwort', frage: 'frieden', wahl: 'unterschreiben' }).ok).toBe(true); expect(f.frieden).toBeTruthy();
  });
  it('Mit demselben Angebot, das auch der General ausschlüge, kommt er kein drittes Mal. Sonst fragt er weiter', () => {
    const f = mitten(20_063, 500), a = (): string | undefined => naechsteFrage(f, 0)?.war; f.fragen = []; delete f.offen; f.halter = OSTWALD.orte.map((o, i) => i === nr(f, 'dreiwasser') ? 0 : o.heimat);
    f.wille = [60, 20]; expect(angebot(f, 0)).toMatchObject({ was: 'teilerfolg', rat: false }); expect(a()).toBe('teilerfolg'); const nein = (takt: number) => ({ seite: 0 as const, id: 'frieden' as const, takt, wahl: 'weiter', war: 'teilerfolg' });
    f.fragen = [nein(0)]; expect(a()).toBe('teilerfolg'); f.fragen = [nein(0), nein(200)]; expect(a()).not.toBe('teilerfolg'); f.wille = [40, 20]; expect(angebot(f, 0)).toMatchObject({ was: 'teilerfolg', rat: true }); expect(a()).toBe('teilerfolg');
  });
  it('Am Tisch kannst du auf ein Ziel verzichten, und ein kleines Ziel allein ist nur ein Teilerfolg', () => {
    const f = mitten(20_064, 300); expect(vertrag(f, 0, f.ziele[0]).art).toBe('sieg');
    expect(weise(f, { art: 'streichen', ziel: 'landau' }).ok).toBe(false); expect(weise(f, { art: 'streichen', ziel: 'dreiwasser' }).ok).toBe(true); expect(f.ziele[0]).toEqual(['frei', 'aufloesung']); expect(vertrag(f, 0, f.ziele[0]).art).toBe('teilerfolg'); expect(feldzugHeil(f)).toBe(true);
    weise(f, { art: 'streichen', ziel: 'aufloesung' }); expect(weise(f, { art: 'streichen', ziel: 'frei' }).ok).toBe(false); expect(f.ziele[0]).toEqual(['frei']);
    const g = mitten(20_064); g.ziele[0] = ['frei']; expect(vertrag(g, 0, ['frei']).art).toBe('teilerfolg'); g.ziele[0] = ['aufloesung']; expect(vertrag(g, 0, ['aufloesung']).art).toBe('sieg');
  });
  it('Nach dem Vertrag gehört jeder Ort dem, dem er zusteht, und danach rechnet niemand mehr', () => {
    const f = mitten(20_070, 300), waffenruhe = kopie(f), frei = kopie(f), verloren = kopie(f), heimat = OSTWALD.orte.map(o => o.heimat);
    unterschreibe(waffenruhe, 0, { was: 'waffenstillstand', ziele: [], rat: true } as never); expect(waffenruhe.halter).toEqual(f.halter);
    unterschreibe(frei, 0, { was: 'sieg', ziele: ['aufloesung', 'frei'], rat: true } as never); expect(new Set(frei.halter)).toEqual(new Set([0]));
    unterschreibe(verloren, 0, { was: 'niederlage', ziele: ['landau'], rat: true } as never);
    expect(verloren.frieden!.sieger).toBe(1); expect(verloren.halter[nr(f, 'landau')]).toBe(1); expect(verloren.halter.filter((s, i) => s !== heimat[i])).toHaveLength(1);
    for (const x of [waffenruhe, frei, verloren]) { const vorher = kopie(x); laufe(x); expect(x).toEqual(vorher); expect(feldzugHeil(x)).toBe(true); expect(x.kaempfe).toEqual([]); expect(weise(x, { art: 'auftrag', ort: 0 }).ok).toBe(false); }
  });
  it('Eine selbst geführte Stadtschlacht zählt einmal: Nach einem Sieg fällt der Ort, egal, wer dort noch ankommt, eine Niederlage bricht den Angriff ab', () => {
    let f!: Feldzug; for (let i = 0; !f?.kaempfe.some(k => k.von === 0 && k.fortschritt < 40); i++) f = mitten(20_080 + i, 160);
    const k = f.kaempfe.find(x => x.von === 0 && x.fortschritt < 40)!, verloren = kopie(f), stark = (x: Feldzug): number => truppe(x, 0).reduce((n, v) => n + v.staerke, 0), alt = stark(f);
    nachStadtschlacht(f, k.ort, 0, [0.3, 0.6], f.verbaende.filter(v => !v.aus && v.greift === k.ort)); expect(k.fortschritt).toBe(100); expect(stark(f)).toBeLessThan(alt);
    for (const v of f.verbaende) if (v.seite === 1 && !v.aus) { v.ort = k.ort; v.staerke = 100; v.weg = []; v.greift = -1; } laufe(f); expect(f.halter[k.ort]).toBe(0); expect(f.meldungen.some(m => m.was === 'genommen' && m.ort === k.ort && m.wer === 0)).toBe(true);
    nachStadtschlacht(verloren, k.ort, 1, [0.5, 0.2], []); expect(verloren.kaempfe.some(x => x.ort === k.ort)).toBe(false); expect(verloren.verbaende.some(v => v.seite === 0 && v.greift === k.ort && !v.aus)).toBe(false);
  });
  /** Ein Krieg in dem Augenblick, in dem man um Dreiwasser selbst kämpfen kann. Die Frage liegt auf dem Tisch. */
  const vorDreiwasser = (ab = 20_100): Feldzug => { for (let i = ab; i < ab + 40; i++) { let da: Feldzug | undefined; spiele(i, { monate: 12, vor: f => { if (!da && schlachtort(f) >= 0 && f.offen?.id === 'stadt') da = kopie(f); } }); if (da) return da; } throw new Error('Nirgends eine Stadtschlacht'); };
  it('Vor Dreiwasser fragt der General sofort, und „Ich führe selbst“ steht zuletzt. Er selbst wählt es nie, auch nicht bei Wenig, und der Verwalter bekommt es nie', () => {
    const f = vorDreiwasser(), o = schlachtort(f), a = antworten(f, 0, f.offen!); expect(ort(f, o).id).toBe('dreiwasser'); expect(f.offen!.ort).toBe(o);
    expect(a.wahl.at(-1)).toBe('selbst'); expect(a.wahl[a.rat]).not.toBe('selbst'); expect(f.meldungen.some(m => m.was === 'vorDerStadt')).toBe(true);
    const g = kopie(f); ueberlasse(g); expect(g.fragen.at(-1)).toMatchObject({ id: 'stadt', rat: true }); expect(g.fragen.at(-1)!.wahl).not.toBe('selbst');
    /* Vom Ortszettel aus geht es danach immer noch, und eine andere offene Frage bleibt dabei liegen. */
    expect(schlachtMoeglich(g, o)).toBe(true); g.offen = { id: 'reserven', ab: g.takt }; expect(weise(g, { art: 'selbst', ort: o }).ok).toBe(true); expect(g.offen?.id).toBe('reserven'); expect(imGefecht(g)).toBe(true);
    for (const w of [20_000, 20_001, 20_002]) for (const q of spiele(w).fragen) if (q.seite === 1) expect(q.wahl).not.toBe('selbst');
  });
  it('Ins Gefecht geht, wer dort kämpft: höchstens sechs von dir unter ihren Namen, drüben die in der Stadt und die Wachen, und gleiche Lage ergibt das gleiche Gefecht', () => {
    for (const ab of [20_100, 20_140, 20_180]) {
      const f = vorDreiwasser(ab), o = schlachtort(f), vorher = kopie(f), a = gefechtsauftrag(f, o), [an, wehr] = a.truppen!, zahl = (art: string): number => an!.filter(v => v.art === art).length;
      expect(f).toEqual(vorher); expect(gefechtsauftrag(kopie(f), o)).toEqual(a); expect(a.stadt).toBe('dreiwasser'); expect(Number.isInteger(a.startwert)).toBe(true);
      expect(zahl('infanterie')).toBeGreaterThan(0); expect(zahl('infanterie')).toBeLessThanOrEqual(4); expect(zahl('panzer')).toBeLessThanOrEqual(1); expect(zahl('artillerie')).toBeLessThanOrEqual(1);
      const [wir, die] = kaempfer(f, o); expect(an!.map(v => v.name)).toEqual(wir.map(v => v.name)); expect(wir.every(v => v.greift === o && !v.seite)).toBe(true);
      expect(wehr!.map(v => v.name)).toEqual([...die.map(v => v.name), STADTSCHLACHT.wache.name]); expect(die.every(v => v.ort === o && v.seite === 1)).toBe(true);
      for (const v of [...an!, ...wehr!]) { expect(v.staerke).toBeGreaterThanOrEqual(20); expect(v.staerke).toBeLessThanOrEqual(100); }
      /* Wem Munition fehlt, der bringt weniger mit. Wer mutiger ist, hält länger aus. */
      const matt = kopie(f), froh = kopie(f); for (const v of matt.verbaende) if (v.nr === wir[0].nr) v.mangel = 3; for (const v of froh.verbaende) if (v.nr === wir[0].nr) v.moral = 95;
      const nach = (x: Feldzug): { staerke?: number; moral?: number } => gefechtsauftrag(x, o).truppen![0]!.find(v => v.name === wir[0].name) ?? { staerke: 0 }; expect(nach(matt).staerke!).toBeLessThan(an![0].staerke!); expect(nach(froh).moral!).toBeGreaterThan(an![0].moral!);
    }
  });
  it('Das Ergebnis zählt genau einmal: gewonnen bringt es die Stadt, abgebrochen ist verloren, und ein zweites Mal gibt es nicht', () => {
    const f = vorDreiwasser(), o = schlachtort(f), stark = (x: Feldzug): number => kaempfer(f, o)[0].reduce((n, v) => n + x.verbaende[v.nr].staerke, 0), alt = stark(f), sieg = kopie(f), weg = kopie(f), still = kopie(f);
    expect(weise(f, { art: 'schlacht', ort: o, sieger: 0, verlust: [0, 1] }).ok).toBe(false); expect(weise(f, { art: 'gefechtsstand', verlust: [0, 0] }).ok).toBe(false);
    expect(weise(sieg, { art: 'antwort', frage: 'stadt', wahl: 'selbst' }).ok).toBe(true); expect(sieg.offen).toBeUndefined(); expect(feldzugHeil(kopie(sieg))).toBe(true);
    expect(weise(sieg, { art: 'schlacht', ort: o, sieger: 0, verlust: [0.3, 0.6] }).ok).toBe(true); expect(sieg.kaempfe.find(k => k.ort === o)!.fortschritt).toBe(100); expect(stark(sieg)).toBeCloseTo(alt * (1 - 0.3 * STADTSCHLACHT.anteil));
    expect(schlachtMoeglich(sieg, o)).toBe(false); expect(weise(sieg, { art: 'selbst', ort: o }).ok).toBe(false); expect(weise(sieg, { art: 'schlacht', ort: o, sieger: 0, verlust: [0, 1] }).ok).toBe(false); expect(feldzugHeil(sieg)).toBe(true); laufe(sieg); expect(sieg.halter[o]).toBe(0);
    /* Mittendrin geladen: Geht der Krieg weiter, ohne dass ein Ergebnis kam, ist das Gefecht verloren, mit dem Stand, der zuletzt gemeldet war. */
    weise(weg, { art: 'selbst', ort: o }); weise(weg, { art: 'gefechtsstand', verlust: [0.5, 0.1] }); weise(weg, { art: 'gefechtsstand', verlust: [0.2, 0.4] }); expect(weg.gefecht!.verlust).toEqual([0.5, 0.4]);
    const geladen = kopie(weg); expect(feldzugHeil(geladen)).toBe(true); laufe(geladen); expect(geladen.gefecht).toMatchObject({ sieger: 1, verlust: [0.5, 0.4] }); expect(geladen.kaempfe.some(k => k.ort === o && k.von === 0)).toBe(false); expect(stark(geladen)).toBeLessThan(alt * 0.85);
    expect(geladen.meldungen.some(m => m.was === 'abgewehrt' && m.warum === 'gefecht')).toBe(true); for (let i = 0; i < 300 && !geladen.frieden; i++) { laufe(geladen); expect(schlachtort(geladen)).toBe(-1); }
    weise(still, { art: 'selbst', ort: o }); weise(still, { art: 'auftrag', ort: null }); expect(still.gefecht!.sieger).toBe(1);
    for (const kaputt of [{ ort: 1, ab: 0, verlust: [0, 0] }, { ort: o, ab: 0, verlust: [0, 3] }, { ort: o, ab: 1e9, verlust: [0, 0] }]) expect(feldzugHeil({ ...weg, gefecht: kaputt as never })).toBe(false);
  });
  it('Ein echtes Gefecht läuft vom Feldzug hinein und wieder zurück, und wer aufgibt, hat verloren', () => {
    const f = vorDreiwasser(), auftrag = gefechtsauftrag(f, schlachtort(f)), k = spieleGefecht(auftrag.startwert, auftrag), e = gefechtsergebnis(k); expect(e.sieger).toBe(k.ausgang!.sieger); for (const x of e.verlust) { expect(x).toBeGreaterThan(0); expect(x).toBeLessThanOrEqual(1); }
    const auf = gefechtsergebnis(spieleGefecht(auftrag.startwert, { ...auftrag, a: 'aufgabe' })); expect(auf).toEqual({ sieger: 1, verlust: [0, 0] });
    for (const a of ['general', 'aufgabe']) for (let i = 20_100; i < 20_104; i++) { const x = spiele(i, { gefecht: a }), y = spiele(i, { gefecht: a }); expect(x).toEqual(y); expect(feldzugHeil(x)).toBe(true); expect(!!x.gefecht).toBe(gefechte.has(x)); if (a === 'aufgabe' && x.gefecht) expect(x.gefecht.sieger).toBe(1); }
  }, 60_000);
  it('Kaputte Feldzüge fallen auf', () => {
    const gut = mitten(20_090, 250); expect(feldzugHeil(gut)).toBe(true);
    const kaputt: ((f: Feldzug) => void)[] = [
      f => { f.karte = 'mond'; }, f => { f.halter.pop(); }, f => { f.wille[0] = NaN; }, f => { f.verbaende[3].nr = 4; }, f => { f.verbaende[0].staerke = 140; }, f => { f.verbaende[0].ort = 99; },
      f => { const v = truppe(f, 0)[0]; v.weg = []; v.greift = -1; v.ort = f.halter.indexOf(1); }, f => { f.ziele[0] = ['landau']; }, f => { f.generaele[0].plan = 'westen'; }, f => { f.stufen[1] = 'egal' as never; },
      f => { f.richtlinien = ['zivilisten', 'truppen', 'schnell']; }, f => { f.auftrag = 40; }, f => { f.offen = { id: 'stadt', ab: f.takt }; }, f => { f.meldungen.push({ takt: f.takt, was: 'kessel', ort: 1, wer: 0, nr: 999 }); }, f => { f.buch.verlauf = []; }, f => { f.lager[2] = -1; },
    ];
    kaputt.forEach((tu, i) => { const f = kopie(gut); tu(f); expect(feldzugHeil(f), `Fall ${i}`).toBe(false); });
  });
});

describe('Feldzug: Texte', () => {
  const saetze = (x: unknown): string[] => typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(saetze) : [];
  const alle = saetze(Object.fromEntries(Object.entries(TEXTE).filter(([, x]) => typeof x !== 'function'))), siezt = /(?<=[a-zäöüß,] )(Sie|Ihnen|Ihr(e[nmrs]?)?)\b/;
  it('sind kurz, ohne Gedankenstriche und ohne Wörter, die an echte Verbrechen erinnern', () => {
    expect(alle.length).toBeGreaterThan(120);
    for (const t of alle) {
      expect(t).not.toMatch(/[–—]| {2}|undefined/);
      expect(t).not.toMatch(/Wehrmacht|\bSS\b|\bReichs?\b|\bHeil\b|Führer|Rasse|\bVolk|Endsieg|Blitzkrieg|Vernichtung|Säuberung|Arbeitslager|Gefangenenlager/);
      for (const satz of t.split(/(?<=[.!?]) /)) expect(satz.split(' ').length, satz).toBeLessThanOrEqual(18);
    }
  });
  it('duzen, nur Halmstätt siezt', () => {
    const seine = new Set(saetze(TEXTE.TISCH)); for (const t of alle) if (!seine.has(t)) expect(t).not.toMatch(siezt);
    expect([...seine].some(t => siezt.test(t))).toBe(true);
  });
  it('nennen jeden Ort und jedes Ziel, und die Platzhalter passen', () => {
    for (const z of KRIEGSZIELE) expect(TEXTE.ZIELNAMEN[z.id], z.id).toBeTruthy();
    for (const p of OSTWALD.plaene.filter(x => x.seite === 0)) expect(TEXTE.PLANTEXTE[p.id], p.id).toBeTruthy();
    for (const t of alle) for (const [, x] of t.matchAll(/\{(\w+)[}|]/g)) expect(['o', 'n', 'a', 'b', 'g', 'v', 'was', 'ziele', 'geld', 'datum']).toContain(x);
  });
});
