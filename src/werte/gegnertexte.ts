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
/** Alle Wörter, die ein Satz über sie oder ihn braucht, {Er}, {Sein} und {Seine} für den Satzanfang */
export const gegnerworte = (p: Oppositionspartei) => { const { ganz, kurz, von, er, ihn, ihm, sein, seine } = GEGNERFIGUREN[p]; return { ganz, kurz, von, er, ihn, ihm, sein, seine, Er: gross(er), Sein: gross(sein), Seine: gross(seine) }; };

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
  baustelle: {
    stichwort: 'die leere Baustelle', loesung: 'Sorg dafür, dass am großen Werk weitergebaut wird. Es fehlt {ware}.',
    arbeiterpartei: 'Seit {n} Monaten steht der Kran. Die Leute stehen auch, aber beim Arbeitsamt.',
    wirtschaft: '{n} Monate Stillstand. In meiner Fabrik hieße das Betriebsferien, und zwar unbezahlte.',
    hofbund: 'Der Kran steht seit {n} Monaten. Eine Krähe hat drin gebrütet. Zwei Mal.',
    nuechtern: 'Am großen Werk wird seit {n} Monaten nicht gebaut.',
  },
  // Über Krieg scherzt niemand, auch sie nicht.
  krieg: {
    stichwort: 'der verlorene Krieg', loesung: 'Zurücknehmen kann das niemand. Gibst du es im Radio zu, zählt es nur noch halb.',
    arbeiterpartei: '{n} sind nicht heimgekommen. In unserer Straße kennt jeder einen davon.',
    wirtschaft: 'Dieser Krieg hat {n} Menschen das Leben gekostet, und er ging verloren. Das rechnet niemand schön.',
    hofbund: '{n} sind gefallen. Auf manchem Hof melkt jetzt die Großmutter. Und wofür?',
    nuechtern: 'Der Krieg ging verloren. {n} unserer Soldaten sind gefallen.',
  },
  zoll: {
    stichwort: 'der Zoll an Halmstätt', loesung: 'Der Vertrag gilt. Im Radio hast du darauf eine Antwort: Gefallen ist niemand.',
    arbeiterpartei: '{n} Geld im Monat an Halmstätt. Das zahlt der Fahrer an der Schranke, nicht die Regierung.',
    wirtschaft: '{n} Geld im Monat für einen Weg, der uns gehört. Ich hätte länger verhandelt.',
    hofbund: '{n} Geld im Monat, damit wir durch unseren eigenen Wald dürfen. Das versteht bei uns keiner.',
    nuechtern: 'Die Regierung zahlt Halmstätt {n} Geld im Monat. Sie hätte hart bleiben müssen.',
  },
} as const satisfies Record<string, { stichwort: string; loesung: string; nuechtern: string } & Record<Oppositionspartei, string>>;
export type Vorwurfsart = keyof typeof VORWURFTEXTE;

