/** Rechnet kurze Klänge als Zahlenreihen aus: Saiten, Metallstäbe, Trommeln, Rauschen. Keine Aufnahmen, kein Browser. */
import { wuerfelAb } from './partitur';

/** Diese Klänge verklingen von selbst. Alles Gehaltene spielt `instrumente.ts` mit Schwingkreisen. */
export type Probe = 'klavier' | 'vibraphon' | 'gitarre' | 'bass' | 'pauke' | 'becken' | 'besen' | 'wisch';
export const RATE = 32000;
export const frequenz = (ton: number): number => 440 * 2 ** ((ton - 69) / 12);

/** Summe von Teiltönen, jeder mit eigener Lautstärke und eigenem Ausklang. Dreht Zeiger, statt jedes Mal den Sinus zu rechnen. */
function teiltoene(sekunden: number, liste: { f: number; laut: number; klingt: number }[]): Float32Array {
  const aus = new Float32Array(Math.ceil(sekunden * RATE));
  liste.forEach(({ f, laut, klingt }, i) => {
    if (f > RATE * 0.45) return;
    const w = 2 * Math.PI * f / RATE, c = Math.cos(w), s = Math.sin(w), ab = Math.exp(-1 / (klingt * RATE));
    let re = Math.cos(i * 1.7) * laut, im = Math.sin(i * 1.7) * laut;
    for (let n = 0; n < aus.length; n++) { aus[n] += im; const r = (re * c - im * s) * ab; im = (re * s + im * c) * ab; re = r; }
  });
  return aus;
}
function rauschen(sekunden: number, start: number, huelle: (t: number) => number, tief = 1, hoch = 0): Float32Array {
  const w = wuerfelAb(start), aus = new Float32Array(Math.ceil(sekunden * RATE));
  let a = 0, b = 0;
  for (let n = 0; n < aus.length; n++) { a += (w() * 2 - 1 - a) * tief; b += (a - b) * hoch; aus[n] = (a - b) * huelle(n / RATE); }
  return aus;
}
const mische = (a: Float32Array, b: Float32Array, laut = 1): Float32Array => { for (let n = 0; n < Math.min(a.length, b.length); n++) a[n] += b[n] * laut; return a; };
/** Weicher Anfang und weiches Ende, dann auf volle Aussteuerung */
function fertig(a: Float32Array, auf = 0.002): Float32Array {
  const ein = Math.max(1, auf * RATE), aus = Math.min(a.length, 0.08 * RATE);
  let spitze = 1e-9;
  for (let n = 0; n < a.length; n++) { a[n] *= Math.min(1, n / ein) * Math.min(1, (a.length - 1 - n) / aus); spitze = Math.max(spitze, Math.abs(a[n])); }
  for (let n = 0; n < a.length; n++) a[n] /= spitze;
  return a;
}

