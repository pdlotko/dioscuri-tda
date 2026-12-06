# TSP — komplet gry i narzędzi do rozbudowy

Publiczny adres pozostaje **`/TSP.html`**. Zawartość gry, dane i narzędzia znajdują się w `outreach/tsp/`. Ta paczka nie aktualizuje `index.html` ani `outreach.html`.

## Co zachowano

Podstawowy katalog zawiera wszystkie dotychczasowe **15 miast i 16 plansz**, cztery poziomy trudności, trasy otwarte oraz zamknięte. Nadal działają przeciąganie i odwijanie sznurka, wybór miast przyciskami, losowanie planszy, regulacja zapasu, sprawdzanie możliwości ukończenia trasy, pokazanie optimum, rekordy zapisane w przeglądarce oraz wersje PL/EN.

Nowa sekcja **Dane i rozbudowa** udostępnia notebook, plik JSON i niniejszą instrukcję. Można w niej wczytać własny katalog, pobrać aktywny katalog albo wrócić do podstawowego. Wczytanie pliku zmienia tylko bieżącą kartę przeglądarki. Nie publikuje go na serwerze. Błąd walidacji nie zastępuje aktywnej planszy. Rekordy są przypisane także do współrzędnych i końców trasy, więc zmiana geometrii nie przenosi rekordu ze starej planszy.

## Pliki i miejsca zmian

| Plik | Przeznaczenie |
| --- | --- |
| `TSP.config.json` | Katalog domyślny: pula miast, obrys mapy, wszystkie plansze. |
| `TSP.schema.json` | Struktura danych dla edytorów i walidatorów JSON Schema. |
| `TSP_generatory.ipynb` | Notebook z generowaniem tras, własnych punktów, rozszerzeniem katalogu i eksportem SVG. |
| `tsp_generator.py` | Wspólny moduł Pythona: generator, walidacja, dokładny solver i SVG. |
| `tsp-catalogue.js` | Walidacja danych przy wczytaniu do gry. |
| `tsp-core.js` | Dokładny solver, odległości i model sznurka. |
| `tsp-app.js` | Interakcje gry i wczytywanie katalogów. |
| `tsp.css` | Wygląd interfejsu. |
| `examples/TSP_okrag.json` | Dwie gry na ośmiu punktach okręgu: pętla oraz trasa otwarta. |
| `examples/okrag_plansza.svg`, `examples/okrag_rozwiazanie.svg` | Przykładowa plansza i jej dokładne rozwiązanie do obejrzenia lub wydruku. |
| `print/TSP_print.json`, `print/export_print_data.py` | Ponumerowane dane do kart i odtwarzający je eksporter. |
| `print/TSP_dlugosci_sznurkow.csv` | Długości sznurków w cm do uzupełnienia po pomiarze fizycznej planszy. |
| `board/TSP_mapa_Polski_320mm.pdf` | Dostarczony wzornik i źródło kalibracji: strona 320 × 320 mm, grafika mapy 288,400 × 288,400 mm. |
| `board/TSP_mapa_Polski_4xA4_1do1.pdf` | Ten sam wzornik na czterech A4: druk jednostronny 100%, zakładki 10 mm i belka kontrolna 100 mm. |
| `board/TSP_mapa_Polski_320mm.svg`, `board/TSP_mapa_Polski_320mm.odg` | Wzornik SVG i ODG wyrównany do PDF; w ODG edytowalne nazwy, kontur i punkty w jednej bitmapie. |
| `board/TSP_mapa_geometria.json`, `board/TSP_dlugosci_referencyjne.csv` | Środki 17 punktów w mm, odczytane z niepewnością ok. ±0,3 mm, oraz orientacyjne długości tras w cm. |
| `board/PRZYGOTOWANIE_PL_EN.md` | Pełna instrukcja PL/EN: wydruk, deska, kołki, sznurki, karty i sprawdzanie rozwiązania. |
| `pdf/`, `editable/` | Aktualna talia 16 kart PL/EN w PDF i natywnym ODG oraz archiwalne 4 karty PL. |
| `start_local.py` | Serwer lokalny, który otwiera krótki adres `/TSP.html`. |

## Karty i gra przy stole

