# Materiały do druku i gry stacjonarnej

Stan zestawienia: **7 grudnia 2026**. Zestawienie opisuje pliki dołączone
do przygotowanej aktualizacji. Publikacja następuje dopiero po wgraniu paczki
do repozytorium strony.

## Co już mamy

| Gra | PDF do druku PL | PDF do druku EN | Natywny edytowalny OpenOffice |
|---|---|---|---|
| Gra w drzewa | Tak: 45 zadań + 3 karty instrukcji | Tak: ta sama talia | Tak: pasujące ODP PL i EN dla Impress; osobno starszy ODG dla Draw |
| Gra w grafy — obecna talia | Tak: 60 kart oraz osobne ćwiczenie z odpowiedzią | Tak: ta sama talia 60 kart oraz ogólna instrukcja gry przy stole | Brak ODG/ODP; źródłami są JSON i generator |
| MST | Tak: 12 kart z odpowiedziami na odwrotach | Tak: ta sama talia | Tak: ODG PL i EN dla Draw |
| TSP | Tak: 16 kart; długości sznurków w cm do uzupełnienia | Tak: ta sama talia | Tak: ODG PL i EN dla Draw; osobno archiwalne źródło 4 kart PL |
| Ramsey | Nie znaleziono gotowej talii | Nie znaleziono | Nie znaleziono |
| Galton | Nie znaleziono gotowej talii | Nie znaleziono | Nie znaleziono |
| Harmonograf / Lissajous | Nie znaleziono gotowej talii | Nie znaleziono | Nie znaleziono |

Instrukcje stacjonarne na stronach czterech pierwszych gier są w PL i EN.
Oznaczenie języka pliku pozostaje niezależne od języka interfejsu. SVG, JSON
i notebook są przydatnymi źródłami do rozbudowy, ale nie są dokumentami
OpenOffice w formacie ODG lub ODP.

## Gdzie będą materiały na stronie

| Gra | Krótki adres sekcji po publikacji | Pliki w repozytorium |
|---|---|---|
| Drzewa | `/Game_of_Trees.html#tabletop`, także `/GoT.html#tabletop` | `outreach/trees/pdf/`, `outreach/trees/editable/` |
| Grafy | `/Game_of_Graphs.html#tabletop`, także `/Karty_grafy.html#tabletop` | `outreach/graphs/pdf/` |
| MST | `/MST.html#tabletop` | `outreach/mst/pdf/`, `outreach/mst/editable/`, `outreach/mst/print/`; starsze SVG w `cards/` |
| TSP | `/TSP.html#tabletop` | `outreach/tsp/pdf/`, `outreach/tsp/editable/`, `outreach/tsp/print/`, `outreach/tsp/board/` |

Na stronie wybierz „Karty i gra przy stole”, a następnie „Pobierz” przy
wybranym pliku. PDF ma też odsyłacz do podglądu. Jeśli przeglądarka otworzy
dokument zamiast go zapisać, użyj przycisku pobierania w jej podglądzie PDF.
Źródło ODP otwórz w OpenOffice Impress, a ODG — w OpenOffice Draw; po zmianach
wyeksportuj nowy PDF. Można także użyć odpowiadających im programów LibreOffice.
Zachowaj kopię oryginału i sprawdź próbny arkusz przed drukiem całej talii.

### Grafy — talie PL/EN i instrukcje

- [60 kart — PDF PL](../graphs/pdf/Gra_w_grafy_60_kart_A4_duplex.pdf) /
  [60 kart — PDF EN](../graphs/pdf/Game_of_Graphs_60_cards_EN_A4_duplex.pdf):
  te same 60 zadań i 61 nieizomorficznych rozwiązań, z napisami w wybranym języku.
- [Instrukcja gry przy stole — PDF EN](../graphs/pdf/Game_of_Graphs_tabletop_guide_EN.pdf):
  materiały, przygotowanie oraz liczenie otwartych szlaków i cykli prostych.
