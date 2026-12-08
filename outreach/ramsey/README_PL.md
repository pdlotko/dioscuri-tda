# Laboratorium Ramseya — aktualizacja z 7 grudnia 2026

Publiczny adres aplikacji pozostaje `/Ramsey.html`. To moduł istniejącej strony
Dioscuri TDA; nie wymaga backendu, kont użytkowników ani instalacji bibliotek
na serwerze. Interfejs i zadania są dostępne po polsku i angielsku.

## Co się zmieniło

- Cofanie: **Ctrl+Z**. Przywracanie: **Ctrl+Y** lub **Ctrl+Shift+Z**; działa też
  odpowiednik z ⌘ na Macu. Skróty nie przejmują edycji pól tekstowych.
- Przywracanie działa w eksperymencie, wyszukiwaniu wzoru oraz grach. W grze
  z komputerem odtwarza zapisaną odpowiedź, zamiast losować nowy ruch.
- Plansze mają **3–18 wierzchołków**. Własny graf planszy może mieć tylko
  wybrane krawędzie. Wierzchołki można przesuwać, a krawędzie wybierać po nazwie.
- Gotowe wzory: **C₃, C₄, K₄, P₃, P₄, K₁,₃, C₅**. Można narysować lub wpisać
  własny spójny prosty wzór na **2–6 wierzchołkach**.
- Katalog zawiera **43 zadania**: 29 eksperymentów, 10 gier i 4 zadania dowodowe.
  Zachowano wszystkie 26 wcześniejszych identyfikatorów.
- Oprócz unikania wzoru są zadania wyszukiwania wskazanych krawędzi, zadania
  z ustalonymi kolorami, naprawianie oraz gry, w których zbudowanie wzoru wygrywa.
- Polecenie właściwe dla zadania jest duże i znajduje się bezpośrednio nad
  planszą. Po sprawdzeniu pojawia się krótkie objaśnienie i propozycja dalszej pracy.
- Dowód R(3,3)=6 ma skróconą mapę obok przycisków i pełną mapę pod planszą.
  Pokazuje przykład K₅, oba przypadki dla K₆, bieżący krok i obejrzane części.
  Jest również pełny dowód do czytania. Jedna gałąź nie oznacza ukończenia całości.

## Wdrożenie do istniejącego repozytorium

1. Zachowaj strukturę katalogów z paczki. Podmień zawartość
   **`outreach/ramsey/`**, dodając również nowe pliki.
2. Plik **`Ramsey.html`** pozostaje w głównym katalogu repozytorium.
   Załączona kopia **`outreach/shared/entry.js`** jest niezmienionym loaderem
   istniejącej strony; jest potrzebna do lokalnego uruchomienia całej paczki.
3. Opublikuj zmianę tak jak pozostałe aktualizacje GitHub Pages.
4. Otwórz `/Ramsey.html` i odśwież stronę przez **Ctrl+F5**.

Nie wystarczy wgrać samego pliku `Ramsey.html`: interfejs, obliczenia i dane
znajdują się w `outreach/ramsey/`. Ta paczka nie aktualizuje katalogu outreach
ani innych gier. Odwołania do zmienionych skryptów i stylów mają oznaczenie
wersji `20261207`, aby starsza pamięć przeglądarki nie mieszała wersji plików.

## Podgląd bez serwera

Osobny plik **`Ramsey_podglad.html`** zawiera całą aplikację, style, katalog
43 zadań i kod przeciwnika. Pobierz go i otwórz w przeglądarce. Nie wymaga
połączenia z internetem do gry ani uruchamiania Pythona.

Jest to kopia do obejrzenia aktualizacji. Wersja wdrażana na stronę nadal
wczytuje zadania z osobnego JSON. Po zmianie plików można wygenerować nowy podgląd:

```bash
python outreach/ramsey/build_preview.py Ramsey_podglad.html
```

## Uruchomienie wersji modułowej lokalnie

