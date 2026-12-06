# Game of Trees — pakiet do strony i rozbudowy

Gra: `Game_of_Trees.html`. Wprowadzenie i dotychczasowe materiały: `GoT.html`.
Oba publiczne adresy pozostają bez zmian. Interfejsy stron, skrypty, style,
logo, JSON-y, generator, notebook i pliki do druku należą do `outreach/trees/`.
Główne `index.html` i `outreach.html` nie są częścią tej aktualizacji.

## Co zawiera paczka

| Plik lub katalog | Rola |
|---|---|
| `Game_of_Trees.config.json` | Podstawowy, istniejący zestaw 45 zadań na 4–8 wierzchołkach. |
| `examples/Trees_4_to_9.json` | Rozszerzenie: 90 sygnatur, 92 reprezentantów drzew na 4–9 wierzchołkach. |
| `Game_of_Trees_generatory.ipynb` | Notebook do generowania, sprawdzania i łączenia zestawów. |
| `trees_generator.py` | Wspólny silnik notebooka i programu z wiersza poleceń; Python 3.10+, bez dodatkowych pakietów. |
| `trees-core.js` | Matematyka gry, sygnatury i izomorfizm. |
| `trees-catalogue.js` | Import i walidacja katalogu JSON. |
| `trees-app.js`, `trees-settings.js`, `trees-resources.js`, `trees.css` | Interfejs, ustawienia, import lokalnego JSON i wygląd. |
| `Game_of_Trees.schema.json`, `FORMAT_JSON_PL.md` | Struktura danych i definicja sygnatury. |
| `pdf/` | Aktualne karty PDF w PL/EN oraz starsza edycja PDF/ODG. |
| `editable/GoT_cards_PL.odp`, `editable/GoT_cards_EN.odp` | Pasujące do aktualnych PDF-ów, edytowalne źródła OpenOffice Impress w PL/EN. |
| `tabletop.json`, `STACJONARNIE_PL_EN.md` | Pliki do pobrania, ustawienia druku i instrukcje gry przy stole w PL/EN. |
| `logo.svg`, `site-style/`, `intro-*.js` | Logo i zasoby strony wprowadzającej. |

Po integracji małe pliki wejściowe w katalogu głównym wczytują interfejsy z
`outreach/trees/`, bez zmiany adresu w przeglądarce. Nie przenoś samych plików
HTML bez towarzyszącego im katalogu `outreach`.

## 1. Uruchomienie lokalne

1. Rozpakuj paczkę z zachowaniem jej katalogów.
2. Otwórz terminal w katalogu zawierającym `Game_of_Trees.html` i `outreach/`.
3. Uruchom `python -m http.server 8000 --bind 127.0.0.1`.
4. Otwórz `http://127.0.0.1:8000/Game_of_Trees.html`.

Pliki HTML wczytują zasoby przez HTTP. Zwykłe otwarcie przez `file://` może być
zablokowane przez przeglądarkę. Do zatrzymania serwera użyj `Ctrl+C`.

## 2. Notebook — nowe zadania

1. Otwórz `Game_of_Trees_generatory.ipynb` w Jupyter Notebook lub JupyterLab.
2. Pozostaw `trees_generator.py` i podstawowy JSON w tym samym katalogu.
3. Ustaw `MIN_VERTICES` i `MAX_VERTICES` w komórce parametrów. Obsługiwany zakres
   to 1–12; dla każdego rozmiaru powstają wszystkie klasy nieizomorficznych drzew.
4. Uruchom wszystkie komórki. Wyniki trafiają do `generated_catalogues/`.
5. W grze rozwiń „Materiały i własne zadania” i wybierz zapisany plik JSON.
6. Po poprawnej walidacji strona przeładuje się pod tym samym adresem.

Własny zestaw jest zapamiętany tylko w bieżącej karcie przeglądarki
(`sessionStorage`). Przycisk „Przywróć zestaw podstawowy” ponownie wczytuje
oryginalne 45 zadań. Niepoprawny import nie zastępuje działającej gry.
Przeglądarka musi pozwalać tej stronie na zapis danych sesji, aby użyć tej opcji.
Można również opublikować katalog JSON na tej samej witrynie i wskazać go
parametrem `?catalogue=outreach/trees/examples/Trees_4_to_9.json`.

W Google Colab prześlij notebook, moduł `trees_generator.py` i podstawowy JSON
do tego samego katalogu roboczego. Generator nie wymaga instalacji NetworkX
ani Matplotlib. Wygenerowane pliki pobierz z panelu plików i zaimportuj do gry.

## 3. Program z terminala

Z katalogu `outreach/trees/`:

```bash
python trees_generator.py --min-vertices 4 --max-vertices 9 --output generated_catalogues/moj_zestaw.json
python trees_generator.py --validate generated_catalogues/moj_zestaw.json --audit
```

