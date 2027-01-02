// Erzeugt den Spielstand hinter „Feldzug 1954“: Westdeutschland, viereinhalb Jahre regiert, noch ohne Krieg.
// Gespielt wird mit denselben Befehlen wie am Bildschirm. Den Krieg hängt erst `mitErstemSchuss` in src/feldzugsicht.ts an, jedes Mal anders gemischt.
// Neu erzeugen, wenn sich Regeln oder Aufbau des Spielstands ändern: node werkzeug/feldzugstand.mjs
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

const ZIEL = 'src/oberflaeche/feldzug/feldzugstand.json';
// An diesem Tag jedes Monatsviertels wird regiert. Welcher das ist, ändert die ganze Partie. Nach einer neuen Regel kann ein anderer besser passen: gesund, mit drei Divisionen und etwas Geld.
const AB = 9;
const vite = await createServer({ configFile: false, cacheDir: join(tmpdir(), 'feldzugstand'), logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
try {
  const { neuesSpiel } = await vite.ssrLoadModule('/src/schnittstelle.ts'), { FELDZUGSTAND } = await vite.ssrLoadModule('/src/werte/feldzug.ts');
  const spiel = neuesSpiel(FELDZUGSTAND.startwert), tue = b => spiel.befehl(b).ok;
  for (const [amt, wer] of Object.entries(FELDZUGSTAND.kabinett)) if (!tue({ art: 'ernenne', amt, wer })) throw new Error(`${wer} will nicht`);
  const regiere = () => {
    for (const q of spiel.entscheidungen()) {
      if (q.art === 'innenstadt') continue;
      // Zur Armee rät niemand. Wer 1954 im Feld steht, hat Ja gesagt.
      const rat = q.wahlen[spiel.kabinett().rat?.wahl ?? (q.armee ? 3 : 0)], wahl = rat?.grund === null ? rat : q.wahlen.find(w => w.grund === null);
      if (wahl) tue(wahl.aktion);
    }
    const { staedte } = spiel.kabinett(); if (staedte.offen) tue({ art: 'stadtfrage', stil: 'frei' });
    for (let d = spiel.gegner(true)?.duell; d?.laeuft; d = spiel.gegner(true).duell) tue(d.antworten[d.antworten[0].art === 'beleg' ? 0 : 1].aktion);
    // Nach dem Sieg volle Läden, weniger Trümmer, etwas in der Kasse und Ruhe in den Bezirken, dazu der Fernsehturm.
    for (const s of spiel.kabinett().stuehle) {
      const da = s.person && !s.aufgabe ? s.angebote.filter(x => x.urteil !== 'nicht' && x.urteil !== 'teuer') : [], a = (spiel.amtszeit() && da.find(x => ['laeden', 'raeumen', 'kasse', 'bezirk'].includes(x.aktion.was))) || da[0];
      if (a) tue(a.aktion);
    }
    if (spiel.werkangebot().some(w => w.was === 'fernsehturm' && !w.grund)) tue({ art: 'grosswerk', was: 'fernsehturm' });
    // „Samstags frei“ steht auf dem Wunschzettel. Beantragt wird es, sobald eine Rede und eine Zusage reichen können.
    const { antrag, gesetze } = spiel.politik();
    if (antrag?.gesetz === 'arbeitszeit') { tue({ art: 'rede' }); if (antrag.ja < antrag.noetig) antrag.haltungen.filter(h => !h.ja).sort((a, b) => b.wert - a.wert).some(h => tue({ art: 'zusage', partei: h.partei })); }
    else if (spiel.amtszeit() && gesetze.find(g => g.nr === 'arbeitszeit').stufe < 2) {
      const { haltungen, noetig } = spiel.pruefeAntrag('arbeitszeit', 2);
      if (haltungen.reduce((n, h) => n + (h.wert > -45 ? h.sitze : 0), 0) >= noetig) tue({ art: 'antrag', gesetz: 'arbeitszeit', stufe: 2 });
    }
    const rat = spiel.berater().find(b => b.aktion && !b.fehlt); if (rat) tue(rat.aktion);
  };
  for (let i = 0; i < (FELDZUGSTAND.monat + 0.02) * 96; i++) { if (i % 24 === AB && i < FELDZUGSTAND.monat * 96) regiere(); if (spiel.lage().ende) throw new Error('Abgewählt'); spiel.vergehe(0.25); }
  // Der Streit endet hier. Was er war, steht im Kriegsrat.
  const l = spiel.lage(), { krieg: _, ...ohne } = JSON.parse(spiel.speichern()), text = JSON.stringify(ohne);
  console.log(l.zeit.datum, 'Monat', l.zeit.monat, 'Zustimmung', Math.round(l.staat.zustimmung), 'Geld', Math.round(l.staat.geld), 'Häuser', l.gebaeude.length, 'Ruinen', l.gebaeude.filter(g => g.typ === 'ruine').length, 'Divisionen', spiel.wehr()?.divisionen ?? 0, 'offen', spiel.entscheidungen().map(e => e.art).join() || 'nichts', spiel.kabinett().stuehle.map(s => `${s.amt} ${s.person ?? 'leer'}`).join(', '));
  if (process.argv[2] !== 'nur-ansehen') { writeFileSync(ZIEL, text); console.log(`${ZIEL}, ${Math.round(text.length / 1000)} KB`); }
} finally { await vite.close(); }
