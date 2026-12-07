# Karty do druku i gra w grafy przy stole

Talia w językach polskim i angielskim zawiera te same 60 kart i 61 różnych rozwiązań. Każdy graf zawiera cykl. Poniżej są PDF-y obu talii, angielska instrukcja gry przy stole oraz osobne polskie ćwiczenie z odpowiedzią.

## Pliki do pobrania

- [60 kart do druku — polski](pdf/Gra_w_grafy_60_kart_A4_duplex.pdf) — PDF, PL. 30 stron A4, cztery karty na stronie. Zadania i odpowiadające im rozwiązania są przygotowane do druku dwustronnego.
- [60 kart do druku — angielski](pdf/Game_of_Graphs_60_cards_EN_A4_duplex.pdf) — PDF, EN. Ta sama talia 60 zadań i 61 rozwiązań co w wersji polskiej. Angielskie napisy; 30 stron A4, cztery karty na stronie, do druku dwustronnego.
- [Zasady gry przy stole — angielski](pdf/Game_of_Graphs_tabletop_guide_EN.pdf) — PDF, EN. Angielskie zasady dla aktualnej talii: materiały, przygotowanie i liczenie otwartych szlaków oraz cykli prostych.
- [Zasady i ćwiczenie na papierze — polski](pdf/Gra_w_grafy_zasady_i_plansza.pdf) — PDF, PL. Dwie strony: pierwsza zawiera zasady i zadanie na pięciu punktach A–E; druga pokazuje rozwiązanie. To konkretne ćwiczenie, a nie pusta uniwersalna plansza.

## Druk i przygotowanie

1. Pobierz PDF z 60 kartami w wybranym języku. Ustaw A4 pionowo, skalę 100% oraz druk dwustronny z obrotem po długiej krawędzi.
2. Najpierw wydrukuj strony 1–2 i sprawdź dopasowanie numerów kart oraz odpowiedzi. Pełna talia to 30 stron na 15 arkuszach.
3. Wytnij po cztery karty z arkusza. Na odwrotach są wszystkie nieizomorficzne rozwiązania warunków danej karty.
4. Jeżeli używasz osobnego polskiego ćwiczenia na papierze, wydrukuj jego stronę 1 dla uczestników, a stronę 2 osobno dla prowadzącego.

## Potrzebne materiały

Na zespół: talia, dziewięć znaczników wierzchołków i dziewięć odcinków do krawędzi — wystarczą do całej talii 60 kart. Można używać patyczków albo elastycznych sznurków. Przyda się kartka do zapisywania wyników. Odcinki mogą mieć różne długości; krawędzie można też rysować na kartce.

## Gra przy stole

1. Wybierz kartę. Przygotuj dokładnie podaną liczbę wierzchołków i krawędzi. Ułóż jeden spójny graf z co najmniej jednym cyklem.
2. Łącz tylko różne wierzchołki. Między tą samą parą może być najwyżej jedna krawędź. Skrzyżowanie odcinków nie tworzy nowego punktu.
3. Policz otwarte szlaki każdej długości: żadnej krawędzi nie wolno w danym szlaku powtórzyć, ale do wierzchołka wolno wracać. Początek i koniec muszą być różne.
4. Szlak i jego odwrócenie liczymy raz. Różne trasy między tą samą parą punktów liczymy osobno. Na karcie tabela zaczyna się od długości 2; szlaków długości 1 jest tyle, ile krawędzi.
5. Osobno policz cykle proste: poza powrotem do początku nie powtarzają wierzchołków. Zmiana początku lub kierunku obchodzenia nie tworzy nowego cyklu.
6. Porównaj wszystkie liczby z kartą. Następnie sprawdź odwrotną stronę lub odtwórz układ w grze internetowej. Inne położenie tych samych połączeń nie daje nowego rozwiązania.

## Wersje i uwagi

