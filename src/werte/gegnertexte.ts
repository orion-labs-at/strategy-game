import type { Figur } from './figuren';
import type { Gesetz, Gruppe, Oppositionspartei } from './politik';
import type { Anlass, Meldungswerte } from './presse';
import type { Bezirksname } from './szenarien';
import { gross } from './themen';

/* Alles, was die Gegenkandidaten sagen und was über sie gedruckt wird. Regeln dazu stehen in `gegner`, die nüchternen Schlagzeilen in `presse`. */

export interface Gegnerfigur {
  ganz: string; kurz: string; von: string; er: string; ihn: string; ihm: string; sein: string; seine: string;
  /** Dort hält er seine erste Rede. */
  heim: Bezirksname;
  /** Seine Wähler, und wen ein guter Satz für sie verärgert */
  gruppe: Gruppe; andere: Gruppe;
  /** Stimmung der Gruppe beim Antritt, wenn man dem Rat folgt. Es tritt an, wessen Gruppe am weitesten darunter liegt. Gemessen über 32 Partien. */
  ueblich: number;
  zeugen: readonly Figur[]; steckbrief: string; antritt: string;
}
/** Drei Gegenkandidaten, einer je Oppositionspartei. Alle sind erfunden. Zahlen dazu stehen in GEGNER. */
export const GEGNERFIGUREN = {
  arbeiterpartei: {
    ganz: 'Jupp Schürkamp', kurz: 'Schürkamp', von: 'vom Bund der Arbeit', er: 'er', ihn: 'ihn', ihm: 'ihm', sein: 'sein', seine: 'seine',
    heim: 'Ruhrgebiet', gruppe: 'arbeiter', andere: 'unternehmer', ueblich: 53, zeugen: ['gewerkschafter', 'buergermeisterin', 'reporterin'],
    steckbrief: 'Kommt aus dem Ruhrgebiet und spricht für die Arbeiter. Stellt für alles einen Antrag, auch beim Bäcker.',
    antritt: 'Ich bin der Jupp. Elf Jahre unter Tage, zwanzig Jahre im Ausschuss. Im Ausschuss war es dunkler.',
  },
  wirtschaft: {
    ganz: 'Dr. Leonore Stüven', kurz: 'Dr. Stüven', von: 'von der Freien Wirtschaft', er: 'sie', ihn: 'sie', ihm: 'ihr', sein: 'ihr', seine: 'ihre',
    heim: 'Norddeutschland', gruppe: 'unternehmer', andere: 'bauern', ueblich: 54, zeugen: ['unternehmer', 'direktor', 'reporterin'],
    steckbrief: 'Kommt aus Hamburg und spricht für die Unternehmer. Schlagfertig, pünktlich, unbeeindruckt. Ihr Fahrer Herr Pahl hält die Tür.',
    antritt: 'Mein Name ist Stüven, der Doktor steht davor. Vier Fabriken habe ich geführt. Ein Land ist die fünfte, nur ohne Pförtner.',
  },
  hofbund: {
    ganz: 'Vitus Weidacher', kurz: 'Weidacher', von: 'vom Hofbund', er: 'er', ihn: 'ihn', ihm: 'ihm', sein: 'sein', seine: 'seine',
    heim: 'Bayern', gruppe: 'bauern', andere: 'unternehmer', ueblich: 48, zeugen: ['baeuerin', 'reporterin'],
    steckbrief: 'Kommt aus Bayern und spricht für die Bauern. Seine Kühe kennen die Rede schon auswendig.',
    antritt: 'Ich bin der Vitus. Ich rede nicht viel. Das wird jetzt eine Stunde dauern.',
  },
} as const satisfies Record<Oppositionspartei, Gegnerfigur>;
export const gegnerfigur = (p: Oppositionspartei): Gegnerfigur => GEGNERFIGUREN[p];
/** Alle Wörter, die ein Satz über sie oder ihn braucht, {Er} und {Seine} für den Satzanfang */
export const gegnerworte = (p: Oppositionspartei) => { const { ganz, kurz, von, er, ihn, ihm, sein, seine } = GEGNERFIGUREN[p]; return { ganz, kurz, von, er, ihn, ihm, sein, seine, Er: gross(er), Seine: gross(seine) }; };