- [Zasady i ćwiczenie — PDF PL](../graphs/pdf/Gra_w_grafy_zasady_i_plansza.pdf):
  osobne zadanie na pięciu wierzchołkach i odpowiedź; nie jest częścią angielskiej instrukcji.

Gra internetowa i przeglądarka kart mają przełącznik PL/EN. Druk z przeglądarki
kart używa języka wybranego w jej nagłówku; język gotowego PDF-u wybiera się
osobno odnośnikiem PL lub EN. Talie nie mają źródeł ODG/ODP; ich dane i napisy
można rozwijać w JSON-ie oraz rendererze Pythona.

### Aktualne talie TSP i MST

| Talia | PDF PL / EN | Edytowalny OpenOffice PL / EN |
|---|---|---|
| TSP, 16 kart | [PDF PL](../tsp/pdf/TSP_16_kart_PL_A4_duplex.pdf) / [PDF EN](../tsp/pdf/TSP_16_kart_EN_A4_duplex.pdf) | [ODG PL](../tsp/editable/TSP_16_kart_PL.odg) / [ODG EN](../tsp/editable/TSP_16_kart_EN.odg) |
| MST, 12 kart | [PDF PL](../mst/pdf/MST_12_kart_PL_A4_duplex.pdf) / [PDF EN](../mst/pdf/MST_12_kart_EN_A4_duplex.pdf) | [ODG PL](../mst/editable/MST_12_kart_PL.odg) / [ODG EN](../mst/editable/MST_12_kart_EN.odg) |

W ODG nowych talii teksty, linie i kształty są natywnymi obiektami Draw; pliki nie
zawierają wstawionych obrazów stron. Odpowiadające im PDF-y powstają z tych
samych danych wektorowych. Każda karta ma kod powtórzony na awersie i rewersie:
`TSP-01`–`TSP-16` albo `MST-01`–`MST-12`.

### TSP — pełny zestaw do przygotowania deski

Mapa służy przede wszystkim jako **wzornik rozmieszczenia kołków w desce
do fizycznego demonstratora**. W komplecie są też instrukcja montażu
i dane do porównania obliczeń z pomiarami:

| Materiał | Co zawiera |
|---|---|
| [Oryginalny PDF wzornika](../tsp/board/TSP_mapa_Polski_320mm.pdf) | Źródło skali: strona 320 × 320 mm; grafika mapy 288,400 × 288,400 mm. Bez belki kontrolnej. |
| [Wzornik na cztery A4](../tsp/board/TSP_mapa_Polski_4xA4_1do1.pdf) | Cztery kafle 165 × 165 mm z zakładkami 10 mm i belką kontrolną 100 mm; do druku jednostronnego 1:1. |
| [SVG mapy](../tsp/board/TSP_mapa_Polski_320mm.svg) | Dodatkowy plik wzornika. |
| [ODG mapy](../tsp/board/TSP_mapa_Polski_320mm.odg) | Wyrównany do PDF. Edytowalne nazwy miast, w tym poprawione „Łódź”; kontur i punkty pozostają jedną bitmapą. |
| [Instrukcja PL/EN — PDF](../tsp/board/TSP_przygotowanie_PL_EN.pdf) / [Markdown](../tsp/board/PRZYGOTOWANIE_PL_EN.md) | Potrzebne materiały, sprawdzenie skali, montaż kołków, przygotowanie kart i sznurków oraz zasady gry. |
| [Geometria wzornika](../tsp/board/TSP_mapa_geometria.json) | Środki 17 punktów w mm, z oszacowaną niepewnością odczytu ok. ±0,3 mm. |
| [Długości referencyjne](../tsp/board/TSP_dlugosci_referencyjne.csv) | Przybliżone minima geometryczne w cm, zaokrąglone do 0,1 cm; bez owijania, mocowań i zapasu. |

Przenieś na deskę środki punktów i zamontuj podpisane, stabilne kołki
z zaokrąglonymi końcami. Wymiar otworu dobierz do średnicy kołka; montaż
wykonaj przed zajęciami. Obecna talia używa 15 miast z 17 punktów wzornika:
Bydgoszcz i Kielce są nieaktywne. Każda karta wskazuje własne 5–15 miast.
Nieużywane kołki można wyjmować, aby nie wymuszały zakrętów sznurka.