/** Was ab der zweiten Amtszeit nicht vergessen ist. Die Sätze mit `witz` kommen nur dazu, wenn gescherzt werden darf. */
export const ERINNERUNG = {
  /** Vor dem teuersten Vorwurf der letzten Wahl, wenn er wieder auf dem Zettel steht */
  wieder: 'Schon wieder: {text}',
  /** Dieselbe Person tritt ein zweites Mal an. */
  zurueck: 'Ich hatte vier Jahre Zeit zum Üben.', zurueckWitz: 'Ich habe vor dem Badezimmerspiegel geübt. Er war überzeugt.',
  /** Dein Wort galt nach einem Jahr noch, oder es galt nicht mehr. */
  gehalten: 'Na gut. „{titel}“ hat geklappt. Reden wir über den Rest.',
  gebrochen: '„{titel}“ hieß es {jahr}. Ich habe den Zettel noch.', gebrochenWitz: 'Er ist vergilbt, das Versprechen auch.',
  /** Was der leeren Baustelle fehlt */
  ja: 'nur dein Ja', geld: 'Geld, {n} müssen dafür in der Kasse liegen',
} as const;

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
  duellGut: { alle: { rundfunk: ['Regierung siegt. Wir hatten nichts anderes gesendet'], schicht: ['{kurz} beantragt eine Wiederholung, möglichst ohne Fragen'], feld: ['Am Radio eingenickt, vom Beifall geweckt. Die Regierung war gut'], boerse: ['Radiogeräte ausverkauft. Das war der Gewinn des Abends'], flugblatt: ['Die Regierung hat gewonnen. Sagt der Rundfunk der Regierung.'] } },
  duellOffen: { alle: { rundfunk: ['Kein Sieger. Der Landesrundfunk hat trotzdem einen'], schicht: ['Drei Fragen, drei Antworten, zwei davon zum Thema'], feld: ['Beide haben recht. Beide haben zu lange recht'], boerse: ['Offenes Ende im Funkhaus. Der Strom war teurer als die Sätze'], flugblatt: ['Hört genau hin, was nicht gesagt wurde.'] } },
  duellSchlecht: { alle: { rundfunk: ['Technische Störung während der zweiten Hälfte'], schicht: ['Die Regierung dankt für die Fragen und behält sie'], feld: ['Zu viel geredet, zu wenig gesagt'], boerse: ['Regierung weicht aus und trifft sich dabei selbst'], flugblatt: ['Die Störung im Radio war die Regierung.'] } },
  duellAbsage: { alle: { rundfunk: ['Ruhe im Land. Die Regierung nimmt das persönlich'], schicht: ['{kurz} ist heiser. Das kommt vom Rechthaben'], feld: ['Wer im Radio alles sagt, hat {im} nichts mehr übrig'], boerse: ['500 Handzettel {im} übrig. Das Ministerium nimmt sie als Schmierpapier'], flugblatt: ['Heiserkeit ist noch erlaubt. Redet leise weiter.'] } },
  duellGeprueft: { alle: { rundfunk: ['Regierung hatte recht. Sie weiß nur noch nicht, womit'], schicht: ['Im Radio versprochen, im Haushalt gesucht, nirgends gefunden'], feld: ['Dick aufgetragen, dünn belegt'], boerse: ['Rechenfehler in der Sendung. Im Ministerium sucht man den Rechner'], flugblatt: ['Im Radio hat jemand geflunkert. Ihr wisst, wer.'] } },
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
  /** Wer die Karte erst liest, wenn die Frist vorbei ist */
  ratTextSpaet: '{Er} redet über das, was im Land fehlt. Was du behebst, streicht {er} sofort. Fährst du vorher oder gleich danach hin, ziehen auch {seine} Reden nicht.',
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
  /* Von der Ankündigung an, bis du im Studio sitzt */
  radio: 'Mit Beleg geht eine Runde an dich. Ab zwei Runden hört das ganze Land auf dich.',
  radioBeleg: 'Fürs Radio hast du dazu einen Beleg.', radioHalb: 'Fürs Radio reicht es als Beleg, wenn nur noch {n} übrig {n|ist|sind}.', radioOhne: 'Fürs Radio fehlt dir dazu ein Beleg.',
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
  voll: 'voller Platz', leer: 'leere Bänke', beantwortet: 'du warst danach da', kommt: 'kommt noch', abgesagt: 'abgesagt',
  uebernehmen: 'Im Parlament ansehen', uebernehmenStand: 'Heute {ja} {ja|Stimme|Stimmen}, nötig sind {noetig}.',
  uebernehmenFolge: 'Gilt es vor der Wahl, wirken {seine} Reden nur noch halb.',
  uebernehmenLaeuft: 'Dein Antrag läuft, abgestimmt wird im {datum}. Kommt er durch, verliert {kurz} {sein} Versprechen.',
  uebernehmenZuSpaet: 'Das Parlament berät drei Monate. Bis zur Wahl reicht das nicht mehr.',
  zusammen: 'Zusammen: {punkte} Punkte', deckel: 'Mehr als {deckel} Punkte können dich Reden und Vorwürfe nicht kosten.',
  /* Umfrage, Kalender, Zeitleiste, Karte */
  umfrage: '{kurz} nimmt dir {punkte} Punkte. Warum?',
  kalender: 'gegen {kurz}', kalenderDuell: 'Radioduell im {monat}',
  terminRede: 'Rede von {kurz} {im}', terminRedeText: 'Bist du im Monat davor oder danach dort, zieht sie nicht.',
  terminDuell: 'Radioduell gegen {kurz}', terminDuellText: 'Drei Fragen, die Uhr steht so lange still.',
  blase: '{kurz} spricht. Man hört {ihn} auch so.', blaseNuechtern: '{kurz} spricht {im}.', blaseLeer: 'Vier Leute und ein Hund. Der Hund hört zu.',
  schild: 'Nächsten Monat: {kurz}',
  /* Gründe in jeder Rechnung */
  reden: '{kurz}: Reden', vorwurf: '{kurz}: {stichwort}', duell: 'Radioduell', zugehoert: 'Das Land hat zugehört', geprueft: 'Die Presse rechnet nach',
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
    grollt: 'Ich gratuliere nicht, ich nehme zur Kenntnis. Im Parlament rechnen wir sechs Monate nach. Ein Muster liegt bei.',
    zusatz: 'Herr Pahl hat übrigens dich gewählt.',
  },
  hofbund: {
    wartet: 'Vitus Weidacher wartet nebenan. Er redet nicht viel. Man hört es durch die Wand.',
    gratuliert: 'Passt schon. Meine Frau hat für dich gestimmt. Die Kuh hat sich enthalten.',
    grollt: 'Das merke ich mir. Mein Großvater hat sich mal was gemerkt, da redet das Dorf heute noch drüber.',
    zusatz: 'Der Dienstwagen steht noch da. Vitus Weidacher ist zu Fuß gegangen, des Eindrucks wegen.',
  },
  nuechtern: { wartet: '{ganz} wartet nebenan auf das Ergebnis.', gratuliert: 'Glückwunsch zur Wahl. Wir sehen uns im Parlament.', grollt: 'Gewonnen ist gewonnen. Im Parlament wird es jetzt schwerer für dich.', zusatz: '' },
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
  groll: 'Weil du im Radio geflunkert hast, grollt dir {wer} sechs Monate im Parlament.',
  /** Wie das Radioduell ausging. Was am Wahltag davon übrig war, steht daneben in der Rechnung. */
  duell: { gut: 'Das Radioduell hast du {stand} gewonnen, {seine} letzte Rede fiel aus.', offen: 'Das Radioduell endete {stand}, ohne Sieger.', schlecht: 'Das Radioduell ging {stand} verloren.' },
  duellVertreten: 'Beim Radioduell warst du nicht im Studio. Es hat nichts verschoben.', duellZeile: 'Radioduell: {stand}', duellAntworten: 'Deine Antworten',
} as const;