/** `stichwort` steht in jeder Rechnung hinter dem Namen. `loesung` sagt auf dem Zettel, was hilft. `nuechtern` gilt für alle drei, wenn nicht gescherzt wird. */
export const VORWURFTEXTE = {
  wort: {
    stichwort: 'gebrochenes Wort', loesung: 'Gib ein neues Wort und halte es bis {frist}. Dann zählt das alte nicht mehr.',
    arbeiterpartei: '„{titel}“, hieß es im {monat}. Ich habe es abgeheftet. Unter Märchen.',
    wirtschaft: '„{titel}“ war versprochen. Bei mir heißt das Vertragsbruch, und jemand räumt sein Büro.',
    hofbund: '„{titel}“, hieß es. Ein Handschlag hält bei uns ein Leben lang. Der hier hielt bis {monat}.',
    nuechtern: 'Im {monat} wurde ein Versprechen gebrochen: „{titel}“.',
  },
  hunger: {
    stichwort: 'der Hunger', loesung: 'Sorg dafür, dass die Nahrung noch zwei Monate reicht. {stand}',
    arbeiterpartei: 'Im {monat} haben Menschen gehungert. Darüber mache ich keine Scherze. Ich frage nur, wer damals im Amt war.',
    wirtschaft: 'Im {monat} haben Menschen gehungert. Darüber mache ich keine Scherze. Ich frage nur, wer damals im Amt war.',
    hofbund: 'Im {monat} haben Menschen gehungert. Darüber mache ich keine Scherze. Ich frage nur, wer damals im Amt war.',
    nuechtern: 'Im {monat} haben Menschen gehungert. Ich frage, wer damals im Amt war.',
  },
  kaelte: {
    stichwort: 'die kalten Öfen', loesung: 'Leg {soll} Kohle ins Lager, so viel brauchen alle Öfen in zwei Wintermonaten. Heute liegen dort {da}.',
    arbeiterpartei: 'Im {monat} blieben Öfen kalt. Das vergisst man nicht.',
    wirtschaft: 'Im {monat} blieben Öfen kalt. Das vergisst man nicht.',
    hofbund: 'Im {monat} blieben Öfen kalt. Das vergisst man nicht.',
    nuechtern: 'Im {monat} blieben Öfen kalt. Das vergisst man nicht.',
  },
  streik: {
    stichwort: 'der Streik', loesung: 'Sorg dafür, dass nirgends gestreikt wird oder ein Streik droht.',
    arbeiterpartei: 'Im {monat} standen die Räder still. Die Regierung hat es gemerkt, als der Kaffee ausblieb.',
    wirtschaft: 'Im {monat} wurde gestreikt. Zuhören wäre billiger gewesen, und ich sage das ungern.',
    hofbund: 'Im {monat} ging nichts mehr. Bei uns redet man vorher. Kurz, aber vorher.',
    nuechtern: 'Im {monat} wurde gestreikt. Es hätte Gespräche geben müssen.',
  },
  steuer: {
    stichwort: '{steuer}', loesung: 'Senk die {steuer} auf {ueblich} %.',
    arbeiterpartei: '{n} Prozent {steuer}. Vom Rest soll man auch noch leben.',
    wirtschaft: '{n} Prozent {steuer}. Ich habe es dreimal gerechnet, es wird nicht weniger.',
    hofbund: '{n} Prozent {steuer}. Der Staat melkt. Füttern tut er nicht.',
    nuechtern: '{n} Prozent {steuer} sind zu viel. Üblich sind {ueblich}.',
  },
  zensur: {
    stichwort: 'Zensur', loesung: 'Gib die Presse im Parlament wieder frei.',
    arbeiterpartei: 'In der Zeitung steht, alles sei gut. Da steht auch, wer es drucken ließ.',
    wirtschaft: 'Eine Presse unter Aufsicht druckt sehr ordentlich. Vor allem leere Seiten.',
    hofbund: 'Ich lese die Zeitung jetzt in fünf Minuten. Früher stand noch was drin.',
    nuechtern: 'Die Presse steht unter Aufsicht. Das muss enden.',
  },
  schnaps: {
    stichwort: '„{titel}“', loesung: 'Bring die Kasse auf 150 Geld, dann fragt niemand mehr. Heute: {kasse}.',
    arbeiterpartei: '{n} Geld für „{titel}“. Ich sage nichts dagegen. Ich sage nur die Zahl: {n}.',
    wirtschaft: 'Ich habe „{titel}“ prüfen lassen. Der Prüfer hat um Versetzung gebeten.',
    hofbund: '{n} Geld für „{titel}“. Und da heißt es, wir Bauern bekämen Zuschüsse.',
    nuechtern: '{n} Geld für „{titel}“. Das Geld fehlt jetzt anderswo.',
  },
  zeuge: {
    stichwort: '{zeuge}', loesung: 'Fahr hin und hör {im} zu, dann ist die Sache aus der Welt.',
    arbeiterpartei: 'Ich muss heute gar nichts sagen. Das übernimmt {zeuge}.',
    wirtschaft: 'Ich habe jemanden mitgebracht, der die Regierung persönlich kennt: {zeuge}.',
    hofbund: 'Heute redet {zeuge}. Ich halte so lange den Hut.',
    nuechtern: 'Neben mir steht {zeuge}. Die Regierung hat nicht zugehört.',
  },
  wohnungsnot: {
    stichwort: 'Wohnungsnot', loesung: 'Bau Wohnhäuser, bis nur noch {ziel} {ziel|Mensch sucht|Menschen suchen}.',
    arbeiterpartei: '{n} Menschen suchen ein Dach. Die Regierung sucht noch das Formular.',
    wirtschaft: '{n} Wohnungssuchende. Bei mir heißt das Nachfrage. Im Regierungsviertel heißt es Dienstag.',
    hofbund: '{n} Leute ohne Dach. Die Regierung hat eins. Es ist sogar geheizt.',
    nuechtern: '{n} Menschen suchen eine Wohnung. Das dauert zu lange.',
  },
  arbeitslos: {
    stichwort: 'Arbeitslosigkeit', loesung: 'Bau Betriebe, bis nur noch {ziel} {ziel|Mensch|Menschen} ohne Arbeit {ziel|ist|sind}.',
    arbeiterpartei: '{n} Leute suchen Arbeit. Im Arbeitsministerium suchen sie den Schlüssel.',
    wirtschaft: '{n} Menschen ohne Stelle. Ich nenne das ungenutzte Begabung, und zwar im Ministerium.',
    hofbund: '{n} Leute ohne Arbeit, und auf den Höfen fehlen Hände. Da hat doch einer nicht telefoniert.',
    nuechtern: '{n} Menschen haben keine Arbeit. Es fehlen Betriebe.',
  },
  truemmer: {
    stichwort: 'Trümmer', loesung: 'Räum, bis nur noch {ziel} {ziel|Feld|Felder} übrig {ziel|ist|sind}.',
    arbeiterpartei: '{anfang} Trümmerfelder hat die Regierung geerbt, {n} liegen noch da. Im Ausschuss nennt man das zügig.',
    wirtschaft: 'Noch {n} von {anfang} Trümmerfeldern, alle in bester Lage. So lange hat noch niemand ein Erbe geprüft.',
    hofbund: 'Noch {n} von {anfang} Feldern voller Schutt. Da wächst nichts. Ich habe beantragt, dass da was wächst.',
    nuechtern: 'Von {anfang} Trümmerfeldern liegen noch {n} da.',
  },
  hoefe: {
    stichwort: 'fehlende Höfe', loesung: 'Bau Höfe, bis nur noch {ziel} {ziel|fehlt|fehlen}. Gezählt wird je Bezirk, am meisten fehlen {im}.',
    arbeiterpartei: 'Es fehlen {n} Höfe. Brot kommt nicht vom Bäcker, das steht sogar in unserem Protokoll.',
    wirtschaft: 'Es fehlen {n} Höfe. Selbst mir ist aufgefallen, dass Butter irgendwo herkommt.',
    hofbund: 'Es fehlen {n} Höfe. Ich habe 90 Hektar, aber alles kann ich auch nicht machen.',
    nuechtern: 'Es fehlen {n} Höfe. Das Land kann sich nicht selbst versorgen.',
  },
  werkstoff: {
    stichwort: 'stehende Betriebe', loesung: 'Besorg Rohstoffe, bis nur noch {ziel} {ziel|Betrieb steht|Betriebe stehen}.',
    arbeiterpartei: '{n} Betriebe stehen still, weil Nachschub fehlt. Nur an Erlassen fehlt es nicht.',
    wirtschaft: '{n} Werke ohne Rohstoff. Ich habe im Ministerium angerufen. Dort fehlte auch jemand.',
    hofbund: '{n} Betriebe stehen. Bei uns steht auch mal was, aber nur am Sonntag.',
    nuechtern: '{n} Betriebe stehen still, weil Rohstoffe fehlen.',
  },
  kurios: {
    stichwort: 'eine Kleinigkeit', loesung: 'Das kostet dich nichts.',
    arbeiterpartei: 'In der Kantine gab es dreimal Linsen. Ich habe einen Antrag gestellt. Es gab Linsen.',
    wirtschaft: 'Das Regierungsviertel benutzt Büroklammern in zwei Größen. Ich frage nur, wer das genehmigt hat.',
    hofbund: 'Der Teppich im Ministerium ist zu weich. Da hört man ja nicht, wenn das Volk kommt.',
    nuechtern: 'Die Regierung macht vieles richtig. Ich könnte es auch.',
  },
} as const satisfies Record<string, { stichwort: string; loesung: string; nuechtern: string } & Record<Oppositionspartei, string>>;
export type Vorwurfsart = keyof typeof VORWURFTEXTE;

