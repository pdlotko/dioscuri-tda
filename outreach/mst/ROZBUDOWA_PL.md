# MST — generowanie struktur i rozbudowa zestawów

Gra, generator i materiały korzystają z jednego formatu katalogów JSON.
Nowe plansze można przygotować w przeglądarce albo w Pythonie, sprawdzić
w grze, a następnie udostępnić jako kolejny katalog.

## 1. Co znajduje się w pakiecie

| Element | Plik lub katalog w repozytorium | Rola |
| --- | --- | --- |
| Gra | `MST.html` | Krótki publiczny adres `/MST.html` |
| Generator w przeglądarce | `MST_generator.html` | Krótki publiczny adres `/MST_generator.html` |
| Pełna strona gry | `outreach/mst/page.html` | Treść i układ gry |
| Pełna strona generatora | `outreach/mst/generator.html` | Treść i układ generatora |
| Wspólne wejście i pakowanie | `outreach/shared/` i `outreach/tools/` | Ładowanie strony bez zmiany adresu oraz budowanie paczek |
| Lista dostępnych katalogów | `outreach/mst/catalogues.json` | Nazwy, opisy i ścieżki zestawów pokazywanych w grze |
| Zestaw podstawowy | `outreach/mst/MST.config.json` | 12 plansz na czterech poziomach |
| Zestaw dodatkowy | `outreach/mst/generated_catalogues/MST.config.json` | 16 plansz na czterech poziomach |
| Mały przykład | `outreach/mst/examples/kwadrat.config.json` | Jeden graf, od którego można zacząć własny plik |
| Program w Pythonie | `outreach/mst/mst_generator.py` | Generowanie i walidacja katalogów, także z terminala |
| Notebook | `outreach/mst/MST_generatory.ipynb` | Praca krok po kroku w Jupyterze |
| Opis formatu dla edytorów | `outreach/mst/MST.schema.json` | JSON Schema, draft 2020-12 |
| Walidator gry | `outreach/mst/mst-core.js` | Sprawdzenie struktury, geometrii i obliczenie MST |
| Materiały do druku | `outreach/mst/pdf/` i `outreach/mst/cards/` | PDF-y oraz pojedyncze plansze i rozwiązania SVG |

Pliki HTML w katalogu głównym są małymi wejściami zachowującymi krótkie adresy.
Pełna zawartość stron, kod, dane i materiały pozostają w `outreach/mst/`.
Wspólny mechanizm wejścia pobiera stronę bez przekierowania i bez ramki.

Pracę lokalną rozpocznij poleceniem `python outreach/mst/start_local.py` z katalogu
głównego paczki. Zachowaj cały folder `outreach/`, łącznie z `shared/` i `tools/`.
Bezpośrednie otwieranie HTML przez `file://` nie jest obsługiwane.

## 2. Wygeneruj własny zestaw w przeglądarce

1. Otwórz `MST_generator.html` z odnośnika przy grze.
2. Wybierz rodzinę grafów, liczbę plansz, parametry wielkości grafu,
   zakres wag, poziom oraz żądany rodzaj optimum.
3. Ustaw ziarno losowania (*seed*). Zachowaj je razem z pozostałymi
   parametrami, jeśli chcesz odtworzyć wynik.
4. Wygeneruj zestaw i obejrzyj plansze. Generator sprawdza poprawność
   danych, ale przed zajęciami warto ocenić czytelność etykiet na ekranie
   i po wydrukowaniu.
5. Pobierz wynik jako JSON. Możesz również otworzyć wygenerowany zestaw
   bezpośrednio w grze.
6. Aby połączyć zestawy, wczytaj istniejący katalog do generatora i użyj
   opcji scalania. Identyfikatory plansz w wyniku muszą być różne.

Generator przeglądarkowy dobiera dokładne liczby wierzchołków i krawędzi
w zakresie wykonalnym dla wybranej rodziny. Nie każda kombinacja parametrów
jest możliwa. Na przykład spójny graf z `n` wierzchołkami potrzebuje
co najmniej `n − 1` krawędzi; graf z samymi jednakowymi wagami i cyklem
ma więcej niż jedno minimalne drzewo.

Przekazanie wyniku z generatora do gry jest wygodne do bieżącej pracy.
**Pobierz JSON, aby zachować katalog na później.** Generowanie i wczytanie
katalogu w przeglądarce nie zapisuje zmian w repozytorium ani na serwerze.

## 3. Generowanie w Pythonie i Jupyterze

