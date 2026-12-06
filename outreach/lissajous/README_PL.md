# Harmonograf / krzywe Lissajous — komplet do rozbudowy

Publiczny adres pozostaje **`/Lissajoux.html`** — zachowujemy dokładną dotychczasową pisownię. Kod, ustawienia, notebook i generator znajdują się w **`outreach/lissajous/`**. Plik wejściowy w głównym katalogu repozytorium utrzymuje dotychczasowy adres.

## Co zachowano

Rysowanie i animację dwóch tłumionych drgań, regulację proporcji częstotliwości, faz, amplitud i tłumienia, niezależne tłumienie Y, szybkość animacji, kolor i grubość pisaka, zapis PNG/SVG, import i eksport pojedynczych ustawień JSON, zapamiętywanie ustawień w przeglądarce oraz wersje PL/EN. Domyślne przykłady to okrąg, ósemka, Lissajous 2:3, spirala, rozeta i harmonograf.

## Układ plików

| Plik | Rola |
|---|---|
| `Lissajous.config.json` | Domyślne parametry i sześć kształtów wczytywanych przez stronę |
| `Lissajous.schema.json` | Schemat katalogu JSON |
| `Lissajous_generatory.ipynb` | Notebook do generowania i łączenia katalogów, eksportu ustawień, SVG i CSV |
| `lissajous_generator.py` | Generator i walidator Python, ten sam model i jednostki co na stronie |
| `lissajous-catalogue.js` | Walidacja katalogu w przeglądarce |
| `lissajous-math.js` | Dotychczasowy silnik matematyczny i eksport SVG |
| `lissajous-app.js`, `lissajous.css` | Interfejs, animacja, tłumaczenia i wygląd |
| `examples/` | Dodatkowy katalog i przykładowe ustawienia oraz SVG |
| `start_local.py` | Lokalny serwer HTTP i otwarcie strony |

## 1. Uruchom lokalnie

Rozpakuj całą paczkę z zachowaniem katalogów. W katalogu zawierającym `Lissajoux.html` uruchom:

```bash
python outreach/lissajous/start_local.py
```

Serwer wypisze adres i otworzy grę. Nie wymaga internetu. `Ctrl+C` kończy pracę. Można też wykonać `python -m http.server 8000` i otworzyć `http://localhost:8000/Lissajoux.html`. Używaj HTTP; otwieranie samego HTML przez `file://` nie jest obsługiwane przez modułowe wejście.

## 2. Rozbuduj katalog w notebooku

1. Otwórz `Lissajous_generatory.ipynb` w JupyterLab.
2. Zachowaj obok niego `lissajous_generator.py` i `Lissajous.config.json`. W Colab najpierw wgraj te dwa pliki do katalogu roboczego.
3. Zmień listę `RATIOS`, `PHASE_Y`, `DECAY` i `CYCLES`. Możesz dodać przykład z osobnym tłumieniem obu osi.
4. Wybierz **Run → Run All Cells**. Wyniki zostaną zapisane w `generated/`; plik domyślny nie jest nadpisywany.
5. W aplikacji kliknij **Kształty i materiały → Wczytaj katalog JSON** i wybierz `Lissajous_custom.config.json` albo `Lissajous_extended.config.json`.

Wczytanie katalogu ustawia jego parametry początkowe i listę kształtów. Niepoprawny plik jest odrzucany przed zmianą stanu. **Pobierz bieżący katalog** zachowuje załadowane dane i ich metadane.

Są dwa różne formaty wejściowe:

| Format | Gdzie wczytać |
|---|---|
| Katalog `*.config.json` z polem `presets` | **Kształty i materiały → Wczytaj katalog JSON** |
| Pojedyncze ustawienia `*.settings.json` z polem `params` | **Dopasuj do harmonografu → Wczytaj ustawienia** |

Wcześniejszy format pojedynczych ustawień nadal działa. Po odświeżeniu strony jej zapisane wcześniej ustawienia mogą mieć pierwszeństwo przed domyślnymi; przycisk **Reset** przywraca `defaults` aktualnego katalogu.

Sześć dotychczasowych kształtów ma `preservePen: true`, więc wybór przykładu zachowuje obecny kolor i grubość pisaka, tak jak wcześniej. Nowe kształty z notebooka stosują własne parametry pisaka; można dodać im `preservePen: true`, aby uzyskać to samo zachowanie.

## 3. Generator bez notebooka

Uruchamiaj z `outreach/lissajous/`:

