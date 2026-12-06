# Generator struktur MST: Python, Jupyter i katalogi JSON

Program `mst_generator.py` tworzy i sprawdza katalogi zgodne z grą
[`MST.html`](../../MST.html). Notebook `MST_generatory.ipynb` korzysta z tego samego
modułu. Pobierz oba pliki do jednego folderu albo rozpakuj kompletny pakiet.
Generowanie, walidacja i zapis wymagają Pythona 3.9 lub nowszego, bez dodatkowych
bibliotek. Opcjonalny `matplotlib` służy wyłącznie galerii w notebooku.

Generator przeglądarkowy jest dostępny na stronie
[`MST_generator.html`](../../MST_generator.html). Wersja Python nadaje się także
do pracy wsadowej, własnych eksperymentów i rozszerzania programu o kolejne rodziny.
Obie wersje zapisują katalogi w tym samym formacie, ale używają własnych generatorów
liczb pseudolosowych: identyczne ziarno między wersjami nie oznacza identycznych plansz.

## 1. Szybki start z terminala

Otwórz terminal w folderze zawierającym `mst_generator.py` i uruchom:

```bash
python mst_generator.py --seed 42 --count 12 --output generated_catalogues/moj_zestaw.json
```

W części systemów polecenie nazywa się `python3`, a w Windows można użyć `py -3`.
Wynik zawiera 12 nowych plansz. Ścieżki podane programowi terminalowemu są liczone
względem bieżącego katalogu terminala. Program tworzy brakujący folder wynikowy.

Otwarta gra może od razu wczytać ten JSON przyciskiem wyboru konfiguracji, bez
publikowania pliku. Stronę uruchamiaj na hostingu lub przez lokalny serwer:
z katalogu głównego paczki wykonaj `python outreach/mst/start_local.py`.
Otwieranie pliku wejściowego przez `file://` nie jest obsługiwane, ponieważ
pobiera on pełną stronę z `outreach/mst/`. Sam generator Pythona działa niezależnie
od serwera. W notebooku zmień parametry w sekcji 1 i uruchom wszystkie komórki.
Notebook liczy swoje ścieżki względem folderu modułu.

## 2. Parametry i rodziny konstrukcji

| Parametr | Znaczenie |
| --- | --- |
| `--seed 42` | Ziarno; te same parametry dają ten sam katalog w tej wersji programu. |
| `--count 12` | Liczba nowych plansz, 1–500; przy scalaniu wynik obejmuje też stare plansze. |
| `--max-vertices 16` | Górny limit liczby punktów, 3–30. |
| `--max-edges 32` | Górny limit liczby krawędzi, 2–90. |
| `--weights 1 20` | Dodatnie wagi całkowite z podanego zakresu, obie granice włącznie; maksymalnie 999. |
| `--levels 0 1 2 3` | Uwzględniane poziomy trudności. |
| `--families grid bridge` | Wybrane rodziny geometrii. |
| `--modes unique multiple` | Plansze z jednym MST i/lub co najmniej dwoma MST. |
| `--no-diagonals` | Siatki bez przekątnych; pozostałe rodziny pozostają takie same. |
| `--language en` | Początkowy język nowego katalogu. |
| `--automatic-sum` | Początkowo włączone sumowanie kosztów w grze. |
| `--include-teaching-examples` | Dołączenie czterech jawnych przykładów dydaktycznych. |
| `--summary` | Tabela plansz, kosztów optimum, jednoznaczności i bliskości etykiet. |

Rodziny są następujące:

- `outerplanar`: punkty na elipsie, brzeg i nieprzecinające się cięciwy;
- `grid`: siatka z opcjonalnymi przekątnymi;
- `bridge`: dwa obszary połączone jednym drogim, obowiązkowym mostem;
- `geometry`: losowe punkty, geometryczne drzewo jako szkielet i dodatkowe
  nieprzecinające się połączenia.

Limity są górnymi ograniczeniami. Generator może otrzymać mniej krawędzi albo
wierzchołków. Poziomy 0–3 zazwyczaj używają 5–6, 7–9, 10–12 oraz 13–`max_vertices`
punktów; mniejsze limity zmniejszają plansze. Rodzina `bridge` wymaga co najmniej
6 punktów. Tryb `multiple` wymaga cyklu, więc co najmniej tylu krawędzi, ilu punktów.
Siatka bez przekątnych wymaga wtedy co najmniej 4 punktów. Niewykonalne parametry
powodują czytelny błąd.

Dla zestawu wszystkich rodzin i obu trybów wybierz co najmniej trzy dostępne
wagi, np. 1–20. Koszty są niezależne od długości kresek. Generatory nie losują
jednostajnie ze zbioru wszystkich grafów planarnych. Rysunki gęstych grafów warto
obejrzeć przed użyciem, szczególnie pod kątem etykiet wag.

Przykład siatek bez przekątnych:

```bash
python mst_generator.py --seed 7 --count 8 --families grid --no-diagonals --max-vertices 16 --max-edges 24 --modes unique multiple --output generated_catalogues/siatki.json
```

Pełna lista opcji:

```bash
python mst_generator.py --help
```

## 3. Dodanie JSON-a do publicznego wyboru katalogów

1. Umieść nowy JSON w `outreach/mst/generated_catalogues/`.
2. W pliku `outreach/mst/catalogues.json` dopisz nowy obiekt do istniejącej tablicy
   `catalogues`. Zachowaj wszystkie dotychczasowe wpisy. Przykład wpisu:

```json
{
  "id": "moj-zestaw",
  "name": {"pl": "Mój zestaw", "en": "My set"},
  "description": {
    "pl": "Dwanaście nowych plansz na czterech poziomach.",
    "en": "Twelve new boards across four difficulty levels."
  },
  "file": "generated_catalogues/moj_zestaw.json",
  "boards": 12
}
```