Pobierz cały pakiet, aby zachować notebook, moduł Pythona i przykładowe
dane we właściwych miejscach. Uruchom notebook z katalogu, w którym
znajduje się także `mst_generator.py`.

Dostępne opcje programu sprawdzisz poleceniem:

```bash
python mst_generator.py --help
```

Program w Pythonie traktuje limity liczby wierzchołków i krawędzi jako
górne ograniczenia; zestaw może zawierać grafy różnych rozmiarów.
Dokładny opis parametrów i przykłady znajdują się w
`README_generator_PL.md` oraz w notebooku.

Wersje Python i przeglądarkowa zapisują ten sam format JSON. Mają osobne
implementacje generatorów, więc to samo ziarno nie musi dawać identycznych
grafów w obu programach. Odtwarzanie wyników wymaga zachowania programu,
jego wersji, wszystkich parametrów i ziarna.

## 4. Dodaj nowy katalog do strony bez zmieniania HTML

Załóżmy, że chcesz opublikować zestaw dla szkoły.

1. Zapisz sprawdzony katalog pod nazwą
   `outreach/mst/generated_catalogues/szkola_2027.config.json`.
2. Otwórz `outreach/mst/catalogues.json`.
3. Do tablicy `catalogues` dopisz następujący obiekt. Dostosuj liczbę
   `boards` do rzeczywistej liczby wpisów w `graphs` nowego pliku:

```json
{
  "id": "school-2027",
  "name": {
    "pl": "Zestaw szkolny 2027",
    "en": "School collection 2027"
  },
  "description": {
    "pl": "Plansze przygotowane na warsztaty szkolne.",
    "en": "Boards prepared for a school workshop."
  },
  "file": "generated_catalogues/szkola_2027.config.json",
  "boards": 20
}
```

4. Zachowaj poprawną składnię JSON: wpisy w tablicy oddziel przecinkami,
   bez przecinka po ostatnim wpisie.
5. Opublikuj nowy plik oraz zmieniony `catalogues.json`. Po odświeżeniu
   strony nowy zestaw pojawi się na liście katalogów.

Pole `file` jest ścieżką względem folderu `outreach/mst/`, w którym leży
rejestr. Stosuj ścieżki względne do lokalnych plików JSON i identyfikatory
rejestru z małych liter, cyfr, łączników lub podkreśleń. Identyfikator
każdego katalogu musi być inny. `boards` to opis liczby plansz; gra
sprawdza faktyczną zawartość wczytanego pliku.

Identyfikator `generated` jest zarezerwowany do przekazywania danych
z generatora do gry; nie używaj go dla pozycji rejestru.

Pole `default` na początku rejestru zawiera identyfikator zestawu
początkowego, obecnie `basic`. Aby zmienić zestaw początkowy, wpisz tam
identyfikator innej pozycji z tej samej listy.

## 5. Format własnej planszy

Każdy katalog zawiera `version: 1`, opcjonalne `defaults` oraz tablicę
`graphs`. Każda plansza ma własne `id`, poziom `level` od 0 do 3,
dwujęzyczną nazwę `name`, wierzchołki `nodes` i krawędzie `edges`.

Kompletny mały przykład:

```json
{
  "version": 1,
  "defaults": {"language": "pl", "automaticSum": false},
  "graphs": [
    {
      "id": "three-points-001",
      "level": 0,
      "name": {"pl": "Trzy punkty", "en": "Three vertices"},
      "nodes": [
        {"id": "A", "x": 180, "y": 120},
        {"id": "B", "x": 620, "y": 120},
        {"id": "C", "x": 400, "y": 420}
      ],
      "edges": [
        {"u": "A", "v": "B", "w": 2},
        {"u": "B", "v": "C", "w": 3},
        {"u": "C", "v": "A", "w": 7}
      ]
    }
  ]
}
```

Opcjonalne `lesson` i `teacherNote` mają tę samą dwujęzyczną strukturę
co `name`. Można dodawać własne metadane. Pole `generator` na poziomie
katalogu może przechowywać nazwę i wersję generatora oraz jego parametry.

Pola `optimumWeight`, `unique`, `oneMST` i `alternativeMST` są opcjonalnymi
informacjami pomocniczymi. Gra oblicza optimum i sprawdza rozwiązania
na podstawie rzeczywistych krawędzi i wag.

## 6. Ograniczenia i sprawdzanie poprawności

