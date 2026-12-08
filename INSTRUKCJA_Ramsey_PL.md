# Aktualizacja Ramseya — 7 grudnia 2026

## Najpierw obejrzyj

Pobierz `Ramsey_podglad.html` i otwórz go w przeglądarce. To samodzielna
kopia całej gry z 43 zadaniami; nie wymaga serwera ani internetu do gry.

Do obejrzenia nowych funkcji:

- **Cofanie/przywracanie:** pokoloruj krawędź, naciśnij Ctrl+Z, potem Ctrl+Y
  albo Ctrl+Shift+Z. Działa również w grze dwuosobowej.
- **Własny graf:** kliknij „Nowa plansza / własny graf”. Osobno określ
  krawędzie planszy i wzór; połączenia dodasz klikając ich końce lub wpisując nazwy.
- **Nowe zabawy:** rozwiń wybór zadań i wybierz wyszukiwanie skrzyżowanego C₄
  albo grę w budowanie P₄/C₄. Reguła wygranej jest podana nad planszą.
- **Dowód:** wybierz „Zbuduj dowód”, przejdź oba przypadki i obejrzyj przykład K₅.
  Mała mapa jest przy przyciskach, pełny schemat i dowód pisemny pod planszą.
- **Duże plansze:** wybierz zadanie z K₁₇ lub K₁₈. To pozwala obejrzeć większy
  graf bez ręcznego wprowadzania wszystkich kolorów.

## Co podmienić na stronie

Paczka ZIP zachowuje strukturę istniejącego repozytorium. Podmień pliki
w **`outreach/ramsey/`** i dodaj nowe pliki z tego folderu. Plik
**`Ramsey.html`** pozostaje w katalogu głównym. Załączony
**`outreach/shared/entry.js`** jest niezmienionym loaderem — pozostaw jego kopię
w tym samym miejscu. Nie usuwaj pozostałych katalogów `outreach`.

Nie wgrywaj jedynie `Ramsey.html`: jest to mały plik wejściowy, a cała gra
znajduje się w folderze `outreach/ramsey`. Po wdrożeniu otwórz dotychczasowy
adres gry i wykonaj **Ctrl+F5**.

Ta aktualizacja nie zmienia `outreach.html` ani innych gier. Folder
`validation` zawiera testy dla autora; nie jest potrzebny do działania strony.
Samodzielny podgląd jest plikiem do obejrzenia wersji; stronę aktualizuj plikami
modułowymi z ZIP, aby zachować osobny katalog zadań JSON.

## Zakres zmian

Plansze: 3–18 wierzchołków. Gotowe wzory: C₃, C₄, K₄, P₃, P₄, K₁,₃ i C₅.
Własny wzór: spójny prosty graf na 2–6 wierzchołkach. Dostępne są polski
i angielski interfejs oraz notebook do generowania kolejnych konfiguracji.

Dokładna analiza wszystkich dokończeń działa dla 3–6 wierzchołków; na większych
planszach program sprawdza obecność wzoru w aktualnym kolorowaniu. Komputer
gra na pełnym K₆ w wariancie unikania; pozostałe pojedynki są dla dwóch osób.

Testy algorytmiczne i testy interakcji DOM przeszły. Pełny test wyglądu
i gestów w rzeczywistej przeglądarce pozostaje do sprawdzenia na podglądzie.
