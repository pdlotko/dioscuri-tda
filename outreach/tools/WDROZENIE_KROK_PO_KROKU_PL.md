# Wdrożenie kompletnego outreach — krok po kroku

Repozytorium: https://github.com/pdlotko/dioscuri-tda  
Strona: https://dioscuri-tda.org  
Instrukcja i stan paczki: 6 grudnia 2026.

## 1. Której paczki użyć i co można zastąpić

Do tego wdrożenia użyj **Dioscuri_outreach_pelna_podmiana.zip**. Zawiera 242 pliki: 10 wejściowych plików HTML w katalogu głównym oraz kompletny folder outreach.

Ta wersja łączy przygotowane gry i materiały z plikami, które już istniały w outreach w aktualnym repozytorium. Zachowuje także README.md, Wdrozenie_MST_PL.txt oraz outreach.css. Ostatniego z nich potrzebuje obecna strona outreach.html.

**Z tą paczką można podmienić cały folder outreach w roboczej kopii repozytorium.** Dotyczy to zawartości sprawdzonej 6 grudnia 2026. Pliki dodane samodzielnie po przygotowaniu paczki trzeba również zachować.

Rozróżnij:

- **outreach/** — folder z kodem, danymi i materiałami; nowa paczka zawiera jego komplet.
- **outreach.html** — osobny plik strony przeglądowej w katalogu głównym; pozostaje na miejscu.
- **index.html** — strona główna; pozostaje na miejscu.
- **CNAME** — dotychczasowy plik domeny; pozostaje na miejscu.

Paczka nie zawiera tych trzech rootowych plików. Nie zastępuj całego repozytorium zawartością ZIP-a. Pozostałe strony, zdjęcia, dokumenty i stary folder GoT nadal należą do witryny.

Podmianę opublikuj jako jedną całość. W wariancie przeglądarkowym wszystkie partie trafiają najpierw na jedną roboczą gałąź; dopiero na końcu łączysz ją z gałęzią publikującą stronę.

## 2. Przygotuj pliki i kopię obecnej strony

1. Pobierz nową paczkę z rozmowy i rozpakuj ją na komputerze.
2. Otwórz rozpakowany katalog. Na tym samym poziomie powinny znajdować się folder outreach oraz pliki TSP.html, MST.html i pozostałe pliki wejściowe.
3. Wejdź do repozytorium na GitHub. Sprawdzona gałąź domyślna to **master**.
4. Na master wybierz **Code → Download ZIP**. Zachowaj pobrane archiwum jako kopię stanu sprzed zmian, np. dioscuri-tda-przed-outreach.zip.
5. Otwórz **Settings → Pages** i zanotuj obecną metodę publikacji. Poniższe przykłady zakładają publikację plików z katalogu głównego master. Jeśli ustawienia wskazują inną gałąź, jako źródło roboczej gałęzi i cel późniejszego scalenia wybierz tę gałąź. Zachowaj aktualną konfigurację domeny i publikacji. [1]

Domyślna gałąź i gałąź publikacji to odrębne ustawienia. Potwierdziłem przez Git, że domyślną gałęzią repozytorium jest master; ustawienia administracyjne Pages trzeba odczytać na swoim koncie.

Jeśli Pages publikuje folder docs, zawartość paczki powinna trafić do tego folderu publikacji, a nie mechanicznie do głównego katalogu repozytorium. Przy publikacji przez istniejący workflow GitHub Actions zachowaj jego dotychczasowy układ źródeł i gałąź wyzwalającą publikację.

## 3. Wariant A — wgranie przez przeglądarkę

Ten wariant nie wymaga instalacji Gita ani Pythona. GitHub pozwala przesłać jednocześnie do 100 plików przez przeglądarkę. Dlatego paczkę dzielimy na pięć poniższych partii. Największy pojedynczy plik w paczce ma około 4,2 MB, czyli mieści się w limicie 25 MiB dla przesyłania przez przeglądarkę. [2]

### 3.1. Utwórz gałąź roboczą

1. W repozytorium wybierz gałąź master.
2. Rozwiń listę gałęzi i wpisz **outreach-porzadki**.
3. Wybierz utworzenie tej gałęzi z master. Możesz również wejść w **View all branches → New branch**, podać nazwę i wskazać master jako Source. [3]
4. Sprawdź, że nad listą plików widnieje outreach-porzadki.

Wszystkie kolejne przesyłania zapisuj na **tej samej gałęzi outreach-porzadki**. Na tym etapie istniejąca witryna nadal korzysta z gałęzi publikacji.

### 3.2. Wgraj cztery partie do folderu outreach

Na GitHub otwórz istniejący folder **outreach** na gałęzi outreach-porzadki. Na komputerze otwórz folder outreach z rozpakowanej paczki.

Wgrywaj jego elementy zgodnie z tabelą:

| Partia | Elementy z lokalnego folderu outreach | Liczba plików |
|---|---|---:|
| 1 | foldery shared, tools, tsp oraz pliki README.md, Wdrozenie_MST_PL.txt, outreach.css | 58 |
| 2 | folder mst | 60 |
| 3 | foldery trees oraz graphs | 70 |
| 4 | foldery galton, lissajous oraz ramsey | 44 |

Dla każdej partii:

1. Upewnij się, że na GitHub jesteś **wewnątrz folderu outreach**, a gałąź to outreach-porzadki.
2. Wybierz **Add file → Upload files**.
3. Przeciągnij wskazane foldery i pliki z komputera do formularza. Przeciągnięcie folderu zachowuje jego podkatalogi. [2]
4. Poczekaj na zakończenie przesyłania.
5. Zapisz partię, np. z opisem „Outreach — część 1”.
6. Jeżeli formularz pyta o gałąź, wybierz zapis bezpośrednio do **outreach-porzadki**, nie tworzenie kolejnej gałęzi.
7. Wróć do folderu outreach i powtórz dla następnej partii.

**Do otwartego na GitHub folderu outreach przeciągasz jego zawartość, np. tsp, a nie cały nadrzędny folder outreach.** Wtedy plik strony trafi do outreach/tsp/page.html. Nie powinno powstać outreach/outreach/tsp/page.html.

Nie musisz najpierw usuwać istniejącego folderu: wgranie plików o tych samych ścieżkach aktualizuje je, a brakujące dodaje. Jeśli chcesz fizycznie usunąć folder i wstawić nowy, najczytelniej zrobić to w lokalnej kopii repozytorium według wariantu B. Nowa paczka zawiera jego pełny sprawdzony komplet.

### 3.3. Wgraj dziesięć plików HTML do katalogu głównego

Na GitHub wróć do katalogu głównego repozytorium, nadal na outreach-porzadki. Wybierz **Add file → Upload files** i prześlij te pliki z najwyższego poziomu rozpakowanego ZIP-a:

~~~text
Galton.html
Game_of_Graphs.html
Game_of_Trees.html
GoT.html
Karty_grafy.html
Lissajoux.html
MST.html
MST_generator.html
Ramsey.html
TSP.html
~~~

Zapisz je jako piątą partię, np. „Outreach — strony wejściowe”.

Zachowaj dokładną pisownię **Lissajoux.html**. W tym kroku przesyłasz tylko powyższe HTML-e. Duże archiwum wdrożeniowe służy do rozpakowania; samo dodanie ZIP-a do repozytorium nie instaluje stron.

### 3.4. Sprawdź układ przed publikacją

W gałęzi outreach-porzadki powinny istnieć m.in.:

~~~text
TSP.html
MST.html
outreach/shared/entry.js
outreach/tsp/page.html
outreach/tsp/TSP.config.json
outreach/tsp/tabletop.json
outreach/tsp/board/TSP_mapa_Polski_4xA4_1do1.pdf
outreach/tsp/board/TSP_przygotowanie_PL_EN.pdf
outreach/mst/page.html
outreach/graphs/graphs.json
outreach/outreach.css
~~~

Rootowe index.html, outreach.html i CNAME powinny zachować dotychczasową treść. Pozostaw także stare materiały GoT, żeby zachować wcześniejsze odnośniki.

Nie oczekuj dokładnie 242 zmienionych plików w porównaniu GitHuba: 242 to liczba plików w paczce, a część może być identyczna z już istniejącymi.

## 4. Opublikuj wszystkie partie jednym scaleniem

1. Otwórz **Pull requests → New pull request** albo przycisk **Compare & pull request** przy gałęzi roboczej.
2. Ustaw **base: master**, **compare: outreach-porzadki**. Jeśli Pages publikuje inną gałąź, użyj jej jako base.
3. Nadaj tytuł, np. **Uporządkowanie outreach: gry, notebooki i materiały do druku**.
4. Utwórz pull request i przejrzyj **Files changed**.
5. Sprawdź, że zmiany dotyczą folderu outreach i dziesięciu wskazanych HTML-i, a nie pozostałych stron Centrum.
6. Wybierz **Merge pull request → Confirm merge** lub udostępniony w repozytorium wariant scalenia. Wykonaj wymagane przez repozytorium sprawdzenia, jeśli są włączone. [4]

Dopiero to scalenie przenosi cały zestaw na gałąź publikacji. Nie potrzeba osobnego serwera obliczeniowego — gry są statycznymi plikami HTML/CSS/JavaScript z danymi JSON.

## 5. Sprawdź publikację i działanie stron

Otwórz zakładkę **Actions** i sprawdź wynik publikacji Pages. Po udanym przebiegu otwórz stronę. GitHub podaje, że publikacja zmian może potrwać do 10 minut. [1][5]

| Moduł | Adresy do sprawdzenia |
|---|---|
| TSP | https://dioscuri-tda.org/TSP.html |
| MST i generator | https://dioscuri-tda.org/MST.html oraz https://dioscuri-tda.org/MST_generator.html |
| Drzewa | https://dioscuri-tda.org/Game_of_Trees.html oraz https://dioscuri-tda.org/GoT.html |
| Grafy i karty | https://dioscuri-tda.org/Game_of_Graphs.html oraz https://dioscuri-tda.org/Karty_grafy.html |
| Galton | https://dioscuri-tda.org/Galton.html |
| Harmonograf | https://dioscuri-tda.org/Lissajoux.html |
| Ramsey | https://dioscuri-tda.org/Ramsey.html |

Na TSP sprawdź:

1. Czy uruchamia się gra i można wybrać zadanie.
2. Czy sekcja materiałów pokazuje karty PL/EN, pliki ODG, mapę i instrukcję.
3. Czy pobiera się mapa na czterech A4 i instrukcja budowy deski z kołkami.
4. Czy działają odnośniki do JSON-a i notebooka.

Na MST sprawdź wybieranie krawędzi oraz pobranie obu wersji językowych kart. Na pozostałych stronach sprawdź uruchomienie i podstawową interakcję.

Adresy samych gier pozostają krótkie, np. /TSP.html. Pliki do pobrania znajdują się w outreach, więc adres pobieranego PDF-a naturalnie wskazuje ten folder.

Strona główna i przeglądowa outreach zachowają dotychczasowy wygląd. Nowe pozycje w ich menu dodamy na końcu porządkowania; nowe gry już wcześniej można otwierać przez bezpośrednie adresy z tabeli.

## 6. Wariant B — wgranie przez Git w terminalu

To alternatywa dla pięciu przesyłań przez przeglądarkę. Wybierz jeden wariant.

Wymagania: Git i Python 3.10+ na komputerze. Na Windows możesz użyć Git Bash oraz polecenia py zamiast python3. Gotowe materiały i lokalny serwer nie wymagają instalowania bibliotek Pythona.

Utwórz pusty roboczy katalog, włóż do niego pobrane archiwum Dioscuri_outreach_pelna_podmiana.zip i otwórz w nim terminal. Wykonuj kolejne bloki osobno; przy błędzie najpierw popraw jego przyczynę.

### 6.1. Pobierz aktualne repozytorium i utwórz roboczą gałąź

~~~bash
git clone --branch master https://github.com/pdlotko/dioscuri-tda.git dioscuri-tda-wdrozenie
cd dioscuri-tda-wdrozenie
git switch -c outreach-porzadki
~~~

Nowa kopia pozwala oddzielić to wdrożenie od ewentualnych innych lokalnych prac. Jeśli korzystasz z istniejącej kopii, najpierw sprawdź git status i zachowaj własne niezakończone zmiany.

### 6.2. Zrób kopię plików i nałóż paczkę

~~~bash
git archive --format=zip --output=../dioscuri-tda-przed-outreach.zip HEAD
python3 -m zipfile -e ../Dioscuri_outreach_pelna_podmiana.zip .
~~~

Końcowa kropka oznacza bieżący katalog repozytorium. Rozpakowanie aktualizuje ścieżki z paczki i zachowuje inne pliki witryny.

Jeśli koniecznie chcesz usunąć stary folder outreach i wstawić nowy: po wykonaniu kopii bezpieczeństwa, **przed drugim poleceniem**, usuń w menedżerze plików wyłącznie folder outreach z lokalnego dioscuri-tda-wdrozenie. Następnie wykonaj rozpakowanie. Nie usuwaj rootowego outreach.html, index.html ani reszty repozytorium.

### 6.3. Sprawdź zmianę i uruchom stronę lokalnie

~~~bash
git status --short
git diff --stat
git diff -- index.html outreach.html CNAME outreach/outreach.css
python3 outreach/tools/start_local.py TSP.html
~~~

Porównanie czterech wskazanych plików powinno być puste. Serwer otworzy http://127.0.0.1:8000/TSP.html. Możesz wpisać w tej samej przeglądarce adresy innych gier pod tym samym hostem.

Jeżeli port jest zajęty:

~~~bash
python3 outreach/tools/start_local.py TSP.html --port 0
~~~

Program wypisze wybrany adres. Zatrzymanie serwera: **Ctrl+C**.

Nie testuj gry przez dwuklik pliku HTML: strony pobierają osobne szablony i JSON-y, dlatego potrzebują lokalnego HTTP. Można też użyć python3 -m http.server 8000.

### 6.4. Zapisz i wyślij zmianę

~~~bash
git add TSP.html Game_of_Trees.html GoT.html Game_of_Graphs.html Karty_grafy.html Galton.html Lissajoux.html Ramsey.html MST.html MST_generator.html outreach
git diff --cached --stat
git diff --cached -- index.html outreach.html CNAME outreach/outreach.css
git commit -m "Organize outreach games, notebooks and printable materials"
git push -u origin outreach-porzadki
~~~

Przed commit przejrzyj listę plików. Drugie porównanie czterech zachowywanych plików również powinno być puste. Potem otwórz pull request i opublikuj zgodnie z rozdziałami 4–5.

Jeżeli Git nie zna autora commita, ustaw w tej kopii repozytorium własne user.name oraz user.email. Do uwierzytelniania przez HTTPS użyj skonfigurowanego menedżera poświadczeń lub tokenu GitHub; zwykłe hasło do konta nie służy już do autoryzacji operacji Git. Token wpisuje się lokalnie w odpowiednim monicie. [6]

## 7. Dalsze wprowadzanie zmian

Każdy moduł ma własny README_PL.md, notebook, generator i dane. Pełny kod strony edytuj wewnątrz outreach, np. outreach/tsp/page.html i sąsiednich JS/CSS. Krótkie rootowe HTML-e utrzymują dotychczasowe adresy i wczytują właściwy moduł.

| Co zmieniasz | Gdzie |
|---|---|
| Domyślne zadania TSP | outreach/tsp/TSP.config.json |
| Zadania MST | outreach/mst/MST.config.json |
| Zadania w grafy | outreach/graphs/graphs.json |
| Zadania w drzewa | outreach/trees/Game_of_Trees.config.json |
| Lista pobieranych materiałów i instrukcje gry | tabletop.json w katalogu odpowiedniej gry |
| Mapa i przygotowanie demonstratora TSP | outreach/tsp/board/ |
| Zmierzone długości sznurków | outreach/tsp/print/TSP_dlugosci_sznurkow.csv |
| PDF-y i źródła kart | pdf/ oraz editable/ w katalogu gry |

Notebooki służą generowaniu i sprawdzaniu nowych danych. Nie trzeba ich uruchamiać podczas obecnego wdrożenia.

### Uzupełnianie sznurków TSP

W CSV zmień tylko kolumnę cordLengthCm: wpisz dodatnią liczbę w cm bez jednostki. Plik zachowaj jako UTF-8 z separatorem średnikowym. Potem, w środowisku Pythona z zainstalowaną biblioteką reportlab, uruchom z katalogu repozytorium:

~~~bash
python3 outreach/tsp/print/export_print_data.py
python3 outreach/tools/render_tabletop_cards.py --game tsp
~~~

Zostaną odtworzone PDF-y i ODG po polsku i angielsku. Sprawdź wynik i opublikuj zmienione pliki tak samo jak wcześniejsze wdrożenie. Ręczne poprawki ODG trzymaj w osobnej kopii, ponieważ renderer odtwarza pliki wynikowe.

Po zmianie listy materiałów lub instrukcji w tabletop.json uruchom:

~~~bash
python3 outreach/tools/build_tabletop_guides.py
~~~

Dotychczasowe narzędzie build_packages.py tworzy paczki modułów. **Nie traktuj jego standardowego wyniku automatycznie jako kompletnej kopii całego, później rozbudowanego folderu outreach.** Nowa paczka do pełnej podmiany jest scaleniem modułów z dodatkową, sprawdzoną zawartością repozytorium; przy kolejnych pełnych podmianach zachowuj również nowe własne pliki.

## 8. Najczęstsze problemy

| Objaw | Co sprawdzić |
|---|---|
| Widoczny tylko napis „Wczytywanie…” | Czy wgrano outreach/shared/entry.js oraz pełny moduł gry; czy nie powstało outreach/outreach; lokalnie użyj serwera HTTP. |
| 404 dla PDF-a lub JSON-a | Sprawdź, czy przesłano cały folder z danej partii i zachowano wielkość liter w nazwach. |
| Widać stary interfejs | Sprawdź ukończenie publikacji w Actions, następnie odśwież z pominięciem pamięci podręcznej: Ctrl+Shift+R, na macOS Cmd+Shift+R. |
| Zniknął styl dawnej strony outreach | Sprawdź obecność outreach/outreach.css; pełna paczka zawiera ten plik. |
| Nowa gra działa z adresu, ale nie ma jej w menu | To oczekiwane na tym etapie; index.html i outreach.html aktualizujemy osobno na końcu. |
| GitHub odrzuca zbyt wiele plików | Prześlij partie z tabeli, każdą jako oddzielny upload na tę samą roboczą gałąź. |
| Nie udaje się publikacja Pages | Otwórz szczegóły nieudanego przebiegu w Actions; odczytaj błąd przed zmienianiem ustawień. |

## 9. Cofnięcie wdrożenia

Jeśli po scaleniu potrzebny jest powrót do poprzedniej wersji, otwórz scalony pull request, wybierz **Revert**, a następnie scal utworzony pull request cofający tę zmianę. GitHub zapisze cofnięcie w historii i ponowi publikację. W razie konfliktu konieczne może być cofnięcie odpowiednich commitów indywidualnie. [7]

## 10. Co zostaje na ostatni etap

Po sprawdzeniu wszystkich gier uporządkujemy stronę outreach.html i odnośniki na index.html: zestaw gier, krótkie opisy oraz wejścia do materiałów stacjonarnych. Usuwanie dawnych zasobów rozpatrzymy dopiero po sprawdzeniu, czy nie prowadzą do nich stare odnośniki.

## Źródła i zakres sprawdzenia

Układ paczki, liczby plików, ścieżki, zasoby oraz zachowanie lokalnego rozpakowania sprawdzono na przygotowanych archiwach. Aktualny odczyt master: 4dccda3134253516fa9745749e59656efce78dc9. Paczka do pełnej podmiany zachowuje wszystkie ścieżki outreach z tego stanu, aktualizując pliki objęte nowymi modułami.

Oficjalna dokumentacja GitHub, sprawdzona 6 grudnia 2026:

1. [Źródło publikacji GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
2. [Przesyłanie plików, limit 100 plików i 25 MiB](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository).
3. [Tworzenie gałęzi w repozytorium](https://docs.github.com/en/pull-requests/how-tos/commit-changes/managing-branches-within-your-repository).
4. [Tworzenie pull requesta](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-a-pull-request) i [scalanie](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/merging-a-pull-request).
5. [Publikacja GitHub Pages i czas oczekiwania](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site).
6. [Uwierzytelnianie repozytoriów zdalnych](https://docs.github.com/en/get-started/git-basics/about-remote-repositories).
7. [Cofnięcie pull requesta](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/reverting-a-pull-request).