3. Zapisz JSON oraz zmieniony rejestr w repozytorium i opublikuj aktualizację.

Pole `file` jest ścieżką względem `outreach/mst/`; `boards` opisuje faktyczną liczbę
plansz w tym katalogu. Wpisy katalogów muszą mieć różne `id`. Pole `default` rejestru
wskazuje ID zestawu startowego; można pozostawić jego obecną wartość. Dodanie zestawu
do rejestru nie wymaga zmiany HTML-a gry. ID samej planszy musi być unikalne wewnątrz
wybranego katalogu; przy scalaniu sprawdzana jest unikalność w całym wyniku.

ID rejestru `generated` jest zarezerwowane do przekazywania danych z generatora.
Po zmianach odśwież też pakiet do pobrania: z katalogu repozytorium uruchom
`python outreach/mst/build_package.py` i opublikuj nowy `outreach/mst/MST_pakiet.zip`.
Ten skrypt korzysta ze wspólnego `outreach/tools/build_packages.py`; zachowaj więc
w paczce katalogi `outreach/shared/` i `outreach/tools/`. Archiwum zawiera wejścia
`MST.html`, `MST_generator.html` oraz pliki modułu, bez `index.html`, `outreach.html`
i instrukcji w katalogu głównym. Jego pełna dokumentacja pozostaje w `outreach/mst/`.

## 4. Bezpieczne scalanie i zapis

Dodanie ośmiu nowych plansz do domyślnych dwunastu:

```bash
python mst_generator.py --seed 43 --count 8 --merge MST.config.json --output generated_catalogues/rozszerzony.json
```

Opcję `--merge` można podać kilka razy. Najpierw są katalogi wejściowe w podanej
kolejności, na końcu nowe plansze. Ustawienia początkowe pochodzą z pierwszego
katalogu wejściowego. Kolizja ID zatrzymuje scalanie; nic nie jest po cichu zastępowane.
Zmiana ziarna zmienia ID nowych plansz.

Źródło scalania i wynik muszą być różnymi plikami, także z opcją `--overwrite`.
Program zostawia identyczny istniejący wynik bez zmian. Jeśli zawartość istniejącego
pliku jest inna, zapis wymaga jawnego `--overwrite` albo nowej nazwy. Zapis publikowany
jest atomowo dopiero po walidacji. Katalog wynikowy nie może przekraczać 5 MB ani
500 plansz; większe zestawy podziel na osobne pliki i wpisy rejestru.

Sprawdzenie pliku bez modyfikowania go:

```bash
python mst_generator.py --validate generated_catalogues/moj_zestaw.json --summary
```

## 5. API Pythona

```python
import mst_generator as mst

board = mst.generate_board(
    family="grid", n=9, seed=7, mst_mode="multiple",
    max_edges=12, weight_range=(1, 20), level=1,
    graph_id="moja_siatka", grid_diagonals=False,
)
catalogue = mst.validate_catalogue({"version": 1, "graphs": [board]})
mst.save_catalogue(catalogue, "generated_catalogues/moja_siatka.json")
```

Najważniejsze funkcje:

- `generate_board(...)`: jedna plansza z dokładnie `n` wierzchołkami;
- `generate_catalogue(..., families=(...), levels=(...), modes=(...))`: cały katalog;
- `validate_graph(graph)`, `validate_catalogue(catalogue)`: zwracają sprawdzoną kopię;
- `load_catalogue(path)`, `merge_catalogues(*catalogues)`,
  `save_catalogue(catalogue, path, overwrite=False)`: odczyt, scalanie i zapis;
- `teaching_examples()`: cztery jawne przykłady;
- `summary_table(catalogue)`, `show_gallery(catalogue, show_mst=False)`: podgląd;
- `run_self_checks()`: zestaw kontroli generatora.

Moduł nie generuje ani nie zapisuje plików podczas importu. Dołączenie własnej rodziny
polega na napisaniu funkcji zwracającej `(nodes, pairs, bridge)` oraz dodaniu jej do
`GEOMETRIES` i nazwy PL/EN do `FAMILY_NAMES`. `pairs` to pary indeksów wierzchołków,
a `bridge` jest parą indeksów obowiązkowego drogiego mostu albo `None`. Wynik przechodzi
przez wspólne nadawanie wag i walidację, więc format gry pozostaje ten sam.

## 6. Format i kontrola matematyczna

Katalog zawiera `version: 1`, `defaults` oraz listę `graphs`. Każda plansza ma `id`,
`level`, dwujęzyczną nazwę `name`, listę `nodes` (`id`, `x`, `y`) oraz listę `edges`
(`u`, `v`, `w`; opcjonalnie `labelDx`, `labelDy`). Można dodać `lesson` i `teacherNote`.
Współrzędne mieszczą się w `x = 30..770`, `y = 30..520`; odległość między punktami
wynosi co najmniej 42. Graf jest prosty, spójny i narysowany bez przecięć.

Walidator niezależnie porównuje koszty Prima i Kruskala oraz sprawdza certyfikat
cyklu. Gdy możliwe jest drugie MST, konstruuje jawne alternatywne drzewo. Metadane
`optimumWeight`, `unique`, `oneMST` i `alternativeMST` są przeliczane, więc błędna
wartość wpisana w JSON nie staje się wynikiem walidacji.

```bash
python mst_generator.py --self-check
```

Istniejące PDF-y i SVG dotyczą katalogu, z którego zostały utworzone. Dodanie JSON-a
nie aktualizuje ich automatycznie; dla nowych plansz skorzystaj z eksportu i wydruku
w grze.
