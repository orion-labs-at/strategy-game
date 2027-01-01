import { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, SRGBColorSpace, type Material } from 'three';
import type { Punkt, Stadtbild } from '../../schlachtsicht';
import { Modell } from '../modell';
import { streu } from '../relief';
import { FELD, uferkanten, type Grundriss } from './stadtbild';

export const WASSER = -0.3;
/** Wie weit der Grund des Wassers und der Tisch unter der Straße liegen */
export const TIEFE = 0.7, TISCH = -1.7;
const GEHWEG = '#c0b49b', HAUS = 'habfkt';

const bildstoff = (l: HTMLCanvasElement): CanvasTexture => { const t = new CanvasTexture(l); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; };
export function leinwand(breite: number, hoehe: number): [HTMLCanvasElement, CanvasRenderingContext2D] { const l = document.createElement('canvas'); l.width = breite; l.height = hoehe; return [l, l.getContext('2d')!]; }

/** Der Boden als ein einziges Bild, im geraden Raster gemalt: ein Feld ist 1 breit. Gebogen wird erst die Form darunter. */
export function bodenbild(g: Grundriss, bild: Stadtbild, ids: readonly string[], punkte: number): HTMLCanvasElement {
  const { stadt } = g, b = stadt.breite, h = stadt.hoehe, [l, c] = leinwand(b * punkte, h * punkte); c.scale(punkte, punkte);
  const alle = (f: (z: string, x: number, y: number) => void): void => stadt.zeilen.forEach((zeile, y) => [...zeile].forEach((z, x) => f(z, x, y)));
  const viertel = new Array<string>(b * h).fill(ids[0]); stadt.viertel.forEach(v => v.felder.forEach(f => { viertel[f] = ids[v.nr]; }));
  const linie = (p: readonly Punkt[], w: number, f: string): void => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x + 0.5, y + 0.5)); c.stroke(); };
  c.lineCap = c.lineJoin = 'round';
  alle((_, x, y) => { c.fillStyle = bild.viertel[viertel[y * b + x]].pflaster; c.fillRect(x, y, 1.02, 1.02); });
  // Fahrbahnen mit Bordstein, dann Gleise der Straßenbahn
  for (const s of bild.strassen) linie(s.punkte, s.breit + 0.12, '#b3a78f'); for (const s of bild.strassen) linie(s.punkte, s.breit, '#8f8676');
  for (const s of bild.strassen) if (s.bahn) for (const d of [-0.16, 0.16]) { const quer = s.punkte[0][0] === s.punkte[s.punkte.length - 1][0]; linie(s.punkte.map(([x, y]): Punkt => quer ? [x + d, y] : [x, y + d]), 0.055, '#5f584d'); }
  // Gehwege um alles, was gebaut ist, darüber der eigene Grund
  const rund = (x: number, y: number, um: number): void => { c.beginPath(); c.roundRect(x - um, y - um, 1 + 2 * um, 1 + 2 * um, um); c.fill(); };
  c.fillStyle = '#a89c85'; alle((z, x, y) => { if (HAUS.includes(z) && z !== 't') rund(x, y, 0.27); }); c.fillStyle = GEHWEG; alle((z, x, y) => { if (HAUS.includes(z) && z !== 't') rund(x, y, 0.23); });
  // Höfe, Parks und Wiesen: zusammenhängende Flächen, kleine sind Höfe
  const gesehen = new Set<number>();
  alle((z, x0, y0) => {
    if (!':r'.includes(z) || gesehen.has(y0 * b + x0)) return;
    const flaeche: Punkt[] = [], offen: Punkt[] = [[x0, y0]]; gesehen.add(y0 * b + x0);
    while (offen.length) { const [x, y] = offen.pop()!; flaeche.push([x, y]); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const f = (y + j) * b + x + i; if (':r'.includes(g.zeichen(x + i, y + j) || '-') && !gesehen.has(f)) { gesehen.add(f); offen.push([x + i, y + j]); } } }
    const hof = flaeche.length < 24, stil = bild.viertel[viertel[y0 * b + x0]];
    c.fillStyle = hof ? stil.hof : '#8d9f5d'; for (const [x, y] of flaeche) c.fillRect(x - 0.02, y - 0.02, 1.04, 1.04);
    const mx = flaeche.reduce((s, p) => s + p[0], 0) / flaeche.length + 0.5, my = flaeche.reduce((s, p) => s + p[1], 0) / flaeche.length + 0.5;
    if (hof) { if (flaeche.length > 3) { c.fillStyle = 'rgba(112,134,70,0.7)'; c.beginPath(); c.ellipse(mx, my, Math.sqrt(flaeche.length) * 0.33, Math.sqrt(flaeche.length) * 0.24, 0.3, 0, 7); c.fill(); } return; }
    // Wege im Park: ein Kreis und Strahlen, abgeschnitten am Rand des Parks
    c.save(); c.beginPath(); for (const [x, y] of flaeche) c.rect(x, y, 1, 1); c.clip();
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.35; linie([[mx - 0.5, my - 0.5], [mx - 0.5 + Math.cos(a) * 14, my - 0.5 + Math.sin(a) * 14]], 0.3, '#c9b98f'); }
    c.fillStyle = '#c9b98f'; c.beginPath(); c.arc(mx, my, 1.1, 0, 7); c.fill(); for (let i = 0; i < flaeche.length * 3; i++) { const [x, y] = flaeche[i % flaeche.length], u = x + streu(x, y, i), v = y + streu(y, x, i); c.fillStyle = i % 2 ? 'rgba(170,184,96,0.25)' : 'rgba(84,104,52,0.22)'; c.beginPath(); c.arc(u, v, 0.18 + 0.3 * streu(i, 3, 3), 0, 7); c.fill(); }
    c.restore();
  });
  // Unter Bahnhof, Fabriken und Wahrzeichen dunkler Grund, damit an den Wänden nichts leuchtet
  alle((z, x, y) => { if ('bfk'.includes(z)) { c.fillStyle = z === 'k' ? '#b5a88d' : '#968a75'; c.fillRect(x, y, 1.01, 1.01); } });
  // Gleise: Schotter, Schwellen, Schienen
  stadt.zeilen.forEach((zeile, y) => { const a = zeile.indexOf('+'), e = zeile.lastIndexOf('+') + 1; if (a < 0) return; c.fillStyle = '#7d7466'; c.fillRect(a, y + 0.14, e - a, 0.72); c.fillStyle = '#5b4a3a'; for (let x = a + 0.05; x < e; x += 0.23) c.fillRect(x, y + 0.24, 0.1, 0.52); for (const d of [0.37, 0.63]) { c.fillStyle = '#4c443a'; c.fillRect(a, y + d - 0.01, e - a, 0.06); c.fillStyle = '#cfcdc6'; c.fillRect(a, y + d - 0.02, e - a, 0.035); } });
  // Körnung: Pflaster ist nie einfarbig. Fugen, Flecken, Schatten der Dachrinnen
  for (let i = 0; i < b * h * 20; i++) { const x = streu(i, 1, 1) * b, y = streu(i, 2, 2) * h, k = 0.045 + streu(i, 3, 3) * 0.09; c.fillStyle = streu(i, 4, 4) > 0.5 ? 'rgba(255,244,214,0.11)' : 'rgba(58,48,36,0.11)'; c.fillRect(x, y, k, k * 0.7); }
  for (let i = 0; i < 320; i++) { const x = streu(i, 5, 1) * b, y = streu(i, 6, 2) * h, r = 1 + streu(i, 7, 3) * 3.4, v = c.createRadialGradient(x, y, 0, x, y, r), f = streu(i, 8, 4) > 0.5 ? '255,240,205' : '70,58,42'; v.addColorStop(0, `rgba(${f},0.1)`); v.addColorStop(1, `rgba(${f},0)`); c.fillStyle = v; c.fillRect(x - r, y - r, r * 2, r * 2); }
  return l;
}