## Ustawienia druku

| Materiał | Ustawienia | Liczba stron i arkuszy |
|---|---|---|
| Drzewa PL lub EN | A4 pionowo, 100%, dwustronnie po długiej krawędzi | 24 strony / 12 arkuszy; po wycięciu 48 kart, w tym 3 instrukcje |
| Grafy — 60 kart PL lub EN | A4 pionowo, 100%, dwustronnie po długiej krawędzi | 30 stron / 15 arkuszy; po wycięciu 60 kart |
| Grafy — ćwiczenie z zasadami PL | Pierwsza strona dla uczestnika, druga z odpowiedzią dla prowadzącego | 2 strony drukowane osobno |
| MST — aktualne 12 kart PL lub EN | A4 pionowo, 100%, dwustronnie po długiej krawędzi | 12 stron / 6 arkuszy; po wycięciu 12 kart |
| TSP — aktualne 16 kart PL lub EN | A4 pionowo, 100%, dwustronnie po długiej krawędzi | 16 stron / 8 arkuszy; po wycięciu 16 kart |
| TSP — wzornik na cztery A4 | A4, 100% / 1:1, jednostronnie, bez ponownego dzielenia na kafle | 4 arkusze; zakładki 10 mm, belka kontrolna 100 mm |
| TSP — pełny oryginalny wzornik | 100% na odpowiednio dużym arkuszu, jednostronnie | 1 strona 320 × 320 mm; grafika mapy 288,400 × 288,400 mm |
| MST — starsze plansze z kluczem | A4 poziomo, 100%, jednostronnie; klucz osobno | Strony 1–12: plansze, 13–15: klucz |
| TSP — karty archiwalne | A4 pionowo, 100%, dwustronnie po długiej krawędzi | 4 strony / 2 arkusze; 4 karty |

Nowe talie TSP i MST mają po **2 karty 180 × 133,5 mm na A4**, z zewnętrznymi
marginesami 15 mm. Strony są ułożone parami: awersy, ich rewersy, następne
awersy, ich rewersy. W oknie druku wybierz rozmiar rzeczywisty / 100% i wyłącz
dopasowanie do obszaru drukowania. Dla każdej talii dwustronnej zacznij od
stron 1–2: sprawdź kierunek obrotu, kody po obu stronach oraz linie cięcia.
Wycinaj po wydrukowaniu obu stron arkusza.

Wzornik mapy TSP drukuje się **jednostronnie**. Zrób próbę na zwykłym
papierze, sprawdź belkę 100 mm w wersji 4×A4 i sklej zgodnie ze znakami,
nakładając zakładki 10 mm. Pełny złożony wzornik ma 320 × 320 mm.
Ta liczba oznacza stronę — nie powiększaj samej grafiki mapy do 320 mm.
Pełny oryginalny PDF nie ma belki; używa tej samej skali 100% / 1:1.

## Gra przy stole

**Drzewa.** Przygotuj patyczki, opcjonalne znaczniki wierzchołków i kartkę.
Weź liczbę patyczków wskazaną na karcie. Ułóż jedną spójną strukturę bez cyklu.
Dla każdej pary różnych wierzchołków policz długość jedynej łączącej je ścieżki.
Każdą parę licz raz, a następnie porównaj liczby ścieżek każdej długości z kartą.
Odwróć kartę dopiero po próbie rozwiązania; położenie i kąty nie wpływają na wynik.

**Grafy.** Dla obecnej talii wystarczy po 9 znaczników wierzchołków i 9 elementów
krawędzi na zespół. Użyj różnych długości, elastycznych sznurków lub rysuj
krawędzie. Buduj spójny graf prosty z co najmniej jednym cyklem. Licz otwarte
szlaki bez powtarzania krawędzi, z różnymi końcami; wierzchołki mogą się powtarzać.
Szlak i jego odwrócenie liczą się raz. Cykle proste licz osobno, bez wyróżniania
początku i kierunku. Skrzyżowanie linii nie tworzy wierzchołka.