/** In der Zeitung nach deinem Sieg. Den Satz druckt das Blatt ihrer Leute. */
export const WAHLBLATT = {
  arbeiterpartei: '{kurz} verliert und dankt den Wahlhelfern. Er kennt alle mit Namen',
  wirtschaft: '{kurz} verliert. Herr Pahl hat das Ergebnis schon abgeheftet',
  hofbund: '{kurz} verliert. Zur Ernte ist er rechtzeitig wieder daheim',
  nuechtern: '{kurz} hat die Wahl verloren',
  flugblatt: 'Viele haben {kurz} gewählt. Im Radio sagt das niemand.',
} as const;

/* ---------- Radioduell ---------- */

type Antwortart = 'beleg' | 'zu' | 'dick' | 'probe';
export interface Duelltext { beleg: string; zu: string; dick?: string; probe?: string; /** Statt der Sätze oben, wenn nicht gescherzt wird. Was fehlt, ist schon nüchtern. */ nuechtern?: Partial<Record<Antwortart, string>> }
/**
 * Deine Antworten im Radio, für alle drei Figuren gleich. Die Frage ist der Vorwurf selbst (VORWURFTEXTE), bei den letzten drei Einträgen fragt die Moderation oder die Figur.
 * `beleg` geht nur, wenn die Lage stimmt, und nennt Zahlen von heute. `dick` fehlt bei Hunger, Kälte, Krieg und Zoll: Darüber wird nicht geflunkert.
 * `probe` steht im Monat vor der Wahl in der Schlagzeile, wenn du dick aufgetragen hast. Sie muss dann auch stimmen, wenn du inzwischen alles behoben hast.
 */