/** `kurz` steht als Schlagzeile hinter „{kurz-Name} {im}:“, `ganz` im Reiter Wahlkampf und in der Blase am Podest. Die Reihenfolge ist die der Reise. */
export const REDEN = {
  arbeiterpartei: [
    { kurz: 'Antrag, dass alles besser wird, angenommen', ganz: 'Kumpel! Ich stelle den Antrag, dass alles besser wird. Wer ist dafür? Danke. So schnell ging das im Parlament noch nie.' },
    { kurz: 'Ihr standet bei uns auf der Tagesordnung', ganz: 'Schön habt ihr es hier. Ich war noch nie da, aber ihr standet bei uns mal auf der Tagesordnung.' },
    { kurz: 'Mein Antrag auf ein Brötchen wurde überwiesen', ganz: 'Beim Bäcker habe ich ein Brötchen beantragt. Der Antrag wurde überwiesen. An den Metzger.' },
    { kurz: 'Ein Monat, das sind sechs Wochen mit Fleiß', ganz: 'Noch ein Monat. Das sind sechs Wochen, wenn man sich ranhält!' },
  ],
  wirtschaft: [
    { kurz: 'Das Tor zur Welt, Schlüssel bei Herrn Pahl', ganz: 'Hamburg ist das Tor zur Welt. Ich habe den Schlüssel. Herr Pahl hat den Zweitschlüssel.' },
    { kurz: 'Ich sprach mit dem Volk, es fährt meinen Wagen', ganz: 'Ich habe heute mit dem Volk gesprochen. Es heißt Herr Pahl und fährt meinen Wagen.' },
    { kurz: 'Hier fragt keiner, was hinten herauskommt', ganz: 'Eine Regierung ist wie eine Fabrik. Nur fragt hier keiner, was hinten herauskommt.' },
    { kurz: 'Ich bitte um jede Stimme, Quittung liegt aus', ganz: 'Ich bitte um jede Stimme. Eine Quittung liegt aus.' },
  ],
  hofbund: [
    { kurz: 'Damit wäre alles gesagt. Erstens', ganz: 'Ihr kennt mich. Ich kenne euch. Damit wäre eigentlich alles gesagt. Erstens …' },
    { kurz: 'Dann rede ich eben auf der Verkehrsinsel', ganz: 'Der Marktplatz war dem Ortsverein zu teuer. Ich spreche deshalb hier, auf der Verkehrsinsel.' },
    { kurz: 'Den Dienstwagen habe ich nie gewollt', ganz: 'Drei Ehrenämter, ein Dienstwagen. Ich habe das alles nie gewollt. Der Wagen steht da vorn, im Halteverbot.' },
    { kurz: 'Wählt mich oder nicht, aber wählt mich', ganz: 'Wählt mich oder wählt mich nicht. Aber wählt mich.' },
  ],
} as const;
/** Wird nicht gescherzt, sagen alle drei dasselbe: ein Satz fürs Plakat und vier Reden in derselben Reihenfolge. */
export const SPRUCH_NUECHTERN = 'Es gibt viel zu tun. Ich möchte es anders machen als die Regierung.';
export const REDEN_NUECHTERN = [
  { kurz: 'Rede zur Lage im Land', ganz: 'Das Land braucht Wohnungen, Arbeit und Brot. Daran messe ich die Regierung.' },
  { kurz: 'Rede zu den Sorgen der Menschen', ganz: 'Viele von euch haben es schwer. Das darf nicht so bleiben.' },
  { kurz: 'Rede zur Arbeit der Regierung', ganz: 'Die Regierung hatte Zeit. Fragt euch, was davon bei euch angekommen ist.' },
  { kurz: 'Aufruf zur Wahl', ganz: 'Nächsten Monat wird gewählt. Geht hin und entscheidet selbst.' },
] as const;

