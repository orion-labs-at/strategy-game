import { zeichneKarte } from './ansicht/zeichnen';
import { zuBild } from './ansicht/iso';
import type { Kamera } from './ansicht/kamera';
import { neuesSpiel } from './schnittstelle';
import { bindeSteuerung, type Steuerung } from './ui/steuerung';

const gefunden = document.querySelector<HTMLCanvasElement>('#karte');
const feldAnzeige = document.querySelector<HTMLParagraphElement>('#feld');
if (!gefunden || !feldAnzeige) throw new Error('Die Seite ist unvollständig.');
const canvas = gefunden;
const feldText = feldAnzeige;

const spiel = neuesSpiel(1);
const start = spiel.lage().gebaeude.find(g => g.typ === 'sitz') ?? spiel.lage().gebaeude[0];
const mitte = start ? zuBild(start.x, start.y) : zuBild(28, 28);
const kamera: Kamera = { x: mitte.sx, y: mitte.sy, zoom: 0.85 };
const steuerung: Steuerung = { hover: null, verschmutzt: true };
bindeSteuerung(canvas, kamera, spiel.karte().breite, steuerung);

const kontext = canvas.getContext('2d');
if (!kontext) throw new Error('Die Karte lässt sich nicht zeichnen.');
const ctx = kontext;

let kartenstand = -1;
let vorher = performance.now();

function groesse(): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const breite = canvas.clientWidth;
  const hoehe = canvas.clientHeight;
  if (canvas.width !== Math.floor(breite * dpr) || canvas.height !== Math.floor(hoehe * dpr)) {
    canvas.width = Math.floor(breite * dpr);
    canvas.height = Math.floor(hoehe * dpr);
    steuerung.verschmutzt = true;
  }
}

function bild(jetzt: number): void {
  const dt = Math.min(0.25, (jetzt - vorher) / 1000);
  vorher = jetzt;
  spiel.vergehe(dt);
  groesse();
  const karte = spiel.karte();
  if (karte.stand !== kartenstand) {
    kartenstand = karte.stand;
    steuerung.verschmutzt = true;
  }
  if (steuerung.verschmutzt) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#163044';
    ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    ctx.save();
    ctx.translate(canvas.clientWidth / 2, canvas.clientHeight / 2);
    ctx.scale(kamera.zoom, kamera.zoom);
    ctx.translate(-kamera.x, -kamera.y);
    zeichneKarte(ctx, karte, spiel.lage().gebaeude, steuerung.hover);
    ctx.restore();
    steuerung.verschmutzt = false;
    zeigeFeld();
  }
  requestAnimationFrame(bild);
}

function zeigeFeld(): void {
  const hover = steuerung.hover;
  if (!hover) {
    feldText.hidden = true;
    return;
  }
  feldText.hidden = false;
  feldText.textContent = `Feld ${hover.x}, ${hover.y}`;
}

window.addEventListener('resize', () => { steuerung.verschmutzt = true; });
requestAnimationFrame(bild);