export const DUELLTEXTE = {
  wort: {
    beleg: 'Das nächste Wort habe ich gehalten. Es steht in derselben Zeitung.', zu: 'Stimmt. Ich habe es versprochen und nicht geschafft.', dick: 'Versprochen war es für nächstes Jahr. Welches, blieb offen.', probe: 'Das Jahr steht in keinem Kalender',
    nuechtern: { dick: 'Dieses Versprechen ist so gut wie erfüllt.', probe: 'Das Versprechen wurde nicht gehalten' },
  },
  hunger: { beleg: 'Die Nahrung reicht wieder, auch für die nächsten zwei Monate.', zu: 'Das hätte nicht passieren dürfen. Es war mein Fehler.' },
  kaelte: { beleg: 'Im Lager liegt heute Kohle für zwei Wintermonate.', zu: 'Niemand hätte frieren dürfen. Dafür stehe ich gerade.' },
  streik: {
    beleg: 'Heute streikt niemand mehr. Ich habe zugehört, spät, aber zugehört.', zu: 'Ich habe zu spät gemerkt, wie wütend alle waren.', dick: 'Das war kein Streik. Das war eine lange Mittagspause.', probe: 'Die Mittagspause dauerte Wochen',
    nuechtern: { beleg: 'Heute wird nirgends mehr gestreikt.', dick: 'So schlimm war es nicht. Kaum jemand hat gestreikt.', probe: 'Der Streik war größer als behauptet' },
  },
  steuer: {
    beleg: 'Die {steuer} liegt bei {n} Prozent. Das kann jeder nachlesen.', zu: 'Das war zu viel verlangt. Mir fiel nichts Besseres ein.', dick: 'Bald zahlt nur noch Steuern, wer das möchte.', probe: 'Es möchte niemand',
    nuechtern: { zu: 'Das war zu viel verlangt. Das Land brauchte Geld.', dick: 'Nächstes Jahr halbiere ich alle Steuern.', probe: 'Halbe Steuern stehen in keinem Haushalt' },
  },
  zensur: {
    beleg: 'Die Presse ist frei. Sie schreibt seitdem schlechter über mich.', zu: 'Die Aufsicht war ein Fehler. Das gebe ich zu.', dick: 'Bei mir darf jeder alles schreiben. Er muss es nur vorher anmelden.', probe: 'Die Anmeldung wurde abgelehnt',
    nuechtern: { beleg: 'Die Presse ist wieder frei.', dick: 'Eine Aufsicht über die Presse gab es nie.', probe: 'Die Aufsicht über die Presse gab es doch' },
  },
  schnaps: {
    beleg: 'Das ist bezahlt. In der Kasse liegen heute {kasse} Geld.', zu: '„{titel}“ war teuer. Es war spät, der Schnaps war gut.', dick: '„{titel}“ bringt das Zehnfache ein. Man muss nur warten können.', probe: 'Wir haben gewartet',
    nuechtern: { zu: '„{titel}“ war zu teuer. Das mache ich nicht wieder.', dick: '„{titel}“ hat sich längst bezahlt gemacht.', probe: 'Bezahlt gemacht hat es sich nicht' },
  },
  zeuge: {
    beleg: 'Ich war inzwischen dort. Wir haben Kaffee getrunken. Er war heiß.', zu: '{zeuge} hat recht. Ich hätte zuhören sollen.', dick: '{zeuge} und ich sind die besten Freunde.', probe: '{zeuge} weiß davon nichts',
    nuechtern: { beleg: 'Ich war inzwischen dort und habe zugehört.', dick: 'Mit {zeuge} ist längst alles geklärt.' },
  },
  wohnungsnot: {
    beleg: 'Im {monat} suchten {damals} Menschen eine Wohnung, heute {heute}.', zu: 'Jeder davon ist einer zu viel. Es steht oben auf meinem Zettel.', dick: 'Niemand sucht mehr eine Wohnung. Die Wohnungen suchen jetzt Menschen.', probe: 'Gesucht hat noch keine Wohnung',
    nuechtern: { dick: 'Bis zum Herbst hat jeder zwei Zimmer mehr.', probe: 'So viele Zimmer sind nicht geplant' },
  },
  arbeitslos: {
    beleg: '{damals} Menschen waren ohne Arbeit, heute {heute}.', zu: 'Es fehlten Betriebe. Da war ich zu langsam.', dick: 'Bei mir hat jeder zwei Stellen, wenn er will.', probe: 'Gefunden wurde höchstens eine',
    nuechtern: { dick: 'Bis zum Herbst verdient jeder das Doppelte.', probe: 'Vom doppelten Lohn weiß kein Betrieb' },
  },
  truemmer: {
    beleg: '{weg} von {anfang} Feldern sind geräumt. Die Schaufeln sind noch warm.', zu: 'Der Schutt hätte längst weg sein müssen. Das ärgert mich auch.', dick: 'Bis Weihnachten ist alles weg. Auch das, was ich nicht kenne.', probe: 'Was die Regierung nicht kennt, liegt noch da',
    nuechtern: { beleg: '{weg} von {anfang} Trümmerfeldern sind geräumt.', dick: 'Bis zum Herbst sieht es überall aus wie früher.', probe: 'So schnell wird es nicht wie früher' },
  },
  hoefe: {
    beleg: 'Erst fehlten {damals} Höfe, heute {heute}.', zu: 'Auf dem Land habe ich zu wenig gebaut.', dick: 'Im Frühjahr wächst an jeder Straßenecke ein Hof.', probe: 'An der Straßenecke wächst Löwenzahn',
    nuechtern: { dick: 'Im Frühjahr gibt es doppelt so viele Höfe.', probe: 'Für doppelt so viele Höfe fehlt das Land' },
  },
  werkstoff: {
    beleg: 'Von {damals} stehenden Betrieben laufen {weg} wieder.', zu: 'Beim Nachschub habe ich mich verrechnet.', dick: 'Die Betriebe stehen nicht. Sie holen Luft.', probe: 'Kein Betrieb hat eine Lunge',
    nuechtern: { dick: 'Der Nachschub ist für zehn Jahre gesichert.', probe: 'Für zehn Jahre reicht der Nachschub nicht' },
  },
  kurios: {
    beleg: 'Darum kümmere ich mich persönlich. Gleich nach allem anderen.', zu: 'Da ist etwas dran. Ich habe es mir notiert.', dick: 'Das war Absicht. Fragt aber nicht, wessen.', probe: 'Der Hausmeister weiß von nichts',
    nuechtern: { beleg: 'Dann sind wir uns ja einig: Es geht voran.', zu: 'Da ist etwas dran. Ich lerne noch dazu.', dick: 'Besser als ich kann es niemand.', probe: 'Fehler macht auch diese Regierung' },
  },
  baustelle: {
    beleg: 'Heute wird wieder gebaut. {n} von 40 Raten sind bezahlt.', zu: 'Das Geld war knapp. Da ging anderes vor.', dick: 'Der Kran ruht sich nur aus. Er hatte viel zu tragen.', probe: 'Der Kran war kerngesund',
    nuechtern: { dick: 'Am großen Werk wurde immer gebaut.', probe: 'Am großen Werk wurde monatelang nicht gebaut' },
  },
  krieg: { beleg: 'Seit {monat} schweigen die Waffen. Die Verwundeten sind wieder daheim.', zu: 'Ich habe diesen Krieg verloren. Die Toten bringt mir keiner zurück.' },
  zoll: { beleg: '{damals} Geld im Monat war der Preis. Dafür ist niemand gefallen.', zu: 'Der Zoll ist teuer. Mehr habe ich nicht erreicht.' },
  /** Worauf die Regierung stolz ist */
  stolz: {
    beleg: 'Aus {anfang} Wohnhäusern sind {n} geworden.', zu: 'Gelungen ist es den Leuten. Ich habe das Band durchgeschnitten.', dick: 'Alles. Und der Rest auch.', probe: 'Vom Rest fehlt jede Spur',
    nuechtern: { zu: 'Gelungen ist es den Leuten im Land, nicht mir.', dick: 'Uns ist alles gelungen.', probe: 'Nicht alles ist gelungen' },
  },
  /** Du hast ihr Versprechen selbst beschlossen. Dann eröffnet die Figur die Runde mit UEBERNOMMENTEXTE. */
  uebernommen: {
    beleg: 'Es gilt seit {monat}. So steht es im Gesetzblatt.', zu: 'Die Vorlage war gut. Danke dafür.', dick: 'Die Idee hatte ich schon als Kind.', probe: 'Auf dem Kinderbild ist ein Bagger',
    nuechtern: { dick: 'Der Vorschlag kam zuerst von mir.', probe: 'Der Vorschlag kam zuerst von {kurz}' },
  },
  /** Letzter Ausweg für Runde 3: Es gibt kein Versprechen, und nach allem anderen wurde schon gefragt. */
  ausblick: {
    beleg: 'Nach der Wahl kommt ein Montag. Das steht im Kalender.', zu: 'Das weiß ich noch nicht. Erst kommt die Wahl.', dick: 'Jedes Dorf bekommt ein Schwimmbad. Das Wasser kommt später.', probe: 'Vom Schwimmbad steht bisher das Schild',
    nuechtern: { beleg: 'Wir machen dort weiter, wo wir heute stehen.', dick: 'Jedes Dorf bekommt ein Krankenhaus.', probe: 'Für so viele Krankenhäuser fehlt das Geld' },
  },
} as const satisfies Record<Vorwurfsart | 'stolz' | 'uebernommen' | 'ausblick', Duelltext>;
/** Worüber im Radio geredet wird. `zukunft` ist das Versprechen der Figur, die Antworten dazu stehen in ZUKUNFTTEXTE. */
export type Duellfrage = keyof typeof DUELLTEXTE | 'zukunft';
export const istDuellfrage = (x: unknown): x is Duellfrage => typeof x === 'string' && (x === 'zukunft' || Object.hasOwn(DUELLTEXTE, x));

