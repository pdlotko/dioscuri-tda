# 16 kart TSP i gra ze sznurkiem

Pełny zestaw: 16 dwustronnych kart w PL/EN, wzornik mapy 320 x 320 mm i instrukcja budowy fizycznego demonstratora. Mapa służy zwykle do rozmieszczenia kołków w desce, między którymi prowadzi się sznurek. Pola na końcowe długości sznurków pozostają puste do pomiarów.

## Pliki do pobrania

- [16 kart - polski](pdf/TSP_16_kart_PL_A4_duplex.pdf) — PDF, PL. 16 ponumerowanych kart dwustronnych: 16 stron A4, po dwie karty na stronie. Zadania i pasujące odwroty.
- [16 kart - angielski](pdf/TSP_16_kart_EN_A4_duplex.pdf) — PDF, EN. 16 ponumerowanych kart dwustronnych: 16 stron A4, po dwie karty na stronie. Zadania i pasujące odwroty.
- [Edytowalne karty Draw - polski](editable/TSP_16_kart_PL.odg) — ODG, PL. OpenOffice Draw: natywne pola tekstowe, linie i kształty. Numery, grafiki oraz napisy można edytować.
- [Edytowalne karty Draw - angielski](editable/TSP_16_kart_EN.odg) — ODG, EN. OpenOffice Draw: natywne pola tekstowe, linie i kształty. Numery, grafiki oraz napisy można edytować.
- [Mapa do montażu - 4 arkusze A4, 1:1](board/TSP_mapa_Polski_4xA4_1do1.pdf) — PDF, PL-EN. Druk jednostronny 100%. Złóż wzornik o rozmiarze strony 320 × 320 mm z zakładkami 10 mm. Belka 100 mm pozwala sprawdzić skalę.
- [Wzornik mapy - pełne 320 x 320 mm](board/TSP_mapa_Polski_320mm.pdf) — PDF, PL. Wzornik 17 miast do rozmieszczenia kołków w desce. To przyjęte źródło geometrii tras. Pełny format wymaga większego arkusza albo wersji 4 x A4 powyżej.
- [Wzornik mapy - SVG](board/TSP_mapa_Polski_320mm.svg) — SVG, PL. Wariant SVG z tą samą geometrią co PDF (różnice położenia poniżej 0,02 mm). Rysunek i napisy są osadzoną bitmapą.
- [Mapa w OpenOffice Draw](board/TSP_mapa_Polski_320mm.odg) — ODG, PL. Rozmiar mapy wyrównany do referencyjnego PDF. Nazwy miast są edytowalne; kontur i punkty pozostają bitmapą.
- [Przygotowanie deski, kołków i gry - instrukcja](board/TSP_przygotowanie_PL_EN.pdf) — PDF, PL-EN. Instrukcja PL/EN: druk, przeniesienie punktów, montaż kołków, mierzenie sznurków, zasady gry i tabela długości geometrycznych.
- [Obliczone długości geometryczne - 16 tras](board/TSP_dlugosci_referencyjne.csv) — CSV, NONE. Odległości między środkami miast wzornika 1:1, w cm. Nie obejmują mocowania, sposobu owijania kołków ani ustalonego zapasu.
- [Tabela długości sznurków](print/TSP_dlugosci_sznurkow.csv) — CSV, PL. Wpisz centymetry przy kodach TSP-01-TSP-16. Wszystkie długości są na razie puste. Otwórz w Calc: UTF-8, separator średnik.
- [Archiwum: pierwotne 4 karty](pdf/TSP_karty_PL.pdf) — PDF, PL. Dawne wydanie z długościami dla wcześniejszej makiety. Do nowych pomiarów użyj numerowanej talii powyżej.
- [Archiwum: pierwotny projekt Draw](editable/TSP_karty_archiwalne_PL.odg) — ODG, PL. Oryginalny projekt czterech kart. Teksty są edytowalne, ilustracje tras na odwrotach są obrazami.

## Druk i przygotowanie

