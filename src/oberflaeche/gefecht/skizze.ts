import type { Besprechungsansicht, Punkt, Seite, Stadtansicht, Stadtzustand, Truppenart } from '../../schlachtsicht';
import { ARTBILD, FARBE } from './zeichen';

const PAPIER = '#e4d8b6', TINTE = '#2b2a24', GRUEN = 'rgba(120,138,72,0.4)', SCHRIFT = 'Bahnschrift, "DIN Alternate", "Arial Narrow", Arial, sans-serif';
type C = CanvasRenderingContext2D;

/** Die eigenen Leute stehen auf jeder Skizze unten, so wie im Bild. Für den Angreifer ist der Plan deshalb umgedreht. */
export const blickVon = (stadt: Pick<Stadtansicht, 'breite' | 'hoehe'>, wir: Seite) => ([x, y]: Punkt): Punkt => wir ? [x, y] : [stadt.breite - 1 - x, stadt.hoehe - 1 - y];

/** Malt den Stadtplan in Feldern, Feld 0 beginnt bei -0,5. `lage` sagt, wohin ein Punkt der Regeln kommt. */
export function maleStadt(c: C, stadt: Stadtansicht, lage: (p: Punkt) => Punkt, zustand?: Stadtzustand): void {
  const { breite: b, hoehe: h, zeilen } = stadt, zeichen = (x: number, y: number): string => zeilen[y]?.[x] ?? '', kasten = (x: number, y: number, w: number, t: number): [number, number, number, number] => { const [ax, ay] = lage([x, y]), [ex, ey] = lage([x + w - 1, y + t - 1]); return [Math.min(ax, ex) - 0.5, Math.min(ay, ey) - 0.5, w, t]; };
  c.fillStyle = PAPIER; c.fillRect(-0.5, -0.5, b, h);
  const ufer = new Path2D(), nass = (x: number, y: number): boolean => zeichen(x, y) === '~' || zeichen(x, y) === '=';
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
    const z = zeichen(x, y), [kx, ky] = kasten(x, y, 1, 1);
    if (z === '~') { c.fillStyle = '#9dbdb9'; c.fillRect(kx - 0.02, ky - 0.02, 1.04, 1.04); }
    if (z === ':' || z === 'r') { c.fillStyle = GRUEN; c.fillRect(kx, ky, 1, 1); }
    if (z === '+') { c.fillStyle = 'rgba(84,60,40,0.4)'; c.fillRect(kx, ky + 0.3, 1, 0.14); c.fillRect(kx, ky + 0.6, 1, 0.14); c.fillRect(kx + 0.42, ky + 0.15, 0.16, 0.75); }
    if (nass(x, y)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (zeichen(x + dx, y + dy) && !nass(x + dx, y + dy)) { const [mx, my] = lage([x + dx / 2, y + dy / 2]); if (dx) { ufer.moveTo(mx, my - 0.5); ufer.lineTo(mx, my + 0.5); } else { ufer.moveTo(mx - 0.5, my); ufer.lineTo(mx + 0.5, my); } }
  }
  c.strokeStyle = '#3f6a74'; c.lineWidth = 0.2; c.stroke(ufer);
  c.lineWidth = 0.1; c.strokeStyle = 'rgba(84,60,40,0.7)';
  for (const f of stadt.haeuser) { const k = kasten(f.x, f.y, f.breit, f.tief), stufe = zustand?.haeuser[f.nr] ?? 0; c.fillStyle = f.zeichen === 'k' ? 'rgba(96,66,40,0.72)' : stufe === 2 ? 'rgba(60,50,40,0.18)' : 'rgba(126,92,62,0.42)'; c.fillRect(...k); if (stufe !== 2) c.strokeRect(...k); }
  if (zustand?.bruecke === 'weg') return;
  c.strokeStyle = TINTE; c.lineWidth = 0.28;
  const xs = stadt.bruecke.map(f => f % b), ys = stadt.bruecke.map(f => Math.floor(f / b)), [kx, ky, kw, kh] = kasten(Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1);
  c.beginPath(); for (const x of [kx, kx + kw]) { c.moveTo(x, ky - 0.4); c.lineTo(x, ky + kh + 0.4); } c.stroke();
}
export function maleBarrikade(c: C, [x, y]: Punkt, breit: number, farbe = TINTE): void {
  c.strokeStyle = farbe; c.lineWidth = 0.34; c.lineCap = 'round';
  for (let i = -breit; i <= breit; i += 0.9) { c.beginPath(); c.moveTo(x + i - 0.45, y + 0.5); c.lineTo(x + i + 0.45, y - 0.5); c.moveTo(x + i - 0.45, y - 0.5); c.lineTo(x + i + 0.45, y + 0.5); c.stroke(); }
}
/** Zeichen der Waffengattung in einem blauen Quadrat, `g` Felder breit */
export function maleTruppe(c: C, art: Truppenart, [x, y]: Punkt, g: number, farbe = FARBE.wirTinte): void {
  c.fillStyle = farbe; c.fillRect(x - g / 2, y - g * 0.4, g, g * 0.8);
  c.save(); c.translate(x - g * 0.42, y - g * 0.33); c.scale(g * 0.84 / 24, g * 0.84 / 24); c.fillStyle = '#fff8e6'; c.fill(new Path2D(ARTBILD[art]), 'evenodd'); c.restore();
}
/** Schrift mit einem Rand aus Papier, damit sie über Häusern lesbar bleibt */
function schreibe(c: C, text: string, [x, y]: Punkt, g: number, farbe = TINTE, breite = 60): void {
  c.font = `700 ${g}px ${SCHRIFT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const halb = c.measureText(text).width / 2 + 0.6; x = Math.max(halb - 0.5, Math.min(breite - 0.5 - halb, x));
  c.strokeStyle = 'rgba(236,225,196,0.94)'; c.lineWidth = g * 0.36; c.strokeText(text, x, y); c.fillStyle = farbe; c.fillText(text, x, y);
}

/** Skizze zur Lagebesprechung: die Stadt, die eigenen Leute und die Pfeile des Generals */
export function malePlan(l: HTMLCanvasElement, stadt: Stadtansicht, wir: Seite, plan: Besprechungsansicht['plan'], leute: readonly { art: Truppenart; name: string; ort: Punkt }[], zustand: Stadtzustand): void {
  const mass = 20, c = l.getContext('2d')!, lage = blickVon(stadt, wir);
  l.width = stadt.breite * mass; l.height = stadt.hoehe * mass;
  c.scale(mass, mass); c.translate(0.5, 0.5);
  maleStadt(c, stadt, lage, zustand);
  for (const b of zustand.barrikaden) { const { felder } = stadt.stellen[b.stelle]; maleBarrikade(c, lage([felder.reduce((n, p) => n + p[0], 0) / felder.length, felder.reduce((n, p) => n + p[1], 0) / felder.length]), Math.max(0.6, felder.length / 2)); }
  c.lineCap = c.lineJoin = 'round';
  plan.pfeile.forEach((p, i) => {
    const punkte = p.punkte.map(lage);
    if (p.haelt) punkte.shift();
    /* Zwei Trupps auf demselben Weg liegen nebeneinander statt übereinander. */
    const wege = punkte.map(([x, y]): Punkt => [x + (i - (plan.pfeile.length - 1) / 2) * 0.7, y]), [a, z] = wege.slice(-2);
    if (wege.length > 1) {
      c.strokeStyle = c.fillStyle = FARBE.wirTinte; c.lineWidth = p.haelt ? 0.35 : 0.85; c.setLineDash(p.haelt ? [0.7, 0.9] : []);
      c.beginPath(); c.moveTo(...wege[0]); for (let n = 1; n < wege.length - 1; n++) c.arcTo(...wege[n], ...wege[n + 1], 2.5); c.lineTo(...z); c.stroke(); c.setLineDash([]);
      c.save(); c.translate(...z); c.rotate(Math.atan2(z[1] - a[1], z[0] - a[0])); const g = p.haelt ? 0.6 : 1.1; c.beginPath(); c.moveTo(1.9 * g, 0); c.lineTo(-0.5 * g, -1.3 * g); c.lineTo(-0.5 * g, 1.3 * g); c.closePath(); c.fill(); c.restore();
    }
  });
  const namen: Kasten[] = [], orte = leute.map(v => lage(v.ort));
  /* Namen der Viertel weichen den eigenen Leuten und den Pfeilspitzen aus. */
  const spitzen = [...orte, ...plan.pfeile.map(p => lage(p.punkte.at(-1)!))];
  for (const v of stadt.viertel) {
    const [x, y] = lage(v.mitte), b = v.name.length * 1.25 + 2, frei = [0, -3.5, 3.5, -6, 6].map((d): Punkt => [x, y + d]).find(p => !spitzen.some(o => Math.abs(o[0] - p[0]) < b / 2 + 1.5 && Math.abs(o[1] - p[1]) < 2.8)) ?? [x, y];
    namen.push([...frei, b]); schreibe(c, v.name.toUpperCase(), frei, 1.7, 'rgba(43,42,36,0.85)', stadt.breite);
  }
  for (const v of leute) maleTruppe(c, v.art, lage(v.ort), 3);
  for (const v of leute) {
    const [x, y] = lage(v.ort), b = v.name.length * 0.75, platz = ([[x, y + 2.2], [x, y - 2.2], [x + 2 + b / 2, y], [x - 2 - b / 2, y]] as Punkt[]).find(p => !namen.some(n => Math.abs(n[0] - p[0]) < (n[2] + b) / 2 && Math.abs(n[1] - p[1]) < 1.5) && !leute.some(o => { const q = lage(o.ort); return o !== v && Math.abs(q[0] - p[0]) < 1.5 + b / 2 && Math.abs(q[1] - p[1]) < 1.9; })) ?? [x, y + 2.2];
    namen.push([platz[0], platz[1], b]);
    schreibe(c, v.name, platz, 1.4, FARBE.wirTinte, stadt.breite);
  }
}
type Kasten = [number, number, number];
