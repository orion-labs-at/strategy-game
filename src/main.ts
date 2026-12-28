import { zeichneKarte } from './ansicht/zeichnen';
import { zuBild } from './ansicht/iso';
import type { Kamera } from './ansicht/kamera';
import { neuesSpiel, WAREN, WARENLISTE, type GebaeudeTyp } from './schnittstelle';
import { zeigeBaumenue } from './ui/baumenue';
import { bindeSteuerung, type Steuerung } from './ui/steuerung';

const gefunden = document.querySelector<HTMLCanvasElement>('#karte');
const feldAnzeige = document.querySelector<HTMLParagraphElement>('#feld');
const menue = document.querySelector<HTMLElement>('#baumenue');
const grundAnzeige = document.querySelector<HTMLParagraphElement>('#baugrund');
const vorratAnzeige = document.querySelector<HTMLElement>('#vorrat');
if (!gefunden || !feldAnzeige || !menue || !grundAnzeige || !vorratAnzeige) throw new Error('Die Seite ist unvollständig.');
const canvas = gefunden;
const feldText = feldAnzeige;
const baugrund = grundAnzeige;
const vorrat = vorratAnzeige;
const baumenue = menue;

const spiel = neuesSpiel(1);
const start = spiel.lage().gebaeude.find(g => g.typ === 'sitz') ?? spiel.lage().gebaeude[0];
const mitte = start ? zuBild(start.x, start.y) : zuBild(28, 28);
const kamera: Kamera = { x: mitte.sx, y: mitte.sy, zoom: 0.85 };
const steuerung: Steuerung = { hover: null, verschmutzt: true };
let gewaehlt: GebaeudeTyp | null = null;
let meldung = '';

function waehle(typ: GebaeudeTyp | null): void {
  gewaehlt = typ;
  meldung = '';
  zeichneMenue();
  steuerung.verschmutzt = true;
}

function zeichneMenue(): void {
  zeigeBaumenue(baumenue, spiel.bauangebot(), gewaehlt, waehle);
}

bindeSteuerung(canvas, kamera, spiel.karte().breite, steuerung, feld => {
  if (!gewaehlt) return;
  const nummer = feld.y * spiel.karte().breite + feld.x;
  const pruefung = spiel.pruefeBau(gewaehlt, nummer);
  if (pruefung.grund) {
    meldung = pruefung.grund;
    steuerung.verschmutzt = true;
    return;
  }
  const ergebnis = spiel.befehl({ art: 'bauen', typ: gewaehlt, feld: nummer });
  meldung = ergebnis.ok ? '' : ergebnis.grund;
  if (ergebnis.ok) waehle(null);
  steuerung.verschmutzt = true;
});

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') waehle(null);
});

zeichneMenue();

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
  zeigeVorrat();
  const lage = spiel.lage();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#163044';
  ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  ctx.save();
  ctx.translate(canvas.clientWidth / 2, canvas.clientHeight / 2);
  ctx.scale(kamera.zoom, kamera.zoom);
  ctx.translate(-kamera.x, -kamera.y);
  zeichneKarte(ctx, karte, lage.gebaeude, steuerung.hover, hoverFarbe(), lage.traeger);
  ctx.restore();
  steuerung.verschmutzt = false;
  zeigeFeld(lage.gebaeude);
  requestAnimationFrame(bild);
}

function hoverFarbe(): string {
  const grund = aktuellerGrund();
  return grund ? '#e7b2a8' : '#f4efe6';
}

function aktuellerGrund(): string | null {
  if (gewaehlt && steuerung.hover) {
    const nummer = steuerung.hover.y * spiel.karte().breite + steuerung.hover.x;
    return spiel.pruefeBau(gewaehlt, nummer).grund ?? (meldung || null);
  }
  return meldung || null;
}

function zeigeFeld(gebaeude: readonly { x: number; y: number; name: string; bau: { fortschritt: number; material: number } | null; wartegrund: string | null }[]): void {
  const hover = steuerung.hover;
  if (!hover) feldText.hidden = true;
  else {
    feldText.hidden = false;
    feldText.textContent = `Feld ${hover.x}, ${hover.y}`;
  }
  const grund = aktuellerGrund() ?? gebaeudeHinweis(gebaeude);
  baugrund.hidden = !grund;
  baugrund.textContent = grund ?? '';
}

function gebaeudeHinweis(gebaeude: readonly { x: number; y: number; name: string; bau: { fortschritt: number; material: number } | null; wartegrund: string | null }[]): string | null {
  if (gewaehlt || !steuerung.hover) return null;
  const g = gebaeude.find(x => x.x === steuerung.hover?.x && x.y === steuerung.hover?.y);
  if (!g) return null;
  if (g.bau) {
    const bau = Math.round(g.bau.fortschritt * 100);
    const material = Math.round(g.bau.material * 100);
    return `${g.name}: Bau ${bau} %, Material ${material} %${g.wartegrund ? `. ${g.wartegrund}` : ''}`;
  }
  return g.wartegrund ? `${g.name}: ${g.wartegrund}` : g.name;
}

function zeigeVorrat(): void {
  const s = spiel.lage().staat;
  const waren = WARENLISTE.map(w => `${Math.floor(s.vorrat[w])} ${WAREN[w].name}`).join(' · ');
  vorrat.textContent = `${Math.floor(s.geld)} Geld · ${waren}`;
}

window.addEventListener('resize', () => { steuerung.verschmutzt = true; });
requestAnimationFrame(bild);
