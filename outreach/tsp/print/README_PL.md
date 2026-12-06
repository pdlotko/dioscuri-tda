# TSP — ponumerowane dane do kart stacjonarnych

Ten katalog zawiera dane **16 kart `TSP-01`–`TSP-16`**, odpowiadających
zadaniom `map1`–`map16` w `../TSP.config.json`. Numery wynikają z identyfikatorów
zadań, więc zmiana kolejności tablicy w katalogu nie zmieni numeracji kart.
Pierwsze cztery zachowują miasta, start i metę oryginalnego `tsp-game.odg`.
Poprawiono jedynie zapis „Łódz” na „Łódź”; Warszawa z karty 1 jest uwzględniona
jako jej start i meta, chociaż oryginalna lista miast jej nie powtarzała.

**Wzornikiem geometrii jest teraz fizyczna mapa PDF 320 × 320 mm:**
[`TSP_mapa_Polski_320mm.pdf`](../board/TSP_mapa_Polski_320mm.pdf).
Odwroty kart są przeliczone dla środków jej punktów. Zadania nadal pochodzą
z katalogu gry, lecz współrzędne gry internetowej pozostają odrębnym modelem.

## Pliki

| Plik | Przeznaczenie |
| --- | --- |
| `TSP_print.json` | Geometria wzornika w mm, numery, treści PL/EN, pola sznurków oraz geometryczne minima i trasy do renderowania kart. |
| `TSP_dlugosci_sznurkow.csv` | Arkusz do uzupełnienia zmierzonych długości sznurków w centymetrach. |
| `../board/TSP_mapa_geometria.json` | Środki 17 punktów wzornika, jednostki mm, źródłowy PDF i ozdobny obrys do małych diagramów. |
| `../board/TSP_dlugosci_referencyjne.csv` | Osobny eksport geometrycznych minimów 16 zadań, w cm z jednym miejscem po przecinku. |
| `export_print_data.py` | Łączy zadania z katalogu, geometrię wzornika i CSV pomiarów; korzysta z dokładnego solvera w `../tsp_generator.py`. |

W dostarczonym zestawie **wszystkie długości fizyczne są nieustalone**:
`cordLengthCm` ma wartość `null`, a odpowiadające mu komórki CSV są puste.
Nie skopiowano długości z dawnego ODG. Renderer powinien zostawić przy takiej
wartości miejsce do wpisania długości, np. „Długość sznurka: ______ cm”.
Obliczone długości z osobnego CSV referencyjnego **nie wypełniają** tych pól.

## Jak uzupełnić długości

1. Zmierz i ustal sznurek na docelowej makiecie dla każdej karty. Uwzględnij
   sposób zaczepiania sznurka i zapas, jaki chcesz dać graczom.
2. Otwórz CSV w LibreOffice Calc lub OpenOffice Calc. Wybierz kodowanie UTF-8
   oraz **średnik** jako separator. Plik zawiera znaczniki UTF-8 BOM dla
   poprawnego odczytu polskich nazw.
3. Wypełnij tylko kolumnę `cordLengthCm`. Podaj samą dodatnią liczbę, np.
   `97,5` albo `97.5`. Pozostaw puste pole dla długości jeszcze nieustalonej.
   Nie wpisuj jednostki, formuły, zera ani wartości ujemnej.
4. Zapisz plik jako CSV z tym samym separatorem i kodowaniem. Zachowaj wszystkie
   wiersze oraz identyfikatory `code` i `challengeId`.
5. Z katalogu głównego repozytorium lub paczki uruchom:

   ```bash
   python outreach/tsp/print/export_print_data.py
   ```

Eksporter wymaga Pythona 3.10+ i tylko biblioteki standardowej. Sprawdza
kompletność CSV, identyfikatory, geometrię i długości przed zapisaniem JSON
oraz osobnego CSV referencyjnego. Nie zmienia CSV pomiarów, geometrii źródłowej
ani katalogu gry. Przy błędzie walidacji pozostawia dotychczasowe wyniki.
Po aktualizacji danych trzeba ponownie wygenerować pliki do druku.

Można wskazać inny plik z pomiarami lub inny wynik:

```bash
python outreach/tsp/print/export_print_data.py --lengths moje_dlugosci.csv --output moje_TSP_print.json --reference-csv moje_minima_geometryczne.csv
```