Sekcja `TSP.html#tabletop` udostępnia **16 dwustronnych kart TSP-01–TSP-16
w PL i EN** oraz instrukcje pobierania, druku i gry stacjonarnej.
[STACJONARNIE_PL_EN.md](STACJONARNIE_PL_EN.md) powstaje z `tabletop.json`.

| Wersja | PDF do druku | Edytowalny OpenOffice Draw |
|---|---|---|
| Polska | [TSP_16_kart_PL_A4_duplex.pdf](pdf/TSP_16_kart_PL_A4_duplex.pdf) | [TSP_16_kart_PL.odg](editable/TSP_16_kart_PL.odg) |
| Angielska | [TSP_16_kart_EN_A4_duplex.pdf](pdf/TSP_16_kart_EN_A4_duplex.pdf) | [TSP_16_kart_EN.odg](editable/TSP_16_kart_EN.odg) |

ODG obu talii zawierają edytowalne teksty, linie i kształty Draw, bez obrazów stron.
Otworzysz je w OpenOffice Draw lub LibreOffice Draw. PDF-y są generowane
z tych samych danych wektorowych co ODG.

Pierwsze cztery karty zachowują miasta, start i metę oryginalnego `tsp-game.odg`.
Poprawiono zapis „Łódź”; Warszawa z karty 1 jest wymieniona również wśród
wymaganych miast, oprócz oznaczenia jej jako startu i mety. Pełny zestaw
odpowiada zadaniom `map1`–`map16` w katalogu. Kody kart wynikają z tych
identyfikatorów, więc sama zmiana kolejności zadań nie zmienia numeracji.

**Druk:** A4 pionowo, skala 100%, dwustronnie po długiej krawędzi. PDF liczy
16 stron na 8 arkuszach: po 2 karty 180 × 133,5 mm, z zewnętrznymi marginesami
15 mm. Strony występują parami: awersy, odpowiadające im rewersy. Wyłącz
dopasowanie do obszaru drukowania. Wydrukuj próbnie strony 1–2, sprawdź kody
po obu stronach, następnie wydrukuj pozostałe arkusze i wytnij karty.

### Mapa i przygotowanie demonstratora

Mapa jest przede wszystkim **wzornikiem rozmieszczenia kołków w desce**.
Pobierz [instrukcję przygotowania PL/EN](board/PRZYGOTOWANIE_PL_EN.md)
lub [jej wersję PDF](board/TSP_przygotowanie_PL_EN.pdf). Potrzebujesz deski,
17 kołków, czytelnych nazw miast, mało rozciągliwego sznurka jednego rodzaju,
kart i miarki.

| Materiał | Zastosowanie |
|---|---|
| [Oryginalny PDF 320 mm](board/TSP_mapa_Polski_320mm.pdf) | Kanoniczny wzornik; 320 × 320 mm to rozmiar strony, a grafika mapy ma na niej 288,400 × 288,400 mm. Pełny PDF nie ma belki kontrolnej. |
| [Wzornik na 4 A4](board/TSP_mapa_Polski_4xA4_1do1.pdf) | Druk jednostronny, 100% / 1:1, bez dopasowania i ponownego dzielenia na kafle. Kafle 165 × 165 mm sklej z zakładkami 10 mm; sprawdź belkę 100 mm. |
| [SVG mapy](board/TSP_mapa_Polski_320mm.svg) | Dodatkowy plik wzornika. |
| [ODG mapy](board/TSP_mapa_Polski_320mm.odg) | Położenie i rozmiar grafiki wyrównano do PDF; nazwy są edytowalne, w tym poprawione „Łódź”. Kontur i punkty są jedną bitmapą. |
| [Środki punktów](board/TSP_mapa_geometria.json) | Współrzędne w mm względem lewego górnego rogu strony PDF; oszacowana niepewność odczytu ok. ±0,3 mm. |
| [Długości geometryczne](board/TSP_dlugosci_referencyjne.csv) | Orientacyjne minima w cm, zaokrąglone do 0,1 cm; bez owijania kołków, mocowań i zapasu. |

Najpierw zrób próbny wydruk i sprawdź skalę. Na deskę przenieś **środki
punktów**, dopasuj otwory do średnicy kołków i zamontuj je stabilnie,
z zaokrąglonymi końcami, przed zajęciami. Złożony wzornik ma 320 × 320 mm;
samej grafiki mapy nie rozciągaj do tego wymiaru.

