import { WAREN, type Bauangebot, type GebaeudeTyp, type Mengen } from '../schnittstelle';

export function zeigeBaumenue(
  wurzel: HTMLElement,
  angebot: Bauangebot[],
  gewaehlt: GebaeudeTyp | null,
  beiWahl: (typ: GebaeudeTyp | null) => void,
): void {
  wurzel.replaceChildren();
  let gruppe = '';
  for (const eintrag of angebot) {
    if (eintrag.gruppe !== gruppe) {
      gruppe = eintrag.gruppe;
      const titel = document.createElement('h2');
      titel.textContent = gruppe;
      wurzel.append(titel);
    }
    const knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.dataset.typ = eintrag.typ;
    if (eintrag.typ === gewaehlt) knopf.classList.add('aktiv');
    knopf.append(eintrag.name);
    const kosten = document.createElement('small');
    kosten.textContent = `${kostenText(eintrag.kosten, eintrag.geld)} · ${eintrag.bauzeit} s`;
    knopf.append(kosten);
    knopf.title = eintrag.beschreibung;
    knopf.addEventListener('click', () => beiWahl(gewaehlt === eintrag.typ ? null : eintrag.typ));
    wurzel.append(knopf);
  }
}

export function kostenText(kosten: Mengen, geld: number): string {
  const teile = Object.entries(kosten).map(([ware, menge]) => `${menge} ${WAREN[ware as keyof typeof WAREN].name}`);
  teile.push(`${geld} Geld`);
  return teile.join(', ');
}
