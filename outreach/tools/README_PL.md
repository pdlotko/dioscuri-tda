# Outreach — organizacja i wdrożenie paczek

Instrukcja nowych numerowanych talii TSP/MST, druku dwustronnego, edycji ODG
i uzupełniania długości sznurków: [README_DRUK_PL.md](README_DRUK_PL.md).
Przygotowanie kompletnego demonstratora TSP — wzornik, deska, kołki,
sznurki i karty: [instrukcja PL/EN](../tsp/board/PRZYGOTOWANIE_PL_EN.md)
lub [PDF do pobrania](../tsp/board/TSP_przygotowanie_PL_EN.pdf).

Wersja paczek: **6 grudnia 2026**.

Cała zawartość gier znajduje się pod `outreach/`. W katalogu głównym są jedynie
krótkie pliki HTML zachowujące publiczne adresy. Otwierają pełny interfejs z
odpowiedniego podkatalogu, bez zmiany adresu w przeglądarce.

**Paczki nie zawierają `index.html` ani `outreach.html`.** Te dwie strony
aktualizujemy osobno, po zakończeniu porządkowania modułów. Paczki przygotowano
do wgrania; samo ich pobranie nie zmienia opublikowanej strony.

## Moduły

| Gra lub demonstrator | Publiczny adres | Katalog | Notebook |
|---|---|---|---|
| TSP | `/TSP.html` | `outreach/tsp/` | `TSP_generatory.ipynb` |
| Game of Trees | `/Game_of_Trees.html` i wprowadzenie `/GoT.html` | `outreach/trees/` | `Game_of_Trees_generatory.ipynb` |
| Game of Graphs | `/Game_of_Graphs.html` i druk `/Karty_grafy.html` | `outreach/graphs/` | `Generator_kart_grafy.ipynb` |
| Galton | `/Galton.html` | `outreach/galton/` | `Galton_generatory.ipynb` |
| Harmonograf / Lissajous | `/Lissajoux.html` | `outreach/lissajous/` | `Lissajous_generatory.ipynb` |
| Ramsey | `/Ramsey.html` | `outreach/ramsey/` | `Ramsey_generator.ipynb` |
| MST | `/MST.html` i `/MST_generator.html` | `outreach/mst/` | `MST_generatory.ipynb` |

Zachowujemy dokładną dotychczasową pisownię `Lissajoux.html`. Gry Graphs i Ramsey
nie były jeszcze w sprawdzonym publicznym repozytorium; używamy nazw z ich
wcześniej przygotowanych plików. Nie zastępujemy nowej gry w grafy starszą
wersją z inną definicją sygnatury.

## 1. Którą paczkę pobrać

`Dioscuri_outreach_wszystkie_gry.zip` zawiera siedem modułów i wspólne narzędzia.
To najprostszy wybór przy jednoczesnym porządkowaniu całości. Nie trzeba dodatkowo
rozpakowywać osobnych paczek.

Osobne ZIP-y służą do niezależnego wgrywania i aktualizacji jednej gry. Każdy
zawiera własny moduł, odpowiednie krótkie pliki wejściowe oraz identyczną kopię
`outreach/shared/` i `outreach/tools/`. Można je rozpakować do tego samego katalogu;
w tej wersji wspólne pliki są zgodne bajt w bajt.

## 2. Próba lokalna

1. Rozpakuj ZIP. Na najwyższym poziomie muszą być pliki takie jak `TSP.html`
   oraz folder `outreach`. Nie przenoś samych plików HTML.
2. Otwórz terminal w tym katalogu.
3. Uruchom (Python 3.10+; lokalny serwer nie wymaga dodatkowych bibliotek):

   ```bash
   python outreach/tools/start_local.py TSP.html
   ```

   Dla innej gry podaj jej nazwę, np. `Game_of_Graphs.html`. Na Windows możesz
   użyć `py` zamiast `python`, a na macOS/Linux — `python3`, zależnie od instalacji.
4. Przeglądarka otworzy krótki adres lokalny. Jeżeli nie otworzy się automatycznie,
   skopiuj adres wypisany w terminalu. Gdy port 8000 jest zajęty, dodaj `--port 0`.
5. Zatrzymanie serwera: `Ctrl+C`.

Alternatywa: `python -m http.server 8000`, a następnie
`http://localhost:8000/TSP.html`. Nie otwieraj plików przez `file://`; interfejsy
i JSON-y są osobnymi zasobami pobieranymi przez HTTP. Na opublikowanej stronie
wystarcza przeglądarka, bez Pythona i bez serwera obliczeniowego.

Odsyłacze do pozostałych stron Centrum (Home, Outreach, publikacje itd.) są
przeznaczone dla całej witryny. Osobna paczka nie dodaje tych stron.

## 3. Wgranie do istniejącego repozytorium — krok po kroku

