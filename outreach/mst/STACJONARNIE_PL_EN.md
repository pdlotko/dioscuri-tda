# 12 kart MST z odpowiedziami na odwrocie

Talia MST-01-MST-12 jest dostępna po polsku i angielsku. Na awersie jest ważony graf i zadanie; na odwrocie wybrane krawędzie minimalnego drzewa, ich wagi i minimalny koszt. ODG pozwala edytować całość w OpenOffice Draw.

## Pliki do pobrania

- [12 kart - polski](pdf/MST_12_kart_PL_A4_duplex.pdf) — PDF, PL. 12 ponumerowanych kart dwustronnych: 12 stron A4, po dwie karty na stronie. Zadania i pasujące odwroty.
- [12 kart - angielski](pdf/MST_12_kart_EN_A4_duplex.pdf) — PDF, EN. 12 ponumerowanych kart dwustronnych: 12 stron A4, po dwie karty na stronie. Zadania i pasujące odwroty.
- [Edytowalne karty Draw - polski](editable/MST_12_kart_PL.odg) — ODG, PL. OpenOffice Draw: natywne pola tekstowe, linie i kształty. Numery, grafiki oraz napisy można edytować.
- [Edytowalne karty Draw - angielski](editable/MST_12_kart_EN.odg) — ODG, EN. OpenOffice Draw: natywne pola tekstowe, linie i kształty. Numery, grafiki oraz napisy można edytować.
- [Starszy układ: 12 dużych plansz i osobny klucz](pdf/MST_plansze_i_klucz.pdf) — PDF, PL. 15 stron A4 poziomo. Alternatywny większy wydruk: plansze 1-12 jednostronnie, klucz 13-15 osobno. Ten starszy plik nie ma układu awers-rewers.
- [Przykładowa plansza — plik wektorowy](cards/01_warmup_cycle_plansza.svg) — SVG, PL. Pierwsza plansza w formacie SVG. To edytowalna grafika wektorowa, nie natywny dokument OpenOffice.
- [Odpowiedź do przykładowej planszy — SVG](cards/01_warmup_cycle_rozwiazanie.svg) — SVG, PL. Przykładowe optimum dla pierwszej planszy. Pełny zestaw 24 plików SVG — plansz i odpowiedzi — jest w katalogu cards/ paczki MST.

## Druk i przygotowanie

1. Pobierz nowy PDF z 12 kartami w PL albo EN. Ustaw A4 pionowo, skalę 100% i druk dwustronny z obrotem po długiej krawędzi.
2. Zacznij od stron 1-2: zadania MST-01 i MST-02 mają na drugiej stronie odpowiedzi o tych samych numerach, w tych samych górnych i dolnych pozycjach.
3. Całość ma 12 stron na 6 arkuszach dwustronnych. Wytnij dwie karty z każdego arkusza po ramkach i środkowej linii. Marginesy mają 15 mm; karta 180 x 133,5 mm.
4. Możesz zalaminować karty i zaznaczać wybrane krawędzie markerem suchościeralnym. Odpowiedź pozostaje zakryta do zakończenia próby.
5. Starszy 15-stronicowy PDF jest osobną alternatywą z większymi planszami. Drukuj jego strony 1-12 jednostronnie, a 13-15 osobno dla prowadzącego.

## Potrzebne materiały

Dwustronna karta dla osoby lub zespołu, ołówek albo marker oraz kartka do dodawania kosztów. Długości sznurków nie są potrzebne: koszty są wydrukowane przy krawędziach.

## Gra przy stole

1. Wybierz planszę. Wolno zaznaczać tylko połączenia, które są już na niej narysowane.
2. Połącz wszystkie punkty w jedną sieć bez cyklu. Dla n punktów gotowe drzewo musi mieć n−1 wybranych krawędzi.
3. Dodaj wagi wybranych krawędzi. Liczby oznaczają koszty, a nie długości odcinków na rysunku.
4. Spróbuj zmniejszyć sumę, zachowując połączenie wszystkich punktów. Samo posiadanie n−1 krawędzi nie wystarcza, jeśli część punktów jest odłączona.
5. Po próbie odwróć kartę. Sprawdź spójność, brak cyklu i sumę kosztów, a następnie porównaj ją z minimum na odwrocie.
6. Inny zestaw krawędzi niż pokazany w kluczu również może być poprawny, jeśli tworzy drzewo i ma ten sam minimalny koszt.

## Wersje i uwagi

