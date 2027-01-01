import { describe, expect, it } from 'vitest';
import { bilanz, funk, gefechtFuer, gefechtStand, gefechtZuEnde, gelegenheit, haeltAn, haltevorschau, kriegsbild, kriegsfrage, kriegsleiste, kriegstempo, ortBei, streit, tisch, vorschau, type Kriegsbildlage } from '../src/feldzugsicht';
import { fuehreAus, neuePartie, profilVon, type Kriegsbefehl, type Partie } from '../src/logik';
import { antworten, aussicht, besterStoss, blick, inOrt, laufe, nebenan, netz, schlachtort, truppe, ueberlasse, type Feldzug, type Verband } from '../src/logik/feldzug';
import { feldAuf } from '../src/logik/felder';
import { beginneKrieg } from '../src/logik/krieg';
import { befiehl as imGefecht, besprechung, neueSchlacht, schritt } from '../src/schlachtsicht';
import { URTEIL } from '../src/werte/feldzug';
import { OSTWALD } from '../src/werte/feldzugkarte';

const start = neuePartie(7, profilVon('westdeutschland'), 'land'), kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const befiehl = (p: Partie, befehl: unknown) => fuehreAus(p, 0, { art: 'krieg', befehl: befehl as Kriegsbefehl });
/** Eine Partie mitten im Krieg. Nur der Krieg läuft, das ist schneller. Bei Friedensangeboten geht es weiter. */
function imKrieg(startwert: number, schritte: number, tu: (p: Partie, f: Feldzug) => void = () => {}): { p: Partie; f: Feldzug } {
  const p = kopie(start); p.startwert = startwert; const f = beginneKrieg(p); laufe(f);
  for (let i = 0; i < schritte && !f.frieden; i++) { tu(p, f); if (f.offen) { const a = antworten(f, 0, f.offen); befiehl(p, { art: 'antwort', frage: f.offen.id, wahl: f.offen.id === 'frieden' ? 'weiter' : a.wahl[a.rat] }); } laufe(f); }
  return { p, f };
}
/** Alles, was der Bildschirm je zu sehen bekommt */
const alles = (p: Partie): Record<string, unknown> => {
  const { stand: _, ...bild } = kriegsbild(p, 'zange') ?? {} as Kriegsbildlage;
  return { bild, vorschau: OSTWALD.orte.map((_, o) => vorschau(p, o)), leiste: kriegsleiste(p), frage: kriegsfrage(p), tisch: tisch(p), gelegenheit: gelegenheit(p), bilanz: bilanz(p), funk: funk(p, -1e9), tempo: kriegstempo(p), haelt: ['wenig', 'normal', 'viel'].map(x => haeltAn(p, x as 'wenig')) };
};

