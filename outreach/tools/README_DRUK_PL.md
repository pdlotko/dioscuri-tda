# Numerowane karty TSP i MST oraz wzornik mapy TSP

## Co drukować

| Zestaw | Numery | PDF na jeden język | Arkusze A4 |
|---|---|---|---:|
| TSP | TSP-01–TSP-16 | 16 stron, zadania i przykładowe trasy na odwrotach | 8 |
| MST | MST-01–MST-12 | 12 stron, zadania i odpowiedzi na odwrotach | 6 |

Wersje PL i EN są osobnymi, pełnymi taliami. Wybierz potrzebny język;
nie trzeba drukować obu. Natywne źródła ODG znajdują się w `editable/`
danego modułu, a PDF-y w `pdf/`.

## Druk i wycinanie

1. Wybierz A4 pionowo, skalę **100% / rzeczywisty rozmiar**.
2. Włącz druk dwustronny z obrotem po **długiej krawędzi**.
3. Najpierw wydrukuj strony 1–2. Sprawdź, czy karta 01 ma odpowiedź 01,
   a karta 02 odpowiedź 02. Górna pozycja pozostaje górną na rewersie.
4. Wydrukuj pozostałe strony. Każdy arkusz daje dwie karty.
5. Wytnij po zewnętrznych ramkach i środkowej linii. Marginesy zewnętrzne
   mają 15 mm, a gotowa karta 180 × 133,5 mm.

Przy ręcznym przekładaniu papieru wykonaj tę samą próbę przed wydrukiem
całości: podawanie arkuszy zależy od drukarki. Można zalaminować wycięte karty.

## TSP: mapa i deska z kołkami

Mapa służy jako **wzornik rozmieszczenia kołków w desce do fizycznego
demonstratora**. Pełne przygotowanie opisuje [instrukcja PL/EN](../tsp/board/PRZYGOTOWANIE_PL_EN.md),
dostępna też [w PDF](../tsp/board/TSP_przygotowanie_PL_EN.pdf).

Źródłem kalibracji jest [dostarczony PDF mapy](../tsp/board/TSP_mapa_Polski_320mm.pdf).
**320 × 320 mm to rozmiar strony; grafika mapy ma 288,400 × 288,400 mm.**
Nie powiększaj samej mapy do 320 mm. Pełny PDF nie ma belki kontrolnej.
Na zwykłej drukarce użyj [czterech przygotowanych A4](../tsp/board/TSP_mapa_Polski_4xA4_1do1.pdf):
druk **jednostronny, 100% / 1:1**, bez dopasowania i dodatkowego podziału
„plakat”. Kafle 165 × 165 mm sklej z zakładkami 10 mm. Najpierw zmierz
belkę 100 mm z tego pliku i sprawdź próbny wydruk.

Na deskę przenieś środki 17 punktów i umieść przy nich podpisane, stabilne
kołki z zaokrąglonymi końcami. Montaż wykonaj przed zajęciami; otwory dobierz
do średnicy kołków. Talia korzysta z 15 miast — Bydgoszcz i Kielce są
nieaktywne — a pojedyncza karta z własnego podzbioru 5–15 miast. Wyjmij
nieużywane kołki, jeżeli wymuszałyby dodatkowy zakręt sznurka.

Dołączono też [SVG](../tsp/board/TSP_mapa_Polski_320mm.svg) i
[ODG mapy wyrównany do PDF](../tsp/board/TSP_mapa_Polski_320mm.odg).
W tym ODG nazwy są edytowalne, w tym poprawione „Łódź”; kontur i punkty
pozostają jedną bitmapą.

## TSP: długości geometryczne i sznurki

Zachowano cztery pierwotne zadania i rozszerzono talię do 16. Numery odpowiadają
zadaniom `map1`–`map16` w grze internetowej. Długości na nowych kartach są
celowo puste. Przygotuj fizyczne sznurki z etykietami **TSP-01** itd.

Długości możesz podać jako listę kodów i centymetrów albo wpisać w
`outreach/tsp/print/TSP_dlugosci_sznurkow.csv`. Otwórz CSV w OpenOffice Calc:
UTF-8, separator średnik. Uzupełnij tylko `cordLengthCm`; wpisz dodatnią
liczbę z kropką lub przecinkiem, bez dopisanej jednostki. Pozostaw puste
wiersze dla sznurków jeszcze nieprzygotowanych.