Najłatwiej skopiować rozpakowane pliki do lokalnego repozytorium i wysłać zmianę
przez Git lub GitHub Desktop. Zachowuj istniejący folder `outreach` i dokładaj
nowe podkatalogi; nie usuwaj go przy kolejnych aktualizacjach.

Jeżeli nie masz jeszcze lokalnej kopii:

```bash
git clone https://github.com/pdlotko/dioscuri-tda.git
cd dioscuri-tda
```

Jeżeli masz kopię, zacznij od `git status`. Zapisz własne niezakończone zmiany,
jeśli jakieś są, i pobierz bieżący stan repozytorium. Następnie:

1. Skopiuj **zawartość rozpakowanego ZIP-a** do katalogu repozytorium,
   na ten sam poziom co istniejący `index.html`.
2. Zastąp pliki gier o tych samych nazwach. Scal folder `outreach` z istniejącym;
   zachowaj inne materiały Centrum. Nie wgrywaj samego ZIP-a jako zamiennika strony.
3. Sprawdź zmianę:

   ```bash
   git status --short
   git diff --stat
   git diff -- index.html outreach.html
   ```

   Ostatnie polecenie powinno nic nie pokazać, jeśli te dwa pliki nie miały
   Twoich wcześniejszych lokalnych zmian. Paczka ich nie zastępuje.
4. Uruchom lokalnie wybrane gry zgodnie z poprzednią sekcją.
5. Dla paczki zbiorczej dodaj pliki:

   ```bash
   git add TSP.html Game_of_Trees.html GoT.html Game_of_Graphs.html Karty_grafy.html Galton.html Lissajoux.html Ramsey.html MST.html MST_generator.html outreach
   git diff --cached --stat
   git commit -m "Organize outreach games with notebooks and external data"
   git push
   ```

   Przy pojedynczej paczce dodaj tylko jej pliki wejściowe i jej podkatalog,
   wraz z `outreach/shared` i `outreach/tools`.
6. Po zakończeniu publikacji sprawdź adresy wymienione w tabeli. Linki ze strony
   głównej do istniejących gier nadal wskazują te same adresy. Nowe pozycje w menu
   dopiszemy dopiero przy osobnej edycji `index.html` i `outreach.html`.

Nie zmieniaj przy tej operacji `CNAME`, ustawień domeny ani sposobu publikacji
repozytorium. Nowe moduły są zwykłymi plikami statycznymi.

## 4. Rozbudowa istniejącej gry

W każdej grze otwórz `README_PL.md` oraz notebook z jej podkatalogu.
Notebook korzysta z sąsiedniego modułu `.py`. Zmieniasz parametry lub dopisujesz
zadania, wykonujesz komórki i zapisujesz nowy JSON. Każda gra ma sposób wczytania
własnego katalogu; można więc sprawdzić wynik przed zastąpieniem domyślnego pliku.

Domyślne notebooki zapisują nowe wyniki obok lub w `generated/` i nie modyfikują
głównych stron. Po sprawdzeniu katalogu publikujesz tylko odpowiedni JSON i,
jeśli potrzeba, nowe materiały. HTML i menu nie wymagają zmiany przy każdym
nowym zadaniu.

Źródłowy interfejs strony edytuj w `outreach/<gra>/page.html` oraz sąsiednich
CSS/JS. Krótkie pliki główne są generowane z `package.json`; nie umieszczaj
w nich kodu gry. Każdy moduł zawiera dokładny opis jednostek, konwencji
matematycznych i ograniczeń generatora.

### Karty do druku i instrukcje gry przy stole

Drzewa, grafy, MST i TSP mają sekcję **Karty i gra przy stole**, do której
prowadzi odsyłacz przy nagłówku gry. Każdy materiał ma oznaczenie rzeczywistego
języka, formatu i możliwości edycji. Instrukcje są w PL/EN; przełączenie języka
sekcji nie zmienia języka pobieranego pliku ani stanu rozgrywki.

Pełny zestaw **PDF PL + PDF EN + natywne źródła OpenOffice PL/EN** mają teraz
drzewa, TSP i MST. Drzewa mają ODP dla Impress; starszy ODG ma inny układ.
Nowe talie TSP (16 kart) i MST (12 kart) mają ODG dla Draw, z edytowalnymi
tekstami i obiektami wektorowymi, bez obrazów stron. Grafy mają 60 kart PDF PL.
Starsze materiały TSP i MST pozostają dostępne jako wydania archiwalne lub
alternatywne. Szczegóły plików, druku i brakujących wersji opisuje
[zestawienie materiałów](MATERIALY_DO_DRUKU_PL.md).

