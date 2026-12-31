/** Alles, was sich von selbst zeigt. Was weiter vorn steht, kommt zuerst. */
export const RANG = ['krieg', 'dringend', 'ruecktritt', 'frieden', 'akte', 'sitzung', 'band', 'blase', 'bericht', 'zeitung', 'post', 'rat'] as const;
export type Einblendung = (typeof RANG)[number];
/** So lange bleibt es nach jeder Einblendung ruhig, in echten Millisekunden */
export const RUHE_MS = 6000;
/** Am Monatswechsel meldet sich vieles zugleich. So lange wartet jeder, ob noch jemand Wichtigeres kommt. */
const BEDENKEN_MS = 450;
/** Wer so lange nicht mehr gefragt hat, will nicht mehr herein. */
const WEG_MS = 1500;
/** Nach so vielen Monaten ist es keine Neuigkeit mehr. Eine Schlagzeile ist es schon nach einem nicht mehr. */
const GEDULD = 2, ZEITUNG_GEDULD = 1;
/** Eine Frage mit Frist, eine Notlage und die Nachricht vom Frieden verfallen nicht. */
const BLEIBT: readonly Einblendung[] = ['krieg', 'dringend', 'frieden', 'akte', 'sitzung'];

/** Was im Krieg auch von daheim hereindarf. Eine Akte, die drängt, trägt am Ende ein `!`. */
const BRENNT: readonly Einblendung[] = ['krieg', 'dringend', 'ruecktritt'];

interface Wunsch { was: string; seit: number; ab: number; zuletzt: number }

/**
 * Eine Tür für alle Einblendungen: Immer nur eine kommt herein, danach ist Ruhe. Wer will, fragt bei jedem Durchgang neu.
 * Reine Anzeige, die Partie merkt davon nichts. Was zu lange wartet, liegt nur noch im Büro.
 */
export class Schlange {
  private readonly warten = new Map<Einblendung, Wunsch>();
  private freiAb = -Infinity;
  /** Im Krieg: So viele Sachen von daheim dürfen noch herein. */
  private daheim = 0;
  private stilleBis = -Infinity;

  /** `ruhig`: Wer alles sehen will, bekommt alles sofort. `belegt`: Eine offene Akte lässt niemanden vorbei. `krieg`: Dann wartet, was nicht brennt, und bei offenem Zettel in jedem Fall. */
  constructor(private readonly ruhig: () => boolean, private readonly belegt: () => boolean, private readonly uhr: () => number = () => performance.now(), private readonly krieg: () => 'nein' | 'ja' | 'zettel' = () => 'nein') {}

  /** `monat`: Seit wann es die Nachricht gibt, `jetzt`: der laufende Monat */
  bitte(art: Einblendung, was: string, monat: number, jetzt = monat): 'ja' | 'warte' | 'vorbei' {
    const krieg = this.krieg(), wartet = krieg !== 'nein' && !BRENNT.includes(art) && !was.endsWith('!');
    // Auch wer alles sehen will, bekommt nichts neben einen offenen Zettel gelegt.
    if (!this.ruhig()) return wartet && krieg === 'zettel' ? 'warte' : 'ja';
    const t = this.uhr(), alt = this.warten.get(art), w = alt?.was === was ? alt : { was, seit: monat, ab: t, zuletzt: t };
    w.zuletzt = t;
    this.warten.set(art, w);
    if (jetzt - w.seit > (art === 'zeitung' ? ZEITUNG_GEDULD : GEDULD) && !BLEIBT.includes(art)) { this.warten.delete(art); return 'vorbei'; }
    for (const [a, x] of this.warten) if (t - x.zuletzt > WEG_MS) this.warten.delete(a);
    if (wartet && (!this.daheim || krieg === 'zettel')) return 'warte';
    // Eine Kriegsfrage hält die Uhr an, also wartet sie auch die Ruhe nicht ab.
    if (t < this.freiAb && art !== 'krieg' || t < this.stilleBis && art !== 'dringend' && art !== 'krieg' || t - w.ab < BEDENKEN_MS || this.belegt() || RANG.slice(0, RANG.indexOf(art)).some(a => this.warten.has(a))) return 'warte';
    this.warten.delete(art);
    if (wartet) this.daheim--;
    this.ruhe();
    return 'ja';
  }

  /** Auch was der Spieler selbst aufschlägt, braucht danach einen Moment für sich. Mit `stille` kommt so lange nur noch herein, was dringend ist. */
  ruhe(stille = 0): void { const t = this.uhr(); this.freiAb = t + RUHE_MS; this.stilleBis = Math.max(this.stilleBis, t + stille); }
  /** Eine Kriegsfrage ist beantwortet. Nach einem Moment Ruhe darf eine Sache von daheim herein. */
  lassEinen(): void { this.daheim = 1; this.ruhe(); }
  vergiss(): void { this.warten.clear(); this.freiAb = this.stilleBis = -Infinity; this.daheim = 0; }
}
