import type { Flagge, Zeichen } from '../schnittstelle';

/** Malt eine Flagge in das Rechteck (x, y, w, h). Alles entsteht aus einfachen Formen. */
export function zeichneFlagge(c: CanvasRenderingContext2D, f: Flagge, x: number, y: number, w: number, h: number): void {
  const [a, b, d] = f.farben, fl = (farbe: string, ...punkte: [number, number][]) => { c.fillStyle = farbe; c.beginPath(); punkte.forEach(([px, py], i) => i ? c.lineTo(px * w, py * h) : c.moveTo(px * w, py * h)); c.closePath(); c.fill(); };
  const recht = (farbe: string, x0: number, y0: number, x1: number, y1: number) => fl(farbe, [x0, y0], [x1, y0], [x1, y1], [x0, y1]);
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.translate(x, y);
  let ort: [number, number, number] = [0.5, 0.5, 0.27], zeichenfarbe = d;
  switch (f.muster) {
    case 'quer': recht(a, 0, 0, 1, 1); recht(b, 0, 0.27, 1, 0.73); recht(d, 0, 0.73, 1, 1); zeichenfarbe = kontrast(b, a, d); ort = [0.5, 0.5, 0.2]; break;
    case 'laengs': recht(a, 0, 0, 1, 1); recht(b, 0.33, 0, 0.67, 1); recht(d, 0.67, 0, 1, 1); zeichenfarbe = kontrast(b, a, d); ort = [0.5, 0.5, 0.22]; break;
    case 'zwei': recht(a, 0, 0, 1, 0.5); recht(b, 0, 0.5, 1, 1); zeichenfarbe = kontrast(a, b, d); ort = [0.5, 0.5, 0.24]; break;
    case 'doppelkreuz':
      recht(a, 0, 0, 1, 1);
      for (const [ton, s] of [[b, 0.11], [d, 0.045]] as const) { fl(ton, [0, 0], [s, 0], [1, 1 - s], [1, 1], [1 - s, 1], [0, s]); fl(ton, [1, 0], [1, s], [s, 1], [0, 1], [0, 1 - s], [1 - s, 0]); }
      recht(b, 0.4, 0, 0.6, 1); recht(b, 0, 0.34, 1, 0.66); recht(d, 0.44, 0, 0.56, 1); recht(d, 0, 0.4, 1, 0.6); zeichenfarbe = b; ort = [0.5, 0.5, 0.2]; break;
    case 'keil': recht(a, 0, 0, 1, 0.5); recht(b, 0, 0.5, 1, 1); fl(d, [0, 0], [0.5, 0.5], [0, 1]); zeichenfarbe = kontrast(d, b, a); ort = [0.17, 0.5, 0.2]; break;
    case 'kreuz': recht(a, 0, 0, 1, 1); recht(b, 0.28, 0, 0.48, 1); recht(b, 0, 0.36, 1, 0.64); recht(d, 0.335, 0, 0.425, 1); recht(d, 0, 0.435, 1, 0.565); zeichenfarbe = b; ort = [0.74, 0.18, 0.13]; break;
    case 'schraeg': recht(a, 0, 0, 1, 1); fl(b, [0, 1], [0, 0.55], [0.62, 0], [1, 0], [1, 0.12], [0.36, 1]); fl(d, [0, 0.86], [0, 0.7], [0.78, 0], [0.92, 0]); zeichenfarbe = d; ort = [0.78, 0.68, 0.22]; break;
    case 'viertel': recht(a, 0, 0, 1, 1); recht(b, 0.5, 0, 1, 0.5); recht(b, 0, 0.5, 0.5, 1); zeichenfarbe = d; ort = [0.5, 0.5, 0.26]; break;
    case 'scheibe': recht(a, 0, 0, 1, 1); c.fillStyle = b; c.beginPath(); c.arc(w * 0.5, h * 0.5, h * 0.34, 0, 7); c.fill(); zeichenfarbe = d; ort = [0.5, 0.5, 0.22]; break;
    case 'rand': recht(a, 0, 0, 1, 1); recht(b, 0.11, 0.17, 0.89, 0.83); zeichenfarbe = d; ort = [0.5, 0.5, 0.23]; break;
  }
  if (f.zeichen !== 'keins') { c.translate(ort[0] * w, ort[1] * h); c.scale(ort[2] * h, ort[2] * h); c.fillStyle = c.strokeStyle = f.ton ?? zeichenfarbe; zeichne(c, f.zeichen); }
  c.restore();
}