W głównym katalogu rozpakowanej paczki:

```bash
python -m http.server 8000
```

Następnie otwórz `http://localhost:8000/Ramsey.html`.
Wersja modułowa używa `fetch`, więc nie uruchamia się bezpośrednio przez `file://`.

## Własne gry i konfiguracje

Przycisk **„Nowa plansza / własny graf”** otwiera edytor. Osobno wybierasz graf
planszy, szukany wzór i zabawę: samodzielne unikanie, dwuosobowe unikanie albo
budowanie wzoru. Połączenie dodajesz, wybierając dwa wierzchołki; można także
wpisać listę, np. `AB, BC, CD, AD`. Edytor planszy i edytor wzoru są oddzielne.
Wzór musi być spójny, bez pętli, powtórzonych krawędzi i izolowanych wierzchołków.

Zestawy oraz bieżącą planszę można eksportować do JSON i ponownie wczytywać.
Kod `RAMSEY3:` zachowuje także własny wzór, krawędzie planszy i regułę gry.
Starsze kody RAMSEY1/RAMSEY2 nadal są przyjmowane. Snapshot nie przechowuje
całej historii eksperymentu ani postępu przejścia dowodu.

Dokumentacja formatu znajduje się w `Ramsey_CONFIG.txt`, a schemat w
`ramsey-config.schema.json`. Format nadal nazywa się `ramsey-lab/v1`.

## Notebook i generator

Otwórz `Ramsey_generator.ipynb` obok `ramsey_generator.py`. Notebook zawiera
przykłady własnego wzoru, niepełnej planszy, większej gry oraz wariantu budowania.
Uruchomienie wszystkich komórek tworzy zestaw demonstracyjny 45 zadań:
43 domyślne i dwa przykłady własne. Jupyter jest potrzebny tylko do notebooka,
nie do działania strony.

```bash
python outreach/ramsey/ramsey_generator.py generate --seed 20261207 --output ramsey-nowe.json
python outreach/ramsey/ramsey_generator.py validate ramsey-nowe.json
```

Istniejący plik generator zastąpi wyłącznie po świadomym użyciu `--force`
albo `overwrite=True`. Domyślny zestaw witryny to `ramsey-configurations.json`.

## Co dokładnie sprawdza program

Na planszach **3–6-wierzchołkowych** liczba dokończeń i minimalna naprawa są
wyliczane dokładnie, również dla niepełnych grafów planszy i własnych wzorów.
Naprawa jest wyłączona, gdy kolory początkowe są zablokowane albo sam graf
planszy wymusza wzór niezależnie od kolorów. Brakujące krawędzie planszy
nie są krawędziami czekającymi na pokolorowanie.

Na większych planszach program wykrywa wzory już obecne. **Brak wzoru teraz
nie jest obietnicą poprawnego dokończenia.** Gdy wyszukiwanie osiągnie limit,
wynik jest opisany jako nierozstrzygnięty. Ucięta lista trafień jest opisana
„co najmniej”, a nie jako dokładna liczba wszystkich kopii.

Kopie wzoru **nie muszą być indukowane**. Przykładowo C₄ nadal jest cyklem,
gdy między jego wierzchołkami występują przekątne dowolnego koloru.

Komputer gra w wariant unikania na pełnym K₆. Większe i niepełne plansze oraz
wariant budowania są grami lokalnymi dla dwóch osób. Cztery poziomy komputera
nie stanowią gwarancji idealnej gry.

## Sprawdzenie aktualizacji

Raport i polecenia testowe znajdują się w `validation/README_PL.md` w paczce.
Sprawdzono algorytmy, generator, wszystkie zadania oraz zachowanie DOM.
Nie wykonano pełnego testu rzeczywistego renderowania, układu na telefonie
i gestów przeciągania w natywnej przeglądarce; zdalna przeglądarka nie miała
dostępu do lokalnego serwera testowego.