```bash
python lissajous_generator.py --ratios 1:1,1:2,2:3,3:4 --phase 35 --decay 0.02 --cycles 24 --output generated
python lissajous_generator.py --validate generated/Lissajous.config.json
python lissajous_generator.py --self-check
```

Powstaną katalog, pojedyncze ustawienia, rysunki SVG oraz punkty CSV. Generator korzysta tylko ze standardowej biblioteki Pythona 3.9+. Kolejne wykonanie z tym samym katalogiem wynikowym nadpisuje pliki o tych samych nazwach.

## 4. Publikacja nowych kształtów

Zastąp `outreach/lissajous/Lissajous.config.json` sprawdzonym katalogiem. Wgraj zmienione pliki do repozytorium. Adres `/Lissajoux.html` pozostaje bez zmian. Główne `index.html` i `outreach.html` nie wymagają edycji.

## Model, jednostki i limity

`u` to czas w okresach X, `r = freqY / freqX`:

```text
x(u) = amplitudeX * exp(-decayX*u) * sin(2*pi*u + phaseX)
y(u) = amplitudeY * exp(-decayY*u) * sin(2*pi*r*u + phaseY)
```

Fazy `phaseXDeg` i `phaseYDeg` w plikach są w **stopniach** i normalizowane modulo 360. W równaniu używa się radianów. Oba współczynniki tłumienia są liczone **na okres X**. Częstotliwości opisują obserwowane oscylacje. Model jest taki sam jak w dotychczasowej aplikacji.

| Parametr | Zakres |
|---|---|
| `freqX`, `freqY` | 0.25–12 |
| `amplitudeX`, `amplitudeY` | 0–1 |
| `decayX`, `decayY` | 0–1 na okres X |
| `cycles` | 0.01–80 okresów X |
| `penWidth` | 0.3–8 w układzie SVG 1000 × 1000 |
| `color` | `#RGB` lub `#RRGGBB` |

Krzywa ma `ceil(cycles * max(1, freqY/freqX) * 128) + 1` punktów i nie może przekraczać 120 000 punktów. Duża proporcja częstotliwości może wymagać skrócenia rysunku. Miniatury przykładów są uproszczone do około 1200 punktów; rysunek i eksport SVG korzystają z pełnej rozdzielczości.

SVG ma środek `(500, 500)` i skalę 420; odwrócenie osi Y odpowiada układowi współrzędnych canvas. SVG i krzywa w aplikacji są łamanymi przybliżającymi model. CSV zawiera `u_X_periods`, `x`, `y` w jednostkach modelu.

Katalog ma `schemaVersion: 1`, `kind: "lissajous-catalogue"`, `model: "two-damped-orthogonal-oscillators-v1"`, `timeUnit: "X-periods"`, komplet `defaults`, `separateDecay` oraz `presets`. Każdy przykład zawiera unikalne `id`, nazwy PL/EN, pełne `params` i `separateDecay`. Przy `separateDecay: false` wartości `decayX` i `decayY` muszą być równe. Ta kontrola zapobiega zmianie krzywej po wczytaniu.

Limit to 1–50 przykładów i 1 MB. Identyfikator zaczyna się małą literą i zawiera małe litery, cyfry i łączniki, maksymalnie 48 znaków. Nazwy PL/EN mają do 120 znaków. Schemat sprawdza strukturę, a walidator dodatkowo unikalność id, budżet punktów i zgodność tłumienia. Dodatkowe metadane katalogu i przykładów są zachowywane.

## Dalsza rozbudowa

Dodawanie kształtów odbywa się w JSON lub notebooku, bez edycji JS. Zmiana modelu wymaga zgodnych zmian `lissajous-math.js` i `lissajous_generator.py`. Zmiana limitów wymaga także aktualizacji schematu, walidatora i kontrolek. Adres JSON jest obliczany względem skryptu, dlatego zasoby pozostają pod `outreach/lissajous/`, a strona pod dawnym krótkim adresem.


## Wspólny układ outreach

Pełny interfejs znajduje się w `page.html`. Rootowy HTML jest tylko krótkim
wejściem; wczytuje szablon przez `outreach/shared/entry.js` i zachowuje adres gry.
Przy zmianie układu edytuj szablon, a przy zmianie algorytmów — moduły JS/Python.
`package.json` opisuje wejścia, notebook i dane. Instrukcja wdrożenia całej
sekcji oraz dodawania kolejnych gier jest w `outreach/tools/README_PL.md`.
