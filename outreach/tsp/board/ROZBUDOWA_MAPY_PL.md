# Wzornik TSP — źródła i odtwarzanie

## Jedno źródło kalibracji

`TSP_mapa_Polski_320mm.pdf` jest dostarczonym wzornikiem bez zmiany jego bajtów.
Ma stronę 320 × 320 mm; bitmapa na tej stronie ma około 288,400 mm szerokości.
SVG zachowano z oryginału: jego punkty zgadzają się z PDF-em do 0,02 mm.
To PDF, drukowany w skali 100%, wyznacza geometrię obecnego demonstratora.

Stary ODG zachowano w `source/tsp_setup_pl.odg`. Miał większy rysunek mapy
przy tej samej stronie 320 mm. `prepare_board_assets.py` dopasowuje jego
bitmapę, położenie etykiet i fonty do skali PDF. Poprawia też „Łódż” na „Łódź”.
Wynikiem jest `TSP_mapa_Polski_320mm.odg`. Napisy są edytowalne; kontur
i punkty pozostają jedną bitmapą. Nie traktuj starszego pliku z `source/`
jako wzornika do nowych sznurków.

## Punkty i karty

`TSP_mapa_geometria.json` zawiera 17 środków miast w mm od lewego górnego rogu
strony PDF, orientacyjną tolerancję ±0,3 mm oraz skrót SHA-256 źródła.
Obrys wektorowy w tym JSON-ie służy wyłącznie małym schematom na odwrotach
kart. Do przenoszenia kołków na deskę używaj pełnego wzornika PDF lub jego
czterech kafli A4.

Eksporter `../print/export_print_data.py` zachowuje zadania i ich numery
z gry, ale oblicza drukowane trasy dla współrzędnych tego wzornika.
Współrzędne gry internetowej pozostają niezależne. Długości geometryczne
są w `TSP_dlugosci_referencyjne.csv`; zmierzone sznurki są osobno
w `../print/TSP_dlugosci_sznurkow.csv`.

## Polecenia

Z katalogu głównego projektu:

```bash
python -m pip install reportlab pymupdf
python outreach/tsp/board/prepare_board_assets.py
python outreach/tsp/print/export_print_data.py
python outreach/tools/render_tabletop_cards.py --game tsp
python outreach/tsp/board/build_preparation_pdf.py
```

Pierwszy program tworzy wyrównany ODG oraz cztery A4 z zakładką 10 mm.
Karty powstają z tych samych opisów wektorowych jako PDF i natywne ODG.
Instrukcja PDF powstaje z `PRZYGOTOWANIE_PL_EN.md` i bieżących długości
geometrycznych z danych do druku. Dołączone fonty i licencja są
w `outreach/shared/print_fonts/`.

Przy zmianie mapy lub położenia kołków trzeba zaktualizować wzornik
**i** współrzędne referencyjne, a następnie ponownie sprawdzić trasy
oraz długości sznurków. Sama zmiana JSON-u nie przesuwa punktów bitmapy.
Sama zmiana etykiety miasta w Draw również nie zmienia jego punktu.
Nie zakładaj, że wcześniej wpisane pomiary pasują do zmienionej deski.