/** Filzige Hämmer: wenig Obertöne, weicher Anschlag, langer Ausklang */
function klavier(ton: number): Float32Array {
  const f = frequenz(ton), lang = Math.min(4.4, 1.4 + (96 - ton) * 0.055), hell = Math.max(0.3, 0.95 - ton / 120), saiten: Parameters<typeof teiltoene>[1] = [];
  // Zwei leicht verstimmte Saiten, steife Saiten machen hohe Teiltöne etwas zu hoch.
  for (let n = 1; n <= 9; n++) for (const v of [-0.35, 0.45]) saiten.push({ f: f * n * Math.sqrt(1 + 0.00035 * n * n) * 2 ** (v / 1200), laut: Math.sin(Math.PI * n * 0.12) * Math.exp(-n * 0.34 / hell) / n ** 0.4, klingt: lang * 0.5 / (1 + 0.34 * (n - 1)) });
  return fertig(mische(teiltoene(lang, saiten), rauschen(0.05, ton, t => Math.exp(-t * 130), 0.12, 0.02), 0.16), 0.007);
}
/** Weiche Schlägel: Der helle vierte Teilton ist nur zu ahnen. */
function vibraphon(ton: number): Float32Array {
  const f = frequenz(ton), a = teiltoene(3.4, [{ f, laut: 1, klingt: 1.35 }, { f: f * 4, laut: 0.09, klingt: 0.22 }, { f: f * 1.003, laut: 0.12, klingt: 1.1 }]);
  // Die Klappen über den Röhren drehen sich etwa viermal in der Sekunde.
  for (let n = 0; n < a.length; n++) a[n] *= 0.9 + 0.1 * Math.sin(2 * Math.PI * 3.9 * n / RATE);
  return fertig(a, 0.006);
}
/** Gezupfte Saite nach Karplus und Strong. `weich` sagt, wie dumpf der Finger zupft, `haelt`, wie lange die Saite schwingt. */
function saite(ton: number, sekunden: number, weich: number, haelt: number): Float32Array {
  const f = frequenz(ton), periode = RATE / f, puffer = Math.floor(periode - 0.5), rest = periode - 0.5 - puffer, w = wuerfelAb(ton), ring = new Float32Array(puffer + 2), aus = new Float32Array(Math.ceil(sekunden * RATE));
  let glatt = 0;
  for (let n = 0; n < ring.length; n++) { glatt += (w() * 2 - 1 - glatt) * weich; ring[n] = glatt; }
  const mitte = ring.reduce((n, x) => n + x, 0) / ring.length;
  for (let n = 0; n < ring.length; n++) ring[n] -= mitte;
  let alt = 0;
  for (let n = 0, i = 0; n < aus.length; n++, i = (i + 1) % ring.length) {
    // Zwei Nachbarn mischen heißt: Höhen verklingen zuerst. Der Bruchteil stimmt die Saite genau.
    const x = ring[(i + 1) % ring.length], y = ring[(i + 2) % ring.length], z = x * rest + y * (1 - rest);
    aus[n] = ring[i];
    ring[i] = (z * 0.5 + alt * 0.5) * haelt;
    alt = z;
  }
  return aus;
}
/** Kontrabass: Saite und Bauch */
function bass(ton: number): Float32Array {
  const f = frequenz(ton), aus = mische(saite(ton, 1.9, 0.16, 0.9965), teiltoene(1.9, [{ f, laut: 0.16, klingt: 0.42 }, { f: f * 2, laut: 0.05, klingt: 0.25 }]));
  return fertig(mische(aus, rauschen(0.04, ton + 7, t => Math.exp(-t * 120), 0.12), 0.07), 0.006);
}
/** Gitarre mit Darmsaiten, mit der Fingerkuppe gezupft */
function gitarre(ton: number): Float32Array {
  const f = frequenz(ton);
  return fertig(mische(saite(ton, 2.6, 0.2, 0.9985), teiltoene(2.6, [{ f, laut: 0.12, klingt: 0.5 }])), 0.01);
}
function pauke(ton: number): Float32Array {
  const f = frequenz(ton);
  return fertig(mische(teiltoene(2.2, [[1, 1, 0.6], [1.5, 0.55, 0.45], [1.99, 0.36, 0.34], [2.44, 0.2, 0.22], [2.9, 0.1, 0.16]].map(([n, laut, klingt]) => ({ f: f * n, laut, klingt }))), rauschen(0.12, 3, t => Math.exp(-t * 45), 0.1), 1.2), 0.004);
}
function becken(): Float32Array {
  const w = wuerfelAb(11), metall = Array.from({ length: 34 }, () => { const f = 2300 + w() ** 1.6 * 9000; return { f, laut: 0.4 + w() * 0.6, klingt: 0.12 + w() * 0.5 }; });
  return fertig(mische(teiltoene(1.4, metall), rauschen(0.5, 12, t => Math.exp(-t * 14), 0.9, 0.5), 2.2), 0.001);
}
const FEST: Record<Exclude<Probe, 'klavier' | 'vibraphon' | 'gitarre' | 'bass' | 'pauke'>, () => Float32Array> = {
  becken,
  besen: () => fertig(rauschen(0.22, 21, t => Math.exp(-t * 30), 0.3, 0.08), 0.006),
  wisch: () => fertig(rauschen(0.72, 22, t => Math.sin(Math.PI * Math.min(1, t / 0.7)) ** 1.6, 0.28, 0.1), 0.05),
};
export function probe(art: Probe, ton: number): Float32Array {
  return art === 'klavier' ? klavier(ton) : art === 'vibraphon' ? vibraphon(ton) : art === 'gitarre' ? gitarre(ton) : art === 'bass' ? bass(ton) : art === 'pauke' ? pauke(ton) : FEST[art]();
}
/** Nur jeder dritte Ton wird gerechnet, die Nachbarn laufen ein wenig schneller oder langsamer. */
export const stuetzton = (art: Probe, ton: number): number => art in FEST ? 0 : Math.round(ton / 3) * 3;