**MST.** Wybieraj wyłącznie krawędzie narysowane na karcie. Połącz wszystkie
punkty bez cyklu i zsumuj koszty zapisane przy wybranych krawędziach. Szukaj
najmniejszej sumy. Rewers pokazuje wybrane minimalne drzewo, listę jego krawędzi
z wagami i minimalny koszt. Sprawdź spójność i koszt własnego rozwiązania;
inne drzewo o tym samym minimalnym koszcie także jest poprawne. Na kartach
MST-05, MST-09 i MST-12 odpowiedź jest jednym z kilku minimów.
Liczą się wydrukowane koszty, nie długości linii. Zestaw MST nie podaje
kalibracji demonstratora kołkowego ani sznurków do jego wykonania.

**TSP.** Przygotuj deskę z kołkami według wzornika oraz sznurek oznaczony
kodem wybranej karty. Odwiedź każde wskazane miasto raz, zachowując start
i metę; trasa zamknięta wraca do początku. Zadanie jest zaliczone, gdy trasa
jest poprawna i sznurek bez rozciągania wystarcza na jej wykonanie przy
ustalonym sposobie mocowania. Rewers pokazuje przykład przeliczony dla
środków punktów wzornika PDF. Jego optymalność dotyczy prostych odcinków
między tymi środkami. Długość fizycznego sznurka i zapas ustalamy osobno.

## TSP — kalibracja długości sznurków

**Wszystkie 16 fizycznych długości sznurków pozostaje nieustalonych.** Pola
na kartach uzupełni Paweł po próbach na gotowej desce. Referencyjny CSV podaje
już przybliżone centymetry geometryczne dla wzornika PDF; nie są to długości
sznurków do cięcia. Średnica kołków, owijanie, mocowanie i zapas wpływają
na potrzebny odcinek. Współrzędne gry internetowej pozostają bez zmian.

1. Wykonaj deskę według wzornika 1:1 i ustal jednakowy sposób prowadzenia
   oraz mocowania sznurka. Sprawdź trasy i dobierz zapas. Używaj sznurka
   jednego rodzaju, mierz go rozprostowany i bez rozciągania. Oznacz odcinki
   kodami TSP-01–TSP-16.
2. Otwórz [TSP_dlugosci_sznurkow.csv](../tsp/print/TSP_dlugosci_sznurkow.csv)
   w OpenOffice lub LibreOffice Calc: kodowanie UTF-8, separator **średnik**.
3. Uzupełnij wyłącznie `cordLengthCm`: dodatnią liczbę w cm, z kropką lub
   przecinkiem, bez dopisanej jednostki. Puste pole oznacza długość nieustaloną.
   Zachowaj wiersze, kody kart i identyfikatory zadań.
4. Zapisz CSV z tym samym separatorem i kodowaniem. Odtwórz dane oraz talię
   zgodnie z poleceniami w sekcji „Dalsza edycja”.
5. Wydrukuj próbny arkusz i sprawdź sznurki na docelowej planszy. Po zmianie
   geometrii planszy lub sposobu mocowania sprawdź pomiary ponownie.

Długości ze starego ODG nie zostały przeniesione do nowego zestawu.
Nie odpowiadają nowym minimom po zastosowaniu jednego wspólnego przelicznika;
grafika mapy w starym ODG była też około 4% większa niż w dostarczonym PDF.
Wyrównany ODG mapy zachowuje teraz położenie i rozmiar z PDF.

Nowy model do druku, `print-template-320mm-centres`, wylicza optimum dla
odczytanych środków wzornika. Ich oszacowana niepewność około ±0,3 mm
sprawia, że wynik w cm traktujemy jako orientacyjny. W JSON
`referenceRouteLengthUnits` oznacza mm, `referenceRouteLengthCm` — cm
geometryczne, a `cordLengthCm` — odrębny pomiar rzeczywistego sznurka.
Zmiana położeń punktów lub owijanie kołków może zmienić najlepszą kolejność.

## Różnice między wydaniami