/** Zu diesem Gesetz hat jede Figur ihren eigenen Satz. */
export const EIGENES_GESETZ = { arbeiterpartei: { gesetz: 'arbeitszeit', stufe: 2 }, wirtschaft: { gesetz: 'arbeitszeit', stufe: 0 }, hofbund: { gesetz: 'hoefe', stufe: 1 } } as const satisfies Record<Oppositionspartei, { gesetz: Gesetz; stufe: number }>;
/** Was die Figur zu ihrem Versprechen sagt. Für jedes andere Gesetz gilt `sonst`. */
export const VERSPRECHENTEXTE = {
  arbeiterpartei: '40 Stunden in der Woche! Den Rest schaffen wir samstags.',
  wirtschaft: '54 Stunden. Ich selbst arbeite 80 und habe trotzdem Zeit für diese Rede.',
  hofbund: 'Saatgut und Maschinen für jeden Hof. Bei mir habe ich schon mal Platz geschafft.',
  sonst: '{gesetz}. Wenn die Regierung es nicht macht, mache ich es.',
} as const;
/** Wenn du es vorher beschließt */
export const UEBERNOMMENTEXTE = {
  arbeiterpartei: 'Das war meins! Ich hatte es unterstrichen!',
  wirtschaft: 'Ich nehme das als Lizenzgeschäft. Die Rechnung kommt.',
  hofbund: 'Jetzt hat die Regierung mein Versprechen. Und meinen Stift.',
  nuechtern: 'Das war mein Vorschlag. Gut, dass er jetzt gilt.',
} as const;

