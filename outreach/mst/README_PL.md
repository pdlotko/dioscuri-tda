# MST — gra, generatory i katalogi plansz

Gra zachowuje adres **`/MST.html`**, a generator przeglądarkowy — **`/MST_generator.html`**. W katalogu głównym pozostają tylko małe pliki wejściowe. Cała zawartość obu stron, skrypty, style, JSON-y, notebook, program Pythona i materiały znajdują się w `outreach/mst/`.

Wejścia korzystają ze wspólnego `outreach/shared/entry.js`: wczytują stronę bez przekierowania i bez ramki, więc w przeglądarce nadal widać krótki adres. Pełne strony do edycji to `page.html` oraz `generator.html` w tym katalogu.

## Katalogi dołączone do gry

| Zestaw | Plik | Liczba plansz |
| --- | --- | ---: |
| Podstawowy, otwierany domyślnie | `MST.config.json` | 12 |
| Dodatkowy | `generated_catalogues/MST.config.json` | 16 |
| Przykład kwadratu | `examples/kwadrat.config.json` | 1 |

Lista zestawów znajduje się w `catalogues.json`. Nowy plik JSON i wpis w tym rejestrze wystarczą, aby dodać katalog do wyboru w grze. Nie trzeba zmieniać strony HTML. Gra przyjmuje również własny JSON z dysku.

## Uruchomienie lokalne

1. Rozpakuj całą paczkę. Zachowaj katalogi `outreach/mst/`, `outreach/shared/` i `outreach/tools/` oraz oba pliki wejściowe HTML.
2. W katalogu głównym paczki uruchom:

   ```bash
   python outreach/mst/start_local.py
   ```

3. Otworzy się `http://127.0.0.1:8000/MST.html`. Generator jest dostępny pod `/MST_generator.html`. Jeśli port jest zajęty, dodaj `--port 0` i użyj adresu wypisanego przez program.
4. Zakończ serwer skrótem Ctrl+C.

Bezpośrednie otwieranie HTML przez `file://` nie jest obsługiwane. Plik wejściowy pobiera pełną stronę, a gra wczytuje osobne katalogi JSON. Na opublikowanej stronie wystarcza przeglądarka; Python jest potrzebny do generatora i lokalnego serwera.

## Notebook i program do rozbudowy

`MST_generatory.ipynb` korzysta ze wspólnego modułu `mst_generator.py`. Trzymaj oba pliki razem. W notebooku zmieniasz parametry i uruchamiasz komórki; nowe rodziny grafów rozwijasz w module Pythona. Ten sam moduł działa z terminala:

```bash
python outreach/mst/mst_generator.py --seed 42 --count 12 --output outreach/mst/generated_catalogues/moj_zestaw.json
python outreach/mst/mst_generator.py --validate outreach/mst/generated_catalogues/moj_zestaw.json --summary
```

Generator przeglądarkowy i generator Pythona zapisują ten sam format JSON. Mają osobne implementacje losowania, więc wspólne ziarno nie gwarantuje identycznego wyniku między nimi. Gra sprawdza poprawność danych i oblicza wartość MST; akceptuje każde minimum, także inne niż pokazany przykład.

Szczegóły:

- [Instrukcja_PL.txt](Instrukcja_PL.txt) — obsługa gry, generowanie, pliki i publikacja;
- [README_generator_PL.md](README_generator_PL.md) — parametry Pythona, notebook, scalanie i API;
- [ROZBUDOWA_PL.md](ROZBUDOWA_PL.md) — format, rejestr katalogów i dalsza rozbudowa;
- [MST.schema.json](MST.schema.json) — opis struktury danych;
- `pdf/`, `editable/` i `print/` — talie PL/EN, natywne źródła OpenOffice oraz dane i eksporter dla 12 plansz podstawowych;
- `cards/` — starsze wektorowe plansze i odpowiedzi SVG.

## Plansze i gra przy stole

Sekcja `MST.html#tabletop` udostępnia materiały i instrukcje w PL/EN. Ich treść
jest w `tabletop.json` oraz [STACJONARNIE_PL_EN.md](STACJONARNIE_PL_EN.md).
Aktualna talia ma **12 kart MST-01–MST-12 w PL i EN**. Awers przedstawia
pełny graf i zadanie; rewers — wybrane minimalne drzewo, listę jego krawędzi
z wagami oraz minimalny koszt.