Talia używa puli 15 miast. Bydgoszcz i Kielce na 17-punktowym wzorniku są
obecnie nieaktywne, a każda karta wybiera własne 5–15 miast. Nieużywane
kołki nie powinny zmieniać przebiegu trasy; można je wyjmować, aby sznurek
przechodził prosto między wymaganymi miastami.

Każde wskazane miasto odwiedź raz, zachowując start i metę; w trasie zamkniętej
wróć na końcu do startu. Zadanie jest zaliczone, gdy trasa jest poprawna
i mieści się w przygotowanej długości sznurka bez rozciągania. Każda taka
kolejność jest dopuszczalna. Rewers pokazuje przykład przeliczony dla środków
punktów wzornika PDF. Jego optymalność dotyczy prostych odcinków między
tymi środkami, z dokładnością arytmetyki zmiennoprzecinkowej; fizyczny sznurek
owijany wokół kołków wymaga osobnego sprawdzenia.

### Kalibracja sznurków na fizycznej planszy

**Wszystkie 16 fizycznych długości sznurków jest jeszcze nieustalonych.** Paweł
uzupełni je po pomiarach na docelowej planszy. Na razie pola kart pozostają
puste; długości ze starego ODG nie zostały przeniesione do nowej talii.

1. Przygotuj deskę według wzornika PDF w skali 1:1. Sprawdź trasy przy
   jednakowym sposobie prowadzenia i mocowania sznurka. Średnica kołków,
   owijanie i końcówki wpływają na potrzebną długość; dobierz też zapas.
   Mierz sznurek rozprostowany, bez rozciągania, i oznacz odcinki TSP-01–TSP-16.
2. Otwórz [TSP_dlugosci_sznurkow.csv](print/TSP_dlugosci_sznurkow.csv)
   w OpenOffice lub LibreOffice Calc, z kodowaniem **UTF-8** i separatorem
   **średnik**.
3. Uzupełnij wyłącznie kolumnę `cordLengthCm`: dodatnią liczbę w cm,
   z kropką lub przecinkiem, bez dopisanej jednostki. Puste pole pozostaw dla
   wartości jeszcze niezmierzonej. Zachowaj kody, identyfikatory i wiersze.
4. Zapisz CSV w tym samym formacie i wykonaj eksport oraz renderowanie opisane
   poniżej. Sprawdź próbny wydruk i sznurki na rzeczywistej planszy.

Nowe dane do druku mają `referenceRouteModel="print-template-320mm-centres"`.
`referenceRouteLengthUnits` podaje **milimetry**, a `referenceRouteLengthCm`
centymetry prostych odcinków między środkami wzornika. Są to obliczenia
dla odczytanych punktów, nie pomiar z dokładnością do miejsc dziesiętnych
zapisanych w JSON. CSV zaokrągla wynik do 0,1 cm. Pole `cordLengthCm`
pozostaje osobnym pomiarem fizycznego sznurka i nie jest uzupełniane z tych
obliczeń. Po zmianie planszy, mocowania lub zadania ponownie sprawdź pomiary.

| Karta | Minimum geometryczne nowego wzornika, ok. cm | Zapis na dawnej karcie |
|---|---:|---:|
| TSP-01 | 89,6 | 94 |
| TSP-02 | 82,1 | 81 |
| TSP-03 | 64,5 | 63,5 (bez wydrukowanej jednostki) |
| TSP-04 | 75,3 | 80,5 |

Tych dawnych liczb nie przelicza się na nowe minima jednym wspólnym
współczynnikiem. Dodatkowo grafika mapy w starym ODG była około 4% większa
niż w dostarczonym PDF. Nowy ODG mapy wyrównano do PDF. **Współrzędne
gry internetowej pozostają bez zmian**; nowy wzornik i trasy na odwrotach
stanowią osobny model do druku.

### Odtworzenie nowych kart

Z katalogu głównego projektu:

```bash
python -m pip install reportlab
python outreach/tsp/print/export_print_data.py
python outreach/tools/render_tabletop_cards.py --game tsp
```