## Co oznaczają trasy na odwrotach

`referenceRouteModel` ma wartość **`print-template-320mm-centres`**.
`referenceRoute` odwiedza wymagane miasta w kolejności obliczonej dokładnym
algorytmem Held–Karpa dla środków punktów wzornika; dla pętli start powtarza się
na końcu. `referenceRouteLengthUnits` oznacza teraz **milimetry**, co potwierdza
`referenceRouteLengthUnit="mm"`. `referenceRouteLengthCm` zawiera tę samą sumę
długości prostych odcinków w centymetrach.

Są to **geometryczne minima**, a nie gotowe długości sznurków do cięcia.
Nie uwzględniają obwodu kołków, mocowań, węzłów ani zamierzonego zapasu.
Praktyczna tolerancja odczytu środków punktów wynosi około ±0,3 mm; wiele cyfr
w JSON zachowuje rachunek i nie oznacza takiej dokładności fizycznej.
Właściwy limit sznurka wpisuje się wyłącznie do `TSP_dlugosci_sznurkow.csv`
po pomiarze na makiecie.

Mapa musi zachować rzeczywiste wymiary wzornika PDF. Plik ODG dostarczony
wcześniej miał tę samą stronę 320 mm, ale większą grafikę mapy wewnątrz strony;
nie wolno mieszać tych dwóch skal. Do montażu służy wskazany PDF, a obrys
w JSON jest jedynie schematem do małych diagramów na kartach.

Geometria zawiera też Bydgoszcz i Kielce. Dotychczasowe 16 zadań używa tylko
swoich 15 miast; dodatkowe punkty nie zostały automatycznie dopisane do tras.
Zmiana dotyczy wyłącznie kart stacjonarnych. `TSP.config.json`, trasy
i działanie gry internetowej pozostają niezależne od eksportu do druku.

CSV referencyjny ma kolumny `code;challengeId;city_count;geometric_cm`, separator
średnikowy, kodowanie UTF-8 z BOM oraz przecinek dziesiętny. Jest odtwarzany
przy eksporcie; nie służy do wpisywania pomiarów sznurków.

Tytuły i pole `difficulty` zachowują opisy gry cyfrowej, także wzmianki o małym
zapasie lub jego braku. Fizyczna trudność zostanie określona dopiero po
ustaleniu sznurków. Na kartach drukowanych można użyć przede wszystkim kodu,
startu, mety i listy miast zamiast tych tytułów.

## Rozbudowa i weryfikacja

Nowe zadania można dopisywać jako `map17`, `map18` itd.; otrzymają odpowiednio
`TSP-17`, `TSP-18`. Nie zmieniaj znaczenia istniejących identyfikatorów.
Eksporter chroni numery pierwszych 16 kart oraz zgodność miast i końców
pierwszych czterech z oryginalnym ODG. Nowy pusty arkusz, np. po rozszerzeniu
katalogu, utworzysz poleceniem:

```bash
python outreach/tsp/print/export_print_data.py --write-template TSP_dlugosci_rozszerzone.csv
```

To polecenie odmówi nadpisania istniejącego pliku. Przenieś dotychczasowe
pomiary według kodów kart, uzupełnij nowe i wskaż arkusz przez `--lengths`.
Jeżeli zmieniasz fizyczną makietę lub zadanie, ponownie sprawdź wcześniejsze
pomiary zamiast zakładać, że nadal pasują. Jeśli nowe zadanie używa nowych
miast, ich położenia muszą być także określone w geometrii wzornika.
Inny plik geometrii 320 mm można wskazać przez `--geometry`; jego ścieżka
i SHA-256 zostaną zapisane w polu `source` wynikowego JSON.

Dla obecnych 16 zadań na wzorniku PDF sprawdzono końce każdej trasy,
kompletność wizyt i niezależnie zsumowaną długość. Wyniki porównano z drugim,
niezależnym solverem dynamicznym. Dla wszystkich ośmiu zadań mających najwyżej 10 miast
dodatkowo wyliczono wszystkie dopuszczalne kolejności — łącznie 162 768 tras.
Wyniki były zgodne w granicach dokładności zmiennoprzecinkowej. Przy każdym
eksporcie ponownie sprawdzane są końce, wizyty oraz długości wygenerowanych
tras; niezależne pełne wyliczenie dotyczy powyższej dostarczonej wersji danych.