/** Runde 3: Antworten auf ihr Versprechen. Schlüssel ist Gesetz und Stufe. Sonst gilt `teuer`, wenn es im Monat Geld kostet, und `sonst`, wenn nicht. */
export const ZUKUNFTTEXTE = {
  'arbeitszeit/2': {
    beleg: 'Dann schafft jeder Betrieb mindestens ein Zehntel weniger. Wer baut die Wohnungen?', zu: 'Weniger Stunden täten allen gut. Das stimmt.', dick: 'Bei mir 35. Bei vollem Lohn. Und freitags Kuchen.', probe: 'Es war kein Kuchen da',
    nuechtern: { dick: 'Bei mir werden es 35 Stunden bei vollem Lohn.', probe: 'Die 35 Stunden stehen in keinem Entwurf' },
  },
  'arbeitszeit/0': {
    beleg: 'Wer 54 Stunden arbeitet, hat keine Zeit mehr zum Einkaufen.', zu: 'Mehr schaffen wollen wir alle. Schlafen auch.', dick: 'Ich schlafe seit Januar nicht. Das reicht fürs ganze Land.', probe: 'Regierung am Schreibtisch schlafend gesehen',
    nuechtern: { zu: 'Mehr schaffen müssen wir alle. Da ist etwas dran.', dick: 'Bei mir schafft das Land doppelt so viel.', probe: 'Doppelt so viel schafft das Land nicht' },
  },
  'hoefe/1': {
    beleg: 'Das kostet {kosten} Geld im Monat. Getankt ist dann noch kein Traktor.', zu: 'Die Höfe brauchen Hilfe. Da sind wir uns einig.', dick: 'Jeder Hof bekommt zwei Traktoren. Einen zum Fahren, einen zum Anschauen.', probe: 'Angekommen ist der zum Anschauen, als Foto',
    nuechtern: { beleg: 'Das kostet {kosten} Geld im Monat. Jemand muss es bezahlen.', dick: 'Jeder Hof bekommt bald zwei Traktoren.', probe: 'So viele Traktoren gibt es nicht' },
  },
  teuer: {
    beleg: 'Das kostet {kosten} Geld im Monat. Davon war heute keine Rede.', zu: 'Die Idee ist gut. Ich hätte sie gern selbst gehabt.', dick: 'Das gibt es bei mir doppelt, und schon ab morgen.', probe: 'Morgen ist vorbei, und wir warten',
    nuechtern: { zu: 'Die Idee ist gut. Darüber müssen wir reden.', dick: 'Das gibt es bei mir doppelt, und ohne Kosten.', probe: 'Ohne Kosten geht es nicht' },
  },
  sonst: {
    beleg: 'Im Parlament zähle ich heute {ja} von 100 Stimmen dafür. Nötig sind {noetig}.', zu: 'Die Idee ist gut. Ich hätte sie gern selbst gehabt.', dick: 'Das gibt es bei mir doppelt, und schon ab morgen.', probe: 'Morgen ist vorbei, und wir warten',
    nuechtern: { zu: 'Die Idee ist gut. Darüber müssen wir reden.', dick: 'Das gibt es bei mir schon ab morgen.', probe: 'Ab morgen gab es davon nichts' },
  },
} as const satisfies Record<string, Duelltext>;