Nowe TSP i MST drukuje się na **A4 pionowo, w skali 100%, dwustronnie po
długiej krawędzi**. Na stronie są 2 karty po 180 × 133,5 mm, z marginesami
zewnętrznymi 15 mm. TSP: 16 stron / 8 arkuszy; MST: 12 stron / 6 arkuszy.
Strony następują parami awers–rewers. Najpierw wydrukuj strony 1–2 i sprawdź
kody kart po obu stronach.

W TSP pierwsze cztery karty zachowują miasta i końce tras z oryginalnego
wydania, a pełna talia ma 16 zadań. Mapa służy przede wszystkim jako
**wzornik rozmieszczenia kołków w desce**. Kanoniczny
[PDF mapy](../tsp/board/TSP_mapa_Polski_320mm.pdf) ma stronę
**320 × 320 mm**; sama grafika mapy ma na niej **288,400 × 288,400 mm**.
Do domowej drukarki służy [wersja na cztery A4](../tsp/board/TSP_mapa_Polski_4xA4_1do1.pdf):
druk jednostronny 100% / 1:1, kafle 165 × 165 mm, zakładki 10 mm.
Belkę kontrolną 100 mm ma tylko wersja 4×A4. Najpierw wykonaj próbę skali.

Wzornik ma 17 punktów, ale obecna talia korzysta z 15 miast; Bydgoszcz
i Kielce są nieaktywne. Każda karta wybiera własny podzbiór. Nieużywane
kołki można wyjmować, aby nie wymuszały zakrętów. Dostępne są również
[SVG](../tsp/board/TSP_mapa_Polski_320mm.svg) oraz
[ODG wyrównany do PDF](../tsp/board/TSP_mapa_Polski_320mm.odg).
ODG wzornika ma edytowalne nazwy, w tym poprawione „Łódź”, oraz jedną
bitmapę konturu i punktów; natywne talie kart są osobnymi dokumentami.

Rewersy TSP przeliczono dla środków wzornika, zapisanych w
[geometrii do druku](../tsp/board/TSP_mapa_geometria.json), z oszacowaną
niepewnością odczytu ok. ±0,3 mm. [Referencyjny CSV](../tsp/board/TSP_dlugosci_referencyjne.csv)
podaje orientacyjne minima geometryczne w cm, zaokrąglone do 0,1 cm.
Optymalność dotyczy prostych odcinków między tymi środkami. Współrzędne
gry internetowej pozostają bez zmian.

**Fizyczne długości sznurków pozostają nieustalone.** Paweł uzupełni
`cordLengthCm` w `outreach/tsp/print/TSP_dlugosci_sznurkow.csv` po próbach
na gotowej desce. Sumy odcinków nie uwzględniają średnicy kołków, owijania,
mocowania i zapasu, więc nie są gotowymi długościami do cięcia.
Dawnych wartości nie przelicza się jednym wspólnym współczynnikiem;
stara grafika w ODG była też około 4% większa niż w dostarczonym PDF.

Rewersy MST pokazują wybrane drzewo, listę jego krawędzi z wagami oraz minimalny
koszt. Część grafów ma kilka minimów; poprawność zależy od spójności i kosztu,
a nie od zgodności wybranego zbioru krawędzi z pokazanym przykładem.
Liczą się wydrukowane koszty, nie długości linii. Zestaw nie podaje
kalibracji demonstratora kołkowego dla MST.

W module gry `tabletop.json` przechowuje listę materiałów i treści PL/EN.
Pliki trzymaj przy grze, np. w `pdf/` lub `editable/`, i wpisuj ich ścieżki
względem katalogu modułu. Wspólny komponent jest w `outreach/shared/`;
opis formatu i podłączenia kolejnej gry — w `TABLETOP_FORMAT.md` obok niego.
Manifest modułu wskazuje ten plik przez opcjonalne `"tabletop": "tabletop.json"`.
Po zmianie treści odtwórz czytelną instrukcję do paczki:

```bash
python outreach/tools/build_tabletop_guides.py
```

Program zapisuje `STACJONARNIE_PL_EN.md` w każdym module mającym `tabletop.json`.
Karty PDF i dokumenty OpenOffice powstają osobno. Nowe zestawy TSP oraz MST
odtworzysz z katalogu głównego projektu:

```bash
python -m pip install reportlab
python outreach/tsp/print/export_print_data.py
python outreach/tools/render_tabletop_cards.py --game tsp
python outreach/mst/print/export_print_data.py
python outreach/tools/render_tabletop_cards.py --game mst
```

Eksportery wymagają Pythona 3.10+ i biblioteki standardowej. `reportlab` jest
potrzebny wspólnemu rendererowi; gotowe PDF-y drukuje się bez Pythona.
Renderer zapisuje obie wersje językowe w `pdf/` i `editable/` odpowiedniej gry:
`TSP_16_kart_PL_A4_duplex.pdf`, `TSP_16_kart_EN_A4_duplex.pdf`,
`TSP_16_kart_PL.odg`, `TSP_16_kart_EN.odg` oraz odpowiadające im pliki
`MST_12_kart_…`. PDF i ODG talii są budowane z tych samych danych wektorowych.

