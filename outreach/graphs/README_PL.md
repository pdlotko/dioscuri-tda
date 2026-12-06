# Game of Graphs — cały moduł w `outreach/graphs/`

Gra: **`/Game_of_Graphs.html`**. Przeglądanie i druk kart: **`/Karty_grafy.html`**.
Pliki w katalogu głównym są małymi wejściami. Interfejsy, style, algorytmy,
dane, generator, notebook i pliki do druku znajdują się w tym katalogu.
Adres gry w przeglądarce nie zmienia się na adres z `outreach/`.

## Co zawiera paczka

- `graphs.json`: najnowsza talia **60 kart i 61 nieizomorficznych rozwiązań**.
  Pierwsze 30 zadań zachowują kolejność i identyfikatory poprzedniej talii.
  59 kart ma jedno rozwiązanie, jedna ma dwa rozwiązania. Lista rozwiązań każdej
  zachowanej karty została sprawdzona przez ponowną pełną enumerację.
- `page.html`, `graphs.css`, `graphs-app.js`: interfejs gry.
- `graph_engine.js`, `graph_worker.js`: liczenie i sprawdzanie grafów;
  kosztowne obliczenia są wykonywane w osobnym wątku przeglądarki.
- `cards.html`, `cards.css`, `cards-app.js`: przeglądarka i druk kart.
- `graph_generator.py`, `Generator_kart_grafy.ipynb`: wspólny generator
  dokładny; notebook importuje moduł zamiast utrzymywać drugą kopię algorytmów.
- `render_cards.py`, `fonts/`, `assets/`: generator PDF, fonty z licencją
  i źródłowe pliki logo. `pdf/` zawiera gotowe 60 kart oraz osobne zasady i planszę.
- `JSON_FORMAT.md`, `graphs.schema.json`: opis formatu i schemat strukturalny.
- `tests/`: niezależne kontrole matematyczne oraz testy zdarzeń na imitacji DOM.

## Uruchomienie lokalne i wgranie na stronę

1. Rozpakuj ZIP, zachowując `Game_of_Graphs.html`, `Karty_grafy.html` i folder
   `outreach` na tym samym poziomie. Nie przenoś samych plików HTML.
2. W katalogu rozpakowanej paczki uruchom:

   ```bash
   python outreach/tools/start_local.py Game_of_Graphs.html
   ```

   Alternatywnie: `python -m http.server 8000`, następnie
   `http://localhost:8000/Game_of_Graphs.html`.
3. Na stronie produkcyjnej prześlij pliki paczki z zachowaniem ścieżek.
   **Ta paczka nie zawiera `index.html` ani `outreach.html`**.
4. Gra automatycznie wczyta `outreach/graphs/graphs.json`.

Otwarcie pliku HTML przez `file://` nie uruchamia modułowego interfejsu.
Lokalny serwer potrzebny jest do odczytu plików; po wczytaniu obliczenia
wykonuje przeglądarka. Python nie jest potrzebny na serwerze strony.

## Rozbudowa w notebooku

Wymagany jest Python 3.10 lub nowszy. Sam generator JSON nie wymaga dodatkowych
bibliotek. Jeśli nie masz Jupytera, zainstaluj go przez
`python -m pip install jupyterlab`, przejdź do `outreach/graphs` i otwórz:

```bash
jupyter lab Generator_kart_grafy.ipynb
```

W komórce parametrów ustaw `N_VERTICES`, `N_EDGES` i `OUTPUT_JSON`, następnie
wybierz **Run All**. Domyślne `n=6, m=6` daje 13 zadań. Wynik zapisuje się do
`nowe_karty.json`; domyślne `graphs.json` pozostaje bez zmian. W grze wybierz
**Wczytaj talię**, aby sprawdzić własne zadania. W Colab trzeba przesłać także
`graph_generator.py`; opcjonalny eksport PDF wymaga pełnych zasobów renderera.

## Generowanie i scalanie z terminala