- **Drzewa:** obecne ODP PL/EN odpowiadają aktualnym PDF-om. Sprawdzono tekst
  wszystkich 24 stron w każdej wersji. ODP zawierają edytowalne pola tekstowe,
  linie i kształty; nie są zestawem obrazów stron. Starszy ODG ma inny układ
  i angielskie etykiety, więc jest udostępniony jako archiwalny projekt Draw.
- **Grafy:** aktualna talia 60 kart jest dostępna w PDF PL/EN, z tymi samymi
  sygnaturami i rozwiązaniami. Nowy angielski PDF z zasadami opisuje obecną grę.
  Archiwalna angielska instrukcja z 2021 roku liczy ścieżki bez
  powtarzania wierzchołków. Obecna talia liczy szlaki bez powtarzania krawędzi.
  Dlatego starszego tekstu nie dołączono jako instrukcji EN do nowej talii.
- **MST:** nowa talia PL/EN zawiera 12 podstawowych grafów z odpowiedziami na
  odwrotach. Starszy `pdf/MST_plansze_i_klucz.pdf` pozostaje alternatywą do
  pracy na większych planszach: 12 plansz i 3 strony osobnego klucza. Ten
  15-stronicowy plik drukuje się jednostronnie. Pozostają także 24 SVG w
  `cards/`. Raport matematyczny jest osobnym materiałem.
- **TSP:** nowa talia zawiera 16 ponumerowanych zadań PL/EN. Pierwsze cztery
  zachowują miasta, start i metę oryginalnych kart; poprawiono zapis „Łódź”,
  a na karcie 1 Warszawa jest uwzględniona także na liście wymaganych miast.
  Archiwalne `pdf/TSP_karty_PL.pdf` oraz oryginalne źródło
  `editable/TSP_karty_archiwalne_PL.odg` pozostają osobnym wydaniem 4 kart PL.
  Ich długości odnoszą się do dawnej planszy, a ilustracje odpowiedzi nie są
  certyfikatem optimum obecnego modelu. Przy wartości 63,5 na trzeciej starej
  karcie nie wydrukowano jednostki.

## Dalsza edycja

Każdy z czterech modułów zawiera `tabletop.json` oraz czytelną instrukcję
`STACJONARNIE_PL_EN.md`. Lista plików, ich oznaczenia językowe i obie wersje
instrukcji pochodzą z jednego JSON-a. Po zmianie treści wykonaj:

```bash
python outreach/tools/build_tabletop_guides.py
```

Nowe talie TSP i MST odtwarza wspólny renderer. Z katalogu głównego projektu:

```bash
python -m pip install reportlab
python outreach/tsp/print/export_print_data.py
python outreach/tools/render_tabletop_cards.py --game tsp
python outreach/mst/print/export_print_data.py
python outreach/tools/render_tabletop_cards.py --game mst
```

Każde polecenie renderera zapisuje PDF i natywny ODG w obu językach. Eksportery
korzystają z biblioteki standardowej Pythona 3.10+; renderer potrzebuje
`reportlab`. Otwieranie i druk gotowych PDF-ów nie wymaga Pythona. TSP pobiera
treść zadań z katalogu gry, współrzędne z `board/TSP_mapa_geometria.json`,
a pomiary fizyczne z CSV; zapisuje też referencyjny CSV geometryczny.
MST ponownie oblicza i sprawdza minimalne drzewa.

Do rozbudowy zadań nadal służą notebooki i generatory w katalogach gier.
Zmiana katalogu zadań lub CSV wymaga ponownego eksportu i renderowania.
Po ręcznej edycji ODG wyeksportuj PDF z Draw; ponowne uruchomienie renderera
zastąpi ODG wersją wynikającą z danych. Szczegóły są w `print/README_PL.md`
przy każdej z tych gier. ODP drzew edytuje się osobno w Impress.
Pełne instrukcje wdrożenia i tworzenia paczek są w `outreach/tools/README_PL.md`.
W tej aktualizacji główne `index.html` i `outreach.html` pozostają bez zmian.
