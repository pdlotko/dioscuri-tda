# Karty do druku i gra w grafy przy stole

Aktualna polska talia ma 60 kart i 61 różnych rozwiązań. Każdy graf zawiera cykl. Poniższe instrukcje są dostępne po polsku i angielsku; same karty PDF są obecnie po polsku.

## Pliki do pobrania

- [60 kart do druku](pdf/Gra_w_grafy_60_kart_A4_duplex.pdf) — PDF, PL. 30 stron A4, cztery karty na stronie. Zadania i odpowiadające im rozwiązania są przygotowane do druku dwustronnego.
- [Zasady i ćwiczenie na papierze](pdf/Gra_w_grafy_zasady_i_plansza.pdf) — PDF, PL. Dwie strony: pierwsza zawiera zasady i zadanie na pięciu punktach A–E; druga pokazuje rozwiązanie. To konkretne ćwiczenie, a nie pusta uniwersalna plansza.

## Druk i przygotowanie

1. Pobierz PDF z 60 kartami. Ustaw A4 pionowo, skalę 100% oraz druk dwustronny z obrotem po długiej krawędzi.
2. Najpierw wydrukuj strony 1–2 i sprawdź dopasowanie numerów kart oraz odpowiedzi. Pełna talia to 30 stron na 15 arkuszach.
3. Wytnij po cztery karty z arkusza. Na odwrotach są wszystkie nieizomorficzne rozwiązania warunków danej karty.
4. Jeżeli używasz dodatkowego ćwiczenia na papierze, wydrukuj jego stronę 1 dla uczestników, a stronę 2 osobno dla prowadzącego.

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

- Do aktualnych 60 kart nie ma jeszcze angielskiego PDF-u ani źródła ODG/ODP. Ich źródłem do rozbudowy są JSON, notebook i program renderujący PDF.
- Archiwalna angielska instrukcja starszej gry liczy ścieżki bez powtarzania wierzchołków. Nie dotyczy tej talii, dlatego nie podajemy jej jako instrukcji do obecnej gry.
- Liczba cykli prostych nie jest tym samym co m−n+1. Tutaj liczymy rzeczywiste cykle proste.

---

# Printable cards and Game of Graphs at a table

The current Polish deck contains 60 cards and 61 different solutions. Every graph contains a cycle. These instructions are available in Polish and English; the PDF cards themselves are currently in Polish.

## Downloads

- [60 printable cards](pdf/Gra_w_grafy_60_kart_A4_duplex.pdf) — PDF, PL. 30 A4 pages, four cards per page. Challenges and their answers are arranged for double-sided printing.
- [Rules and a paper exercise](pdf/Gra_w_grafy_zasady_i_plansza.pdf) — PDF, PL. Two pages: the first contains rules and a five-vertex A–E challenge; the second gives the answer. This is a worked exercise, not a universal blank board.

## Printing and preparation

1. Download the 60-card PDF. Select portrait A4, 100% / actual-size scaling, and double-sided printing with a long-edge flip.
2. Print pages 1–2 first and check the card numbers and matching answers. The full deck has 30 pages on 15 sheets.
3. Cut four cards from each sheet. The backs contain all non-isomorphic solutions to the conditions on that card.
4. For the separate paper exercise, print page 1 for participants and page 2 separately for the facilitator.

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

- The current 60-card deck does not yet have an English PDF or an ODG/ODP source. Its development sources are the JSON, notebook and PDF renderer.
- The archival English manual for an older game counts paths without repeated vertices. It does not describe this deck and is not offered as its manual.
- The number of simple cycles is not the same quantity as m−n+1. This game counts the actual simple cycles.

---
