# Game of Graphs — cały moduł w `outreach/graphs/`

Gra: **`/Game_of_Graphs.html`**. Przeglądanie i druk kart: **`/Karty_grafy.html`**.
Pliki w katalogu głównym są małymi wejściami. Interfejsy, style, algorytmy,
dane, generator, notebook i pliki do druku znajdują się w tym katalogu.
Wspólna warstwa wyglądu gier jest w `outreach/shared/game-ui.css`.
Adres gry w przeglądarce nie zmienia się na adres z `outreach/`.

## Co zawiera paczka

- `graphs.json`: najnowsza talia **60 kart i 61 nieizomorficznych rozwiązań**.
  Pierwsze 30 zadań zachowują kolejność i identyfikatory poprzedniej talii.
  59 kart ma jedno rozwiązanie, jedna ma dwa rozwiązania. Lista rozwiązań każdej
  zachowanej karty została sprawdzona przez ponowną pełną enumerację.
- `page.html`, `graphs.css`, `graphs-app.js`, `graphs-i18n.js`: interfejs gry
  w PL/EN, ze wspólnym układem i stylami Gry w drzewa.
- `graph_engine.js`, `graph_worker.js`: liczenie i sprawdzanie grafów;
  kosztowne obliczenia są wykonywane w osobnym wątku przeglądarki.
- `cards.html`, `cards.css`, `cards-app.js`: przeglądarka i druk kart w PL/EN.
- `../shared/game-ui.css`: wspólne kolory, typografia, przyciski i układ
  Gry w drzewa oraz Gry w grafy; przeglądarka kart używa tej samej bazy na ekranie.
- `graph_generator.py`, `Generator_kart_grafy.ipynb`: wspólny generator
  dokładny; notebook importuje moduł zamiast utrzymywać drugą kopię algorytmów.
- `render_cards.py`, `fonts/`, `assets/`: generator PDF w PL/EN, fonty z licencją
  i źródłowe pliki logo. `pdf/` zawiera talie 60 kart PL/EN, angielską instrukcję
  gry przy stole oraz osobne polskie ćwiczenie z odpowiedzią.
- `JSON_FORMAT.md`, `graphs.schema.json`: opis formatu i schemat strukturalny.
- `tests/`: niezależne kontrole matematyczne oraz testy zdarzeń na imitacji DOM.

## Uruchomienie lokalne i wgranie na stronę

1. W lokalnej kopii repozytorium pozostaw `Game_of_Graphs.html`,
   `Karty_grafy.html` i folder `outreach` na tym samym poziomie. Paczka
   aktualizacji istniejącej strony może zawierać tylko folder `outreach`;
   wtedy publiczne pliki wejściowe są już na stronie.
2. W katalogu rozpakowanej paczki uruchom:

   ```bash
   python outreach/tools/start_local.py Game_of_Graphs.html
   ```

   Alternatywnie: `python -m http.server 8000`, następnie
   `http://localhost:8000/Game_of_Graphs.html`.
3. Na stronie produkcyjnej prześlij pliki paczki z zachowaniem ścieżek.
   Zawartość folderu `outreach` połącz z istniejącą; aktualizacja modułu
   nie wymaga usuwania innych gier ani zmiany publicznych plików wejściowych.
4. Gra automatycznie wczyta `outreach/graphs/graphs.json`.

Otwarcie pliku HTML przez `file://` nie uruchamia modułowego interfejsu.
Lokalny serwer potrzebny jest do odczytu plików; po wczytaniu obliczenia
wykonuje przeglądarka. Python nie jest potrzebny na serwerze strony.

## Wygląd i język interfejsu

Gra używa tego samego układu co Gra w drzewa: nagłówek z przełącznikiem
**PL / EN**, wybór zadania, pozioma tabela sygnatury nad planszą, liczniki
pozostałych punktów i krawędzi oraz przyciski **Cofnij, Ponów, Wyczyść, Sprawdź**.
Pomoc i rozwiązania znajdują się w rozwijanych sekcjach poniżej planszy.
Liczba cykli prostych pozostaje osobnym, obowiązkowym warunkiem zadania.

Przełącznik języka jest dostępny również w przeglądarce kart. Język jest
zapamiętywany wspólnie dla obu stron w przeglądarce. Można go wskazać w adresie:
`Game_of_Graphs.html?lang=en` lub `Karty_grafy.html?lang=pl`; parametr ma
pierwszeństwo przed zapamiętanym wyborem. Zmiana języka zachowuje bieżącą
planszę, historię cofania, znalezione rozwiązania oraz wybór kart do druku.

Napisy gry i tłumaczenia komunikatów są w `graphs-i18n.js`; teksty przeglądarki
kart są w `cards-app.js`. Przy rozbudowie dodawaj od razu obie wersje językowe.
`graphs.css` importuje `../shared/game-ui.css` i dopisuje tylko różnice potrzebne
grafom. Aktualizacja wspólnego wyglądu wymaga przesłania również pliku ze
stylami z `outreach/shared/`.

## Sterowanie planszą

Podstawowe gesty są takie jak w Grze w drzewa. W domyślnym narzędziu
**Buduj** nie trzeba osobno włączać przesuwania:

- Kliknięcie lub dotknięcie pustego miejsca dodaje punkt.
- Przeciągnięcie punktu w puste miejsce przesuwa go wraz z końcami jego krawędzi.
- Przeciągnięcie punktu na drugi punkt dodaje krawędź; oba punkty zostają
  na swoich pierwotnych miejscach. Można też kolejno kliknąć jej dwa końce.
- Przeciągnięcie krawędzi przesuwa oba jej końce razem.
- Dwuklik lub podwójne dotknięcie usuwa punkt z jego krawędziami albo samą
  krawędź. Narzędzie **Usuń** pozwala usuwać pojedynczym kliknięciem.
- Klawisz Tab wybiera element. Strzałki przesuwają wybrany punkt, Enter lub
  spacja wybierają końce połączenia, a Delete lub Backspace usuwa element.
- Escape przerywa przeciąganie i przywraca poprzedni układ. Cofnij i Ponów
  obejmują całe przeciągnięcie, a nie każdy drobny ruch wskaźnika.

Dodatkowe przyciski **Rozstaw punkty za mnie**, **Buduj** i **Usuń** są
w sekcji **Jak grać → Klawiatura i przyciski**. Import własnej talii i powrót
do podstawowego zestawu znajdują się w **Materiały i własne zadania**.

Zmiana położeń nie zmienia połączeń, liczby szlaków ani cykli. Samo
przesunięcie rysunku nie jest nowym rozwiązaniem zadania.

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
W sekcji eksportu ustaw `EXPORT_PDF = True` i `PDF_LANGUAGE = "pl"` lub `"en"`.
Kod języka jest częścią nazwy wyjściowego PDF-u; język nie zmienia danych talii.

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
Obie talie PDF odpowiadają tym samym 60 kartom i 61 rozwiązaniom z `graphs.json`:

| Materiał | Język | Zawartość |
|---|---|---|
| [60 kart — PDF PL](pdf/Gra_w_grafy_60_kart_A4_duplex.pdf) | Polski | Zadania i wszystkie ich nieizomorficzne rozwiązania. |
| [60 kart — PDF EN](pdf/Game_of_Graphs_60_cards_EN_A4_duplex.pdf) | Angielski | Te same zadania, sygnatury i rozwiązania, z angielskimi napisami. |
| [Instrukcja gry przy stole — PDF EN](pdf/Game_of_Graphs_tabletop_guide_EN.pdf) | Angielski | Materiały, przygotowanie i reguły liczenia otwartych szlaków oraz cykli prostych. |
| [Zasady i ćwiczenie — PDF PL](pdf/Gra_w_grafy_zasady_i_plansza.pdf) | Polski | Dwie strony: konkretne zadanie z pięcioma wierzchołkami oraz odpowiedź. |

Każda talia ma 30 stron na 15 arkuszach. Drukuj A4 pionowo, skalę 100%,
dwustronnie z obrotem po długiej krawędzi. Najpierw wykonaj próbę stron 1–2.
Angielska instrukcja PDF opisuje ogólną grę przy stole; osobne zadanie na pięciu
wierzchołkach z odpowiedzią pozostaje w polskim pliku. To ćwiczenie, a nie
uniwersalna pusta plansza.

Interfejs gry i przeglądarki kart jest dostępny w PL/EN. **Drukuj / zapisz PDF**
w przeglądarce kart używa języka wybranego w jej nagłówku. Język gotowego PDF-u
wybierz osobno odnośnikiem PL lub EN; zmiana interfejsu nie zmienia zawartości
tych plików.
Nie ma natywnego źródła OpenOffice ODG/ODP; źródłami talii są JSON i renderer.
Starsza angielska instrukcja z 2021 roku dotyczy ścieżek bez powtarzania
wierzchołków i nie jest instrukcją obecnej talii.

Nową talię można wydrukować przez `Karty_grafy.html` po wczytaniu jej JSON.
Do tworzenia PDF w Pythonie zainstaluj wymagania z `requirements.txt` i użyj:

```python
from render_cards import render_deck
render_deck('nowe_karty.json', 'nowe_karty_PL.pdf', mode='duplex', language='pl')
render_deck('nowe_karty.json', 'nowe_karty_EN.pdf', mode='duplex', language='en')
```

Z terminala, w katalogu `outreach/graphs/`:

```bash
python render_cards.py nowe_karty.json --output nowe_karty_EN.pdf --mode duplex --lang en
```

Domyślny język renderera to `pl`; `--lang en` zmienia napisy PDF-u, zachowując
sygnatury, rozwiązania i układ druku.

Angielską instrukcję gry przy stole odtworzysz z katalogu `outreach/graphs/`
poleceniem `python build_tabletop_guide_en.py`.

## Kolejne moduły

Nowe gry dodawaj w osobnych katalogach `outreach/<nazwa>/`. Wspólne wejście
jest w `outreach/shared/entry.js`, a instrukcja organizacji i narzędzia paczek
w `outreach/tools/`. Tego modułu nie trzeba kopiować ani zmieniać, aby dodać
inną grę. Pliki nawigacji Centrum aktualizujemy osobno, na końcu.
