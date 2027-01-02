import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Einsatz } from '../src/oberflaeche/gefecht/einsatz';
import { Gefechtstor } from '../src/oberflaeche/gefecht/tor';
import type { Leitstand } from '../src/oberflaeche/leitstand';
import { Element, seite } from './seite';

/** Ein Gefecht ohne Bild, das nur mitschreibt */
const gebaut = vi.hoisted(() => ({ liste: [] as { wir: number; startwert: number; einsatz: unknown; weg: boolean }[], kaputt: false }));
vi.mock('../src/oberflaeche/gefecht/gefecht', () => ({ Gefecht: class {
  titel = 'Gefecht um Dreiwasser'; lauf: { wir: number; startwert: number; phase: string }; eintrag;
  constructor(_: unknown, wir: number, startwert: number, einsatz: unknown) { if (gebaut.kaputt) throw new Error('keine Grafik'); this.lauf = { wir, startwert, phase: 'gefecht' }; gebaut.liste.push(this.eintrag = { wir, startwert, einsatz, weg: false }); }
  weg() { this.eintrag.weg = true; }
} }));

describe('Die Tür zum Gefecht', () => {
  beforeEach(() => { seite.body = new Element('body'); gebaut.liste.length = 0; gebaut.kaputt = false; vi.stubGlobal('document', seite); vi.stubGlobal('requestAnimationFrame', (f: () => void) => { f(); return 0; }); });
  const tuer = () => { const rufe: unknown[] = [], l = { ton: { gefecht: (x: unknown) => rufe.push(['ton', x]) }, menue: { oeffne: (...x: unknown[]) => rufe.push(['menue', ...x]) }, wurzel: new Element('main') }; return { tor: new Gefechtstor(l as unknown as Leitstand), rufe }; };
  const einsatz = (rufe: unknown[]): Einsatz => ({ auftrag: { startwert: 4711, stadt: 'dreiwasser', selbst: 0 }, worte: { fehler: 'Geht hier nicht.' }, zurueck: (x: string) => rufe.push(['zurueck', x]) } as unknown as Einsatz);

  it('führt aus dem Manöver ins Startmenü und aus dem Feldzug zurück auf die Karte', async () => {
    const { tor, rufe } = tuer(); await tor.beginne(1, 12); expect([tor.offen, tor.einsatz, gebaut.liste[0]]).toMatchObject([true, null, { wir: 1, startwert: 12, einsatz: null }]); tor.verlasse(); expect(rufe).toEqual([['ton', null], ['menue', 'start', '']]); rufe.length = 0;
    const e = einsatz(rufe); await tor.beginneEinsatz(e); expect(tor.einsatz).toBe(e); expect(tor.titel).toBe('Gefecht um Dreiwasser'); expect(gebaut.liste[1]).toMatchObject({ wir: 0, startwert: 4711, einsatz: e }); tor.verlasse();
    expect(rufe).toEqual([['ton', null], ['zurueck', '']]); expect([tor.offen, tor.einsatz, gebaut.liste[1].weg]).toEqual([false, null, true]);
  });
  it('sagt im Feldzug auf der Karte, warum es nicht aufging, und nicht im Startmenü', async () => {
    const stumm = vi.spyOn(console, 'error').mockImplementation(() => {}), { tor, rufe } = tuer(); gebaut.kaputt = true; await tor.beginneEinsatz(einsatz(rufe)); expect(rufe).toEqual([['ton', null], ['zurueck', 'Geht hier nicht.']]); expect(tor.offen).toBe(false); stumm.mockRestore();
  });
});