| Element | Ograniczenie formatu |
| --- | --- |
| Katalog | 1–500 plansz; plik do 5 000 000 bajtów |
| Plansza | 3–30 wierzchołków, 2–90 krawędzi |
| Poziom | Liczba całkowita od 0 do 3 |
| Waga krawędzi | Liczba całkowita od 1 do 999 |
| Współrzędne | `x` od 30 do 770, `y` od 30 do 520 |
| Odstęp punktów | Co najmniej 42 jednostki między każdą parą wierzchołków |
| Identyfikator wierzchołka | 1–8 znaków: litery ASCII, cyfry, `_` lub `-` |
| Identyfikator planszy | Niepusty tekst do 64 znaków; bez znaków sterujących |
| Nazwa | Niepuste wersje `pl` i `en`, każda do 200 znaków |
| Opisy dydaktyczne | Niepuste wersje `pl` i `en`, każda do 5000 znaków |
| Przesunięcie etykiety | Opcjonalne `labelDx`, `labelDy`, każde od −60 do 60 |

JSON Schema sprawdza strukturę, typy i stałe zakresy. W szczególności
`true` i `false` nie są poprawnymi liczbami w polach `level` czy `w`.
Schemat pozwala dodawać metadane, lecz nie zastępuje walidatora gry.

Walidator dodatkowo wymaga unikalnych identyfikatorów plansz oraz
wierzchołków, poprawnych końców krawędzi, spójności i prostoty grafu.
Nie może być krawędzi z wierzchołka do niego samego ani powtórzonych
połączeń. Odcinki nie mogą przecinać się poza wspólnymi końcami, a żaden
wierzchołek nie może leżeć wewnątrz obcej krawędzi. Sprawdzany jest
konkretny rysunek, a nie tylko możliwość planarnego narysowania grafu.

Graf zadania może mieć cykle; drzewem ma być dopiero rozwiązanie gracza.
Liczby podane przy krawędziach oznaczają koszty, niezależnie od długości
odcinków na rysunku.

Przed publikacją wczytaj cały katalog do gry. Sprawdź również przykłady
z najgęstszym rysunkiem. Schemat i walidator nie oceniają w pełni
czytelności etykiet ani sensu opisu dydaktycznego.

## 7. Materiały do druku i nowe dokumenty

PDF-y i SVG dołączone do pakietu odpowiadają podstawowym 12 planszom.
Zmiana JSON nie aktualizuje tych plików. Dla nowych plansz użyj eksportu
SVG i drukowania w grze, a gotowe dokumenty zapisz w odpowiednim
podkatalogu, np. `pdf/` lub `cards/`.

Nowy plik JSON dodajesz do rejestru katalogów. Nowy PDF, instrukcję
czy inny dokument umieść w katalogu materiałów i dodaj odpowiedni
odnośnik w sekcji materiałów strony. Rejestr `catalogues.json`
opisuje zestawy plansz, a nie dowolne dokumenty.

## 8. Co zachować przy dalszej rozbudowie

- Zachowuj istniejące identyfikatory plansz, gdy poprawiasz ten sam
  zestaw. Dla nowych plansz nadawaj nowe identyfikatory.
- Przy scalaniu zestawów rozstrzygaj konflikty identyfikatorów jawnie;
  automatyczna podmiana plansz o tej samej nazwie mogłaby ukryć zmianę.
- Dodając nową rodzinę generatorów, pozostaw zgodny format JSON.
  Po wygenerowaniu sprawdzaj katalog tym samym walidatorem co gra.
- Przy zmianie formatu podnieś jego wersję i przygotuj zgodną zmianę
  walidatorów, generatorów, schematu oraz dokumentacji.
- Po aktualizacji kodu, notebooka lub danych przebuduj archiwum
  całego pakietu do pobrania, aby odpowiadało udostępnianej wersji.
  Z głównego katalogu repozytorium wykonaj
  `python outreach/mst/build_package.py`; wynik to
  `outreach/mst/MST_pakiet.zip`. Opublikuj również ten plik.
- Publikuj małe wejścia HTML oraz wszystkie odwoływane pliki modułu razem
  z `outreach/shared/` i `outreach/tools/`. Pełne strony edytuj w
  `outreach/mst/page.html` i `outreach/mst/generator.html`.
- Archiwum modułu nie zawiera `index.html`, `outreach.html` ani instrukcji
  w katalogu głównym. Strony zbiorcze aktualizujemy osobno na końcu prac
  nad wszystkimi grami. Odsyłacz do pobrania samego ZIP-a jest pominięty
  wewnątrz tego archiwum, aby paczka nie wymagała własnej kopii.