- Nowa talia PDF oraz natywne edytowalne źródła ODG są w PL/EN. Grafy, liczby i napisy w ODG są osobnymi elementami, nie obrazami całych stron.
- Karty MST-05, MST-09 i MST-12 mają kilka minimalnych drzew. Odwroty pokazują po jednym; inne drzewo o tym samym minimalnym koszcie także jest poprawne.
- Numery kart odpowiadają 12 planszom podstawowego katalogu. Dane odpowiedzi i program ich obliczania są w print/, a notebook nadal służy do rozbudowy katalogów.
- Starszy PDF, 24 SVG i raport matematyczny pozostają osobnymi materiałami. Instrukcje nowego druku dwustronnego dotyczą plików z nazwą 12_kart.

---

# 12 MST cards with answers on the back

The MST-01-MST-12 deck is available in Polish and English. The front shows a weighted graph and challenge; the back shows a minimum spanning tree, selected edge weights and the minimum total cost. Edit the complete deck in OpenOffice Draw using ODG.

## Downloads

- [12 cards - Polish](pdf/MST_12_kart_PL_A4_duplex.pdf) — PDF, PL. 12 numbered double-sided cards: 12 A4 pages, two cards per page. Challenges and matching backs.
- [12 cards - English](pdf/MST_12_kart_EN_A4_duplex.pdf) — PDF, EN. 12 numbered double-sided cards: 12 A4 pages, two cards per page. Challenges and matching backs.
- [Editable Draw cards - Polish](editable/MST_12_kart_PL.odg) — ODG, PL. OpenOffice Draw: native text boxes, lines and shapes. Edit card numbers, diagrams and labels.
- [Editable Draw cards - English](editable/MST_12_kart_EN.odg) — ODG, EN. OpenOffice Draw: native text boxes, lines and shapes. Edit card numbers, diagrams and labels.
- [Earlier layout: 12 large boards and a separate key](pdf/MST_plansze_i_klucz.pdf) — PDF, PL. 15 landscape A4 pages. An alternative larger print: boards 1-12 single-sided, key 13-15 separately. This older file is not arranged in front/back pairs.
- [Example board — vector file](cards/01_warmup_cycle_plansza.svg) — SVG, PL. The first board as SVG. This is editable vector artwork, not a native OpenOffice document.
- [Answer to the example board — SVG](cards/01_warmup_cycle_rozwiazanie.svg) — SVG, PL. An example optimum for the first board. The complete MST package contains 24 board-and-answer SVG files in its cards/ folder.

## Printing and preparation

1. Download the new 12-card PDF in PL or EN. Select portrait A4, 100% / actual-size scaling, and double-sided printing with a long-edge flip.
2. Start with pages 1-2: MST-01 and MST-02 challenges have matching numbered answers on page 2, in the same top and bottom positions.
3. The full deck has 12 pages on 6 double-sided sheets. Cut two cards from each sheet along the frames and centre line. Margins are 15 mm; each card is 180 x 133.5 mm.
4. You can laminate cards and mark selected edges with a dry-erase marker. Keep the answer hidden until the attempt is finished.
5. The older 15-page PDF is a separate alternative with larger boards. Print pages 1-12 single-sided and pages 13-15 separately for the facilitator.

## Equipment

A double-sided card for each participant or team, a pencil or marker, and paper for adding costs. No cord lengths are needed: edge costs are printed on the graph.

## Playing at a table

1. Choose a board. You may select only connections already drawn on it.
2. Connect all vertices into one network without a cycle. A completed tree on n vertices has n−1 selected edges.
3. Add the weights of the selected edges. The numbers represent costs, not the lengths of the drawn segments.
4. Try to reduce the total while keeping all vertices connected. Having n−1 edges alone is not sufficient if some vertices are disconnected.
5. After the attempt, turn the card over. Check connectedness, absence of cycles and the sum of costs, then compare it with the minimum on the back.
6. A different selection from the key can also be correct if it is a spanning tree with the same minimum total cost.

## Editions and notes

- The new PDF deck and native editable ODG sources are in PL/EN. ODG graphs, numbers and text are separate objects, not flattened page images.
- MST-05, MST-09 and MST-12 have several minimum spanning trees. The backs show one each; another spanning tree with the same minimum total cost is also correct.
- Card numbers match the 12 boards in the base catalogue. Answer data and their computation program are in print/; the notebook continues to support new catalogues.
- The older PDF, 24 SVGs and mathematical report remain separate resources. New duplex instructions apply to files whose names contain 12_kart.

---