Rewersy 16 kart przeliczono dla środków wzornika PDF. Ich źródłem jest
[TSP_mapa_geometria.json](../tsp/board/TSP_mapa_geometria.json), z oszacowaną
niepewnością odczytu środków ok. ±0,3 mm. [Tabela referencyjna](../tsp/board/TSP_dlugosci_referencyjne.csv)
podaje przybliżone minima geometryczne w cm, zaokrąglone do 0,1 cm:
sumy prostych odcinków między środkami. Współrzędne gry internetowej
pozostają bez zmian.

Te wartości **nie są długościami sznurków do cięcia**. Pomiar na gotowej
desce uwzględnia średnicę kołków, owijanie, mocowanie końców i zapas.
Używaj jednego rodzaju sznurka; do pomiaru rozprostuj go bez rozciągania.
Dawnych wartości nie da się dopasować do nowych minimów jednym przelicznikiem;
stara grafika ODG była też około 4% większa niż w PDF. `cordLengthCm`
pozostaje oddzielnym pomiarem fizycznym i wszystkie jego pola są obecnie puste.

Po pomiarach można wpisać wartości ręcznie na wydruku lub odtworzyć talię
z poniższych programów. Zachowaj numery kart i sznurków.

## MST: odpowiedzi na odwrocie

Awers pokazuje graf z kosztami. Połącz wszystkie punkty bez cyklu, wybierając
jak najtańsze krawędzie. Na rewersie grube linie wskazują przykładowe minimalne
drzewo; podano wybrane krawędzie z wagami oraz minimalny koszt.

Na kartach 05, 09 i 12 istnieje kilka minimów. Inny zestaw krawędzi również
jest poprawny, jeśli tworzy drzewo rozpinające o tym samym minimalnym koszcie.
Długości linii na rysunku nie są kosztami; używamy wydrukowanych wag.

## Edycja OpenOffice

Otwórz ODG w **OpenOffice Draw**. W taliach kart teksty, liczby, wierzchołki,
linie i schematyczny obrys mapy są osobnymi elementami. ODG talii nie
zawierają bitmap całych stron. Osobny ODG wzornika mapy ma edytowalne
podpisy oraz jedną bitmapę konturu i punktów, jak opisano wyżej.
Po edycji wyeksportuj PDF i sprawdź pierwszą parę stron.

Układ używa fontu **DejaVu Sans**. Pliki regular/bold oraz licencja są
w `outreach/shared/print_fonts/`. Jeśli system nie ma tego fontu,
zainstaluj oba TTF przed edycją lub eksportem ODG, aby zachować układ.
Gotowe PDF-y mają osadzone fonty i można je od razu drukować.

## Odtwarzanie i rozbudowa

Python 3.10+; do renderowania potrzebna jest biblioteka ReportLab:

```bash
python -m pip install reportlab
python outreach/tsp/print/export_print_data.py
python outreach/mst/print/export_print_data.py
python outreach/tools/render_tabletop_cards.py --game all
```

Można renderować tylko jedną grę (`--game tsp` albo `--game mst`) i jeden
język (`--language pl` albo `--language en`). Program czyta `print/TSP_print.json`
lub `print/MST_print.json` i zapisuje PDF w `pdf/`, a ODG w `editable/`.
Oba formaty powstają z tych samych opisów elementów wektorowych.

Eksport TSP pobiera treść zadań z `TSP.config.json`, a geometrię do druku
z `board/TSP_mapa_geometria.json`. Zapisuje także referencyjny CSV.
Model `print-template-320mm-centres` przechowuje długość geometryczną
w `referenceRouteLengthUnits` w mm oraz `referenceRouteLengthCm` w cm;
`cordLengthCm` pochodzi wyłącznie z arkusza pomiarów.

PDF i ODG są alternatywnymi wynikami tego samego generatora. Zmiany wykonane
ręcznie w ODG nie trafiają automatycznie do JSON ani do PDF wygenerowanego
ponownie przez program. Zachowaj osobną kopię ręcznie zmienionego ODG
i eksportuj z niej PDF albo wprowadź zmianę również do danych lub renderera.

Po dodaniu zadań do katalogu odtwórz dane do druku, sprawdź rozwiązania,
wygeneruj PDF/ODG, a nazwy nowych plików wpisz do `tabletop.json`.
Nie zmieniaj znaczenia istniejących numerów. Przy nieparzystej liczbie kart
ostatnie niewykorzystane miejsce pozostaje puste po obu stronach arkusza.
Szczegóły eksporterów są w `outreach/tsp/print/README_PL.md` oraz
`outreach/mst/print/README_PL.md`; notebooki zawierają odsyłacze do tego procesu.

Krótki adres strony gry pozostaje bez zmian. Wszystkie materiały i programy
są pod `outreach/`; główne `index.html` i `outreach.html` aktualizujemy osobno.
