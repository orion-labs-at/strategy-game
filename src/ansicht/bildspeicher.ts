/** Malfläche rund um die Feldmitte, in Weltpunkten */
const LINKS = 48, OBEN = 84, UNTEN = 26;
const STUFEN = [0.5, 1, 1.5, 2, 3, 5];

interface Bild { quelle: HTMLCanvasElement; x: number; y: number; b: number; h: number }

/**
 * Malt jedes Bild einmal je Schärfestufe, schneidet den leeren Rand ab und zeichnet danach nur noch die Kopie.
 * Ohne das müsste jeder Baum in jedem Bild neu gemalt werden.
 */
export class Bildspeicher {
  private bilder = new Map<string, Bild | null>();
  private blatt = document.createElement('canvas');
  private stift = this.blatt.getContext('2d', { willReadFrequently: true })!;

  /** `schaerfe` = Bildschirmpunkte je Weltpunkt */
  zeichne(c: CanvasRenderingContext2D, name: string, x: number, y: number, schaerfe: number, male: (c: CanvasRenderingContext2D) => void): void {
    // Ein wenig Unschärfe fällt nicht auf, deshalb reicht die nächste Stufe ab 85 %.
    const stufe = STUFEN.find(s => s >= schaerfe * 0.85) ?? STUFEN[STUFEN.length - 1], schluessel = `${name}@${stufe}`;
    let bild = this.bilder.get(schluessel);
    if (bild === undefined) this.bilder.set(schluessel, bild = this.erzeuge(stufe, male));
    if (bild) c.drawImage(bild.quelle, x + bild.x, y + bild.y, bild.b, bild.h);
  }

  private erzeuge(stufe: number, male: (c: CanvasRenderingContext2D) => void): Bild | null {
    const { blatt, stift } = this, b = Math.ceil(LINKS * 2 * stufe), h = Math.ceil((OBEN + UNTEN) * stufe);
    blatt.width = b;
    blatt.height = h;
    stift.setTransform(stufe, 0, 0, stufe, LINKS * stufe, OBEN * stufe);
    male(stift);
    const px = stift.getImageData(0, 0, b, h).data;
    let x0 = b, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) if (px[(y * b + x) * 4 + 3]) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = y;
    }
    if (x1 < 0) return null;
    // Ein leerer Punkt ringsum hält die Kanten weich.
    x0--; y0--; x1++; y1++;
    const quelle = document.createElement('canvas');
    quelle.width = x1 - x0 + 1;
    quelle.height = y1 - y0 + 1;
    quelle.getContext('2d')!.drawImage(blatt, -x0, -y0);
    return { quelle, x: x0 / stufe - LINKS, y: y0 / stufe - OBEN, b: quelle.width / stufe, h: quelle.height / stufe };
  }
}