Eksporter pobiera miasta, start i metę z `TSP.config.json`, współrzędne
do druku z `board/TSP_mapa_geometria.json`, a pomiary sznurków z CSV.
Sprawdza dane i zapisuje `print/TSP_print.json` oraz
`board/TSP_dlugosci_referencyjne.csv`. Renderer tworzy PDF oraz natywny ODG
w obu językach. Sam eksport wymaga Pythona 3.10+ i biblioteki standardowej;
renderer potrzebuje `reportlab`. Otwieranie i druk gotowych plików nie
wymaga Pythona.

Po zmianie katalogu albo pomiarów ponów oba etapy. Szczegóły formatu,
dopisywania zadań i tworzenia rozszerzonego arkusza są w
[print/README_PL.md](print/README_PL.md). Ręcznie edytowany ODG zachowaj jako
osobną kopię i wyeksportuj PDF z Draw: kolejne uruchomienie renderera zastępuje
pliki wygenerowane z danych. Notebook nadal może eksportować osobne plansze SVG.

### Wydanie archiwalne

Zachowano [TSP_karty_PL.pdf](pdf/TSP_karty_PL.pdf) i oryginalne źródło
[TSP_karty_archiwalne_PL.odg](editable/TSP_karty_archiwalne_PL.odg).
Są to **4 dawne karty PL**, na 4 stronach / 2 arkuszach, drukowane A4 pionowo,
100%, dwustronnie po długiej krawędzi. Ich długości odnoszą się do dawnej
fizycznej planszy. Przy wartości 63,5 na trzeciej karcie nie wydrukowano
jednostki. Ilustracje na starych odwrotach nie poświadczają optimum obecnego
katalogu. Te pliki pozostają osobną wersją; nowe talie mają własne numery
i puste pola długości do kalibracji.

## Uruchomienie lokalne

1. Rozpakuj całą paczkę z zachowaniem katalogów.
2. W katalogu głównym rozpakowanej paczki uruchom:

   ```bash
   python outreach/tsp/start_local.py
   ```

3. Przeglądarka otworzy `http://127.0.0.1:8782/TSP.html`. Jeśli nie, skopiuj wyświetlony adres. Inny port: `python outreach/tsp/start_local.py --port 8783`.
4. Zakończ serwer skrótem Ctrl+C.

Do uruchomienia gry na opublikowanej stronie wystarcza przeglądarka. Python potrzebny jest tylko do pracy lokalnej i generatora. Nie otwieraj pojedynczego HTML przez `file://`: gra pobiera osobne pliki. Serwer lokalny obsługuje je tak samo jak hosting statyczny.

## Notebook: nowe plansze krok po kroku

Potrzebujesz Pythona 3.10+ i środowiska Jupyter. Sam moduł generatora korzysta tylko z biblioteki standardowej.

1. Otwórz `TSP_generatory.ipynb`. Notebook, moduł `tsp_generator.py` i katalog `TSP.config.json` muszą być dostępne razem. W Google Colab wgraj moduł i katalog JSON do katalogu roboczego notebooka.
2. Uruchom pierwszą komórkę z kodem. Powinna podać 15 miast i 16 plansz.
3. Ustaw `SEED`, liczbę plansz, zakres liczby miast i rodzaj trasy.
4. Uruchom kolejne komórki albo **Run All**. Wyniki trafią do `generated/`; katalog podstawowy pozostanie bez zmian.
5. Otwórz grę, rozwiń **Dane i rozbudowa**, wybierz **Wczytaj własny JSON** i wskaż plik z `generated/`.
6. Gdy zechcesz opublikować katalog jako domyślny, zastąp nim `outreach/tsp/TSP.config.json` w repozytorium. Zachowaj nazwę pliku oraz krótki adres gry.

Notebook pokazuje również, jak utworzyć punkty na okręgu lub własną losową geometrię, policzyć minimum, zapisać planszę i odpowiedź do SVG oraz dopisać nowe plansze do katalogu z zachowaniem dotychczasowych.

## Generator bez notebooka

Polecenia poniżej uruchamiaj z katalogu głównego paczki lub repozytorium.

```bash
python outreach/tsp/tsp_generator.py --count 12 --seed 41 --min-cities 5 --max-cities 10 --mode mixed --output outreach/tsp/generated/TSP.config.json
python outreach/tsp/tsp_generator.py --count 4 --seed 7 --append --output outreach/tsp/generated/TSP_rozszerzony.json
python outreach/tsp/tsp_generator.py --validate outreach/tsp/generated/TSP.config.json
python outreach/tsp/tsp_generator.py --self-check
```