/** Das Land, Feld für Feld verbogen, mit offenem Wasser */
export function landform(g: Grundriss): BufferGeometry {
  const pos: number[] = [], uv: number[] = [], { breite: b, hoehe: h } = g.stadt;
  g.stadt.zeilen.forEach((zeile, y) => [...zeile].forEach((z, x) => { if ('~='.includes(z)) return; for (const [i, j] of [[0, 1], [1, 1], [1, 0], [0, 1], [1, 0], [0, 0]]) { const [X, Z] = g.biege((x + i) * FELD, (y + j) * FELD); pos.push(X, 0, Z); uv.push((x + i) / b, 1 - (y + j) / h); } }));
  const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); geo.setAttribute('normal', new BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  return geo;
}
export function land(l: HTMLCanvasElement, g: Grundriss, stoff: MeshStandardMaterial): Mesh { stoff.map = bildstoff(l); const m = new Mesh(landform(g), stoff); m.receiveShadow = true; return m; }

/** Verbiegt ein fertiges Modell, das in Feldern des geraden Rasters gebaut ist. */
function gebogen(m: Modell, g: Grundriss): BufferGeometry { const geo = m.geometrie(), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const [x, z] = g.biege(p.getX(i), p.getZ(i)); p.setXYZ(i, x, p.getY(i), z); } geo.computeVertexNormals(); geo.computeBoundingSphere(); return geo; }
/** Kaimauern und die Schnittkante des Modells: Die Stadt liegt wie ein Planspiel auf dem Kartentisch. */
export function ufer(g: Grundriss): BufferGeometry {
  const m = new Modell(), { B, T } = g, { breite: b, hoehe: h } = g.stadt;
  for (const { a, b: e, land: [dx, dy] } of uferkanten(g)) {
    const mx = (a[0] + e[0]) / 2 * FELD, mz = (a[1] + e[1]) / 2 * FELD, quer = dx !== 0, L = FELD * 1.001;
    m.quader(mx - dx * 0.03, -TIEFE, mz - dy * 0.03, quer ? 0.06 : L, TIEFE, quer ? L : 0.06, '#a4967c', '#cfc4ac').quader(mx + dx * 0.02, -0.02, mz + dy * 0.02, quer ? 0.13 : L, 0.05, quer ? L : 0.13, '#cdc1a8', '#d9cfb8');
    m.quader(mx - dx * 0.065, WASSER - 0.05, mz - dy * 0.065, quer ? 0.02 : L, 0.09, quer ? L : 0.02, '#6f6a52');
  }
  const s = ['#a2967f', '#8a6c49', '#6d543a', '#554639'], y = [0, -0.16, -0.6, -1.2, TISCH], nass = (x: number, z: number): boolean => '~='.includes(g.zeichen(x, z) || '-');
  const rand = (n: number, zelle: (i: number) => Punkt, p: (i: number) => Punkt): void => { for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const [x, z] = zelle(i), o = nass(x, z) ? Math.min(y[k], -TIEFE) : y[k], u = y[k + 1]; if (u >= o) continue; const [ax, az] = p(i), [ex, ez] = p(i + 1); m.flaeche([ax, u, az], [ex, u, ez], [ex, o, ez], [ax, o, az], s[k]); } };
  rand(b, i => [i, h - 1], i => [i * FELD, T]); rand(h, i => [b - 1, h - 1 - i], i => [B, T - i * FELD]); rand(b, i => [b - 1 - i, 0], i => [B - i * FELD, 0]); rand(h, i => [0, i], i => [0, i * FELD]);
  g.stadt.zeilen.forEach((zeile, z) => [...zeile].forEach((c, x) => { if (nass(x, z) && c) m.flaeche([x * FELD, -TIEFE, (z + 1) * FELD], [(x + 1) * FELD, -TIEFE, (z + 1) * FELD], [(x + 1) * FELD, -TIEFE, z * FELD], [x * FELD, -TIEFE, z * FELD], '#4a6058'); }));
  return gebogen(m, g);
}
/** Wasserfläche. Jeder Punkt weiß, wie weit das Ufer weg ist, daraus werden Schaum und Tiefe. */
export function wasserform(g: Grundriss): BufferGeometry {
  const pos: number[] = [], nah: number[] = [], kanten = uferkanten(g), n = 3;
  const weit = (x: number, y: number): number => kanten.reduce((d, k) => Math.min(d, Math.hypot(x - Math.min(k.b[0], Math.max(k.a[0], x)), y - Math.min(k.b[1], Math.max(k.a[1], y)))), 9) * FELD;
  g.stadt.zeilen.forEach((zeile, y) => [...zeile].forEach((z, x) => { if (!'~='.includes(z)) return; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const [a, b] of [[0, 1], [1, 1], [1, 0], [0, 1], [1, 0], [0, 0]]) { const u = x + (i + a) / n, v = y + (j + b) / n, [X, Z] = g.biege(u * FELD, v * FELD); pos.push(X, WASSER, Z); nah.push(weit(u, v)); } }));
  const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('nah', new BufferAttribute(new Float32Array(nah), 1)); return geo;
}
export function wasserstoff(uhr: { value: number }): ShaderMaterial {
  return new ShaderMaterial({ uniforms: { uUhr: uhr }, vertexShader: 'attribute float nah; varying float vNah; varying vec2 vP; void main(){ vNah=nah; vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float uUhr; varying float vNah; varying vec2 vP;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float r2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      void main(){ float t=uUhr;
        float w=r2(vP*vec2(1.6,4.2)+vec2(-t*0.35,t*0.08))*0.6+r2(vP*vec2(3.6,9.0)+vec2(-t*0.6,-t*0.1))*0.4;
        vec3 c=mix(vec3(0.17,0.39,0.41),vec3(0.055,0.2,0.27),smoothstep(0.0,0.95,vNah));
        c+=smoothstep(0.55,0.95,w)*vec3(0.09,0.13,0.125); c+=smoothstep(0.84,0.9,r2(vP*vec2(4.0,15.0)+vec2(-t*0.7,0.0)))*0.07; c-=smoothstep(0.42,0.2,w)*0.02;
        c=mix(c,vec3(0.72,0.8,0.76),smoothstep(0.15+0.05*w,0.05,vNah)*0.5);
        gl_FragColor=vec4(c,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}

/** Das Modell steht auf einem alten Stadtplan. Straßen, Fluss und Gleise laufen dort als Zeichnung weiter. `male` malt statt des Stadtplans eine andere Karte darunter. */
export function kartenpapier(g: Grundriss, male?: (c: CanvasRenderingContext2D, rahmen: readonly [number, number, number, number]) => void): Mesh<PlaneGeometry, Material> {
  const W = 78, H = 62, { B, T } = g, k = 26, [l, c] = leinwand(W * k, H * k); c.scale(k, k);
  c.fillStyle = '#b5a881'; c.fillRect(0, 0, W, H); c.translate((W - B) / 2, (H - T) / 2);
  const x0 = -(W - B) / 2, z0 = -(H - T) / 2, X = x0 + W, Z = z0 + H, linie = (p: number[][], w: number, f: string): void => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); p.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](x, z)); c.stroke(); };
  if (male) male(c, [x0, z0, W, H]); else {
    c.lineJoin = c.lineCap = 'round';
    // Wo Wasser den linken Rand trifft, fließt es als Zeichnung weiter.
    const nass = g.stadt.zeilen.map((z, y) => z[0] === '~' ? y : -1).filter(y => y >= 0), mitte = nass.length ? (nass[0] + nass[nass.length - 1] + 1) / 2 * FELD : -99, breit = nass.length * FELD, bogen = (x: number): number => mitte + 2.2 * Math.sin(x / 5.2) * Math.min(1, -x / 6);
    const fluss = Array.from({ length: 40 }, (_, i) => { const x = x0 + i * (-x0 + 0.5) / 39; return [x, bogen(Math.min(0, x))]; });
    if (nass.length) { linie(fluss, breit + 0.3, '#5d8790'); linie(fluss, breit, '#86a5a2'); for (const d of [-0.5, 0, 0.5]) linie(fluss.map(([x, z]) => [x, z + d]), 0.05, '#7fa5a6'); }
    c.fillStyle = 'rgba(96,70,48,0.26)'; c.strokeStyle = 'rgba(84,60,40,0.55)'; c.lineWidth = 0.06;
    for (let i = 0; i < 24; i++) for (let j = 0; j < 20; j++) {
      const b = 2.6 + streu(i, 1, 5) * 0.5, t = 2.5 + streu(j, 2, 5) * 0.4, x = x0 + 1.4 + i * 3.4 + 0.5 * Math.sin(j), z = z0 + 1.3 + j * 3.25 + 0.4 * Math.sin(i * 1.3);
      if (x + b > -0.6 && x < B + 0.6 && z + t > -0.6 && z < T + 0.6 || x < 1 && Math.abs(z + t / 2 - bogen(Math.min(0, x + b / 2))) < 3) continue;
      if (streu(i, j, 8) < 0.1) { c.save(); c.fillStyle = 'rgba(120,138,72,0.45)'; c.fillRect(x, z, b, t); c.restore(); c.strokeRect(x, z, b, t); continue; }
      c.beginPath(); c.rect(x, z, b, t); c.rect(x + 0.62, z + 0.62, b - 1.24, t - 1.24); c.fill('evenodd'); c.stroke();
    }
    g.stadt.zeilen.forEach((zeile, y) => { const z = (y + 0.5) * FELD; for (const [da, r] of [[zeile[0], -1], [zeile[zeile.length - 1], 1]] as const) if (da === '+') linie([[r < 0 ? 0 : B, z], [r < 0 ? x0 : X, z + 2.5]], 0.09, '#5b4a3a'); });
  }
  c.strokeStyle = 'rgba(70,50,34,0.28)'; c.lineWidth = 0.045; for (let x = Math.ceil(x0 / 8.5) * 8.5; x < X; x += 8.5) { c.beginPath(); c.moveTo(x, z0); c.lineTo(x, Z); c.stroke(); } for (let z = Math.ceil(z0 / 8.66) * 8.66; z < Z; z += 8.66) { c.beginPath(); c.moveTo(x0, z); c.lineTo(X, z); c.stroke(); }
  // Knicke, Kaffeerand und dunkler Rand
  for (const x of [x0 + W / 4, x0 + W / 2, x0 + W * 3 / 4]) { const v = c.createLinearGradient(x - 0.5, 0, x + 0.5, 0); v.addColorStop(0, 'rgba(60,44,28,0)'); v.addColorStop(0.5, 'rgba(60,44,28,0.22)'); v.addColorStop(0.52, 'rgba(255,248,225,0.3)'); v.addColorStop(1, 'rgba(255,248,225,0)'); c.fillStyle = v; c.fillRect(x - 0.5, z0, 1, H); }
  c.strokeStyle = 'rgba(96,58,28,0.3)'; c.lineWidth = 0.22; c.beginPath(); c.arc(B + 9, T + 7, 2.6, 0.3, 6.1); c.stroke(); c.strokeStyle = 'rgba(70,50,34,0.7)'; c.lineWidth = 0.14; c.strokeRect(x0 + 0.8, z0 + 0.8, W - 1.6, H - 1.6);
  const dunkel = c.createRadialGradient(B / 2, T / 2, 16, B / 2, T / 2, 46); dunkel.addColorStop(0, 'rgba(34,30,20,0)'); dunkel.addColorStop(1, 'rgba(34,30,20,0.62)'); c.fillStyle = dunkel; c.fillRect(x0, z0, W, H);
  const m = new Mesh<PlaneGeometry, Material>(new PlaneGeometry(W, H).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: bildstoff(l), roughness: 0.95 })); m.position.set(B / 2, TISCH + 0.01, T / 2); m.receiveShadow = true; return m;
}
