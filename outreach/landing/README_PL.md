# Strona outreach — styl oryginalnej witryny

Publiczny adres pozostaje `https://dioscuri-tda.org/outreach.html`.

## Pliki

| Plik | Rola |
|---|---|
| `../../outreach.html` | Krótki plik wejściowy zachowujący dotychczasowy adres. |
| `page.html` | Treść strony, siedem aktywności, materiały i odnośniki. |
| `landing.css` | Drobne dodatki do list, tabel i przełącznika języka. |
| `landing.js` | Przełącznik języka, obsługa menu i istniejące statystyki centrum. |
| `../shared/entry.js` | Wspólny mechanizm wczytywania, obecny już w repozytorium. |
| `../../style/style.css` | Oryginalny wygląd centrum, używany bez zmian. |

Zachowujemy stary nagłówek, menu, boczną kolumnę, szerokości, kolory, czcionki
i stopkę. Treść ma pozostać zwięzła: jedno zdanie opisu na aktywność oraz
odnośniki do zasobów. Bez dodatkowych ilustracji i rozbudowanych wprowadzeń.

Plik `index.html`, same gry i ich materiały nie są częścią tej aktualizacji.

## Edycja i dodawanie aktywności

Treść edytujemy w `page.html`. Każdy tekst występuje jako para elementów
`data-lang="en" lang="en"` i `data-lang="pl" lang="pl"`. Strona zaczyna w języku
angielskim, zgodnie z pozostałymi stronami centrum. Przełącznik zapamiętuje
wybór w danej przeglądarce. Można też wskazać język w adresie:
`outreach.html?lang=pl` albo `outreach.html?lang=en`.

Nową aktywność dodaj jako kolejny element `li` w `ul.outreach-games`.
Nadaj jej niepowtarzalny identyfikator, dodaj nazwę, obie wersje krótkiego opisu
i rzeczywisty adres publiczny gry. Uzupełnij tabelę w sekcji `#extend`.
Wiersz w `#print` dodawaj tylko wtedy, gdy istnieją gotowe materiały do druku.

Linki w `page.html` zapisuj względem katalogu `outreach/landing/`:

- gra: `../../MST.html`;
- materiał: `../mst/pdf/MST_12_kart_PL_A4_duplex.pdf`;
- sekcja tej strony: `#print`;
- sekcja gry: `../../MST.html#tabletop`.

Wspólny mechanizm wczytywania przelicza ścieżki na właściwe adresy. Nie dodawaj
znacznika `<base>` i nie zmieniaj nazw istniejących plików wejściowych.

## Ważne rozróżnienia w opisie zasobów

- Gra w grafy i przeglądarka kart mają interfejs w PL/EN; talie PDF również są
  w PL/EN. Druk z przeglądarki kart używa języka wybranego w jej nagłówku.
  Instrukcja gry przy stole jest dwujęzyczna, a osobny angielski PDF opisuje
  ogólne zasady. Ćwiczenie z pięcioma wierzchołkami i odpowiedzią pozostaje po polsku.
- Drzewa mają aktualne natywne źródła ODP; MST i TSP mają aktualne źródła ODG.
- Galton, harmonograf i Ramsey nie mają obecnie dołączonych talii kart PDF.
- Każdy notebook korzysta z innych plików swojego modułu. Do rozbudowy najlepiej
  pobrać repozytorium i zachować strukturę katalogów.
- TSP zawiera długości geometryczne tras. Końcowe długości sznurków ustalamy
  na fizycznej desce, z uwzględnieniem kołków i mocowania.

## Wdrożenie przez GitHub

1. Najpierw zastąp cztery pliki w `outreach/landing/`: `page.html`, `landing.css`,
   `landing.js` i `README_PL.md`. Jeśli katalogu jeszcze nie ma, dodaj go.
2. Następnie zastąp `outreach.html` w głównym katalogu repozytorium.
3. Po publikacji otwórz `outreach.html`, zmień język i sprawdź odnośniki.

Nie zastępuj ani nie usuwaj całego `outreach/`. Ta paczka zawiera tylko nową
stronę zbiorczą, a istniejące katalogi gier są jej potrzebne.

## Podgląd lokalny

Uruchom serwer w głównym katalogu repozytorium:

```bash
python -m http.server 8000
```

Otwórz `http://localhost:8000/outreach.html`. Krótki plik wejściowy wymaga HTTP;
nie uruchamia się przez dwukrotne kliknięcie. Osobny plik dostarczony jako
`Podglad_outreach_klasyczny.html` jest samodzielnym podglądem do otwarcia bez serwera.
Ma osadzony oryginalny arkusz stylów i jego grafiki tła.
Odnośniki z podglądu prowadzą do publicznej witryny. Nie wgrywaj pliku podglądu
zamiast właściwego `outreach.html`.

Strona używa wyłącznie lokalnych stylów i skryptów. Dotychczasowy projekt
Statcounter jest uruchamiany asynchronicznie tylko na domenie centrum.
Bez JavaScript można czytać angielski katalog pod bezpośrednim adresem
`outreach/landing/page.html`.