1. Najpierw pobierz instrukcję przygotowania i wzornik mapy. Mapę 4 x A4 drukuj jednostronnie, 100%, złącz z zakładką 10 mm i sprawdź belkę 100 mm. Zaznacz na desce środki punktów i zamontuj kołki; pełny wzornik ma 320 x 320 mm.
2. Pobierz PDF PL lub EN. Ustaw A4 pionowo, skalę 100% (rzeczywisty rozmiar) oraz druk dwustronny z obrotem po długiej krawędzi.
3. Najpierw wydrukuj strony 1-2. Na pierwszej są zadania TSP-01 i TSP-02, na drugiej pasujące odwroty w tych samych górnych i dolnych pozycjach. Sprawdź zgodność numerów.
4. Cała talia ma 16 stron, czyli 8 arkuszy dwustronnych. Wytnij po dwie karty wzdłuż zewnętrznych ramek i środkowej linii. Marginesy mają 15 mm, karta 180 x 133,5 mm.
5. Przygotuj sznurki dla fizycznej makiety i oznacz je tymi samymi kodami TSP-01-TSP-16. Wpisz długości w puste pola albo w tabelę CSV; po uzupełnieniu można ponownie wygenerować karty.
6. Do zmiany napisów lub grafiki otwórz ODG w OpenOffice Draw. Przed drukiem zmienionej talii ponownie sprawdź pierwszą parę stron.

## Potrzebne materiały

Deska mieszcząca wzornik 320 x 320 mm, 17 stabilnych kołków, mapa, karty, sznurek i miarka. Obecne zadania korzystają z 15 miast; Bydgoszcz i Kielce na razie nie są używane. Do każdej karty przygotuj sznurek oznaczony jej kodem.

## Gra przy stole

1. Wybierz kartę i odpowiadający jej numerem sznurek. Przeczytaj start, metę i listę miast. Jeśli długość jest jeszcze pusta, prowadzący dobiera ją dla przygotowanej mapy.
2. Poprowadź sznurek od startu przez wymagane miasta do mety. Każde wymagane miasto odwiedź raz; jeśli start i meta są tym samym miastem, wróć do niego na końcu.
3. Porównuj kolejności odwiedzania miast i szukaj krótszej trasy. Mierz sznurek na tej samej makiecie i w tej samej skali.
4. Sprawdź, czy trasa mieści się w ustalonym zapasie. Odwrotu użyj do omówienia dołączonego przykładu trasy.
5. Dla nowej mapy przygotuj osobne zadanie i sprawdź wynik. Notebook TSP umożliwia tworzenie nowych zestawów punktów i dokładne obliczenia dla obsługiwanych wielkości plansz.

## Wersje i uwagi

- Wzornik jest przeznaczony przede wszystkim do rozmieszczenia kołków w desce. Wydruk można pozostawić jako podpisane tło demonstratora.
- Odwroty kart i długości geometryczne przeliczono dla punktów dostarczonego PDF 320 x 320 mm. Katalog gry internetowej zachowuje własne współrzędne; zadania mają te same numery, miasta i końce.
- Na rewersie podano orientacyjną długość między środkami. Końcowe długości sznurków ustalamy po próbach na kołkach, z wybranym mocowaniem i zapasem. Nie wpisano ich automatycznie do pustych pól na awersach.
- Pierwotne PDF/SVG mapy i stary ODG miały różne rozmiary samego rysunku. Dołączony ODG wyrównano do PDF; dawnych wartości 94, 81, 63,5 i 80,5 nie traktujemy jako jednej kalibracji.
- Nowe karty ODG mają natywne teksty i figury. W ODG samej mapy edytowalne są etykiety, natomiast kontur i punkty są bitmapą. Wszystkie programy i dane do odtworzenia materiałów są w paczce.

---

# 16 TSP cards and playing with string

Complete kit: 16 double-sided PL/EN cards, a 320 x 320 mm map template and instructions for building a physical demonstrator. The map is normally used to position pegs in a board, with cord running between them. Final cord-length fields remain blank until measurements.

## Downloads