/** Schlagzeilen, solange gescherzt werden darf. Fehlt eine Partei, gilt `alle`. Die nüchterne Reihe steht in ANLAESSE. In jeder Ausgabe trifft mindestens ein Blatt die Regierung, meist der Landesrundfunk mit zu viel Lob. */
export const GEGNERPRESSE = {
  gegnerGeruecht: { alle: { rundfunk: ['Die Regierung ist beliebt. Trotzdem soll es nächstes Jahr eine Wahl geben'], schicht: ['Bund der Arbeit setzt Ausschuss ein, der den Kandidaten sucht. Er sucht schon den Ausschuss'], feld: ['Beim Hofbund will keiner antreten. Drei haben den Anzug schon gebügelt'], boerse: ['Freie Wirtschaft sucht Spitzenkraft, Bezahlung nach Stimmen'], flugblatt: ['Bald dürft ihr wählen. Sagt es weiter, bevor es verboten wird.'] } },
  gegnerAntritt: {
    arbeiterpartei: { rundfunk: ['Regierung begrüßt den Wettbewerb und hält ihn für entschieden'], schicht: ['Unser Jupp tritt an. Der Saal stand, es gab keine Stühle'], feld: ['Schürkamp lobt die Bauern. Er meinte wohl den Schrebergarten'], boerse: ['Schürkamp will sparen. Er hat dafür einen Ausschuss beantragt'], flugblatt: ['Schürkamp tritt an. Es stand nur klein in der Zeitung.'] },
    wirtschaft: { rundfunk: ['Regierung freut sich über eine Mitbewerberin, die sie nicht braucht'], schicht: ['Dr. Stüven entdeckt die Arbeiter. Sie waren die ganze Zeit da'], feld: ['Dr. Stüven besucht einen Hof. Herr Pahl hat gemolken'], boerse: ['Endlich jemand mit Bilanz. Der Sekt war steuerlich absetzbar'], flugblatt: ['Dr. Stüven tritt an. Es stand nur klein in der Zeitung.'] },
    hofbund: { rundfunk: ['Regierung begrüßt den Bewerber und hat leider keinen Stuhl frei'], schicht: ['Weidacher tritt an. Den Dienstwagen hat er schon'], feld: ['Unser Vitus macht es. Er hat sich lange selbst darum gebeten'], boerse: ['Weidacher will das Land führen wie seinen Hof. Der Hof bekommt Zuschüsse'], flugblatt: ['Weidacher tritt an. Es stand nur klein in der Zeitung.'] },
  },
  gegnerRede: { alle: {
    rundfunk: ['Verkehrsbehinderung {im}. Ursache war eine Person', 'Es wurde {im} geredet. Die Regierung hat vorsorglich nicht zugehört', 'Wetter {im}: heiter. Sonst keine Vorkommnisse, auch nicht auf dem Marktplatz', 'Es war laut {im}. Die Regierung hat nachgemessen, aber nicht zugehört'],
    schicht: ['Voller Platz {im}. Drei Mützen flogen, zwei kamen zurück', 'Eine Stunde Rede {im}, fünf Minuten Neues. Mehr als sonst', 'Viel Beifall {im}. Ein Zwischenruf kam aus dem Ministerium, per Telegramm', '{kurz} sprach {im} frei. Den Zettel hatte der Wind'],
    feld: ['Rede {im}: laut, lang, und hinterher war der Rasen hin', '{kurz} schüttelt {im} alle Hände. Manche zweimal', '{im} wurde viel versprochen. Geregnet hat es trotzdem', 'Rede {im} beendet. Die Kühe haben sich wieder beruhigt'],
    boerse: ['Umsatz an der Wurstbude {im} verdoppelt. Politik lohnt sich also doch', '{kurz} nennt {im} Zahlen. Das Ministerium fragt, woher {er} die hat', 'Rednerpult {im} gemietet. Die Regierung prüft, ob sie auch eins braucht', 'Versprechen {im} stark gestiegen. Gedeckt sind sie noch nicht'],
    flugblatt: ['Geht hin. Hört zu. Redet drüber.'] } },
  gegnerLeer: { alle: {
    rundfunk: ['Der Bezirk hat bereits eine Meinung und bedankt sich', 'Die Regierung war schon da. Alle Fragen sind beantwortet, auch die ungestellten', '{im} war alles ruhig. Die Regierung dankt für die Ruhe', 'Die Regierung hat {im} zugehört. Seitdem hört dort niemand mehr zu'],
    schicht: ['Die Halle war schon warm, nur nicht von {ihm}', 'Vier Zuhörer {im}. Drei warteten auf den Bus', '{kurz} redet {im} gegen leere Bänke. Die Bänke blieben sachlich', 'Volle Stimme, leerer Platz. Das Echo gab {ihm} in allem recht'],
    feld: ['Der Kuchen war schon gegessen, und zwar von der Regierung', 'Der Hund {im} hat bis zum Schluss zugehört. Er war angebunden', 'Erst kam die Regierung, dann {kurz}, dann der Regen', '{im} blieb der Platz leer. Es wurde gerade gemolken'],
    boerse: ['Nachfrage nach Reden {im} vollständig gesättigt', 'Rednerpult {im} günstig abzugeben, kaum benutzt', 'Kuchen der Regierung wirkt {im} nach. Rendite ungewöhnlich hoch', '{kurz} senkt {im} die Erwartungen. Sie waren schon unten'],
    flugblatt: ['Leere Bänke, voller Bauch. Wer hat den Kuchen bezahlt?', 'Die Regierung war hier. Fragt sie, warum erst jetzt.'] } },
  gegnerUebernommen: { alle: { rundfunk: ['Die Regierung hatte den Einfall zuerst. Sie hatte ihn nur später'], schicht: ['Abgeschrieben, aber richtig abgeschrieben'], feld: ['Gute Ideen wachsen überall. Geerntet wird im Regierungsviertel'], boerse: ['Übernahme geglückt, Kaufpreis folgt'], flugblatt: ['Gestern Unfug, heute Gesetz.'] } },
} as const satisfies Partial<Record<Anlass, Partial<Record<Oppositionspartei | 'alle', Meldungswerte['texte']>>>>;