Eksport TSP łączy zadania z `TSP.config.json` ze współrzędnymi
`board/TSP_mapa_geometria.json` i zapisuje też referencyjny CSV.
Model do druku to `print-template-320mm-centres`:
`referenceRouteLengthUnits` oznacza mm, `referenceRouteLengthCm` — cm
geometryczne, a `cordLengthCm` — odrębny pomiar rzeczywistego sznurka.

Przy TSP najpierw uzupełnij kolumnę `cordLengthCm` w CSV: dodatnie liczby w cm,
bez jednostki; puste komórki pozostają miejscem do wpisania długości na kartach.
Otwieraj i zapisuj CSV w UTF-8, z separatorem średnikowym. Zmiana geometrii,
mocowania sznurka lub zadań wymaga ponownego sprawdzenia pomiarów. Instrukcje
kalibracji i rozbudowy są w `outreach/tsp/print/README_PL.md`.

Przy MST eksport ponownie sprawdza minima i liczbę rozwiązań dla grafów
z `MST.config.json`; opis danych jest w `outreach/mst/print/README_PL.md`.
Po zmianie źródłowych JSON-ów albo pomiarów ponów eksport i renderowanie.
Ręczne zmiany w ODG zachowaj w osobnej kopii i wyeksportuj z Draw do PDF:
ponowne uruchomienie renderera zastępuje pliki wynikające z danych.
ODP drzew edytuje się w Impress niezależnie od tego renderera.

## 5. Dodanie następnej gry

1. Utwórz `outreach/nowa-gra/` i umieść tam pełny `page.html`, style, skrypty,
   dane, moduł Pythona, notebook i instrukcję.
2. Dodaj `package.json`, na przykład:

   ```json
   {
     "version": 1,
     "id": "nowa-gra",
     "name": "Nowa gra",
     "entrypoints": {
       "Nowa_gra.html": {
         "template": "page.html",
         "title": "Nowa gra · Dioscuri TDA",
         "lang": "pl"
       }
     },
     "notebook": "Nowa_gra.ipynb",
     "data": ["Nowa_gra.config.json"]
   }
   ```

3. W szablonie zapisuj linki względem jego położenia. Skrypt powinien przechwycić
   `document.currentScript.src` przy uruchomieniu i z niego wyznaczać adres JSON,
   np. `new URL('Nowa_gra.config.json', document.currentScript.src)`.
   Skrypty uruchamiają się po wstawieniu interfejsu; inicjalizuj je od razu
   albo sprawdzaj `document.readyState` zamiast czekać bezwarunkowo na `DOMContentLoaded`.
4. Wygeneruj krótki adres i ZIP:

   ```bash
   python outreach/tools/build_packages.py --game nowa-gra --sync-entries --output Nowa_gra_outreach.zip
   ```

5. Przetestuj grę i dopiero wtedy dodaj jej odsyłacz do menu.

## 6. Odtwarzanie paczek

```bash
python outreach/tools/build_packages.py --game graphs --output Game_of_Graphs_outreach.zip
python outreach/tools/build_packages.py --output Dioscuri_outreach_wszystkie_gry.zip
```

Domyślnie builder pomija archiwa wewnątrz modułów, pliki tymczasowe, cache
i katalogi wynikowe `generated/`. Opcja `--include-downloads` dołącza istniejące
ZIP-y do pobrania. Narzędzie odmawia dodania rootowych `index.html` i `outreach.html`.
Generowanie plików wejściowych wymaga osobnego `--sync-entries`.

MST ma dodatkowo gotową paczkę do pobrania wewnątrz swojego modułu.
Odtwarza ją `python outreach/mst/build_package.py`; ten plik nie zawiera kopii
samego siebie ani zastępczych stron głównych.

## 7. Sprawdzenie przygotowanej wersji

Sprawdzono składnię skryptów, poprawność danych, wykonanie komórek notebooków,
zgodność obliczeń Python–JavaScript oraz krytyczne zachowania importu danych.
Między innymi zachowano oryginalne 16 plansz TSP, 45 zadań w drzewa, 5 przykładów
Galtona i 6 kształtów harmonografu. Dla nowej gry w grafy powtórzono pełną
enumerację i sprawdzono 60 kart oraz wszystkie 61 rozwiązań.

Kontrole interfejsów wykonano na symulowanym DOM. Nie jest to test wyglądu,
dotyku i renderowania w rzeczywistej przeglądarce; końcowa próba wizualna
na używanych urządzeniach pozostaje przydatna przed publikacją.