describe('Selbst führen', () => {
  /** Eine Partie, in der die Gelegenheit gerade da ist */
  const vorDerStadt = (): Partie => { for (let w = 40; w < 90; w++) { let da: Partie | undefined; imKrieg(w, 900, (p, f) => { if (!da && schlachtort(f) >= 0) da = kopie(p); }); if (da) return da; } throw new Error('Nirgends eine Gelegenheit'); };
  it('Die Gelegenheit steht in der Frage und auf dem Ortszettel, mit fertigem Befehl, und danach nie wieder', () => {
    const p = vorDerStadt(), g = gelegenheit(p)!, q = kriegsfrage(p)!, auftrag = gefechtFuer(p)!, vorher = JSON.stringify(p);
    expect(g.name).toBe('Dreiwasser'); expect(g.wir).toBe(auftrag.truppen![0]!.length); expect(g.satz).not.toMatch(/\{|undefined/); expect(vorschau(p, g.ort).selbst).toEqual(g); expect(vorschau(p, g.ort + 1 - 2 * (g.ort % 2)).selbst).toBeUndefined();
    expect(q.id).toBe('stadt'); expect(q.wahl.at(-1)).toMatchObject({ id: 'selbst', gefecht: true, name: g.knopf }); expect(q.wahl.filter(w => w.gefecht)).toHaveLength(1); expect(q.rat).toBeLessThan(q.wahl.length - 1); expect(kriegstempo(p)).toBe(3);
    /* Besprechung und Aufstellung kosten nichts. Erst der Befehl zählt. */
    const k = neueSchlacht(auftrag); expect(besprechung(k, 0).general).toBe(q.ratVon); expect(JSON.stringify(p)).toBe(vorher);
    imGefecht(k, 0, { art: 'los' }); expect(befiehl(p, g.befehl).ok).toBe(true); expect([gelegenheit(p), gefechtFuer(p), kriegsfrage(p)]).toEqual([null, null, null]);
    for (let i = 0; i < 400; i++) schritt(k); expect(befiehl(p, gefechtStand(k)).ok).toBe(true); imGefecht(k, 0, { art: 'aufgeben' });
    expect(befiehl(p, gefechtZuEnde(k, g.ort)).ok).toBe(true); expect(p.krieg!.feldzug!.gefecht!.sieger).toBe(1); expect(befiehl(p, g.befehl).ok).toBe(false);
    expect(funk(p, -1e9).some(m => m.text.includes('gescheitert'))).toBe(true);
  }, 60_000);
  it('Dass es geht, steht schon im Kriegsrat und am Zettel der Stadt, bis es so weit ist, und danach nie wieder', () => {
    let rat = 0, vorher = 0;
    imKrieg(40, 900, (p, f) => {
      const q = kriegsfrage(p), da = schlachtort(f), zettel = f.halter.map((_, o) => vorschau(p, o)), mit = zettel.filter(v => v.einmal);
      if (q?.id === 'kriegsrat') { rat++; expect(q.einmal).toContain('Dreiwasser'); } else expect(q?.einmal).toBeUndefined();
      expect(mit.length).toBeLessThanOrEqual(1); if (mit[0]) { vorher++; expect(mit[0].name).toBe('Dreiwasser'); expect(mit[0].geht).toBeNull(); }
      if (da >= 0) { expect(mit).toEqual([]); expect(zettel[da].selbst).toBeTruthy(); }
    });
    expect(rat).toBeGreaterThan(0); expect(vorher).toBeGreaterThan(0);
    const p = vorDerStadt(), f = p.krieg!.feldzug!, o = schlachtort(f); befiehl(p, gelegenheit(p)!.befehl); f.kaempfe = f.kaempfe.filter(k => k.ort !== o); expect(vorschau(p, o)).not.toHaveProperty('einmal');
  }, 60_000);
  it('Auch wer nur wenig gefragt werden will, erfährt es, ohne dass die Uhr stehen bleibt', () => {
    const p = vorDerStadt(), f = p.krieg!.feldzug!; expect(funk(p, -1e9).some(m => m.text.includes('selbst'))).toBe(false); ueberlasse(f);
    expect(kriegsfrage(p)).toBeNull(); expect(haeltAn(p, 'wenig')).toBe(false); expect(gelegenheit(p)).not.toBeNull(); expect(funk(p, -1e9).some(m => m.text.includes('selbst'))).toBe(true);
  }, 60_000);
});

describe('Sicht auf den Krieg', () => {
  it('Ohne Krieg ist überall nichts', () => {
    expect([kriegsbild(start), kriegsleiste(start), kriegsfrage(start), tisch(start), bilanz(start), streit(start)]).toEqual([null, null, null, null, null, null]);
    expect([ortBei(start, 100), kriegstempo(start), haeltAn(start, 'viel'), funk(start, 0)]).toEqual([-1, 1, false, []]); expect(vorschau(start, 3).geht).toBeTruthy();
  });
  it('Fragen ändern nichts, sind schnell, und kein Satz hat ein Loch', () => {
    let n = 0, ms = 0;
    for (const w of [1, 2, 3]) imKrieg(w, 900, (p, f) => {
      if (f.takt % 37) return;
      const vorher = JSON.stringify(p), a = JSON.stringify(alles(p)); expect(JSON.stringify(p)).toBe(vorher); expect(a).not.toMatch(/undefined|NaN|[–—]|\{\w+[}|]/); expect(a).not.toContain('null,null,null,null');
      const ab = performance.now(); for (let i = 0; i < 10; i++) kriegsbild(p); ms += performance.now() - ab; n += 10;
    });
    expect(n).toBeGreaterThan(300); expect(ms / n).toBeLessThan(0.6);
  }, 60_000);
  it('Was die eigene Seite nicht weiß, sieht man nirgends: fremde Pläne, Vorräte, Märsche und Truppen im Hinterland', () => {
    let geprueft = 0;
    for (const w of [4, 5, 6, 7, 30, 31, 32]) imKrieg(w, 800, (p, f) => {
      if (f.takt % 43) return;
      const q = kopie(p), g = q.krieg!.feldzug!, da = new Set(f.halter.flatMap((s, o) => s === 1 && blick(f, 0, o) ? [o] : [])), hinten = f.halter.flatMap((s, o) => s === 1 && !da.has(o) ? [o] : []);
      const dort = truppe(g, 1).filter(v => hinten.includes(v.ort));
      dort.forEach((v, i) => { v.ort = hinten[(hinten.indexOf(v.ort) + 1) % hinten.length]; v.weg = []; v.unterwegs = 0; v.art = i % 2 ? 'panzer' : 'infanterie'; v.moral = 11; v.mangel = 3; v.name = 'Geheim'; v.steht = 0; });
      g.generaele[1] = { ...g.generaele[1], plan: netz(g).karte.plaene.find(x => x.seite === 1 && x.id !== g.generaele[1].plan)!.id, etappe: 0 }; g.laune[1] = { mut: 1, tempo: 2, ruht: true, bis: 1e6 };
      g.mittel[1] = { geld: 999, material: 99, rekruten: 9 }; g.zufuhr[1] = { geld: 1, material: 1, rekruten: 1 }; g.ausbildung = g.ausbildung.filter(a => a.seite === 0); g.buch.rueckwille[1] = { geheim: 5 }; g.buch.ausgaben[1] = 9999; g.bekannt[1] = g.bekannt[1].map(() => 1e6);
      for (const o of hinten) { g.lager[o] = 1; g.halterAb[o] = 0; }
      expect(alles(q)).toEqual(alles(p)); if (dort.length) geprueft++;
    });
    expect(geprueft).toBeGreaterThan(15);
  }, 60_000);
});

describe('Kriegsbild', () => {
  it('Eigene Gruppen zeigen alle deine Leute genau einmal, vom Gegner nur Geschätztes neben deinen Orten', () => {
    let genau = 0, geschaetzt = 0;
    for (const w of [8, 9]) imKrieg(w, 900, (p, f) => {
      if (f.takt % 192 === 5) { const o = f.halter.findIndex((s, i) => s === 1 && !!blick(f, 0, i)?.zahl); if (o >= 0) befiehl(p, { art: 'aufklaeren', ort: o }); }
      if (f.takt % 29) return;
      const { gruppen } = kriegsbild(p)!, wir = gruppen.filter(g => g.wer === 'wir'), die = gruppen.filter(g => g.wer === 'die');
      expect(new Set(gruppen.map(g => g.nr)).size).toBe(gruppen.length);
      expect(wir.flatMap(g => g.verbaende).sort((a, b) => a - b)).toEqual(truppe(f, 0).map(v => v.nr)); for (const g of wir) { expect(g.zahl).toBe(g.verbaende.length); expect(g.genau).toBe(true); expect(g.staerke).toBeGreaterThan(0); expect(g.staerke).toBeLessThanOrEqual(1); }
      for (const g of die) {
        expect(nebenan(f, g.ort, 0).length).toBeGreaterThan(0); expect([g.staerke, g.moral, g.verbaende.length]).toEqual([null, null, 0]); expect(g.tut).not.toBe('marschiert'); expect(g.zahl).toBeGreaterThanOrEqual(1);
        if (g.genau) genau++; else { geschaetzt++; expect(g.arten).toEqual([]); }
      }
      expect(new Set(die.map(g => g.ort))).toEqual(new Set(f.halter.flatMap((s, o) => s === 1 && blick(f, 0, o) && inOrt(f, o, 1).length ? [o] : [])));
    });
    expect(genau).toBeGreaterThan(0); expect(geschaetzt).toBeGreaterThan(20);
  });
  it('`stand` und die Linie ändern sich nur, wenn sich wirklich etwas tut', () => {
    const { p, f } = imKrieg(10, 100), a = kriegsbild(p)!, b = kriegsbild(p)!; expect(b.stand).toBe(a.stand); expect(b.linien).toBe(a.linien);
    let alt = a, neu = 0, schritte = 0; const besitz = f.halter.join('');
    for (; schritte < 200 && f.halter.join('') === besitz && !f.frieden; schritte++) { if (f.offen) delete f.offen; laufe(f); const c = kriegsbild(p)!; if (c.stand !== alt.stand) neu++; if (f.halter.join('') === besitz) expect(c.linien).toBe(a.linien); alt = c; }
    expect(neu).toBeLessThan(schritte / 2);
    f.halter[f.halter.indexOf(1)] = 0; const c = kriegsbild(p)!; expect(c.stand).not.toBe(alt.stand); expect(c.linien).not.toBe(a.linien);
    expect(kriegsbild(p, 'keil')!.pfeile.filter(x => x.art === 'plan').length).toBeGreaterThan(0); expect(kriegsbild(p)!.pfeile.some(x => x.art === 'plan')).toBe(false);
  });
  it('Unter dem Zeiger liegt der nächste Ort, daneben keiner', () => {
    const { p } = imKrieg(11, 0); OSTWALD.orte.forEach((o, i) => expect(ortBei(p, feldAuf(o.x, o.y))).toBe(i)); expect(ortBei(p, feldAuf(2, 2))).toBe(-1); expect(ortBei(p, -1)).toBe(-1);
  });
});

describe('Vorschau und Leiste', () => {
  it('Das Wort zur Aussicht stimmt mit der Rechnung überein, und die Gründe sind höchstens drei', () => {
    const worte = new Set<string>(), texte = new Set<string>(), raete = new Set<string>();
    for (const w of [12, 13, 14, 15]) imKrieg(w, 900, (p, f) => {
      if (f.takt % 41) return;
      f.halter.forEach((s, o) => {
        const v = vorschau(p, o); if (s === 0 || !nebenan(f, o, 0).length) { expect(v.geht).toBeTruthy(); return; } if (v.geht) return;
        worte.add(v.urteil); if (v.rat) raete.add(v.rat.replace(/[A-ZÄÖÜ]\w+ /g, '')); expect(v.die[0]).toBeLessThanOrEqual(v.die[1]); expect(v.faktoren.length).toBeLessThanOrEqual(3); expect(Number.isInteger(v.sammeln)).toBe(true);
        for (const x of v.faktoren) { texte.add(x.text); expect(x.mal).toMatch(/^\d+,\d-fach$/); expect(parseFloat(x.mal.replace(',', '.'))).toBeGreaterThanOrEqual(1); }
        const mit = inOrt(f, nebenan(f, o, 0)[0], 0).filter(x => !x.weg.length).map(x => x.nr); if (!mit.length) return;
        const r = aussicht(f, 0, o, [...new Set([...mit.map(i => f.verbaende[i]), ...truppe(f, 0).filter(x => x.greift === o)])] as Verband[]); expect(vorschau(p, o, mit).urteil).toBe(r >= URTEIL.gelingt ? 'gelingt' : r >= URTEIL.eng ? 'eng' : 'scheitert');
      });
    });
    expect(worte.size).toBe(3); expect(texte.size).toBeGreaterThan(5); expect(raete.size).toBeGreaterThan(2);
  }, 60_000);
  it('Ein Rat steht nur da, wo er am Urteil etwas ändert, und „dazu“ macht ihn mit einem Klick wahr', () => {
    let dazu = 0, wachen = 0; const stufe = ['scheitert', 'eng', 'gelingt'];
    for (const w of [12, 14, 16, 17, 18]) imKrieg(w, 700, (p, f) => {
      if (f.takt % 31) return;
      f.halter.forEach((s, o) => {
        const v = vorschau(p, o); if (v.geht) return; if (v.urteil === 'gelingt' && v.rat) expect(v.rat).toBe('Erst den Nachschub frei machen.'); expect(v.dazu).toBeUndefined(); wachen += Number(v.faktoren.some(x => x.text.includes('Wachen')));
        for (const i of s ? nebenan(f, o, 0) : []) { const mit = inOrt(f, i, 0).filter(x => x.greift < 0).map(x => x.nr), x = vorschau(p, o, mit); if (!mit.length || !x.dazu) continue; dazu++; expect(x.dazu.verbaende.some(n => mit.includes(n))).toBe(false); expect(stufe.indexOf(vorschau(p, o, [...mit, ...x.dazu.verbaende]).urteil)).toBeGreaterThan(stufe.indexOf(x.urteil)); }
      });
    });
    expect(dazu).toBeGreaterThan(5); expect(wachen).toBeGreaterThan(20);
  }, 60_000);
  it('„Halte“ hat eine Vorschau für jeden eigenen Ort an der Linie, und ein Kampf sagt, wie er steht', () => {
    const urteile = new Set<string>(), staende = new Set<string>(), saetze = new Set<string>();
    for (const w of [12, 13, 14, 15, 16, 17]) imKrieg(w, 900, (p, f) => {
      if (f.takt % 192 === 50) { const s = besterStoss(f, 0); if (s) befiehl(p, { art: 'auftrag', ort: s.ziel }); }
      if (f.takt % 13) return;
      const a = kriegsleiste(p)!.auftrag; if (a) saetze.add(a.satz.replace(/[A-ZÄÖÜ]\w+|\d+/g, 'x'));
      f.halter.forEach((s, o) => {
        const h = haltevorschau(p, o), k = s ? vorschau(p, o).kampf : h?.kampf, da = f.kaempfe.some(x => x.ort === o); expect(!!h).toBe(s === 0 && nebenan(f, o, 1).length > 0); if (!s && !h) return; expect(!!k).toBe(da && (s === 0 || !vorschau(p, o).geht));
        if (h) { urteile.add(h.urteil); expect(h.leute).toBeGreaterThanOrEqual(inOrt(f, o, 0).length); if (!da) expect(h.urteil).toBe('haelt'); } if (k) staende.add(`${s} ${k.wie}`);
      });
    });
    expect(urteile.size).toBe(3); expect(staende.size).toBe(6); expect(saetze.size).toBeGreaterThan(5);
  }, 60_000);
  it('Jeder Knopf einer Frage bringt einen Befehl mit, der geht, und nur dein Regler hält die Uhr an', () => {
    const arten = new Set<string>();
    for (let w = 16; w < 26; w++) { const p = kopie(start); p.startwert = w; beginneKrieg(p); const f = p.krieg!.feldzug!; let alt = '';
      for (let i = 0; i < 1000 && !f.frieden; i++) {
        laufe(f); const q = kriegsfrage(p); if (!q) continue;
        const immer = q.id === 'kriegsrat' || q.id === 'frieden'; expect([haeltAn(p, 'wenig'), haeltAn(p, 'normal'), haeltAn(p, 'viel')]).toEqual([immer, true, true]);
        if (alt !== `${q.id}${q.ort}`) { alt = `${q.id}${q.ort}`; arten.add(q.id); for (const x of q.wahl) { const g = kopie(p); expect(befiehl(g, x.befehl), `${q.id} ${x.id}`).toEqual({ ok: true }); expect(x.name && x.folge).toBeTruthy(); } }
        if (q.id === 'kriegsrat') { expect([q.rat, q.ziele!.filter(z => z.vorgabe).length]).toEqual([null, 3]); expect(q.wahl.map(x => x.wer!.name)).toHaveLength(2); } else expect(q.wahl[q.rat!]).toBeTruthy();
        befiehl(p, q.wahl[q.id === 'frieden' ? q.wahl.length - 1 : q.rat ?? 0].befehl);
      } }
    expect(arten).toEqual(new Set(['kriegsrat', 'stadt', 'nachstoss', 'reserven', 'frieden']));
  }, 60_000);
  it('Leiste und Tisch: Eigenes genau, Fremdes gerundet, die Uhr streckt sich nur, wenn du etwas führst', () => {
    const { p, f } = imKrieg(27, 420), l = kriegsleiste(p)!, t = tisch(p)!;
    expect(l.die.gruende).toEqual([]); expect(l.die.wert % 5).toBe(0); expect(l.seine[0]).toBeLessThan(l.seine[1]); expect(l.seineGefallen % 500).toBe(0); expect(l.gefallen % 100).toBe(0); expect(l.monat).toBe(Math.floor(f.takt / 96) + 1);
    expect(l.ziele).toHaveLength(3); befiehl(p, { art: 'kasse', stufe: 1 }); expect(kriegsleiste(p)!.kosten).toEqual({ geld: 60, stahl: 2, gueter: 10, leute: 10_000 }); expect(l.abschnitte.map(a => a.nr)).toEqual([0, 1, 2]); expect(l.abschnitte.reduce((n, a) => n + a.wir, 0)).toBe(truppe(f, 0).length);
    expect(Math.abs(t.waage)).toBeLessThanOrEqual(1); expect(t.deine.map(z => z.id)).toEqual(f.ziele[0]);
    expect(kriegstempo(p)).toBe(1); const ziel = besterStoss(f, 0)!.ziel; befiehl(p, { art: 'auftrag', ort: ziel }); expect(kriegstempo(p)).toBe(3); expect(kriegsleiste(p)!.auftrag).toMatchObject({ ort: ziel }); expect(kriegsbild(p)!.auftrag).toBe(ziel);
    befiehl(p, { art: 'auftrag', ort: null }); befiehl(p, { art: 'stufe', abschnitt: 0, stufe: 'fragMich' }); expect(kriegstempo(p)).toBe(3);
  });
  it('Am Tisch gibt er genau das her, was unterschrieben wird', () => {
    const arten = new Set<string>();
    for (let n = 1; n <= 24 && arten.size < 4; n++) imKrieg(n, 1500, (p, f) => { if (f.offen?.id !== 'frieden') return; const { angebot, deine, seine } = tisch(p)!; if (!angebot) return; arten.add(angebot.was); expect([...deine, ...seine].filter(z => z.geht).map(z => z.name).sort()).toEqual([...angebot.ziele].sort()); });
    expect(arten).toEqual(new Set(['sieg', 'teilerfolg', 'waffenstillstand', 'niederlage']));
  }, 60_000);
  it('Leiste und Tisch zählen deine Ziele gleich, und der Tisch sagt je Ziel, was fehlt', () => {
    const worte = new Set<string>(), unten = new Set<string>();
    for (let n = 1; n <= 10; n++) imKrieg(n, 1500, (p, f) => {
      if (f.takt % 24 || f.offen?.id === 'kriegsrat') return;
      const t = tisch(p)!; expect(t.deine.map(z => z.geht)).toEqual(kriegsleiste(p)!.ziele.map(z => !z.offen)); unten.add(t.unterWaage.replace(/\d+/, 'n'));
      for (const z of t.deine) { worte.add(z.wort); expect(z.wort).not.toMatch(/[{}]|undefined/); expect(z.streichbar).toBe(!z.geht && t.deine.length > 1); }
      if (!t.angebot && t.deine.every(z => z.geht)) expect(t.unterWaage).not.toBe('Dafür reicht es nicht.');
    });
    for (const w of ['Gibt er her', 'Steht dir zu', 'Erst Dreiwasser nehmen']) expect(worte).toContain(w); expect(unten.size).toBeGreaterThan(4);
  }, 60_000);
  it('Sein Auftrag meldet sich einmal, nicht zweimal', () => {
    let fertig = 0;
    for (let n = 1; n <= 12; n++) {
      const da = new Map<string, { ort: number | null; text: string }>();
      imKrieg(n, 700, (p, f) => { for (const m of funk(p, p.takt - 3)) da.set(m.schluessel, m); if (f.auftrag < 0 && f.takt % 96 === 20) { const s = besterStoss(f, 0); if (s) befiehl(p, { art: 'auftrag', ort: s.ziel }); } });
      const l = [...da].map(([k, m]) => ({ ...m, takt: parseInt(k) }));
      for (const m of l) if (m.text.endsWith('Wohin jetzt?')) { fertig++; expect(l.filter(x => x.ort === m.ort && x.text.endsWith('genommen.') && x.takt > m.takt - 12 && x.takt <= m.takt)).toEqual([]); }
    }
    expect(fertig).toBeGreaterThan(3);
  }, 60_000);
  it('Der General nennt nur Orte seines Plans, die er jetzt angreifen kann', () => {
    for (const s of [7, 27, 31]) { const { p, f } = imKrieg(s, 60), n = kriegsleiste(p)!.general.naechste, plan = kriegsbild(p, f.generaele[0].plan)!.pfeile.filter(x => x.art === 'plan').flatMap(x => x.orte); expect(n.length).toBeGreaterThan(0); for (const o of n) { expect(f.halter[o]).toBe(1); expect(nebenan(f, o, 0).length).toBeGreaterThan(0); expect(plan).toContain(o); } }
  });
  it('Ist das Ziel genommen, sagt der General es sofort, auch wenn die Uhr für eine Frage steht', () => {
    const { p, f } = imKrieg(28, 60); f.auftrag = 13; f.halter[13] = 0; f.kaempfe = [];
    expect(kriegsleiste(p)!.auftrag!.satz).toBe('Eisgrund ist unser. Wohin jetzt?');
  });
  it('Ergeben sich an einem Ort mehrere, funkt es einmal', () => {
    const { p, f } = imKrieg(28, 60); f.meldungen = [0, 0, 3].map((n, nr) => ({ takt: f.takt - 3 + n, was: 'ergeben' as const, ort: 13, wer: 1 as const, nr }));
    expect(funk(p, -1e9).filter(m => m.text.includes('ergeben'))).toHaveLength(1);
  });
  it('Der Funk meldet Neues einmal, das Neueste zuerst', () => {
    const { p, f } = imKrieg(28, 700); const l = funk(p, -1e9); expect(l.length).toBeGreaterThan(0); expect(l.length).toBeLessThanOrEqual(4); expect(new Set(l.map(m => m.schluessel)).size).toBe(l.length);
    const takte = l.map(m => parseInt(m.schluessel)); expect(takte).toEqual([...takte].sort((a, b) => b - a)); expect(funk(p, p.takt - f.takt + takte[0])).toEqual([]);
  });
});