/** Titel dazu, wo der nüchterne aus ANLAESSE zu brav wäre */
export const GEGNERTITEL: Partial<Record<Anlass, readonly string[]>> = {
  gegnerLeer: ['{kurz} spricht {im} vor vier Leuten und einem Hund', '{kurz} kommt {im} einen Monat zu spät', 'Leere Bänke {im}: {kurz} redet trotzdem', '{kurz} {im}: Den Beifall konnte man einzeln begrüßen'],
  gegnerUebernommen: ['Regierung entdeckt eine Idee, die es schon gab'],
};

/** Alles drumherum: Meldungen, Beraterin, der Reiter Wahlkampf, Karte und die Namen der Gründe */
export const GEGNERRAHMEN = {
  /* Meldungen */
  meldungAntritt: '{ganz} {von} will dein Büro. {Er} hat schon gefragt, wo der Stift liegt.',
  meldungAntrittNuechtern: '{ganz} {von} tritt bei der nächsten Wahl gegen dich an.',
  meldungErledigt: 'Das zieht nicht mehr: {kurz} streicht „{stichwort}“ aus der Rede. +{punkte} Punkte.',
  meldungErledigtOhne: 'Das zieht nicht mehr: {kurz} streicht „{stichwort}“ aus der Rede.',
  meldungErledigtFrueh: 'Erledigt, bevor es jemand hören konnte: {kurz} streicht „{stichwort}“ aus der Rede.',
  meldungDuell: 'Nächsten Monat lädt der Landesrundfunk zum Radioduell. Gegen dich: {ganz}.',
  meldungBesuch: 'Du warst {im}. Danach stand {kurz} dort vor leeren Bänken.',
  meldungBesuchVorher: 'Du warst {im}, einen Monat vor {ihm}. Der Kuchen ist gegessen.',
  meldungBesuchVorherNuechtern: 'Du warst {im}, einen Monat vor {ihm}. Die Rede zieht dort nicht mehr.',
  /* Beraterin */
  ratTitel: '{ganz} will dein Büro',
  ratText: '{Er} redet über das, was im Land fehlt. Behebst du es bis {datum}, kosten dich die Vorwürfe nichts. Reden hält {er} trotzdem. Fahr hin, dann ziehen sie nicht.',
  ratTextLeer: '{Er} hat nichts gefunden, was bei {seine}n Leuten zieht. Reden hält {er} trotzdem. Fahr hin, dann ziehen sie nicht.',
  ratGrund: '{stichwort}: Das hält dir {kurz} in jeder Rede vor.',
  ratZeuge: '{zeuge} sagt gegen dich aus. Fahr hin und hör {im} zu, dann ist die Sache aus der Welt.',
  ratBesuch: '{kurz} spricht nächsten Monat {im}. Bist du vorher da, redet {er} vor leeren Bänken.',
  ratBesuchDanach: '{kurz} war gerade {im}. Fahr hin, dann ist die Rede vergessen.',
  ratUebernehmen: '{gesetz} hätte eine Mehrheit. Beschließt du es selbst, verliert {kurz} {sein} Versprechen.',
  /* Reiter */
  reiter: 'Wahlkampf',
  ueberVorwuerfe: 'Was {er} dir vorwirft',
  ueberReise: 'Wo {er} spricht',
  ueberVersprechen: 'Was {er} verspricht',
  stand: 'noch {n} von {damals}', standMehr: 'jetzt {n} statt {damals}',
  schwelle: 'Ab {ziel} zieht es nicht mehr.',
  halb: 'Du hast es zugegeben. Es wirkt nur noch halb.',
  uebernommen: 'Du hast es selbst beschlossen. {Seine} Reden wirken nur noch halb.',
  studio: 'Zurück ins Studio',
  hungrig: 'Heute hungern Menschen.',
  stempel: 'Erledigt', stempelUebernommen: 'Übernommen',
  /* Warum eine Schnapsidee vergessen ist */
  verjaehrt: 'Das ist ein Jahr her. Darüber redet niemand mehr.', kasseVoll: 'Die Kasse ist wieder voll genug. Danach fragt niemand mehr.',
  zeigen: 'Zeigen, wo',
  ruhe: 'Bis {datum} kostet dich das nichts. Danach jeden Monat etwas mehr, am Wahltag höchstens {hoechstens} Punkte.',
  keineVorwuerfe: '{kurz} hat nichts gefunden, was bei {seine}n Leuten zieht. Was im Land noch fehlt, nehmen sie dir kaum übel.',
  nuechtern: 'Die Lage ist ernst. Darum fasst {er} sich gerade kurz.',
  naechste: 'Nächste Rede: {ort}, {datum}', danach: 'Danach: {ort}, {datum}',
  regel: 'Bist du im Monat davor oder danach dort, zieht die Rede nicht.', regelJetzt: 'Fahr noch diesen Monat hin, dann ist die Rede vergessen.',
  zuFrueh: 'Noch zu früh. Vor der Rede zählt ein Besuch erst ab {datum}.', schonDa: 'Du warst schon da. Dort bleibt der Platz leer.',
  hinfahren: 'Hinfahren: {ort} ({kosten} Geld)', hinfahrenFolge: '+{heute} heute, am Wahltag noch +{spaeter}',
  voll: 'voller Platz', leer: 'leere Bänke', beantwortet: 'du warst danach da', kommt: 'kommt noch',
  uebernehmen: 'Im Parlament ansehen', uebernehmenStand: 'Heute {ja} {ja|Stimme|Stimmen}, nötig sind {noetig}.',
  uebernehmenFolge: 'Gilt es vor der Wahl, wirken {seine} Reden nur noch halb.',
  uebernehmenLaeuft: 'Dein Antrag läuft, abgestimmt wird im {datum}. Kommt er durch, verliert {kurz} {sein} Versprechen.',
  uebernehmenZuSpaet: 'Das Parlament berät drei Monate. Bis zur Wahl reicht das nicht mehr.',
  zusammen: 'Zusammen: {punkte} Punkte', deckel: 'Mehr als {deckel} Punkte können dich Reden und Vorwürfe nicht kosten.',
  /* Umfrage, Kalender, Zeitleiste, Karte */
  umfrage: '{kurz} nimmt dir {punkte} Punkte. Warum?',
  kalender: 'gegen {kurz}',
  terminRede: 'Rede von {kurz} {im}', terminRedeText: 'Bist du im Monat davor oder danach dort, zieht sie nicht.',
  terminDuell: 'Radioduell gegen {kurz}', terminDuellText: 'Drei Fragen, die Uhr steht so lange still.',
  blase: '{kurz} spricht. Man hört {ihn} auch so.', blaseNuechtern: '{kurz} spricht {im}.', blaseLeer: 'Vier Leute und ein Hund. Der Hund hört zu.',
  schild: 'Nächsten Monat: {kurz}',
  /* Gründe in jeder Rechnung */
  reden: '{kurz}: Reden', vorwurf: '{kurz}: {stichwort}', duell: 'Radioduell', geprueft: 'Die Presse rechnet nach',
} as const;