- Talie PDF są w PL i EN. Nie ma źródła ODG/ODP; do rozbudowy służą JSON, notebook i program renderujący PDF, z wyborem języka pl lub en.
- Gra internetowa i przeglądarka kart są w PL/EN. Druk z przeglądarki używa języka wybranego w jej nagłówku; gotowy PDF wybierz osobno odnośnikiem PL lub EN.
- Angielska instrukcja PDF opisuje ogólne zasady gry przy stole. Osobne zadanie na pięciu wierzchołkach z odpowiedzią pozostaje w polskim PDF-ie.
- Archiwalna angielska instrukcja starszej gry liczy ścieżki bez powtarzania wierzchołków. Nie dotyczy tej talii, dlatego nie podajemy jej jako instrukcji do obecnej gry.
- Liczba cykli prostych nie jest tym samym co m−n+1. Tutaj liczymy rzeczywiste cykle proste.

---

# Printable cards and Game of Graphs at a table

The Polish and English editions contain the same 60 cards and 61 different solutions. Every graph contains a cycle. Downloads include both decks, an English tabletop guide and a separate Polish exercise with its answer.

## Downloads

- [60 printable cards — Polish](pdf/Gra_w_grafy_60_kart_A4_duplex.pdf) — PDF, PL. 30 A4 pages, four cards per page. Challenges and their answers are arranged for double-sided printing.
- [60 printable cards — English](pdf/Game_of_Graphs_60_cards_EN_A4_duplex.pdf) — PDF, EN. The same 60 challenges and 61 solutions as the Polish edition, with English labels. 30 A4 pages, four cards per page, arranged for double-sided printing.
- [Tabletop guide — English](pdf/Game_of_Graphs_tabletop_guide_EN.pdf) — PDF, EN. Rules for the current deck, including materials, preparation and how to count open trails and simple cycles.
- [Rules and a paper exercise — Polish](pdf/Gra_w_grafy_zasady_i_plansza.pdf) — PDF, PL. Two pages: the first contains rules and a five-vertex A–E challenge; the second gives the answer. This is a worked exercise, not a universal blank board.

## Printing and preparation

1. Download the 60-card PDF in your chosen language. Select portrait A4, 100% / actual-size scaling, and double-sided printing with a long-edge flip.
2. Print pages 1–2 first and check the card numbers and matching answers. The full deck has 30 pages on 15 sheets.
3. Cut four cards from each sheet. The backs contain all non-isomorphic solutions to the conditions on that card.
4. For the separate Polish paper exercise, print page 1 for participants and page 2 separately for the facilitator.

## Equipment

Per team: the deck, nine vertex counters and nine pieces for edges — enough for all 60 cards. Use sticks or flexible strings. Paper is useful for recording counts. Edge pieces may have different lengths; you can also draw edges on paper.

## Playing at a table

1. Choose a card. Take exactly the stated number of vertices and edges, then build one connected graph containing at least one cycle.
2. Join distinct vertices only. There can be at most one edge between the same pair. Crossing edge pieces does not create a vertex.
3. Count open trails of each length: no edge may be repeated within a trail, but vertices may be revisited. The two endpoints must be different.
4. Count a trail and its reverse once. Different routes between the same pair of endpoints count separately. The printed table starts at length 2; the number of length-1 trails equals the number of edges.
5. Count simple cycles separately: apart from returning to the start, they do not repeat a vertex. Changing the starting vertex or direction does not create another cycle.
6. Match every count on the card. Then inspect the reverse or reproduce your graph in the online game. Moving the vertices without changing connections does not create a new solution.

## Editions and notes

- The PDF decks are available in PL and EN. There is no ODG/ODP source; use the JSON, notebook and PDF renderer to extend the deck, choosing language pl or en.
- The online game and card browser are available in PL/EN. Browser printing uses the language selected in the card browser header; choose a prebuilt PDF separately using its PL or EN link.
- The English PDF guide gives general tabletop rules. The separate five-vertex exercise and its answer remain in the Polish PDF.
- The archival English manual for an older game counts paths without repeated vertices. It does not describe this deck and is not offered as its manual.
- The number of simple cycles is not the same quantity as m−n+1. This game counts the actual simple cycles.

---