| Wersja | PDF do druku | Edytowalny OpenOffice Draw |
|---|---|---|
| Polska | [MST_12_kart_PL_A4_duplex.pdf](pdf/MST_12_kart_PL_A4_duplex.pdf) | [MST_12_kart_PL.odg](editable/MST_12_kart_PL.odg) |
| Angielska | [MST_12_kart_EN_A4_duplex.pdf](pdf/MST_12_kart_EN_A4_duplex.pdf) | [MST_12_kart_EN.odg](editable/MST_12_kart_EN.odg) |

ODG zawierają natywne pola tekstowe, linie i kształty, bez wstawionych obrazów.
Można je edytować w OpenOffice Draw lub LibreOffice Draw. PDF i ODG powstają
z tych samych danych wektorowych.

**Druk:** A4 pionowo, 100%, dwustronnie po długiej krawędzi. Talia liczy
12 stron na 6 arkuszach, po 2 karty 180 × 133,5 mm na stronie, z zewnętrznymi
marginesami 15 mm. Kolejne pary stron to awersy i pasujące rewersy. Wyłącz
dopasowanie rozmiaru do drukarki. Zacznij od stron 1–2, sprawdź kody i położenie
odpowiedzi po obu stronach, a następnie wydrukuj i wytnij całość.

Przy grze wybieraj istniejące krawędzie, połącz wszystkie punkty bez cyklu
i zsumuj zapisane wagi. Rysunkowe długości odcinków nie określają kosztów.
Spójne rozwiązanie ma dokładnie `n−1` krawędzi. **MST-05 ma 3 minima, MST-09
ma 12, a MST-12 ma 32**; na ich odwrotach pokazano jedno z rozwiązań. Każde
drzewo o tym samym minimalnym koszcie jest poprawne.

### Odtworzenie nowych kart

Z katalogu głównego projektu:

```bash
python -m pip install reportlab
python outreach/mst/print/export_print_data.py
python outreach/tools/render_tabletop_cards.py --game mst
```

Eksporter zapisuje `print/MST_print.json` na podstawie `MST.config.json`.
Ponownie oblicza minima, porównuje Kruskala z Primem, sprawdza drzewa i wyznacza
dokładną liczbę rozwiązań. Renderer tworzy PDF i natywny ODG w obu językach.
Eksporter używa biblioteki standardowej Pythona 3.10+, renderer — `reportlab`.
Gotowe pliki można otwierać i drukować bez Pythona.

Format, kontrolę wyniku i użycie eksportera z notebooka opisuje
[print/README_PL.md](print/README_PL.md). Po zmianie katalogu ponów oba etapy.
Ręcznie zmieniony ODG zapisz jako osobną kopię i wyeksportuj PDF w Draw;
renderer przy kolejnym uruchomieniu odtwarza dokumenty z JSON-a.

### Starsze materiały

[MST_plansze_i_klucz.pdf](pdf/MST_plansze_i_klucz.pdf) pozostaje alternatywą
do pracy na większych planszach: strony 1–12 są dla uczestników, 13–15
zawierają klucz prowadzącego. Ten polski PDF drukuj **A4 poziomo, 100%,
jednostronnie**, a klucz osobno; strony nie są dobrane w pary awers–rewers.
Katalog `cards/` zachowuje 24 SVG (12 plansz i 12 odpowiedzi). Raport
matematyczny w `pdf/` jest osobnym materiałem.

## Odtworzenie paczki po zmianach

Z katalogu głównego projektu wykonaj:

```bash
python outreach/mst/build_package.py
```

Skrypt sprawdza rejestr katalogów, a następnie korzysta ze wspólnego `outreach/tools/build_packages.py`. Wynik to `outreach/mst/MST_pakiet.zip`. Zawiera oba wejścia HTML, pełny moduł MST, wspólny mechanizm wejścia oraz narzędzia. Nie zawiera kopii samego ZIP-a; w dołączonej stronie pominięto odsyłacz do jego pobrania.

Paczka nie zawiera `index.html`, `outreach.html` ani instrukcji w katalogu głównym. Dokumentacja pozostaje przy grze. Aktualizację strony głównej i zbiorczej strony outreach wykonujemy osobno, po przygotowaniu wszystkich aktywności.