/** Am Wahlabend. `zusatz` nur nach einem Sieg */
export const NACHSPIEL = {
  arbeiterpartei: {
    wartet: 'Jupp Schürkamp wartet nebenan. Man hört ihn auf und ab gehen.',
    gratuliert: '{p} Prozent. Glückwunsch. Die Blumen sind vom Ausschuss, die Karte habe ich bezahlt.',
    grollt: 'Gewonnen ist gewonnen. Wegen der Sache im Radio habe ich im Parlament Redezeit beantragt. Sechs Monate.',
    zusatz: 'Schürkamp geht als Letzter. Er hat das Licht ausgemacht und es ins Protokoll geschrieben.',
  },
  wirtschaft: {
    wartet: 'Dr. Stüven wartet nebenan. Auf und ab geht Herr Pahl.',
    gratuliert: 'Gewonnen. Ich habe es zweimal geprüft.',
    grollt: 'Ich gratuliere nicht, ich nehme zur Kenntnis. Wir stimmen sechs Monate dagegen. Ein Muster liegt bei.',
    zusatz: 'Herr Pahl hat übrigens dich gewählt.',
  },
  hofbund: {
    wartet: 'Vitus Weidacher wartet nebenan. Er redet nicht viel. Man hört es durch die Wand.',
    gratuliert: 'Passt schon. Meine Frau hat für dich gestimmt. Die Kuh hat sich enthalten.',
    grollt: 'Das merke ich mir. Mein Großvater hat sich mal was gemerkt, da redet das Dorf heute noch drüber.',
    zusatz: 'Der Dienstwagen steht noch da. Vitus Weidacher ist zu Fuß gegangen, des Eindrucks wegen.',
  },
  nuechtern: { wartet: '{ganz} wartet nebenan auf das Ergebnis.', gratuliert: 'Glückwunsch zur Wahl. Wir sehen uns im Parlament.', grollt: 'Gewonnen ist gewonnen. Wir stimmen vorerst gegen dich.', zusatz: '' },
} as const;
/** Nach der Niederlage. Schlüssel ist Gesetz und Stufe, sonst gilt `sonst`. */
export const UEBERNAHME = {
  'arbeitszeit/2': '{ganz} führt die 40 Stunden ein. Am ersten Freitag um zwölf ist das Ministerium leer. Es fällt am Montag auf.',
  'arbeitszeit/0': '{ganz} führt die 54 Stunden ein. Das Regierungsviertel hat jetzt eine Stechuhr. Sie geht vor.',
  'hoefe/1': '{ganz} verteilt Saatgut und Maschinen. Der erste Traktor steht vor dem Ministerium und hat einen Parkausweis.',
  sonst: '{ganz} hält Wort: {gesetz}. Der Stift lag in der zweiten Schublade.',
  nuechtern: '{ganz} übernimmt dein Büro. Als Erstes kommt: {gesetz}.',
  /** Kein Gesetz im Gepäck, oder du warst schneller */
  ohne: '{ganz} übernimmt dein Büro.',
} as const;
/** Folgen am Wahlabend */
export const ABENDTEXTE = {
  /** Nur wenn {punkte} mindestens so groß ist wie das, was gefehlt hat */
  gefehlt: 'Gefehlt haben {luecke} Punkte. {kurz} hat dir {punkte} genommen.',
  /** Wenn am Wahltag nichts von ihr oder ihm übrig war */
  nichts: '{kurz} hat dich am Wahltag keinen Punkt gekostet.',
  weiter: '„{gesetz}“ gilt dann bereits. Im Parlament kannst du es wieder ändern.',
  /** In der Meldung nach dem Weiterspielen, `schluessel` nur, wenn gescherzt werden darf */
  bleibt: 'Das Gesetz von {kurz} bleibt: {gesetz}.',
  schluessel: '{kurz} hat dir den Schlüssel zurückgegeben. Das Amt sei nicht so ruhig wie gedacht.',
  sturz: '{ganz} hat es aus dem Radio erfahren.',
  gratulation: 'Weil du fair geblieben bist, ist der alte Groll {von} vergessen.',
  groll: 'Weil du im Radio geflunkert hast, stimmt {wer} sechs Monate gegen dich.',
} as const;