Pierwsze polecenie odmawia nadpisania istniejącego pliku. Dodaj `--overwrite`
tylko wtedy, gdy chcesz zastąpić ten wynik. Notebook świadomie nadpisuje własne
pliki przykładowe w `generated_catalogues/`, ale nie podstawowy katalog gry.

## 4. Jak dodawać własne struktury

```python
from trees_generator import catalogue_from_edges, export_catalogue

custom = catalogue_from_edges(6, [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5]])
export_catalogue(custom, "generated_catalogues/moje_drzewo.json")
```

Wierzchołki mają indeksy `0, …, n−1`. Program sprawdza spójność, brak pętli,
powtórzonych krawędzi i cykli. Sam oblicza sygnaturę i współrzędne rysunku.
Taki pojedynczy przykład ma `solutionsComplete: false`, ponieważ samo podanie
jednego drzewa nie dowodzi, że nie istnieje inne drzewo z tą samą sygnaturą.

Funkcja `merge_catalogues(stary, nowy)` łączy zadania o tej samej sygnaturze,
usuwa izomorficzne powtórzenia i zachowuje metadane. Podstawowy JSON jest
niezależnym plikiem: dołączenie nowych zadań nie wymaga edycji HTML ani JS.

## 5. Matematyka i kompletność

Sygnatura `[n, m, p₂, p₃, …]` zlicza ścieżki według liczby krawędzi. W drzewie
każdą parę różnych wierzchołków łączy dokładnie jedna ścieżka; liczymy parę
tylko raz. Stąd `m=n−1` i suma współczynników od indeksu 1 to `n(n−1)/2`.
Położenie wierzchołków, ich etykiety i długości narysowanych odcinków nie zmieniają wyniku.

Generator rozbudowuje każde mniejsze drzewo, dołączając liść do każdego jego
wierzchołka. Każde większe drzewo można otrzymać w ten sposób, ponieważ każde
drzewo mające co najmniej dwa wierzchołki ma liść. Dokładne kanoniczne kody
nawiasowe usuwają kopie izomorficzne; ciąg stopni nie zastępuje izomorfizmu.
Wyniki są grupowane według pełnej sygnatury, z zachowaniem wszystkich realizacji.

Gra sprawdza pełną sygnaturę każdego reprezentanta przy imporcie. Akceptuje
każde poprawne drzewo o docelowej sygnaturze, także narysowane inaczej.
`audit_completeness()` dodatkowo porównuje listy rozwiązań z pełną enumeracją.
Sama ręcznie wpisana deklaracja `solutionsComplete: true` nie jest dowodem.

## 6. Publikacja i dalsza rozbudowa

Wgraj zawartość paczki do głównego katalogu repozytorium z zachowaniem ścieżek.
Nowe domyślne zadania możesz opublikować przez podmianę
`outreach/trees/Game_of_Trees.config.json`, zachowując poprzedni plik jako kopię.
Przed podmianą uruchom walidację, a potem sprawdź grę przez lokalny serwer.

Aktualne talie PL/EN zawierają 45 zadań i 3 karty instrukcji. Każdy PDF ma
24 strony A4: druk dwustronny po długiej krawędzi daje 48 kart na 12 arkuszach.
Najpierw sprawdź strony 1–2. Szczegółowe przygotowanie i reguły gry opisuje
[instrukcja stacjonarna PL/EN](STACJONARNIE_PL_EN.md), dostępna też na stronach
`Game_of_Trees.html#tabletop` i `GoT.html#tabletop` po wgraniu paczki.

Do edycji aktualnych kart otwórz odpowiedni plik z `editable/` w OpenOffice
Impress. ODP zawiera osobne pola tekstowe, linie i kształty, a nie obrazy całych
stron. Starszy `pdf/GoT_cards.odg` jest projektem OpenOffice Draw o innym układzie;
nie jest źródłem aktualnych PDF-ów. Nie zastępuj nim ODP przy ich rozbudowie.

Karty nie przebudowują się automatycznie po zmianie JSON. Notebook eksportuje
SVG wybranego rozwiązania; aktualny drukowany zestaw redaguj w ODP, a następnie
wyeksportuj nowy PDF i sprawdź próbny arkusz.

Dotychczasowe pliki pod adresami `GoT/…` mogą pozostać w repozytorium dla starych
linków. Nowe odnośniki na stronach wskazują materiały w `outreach/trees/pdf/`.

© Paweł Dłotko


## Wspólny układ outreach

Pełny interfejs znajduje się w `page.html`. Rootowy HTML jest tylko krótkim
wejściem; wczytuje szablon przez `outreach/shared/entry.js` i zachowuje adres gry.
Przy zmianie układu edytuj szablon, a przy zmianie algorytmów — moduły JS/Python.
`package.json` opisuje wejścia, notebook i dane. Instrukcja wdrożenia całej
sekcji oraz dodawania kolejnych gier jest w `outreach/tools/README_PL.md`.
