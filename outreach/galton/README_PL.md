# Tablica Galtona — komplet do rozbudowy

Publiczny adres pozostaje **`/Galton.html`**. Kod, katalog doświadczeń, notebook i generator znajdują się w **`outreach/galton/`**. Plik wejściowy w głównym katalogu repozytorium zachowuje dotychczasowy adres.

## Co zachowano

Animację kulek, zmianę liczby kubełków i prawdopodobieństwa, regulację tempa i liczby kulek, pięć dotychczasowych przykładów, PL/EN, dopasowanie rozkładu dwumianowego, opcjonalny model zadany i porównanie normalne, tabelę wyników, eksport CSV i PNG oraz widok mobilny. Katalog początkowy zawiera przykłady: symetryczny, przewaga prawej, mało rzędów, dużo rzędów i silna asymetria 95%.

## Układ plików

| Plik | Rola |
|---|---|
| `Galton.config.json` | Domyślne ustawienia i pięć przykładów faktycznie wczytywanych przez stronę |
| `Galton.schema.json` | Schemat struktury JSON; walidatory sprawdzają także unikalność identyfikatorów |
| `Galton_generatory.ipynb` | Notebook: nowy katalog, łączenie katalogów, próby z ustalonym seed, tabele wyników |
| `galton_generator.py` | Generator i walidator Python, obliczenia oraz eksport CSV |
| `galton-catalogue.js` | Walidacja katalogu w przeglądarce |
| `galton-math.js` | Dotychczasowy silnik: dwumianowy PMF, statystyki, dopasowanie, porównanie normalne |
| `galton-app.js`, `galton-texts.js`, `galton.css` | Interfejs, animacja, tłumaczenia, wygląd |
| `examples/` | Dodatkowy katalog oraz przykładowy CSV do analizy |
| `start_local.py` | Lokalny serwer HTTP i otwarcie gry |

## 1. Uruchom paczkę lokalnie

Rozpakuj całą paczkę z zachowaniem katalogów. W terminalu, w katalogu zawierającym `Galton.html`, uruchom:

```bash
python outreach/galton/start_local.py
```

Serwer wypisze adres i otworzy grę. Nie wymaga połączenia z internetem. `Ctrl+C` kończy pracę. Jeśli przeglądarka nie otworzy się automatycznie, skopiuj wypisany adres. Można też użyć `python -m http.server 8000` i otworzyć `http://localhost:8000/Galton.html`.

Pliki są pobierane przez HTTP; samo dwukrotne kliknięcie pliku HTML z adresem `file://` nie jest obsługiwanym sposobem uruchomienia.

## 2. Rozbuduj doświadczenia w notebooku

1. Otwórz `Galton_generatory.ipynb` w JupyterLab. Jupyter służy wyłącznie do notebooka; generator nie wymaga dodatkowych bibliotek.
2. Zachowaj obok notebooka `galton_generator.py` i `Galton.config.json`. W Colab wgraj oba pliki do katalogu roboczego.
3. Zmień `ROWS`, `PROBABILITIES`, `TOTAL`, `RATE` i `SEED` w komórce z parametrami.
4. Wybierz **Run → Run All Cells**. Wyniki pojawią się w `generated/`.
5. Na stronie wybierz **Eksperymenty i materiały → Wczytaj katalog JSON** i wskaż `Galton_custom.config.json` lub `Galton_extended.config.json`.

Niepoprawny plik jest odrzucany przed zmianą doświadczenia. Wczytanie poprawnego katalogu zastępuje listę przykładów i ustawia jego `defaults`. Przycisk **Pobierz bieżący katalog** zapisuje załadowany katalog; eksport wyników doświadczenia pozostaje osobnym przyciskiem CSV.

## 3. Generator bez notebooka

Uruchamiaj z katalogu `outreach/galton/`:

```bash
python galton_generator.py --rows 20 --probabilities 10 50 80 95 --total 5000 --seed 2026 --output generated
python galton_generator.py --validate generated/Galton.config.json
python galton_generator.py --self-check
```

Generator zapisuje katalog JSON, CSV dla każdego doświadczenia i `experiments.json` zawierający wyniki, parametry oraz seed. Kolejne uruchomienie z tym samym katalogiem wynikowym nadpisuje pliki o tych samych nazwach.

## 4. Opublikuj nowe przykłady

Po sprawdzeniu katalogu skopiuj wybrany plik do `outreach/galton/Galton.config.json`. Wgraj zaktualizowany katalog wraz z odpowiednimi plikami pakietu. Adres `/Galton.html` pozostaje bez zmian. Nie trzeba zmieniać głównego `index.html` ani `outreach.html`.

## Kontrakt danych

Wersja to `schemaVersion: 1`, rodzaj to `kind: "galton-catalogue"`. Pole `defaults` musi zawierać wszystkie cztery parametry. Każdy element `presets` ma unikalne `id`, `name.pl`, `name.en` i obiekt `parameters`. Parametry przykładu mogą być częściowe: przykłady domyślne zmieniają tylko liczbę kubełków i prawdopodobieństwo, zachowując bieżące tempo i liczbę kulek.

| Parametr | Znaczenie i zakres |
|---|---|
| `bins` | 2–61 kubełków; liczba rzędów to `bins - 1` |
| `probability` | Całkowity procent skrętu w prawo: 0–100 |
| `rate` | 1–300 kulek na sekundę |
| `total` | 1–100 000 kulek |

Katalog może mieć 1–100 przykładów, maksymalnie 1 MB. Identyfikator zaczyna się małą literą i zawiera tylko małe litery, cyfry i łączniki; maksymalnie 48 znaków. Nazwy PL/EN mają do 120 znaków. Dodatkowe metadane całego katalogu i przykładów są zachowywane w eksporcie; nie są interpretowane jako kod.

Model to `K ~ Bin(n,p)`, gdzie `n = bins - 1`, a `p = probability / 100`. Python liczy PMF ze wzoru dwumianowego w arytmetyce zmiennoprzecinkowej. Histogram pochodzi z niezależnych prób Bernoulliego. Estymator na podstawie danych to `p_hat = mean / n`; wariancja empiryczna ma mianownik N. Skośność przy zerowej wariancji jest nieokreślona i ma wartość `null`.

Seed gwarantuje powtarzalność obliczeń Pythonowych, ale nie identyczne wyniki z przeglądarką, która używa `Math.random()`. Dopasowanie normalne jest porównaniem; aplikacja nie zastępuje nim dokładnego modelu dwumianowego.

## Dalsze zmiany kodu

Nowe przykłady nie wymagają edycji JS. Zmiana wzorów wymaga zgodnych zmian `galton-math.js` i `galton_generator.py`. Zmiana zakresów wymaga aktualizacji walidatora JS, Pythona, schematu i kontrolek strony. W `galton-app.js` adres JSON jest wyznaczany względem adresu skryptu, dzięki czemu pliki danych mogą pozostawać pod `outreach/galton/`, a gra pod krótkim adresem.


## Wspólny układ outreach

Pełny interfejs znajduje się w `page.html`. Rootowy HTML jest tylko krótkim
wejściem; wczytuje szablon przez `outreach/shared/entry.js` i zachowuje adres gry.
Przy zmianie układu edytuj szablon, a przy zmianie algorytmów — moduły JS/Python.
`package.json` opisuje wejścia, notebook i dane. Instrukcja wdrożenia całej
sekcji oraz dodawania kolejnych gier jest w `outreach/tools/README_PL.md`.