/** Alles, was im Studio sonst zu lesen ist, dazu die Einladung und warum etwas nicht geht */
export const DUELLRAHMEN = {
  einladung: {
    titel: 'Radioduell', text: 'Der Landesrundfunk lädt dich und {ganz} ins Studio. Drei Fragen, die Uhr steht so lange still.',
    weg: 'Elsbeth Wiegand schicken', wegText: 'Sie antwortet höflich und ausweichend. Es ändert nichts.',
    hin: 'Ins Studio gehen', hinText: 'Zu jeder Frage gibt es bis zu drei Antworten. Was sie bringen und kosten, steht vorher dabei.',
    /** Was auf dem Spiel steht, in der Einladung und unten im Studio. `rede` fehlt, wenn du dort schon warst. */
    einsatz: 'Zwei Runden für dich: überall {plus}{rede}. Zwei für {ihn}: überall {minus}.', rede: ', und {seine} letzte Rede {im} fällt aus',
    redeLeer: '{Seine} letzte Rede {im} zieht ohnehin nicht mehr, denn du warst dort.',
    /** Mehr sagt die Beraterin nicht dazu. */
    ursache: 'Elsbeth Wiegand hat nachgesehen: Am unzufriedensten sind gerade die {gruppe}. {n} von 100 {n|ist|sind} für dich.',
  },
  begruessung: 'Guten Abend. Im Studio begrüßen wir die Regierung, der wir viel verdanken. Ferner ist {ganz} da.', begruessungNuechtern: 'Guten Abend. Im Studio sind die Regierung und {ganz}.',
  stolzfrage: 'Was ist der Regierung am besten gelungen? Nur die Ruhe, es gibt so viel.', stolzfrageNuechtern: 'Was ist der Regierung am besten gelungen?',
  zukunftsfrage: 'Und was sagt die Regierung dazu?', ausblickfrage: 'Und was kommt nach der Wahl?',
  /** Bevor es um etwas geht, das niemand belegen kann */
  genugZahlen: 'Zahlen hatten wir heute genug.',
  /** Der Vorwurf ist längst vom Tisch, und die Figur merkt es beim Vorlesen selbst. {monat} ist ihr Antritt. */
  erledigt: {
    arbeiterpartei: 'Moment. Der Zettel ist vom {monat}. Das ist ja erledigt! Wer hat das nicht abgehakt?',
    wirtschaft: 'Ich korrigiere: Stand {monat}, inzwischen erledigt. Herr Pahl, den neuen Zettel bitte.',
    hofbund: 'Ah. Der Zettel ist vom {monat}, und erledigt ist es auch. Ich hätte die Brille nehmen sollen.',
    nuechtern: 'Ich sehe gerade: Das ist inzwischen anders.',
  },
  /** Je Runde eine, wenn der Beleg fehlt */
  ausweichen: ['Das ist eine sehr gute Frage. Nächste Frage.', 'Dazu liegt mir kein Bericht vor. Ich habe auch nicht gefragt.', 'Darüber reden wir, wenn wir darüber reden.'],
  ausweichenNuechtern: ['Dazu habe ich heute keine Zahlen.', 'Das prüfen wir noch.', 'Darauf habe ich heute keine Antwort.'],
  /** Es war erledigt, aber heute stimmt es nicht mehr. Erledigt bleibt erledigt, nur eine Zahl gibt es dann nicht. */
  belegFrueher: 'Im {monat} war das erledigt. {kurz} hat es selbst gestrichen.', belegVerjaehrt: 'Das ist ein Jahr her und längst bezahlt.',
  rolle: { beleg: '✓ Mit Beleg', ausweichen: 'Ausweichen', zu: 'Zugeben', dick: '! Dick auftragen' },
  runde: { du: 'Runde für dich', sie: 'Runde an {kurz}', offen: 'Runde bleibt offen' },
  folge: { gewonnen: 'Damit gewinnst du, überall {zahl}', verloren: 'Damit verlierst du, überall {zahl}', zugehoert: 'Das Land hat zugehört, überall {zahl}', halb: '{Sein} Vorwurf wirkt nur noch halb', halbPunkte: '{Sein} Vorwurf wirkt nur noch halb, das sind heute +{punkte} Punkte', spaeter: '{monat}: {gruppe} {zahl}', aerger: 'Das ärgert die andere Seite: {gruppe} {zahl}', freude: 'Das gefällt der anderen Seite: {gruppe} {zahl}', wahltag: 'Der Beifall verklingt, am Wahltag bleiben etwa: {gruppe} {zahl}', groll: 'Gewinnst du die Wahl, grollt dir {wer} {monate} Monate im Parlament', rede: 'Die letzte Rede im {monat} fällt aus', zugegeben: 'Zugegeben, wirkt nur noch halb: {stichwort}' },
  saal: {
    beleg: ['Beifall. Ein Stuhl fällt um.', 'Beifall, sogar aus der dritten Reihe.', '{kurz} blättert. Das Blatt ist leer.'],
    ausweichen: ['Niemand klatscht. Jemand sucht den Musiksender.', 'Die Moderation dankt für die Kürze.', 'Man hört die Uhr.'],
    zu: ['Stille. Dann nickt jemand.', 'Es wird kurz ruhig. Das kennt man hier nicht.', 'Jemand sagt: Na also.'],
    dick: ['Gelächter. Ein Reporter schreibt sehr schnell mit.', 'Tosender Beifall. Der Reporter spitzt den Bleistift.', 'Der Saal steht. Der Reporter sitzt und rechnet.'],
  },
  saalNuechtern: {
    beleg: ['Beifall.', 'Der Saal klatscht.', 'Viele im Saal nicken.'],
    ausweichen: ['Kein Beifall.', 'Der Saal wartet auf eine Antwort.', 'Im Saal bleibt es still.'],
    zu: ['Ruhe im Saal.', 'Der Saal hört zu.', 'Einige im Saal nicken.'],
    dick: ['Beifall. Die Presse schreibt mit.', 'Lauter Beifall. Die Presse notiert auch das.', 'Der Saal steht auf. Die Presse will es prüfen.'],
  },
  /** `dick`: gewonnen, aber geflunkert. `weg`: Du bist nicht bis zum Ende geblieben. */
  schluss: {
    gut: '{stand}. {kurz} gratuliert und nennt es ein Unentschieden. Die letzte Rede fällt aus, wegen Heiserkeit.',
    offen: '{stand}. Zwei Runden hat niemand. Beide Seiten feiern trotzdem.',
    schlecht: '{stand}. Der Saal klatscht für {ihn}. Im Protokoll des Landesrundfunks steht: Husten.',
    dick: '{stand}. {kurz} sagt die letzte Rede ab. In den Redaktionen brennt heute lange Licht.',
    weg: '{stand}. Du warst vor dem Ende weg. Die Sendung lief mit Musik weiter.',
  },
  schlussNuechtern: { gut: '{stand}. Du gewinnst das Duell. {kurz} sagt die letzte Rede ab.', offen: '{stand}. Zwei Runden hat niemand, also gibt es keinen Sieger.', schlecht: '{stand}. {kurz} gewinnt das Duell.', dick: '{stand}. Du gewinnst das Duell. Die Presse prüft, was du gesagt hast.', weg: '{stand}. Du warst vor dem Ende weg. Die übrigen Fragen blieben offen.' },
  /* Beschriftungen im Studio */
  rundenzahl: 'Runde {n} von {von}', stand: '{du} zu {sie}', land: 'Stimmung im Land', vorher: 'vorher', jetzt: 'jetzt',
  /** Unten im Studio, sobald nicht mehr alles möglich ist. Vorher steht dort der Einsatz aus der Einladung. */
  regel: { gut: 'Zwei Runden für dich: Das Duell ist gewonnen.', schlecht: 'Zwei Runden für {ihn}: Das Duell ist verloren.', knapp: 'Gewinnen kannst du nicht mehr. Zwei Runden für {ihn}: überall {minus}.', niemand: 'Zwei Runden schafft heute niemand mehr. Das Duell bleibt offen.' }, quelle: 'Zahlen aus deinem Land, Stand {datum}',
  weiter: 'Nächste Frage', ergebnis: 'Zum Ergebnis', zurueck: 'Zurück ins Land', zeitungen: 'Was die Zeitungen schreiben',
  meldungGeprueft: 'Die Presse hat nachgerechnet, was du im Radio gesagt hast. {gruppe} {zahl}.',
  /* Warum etwas nicht geht, und was stattdessen */
  nein: {
    zuFrueh: 'Das Studio ist noch zu. Eingeladen wirst du im {datum}.', zu: 'Das Studio ist zu. Reden kannst du noch im Land.', vertreten: 'Elsbeth Wiegand war schon für dich im Studio. Reden kannst du noch im Land.',
    drin: 'Du sitzt schon im Studio. Weiter geht es mit Frage {n}.', draussen: 'Geh erst ins Studio, dann kommen die Fragen.', fertig: 'Das Duell ist vorbei. Reden kannst du noch im Land.',
    beantwortet: 'Diese Frage ist schon beantwortet. Weiter geht es mit Frage {n}.', zuWeit: 'So weit ist die Sendung noch nicht. Erst kommt Frage {n}.', unbekannt: 'Diese Antwort gibt es nicht. Nimm eine, die auf den Karten steht.',
    ernst: 'Darüber wird nicht geflunkert. Belege es oder gib es zu.', ernstOhne: 'Darüber wird nicht geflunkert. Gib es zu oder weich aus.',
  },
} as const;