```bash
python graph_generator.py generate --vertices 6 --edges 6 --output nowe_karty.json
python graph_generator.py validate nowe_karty.json --deep --complete
```

Aby dopisać konfiguracje do kopii talii, użyj:

```python
from graph_generator import load_deck, generate_deck, merge_decks, save_deck

dotychczasowe = load_deck('graphs.json')
nowe = generate_deck(7, 7, max_seconds=60)
polaczone = merge_decks(dotychczasowe, nowe)
save_deck(polaczone, 'graphs-rozszerzone.json')
```

Scalanie łączy duplikaty sygnatur i zachowuje wszystkie przedstawione rozwiązania.
Po sprawdzeniu pliku możesz zastąpić nim `graphs.json`. Nie wymaga to zmiany
HTML ani JavaScriptu. Zachowuj kopię poprzedniej talii lub historię Git.

## Zasady matematyczne i ograniczenia

Każdy graf jest spójny, prosty, nieskierowany i ma co najmniej jeden cykl.
Liczymy **otwarte szlaki bez powtarzania krawędzi**, z różnymi końcami;
wierzchołki mogą się powtarzać. Odwrócenie całego szlaku nie daje nowego szlaku.
Cykle proste liczymy osobno, bez wyróżniania początku i kierunku. Nie zastępuj
liczby cykli prostych przez `m-n+1` — to inna wielkość.

Generator wymaga `n >= 3` i `n <= m <= n*(n-1)/2`. Dokładna enumeracja ma
koszt kombinatoryczny. Domyślne ograniczenia (do 12 wierzchołków, budżety
kandydatów i stanów szlaków) przerywają zbyt kosztowną pracę błędem;
częściowy wynik nie jest zapisywany jako kompletny. Zacznij od małych par `(n,m)`.
Schemat JSON sprawdza strukturę. Do sprawdzania sygnatur i kompletności służy
`validate --deep --complete`, a nie samo `complete: true` w pliku.

## Druk i eksport PDF

Sekcja **Karty i gra przy stole** na obu stronach modułu udostępnia PDF-y,
instrukcje pobierania, drukowania i gry stacjonarnej w PL/EN. Te same treści są
w [STACJONARNIE_PL_EN.md](STACJONARNIE_PL_EN.md), generowanym z `tabletop.json`.
Gotowe 60 kart i osobny przykład są po polsku; nie ma jeszcze pasującej talii
PDF po angielsku ani natywnego źródła OpenOffice ODG/ODP. Angielska instrukcja
na stronie nie zmienia języka plików do pobrania. Starsza instrukcja EN z 2021
roku dotyczy innej definicji ścieżki i nie jest instrukcją tej talii.

Gotowy plik `pdf/Gra_w_grafy_60_kart_A4_duplex.pdf` odpowiada tej samej talii
60 kart co gra. Drukuj A4 pionowo, skalę 100%, dwustronnie z obrotem po długiej
krawędzi. Najpierw wykonaj próbę pierwszego arkusza. Całość ma 30 stron na
15 arkuszach. Osobny dwustronicowy PDF zawiera zasady i konkretne zadanie
z pięcioma wierzchołkami oraz odpowiedź; nie jest uniwersalną pustą planszą.

Nową talię można wydrukować przez `Karty_grafy.html` po wczytaniu jej JSON.
Do tworzenia PDF w Pythonie zainstaluj wymagania z `requirements.txt` i użyj:

```python
from render_cards import render_deck
render_deck('nowe_karty.json', 'nowe_karty.pdf', mode='duplex')
```

## Kolejne moduły

Nowe gry dodawaj w osobnych katalogach `outreach/<nazwa>/`. Wspólne wejście
jest w `outreach/shared/entry.js`, a instrukcja organizacji i narzędzia paczek
w `outreach/tools/`. Tego modułu nie trzeba kopiować ani zmieniać, aby dodać
inną grę. Pliki nawigacji Centrum aktualizujemy osobno, na końcu.