const hell = (f: string): number => { const n = parseInt(f.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11); };
/** Die Farbe, die sich auf `grund` am besten abhebt */
const kontrast = (grund: string, ...andere: string[]): string => andere.sort((p, q) => Math.abs(hell(q) - hell(grund)) - Math.abs(hell(p) - hell(grund)))[0];

/** Zeichen im Kreis mit Radius 1 um (0,0) */
function zeichne(c: CanvasRenderingContext2D, z: Zeichen): void {
  const zug = (...p: [number, number][]) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
  c.lineCap = 'round'; c.lineJoin = 'round';
  switch (z) {
    case 'stern': zug(...Array.from({ length: 10 }, (_, i): [number, number] => { const r = i % 2 ? 0.42 : 1.05, w = i * Math.PI / 5 - Math.PI / 2; return [Math.cos(w) * r, Math.sin(w) * r]; })); break;
    case 'falke':
      zug([0, -0.55], [0.18, -0.3], [1.15, -0.75], [0.95, -0.1], [0.62, 0.12], [0.24, 0.2], [0.34, 0.95], [0, 0.72], [-0.34, 0.95], [-0.24, 0.2], [-0.62, 0.12], [-0.95, -0.1], [-1.15, -0.75], [-0.18, -0.3]);
      c.beginPath(); c.arc(0, -0.62, 0.2, 0, 7); c.fill(); break;
    case 'rad':
      for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * Math.PI / 4); c.fillRect(-0.17, -1.05, 0.34, 0.4); c.restore(); }
      c.beginPath(); c.arc(0, 0, 0.78, 0, 7); c.arc(0, 0, 0.34, 0, 7, true); c.fill('evenodd'); break;
    case 'aehre':
      c.lineWidth = 0.13; c.beginPath(); c.moveTo(0, 1.05); c.lineTo(0, -0.8); c.stroke();
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 0.3, -0.62 + i * 0.36, 0.15, 0.32, s * 0.6, 0, 7); c.fill(); }
      c.beginPath(); c.ellipse(0, -0.92, 0.14, 0.26, 0, 0, 7); c.fill(); break;
    case 'anker':
      c.lineWidth = 0.22; c.beginPath(); c.moveTo(0, -0.55); c.lineTo(0, 0.9); c.moveTo(-0.45, -0.25); c.lineTo(0.45, -0.25); c.stroke();
      c.beginPath(); c.arc(0, 0.1, 0.82, 0.25, Math.PI - 0.25); c.stroke(); c.beginPath(); c.arc(0, -0.76, 0.2, 0, 7); c.stroke(); break;
    case 'turm': zug([-0.5, 1], [-0.4, -0.45], [-0.62, -0.45], [-0.62, -1], [-0.32, -1], [-0.32, -0.75], [-0.15, -0.75], [-0.15, -1], [0.15, -1], [0.15, -0.75], [0.32, -0.75], [0.32, -1], [0.62, -1], [0.62, -0.45], [0.4, -0.45], [0.5, 1]); break;
    case 'berg': zug([-1.1, 0.8], [-0.35, -0.75], [0.05, 0], [0.35, -0.4], [1.1, 0.8]); break;
    case 'sonne':
      c.beginPath(); c.arc(0, 0, 0.5, 0, 7); c.fill();
      for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * Math.PI / 6); zug([-0.12, -0.6], [0, -1.08], [0.12, -0.6]); c.restore(); } break;
    case 'baum': c.fillRect(-0.12, 0.3, 0.24, 0.75); for (const [x, y, r] of [[0, -0.5, 0.52], [-0.45, 0, 0.42], [0.45, 0, 0.42]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } break;
    case 'kreuz': c.fillRect(-0.32, -1, 0.64, 2); c.fillRect(-1, -0.32, 2, 0.64); break;
    case 'tropfen': c.beginPath(); c.moveTo(0, -1.05); c.bezierCurveTo(0.35, -0.4, 0.72, 0, 0.72, 0.38); c.arc(0, 0.38, 0.72, 0, Math.PI); c.bezierCurveTo(-0.72, 0, -0.35, -0.4, 0, -1.05); c.fill(); break;
    case 'keins': break;
  }
}
