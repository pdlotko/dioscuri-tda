# MST — dane do dwustronnych kart

`MST_print.json` zawiera 12 podstawowych plansz, ponumerowanych **MST-01–MST-12**
w tej samej kolejności co `../MST.config.json`. Dla każdej planszy podaje przykładowe
minimalne drzewo, jego koszt oraz dokładną liczbę różnych minimalnych drzew.

Ten plik służy wspólnemu rendererowi kart PDF i OpenOffice. Awers może pokazywać
pełny graf i zadanie, a rewers wyróżniać krawędzie jednego optimum, wypisywać
ich koszty oraz sumę. Ostateczny układ druku i rozmieszczenie etykiet należą do
renderera; współrzędne w JSON pozostają takie jak w opublikowanej grze.

## Odtworzenie danych

Z katalogu repozytorium:

```bash
python outreach/mst/print/export_print_data.py
```

Polecenie przelicza cały katalog i atomowo zastępuje wyłącznie `MST_print.json`.
Nie zmienia katalogu gry ani plików HTML. Python 3.10+ wystarczy; nie trzeba
instalować dodatkowych bibliotek.

Kontrola istniejącego wyniku, bez jego zmiany:

```bash
python outreach/mst/print/export_print_data.py --check --self-check
```

Można wskazać inny katalog wejściowy i nowy plik wynikowy:

```bash
python outreach/mst/print/export_print_data.py --source nowy-katalog.json --output nowe-karty.json
```

Numeracja w takim eksporcie jest ustalana z kolejności wejściowej. Stabilny
identyfikator samego grafu pozostaje w `graphId`.

## Format

Korzeń zawiera `version: 1`, `source` oraz listę `cards`.
`source.file` wskazuje katalog wejściowy, a `source.sha256` zapisuje skrót jego
dokładnych bajtów. Nie ma zmiennego znacznika czasu: ten sam plik wejściowy daje
taki sam JSON.

| Pole karty | Znaczenie |
|---|---|
| `number`, `code` | Numer kolejny i kod, np. `1`, `MST-01` |
| `graphId` | Identyfikator z katalogu gry |
| `title.pl`, `title.en` | Oryginalny tytuł w obu językach |
| `level` | Poziom 0–3 z katalogu |
| `nodes` | Oryginalne identyfikatory i współrzędne wierzchołków |
| `edges` | Oryginalna lista krawędzi `{u, v, w}`; kolejność jest zachowana |
| `solutionEdgeIndices` | **Indeksy od zera** do tej listy krawędzi; przykładowe optimum |
| `minimumCost` | Suma wag tego drzewa i zarazem minimalny koszt |
| `solutionCount` | Dokładna liczba minimalnych drzew dla ustalonych wierzchołków i krawędzi |
| `unique` | `true` dokładnie wtedy, gdy `solutionCount == 1` |

Indeksy rozwiązania są zapisane rosnąco. Nie zmieniaj kolejności `edges` bez
przeliczenia tych indeksów. `solutionCount` liczy różne zbiory krawędzi w danym
grafie, a nie klasy izomorfizmu drzew.

## Zasady prezentacji odpowiedzi

- Jeżeli `unique` jest fałszywe, podpisz odpowiedź **„Jedno z rozwiązań”** /
  **“One minimum solution”**. Inny zbiór krawędzi o tym samym minimalnym koszcie
  również jest poprawny, jeśli tworzy drzewo rozpinające.
- Sumę zapisuj na podstawie wag krawędzi wskazanych przez `solutionEdgeIndices`.
  Wagi są kosztami; długości i kąty na rysunku nie określają rozwiązania.
- Rozwiązanie zawiera dokładnie `len(nodes) - 1` krawędzi i łączy wszystkie
  wierzchołki. Sam warunek liczby krawędzi nie wystarcza do poprawności.
- Zachowuj ten sam `code` na awersie i rewersie. Pary stron i ustawienie druku
  wynikają z renderera, nie z kolejności rekordów JSON.

## Jak sprawdzono wynik

Eksporter ma własne implementacje obliczeń i nie kopiuje gotowego `oneMST` jako
odpowiedzi. Porównuje wynik algorytmu Kruskala z osobną implementacją Prima,
sprawdza otrzymane drzewo przez przejście grafu i porównuje wynik z metadanymi
katalogu źródłowego.

Liczbę MST wyznacza dokładnie: dla kolejnych wag kurczy składowe utworzone przez
tańsze krawędzie, następnie liczy drzewa w blokach równych wag za pomocą
wyznaczników laplasjanów. Po kurczeniu zachowuje wielokrotność równoległych
krawędzi. Obliczenia wyznaczników są całkowitoliczbowe.

Jednoznaczność jest dodatkowo kontrolowana przez usuwanie każdej krawędzi
wybranego MST i ponowne szukanie optimum. Dla małych plansz, przy najwyżej
100 000 podzbiorów kandydackich, wykonywany jest także pełny przegląd wszystkich
podzbiorów o `n-1` krawędziach. Wbudowane przykłady kontrolne obejmują cykle,
krawędzie równoległe po kurczeniu i pełne grafy o równych wagach.

## Użycie z notebooka

Jeśli notebook pracuje w `outreach/mst/`:

```python
from pathlib import Path
import sys

sys.path.insert(0, str(Path('print').resolve()))
from export_print_data import build_print_data, write_json

dane, kontrola = build_print_data(Path('MST.config.json'))
write_json(dane, Path('print/MST_print.json'))
[(k['code'], k['minimumCost'], k['solutionCount']) for k in kontrola]
```

`build_print_data` jedynie zwraca dane i raport; zapis następuje dopiero po
wywołaniu `write_json`. Domyślne etykiety, źródłowe współrzędne i wagi pozostają
zgodne z dotychczasową grą.