Tryby `--mode`: `cycle`, `path`, `mixed`. Parametr `--difficulty` przyjmuje `auto`, `warmup`, `classic`, `hard`, `expert`. Jeśli używasz innego katalogu wejściowego, dodaj `--base ścieżka/do/katalogu.json`. Ten sam katalog wejściowy i ten sam seed odtwarzają ten sam wynik generatora Pythona.

## Format i model matematyczny gry internetowej

Wersja 1 zawiera pulę `cities` z nazwą oraz współrzędnymi `x`, `y`, obrys SVG `outline` i tablicę `challenges`. Plansza wskazuje istniejące nazwy miast, start, metę, poziom, domyślny zapas i opisy PL/EN. `defaultChallenge` wskazuje planszę otwieraną na początku. Dla pętli `start` i `end` są takie same.

Odległości to proste odcinki między punktami mapy cyfrowej: `hypot(x₂ − x₁, y₂ − y₁)`. **Jednostki mapy nie są kilometrami ani odległościami drogowymi.** Zapas to procent ponad dokładne minimum dla danej geometrii. Gra oblicza to minimum algorytmem Held–Karpa; nie wykorzystuje podanego przez użytkownika wyniku jako certyfikatu optimum. Algorytm Pythona stosuje ten sam model, a oba korzystają z arytmetyki zmiennoprzecinkowej. Współrzędne tej gry pozostają niezależne od fizycznego wzornika w `board/`.

Limity wersji 1:

- 3–50 miast w puli, 3–16 wymaganych miast na jednej planszy;
- 1–250 plansz i maksymalnie 2 MB pliku JSON;
- współrzędne `x` w zakresie 30–730, `y` w zakresie 30–650, w układzie SVG 760 × 680;
- unikalne nazwy, położenia i identyfikatory plansz; `random` jest zastrzeżone;
- zapas sznurka 0–80%, w krokach po 5%.

Limit 16 wymaganych miast chroni koszt dokładnego obliczania minimum. Nie zwiększaj samego ograniczenia walidatora: najpierw sprawdź solver, pamięć, wydajność interfejsu i znaczenie informacji o optimum. W trybie losowania w przeglądarce zachowano dotychczasowe zakresy poziomów, do 15 miast; własny katalog może zawierać plansze 16-miastowe.

`mapKind="poland"` zachowuje opis mapy Polski. Dla własnych punktów użyj `mapKind="custom"` i `name={"pl":"…","en":"…"}`. Gra ukryje wtedy podpis Bałtyku i informację o geograficznym źródle współrzędnych. Nie powtarzaj położenia dwóch punktów. Przeglądarkowa i pythonowa walidacja sprawdzają także zależności, których nie da się opisać samymi prostymi regułami JSON Schema.

## Dalsza rozbudowa

Nowe plansze wymagają zwykle tylko zmiany JSON. Nowe rodziny geometryczne dodawaj jako funkcje w `tsp_generator.py`, a w notebooku umieść przykład wywołania. Zmiany sposobu liczenia długości lub reguł trasy wymagają zgodnego dostosowania `tsp-core.js` oraz modułu Pythona. Zmiany formatu danych wymagają aktualizacji schematu i obu walidatorów.

Nie ma tu dodatkowej usługi sieciowej ani procesu obliczeniowego na serwerze. Notebook generuje statyczne pliki, a gra działa w przeglądarce. Aktualizację odsyłaczy na głównej stronie i na zbiorczej stronie outreach wykonujemy osobno, po przygotowaniu wszystkich gier.


## Wspólny układ outreach

Pełny interfejs znajduje się w `page.html`. Rootowy HTML jest tylko krótkim
wejściem; wczytuje szablon przez `outreach/shared/entry.js` i zachowuje adres gry.
Przy zmianie układu edytuj szablon, a przy zmianie algorytmów — moduły JS/Python.
`package.json` opisuje wejścia, notebook i dane. Instrukcja wdrożenia całej
sekcji oraz dodawania kolejnych gier jest w `outreach/tools/README_PL.md`.