- [16 cards - Polish](pdf/TSP_16_kart_PL_A4_duplex.pdf) — PDF, PL. 16 numbered double-sided cards: 16 A4 pages, two cards per page. Challenges and matching backs.
- [16 cards - English](pdf/TSP_16_kart_EN_A4_duplex.pdf) — PDF, EN. 16 numbered double-sided cards: 16 A4 pages, two cards per page. Challenges and matching backs.
- [Editable Draw cards - Polish](editable/TSP_16_kart_PL.odg) — ODG, PL. OpenOffice Draw: native text boxes, lines and shapes. Edit card numbers, diagrams and labels.
- [Editable Draw cards - English](editable/TSP_16_kart_EN.odg) — ODG, EN. OpenOffice Draw: native text boxes, lines and shapes. Edit card numbers, diagrams and labels.
- [Mounting template - four A4 sheets, actual size](board/TSP_mapa_Polski_4xA4_1do1.pdf) — PDF, PL-EN. Print single-sided at 100%. Assemble the template with a 320 × 320 mm page area and 10 mm overlaps. A 100 mm bar checks the scale.
- [Map template - full 320 x 320 mm](board/TSP_mapa_Polski_320mm.pdf) — PDF, PL. 17-city template for positioning pegs in a board. This is the adopted route-geometry reference. The full size needs larger paper or the four-A4 version above.
- [Map template - SVG](board/TSP_mapa_Polski_320mm.svg) — SVG, PL. SVG version with the same geometry as the PDF (placement differences below 0.02 mm). Artwork and labels form an embedded bitmap.
- [Map in OpenOffice Draw](board/TSP_mapa_Polski_320mm.odg) — ODG, PL. Map dimensions aligned with the reference PDF. City labels are editable; the outline and points remain a bitmap.
- [Preparing the peg board and game - guide](board/TSP_przygotowanie_PL_EN.pdf) — PDF, PL-EN. PL/EN guide: printing, transferring points, installing pegs, measuring cords, game rules and geometric reference lengths.
- [Calculated geometric lengths - 16 routes](board/TSP_dlugosci_referencyjne.csv) — CSV, NONE. Centre-to-centre distances on the actual-size template, in cm. They do not include attachments, peg routing or the chosen allowance.
- [Cord-length table](print/TSP_dlugosci_sznurkow.csv) — CSV, PL. Enter centimetres beside TSP-01-TSP-16. All lengths are currently blank. Open in Calc using UTF-8 and a semicolon separator.
- [Archive: the original 4 cards](pdf/TSP_karty_PL.pdf) — PDF, PL. The old edition has lengths for the earlier physical board. Use the numbered deck above for new measurements.
- [Archive: original Draw project](editable/TSP_karty_archiwalne_PL.odg) — ODG, PL. Original four-card project. Text is editable; the reverse-side route illustrations are images.

## Printing and preparation

1. First download the preparation guide and map template. Print the four-A4 map single-sided at 100%, join with 10 mm overlaps and check the 100 mm bar. Transfer point centres to the board and install pegs; the assembled template is 320 x 320 mm.
2. Download the PL or EN PDF. Select portrait A4, 100% / actual-size scaling, and double-sided printing with a long-edge flip.
3. Test pages 1-2 first. Page 1 has TSP-01 and TSP-02 challenges; page 2 has their matching backs in the same top and bottom positions. Check the numbers.
4. The full deck is 16 pages on 8 double-sided sheets. Cut two cards from each sheet along the outer frames and centre line. Margins are 15 mm; each card is 180 x 133.5 mm.
5. Prepare cords for the physical map and label them TSP-01-TSP-16. Enter lengths in the blank card fields or CSV table; the cards can be regenerated after measurements.
6. Open the ODG in OpenOffice Draw to change text or artwork. Test the first front/back pair again before printing an edited deck.

## Equipment

A board fitting the 320 x 320 mm template, 17 stable pegs, the map, cards, cord and a ruler. Current challenges use a pool of 15 cities; Bydgoszcz and Kielce are currently unused. Label each prepared cord with its card code.

## Playing at a table

1. Choose a card and the cord bearing the same code. Read the start, finish and city list. If the length is still blank, the facilitator sets it for the prepared map.
2. Run the string from the start through the required cities to the finish. Visit each required city once; if the start and finish are the same city, return to it at the end.
3. Compare visit orders and look for a shorter route. Measure string on the same board at the same scale.
4. Check whether the route fits the agreed budget. Use the reverse to discuss the supplied route example.
5. For a new map, prepare a separate challenge and verify its answer. The TSP notebook supports new point sets and exact calculations within its supported board sizes.

## Editions and notes

- The template is primarily for positioning pegs in a board. The printout can remain as the labelled background of the demonstrator.
- Card backs and geometric lengths have been recomputed for the supplied 320 x 320 mm PDF template. The online game retains its own coordinates; challenge numbers, city sets and endpoints match.
- Each back gives an approximate centre-to-centre length. Final cord lengths are set after trials with the actual pegs, attachments and allowance. They have not been copied automatically into the blank front-side fields.
- The original map PDF/SVG and old ODG used different artwork sizes. The included ODG has been aligned with the PDF; the old values 94, 81, 63.5 and 80.5 are not treated as one calibration.
- New card ODGs contain native text and drawing objects. In the map ODG, labels are editable while the outline and points are a bitmap. Reproduction programs and data are included in the package.

---
