// Packt den fertigen Bau aus dist/ in eine einzige Seite, die per Doppelklick läuft.
// Nötig, weil Browser Module aus Nachbardateien nicht laden, wenn die Seite direkt von der Festplatte kommt.
// Aufruf: npm run datei   Ergebnis: dist/eiserne-jahre.html
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const lies = endung => {
  const treffer = readdirSync('dist/assets').filter(d => d.endsWith(endung));
  if (treffer.length !== 1) throw new Error(`Erwartet genau eine Datei ${endung} in dist/assets, gefunden: ${treffer.length}`);
  return readFileSync(`dist/assets/${treffer[0]}`, 'utf8');
};
const ersetze = (text, muster, neu) => {
  if (!muster.test(text)) throw new Error(`Nicht gefunden: ${muster}`);
  return text.replace(muster, () => neu);
};

// Im eingebetteten Programm darf nichts stehen, was der Browser für das Ende des Skripts hält.
const programm = lies('.js').replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '\\x3C!--');
let seite = readFileSync('dist/index.html', 'utf8');
seite = ersetze(seite, /\s*<script type="module"[^>]*><\/script>/, '');
seite = ersetze(seite, /<link rel="stylesheet"[^>]*>/, `<style>${lies('.css')}</style>`);
seite = ersetze(seite, /<\/body>/, `<script type="module">${programm}</script>\n  </body>`);
writeFileSync('dist/eiserne-jahre.html', seite);
console.log(`dist/eiserne-jahre.html, ${(Buffer.byteLength(seite) / 1e6).toFixed(1)} MB`);
